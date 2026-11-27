from app.schemas.student import (
    StudentRegister,
    StudentLogin,
    StudentProfileResponse,
    StudentUpdate,
    StudentPreferenceSchema,
    TokenResponse,
)
from app.schemas.quiz import (
    QuizQuestionResponse,
    QuizQuestionCreate,
    QuizResponse,
    QuizCreate,
    PlacementSubmitRequest,
    PlacementResultResponse,
    QuizSubmitRequest,
    QuizAttemptResponse,
    TopicResponse,
    LessonResponse,
)
from app.schemas.study_plan import (
    StudyPlanResponse,
    StudyPlanCreate,
    StudyModuleResponse,
    TaskStatusUpdate,
)
from app.schemas.progress import (
    StudentProgressResponse,
    ActivityEntryResponse,
    DayActivity,
)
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
