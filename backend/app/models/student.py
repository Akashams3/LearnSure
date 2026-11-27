from datetime import datetime, date
import uuid
from sqlalchemy import Column, String, Integer, DateTime, Date, ForeignKey, Boolean, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


class Student(Base):
    __tablename__ = "students"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    topic = Column(String(100), default="Computer Science")
    goal = Column(String(255), default="Practical application and technical confidence")
    daily_minutes = Column(Integer, default=30)
    level = Column(String(50), default="Beginner")  # Beginner, Intermediate, Advanced
    role = Column(String(20), default="student", nullable=False)  # "student" or "admin"
    streak_days = Column(Integer, default=1)
    last_active_date = Column(Date, default=date.today)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    preferences = relationship("StudentPreference", back_populates="student", uselist=False, cascade="all, delete-orphan")
    placement_results = relationship("PlacementResult", back_populates="student", cascade="all, delete-orphan")
    study_plans = relationship("StudyPlan", back_populates="student", cascade="all, delete-orphan")
    quiz_attempts = relationship("QuizAttempt", back_populates="student", cascade="all, delete-orphan")
    activities = relationship("ActivityLog", back_populates="student", cascade="all, delete-orphan")


class StudentPreference(Base):
    __tablename__ = "student_preferences"

    id = Column(Integer, primary_key=True, autoincrement=True)
    student_id = Column(String(36), ForeignKey("students.id", ondelete="CASCADE"), unique=True, nullable=False)
    topic = Column(String(100), default="Computer Science")
    goal = Column(String(255), default="Career Advancement")
    daily_minutes = Column(Integer, default=30)
    preferred_difficulty = Column(String(50), default="Beginner")
    reminder_notifications = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationship
    student = relationship("Student", back_populates="preferences")
