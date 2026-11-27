"""
ProjectSubmission SQLAlchemy model.

Stores the result of a student's project submission for a given topic.
Used to gate topic progression: student must submit and pass (alignment_score >= 0.6)
before choosing the next topic.
"""

import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.database.connection import Base


def _new_uuid() -> str:
    return str(uuid.uuid4())


class ProjectSubmission(Base):
    __tablename__ = "project_submissions"

    id = Column(String(36), primary_key=True, default=_new_uuid)

    # Links
    student_id = Column(String(36), ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    topic = Column(String(200), nullable=False)          # topic the student was studying

    # Submission metadata
    project_title = Column(String(200), nullable=False)
    project_description = Column(Text, default="")
    project_outcomes = Column(Text, default="")          # newline-separated stated outcomes

    # AI Evaluation result (stored as JSON strings for portability)
    suggested_skills_json = Column(Text, default="[]")   # JSON array
    evaluation_report_json = Column(Text, default="{}")  # JSON object
    project_statistics_json = Column(Text, default="{}")  # JSON object

    # Key metrics
    alignment_score = Column(Float, default=0.0)         # 0.0 – 1.0
    overall_alignment = Column(String(20), default="")   # strong | partial | weak
    processing_time_ms = Column(Integer, default=0)

    # Verdict & Interview Defense
    is_final = Column(Boolean, default=False)          # True if official topic Final Project given by Admin
    passed = Column(Boolean, default=False)              # True only when code alignment >= 0.6 AND interview >= 0.5
    assigned_project_id = Column(String(36), nullable=True)
    within_deadline = Column(Boolean, default=True)
    tech_stack_json = Column(Text, default="[]")

    interview_status = Column(String(30), default="pending")   # processing | pending | expired | completed | failed
    interview_score = Column(Float, default=0.0)               # 0.0 - 1.0
    proctoring_violations = Column(Integer, default=0)
    interview_qa_json = Column(Text, default="[]")             # Stores questions, AI reference answers, student answers, & comparison feedback
    questions_generated_at = Column(DateTime, nullable=True)   # UTC timestamp when AI finished generating interview questions
    interview_available_until = Column(DateTime, nullable=True) # 24h (1-day) availability window deadline

    submitted_at = Column(DateTime, default=datetime.utcnow)

    # Relationship
    student = relationship("Student", backref="project_submissions")

    def __repr__(self) -> str:
        return (
            f"<ProjectSubmission id={self.id} topic={self.topic!r} "
            f"score={self.alignment_score} passed={self.passed}>"
        )
