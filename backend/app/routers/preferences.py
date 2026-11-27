from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.student import Student
from app.schemas.student import StudentPreferenceSchema
from app.services.auth_service import get_current_student, get_or_create_preferences, update_preferences

router = APIRouter(prefix="/api/preferences", tags=["Preferences"])


@router.get("", response_model=StudentPreferenceSchema)
def get_preferences(
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """Retrieve current student's learning preferences."""
    pref = get_or_create_preferences(db, student)
    return StudentPreferenceSchema(
        topic=pref.topic,
        goal=pref.goal,
        daily_minutes=pref.daily_minutes,
        preferred_difficulty=pref.preferred_difficulty,
        reminder_notifications=pref.reminder_notifications
    )


@router.post("", response_model=StudentPreferenceSchema)
def save_preferences(
    data: StudentPreferenceSchema,
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """Save or update current student's learning preferences."""
    updated = update_preferences(db, student, data)
    return StudentPreferenceSchema(
        topic=updated.topic,
        goal=updated.goal,
        daily_minutes=updated.daily_minutes,
        preferred_difficulty=updated.preferred_difficulty,
        reminder_notifications=updated.reminder_notifications
    )
