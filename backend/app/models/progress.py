from datetime import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String(36), ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    date_iso = Column(String(10), nullable=False)  # YYYY-MM-DD
    timestamp = Column(DateTime, default=datetime.utcnow)
    type = Column(String(50), nullable=False)  # "placement", "module", "quiz", "tutor"
    title = Column(String(200), nullable=False)
    detail = Column(Text, nullable=False)
    minutes = Column(Integer, default=15)
    score_percentage = Column(Float, nullable=True)

    # Relationship
    student = relationship("Student", back_populates="activities")


class PlatformDailyMetric(Base):
    __tablename__ = "platform_daily_metrics"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    date_iso = Column(String(10), unique=True, index=True, nullable=False)  # YYYY-MM-DD
    day_name = Column(String(10), nullable=False)  # Mon, Tue, Wed, Thu, Fri, Sat, Sun
    total_minutes = Column(Integer, default=0)
    quiz_attempts_count = Column(Integer, default=0)
    active_students = Column(Integer, default=0)
    avg_quiz_score = Column(Float, default=0.0)
    tasks_completed = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

