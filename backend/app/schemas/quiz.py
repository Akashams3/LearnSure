from typing import List, Optional, Union
from pydantic import BaseModel, Field, ConfigDict


class QuizQuestionBase(BaseModel):
    id: str
    question: str
    options: List[str]
    correct_index: int = Field(alias="correctIndex")
    difficulty: Optional[str] = "Beginner"
    explanation: str
    concept_tag: str = Field(alias="conceptTag")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class QuizQuestionCreate(BaseModel):
    question: str
    options: List[str]
    correct_index: int = Field(alias="correctIndex")
    difficulty: Optional[str] = "Beginner"
    explanation: str
    concept_tag: str = Field(alias="conceptTag")
    is_placement: Optional[bool] = False

    model_config = ConfigDict(populate_by_name=True)


class QuizQuestionResponse(QuizQuestionBase):
    pass


class QuizResponse(BaseModel):
    id: str
    title: str
    topic: str
    difficulty: str
    total_questions: int = Field(alias="totalQuestions")
    questions: Optional[List[QuizQuestionResponse]] = None

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class QuizCreate(BaseModel):
    title: str
    topic: str
    difficulty: Optional[str] = "Beginner"
    questions: List[QuizQuestionCreate]

    model_config = ConfigDict(populate_by_name=True)


class PlacementAnswerItem(BaseModel):
    question_id: Optional[str] = Field(default=None, alias="questionId")
    selected_index: int = Field(alias="selectedIndex")

    model_config = ConfigDict(populate_by_name=True)


class PlacementSubmitRequest(BaseModel):
    topic: Optional[str] = "Computer Science"
    answers: Optional[List[Union[int, PlacementAnswerItem]]] = None
    selected_answers: Optional[List[int]] = Field(default=None, alias="selectedAnswers")
    questions: Optional[List[dict]] = None
    assigned_level: Optional[str] = Field(default=None, alias="assignedLevel")
    summary: Optional[str] = None
    score: Optional[int] = None
    total: Optional[int] = None
    percentage: Optional[float] = None

    model_config = ConfigDict(populate_by_name=True)


class PlacementResultResponse(BaseModel):
    id: Optional[str] = None
    quiz_title: str = Field(alias="quizTitle")
    topic: str
    score: int
    total: int
    percentage: float
    assigned_level: str = Field(alias="assignedLevel")
    summary: str
    weak_areas: List[str] = Field(default_factory=list, alias="weakAreas")
    strong_areas: List[str] = Field(default_factory=list, alias="strongAreas")
    questions_data: Optional[List[dict]] = Field(default=None, alias="questionsData")
    submitted_answers: Optional[List[int]] = Field(default=None, alias="submittedAnswers")
    review_breakdown: Optional[List[dict]] = Field(default=None, alias="reviewBreakdown")
    completed_at: str = Field(alias="completedAt")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class QuizAnswerItem(BaseModel):
    question_id: Optional[str] = Field(default=None, alias="questionId")
    selected_index: int = Field(alias="selectedIndex")

    model_config = ConfigDict(populate_by_name=True)


class QuizSubmitRequest(BaseModel):
    answers: List[Union[int, QuizAnswerItem]]

    model_config = ConfigDict(populate_by_name=True)


class QuizAttemptSaveRequest(BaseModel):
    quiz_title: str = Field(alias="quizTitle")
    quiz_type: Optional[str] = Field(default="practice", alias="quizType")
    topic: str
    difficulty: Optional[str] = "Beginner"
    module_day: Optional[int] = Field(default=None, alias="moduleDay")
    questions: List[dict]
    selected_answers: List[int] = Field(alias="selectedAnswers")
    score: Optional[int] = None
    total: Optional[int] = None
    percentage: Optional[float] = None
    strong_areas: Optional[List[str]] = Field(default=None, alias="strongAreas")
    weak_areas: Optional[List[str]] = Field(default=None, alias="weakAreas")

    model_config = ConfigDict(populate_by_name=True)


class QuizAttemptResponse(BaseModel):
    id: str
    quiz_title: str = Field(alias="quizTitle")
    quiz_type: Optional[str] = Field(default="practice", alias="quizType")
    topic: str
    difficulty: str
    score: int
    total: int
    percentage: float
    completed_at: str = Field(alias="completedAt")
    weak_areas: List[str] = Field(default_factory=list, alias="weakAreas")
    strong_areas: List[str] = Field(default_factory=list, alias="strongAreas")
    questions: Optional[List[QuizQuestionResponse]] = None
    questions_data: Optional[List[dict]] = Field(default=None, alias="questionsData")
    selected_answers: List[int] = Field(default_factory=list, alias="selectedAnswers")
    review_breakdown: Optional[List[dict]] = Field(default=None, alias="reviewBreakdown")
    module_day: Optional[int] = Field(default=None, alias="moduleDay")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class AdminAssessmentItemResponse(BaseModel):
    id: str
    type: str  # "placement" | "practice"
    student_id: str = Field(alias="studentId")
    student_name: str = Field(alias="studentName")
    student_email: str = Field(alias="studentEmail")
    title: str
    topic: str
    difficulty: str
    score: int
    total: int
    percentage: float
    assigned_level: Optional[str] = Field(default=None, alias="assignedLevel")
    completed_at: str = Field(alias="completedAt")
    questions_count: int = Field(alias="questionsCount")

    model_config = ConfigDict(populate_by_name=True)


class AdminAssessmentDetailResponse(BaseModel):
    id: str
    type: str  # "placement" | "practice"
    student_id: str = Field(alias="studentId")
    student_name: str = Field(alias="studentName")
    student_email: str = Field(alias="studentEmail")
    title: str
    topic: str
    difficulty: str
    score: int
    total: int
    percentage: float
    assigned_level: Optional[str] = Field(default=None, alias="assignedLevel")
    summary: Optional[str] = ""
    weak_areas: List[str] = Field(default_factory=list, alias="weakAreas")
    strong_areas: List[str] = Field(default_factory=list, alias="strongAreas")
    completed_at: str = Field(alias="completedAt")
    review_breakdown: List[dict] = Field(default_factory=list, alias="reviewBreakdown")

    model_config = ConfigDict(populate_by_name=True)


class TopicResponse(BaseModel):
    id: str
    title: str
    description: str
    category: str
    difficulty: str
    total_lessons: int = Field(alias="totalLessons")
    total_days: int = Field(default=7, alias="totalDays")
    final_project_title: Optional[str] = Field(default=None, alias="finalProjectTitle")
    final_project_description: Optional[str] = Field(default=None, alias="finalProjectDescription")
    final_project_outcomes: List[str] = Field(default_factory=list, alias="finalProjectOutcomes")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class LessonResponse(BaseModel):
    id: str
    topic_id: str = Field(alias="topicId")
    title: str
    difficulty: str
    summary: str
    content: str
    key_takeaways: List[str] = Field(default_factory=list, alias="keyTakeaways")
    order_index: int = Field(alias="orderIndex")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)
