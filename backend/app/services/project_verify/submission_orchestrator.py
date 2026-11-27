"""Project verification orchestration service: pipeline execution, background extraction, and response assembly."""

import json
import re
import time
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import BackgroundTasks, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.logging_config import get_logger
from app.database.connection import SessionLocal
from app.models.assigned_project import AssignedProject
from app.models.project_submission import ProjectSubmission
from app.models.project_verify.project_context import ProjectContext
from app.models.project_verify.response_models import (
    AnalyzeSubmissionResponse,
    EvaluationReport,
    InterviewQAItem,
    Metadata,
    OutcomeEvaluation,
    Question,
    SkillEvaluation,
    SuggestedSkill,
    Summary,
)
from app.models.student import Student
from app.services.auth_service import get_student_completed_topics
from app.services.project_verify.context_builder_service import ContextBuilderService
from app.services.project_verify.deep_ranking_service import DeepRankingService
from app.services.project_verify.interview_service import (
    build_interview_prompts,
    extract_code_snippet,
    fallback_reference_answer,
    sync_interview_expiry,
)
from app.services.project_verify.lightweight_ranking_service import LightweightRankingService
from app.services.project_verify.llm_service import GeminiService
from app.services.project_verify.loader_service import LoaderService
from app.services.project_verify.quota_service import (
    PASS_THRESHOLD,
    find_topic_record,
    get_student_assigned_project,
    get_student_plan_progress,
    get_submission_quota_and_lock,
    validate_and_prepare_submission,
)
from app.services.project_verify.scanner_service import ScannerService
from app.services.project_verify.zip_service import ZipService
from app.services.storage_service import storage_service

logger = get_logger("learnsure.project_verify")

# Shared pipeline singletons
zip_service = ZipService()
scanner_service = ScannerService()
ranking_service = LightweightRankingService()
loader_service = LoaderService()
deep_ranking_service = DeepRankingService()
context_builder_service = ContextBuilderService()
gemini_service = GeminiService()


def _to_score(val: object, default: float = 0.0) -> float:
    try:
        num = float(val)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return default
    if num > 1.0:
        num = num / 100.0
    return max(0.0, min(1.0, round(num, 2)))


def _to_str_list(val: object) -> List[str]:
    if isinstance(val, list):
        return [str(x) for x in val if x is not None]
    if isinstance(val, str) and val.strip():
        return [val.strip()]
    return []


