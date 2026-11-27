from datetime import datetime, date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.student import Student
from app.models.study_plan import StudyPlan, StudyModule
from app.models.progress import ActivityLog
from app.schemas.study_plan import (
    StudyPlanResponse,
    StudyPlanCreate,
    StudyModuleResponse,
    TaskStatusUpdate,
)
from app.services.auth_service import get_current_student, get_current_student_optional

router = APIRouter(prefix="/api/study-plans", tags=["Study Plans"])


@router.get("", response_model=List[StudyPlanResponse])
def get_study_plans(
    student: Optional[Student] = Depends(get_current_student_optional),
    db: Session = Depends(get_db)
):
    """Retrieve all study plans for the current student."""
    if not student:
        return []

    plans = (
        db.query(StudyPlan)
        .filter(StudyPlan.student_id == student.id)
        .order_by(StudyPlan.generated_at.desc())
        .all()
    )

    response: List[StudyPlanResponse] = []
    for plan in plans:
        modules = [
            StudyModuleResponse(
                id=m.id,
                day=m.day,
                title=m.title,
                description=m.description,
                estimated_minutes=m.estimated_minutes,
                difficulty=m.difficulty,
                key_concepts=m.key_concepts or [],
                practice_goal=m.practice_goal,
                completed=m.completed,
                completed_at=m.completed_at.isoformat() if m.completed_at else None
            )
            for m in plan.modules
        ]
        response.append(
            StudyPlanResponse(
                id=plan.id,
                plan_title=plan.plan_title,
                summary=plan.summary,
                total_days=plan.total_days,
                topic=plan.topic,
                generated_at=plan.generated_at.isoformat(),
                modules=modules
            )
        )
    return response


@router.post("", response_model=StudyPlanResponse, status_code=status.HTTP_201_CREATED)
def save_study_plan(
    plan_data: StudyPlanCreate,
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """Save a newly created or customized study plan."""
    # Deactivate previous active plans if any
    db.query(StudyPlan).filter(StudyPlan.student_id == student.id).update({"is_active": False})

    new_plan = StudyPlan(
        student_id=student.id,
        plan_title=plan_data.plan_title,
        topic=plan_data.topic or student.topic,
        summary=plan_data.summary,
        total_days=plan_data.total_days,
        is_active=True,
        generated_at=datetime.utcnow()
    )
    db.add(new_plan)
    db.flush()

    saved_modules: List[StudyModule] = []
    for mod in plan_data.modules:
        m = StudyModule(
            plan_id=new_plan.id,
            day=mod.day,
            title=mod.title,
            description=mod.description,
            estimated_minutes=mod.estimated_minutes,
            difficulty=mod.difficulty,
            key_concepts=mod.key_concepts,
            practice_goal=mod.practice_goal,
            completed=bool(mod.completed),
            completed_at=datetime.utcnow() if mod.completed else None
        )
        db.add(m)
        saved_modules.append(m)

    db.commit()
    db.refresh(new_plan)

    return StudyPlanResponse(
        id=new_plan.id,
        plan_title=new_plan.plan_title,
        summary=new_plan.summary,
        total_days=new_plan.total_days,
        topic=new_plan.topic,
        generated_at=new_plan.generated_at.isoformat(),
        modules=[
            StudyModuleResponse(
                id=m.id,
                day=m.day,
                title=m.title,
                description=m.description,
                estimated_minutes=m.estimated_minutes,
                difficulty=m.difficulty,
                key_concepts=m.key_concepts or [],
                practice_goal=m.practice_goal,
                completed=m.completed,
                completed_at=None
            )
            for m in saved_modules
        ]
    )


@router.put("/tasks/{task_id}", response_model=StudyModuleResponse)
def update_task_completion(
    task_id: str,
    update: TaskStatusUpdate,
    student: Optional[Student] = Depends(get_current_student_optional),
    db: Session = Depends(get_db)
):
    """Update task/module completion status."""
    task = db.query(StudyModule).filter(StudyModule.id == task_id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study task not found")

    task.completed = update.completed
    task.completed_at = datetime.utcnow() if update.completed else None

    # If completed and student exists, record activity & update streak
    if update.completed and student:
        today = date.today()
        if student.last_active_date != today:
            diff_days = (today - student.last_active_date).days
            if diff_days == 1:
                student.streak_days = max(1, student.streak_days) + 1
            elif diff_days > 1:
                student.streak_days = 1
            student.last_active_date = today

        # Record activity
        today_iso = today.strftime("%Y-%m-%d")
        activity = ActivityLog(
            student_id=student.id,
            date_iso=today_iso,
            timestamp=datetime.utcnow(),
            type="module",
            title=f"Completed {task.title}",
            detail=f"Finished day {task.day} milestone ({task.estimated_minutes} min)",
            minutes=task.estimated_minutes
        )
        db.add(activity)

    db.commit()
    db.refresh(task)

    return StudyModuleResponse(
        id=task.id,
        day=task.day,
        title=task.title,
        description=task.description,
        estimated_minutes=task.estimated_minutes,
        difficulty=task.difficulty,
        key_concepts=task.key_concepts or [],
        practice_goal=task.practice_goal,
        completed=task.completed,
        completed_at=task.completed_at.isoformat() if task.completed_at else None
    )
