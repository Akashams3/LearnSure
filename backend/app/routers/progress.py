from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.student import Student
from app.schemas.progress import StudentProgressResponse
from app.services.auth_service import get_current_student, get_current_student_optional
from app.services.progress_service import get_student_progress_data

router = APIRouter(prefix="/api/progress", tags=["Student Progress"])


@router.get("", response_model=StudentProgressResponse)
def get_progress(
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """Retrieve comprehensive learning progress, streak, completed modules, and 7-day activity."""
    return get_student_progress_data(db, student)
