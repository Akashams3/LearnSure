"""Submission eligibility, daily quota policy, and Admin Final Capstone lock service."""

import re
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.assigned_project import AssignedProject
from app.models.project_submission import ProjectSubmission
from app.models.quiz import Topic
from app.models.student import Student
from app.models.study_plan import StudyPlan
from app.routers.topics import ensure_default_topics_and_lessons

PASS_THRESHOLD = 0.6


def parse_project_outcomes(project_outcomes: str | List[str]) -> List[str]:
    raw_values = project_outcomes if isinstance(project_outcomes, list) else [project_outcomes]
    parsed: List[str] = []
    for raw_value in raw_values:
        for line in re.split(r"\r?\n", raw_value or ""):
            line = line.strip()
            if not line:
                continue
            line = re.sub(r"^(?:\d+\.|\*|-)?\s*", "", line).strip()
            for outcome in re.split(r"\s*[,;]\s*", line):
                outcome = outcome.strip()
                if outcome:
                    parsed.append(outcome)
    return parsed


def parse_description_claims(project_description: str) -> List[str]:
    desc = (project_description or "").lower()
    claims: List[str] = []
    if any(t in desc for t in ["auth", "authentication", "login", "jwt", "session"]):
        claims.append("Authentication")
    if any(t in desc for t in ["postgres", "postgresql"]):
        claims.append("PostgreSQL")
    elif "mysql" in desc:
        claims.append("MySQL")
    elif any(t in desc for t in ["database", "sql"]):
        claims.append("Database")
    if any(t in desc for t in ["backend route", "routing", "rest"]):
        claims.append("Backend Routes")
    return claims


def merge_outcomes(*groups: List[str]) -> List[str]:
    merged: List[str] = []
    seen: set = set()
    for group in groups:
        for outcome in group:
            key = re.sub(r"[^a-z0-9]+", "", outcome.lower())
            if key and key not in seen:
                seen.add(key)
                merged.append(outcome)
    return merged


def find_topic_record(db: Session, topic_name: str) -> Optional[Topic]:
    ensure_default_topics_and_lessons(db)
    if not topic_name:
        return None
    topics = db.query(Topic).all()
    target = topic_name.strip().lower()
    for t in topics:
        if t.title.strip().lower() == target or t.id.strip().lower() == target:
            return t
    for t in topics:
        if target in t.title.strip().lower() or t.title.strip().lower() in target:
            return t
    return None


def get_student_plan_progress(db: Session, student: Student) -> tuple[int, int, bool]:
    plans = (
        db.query(StudyPlan)
        .filter(StudyPlan.student_id == student.id)
        .order_by(StudyPlan.generated_at.desc())
        .all()
    )
    target = (student.topic or "").strip().lower()
    active_plan = next(
        (p for p in plans if (p.topic or "").strip().lower() == target),
        plans[0] if plans else None,
    )
    if not active_plan or not active_plan.modules:
        return 0, 0, False
    total = len(active_plan.modules)
    completed = sum(1 for m in active_plan.modules if m.completed)
    return completed, total, (total > 0 and completed == total)


def get_student_assigned_project(db: Session, student: Student) -> Optional[AssignedProject]:
    topic_lower = (student.topic or "").strip().lower()
    assigned_list = (
        db.query(AssignedProject)
        .filter(AssignedProject.student_id == student.id)
        .order_by(AssignedProject.assigned_at.desc())
        .all()
    )
    return next(
        (a for a in assigned_list if (a.topic or "").strip().lower() == topic_lower),
        None,
    )


