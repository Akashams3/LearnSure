"""Modular Admin domain services package."""

from app.services.admin.analytics_service import (
    calculate_analytics_data,
    delete_student_account,
    get_overview_metrics,
    list_students_with_stats,
)
from app.services.admin.audit_service import (
    assign_project_to_student,
    get_all_assessments_audit,
    get_assessment_audit_detail,
    get_project_submission_detail,
    list_all_project_submissions,
    list_project_distribution,
)
from app.services.admin.curriculum_service import (
    create_lesson_record,
    create_topic_record,
    delete_lesson_record,
    delete_study_plan_record,
    delete_topic_record,
    list_all_study_plans,
    list_lessons_records,
    update_lesson_record,
    update_study_plan_record,
    update_topic_record,
)

__all__ = [
    "get_overview_metrics",
    "calculate_analytics_data",
    "list_students_with_stats",
    "delete_student_account",
    "create_topic_record",
    "update_topic_record",
    "delete_topic_record",
    "create_lesson_record",
    "list_lessons_records",
    "update_lesson_record",
    "delete_lesson_record",
    "list_all_study_plans",
    "update_study_plan_record",
    "delete_study_plan_record",
    "get_all_assessments_audit",
    "get_assessment_audit_detail",
    "list_all_project_submissions",
    "get_project_submission_detail",
    "list_project_distribution",
    "assign_project_to_student",
]
