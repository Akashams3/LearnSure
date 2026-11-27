from typing import List, Optional, Any
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.student import Student
from app.models.quiz import Quiz, QuizQuestion, QuizAttempt
from app.schemas.quiz import (
    QuizResponse,
    QuizCreate,
    QuizSubmitRequest,
    QuizAttemptResponse,
    QuizQuestionResponse,
    QuizAttemptSaveRequest,
)
from app.services.auth_service import get_current_student, get_current_student_optional
from app.services.quiz_service import (
    get_quizzes_list,
    get_quiz_by_id,
    create_new_quiz,
    evaluate_quiz_submission,
    save_practice_quiz_attempt,
    get_student_quiz_attempts,
)

router = APIRouter(tags=["Quizzes & Assessments"])


@router.get("/api/quizzes", response_model=List[QuizResponse])
def get_quizzes(
    topic: Optional[str] = Query(default=None, description="Filter by topic"),
    difficulty: Optional[str] = Query(default=None, description="Filter by difficulty"),
    db: Session = Depends(get_db)
):
    """Retrieve available practice quizzes."""
    quizzes = get_quizzes_list(db, topic=topic, difficulty=difficulty)
    result = []
    for q in quizzes:
        questions = [
            QuizQuestionResponse(
                id=item.id,
                question=item.question,
                options=item.options,
                correct_index=item.correct_index,
                difficulty=item.difficulty,
                explanation=item.explanation,
                concept_tag=item.concept_tag
            )
            for item in q.questions
        ]
        result.append(
            QuizResponse(
                id=q.id,
                title=q.title,
                topic=q.topic,
                difficulty=q.difficulty,
                total_questions=q.total_questions,
                questions=questions
            )
        )
    return result


@router.post("/api/quizzes", response_model=QuizResponse, status_code=status.HTTP_201_CREATED)
def create_quiz(quiz_data: QuizCreate, db: Session = Depends(get_db)):
    """Create and save a predefined quiz."""
    quiz = create_new_quiz(db, quiz_data)
    questions = [
        QuizQuestionResponse(
            id=item.id,
            question=item.question,
            options=item.options,
            correct_index=item.correct_index,
            difficulty=item.difficulty,
            explanation=item.explanation,
            concept_tag=item.concept_tag
        )
        for item in quiz.questions
    ]
    return QuizResponse(
        id=quiz.id,
        title=quiz.title,
        topic=quiz.topic,
        difficulty=quiz.difficulty,
        total_questions=quiz.total_questions,
        questions=questions
    )


@router.post("/api/quizzes/{quiz_id}/submit", response_model=QuizAttemptResponse)
def submit_quiz(
    quiz_id: str,
    submission: QuizSubmitRequest,
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """Submit quiz answers, calculate score, evaluate strengths/weaknesses, and save attempt."""
    attempt = evaluate_quiz_submission(db, student, quiz_id, submission.answers)
    
    # Load quiz questions to return with explanations
    quiz = get_quiz_by_id(db, quiz_id)
    questions_resp = []
    if quiz:
        questions_resp = [
            QuizQuestionResponse(
                id=q.id,
                question=q.question,
                options=q.options,
                correct_index=q.correct_index,
                difficulty=q.difficulty,
                explanation=q.explanation,
                concept_tag=q.concept_tag
            )
            for q in quiz.questions
        ]

    return QuizAttemptResponse(
        id=attempt.id,
        quiz_title=attempt.quiz_title,
        topic=attempt.topic,
        difficulty=attempt.difficulty,
        score=attempt.score,
        total=attempt.total,
        percentage=attempt.percentage,
        completed_at=attempt.completed_at.isoformat(),
        weak_areas=attempt.weak_areas or [],
        strong_areas=attempt.strong_areas or [],
        questions=questions_resp,
        selected_answers=attempt.selected_answers or [],
        review_breakdown=attempt.review_breakdown or [],
        module_day=getattr(attempt, "module_day", None),
        quiz_type=getattr(attempt, "quiz_type", "practice")
    )


@router.post("/api/quizzes/attempts", response_model=QuizAttemptResponse)
def record_quiz_attempt(
    attempt_data: QuizAttemptSaveRequest,
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db)
):
    """Save an AI practice quiz attempt with full question, option, answer, and review breakdown."""
    attempt = save_practice_quiz_attempt(db, student, attempt_data)
    return QuizAttemptResponse(
        id=attempt.id,
        quiz_title=attempt.quiz_title,
        quiz_type=getattr(attempt, "quiz_type", "practice"),
        topic=attempt.topic,
        difficulty=attempt.difficulty,
        score=attempt.score,
        total=attempt.total,
        percentage=attempt.percentage,
        completed_at=attempt.completed_at.isoformat(),
        weak_areas=attempt.weak_areas or [],
        strong_areas=attempt.strong_areas or [],
        questions_data=attempt.questions_data or [],
        selected_answers=attempt.selected_answers or [],
        review_breakdown=attempt.review_breakdown or [],
        module_day=getattr(attempt, "module_day", None)
    )


@router.get("/api/results", response_model=List[QuizAttemptResponse])
def get_quiz_results(
    student: Optional[Student] = Depends(get_current_student_optional),
    db: Session = Depends(get_db)
):
    """Retrieve quiz results and attempts history for the current student."""
    if not student:
        return []

    attempts = get_student_quiz_attempts(db, student.id)
    return [
        QuizAttemptResponse(
            id=a.id,
            quiz_title=a.quiz_title,
            quiz_type=getattr(a, "quiz_type", "practice"),
            topic=a.topic,
            difficulty=a.difficulty,
            score=a.score,
            total=a.total,
            percentage=a.percentage,
            completed_at=a.completed_at.isoformat(),
            weak_areas=a.weak_areas or [],
            strong_areas=a.strong_areas or [],
            questions_data=a.questions_data or [],
            selected_answers=a.selected_answers or [],
            review_breakdown=a.review_breakdown or [],
            module_day=getattr(a, "module_day", None)
        )
        for a in attempts
    ]