def _make_skill_id(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "skill"


def recover_stale_processing_submissions(db: Session, timeout_minutes: int | None = None) -> int:
    """Recover or fail any 'processing' rows orphaned by server restarts or timeouts."""
    cutoff = datetime.utcnow() - timedelta(minutes=timeout_minutes or settings.PROCESSING_TIMEOUT_MINUTES)
    stale = (
        db.query(ProjectSubmission)
        .filter(
            ProjectSubmission.interview_status == "processing",
            ProjectSubmission.submitted_at < cutoff,
        )
        .all()
    )
    count = 0
    for sub in stale:
        sub.interview_status = "failed"
        sub.overall_alignment = "failed"
        sub.evaluation_report_json = json.dumps(
            {"error": "Background code analysis timed out or interrupted by server restart. Please resubmit."}
        )
        if sub.assigned_project_id:
            assigned = db.query(AssignedProject).filter(AssignedProject.id == sub.assigned_project_id).first()
            if assigned and assigned.status == "processing":
                assigned.status = "assigned"
        count += 1
    if count:
        db.commit()
    return count


def build_response_from_submission(
    sub: ProjectSubmission,
    project_summary: Optional[dict] = None,
    db: Optional[Session] = None,
) -> AnalyzeSubmissionResponse:
    istatus, avail_until, secs_left = sync_interview_expiry(sub, db)
    gen_at = getattr(sub, "questions_generated_at", None)
    qa_items = json.loads(getattr(sub, "interview_qa_json", "[]") or "[]")
    stats = json.loads(sub.project_statistics_json or "{}")
    report_data = json.loads(sub.evaluation_report_json or "{}")

    if istatus in ("processing", "pending", "expired", "failed"):
        err_msg = report_data.get("error") if istatus == "failed" and isinstance(report_data, dict) else None
        return AnalyzeSubmissionResponse(
            id=sub.id,
            is_final=bool(getattr(sub, "is_final", False)),
            passed=False,
            alignment_score=0.0,
            interview_status=istatus,
            interview_score=0.0,
            proctoring_violations=int(getattr(sub, "proctoring_violations", 0) or 0),
            questions_generated_at=gen_at.isoformat() if gen_at else None,
            interview_available_until=avail_until.isoformat() if avail_until else None,
            interview_seconds_remaining=secs_left,
            analysis_error=err_msg,
            within_deadline=bool(getattr(sub, "within_deadline", True)),
            assigned_tech_stack=json.loads(getattr(sub, "tech_stack_json", "[]") or "[]"),
            project_title=sub.project_title,
            project_summary=project_summary or {"files_analyzed": stats.get("files_deep_ranked", 0)},
            interview_questions=build_interview_prompts(qa_items) if istatus == "pending" else [],
            suggested_skills=[],
            evaluation_report=None,
            interview_qa=[],
            project_statistics=stats,
            processing_time_ms=sub.processing_time_ms or 0,
        )

    skills_data = json.loads(sub.suggested_skills_json or "[]")
    return AnalyzeSubmissionResponse(
        id=sub.id,
        is_final=bool(getattr(sub, "is_final", False)),
        passed=bool(sub.passed),
        alignment_score=float(sub.alignment_score or 0.0),
        interview_status="completed",
        interview_score=float(getattr(sub, "interview_score", 0.0) or 0.0),
        proctoring_violations=int(getattr(sub, "proctoring_violations", 0) or 0),
        questions_generated_at=gen_at.isoformat() if gen_at else None,
        interview_available_until=avail_until.isoformat() if avail_until else None,
        interview_seconds_remaining=0,
        analysis_error=None,
        within_deadline=bool(getattr(sub, "within_deadline", True)),
        assigned_tech_stack=json.loads(getattr(sub, "tech_stack_json", "[]") or "[]"),
        project_title=sub.project_title,
        project_summary=project_summary or {"files_analyzed": stats.get("files_deep_ranked", 0)},
        interview_questions=[],
        suggested_skills=[SuggestedSkill(**s) for s in skills_data if isinstance(s, dict)],
        evaluation_report=EvaluationReport(**report_data) if report_data and "summary" in report_data else None,
        interview_qa=[InterviewQAItem(**q) for q in qa_items if isinstance(q, dict)],
        project_statistics=stats,
        processing_time_ms=sub.processing_time_ms or 0,
    )


def _normalize_evaluation_output(
    raw_result: object,
    tokens_used: int,
    context: ProjectContext,
    project_title: str,
    parsed_outcomes: List[str],
    processing_time_ms: int,
) -> tuple[float, str, List[SuggestedSkill], EvaluationReport, List[dict], dict]:
    if not isinstance(raw_result, dict):
        raw_result = {}

    nested_report = raw_result.get("evaluation_report")
    if not isinstance(nested_report, dict):
        nested_report = {}

    suggested_skills_raw = raw_result.get("suggested_skills") or raw_result.get("skills") or []
    if not isinstance(suggested_skills_raw, list):
        suggested_skills_raw = []

    evaluation_skills_raw = (
        raw_result.get("evaluation_report_skills") or nested_report.get("skills") or []
    )
    if not isinstance(evaluation_skills_raw, list):
        evaluation_skills_raw = []

    summary_raw = raw_result.get("summary") or nested_report.get("summary") or {}
    if not isinstance(summary_raw, dict):
        summary_raw = {}

    alignment_score: float = _to_score(summary_raw.get("alignment_score", 0.0))
    overall_alignment: str = str(
        summary_raw.get("overall_alignment")
        or ("strong" if alignment_score >= 0.75 else "partial" if alignment_score >= PASS_THRESHOLD else "weak")
    )

    project_statistics = {
        "files_in_zip": context.metadata.get("files_in_zip", 0),
        "files_scanned": context.metadata.get("files_scanned", 0),
        "files_selected": context.metadata.get("selected_files_count", 0),
        "files_loaded": context.metadata.get("loaded_files_count", 0),
        "files_deep_ranked": context.metadata.get("deep_ranked_files_count", 0),
    }
    raw_files_map: dict = context.metadata.get("raw_files_map", {}) or {}

    suggested_skills: List[SuggestedSkill] = []
    for s in suggested_skills_raw:
        if isinstance(s, str):
            suggested_skills.append(
                SuggestedSkill(
                    skill_id=_make_skill_id(s),
                    skill_name=s,
                    confidence=0.8,
                    rationale="Detected in project source files.",
                    proof_examples=[],
                )
            )
        elif isinstance(s, dict):
            name = str(s.get("skill_name") or s.get("name") or s.get("skill") or "Unknown")
            suggested_skills.append(
                SuggestedSkill(
                    skill_id=str(s.get("skill_id") or _make_skill_id(name)),
                    skill_name=name,
                    confidence=_to_score(s.get("confidence", 0.8), 0.8),
                    rationale=str(s.get("rationale") or s.get("evidence") or ""),
                    proof_examples=_to_str_list(s.get("proof_examples") or s.get("evidence")),
                )
            )

    skill_evals: List[SkillEvaluation] = []
    interview_qa_items: List[dict] = []

    for se in evaluation_skills_raw:
        if isinstance(se, str):
            skill_evals.append(SkillEvaluation(skill_name=se, proof_examples=[], questions=[]))
            continue
        if not isinstance(se, dict):
            continue

        skill_name = str(se.get("skill_name") or se.get("name") or se.get("skill") or "Skill")
        raw_qs = se.get("questions", [])
        if not isinstance(raw_qs, list):
            raw_qs = []

        parsed_qs: List[Question] = []
        for q in raw_qs[:2]:
            if len(interview_qa_items) >= 10:
                break
            if isinstance(q, str):
                q_text, q_focus, file_ref, line_ref, key_points = q, "conceptual", None, None, []
                ref_ans = fallback_reference_answer(q_text, key_points, None, None)
            elif isinstance(q, dict):
                q_text = str(q.get("question_text") or q.get("question") or "").strip()
                if not q_text:
                    continue
                q_focus = str(q.get("question_focus") or "conceptual")
                file_ref = str(q["file_reference"]).strip() if q.get("file_reference") else None
                line_ref = str(q["line_reference"]).strip() if q.get("line_reference") else None
                key_points = _to_str_list(q.get("expected_key_points"))
                ref_ans = str(q.get("reference_answer") or "").strip() or fallback_reference_answer(
                    q_text, key_points, file_ref, line_ref
                )
            else:
                continue

            qid = f"iq-{len(interview_qa_items) + 1}"
            snippet = extract_code_snippet(raw_files_map, file_ref, line_ref)
            q_obj = Question(
                id=qid,
                question_text=q_text,
                question_focus=q_focus,
                file_reference=file_ref,
                line_reference=line_ref,
                code_snippet=snippet,
                expected_key_points=key_points,
                reference_answer=ref_ans,
            )
            parsed_qs.append(q_obj)
            interview_qa_items.append(
                InterviewQAItem(
                    id=qid,
                    skill_name=skill_name,
                    question_focus=q_focus,
                    file_reference=file_ref,
                    line_reference=line_ref,
                    code_snippet=snippet,
                    question_text=q_text,
                    expected_key_points=key_points,
                    reference_answer=ref_ans,
                ).model_dump()
            )

        skill_evals.append(
            SkillEvaluation(
                skill_name=skill_name,
                proof_examples=_to_str_list(se.get("proof_examples")),
                questions=parsed_qs,
            )
        )

    if not interview_qa_items:
        first_file = next(iter(raw_files_map.keys()), None)
        fallback_items = [
            InterviewQAItem(
                id="iq-1",
                skill_name="Architecture",
                question_focus="conceptual",
                question_text=f"Explain the overall architecture of {project_title} and how it achieves its primary outcomes.",
                expected_key_points=parsed_outcomes[:3] or ["Core component design", "Data flow"],
                reference_answer=fallback_reference_answer(
                    f"Architecture of {project_title}",
                    parsed_outcomes[:3] or ["Modular structure", "Clear data flow and separation of concerns"],
                    None,
                    None,
                ),
            ),
            InterviewQAItem(
                id="iq-2",
                skill_name=context.language or "Implementation",
                question_focus="codebase_specific",
                file_reference=first_file,
                line_reference="1-15" if first_file else None,
                code_snippet=extract_code_snippet(raw_files_map, first_file, "1-15") if first_file else None,
                question_text=(
                    f"In {first_file} (lines 1-15), why did you structure this code this way and how does it interact with the rest of your application?"
                    if first_file
                    else f"Walk through the main entry point and core logic you wrote in {project_title}."
                ),
                expected_key_points=["Imports/dependencies", "Core responsibility", "Error handling or state flow"],
                reference_answer=(
                    f"In {first_file} lines 1-15, the file initializes its module imports/configuration and defines the entry responsibility for that layer."
                    if first_file
                    else "Explains entry point responsibilities, module imports, and state or request handling."
                ),
            ),
        ]
        interview_qa_items = [item.model_dump() for item in fallback_items]

    raw_outcomes_eval = summary_raw.get("outcome_evaluation", [])
    if not isinstance(raw_outcomes_eval, list):
        raw_outcomes_eval = []

    outcome_evals: List[OutcomeEvaluation] = []
    for oe in raw_outcomes_eval:
        if isinstance(oe, str):
            outcome_evals.append(
                OutcomeEvaluation(stated_outcome=oe, status="not_verifiable", evidence=None, gap=None)
            )
        elif isinstance(oe, dict):
            outcome_evals.append(
                OutcomeEvaluation(
                    stated_outcome=str(oe.get("stated_outcome") or oe.get("outcome") or ""),
                    status=str(oe.get("status") or "not_verifiable"),
                    evidence=str(oe["evidence"]) if oe.get("evidence") is not None else None,
                    gap=str(oe["gap"]) if oe.get("gap") is not None else None,
                )
            )

    summary = Summary(
        overall_alignment=overall_alignment,
        alignment_score=alignment_score,
        narrative=str(summary_raw.get("narrative") or "Project analysis complete."),
        outcome_evaluation=outcome_evals,
        strengths=_to_str_list(summary_raw.get("strengths")),
        gaps=_to_str_list(summary_raw.get("gaps")),
    )

    evaluation_report = EvaluationReport(
        skills=skill_evals,
        summary=summary,
        metadata=Metadata(
            files_analyzed=len(context.deeply_ranked_files),
            extraction_time_ms=processing_time_ms,
            model_tokens_used=tokens_used,
        ),
    )

    return alignment_score, overall_alignment, suggested_skills, evaluation_report, interview_qa_items, project_statistics


def run_background_extraction(
    submission_id: str,
    file_path: str,
    project_title: str,
    project_description: str,
    parsed_outcomes: List[str],
    assigned_id: Optional[str],
) -> None:
    """Run 7-stage archive inspection & question synthesis asynchronously outside request latency."""
    start_time = time.time()
    db = SessionLocal()
    context = ProjectContext(
        project_title=project_title,
        project_description=project_description,
        project_outcomes="\n".join(parsed_outcomes),
        questions_per_skill=2,
        zip_path=file_path,
    )
    context.metadata["parsed_outcomes"] = parsed_outcomes

    try:
        context = zip_service.process(context)
        context = scanner_service.process(context)
        context = ranking_service.process(context)
        context = loader_service.process(context)
        context = deep_ranking_service.process(context)
        context = context_builder_service.process(context)

        raw_result, tokens_used = gemini_service.evaluate(context, parsed_outcomes)
        processing_time_ms = round((time.time() - start_time) * 1000)

        alignment_score, overall_alignment, suggested_skills, evaluation_report, interview_qa_items, project_statistics = (
            _normalize_evaluation_output(
                raw_result=raw_result,
                tokens_used=tokens_used,
                context=context,
                project_title=project_title,
                parsed_outcomes=parsed_outcomes,
                processing_time_ms=processing_time_ms,
            )
        )

        sub = db.query(ProjectSubmission).filter(ProjectSubmission.id == submission_id).first()
        if not sub:
            return

        gen_time = datetime.utcnow()
        sub.suggested_skills_json = json.dumps([s.model_dump() for s in suggested_skills])
        sub.evaluation_report_json = json.dumps(evaluation_report.model_dump())
        sub.project_statistics_json = json.dumps(project_statistics)
        sub.alignment_score = alignment_score
        sub.overall_alignment = overall_alignment
        sub.processing_time_ms = processing_time_ms
        sub.questions_generated_at = gen_time
        sub.interview_available_until = gen_time + timedelta(days=1)
        sub.interview_status = "pending"
        sub.interview_qa_json = json.dumps(interview_qa_items)

        if assigned_id:
            assigned = db.query(AssignedProject).filter(AssignedProject.id == assigned_id).first()
            if assigned and assigned.status != "passed":
                assigned.status = "interview_pending"

        db.commit()
    except Exception as exc:
        logger.exception("Background extraction failed for submission %s", submission_id)
        db.rollback()
        sub = db.query(ProjectSubmission).filter(ProjectSubmission.id == submission_id).first()
        if sub:
            sub.interview_status = "failed"
            sub.overall_alignment = "failed"
            sub.evaluation_report_json = json.dumps({"error": str(exc)})
            sub.processing_time_ms = round((time.time() - start_time) * 1000)
            if assigned_id:
                assigned = db.query(AssignedProject).filter(AssignedProject.id == assigned_id).first()
                if assigned and assigned.status == "processing":
                    assigned.status = "assigned"
            db.commit()
    finally:
        storage_service.safe_remove_file(file_path)
        storage_service.safe_remove_dir(context.extract_path)
        db.close()


def create_and_dispatch_submission(
    db: Session,
    student: Student,
    background_tasks: BackgroundTasks,
    project_title: str,
    project_description: str,
    project_outcomes: List[str],
    is_final: bool,
    zip_file: UploadFile,
) -> AnalyzeSubmissionResponse:
    if not zip_file.filename or not zip_file.filename.lower().endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only ZIP files are allowed.")

    title, desc, parsed_outcomes, assigned, within_deadline, tech_stack = validate_and_prepare_submission(
        db=db,
        student=student,
        project_title=project_title,
        project_description=project_description,
        project_outcomes=project_outcomes,
        is_final=is_final,
    )

    file_path = storage_service.save_zip_streamed(zip_file, student.id)

    submission = ProjectSubmission(
        student_id=student.id,
        topic=student.topic if hasattr(student, "topic") and student.topic else title,
        project_title=title,
        project_description=desc,
        project_outcomes="\n".join(parsed_outcomes),
        suggested_skills_json="[]",
        evaluation_report_json="{}",
        project_statistics_json="{}",
        alignment_score=0.0,
        overall_alignment="processing",
        processing_time_ms=0,
        is_final=bool(is_final),
        passed=False,
        interview_status="processing",
        interview_score=0.0,
        proctoring_violations=0,
        interview_qa_json="[]",
        assigned_project_id=assigned.id if (is_final and assigned) else None,
        within_deadline=within_deadline,
        tech_stack_json=json.dumps(tech_stack),
    )
    db.add(submission)

    if is_final and assigned:
        assigned.status = "processing"

    db.commit()
    db.refresh(submission)

    background_tasks.add_task(
        run_background_extraction,
        submission.id,
        file_path,
        title,
        desc,
        parsed_outcomes,
        assigned.id if (is_final and assigned) else None,
    )

    return build_response_from_submission(submission, db=db)


def get_topic_status_payload(db: Session, student: Student) -> dict:
    recover_stale_processing_submissions(db)
    completed_days, total_days, all_days_completed = get_student_plan_progress(db, student)
    topic_rec = find_topic_record(db, student.topic)
    assigned = get_student_assigned_project(db, student)
    now = datetime.utcnow()

    assigned_payload = None
    if assigned:
        remaining_secs = (assigned.due_at - now).total_seconds()
        assigned_payload = {
            "id": assigned.id,
            "project_name": assigned.project_name,
            "problem_statement": assigned.problem_statement,
            "tech_stack": assigned.tech_stack or [],
            "expected_outcomes": assigned.expected_outcomes or [],
            "duration_days": assigned.duration_days,
            "assigned_at": assigned.assigned_at.isoformat(),
            "due_at": assigned.due_at.isoformat(),
            "days_remaining": max(0, int(remaining_secs // 86400)),
            "hours_remaining": max(0, int((remaining_secs % 86400) // 3600)),
            "is_overdue": remaining_secs < 0 and assigned.status != "passed",
            "status": assigned.status,
            "assigned_by": assigned.assigned_by,
        }

    if assigned:
        final_project = {
            "title": assigned.project_name,
            "description": assigned.problem_statement,
            "problem_statement": assigned.problem_statement,
            "tech_stack": assigned.tech_stack or [],
            "outcomes": assigned.expected_outcomes or [],
            "duration_days": assigned.duration_days,
            "assigned_at": assigned.assigned_at.isoformat(),
            "due_at": assigned.due_at.isoformat(),
            "is_assigned_by_admin": True,
        }
    elif topic_rec and topic_rec.final_project_title:
        final_project = {
            "title": topic_rec.final_project_title,
            "description": topic_rec.final_project_description or "",
            "problem_statement": topic_rec.final_project_description or "",
            "tech_stack": [],
            "outcomes": topic_rec.final_project_outcomes or [],
            "duration_days": 7,
            "is_assigned_by_admin": False,
        }
    else:
        final_project = {
            "title": f"{student.topic} Final Capstone Project",
            "description": "Awaiting Admin Project Distribution.",
            "problem_statement": "",
            "tech_stack": [],
            "outcomes": [],
            "duration_days": 7,
            "is_assigned_by_admin": False,
        }

    all_subs = (
        db.query(ProjectSubmission)
        .filter(ProjectSubmission.student_id == student.id)
        .order_by(ProjectSubmission.submitted_at.desc())
        .all()
    )
    for s in all_subs:
        sync_interview_expiry(s, db)

    topic_lower = (student.topic or "").strip().lower()
    final_subs_for_topic = [
        s for s in all_subs
        if getattr(s, "is_final", False) and (s.topic or "").strip().lower() == topic_lower
    ]
    final_project_passed = any(
        s.passed and getattr(s, "interview_status", "completed") == "completed"
        for s in final_subs_for_topic
    )
    latest_final = final_subs_for_topic[0] if final_subs_for_topic else None

    quota = get_submission_quota_and_lock(
        db=db,
        student=student,
        assigned=assigned,
        final_project_passed=final_project_passed,
        now=now,
    )
    completed_topics = get_student_completed_topics(db, student.id)

    latest_final_payload = None
    if latest_final:
        lf_status, lf_until, lf_secs = sync_interview_expiry(latest_final, db)
        latest_final_payload = {
            "id": latest_final.id,
            "project_title": latest_final.project_title,
            "alignment_score": latest_final.alignment_score if lf_status == "completed" else 0.0,
            "overall_alignment": latest_final.overall_alignment if lf_status == "completed" else lf_status,
            "interview_status": lf_status,
            "interview_score": float(getattr(latest_final, "interview_score", 0.0) or 0.0),
            "interview_available_until": lf_until.isoformat() if lf_until else None,
            "interview_seconds_remaining": lf_secs,
            "passed": latest_final.passed if lf_status == "completed" else False,
            "within_deadline": bool(getattr(latest_final, "within_deadline", True)),
            "submitted_at": latest_final.submitted_at.isoformat() if latest_final.submitted_at else None,
        }

    return {
        "topic": student.topic,
        "completed_days": completed_days,
        "total_days": total_days,
        "all_days_completed": all_days_completed,
        "completed_topics": completed_topics,
        **quota,
        "final_project_assigned": bool(assigned),
        "assigned_project": assigned_payload,
        "final_project_unlocked": bool(all_days_completed and assigned),
        "final_project_passed": final_project_passed,
        "can_switch_topic": bool(all_days_completed and final_project_passed),
        "final_project": final_project,
        "total_submissions": len(all_subs),
        "latest_final_submission": latest_final_payload,
    }


def list_student_submissions_payload(db: Session, student: Student) -> List[dict]:
    recover_stale_processing_submissions(db)
    subs = (
        db.query(ProjectSubmission)
        .filter(ProjectSubmission.student_id == student.id)
        .order_by(ProjectSubmission.submitted_at.desc())
        .all()
    )
    results = []
    for s in subs:
        istatus, avail_until, secs_left = sync_interview_expiry(s, db)
        stats = json.loads(s.project_statistics_json or "{}")
        skills = json.loads(s.suggested_skills_json or "[]")
        report_data = json.loads(s.evaluation_report_json or "{}")
        gen_at = getattr(s, "questions_generated_at", None)
        is_completed = istatus == "completed"
        results.append({
            "id": s.id,
            "topic": s.topic,
            "project_title": s.project_title,
            "project_description": s.project_description,
            "alignment_score": s.alignment_score if is_completed else 0.0,
            "overall_alignment": s.overall_alignment if is_completed else istatus,
            "interview_status": istatus,
            "interview_score": float(getattr(s, "interview_score", 0.0) or 0.0),
            "proctoring_violations": int(getattr(s, "proctoring_violations", 0) or 0),
            "questions_generated_at": gen_at.isoformat() if gen_at else None,
            "interview_available_until": avail_until.isoformat() if avail_until else None,
            "interview_seconds_remaining": secs_left,
            "analysis_error": report_data.get("error") if istatus == "failed" and isinstance(report_data, dict) else None,
            "is_final": bool(getattr(s, "is_final", False)),
            "within_deadline": bool(getattr(s, "within_deadline", True)),
            "tech_stack": json.loads(getattr(s, "tech_stack_json", "[]") or "[]"),
            "passed": s.passed if is_completed else False,
            "files_analyzed": stats.get("files_deep_ranked", 0),
            "skills_count": len(skills) if is_completed else 0,
            "processing_time_ms": s.processing_time_ms,
            "submitted_at": s.submitted_at.isoformat() if s.submitted_at else None,
        })
    return results


def get_student_submission_detail_payload(db: Session, student: Student, submission_id: str) -> dict:
    sub = db.query(ProjectSubmission).filter(
        ProjectSubmission.id == submission_id,
        ProjectSubmission.student_id == student.id,
    ).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found.")

    istatus, avail_until, secs_left = sync_interview_expiry(sub, db)
    qa_items = json.loads(getattr(sub, "interview_qa_json", "[]") or "[]")
    report_data = json.loads(sub.evaluation_report_json or "{}")
    gen_at = getattr(sub, "questions_generated_at", None)
    is_completed = istatus == "completed"

    return {
        "id": sub.id,
        "topic": sub.topic,
        "project_title": sub.project_title,
        "project_description": sub.project_description,
        "project_outcomes": sub.project_outcomes,
        "interview_status": istatus,
        "interview_score": float(getattr(sub, "interview_score", 0.0) or 0.0),
        "proctoring_violations": int(getattr(sub, "proctoring_violations", 0) or 0),
        "questions_generated_at": gen_at.isoformat() if gen_at else None,
        "interview_available_until": avail_until.isoformat() if avail_until else None,
        "interview_seconds_remaining": secs_left,
        "analysis_error": report_data.get("error") if istatus == "failed" and isinstance(report_data, dict) else None,
        "interview_questions": [p.model_dump() for p in build_interview_prompts(qa_items)] if istatus == "pending" else [],
        "interview_qa": qa_items if is_completed else [],
        "suggested_skills": json.loads(sub.suggested_skills_json or "[]") if is_completed else [],
        "evaluation_report": report_data if is_completed else None,
        "project_statistics": json.loads(sub.project_statistics_json or "{}"),
        "alignment_score": sub.alignment_score if is_completed else 0.0,
        "overall_alignment": sub.overall_alignment if is_completed else istatus,
        "is_final": bool(getattr(sub, "is_final", False)),
        "within_deadline": bool(getattr(sub, "within_deadline", True)),
        "tech_stack": json.loads(getattr(sub, "tech_stack_json", "[]") or "[]"),
        "passed": sub.passed if is_completed else False,
        "processing_time_ms": sub.processing_time_ms,
        "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
    }
