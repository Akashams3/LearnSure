"""
AssignedProject SQLAlchemy model.

Stores per-student Final Capstone Projects distributed by the Admin after
(or in readiness for) completing all days of learning for a topic.
Includes Project Name, Problem Statement, Tech Stack, Expected Outcomes,
and a 1-week (7-day) completion deadline.
"""

import uuid
from datetime import datetime, timedelta
from sqlalchemy import Column, String, Integer, DateTime, Text, JSON, ForeignKey
from sqlalchemy.orm import relationship

from app.database.connection import Base


def _new_uuid() -> str:
    return str(uuid.uuid4())


class AssignedProject(Base):
    __tablename__ = "assigned_projects"

    id = Column(String(36), primary_key=True, default=_new_uuid)
    student_id = Column(
        String(36),
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    topic = Column(String(200), nullable=False)

    project_name = Column(String(200), nullable=False)
    problem_statement = Column(Text, nullable=False)
    tech_stack = Column(JSON, default=list)          # e.g. ["Python", "FastAPI", "MySQL", "React"]
    expected_outcomes = Column(JSON, default=list)   # list of outcome strings

    duration_days = Column(Integer, default=7, nullable=False)  # 1-week default
    assigned_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    due_at = Column(
        DateTime,
        default=lambda: datetime.utcnow() + timedelta(days=7),
        nullable=False,
    )

    # assigned | submitted | passed | needs_revision
    status = Column(String(40), default="assigned", nullable=False)
    assigned_by = Column(String(150), default="System Administrator")

    student = relationship("Student", backref="assigned_projects")

    def __repr__(self) -> str:
        return (
            f"<AssignedProject id={self.id} student={self.student_id} "
            f"project={self.project_name!r} status={self.status}>"
        )
