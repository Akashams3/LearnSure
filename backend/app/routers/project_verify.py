"""Thin HTTP Controller for Project Verification & Proctored Defense Interviews."""

from typing import List
from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.core.rate_limiter import submit_rate_limiter
from app.database.connection import get_db
from app.models.project_verify.response_models import (
    AnalyzeSubmissionResponse,
    InterviewSubmitRequest,
)
from app.models.student import Student
from app.services.auth_service import get_current_student
from app.services.project_verify import interview_service, submission_orchestrator
from app.services.project_verify.submission_orchestrator import gemini_service  # Re-exported for test mocking

router = APIRouter(prefix="/api/project-verify", tags=["Project Verification"])


@router.get("/topic-status")
def get_topic_status(
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Return study day completion, Admin-distributed Final Project, quotas, and unlock state."""
    return submission_orchestrator.get_topic_status_payload(db=db, student=student)


@router.post("/submit", response_model=AnalyzeSubmissionResponse, dependencies=[Depends(submit_rate_limiter)])
async def submit_project(
    background_tasks: BackgroundTasks,
    project_title: str = Form(...),
    project_description: str = Form(""),
    project_outcomes: List[str] = Form(...),
    questions_per_skill: int = Form(2),
    is_final: bool = Form(False),
    zip_file: UploadFile = File(...),
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Accept a project ZIP for background AI evaluation and interview question generation."""
    return submission_orchestrator.create_and_dispatch_submission(
        db=db,
        student=student,
        background_tasks=background_tasks,
        project_title=project_title,
        project_description=project_description,
        project_outcomes=project_outcomes,
        is_final=is_final,
        zip_file=zip_file,
    )


@router.get("/submissions/{submission_id}/interview-questions")
def get_interview_questions(
    submission_id: str,
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Fetch safe interview prompts (without reference answers) within the 24-hour window."""
    return interview_service.get_interview_questions_payload(
        db=db,
        student=student,
        submission_id=submission_id,
    )


@router.post("/submissions/{submission_id}/interview", response_model=AnalyzeSubmissionResponse)
def submit_interview(
    submission_id: str,
    body: InterviewSubmitRequest,
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Grade student interview answers against AI-stored reference answers within 24h window."""
    sub = interview_service.grade_and_complete_interview(
        db=db,
        student=student,
        submission_id=submission_id,
        body=body,
        gemini_service=gemini_service,
    )
    return submission_orchestrator.build_response_from_submission(sub, db=db)


@router.get("/submissions")
def list_submissions(
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """List all project submissions for the authenticated student."""
    return submission_orchestrator.list_student_submissions_payload(db=db, student=student)


@router.get("/submissions/{submission_id}")
def get_submission(
    submission_id: str,
    student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Get submission detail; hides final report and reference answers while interview is not completed."""
    return submission_orchestrator.get_student_submission_detail_payload(
        db=db,
        student=student,
        submission_id=submission_id,
    )
