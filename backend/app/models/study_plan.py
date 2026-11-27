from datetime import datetime
import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean, Text, JSON
from sqlalchemy.orm import relationship

from app.database.connection import Base


class StudyPlan(Base):
    __tablename__ = "study_plans"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String(36), ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    plan_title = Column(String(200), nullable=False)
    topic = Column(String(100), default="Computer Science")
    summary = Column(Text, nullable=False)
    total_days = Column(Integer, default=7)
    is_active = Column(Boolean, default=True)
    generated_at = Column(DateTime, default=datetime.utcnow)

    # Relationship
    student = relationship("Student", back_populates="study_plans")
    modules = relationship("StudyModule", back_populates="plan", cascade="all, delete-orphan", order_by="StudyModule.day")


class StudyModule(Base):
    __tablename__ = "study_modules"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    plan_id = Column(String(36), ForeignKey("study_plans.id", ondelete="CASCADE"), nullable=False)
    day = Column(Integer, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    estimated_minutes = Column(Integer, default=30)
    difficulty = Column(String(50), default="Beginner")
    key_concepts = Column(JSON, default=list)  # list of strings
    practice_goal = Column(Text, nullable=False)
    completed = Column(Boolean, default=False)
    completed_at = Column(DateTime, nullable=True)

    # Relationship
    plan = relationship("StudyPlan", back_populates="modules")
