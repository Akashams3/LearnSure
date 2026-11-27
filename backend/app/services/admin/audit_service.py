"""Admin assessment audits, project submission audits, and Final Capstone project distribution service."""

import json
from datetime import datetime, timedelta
from typing import Any, Dict, List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.assigned_project import AssignedProject
from app.models.project_submission import ProjectSubmission
from app.models.quiz import PlacementResult, QuizAttempt
from app.models.student import Student
from app.models.study_plan import StudyPlan


def _build_question_review_breakdown(questions_data: list, submitted_answers: list) -> List[Dict[str, Any]]:
    breakdown: List[Dict[str, Any]] = []
    for i, q in enumerate(questions_data or []):
        opts = q.get("options") or q.get("options_list") or []
        if isinstance(opts, dict):
            opts = list(opts.values())
        user_choice = submitted_answers[i] if i < len(submitted_answers) else -1
        corr_idx = q.get("correct_index", 0)
        breakdown.append({
            "question_id": q.get("id", f"q-{i+1}"),
            "question": q.get("question", ""),
            "options": opts,
            "student_answer_index": user_choice,
            "student_answer_text": opts[user_choice] if 0 <= user_choice < len(opts) else "No answer",
            "correct_answer_index": corr_idx,
            "correct_answer_text": opts[corr_idx] if 0 <= corr_idx < len(opts) else "Unknown",
            "is_correct": user_choice == corr_idx,
            "explanation": q.get("explanation", ""),
            "concept_tag": q.get("concept_tag", ""),
        })
    return breakdown


def get_all_assessments_audit(db: Session) -> List[Dict[str, Any]]:
    """Retrieve all student assessments (diagnostic placement + practice quizzes) for admin review."""
    items = []

    for p in db.query(PlacementResult).order_by(PlacementResult.completed_at.desc()).all():
        student = db.query(Student).filter(Student.id == p.student_id).first()
        items.append({
            "id": p.id,
            "type": "placement",
            "studentId": p.student_id,
            "studentName": student.name if student else "Unknown Student",
            "studentEmail": student.email if student else "Unknown Email",
            "title": p.quiz_title or f"{p.topic} Placement Assessment",
            "topic": p.topic,
            "difficulty": p.assigned_level or "All Levels",
            "score": p.score,
            "total": p.total,
            "percentage": p.percentage,
            "assignedLevel": p.assigned_level,
            "completedAt": p.completed_at.isoformat() if p.completed_at else "",
            "questionsCount": len(p.questions_data) if p.questions_data else p.total,
        })

    for a in db.query(QuizAttempt).order_by(QuizAttempt.completed_at.desc()).all():
        student = db.query(Student).filter(Student.id == a.student_id).first()
        items.append({
            "id": a.id,
            "type": getattr(a, "quiz_type", "practice") or "practice",
            "studentId": a.student_id,
            "studentName": student.name if student else "Unknown Student",
            "studentEmail": student.email if student else "Unknown Email",
            "title": a.quiz_title or f"{a.topic} Practice Quiz",
            "topic": a.topic,
            "difficulty": a.difficulty or "Beginner",
            "score": a.score,
            "total": a.total,
            "percentage": a.percentage,
            "assignedLevel": a.difficulty,
            "completedAt": a.completed_at.isoformat() if a.completed_at else "",
            "questionsCount": len(a.questions_data) if a.questions_data else a.total,
        })

    items.sort(key=lambda x: x.get("completedAt", ""), reverse=True)
    return items


