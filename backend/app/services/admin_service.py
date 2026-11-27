"""Backward-compatible facade re-exporting modular services from app.services.admin."""

from app.services.admin import (  # noqa: F401
    assign_project_to_student,
    calculate_analytics_data,
    create_lesson_record,
    create_topic_record,
    delete_lesson_record,
    delete_student_account,
    delete_study_plan_record,
    delete_topic_record,
    get_all_assessments_audit,
    get_assessment_audit_detail,
    get_overview_metrics,
    get_project_submission_detail,
    list_all_project_submissions,
    list_all_study_plans,
    list_lessons_records,
    list_project_distribution,
    list_students_with_stats,
    update_lesson_record,
    update_study_plan_record,
    update_topic_record,
)
