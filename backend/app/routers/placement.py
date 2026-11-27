from typing import List, Optional
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.student import Student
from app.schemas.quiz import QuizQuestionResponse, PlacementSubmitRequest, PlacementResultResponse
from app.services.auth_service import get_current_student, get_current_student_optional
from app.services import ai_service
from app.services.quiz_service import (
    evaluate_placement,
    get_student_placement_result,
)

router = APIRouter(prefix="/api/placement", tags=["Placement Assessment"])


@router.get("/questions", response_model=List[QuizQuestionResponse])
def get_placement_questions(
    topic: Optional[str] = Query(default="Computer Science", description="Topic to generate placement questions for"),
    db: Session = Depends(get_db)
):
    """Dynamically generate live diagnostic placement assessment questions via AI."""
    ai_data = ai_service.generate_ai_placement_quiz_data(topic=topic or "Computer Science", question_count=5)
    return ai_data.get("questions", [])


@router.post("/submit", response_model=PlacementResultResponse)
def submit_placement(
    request: PlacementSubmitRequest,
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """
    Submit placement answers, evaluate score, and assign proficiency level:
    - 0-40%: Beginner
    - 41-70%: Intermediate
    - 71-100%: Advanced
    """
    result = evaluate_placement(db, student, request)
    return PlacementResultResponse(
        id=result.id,
        quiz_title=result.quiz_title,
        topic=result.topic,
        score=result.score,
        total=result.total,
        percentage=result.percentage,
        assigned_level=result.assigned_level,
        summary=result.summary,
        weak_areas=result.weak_areas or [],
        strong_areas=result.strong_areas or [],
        questions_data=result.questions_data or [],
        submitted_answers=result.submitted_answers or [],
        review_breakdown=result.review_breakdown or [],
        completed_at=result.completed_at.isoformat()
    )


@router.get("/result", response_model=PlacementResultResponse)
def get_placement_result(
    student: Optional[Student] = Depends(get_current_student_optional),
    db: Session = Depends(get_db)
):
    """Retrieve the latest placement assessment result."""
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    result = get_student_placement_result(db, student.id)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No placement assessment results found. Please take the placement quiz first."
        )

    return PlacementResultResponse(
        id=result.id,
        quiz_title=result.quiz_title,
        topic=result.topic,
        score=result.score,
        total=result.total,
        percentage=result.percentage,
        assigned_level=result.assigned_level,
        summary=result.summary,
        weak_areas=result.weak_areas or [],
        strong_areas=result.strong_areas or [],
        questions_data=result.questions_data or [],
        submitted_answers=result.submitted_answers or [],
        review_breakdown=result.review_breakdown or [],
        completed_at=result.completed_at.isoformat()
    )
