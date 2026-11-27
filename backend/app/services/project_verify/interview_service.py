"""Project defense interview service: line snippet extraction, 24h expiry, prompt safety, and grading."""

import json
import os
import re
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.assigned_project import AssignedProject
from app.models.project_submission import ProjectSubmission
from app.models.project_verify.response_models import (
    InterviewQuestionPrompt,
    InterviewSubmitRequest,
)
from app.models.student import Student
from app.services.project_verify.quota_service import PASS_THRESHOLD


def extract_code_snippet(raw_files_map: dict, file_ref: Optional[str], line_ref: Optional[str]) -> Optional[str]:
    if not raw_files_map or not file_ref:
        return None
    target = file_ref.strip().replace("\\", "/").lstrip("./")
    matched_content: Optional[str] = raw_files_map.get(file_ref) or raw_files_map.get(target)
    if matched_content is None:
        target_base = os.path.basename(target)
        for path_key, content in raw_files_map.items():
            norm_key = path_key.replace("\\", "/")
            if norm_key == target or norm_key.endswith("/" + target) or target.endswith("/" + norm_key):
                matched_content = content
                break
            if os.path.basename(norm_key) == target_base and matched_content is None:
                matched_content = content
    if not matched_content:
        return None

    lines = matched_content.splitlines()
    total = len(lines)
    if total == 0:
        return None

    nums = [int(n) for n in re.findall(r"\d+", line_ref or "") if int(n) > 0]
    if nums:
        start_line = min(total, max(1, nums[0]))
        end_line = min(total, max(start_line, nums[1] if len(nums) > 1 else start_line))
        win_start = max(1, start_line - 2)
        win_end = min(total, max(end_line + 2, win_start + 12))
        if win_end - win_start + 1 > 18:
            win_end = win_start + 17
    else:
        win_start = 1
        win_end = min(total, 14)

    return "\n".join(f"L{idx}: {lines[idx - 1]}" for idx in range(win_start, win_end + 1))


def fallback_reference_answer(
    question_text: str,
    key_points: List[str],
    file_ref: Optional[str],
    line_ref: Optional[str],
) -> str:
    loc = f"In {file_ref}" + (f" (lines {line_ref})" if line_ref else "") if file_ref else "In this implementation"
    if key_points:
        return f"{loc}, the key aspects are: {'; '.join(key_points)}."
    return f"{loc}, the student should clearly explain the technical purpose, control flow, and design rationale behind: {question_text}"


def build_interview_prompts(qa_items: List[dict]) -> List[InterviewQuestionPrompt]:
    """Return safe question prompts stripped of reference_answer and expected_key_points."""
    prompts: List[InterviewQuestionPrompt] = []
    for item in qa_items:
        if not isinstance(item, dict):
            continue
        prompts.append(
            InterviewQuestionPrompt(
                id=str(item.get("id") or f"iq-{len(prompts) + 1}"),
                skill_name=str(item.get("skill_name") or "General"),
                question_focus=str(item.get("question_focus") or "conceptual"),
                file_reference=item.get("file_reference"),
                line_reference=item.get("line_reference"),
                code_snippet=item.get("code_snippet"),
                question_text=str(item.get("question_text") or ""),
            )
        )
    return prompts


def sync_interview_expiry(
    sub: ProjectSubmission,
    db: Optional[Session] = None,
) -> tuple[str, Optional[datetime], int]:
    """Enforce 24-hour (1-day) availability window after interview questions are generated."""
    istatus = getattr(sub, "interview_status", "completed")
    avail_until = getattr(sub, "interview_available_until", None)
    now = datetime.utcnow()

    if istatus == "pending":
        if avail_until is None:
            base = getattr(sub, "questions_generated_at", None) or sub.submitted_at or now
            avail_until = base + timedelta(days=1)
        secs_left = int((avail_until - now).total_seconds())
        if secs_left <= 0:
            if db is not None:
                sub.interview_status = "expired"
                sub.passed = False
                sub.interview_score = 0.0
                if sub.assigned_project_id:
                    assigned = db.query(AssignedProject).filter(
                        AssignedProject.id == sub.assigned_project_id
                    ).first()
                    if assigned and assigned.status in ("interview_pending", "processing"):
                        assigned.status = "needs_revision"
                db.commit()
            return "expired", avail_until, 0
        return "pending", avail_until, secs_left

    if istatus == "expired":
        return "expired", avail_until, 0
    return istatus, avail_until, 0


