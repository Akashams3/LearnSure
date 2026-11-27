"""Admin Portal API Router delegating strictly typed payloads to modular admin domain services."""

from typing import Optional
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.student import Student
from app.schemas.admin import (
    AssignProjectSchema,
    LessonCreateSchema,
    LessonUpdateSchema,
    StudyPlanUpdateSchema,
    TopicCreateSchema,
    TopicUpdateSchema,
)
from app.services.admin import (
    analytics_service,
    audit_service,
    curriculum_service,
)
from app.services.auth_service import get_current_admin

router = APIRouter(prefix="/api/admin", tags=["Admin Portal"])


@router.get("/overview")
def get_admin_overview(
    admin: Student = Depends(get_current_admin), db: Session = Depends(get_db)
):
    """Retrieve top-level platform metrics for the administrator."""
    return analytics_service.get_overview_metrics(db)


@router.get("/analytics")
def get_admin_analytics(
    admin: Student = Depends(get_current_admin), db: Session = Depends(get_db)
):
    """Retrieve dynamic platform analytics and 7-day activity trends."""
    return analytics_service.calculate_analytics_data(db)


@router.get("/students")
def get_all_students(
    admin: Student = Depends(get_current_admin), db: Session = Depends(get_db)
):
    """List all students registered on the platform with their learning statistics."""
    return analytics_service.list_students_with_stats(db)


@router.delete("/students/{student_id}")
def delete_student(
    student_id: str,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Delete a student and associated learning data."""
    return analytics_service.delete_student_account(student_id=student_id, admin_id=admin.id, db=db)


@router.post("/topics", status_code=status.HTTP_201_CREATED)
def create_topic(
    data: TopicCreateSchema,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Create a new learning curriculum topic."""
    return curriculum_service.create_topic_record(data=data.model_dump(exclude_none=True), db=db)


@router.put("/topics/{topic_id}")
def update_topic(
    topic_id: str,
    data: TopicUpdateSchema,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Edit an existing curriculum topic and set its parts/days duration."""
    return curriculum_service.update_topic_record(
        topic_id=topic_id, data=data.model_dump(exclude_unset=True), db=db
    )


@router.delete("/topics/{topic_id}")
def delete_topic(
    topic_id: str,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Delete a topic and its associated lessons."""
    return curriculum_service.delete_topic_record(topic_id=topic_id, db=db)


@router.post("/lessons", status_code=status.HTTP_201_CREATED)
def create_lesson(
    data: LessonCreateSchema,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Add a new lesson to an existing topic."""
    return curriculum_service.create_lesson_record(data=data.model_dump(exclude_none=True), db=db)


@router.get("/lessons")
def get_all_lessons(
    topic_id: Optional[str] = None,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Retrieve all lessons, optionally filtered by topic."""
    return curriculum_service.list_lessons_records(topic_id=topic_id, db=db)


@router.put("/lessons/{lesson_id}")
def update_lesson(
    lesson_id: str,
    data: LessonUpdateSchema,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Edit an existing lesson."""
    return curriculum_service.update_lesson_record(
        lesson_id=lesson_id, data=data.model_dump(exclude_unset=True), db=db
    )


@router.delete("/lessons/{lesson_id}")
def delete_lesson(
    lesson_id: str,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Delete a specific lesson."""
    return curriculum_service.delete_lesson_record(lesson_id=lesson_id, db=db)


@router.get("/study-plans")
def get_all_study_plans(
    admin: Student = Depends(get_current_admin), db: Session = Depends(get_db)
):
    """Retrieve all student study plans with modules and owner details."""
    return curriculum_service.list_all_study_plans(db)


@router.put("/study-plans/{plan_id}")
def update_study_plan(
    plan_id: str,
    data: StudyPlanUpdateSchema,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Edit an existing study plan and its modules."""
    return curriculum_service.update_study_plan_record(
        plan_id=plan_id, data=data.model_dump(exclude_unset=True), db=db
    )


@router.delete("/study-plans/{plan_id}")
def delete_study_plan(
    plan_id: str,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Delete a student study plan."""
    return curriculum_service.delete_study_plan_record(plan_id=plan_id, db=db)


@router.get("/assessments")
def get_all_assessments(
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Retrieve all student assessments (placement diagnostic assessments and practice quizzes)."""
    return audit_service.get_all_assessments_audit(db)


@router.get("/assessments/{assessment_type}/{assessment_id}")
def get_assessment_detail(
    assessment_type: str,
    assessment_id: str,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Retrieve the full question-by-question audit review for a specific student assessment."""
    return audit_service.get_assessment_audit_detail(
        assessment_type=assessment_type,
        assessment_id=assessment_id,
        db=db,
    )


@router.get("/project-submissions")
def get_all_project_submissions(
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Retrieve all student project submissions and AI alignment verdicts."""
    return audit_service.list_all_project_submissions(db)


@router.get("/project-submissions/{submission_id}")
def get_project_submission_detail(
    submission_id: str,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Retrieve the complete AI verification & interview report for a submission."""
    return audit_service.get_project_submission_detail(submission_id=submission_id, db=db)


@router.get("/project-distribution")
def get_project_distribution_list(
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """List students with study day completion status and assigned Final Projects."""
    return audit_service.list_project_distribution(db)


@router.post("/project-distribution", status_code=status.HTTP_201_CREATED)
def assign_final_project(
    data: AssignProjectSchema,
    admin: Student = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Assign a Final Capstone Project to a student."""
    return audit_service.assign_project_to_student(
        data=data.model_dump(exclude_none=True), admin=admin, db=db
    )
