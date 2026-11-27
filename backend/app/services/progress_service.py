from datetime import datetime, date, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.student import Student
from app.models.progress import ActivityLog
from app.models.quiz import QuizAttempt
from app.models.study_plan import StudyModule
from app.schemas.progress import StudentProgressResponse, ActivityEntryResponse, DayActivity


def log_activity(
    db: Session,
    student_id: str,
    activity_type: str,
    title: str,
    detail: str,
    minutes: int = 15,
    score_percentage: Optional[float] = None
) -> ActivityLog:
    """Helper to record student learning activities."""
    today_iso = datetime.utcnow().strftime("%Y-%m-%d")
    log = ActivityLog(
        student_id=student_id,
        date_iso=today_iso,
        timestamp=datetime.utcnow(),
        type=activity_type,
        title=title,
        detail=detail,
        minutes=minutes,
        score_percentage=score_percentage
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def get_student_progress_data(db: Session, student: Student) -> StudentProgressResponse:
    """Calculate comprehensive progress stats for a student."""
    # 1. Total minutes learned
    total_minutes = (
        db.query(func.sum(ActivityLog.minutes))
        .filter(ActivityLog.student_id == student.id)
        .scalar()
        or 0
    )

    # 2. Modules completed
    modules_count = (
        db.query(func.count(StudyModule.id))
        .join(StudyModule.plan)
        .filter(StudyModule.completed == True)
        .scalar()
        or 0
    )

    # 3. Quizzes completed and average score
    attempts = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.student_id == student.id)
        .all()
    )
    quizzes_count = len(attempts)
    avg_score = (
        round(sum(a.percentage for a in attempts) / quizzes_count, 1)
        if quizzes_count > 0
        else 0.0
    )

    # 4. Activity log
    activities = (
        db.query(ActivityLog)
        .filter(ActivityLog.student_id == student.id)
        .order_by(ActivityLog.timestamp.desc())
        .limit(50)
        .all()
    )

    activity_log_responses = [
        ActivityEntryResponse(
            id=act.id,
            date_iso=act.date_iso,
            timestamp=act.timestamp.isoformat(),
            type=act.type,
            title=act.title,
            detail=act.detail,
            minutes=act.minutes,
            score_percentage=act.score_percentage
        )
        for act in activities
    ]

    # 5. Last 7 days activity breakdown
    today = date.today()
    last_7_days: List[DayActivity] = []
    
    # Query minutes grouped by date_iso for the student
    seven_days_ago_iso = (today - timedelta(days=6)).strftime("%Y-%m-%d")
    daily_records = (
        db.query(ActivityLog.date_iso, func.sum(ActivityLog.minutes))
        .filter(
            ActivityLog.student_id == student.id,
            ActivityLog.date_iso >= seven_days_ago_iso
        )
        .group_by(ActivityLog.date_iso)
        .all()
    )
    daily_map = {rec[0]: int(rec[1] or 0) for rec in daily_records}

    for offset in range(6, -1, -1):
        dt = today - timedelta(days=offset)
        d_iso = dt.strftime("%Y-%m-%d")
        day_label = dt.strftime("%a")  # e.g., "Mon", "Tue"
        mins = daily_map.get(d_iso, 0)
        last_7_days.append(
            DayActivity(
                day_label=day_label,
                date_iso=d_iso,
                minutes=mins
            )
        )

    return StudentProgressResponse(
        streak_days=student.streak_days,
        last_active_date=str(student.last_active_date),
        level=student.level,
        total_minutes_learned=int(total_minutes),
        modules_completed=int(modules_count),
        quizzes_completed=quizzes_count,
        average_score=avg_score,
        activity_log=activity_log_responses,
        last_7_days=last_7_days
    )