def get_interview_questions_payload(db: Session, student: Student, submission_id: str) -> dict:
    sub = db.query(ProjectSubmission).filter(
        ProjectSubmission.id == submission_id,
        ProjectSubmission.student_id == student.id,
    ).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found.")

    istatus, avail_until, secs_left = sync_interview_expiry(sub, db)
    if istatus == "expired":
        raise HTTPException(
            status_code=410,
            detail="Your 1-day (24-hour) interview availability window has expired.",
        )
    if istatus == "failed":
        raise HTTPException(
            status_code=422,
            detail="Codebase extraction failed for this submission.",
        )

    qa_items = json.loads(getattr(sub, "interview_qa_json", "[]") or "[]")
    return {
        "submission_id": sub.id,
        "project_title": sub.project_title,
        "topic": sub.topic,
        "is_final": bool(getattr(sub, "is_final", False)),
        "interview_status": istatus,
        "interview_available_until": avail_until.isoformat() if avail_until else None,
        "interview_seconds_remaining": secs_left,
        "questions": [p.model_dump() for p in build_interview_prompts(qa_items)] if istatus == "pending" else [],
    }


def grade_and_complete_interview(
    db: Session,
    student: Student,
    submission_id: str,
    body: InterviewSubmitRequest,
    gemini_service,
) -> ProjectSubmission:
    """Validate 24h window, grade answers against stored reference answers, and persist verdict."""
    sub = db.query(ProjectSubmission).filter(
        ProjectSubmission.id == submission_id,
        ProjectSubmission.student_id == student.id,
    ).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found.")

    istatus, _, _ = sync_interview_expiry(sub, db)
    if istatus == "completed":
        return sub
    if istatus == "processing":
        raise HTTPException(status_code=409, detail="Project analysis is still processing in the background.")
    if istatus == "expired":
        raise HTTPException(
            status_code=410,
            detail="Interview window expired. The interview is only available within 1 day (24 hours) after question generation.",
        )
    if istatus == "failed":
        raise HTTPException(status_code=422, detail="Project analysis failed; interview cannot be submitted.")

    qa_items: List[dict] = json.loads(getattr(sub, "interview_qa_json", "[]") or "[]")
    answer_map = {a.question_id: a.student_answer for a in body.answers}
    for item in qa_items:
        item["student_answer"] = answer_map.get(item.get("id", ""), "").strip()

    graded_qa = gemini_service.grade_interview_answers(sub.project_title, qa_items) if qa_items else []
    if graded_qa:
        interview_score = round(
            sum(float(item.get("score", 0)) for item in graded_qa) / (len(graded_qa) * 100.0),
            2,
        )
    else:
        interview_score = 0.0

    passed = bool(sub.alignment_score >= PASS_THRESHOLD and interview_score >= 0.5)

    sub.interview_status = "completed"
    sub.interview_score = interview_score
    sub.proctoring_violations = max(0, int(body.proctoring_violations or 0))
    sub.interview_qa_json = json.dumps(graded_qa)
    sub.passed = passed

    if sub.assigned_project_id:
        assigned = db.query(AssignedProject).filter(AssignedProject.id == sub.assigned_project_id).first()
        if assigned:
            assigned.status = "passed" if passed else "needs_revision"

    db.commit()
    db.refresh(sub)
    return sub
