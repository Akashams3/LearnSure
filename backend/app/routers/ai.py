"""AI Assisted Educational Endpoints Router for LearnMate AI.

Delegates generation, tutoring, practice quiz generation, answer evaluation,
and recommendations to the modular ai_service.
"""

from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.student import Student
from app.schemas.ai import (
    AIStepPlanRequest,
    AITutorChatRequest,
    AITutorChatResponse,
    AIPlacementGenerateRequest,
    AIQuizGenerateRequest,
    AIAnswerEvaluateRequest,
    AIAnswerEvaluateResponse,
    AIExplanationRequest,
    AIExplanationResponse,
    AIRecommendationsResponse,
)
from app.schemas.quiz import QuizQuestionResponse
from app.services.auth_service import get_current_student_optional
from app.services import ai_service
from app.services.quiz_service import get_predefined_placement_questions

router = APIRouter(prefix="/api/ai", tags=["AI Assisted Learning"])


@router.post("/study-plan/generate")
def generate_ai_study_plan(params: AIStepPlanRequest, db: Session = Depends(get_db)):
    """Generate a personalized study plan using topic-configured or custom days."""
    # Look up topic in DB to check admin-configured total_days if not explicitly given
    configured_days = params.total_days
    if not configured_days:
        from app.models.quiz import Topic
        topic_record = (
            db.query(Topic)
            .filter((Topic.id == params.topic) | (Topic.title.ilike(f"%{params.topic}%")))
            .first()
        )
        if topic_record and getattr(topic_record, "total_days", None):
            configured_days = topic_record.total_days
        else:
            configured_days = 7

    return ai_service.generate_study_plan_curriculum(
        topic=params.topic,
        student_name=params.student_name,
        daily_minutes=params.daily_minutes,
        level=params.level,
        weak_areas=params.weak_areas,
        goal=params.goal,
        total_days=configured_days or 7,
    )


@router.post("/tutor/chat", response_model=AITutorChatResponse)
def tutor_chat(params: AITutorChatRequest):
    """Intelligent tutor chat response generator for concept questions and analogies."""
    return ai_service.generate_tutor_reply(
        student_name=params.student_name,
        topic=params.topic,
        goal=params.goal,
        level=params.level,
        module_title=params.module_title,
        message=params.message,
        history=params.history,
    )


@router.post("/placement/generate")
def generate_ai_placement_questions(
    params: AIPlacementGenerateRequest, db: Session = Depends(get_db)
):
    """Dynamically generate placement questions for a specific topic using AI."""
    return ai_service.generate_ai_placement_quiz_data(
        topic=params.topic,
        question_count=5,
    )


@router.post("/quiz/generate")
def generate_ai_practice_quiz(params: AIQuizGenerateRequest):
    """Dynamically generate topic-focused practice quiz questions."""
    return ai_service.generate_ai_practice_quiz_data(
        topic=params.topic,
        level=params.level,
        focus_module=params.focus_module,
        question_count=params.question_count,
    )


@router.post("/answer/evaluate", response_model=AIAnswerEvaluateResponse)
def evaluate_descriptive_answer(params: AIAnswerEvaluateRequest):
    """Evaluate open-ended student answers using rubric analysis."""
    return ai_service.evaluate_student_answer(student_answer=params.student_answer)


@router.get("/recommendations", response_model=AIRecommendationsResponse)
def get_ai_recommendations(
    student: Optional[Student] = Depends(get_current_student_optional),
    db: Session = Depends(get_db),
):
    """Generate personalized learning recommendations based on quiz scores and weak areas."""
    return ai_service.build_ai_recommendations(student=student, db=db)


@router.post("/explain", response_model=AIExplanationResponse)
def get_ai_explanation(params: AIExplanationRequest):
    """Provide structured educational explanation for a concept or topic."""
    return ai_service.generate_concept_explanation(topic=params.topic, concept=params.concept)
