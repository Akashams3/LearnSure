from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.quiz import QuizQuestionResponse


class AIStepPlanRequest(BaseModel):
    student_name: Optional[str] = Field(default="Learner", alias="studentName")
    topic: str
    goal: Optional[str] = "Practical application and technical confidence"
    daily_minutes: Optional[int] = Field(default=30, alias="dailyMinutes")
    level: Optional[str] = "Beginner"
    placement_score: Optional[int] = Field(default=0, alias="placementScore")
    weak_areas: Optional[List[str]] = Field(default_factory=list, alias="weakAreas")
    total_days: Optional[int] = Field(default=None, alias="totalDays")

    model_config = ConfigDict(populate_by_name=True)


class AITutorHistoryItem(BaseModel):
    role: str
    content: str


class AITutorChatRequest(BaseModel):
    student_name: Optional[str] = Field(default="Learner", alias="studentName")
    topic: str
    goal: Optional[str] = "Master core fundamentals"
    level: Optional[str] = "Beginner"
    module_title: Optional[str] = Field(default=None, alias="moduleTitle")
    history: Optional[List[AITutorHistoryItem]] = Field(default_factory=list)
    message: str

    model_config = ConfigDict(populate_by_name=True)


class AITutorChatResponse(BaseModel):
    reply: str
    suggested_questions: List[str] = Field(alias="suggestedQuestions")

    model_config = ConfigDict(populate_by_name=True)


class AIPlacementGenerateRequest(BaseModel):
    topic: Optional[str] = "Computer Science"
    difficulty: Optional[str] = "Intermediate"


class AIQuizGenerateRequest(BaseModel):
    topic: Optional[str] = "Computer Science"
    level: Optional[str] = "Beginner"
    focus_module: Optional[str] = Field(default=None, alias="focusModule")
    question_count: Optional[int] = Field(default=5, alias="questionCount")
    module_day: Optional[int] = Field(default=None, alias="moduleDay")

    model_config = ConfigDict(populate_by_name=True)


class AIAnswerEvaluateRequest(BaseModel):
    question: str
    reference_answer: Optional[str] = Field(default=None, alias="referenceAnswer")
    student_answer: str = Field(alias="studentAnswer")
    concept_tag: Optional[str] = Field(default=None, alias="conceptTag")

    model_config = ConfigDict(populate_by_name=True)


class AIAnswerEvaluateResponse(BaseModel):
    score: int
    is_correct: bool = Field(alias="isCorrect")
    feedback: str
    key_strengths: List[str] = Field(alias="keyStrengths")
    areas_for_improvement: List[str] = Field(alias="areasForImprovement")

    model_config = ConfigDict(populate_by_name=True)


class AIExplanationRequest(BaseModel):
    topic: str
    concept: str
    level: Optional[str] = "Beginner"


class AIExplanationResponse(BaseModel):
    topic: str
    concept: str
    explanation: str
    key_points: List[str] = Field(alias="keyPoints")
    code_example: Optional[str] = Field(default=None, alias="codeExample")
    common_mistakes: List[str] = Field(alias="commonMistakes")

    model_config = ConfigDict(populate_by_name=True)


class RecommendationItem(BaseModel):
    topic: str
    reason: str
    difficulty: str
    suggested_actions: List[str] = Field(alias="suggestedActions")

    model_config = ConfigDict(populate_by_name=True)


class AIRecommendationsResponse(BaseModel):
    recommendations: List[RecommendationItem]