def get_submission_quota_and_lock(
    db: Session,
    student: Student,
    assigned: Optional[AssignedProject],
    final_project_passed: bool,
    now: Optional[datetime] = None,
) -> dict:
    """Enforce max 1 non-failed project submission per UTC day and protect Final Capstone last-day slot."""
    now = now or datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    next_reset = today_start + timedelta(days=1)

    todays_subs = (
        db.query(ProjectSubmission)
        .filter(
            ProjectSubmission.student_id == student.id,
            ProjectSubmission.submitted_at >= today_start,
            ProjectSubmission.submitted_at < next_reset,
            ProjectSubmission.interview_status != "failed",
        )
        .all()
    )
    used_today = len(todays_subs)
    daily_limit = 1
    can_submit_today = used_today < daily_limit

    practice_blocked = False
    practice_block_reason: Optional[str] = None
    if assigned and not final_project_passed:
        seconds_left = (assigned.due_at - now).total_seconds()
        if assigned.due_at.date() <= now.date() or seconds_left <= 86460:
            practice_blocked = True
            practice_block_reason = (
                "Practice Lab submissions are disabled on the final day of your Admin Final Capstone "
                "Project so your 1-per-day submission slot stays available for the Final Capstone."
            )

    return {
        "daily_submissions_used": used_today,
        "daily_submission_limit": daily_limit,
        "can_submit_today": can_submit_today,
        "next_submission_reset_at": next_reset.isoformat(),
        "practice_blocked_on_final_day": practice_blocked,
        "practice_block_reason": practice_block_reason,
    }


def validate_and_prepare_submission(
    db: Session,
    student: Student,
    project_title: str,
    project_description: str,
    project_outcomes: List[str],
    is_final: bool,
) -> tuple[str, str, List[str], Optional[AssignedProject], bool, List[str]]:
    """Validate daily quota, final-day rules, capstone eligibility, and normalize prompt inputs."""
    now = datetime.utcnow()
    assigned = get_student_assigned_project(db, student)
    within_deadline = True
    assigned_tech_stack: List[str] = []

    topic_lower = (student.topic or "").strip().lower()
    final_subs = (
        db.query(ProjectSubmission)
        .filter(
            ProjectSubmission.student_id == student.id,
            ProjectSubmission.is_final == True,
        )
        .all()
    )
    final_project_passed = any(
        s.passed
        and getattr(s, "interview_status", "completed") == "completed"
        and (s.topic or "").strip().lower() == topic_lower
        for s in final_subs
    )

    quota = get_submission_quota_and_lock(
        db=db,
        student=student,
        assigned=assigned,
        final_project_passed=final_project_passed,
        now=now,
    )
    if not quota["can_submit_today"]:
        raise HTTPException(
            status_code=429,
            detail="Daily submission limit reached: you can submit only 1 project per day. Please try again tomorrow.",
        )

    if not is_final and quota["practice_blocked_on_final_day"]:
        raise HTTPException(status_code=403, detail=quota["practice_block_reason"])

    if is_final:
        completed_days, total_days, all_days_completed = get_student_plan_progress(db, student)
        if not all_days_completed:
            raise HTTPException(
                status_code=403,
                detail=f"Complete all days of learning ({completed_days}/{total_days} done) before submitting your Final Capstone Project.",
            )
        if not assigned:
            raise HTTPException(
                status_code=403,
                detail="Your administrator has not distributed your Final Capstone Project yet. Once assigned in Project Distribution, you can submit it here.",
            )
        project_title = assigned.project_name
        assigned_tech_stack = assigned.tech_stack or []
        within_deadline = now <= assigned.due_at
        tech_outcomes = [f"Uses required technology: {tech}" for tech in assigned_tech_stack]
        project_description = (
            f"Problem Statement: {assigned.problem_statement}\n"
            f"Required Tech Stack: {', '.join(assigned_tech_stack)}\n"
            f"Student Notes: {project_description}".strip()
        )
        parsed_outcomes = merge_outcomes(
            assigned.expected_outcomes or [],
            tech_outcomes,
            parse_project_outcomes(project_outcomes),
        )
    else:
        parsed_outcomes = merge_outcomes(
            parse_project_outcomes(project_outcomes),
            parse_description_claims(project_description),
        )

    if not parsed_outcomes:
        raise HTTPException(status_code=400, detail="Stated outcomes must not be empty.")

    return project_title, project_description, parsed_outcomes, assigned, within_deadline, assigned_tech_stack