def get_assessment_audit_detail(assessment_type: str, assessment_id: str, db: Session) -> Dict[str, Any]:
    """Retrieve question-by-question audit review for a specific placement or quiz record."""
    p = db.query(PlacementResult).filter(PlacementResult.id == assessment_id).first()
    if p:
        student = db.query(Student).filter(Student.id == p.student_id).first()
        breakdown = p.review_breakdown or _build_question_review_breakdown(p.questions_data or [], p.submitted_answers or [])
        return {
            "id": p.id,
            "type": "placement",
            "studentId": p.student_id,
            "studentName": student.name if student else "Unknown Student",
            "studentEmail": student.email if student else "Unknown Email",
            "title": p.quiz_title or f"{p.topic} Diagnostic Placement",
            "topic": p.topic,
            "difficulty": p.assigned_level or "All Levels",
            "score": p.score,
            "total": p.total,
            "percentage": p.percentage,
            "assignedLevel": p.assigned_level,
            "summary": p.summary or f"Diagnostic placement assessment in {p.topic}. Assigned level: {p.assigned_level}.",
            "weakAreas": p.weak_areas or [],
            "strongAreas": p.strong_areas or [],
            "completedAt": p.completed_at.isoformat() if p.completed_at else "",
            "reviewBreakdown": breakdown,
        }

    a = db.query(QuizAttempt).filter(QuizAttempt.id == assessment_id).first()
    if a:
        student = db.query(Student).filter(Student.id == a.student_id).first()
        breakdown = a.review_breakdown or _build_question_review_breakdown(a.questions_data or [], a.selected_answers or [])
        q_type = getattr(a, "quiz_type", "practice") or "practice"
        title_prefix = "Milestone Assessment" if q_type == "placement" else "Practice Quiz"
        return {
            "id": a.id,
            "type": q_type,
            "studentId": a.student_id,
            "studentName": student.name if student else "Unknown Student",
            "studentEmail": student.email if student else "Unknown Email",
            "title": a.quiz_title or f"{a.topic} {title_prefix}",
            "topic": a.topic,
            "difficulty": a.difficulty or "Beginner",
            "score": a.score,
            "total": a.total,
            "percentage": a.percentage,
            "assignedLevel": a.difficulty,
            "summary": f"{title_prefix} in {a.topic}. Scored {a.score}/{a.total} ({a.percentage}%).",
            "weakAreas": a.weak_areas or [],
            "strongAreas": a.strong_areas or [],
            "completedAt": a.completed_at.isoformat() if a.completed_at else "",
            "reviewBreakdown": breakdown,
        }

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Assessment '{assessment_id}' not found in placement or quiz records.",
    )


def list_all_project_submissions(db: Session) -> List[Dict[str, Any]]:
    """Retrieve all student project submissions with student metadata for admin oversight."""
    subs = db.query(ProjectSubmission).order_by(ProjectSubmission.submitted_at.desc()).all()
    items: List[Dict[str, Any]] = []
    for s in subs:
        student = db.query(Student).filter(Student.id == s.student_id).first()
        stats = json.loads(s.project_statistics_json or "{}")
        skills = json.loads(s.suggested_skills_json or "[]")
        items.append({
            "id": s.id,
            "studentId": s.student_id,
            "studentName": student.name if student else "Unknown Student",
            "studentEmail": student.email if student else "Unknown Email",
            "topic": s.topic,
            "projectTitle": s.project_title,
            "projectDescription": s.project_description or "",
            "isFinal": bool(getattr(s, "is_final", False)),
            "withinDeadline": bool(getattr(s, "within_deadline", True)),
            "techStack": json.loads(getattr(s, "tech_stack_json", "[]") or "[]"),
            "alignmentScore": s.alignment_score,
            "overallAlignment": s.overall_alignment,
            "interviewStatus": getattr(s, "interview_status", "completed"),
            "interviewScore": float(getattr(s, "interview_score", 0.0) or 0.0),
            "proctoringViolations": int(getattr(s, "proctoring_violations", 0) or 0),
            "passed": bool(s.passed),
            "skillsCount": len(skills),
            "filesAnalyzed": stats.get("files_deep_ranked", 0),
            "processingTimeMs": s.processing_time_ms,
            "submittedAt": s.submitted_at.isoformat() if s.submitted_at else "",
        })
    return items


