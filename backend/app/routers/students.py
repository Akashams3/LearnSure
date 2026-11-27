from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.student import Student
from app.schemas.student import StudentProfileResponse, StudentUpdate
from app.services.auth_service import get_current_student, update_student_profile

router = APIRouter(prefix="/api/students", tags=["Students"])


@router.get("/me", response_model=StudentProfileResponse)
def get_my_profile(student: Student = Depends(get_current_student)):
    """Retrieve the current authenticated student's profile."""
    return StudentProfileResponse(
        id=student.id,
        name=student.name,
        email=student.email,
        topic=student.topic,
        goal=student.goal,
        daily_minutes=student.daily_minutes,
        level=student.level,
        role=student.role,
        streak_days=student.streak_days,
        last_active_date=str(student.last_active_date),
        created_at=student.created_at.isoformat()
    )


@router.put("/me", response_model=StudentProfileResponse)
def update_my_profile(
    data: StudentUpdate,
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """Update current student's profile information."""
    updated = update_student_profile(db, student, data)
    return StudentProfileResponse(
        id=updated.id,
        name=updated.name,
        email=updated.email,
        topic=updated.topic,
        goal=updated.goal,
        daily_minutes=updated.daily_minutes,
        level=updated.level,
        role=updated.role,
        streak_days=updated.streak_days,
        last_active_date=str(updated.last_active_date),
        created_at=updated.created_at.isoformat()
    )
