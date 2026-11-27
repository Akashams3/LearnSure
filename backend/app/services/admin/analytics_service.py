"""Admin analytics, overview KPIs, and student directory service."""

from datetime import date, timedelta
from typing import Any, Dict, List
from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.assigned_project import AssignedProject
from app.models.progress import ActivityLog, PlatformDailyMetric
from app.models.project_submission import ProjectSubmission
from app.models.quiz import Lesson, Quiz, QuizAttempt, Topic
from app.models.student import Student
from app.models.study_plan import StudyModule, StudyPlan


def get_overview_metrics(db: Session) -> Dict[str, Any]:
    """Retrieve top-level platform metrics for the administrator."""
    total_students = (
        db.query(func.count(Student.id)).filter(Student.role == "student").scalar() or 0
    )
    total_topics = db.query(func.count(Topic.id)).scalar() or 0
    total_lessons = db.query(func.count(Lesson.id)).scalar() or 0
    total_quizzes = db.query(func.count(Quiz.id)).scalar() or 0
    total_attempts = db.query(func.count(QuizAttempt.id)).scalar() or 0
    avg_score = db.query(func.avg(QuizAttempt.percentage)).scalar() or 0.0
    total_project_submissions = db.query(func.count(ProjectSubmission.id)).scalar() or 0
    passed_project_submissions = (
        db.query(func.count(ProjectSubmission.id))
        .filter(ProjectSubmission.passed == True)
        .scalar()
        or 0
    )

    return {
        "totalStudents": total_students,
        "totalTopics": total_topics,
        "totalLessons": total_lessons,
        "totalQuizzes": total_quizzes,
        "totalAttempts": total_attempts,
        "averageScore": round(float(avg_score), 1),
        "totalProjectSubmissions": total_project_submissions,
        "passedProjectSubmissions": passed_project_submissions,
        "totalAssignedProjects": db.query(func.count(AssignedProject.id)).scalar() or 0,
    }


def calculate_analytics_data(db: Session) -> Dict[str, Any]:
    """Retrieve dynamic platform analytics, 7-day activity trends, and learning velocity."""
    today = date.today()
    weekly_trends = []

    for i in range(6, -1, -1):
        day_date = today - timedelta(days=i)
        day_iso = day_date.strftime("%Y-%m-%d")
        day_name = day_date.strftime("%a")

        mins = (
            db.query(func.coalesce(func.sum(ActivityLog.minutes), 0))
            .filter(ActivityLog.date_iso == day_iso)
            .scalar()
            or 0
        )
        quizzes = (
            db.query(func.count(QuizAttempt.id))
            .filter(func.date(QuizAttempt.completed_at) == day_date)
            .scalar()
            or 0
        )

        pdm = db.query(PlatformDailyMetric).filter(PlatformDailyMetric.date_iso == day_iso).first()
        if pdm:
            if mins > 0 and pdm.total_minutes != mins:
                pdm.total_minutes = mins
            if quizzes > 0 and pdm.quiz_attempts_count != quizzes:
                pdm.quiz_attempts_count = quizzes
        elif mins > 0 or quizzes > 0:
            db.add(
                PlatformDailyMetric(
                    date_iso=day_iso,
                    day_name=day_name,
                    total_minutes=int(mins),
                    quiz_attempts_count=int(quizzes),
                    active_students=1,
                )
            )

        weekly_trends.append(
            {"day": day_name, "date": day_iso, "minutes": int(mins), "quizzes": int(quizzes)}
        )

    db.commit()

    topics = db.query(Topic).all()
    topic_performance = []
    for t in topics:
        topic_filter = (
            (QuizAttempt.topic.ilike(f"%{t.title}%"))
            | (QuizAttempt.quiz_title.ilike(f"%{t.title}%"))
            | (QuizAttempt.topic.ilike(f"%{t.id}%"))
        )
        avg_score = db.query(func.avg(QuizAttempt.percentage)).filter(topic_filter).scalar()
        attempts_count = db.query(func.count(QuizAttempt.id)).filter(topic_filter).scalar() or 0
        score_val = round(float(avg_score), 1) if avg_score is not None else 0.0

        topic_performance.append(
            {
                "topic": t.title,
                "score": score_val,
                "target": 80,
                "attempts": attempts_count,
                "lessons": t.total_lessons,
                "category": t.category,
            }
        )

    if not topic_performance:
        distinct_topics = (
            db.query(QuizAttempt.topic, func.avg(QuizAttempt.percentage), func.count(QuizAttempt.id))
            .group_by(QuizAttempt.topic)
            .all()
        )
        for top, avg_s, att_cnt in distinct_topics:
            topic_performance.append(
                {
                    "topic": top,
                    "score": round(float(avg_s), 1) if avg_s else 0.0,
                    "target": 80,
                    "attempts": att_cnt,
                    "lessons": 5,
                    "category": "Computer Science",
                }
            )

    total_minutes = db.query(func.coalesce(func.sum(ActivityLog.minutes), 0)).scalar() or 0
    total_quizzes = db.query(func.count(QuizAttempt.id)).scalar() or 0
    total_completed_modules = (
        db.query(func.count(StudyModule.id)).filter(StudyModule.completed == True).scalar() or 0
    )

    students = db.query(Student).filter(Student.role == "student").all()
    avg_streak = round(sum(s.streak_days for s in students) / len(students)) if students else 0
    avg_daily_minutes = (
        round(sum(s.daily_minutes for s in students) / len(students)) if students else 30
    )

    return {
        "weeklyTrends": weekly_trends,
        "topicPerformance": topic_performance,
        "velocity": {
            "totalStudyMinutes": int(total_minutes),
            "totalQuizAttempts": int(total_quizzes),
            "totalCompletedModules": int(total_completed_modules),
            "avgStreak": avg_streak,
            "avgDailyCommitment": avg_daily_minutes,
        },
    }


def list_students_with_stats(db: Session) -> List[Dict[str, Any]]:
    """List all registered accounts with quiz and module completion stats."""
    students = db.query(Student).order_by(Student.created_at.desc()).all()
    results = []
    for s in students:
        attempts_count = (
            db.query(func.count(QuizAttempt.id)).filter(QuizAttempt.student_id == s.id).scalar()
            or 0
        )
        completed_modules = (
            db.query(func.count(StudyModule.id))
            .join(StudyPlan, StudyModule.plan_id == StudyPlan.id)
            .filter(StudyPlan.student_id == s.id, StudyModule.completed == True)
            .scalar()
            or 0
        )
        results.append(
            {
                "id": s.id,
                "name": s.name,
                "email": s.email,
                "topic": s.topic,
                "goal": s.goal,
                "dailyMinutes": s.daily_minutes,
                "level": s.level,
                "role": s.role,
                "streakDays": s.streak_days,
                "lastActiveDate": str(s.last_active_date),
                "createdAt": s.created_at.isoformat(),
                "quizzesCount": attempts_count,
                "completedModules": completed_modules,
            }
        )
    return results


def delete_student_account(student_id: str, admin_id: str, db: Session) -> Dict[str, str]:
    """Delete a student account and cascaded data with self-deletion protection."""
    if admin_id == student_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot delete their own active account.",
        )
    target = db.query(Student).filter(Student.id == student_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    name, email = target.name, target.email
    db.delete(target)
    db.commit()
    return {"message": f"Student {name} ({email}) deleted successfully."}