def get_project_submission_detail(submission_id: str, db: Session) -> Dict[str, Any]:
    """Retrieve complete AI code & interview Q&A comparison audit for a specific student project submission."""
    sub = db.query(ProjectSubmission).filter(ProjectSubmission.id == submission_id).first()
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project submission '{submission_id}' not found.",
        )
    student = db.query(Student).filter(Student.id == sub.student_id).first()
    return {
        "id": sub.id,
        "studentId": sub.student_id,
        "studentName": student.name if student else "Unknown Student",
        "studentEmail": student.email if student else "Unknown Email",
        "topic": sub.topic,
        "projectTitle": sub.project_title,
        "projectDescription": sub.project_description or "",
        "projectOutcomes": sub.project_outcomes or "",
        "isFinal": bool(getattr(sub, "is_final", False)),
        "withinDeadline": bool(getattr(sub, "within_deadline", True)),
        "techStack": json.loads(getattr(sub, "tech_stack_json", "[]") or "[]"),
        "alignmentScore": sub.alignment_score,
        "overallAlignment": sub.overall_alignment,
        "interviewStatus": getattr(sub, "interview_status", "completed"),
        "interviewScore": float(getattr(sub, "interview_score", 0.0) or 0.0),
        "proctoringViolations": int(getattr(sub, "proctoring_violations", 0) or 0),
        "interviewQa": json.loads(getattr(sub, "interview_qa_json", "[]") or "[]"),
        "passed": bool(sub.passed),
        "processingTimeMs": sub.processing_time_ms,
        "submittedAt": sub.submitted_at.isoformat() if sub.submitted_at else "",
        "suggestedSkills": json.loads(sub.suggested_skills_json or "[]"),
        "evaluationReport": json.loads(sub.evaluation_report_json or "{}"),
        "projectStatistics": json.loads(sub.project_statistics_json or "{}"),
    }


