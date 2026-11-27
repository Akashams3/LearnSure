from app.database.connection import Base
from app.models.student import Student, StudentPreference
from app.models.quiz import Topic, Lesson, Quiz, QuizQuestion, PlacementResult, QuizAttempt
from app.models.study_plan import StudyPlan, StudyModule
from app.models.progress import ActivityLog, PlatformDailyMetric
from app.models.project_submission import ProjectSubmission  # project verification
from app.models.assigned_project import AssignedProject      # admin project distribution

__all__ = [
    "Base",
    "Student",
    "StudentPreference",
    "Topic",
    "Lesson",
    "Quiz",
    "QuizQuestion",
    "PlacementResult",
    "QuizAttempt",
    "StudyPlan",
    "StudyModule",
    "ActivityLog",
    "PlatformDailyMetric",
    "ProjectSubmission",
    "AssignedProject",
]