def list_project_distribution(db: Session) -> List[Dict[str, Any]]:
    """List students, highlight 100% day completion, and surface assigned Final Projects."""
    students = db.query(Student).filter(Student.role == "student").order_by(Student.created_at.desc()).all()
    now = datetime.utcnow()
    items: List[Dict[str, Any]] = []

    for s in students:
        plans = (
            db.query(StudyPlan)
            .filter(StudyPlan.student_id == s.id)
            .order_by(StudyPlan.generated_at.desc())
            .all()
        )
        topic_lower = (s.topic or "").strip().lower()
        active_plan = next(
            (p for p in plans if (p.topic or "").strip().lower() == topic_lower),
            plans[0] if plans else None,
        )
        total_days = len(active_plan.modules) if active_plan and active_plan.modules else 0
        completed_days = (
            sum(1 for m in active_plan.modules if m.completed)
            if active_plan and active_plan.modules
            else 0
        )
        all_days_completed = total_days > 0 and completed_days == total_days

        assigned_list = (
            db.query(AssignedProject)
            .filter(AssignedProject.student_id == s.id)
            .order_by(AssignedProject.assigned_at.desc())
            .all()
        )
        assigned = next(
            (a for a in assigned_list if (a.topic or "").strip().lower() == topic_lower),
            None,
        )

        assigned_payload = None
        if assigned:
            remaining_secs = (assigned.due_at - now).total_seconds()
            assigned_payload = {
                "id": assigned.id,
                "projectName": assigned.project_name,
                "problemStatement": assigned.problem_statement,
                "techStack": assigned.tech_stack or [],
                "expectedOutcomes": assigned.expected_outcomes or [],
                "durationDays": assigned.duration_days,
                "assignedAt": assigned.assigned_at.isoformat(),
                "dueAt": assigned.due_at.isoformat(),
                "daysRemaining": max(0, int(remaining_secs // 86400)),
                "hoursRemaining": max(0, int((remaining_secs % 86400) // 3600)),
                "isOverdue": remaining_secs < 0 and assigned.status != "passed",
                "status": assigned.status,
            }

        final_subs = (
            db.query(ProjectSubmission)
            .filter(
                ProjectSubmission.student_id == s.id,
                ProjectSubmission.is_final == True,
            )
            .order_by(ProjectSubmission.submitted_at.desc())
            .all()
        )
        latest_final = next(
            (sub for sub in final_subs if (sub.topic or "").strip().lower() == topic_lower),
            None,
        )

        items.append({
            "studentId": s.id,
            "studentName": s.name,
            "studentEmail": s.email,
            "topic": s.topic,
            "level": s.level,
            "completedDays": completed_days,
            "totalDays": total_days,
            "allDaysCompleted": all_days_completed,
            "readyForDistribution": all_days_completed and assigned is None,
            "assignedProject": assigned_payload,
            "latestFinalSubmission": {
                "id": latest_final.id,
                "alignmentScore": latest_final.alignment_score,
                "passed": bool(latest_final.passed),
                "withinDeadline": bool(getattr(latest_final, "within_deadline", True)),
                "submittedAt": latest_final.submitted_at.isoformat() if latest_final.submitted_at else None,
            } if latest_final else None,
        })

    items.sort(
        key=lambda x: (
            0 if x["readyForDistribution"] else (1 if x["allDaysCompleted"] else 2),
            -x["completedDays"],
        )
    )
    return items


def assign_project_to_student(data: dict, admin: Student, db: Session) -> Dict[str, Any]:
    """Assign or update a personalized Final Capstone Project (with 1-week duration & tech stack)."""
    student_id = data.get("studentId") or data.get("student_id")
    if not student_id:
        raise HTTPException(status_code=400, detail="studentId is required.")

    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    topic = (data.get("topic") or student.topic or "").strip()
    project_name = (data.get("projectName") or data.get("project_name") or "").strip()
    problem_statement = (data.get("problemStatement") or data.get("problem_statement") or "").strip()

    if not project_name:
        raise HTTPException(status_code=400, detail="Project name is required.")
    if not problem_statement:
        raise HTTPException(status_code=400, detail="Problem statement is required.")

    raw_tech = data.get("techStack", data.get("tech_stack", []))
    tech_stack = (
        [t.strip() for t in raw_tech.split(",") if t.strip()]
        if isinstance(raw_tech, str)
        else [str(t).strip() for t in (raw_tech or []) if str(t).strip()]
    )
    if not tech_stack:
        raise HTTPException(status_code=400, detail="At least one required tech stack item must be provided.")

    raw_outcomes = data.get("expectedOutcomes", data.get("expected_outcomes", []))
    expected_outcomes = (
        [o.strip() for o in raw_outcomes.splitlines() if o.strip()]
        if isinstance(raw_outcomes, str)
        else [str(o).strip() for o in (raw_outcomes or []) if str(o).strip()]
    )
    if not expected_outcomes:
        expected_outcomes = [
            f"Implement solution for: {project_name}",
            f"Use required tech stack: {', '.join(tech_stack)}",
            "Clean modular architecture with error handling",
        ]

    duration_days = max(1, min(30, int(data.get("durationDays", data.get("duration_days", 7)) or 7)))
    now = datetime.utcnow()
    due_at = now + timedelta(days=duration_days)

    existing_list = (
        db.query(AssignedProject)
        .filter(AssignedProject.student_id == student.id)
        .order_by(AssignedProject.assigned_at.desc())
        .all()
    )
    existing = next(
        (a for a in existing_list if (a.topic or "").strip().lower() == topic.lower()),
        None,
    )

    if existing:
        existing.project_name = project_name
        existing.problem_statement = problem_statement
        existing.tech_stack = tech_stack
        existing.expected_outcomes = expected_outcomes
        existing.duration_days = duration_days
        existing.assigned_at = now
        existing.due_at = due_at
        existing.assigned_by = admin.name
        if existing.status != "passed":
            existing.status = "assigned"
        record = existing
    else:
        record = AssignedProject(
            student_id=student.id,
            topic=topic,
            project_name=project_name,
            problem_statement=problem_statement,
            tech_stack=tech_stack,
            expected_outcomes=expected_outcomes,
            duration_days=duration_days,
            assigned_at=now,
            due_at=due_at,
            status="assigned",
            assigned_by=admin.name,
        )
        db.add(record)

    db.commit()
    db.refresh(record)

    return {
        "id": record.id,
        "studentId": record.student_id,
        "topic": record.topic,
        "projectName": record.project_name,
        "problemStatement": record.problem_statement,
        "techStack": record.tech_stack or [],
        "expectedOutcomes": record.expected_outcomes or [],
        "durationDays": record.duration_days,
        "assignedAt": record.assigned_at.isoformat(),
        "dueAt": record.due_at.isoformat(),
        "status": record.status,
    }
