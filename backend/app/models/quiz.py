from datetime import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Boolean, Text, JSON
from sqlalchemy.orm import relationship

from app.database.connection import Base


class Topic(Base):
    __tablename__ = "topics"

    id = Column(String(50), primary_key=True)  # e.g., "web-dev", "python-core"
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(100), default="Programming")
    difficulty = Column(String(50), default="All Levels")
    total_lessons = Column(Integer, default=5)
    total_days = Column(Integer, default=7, nullable=False)
    final_project_title = Column(String(200), nullable=True)
    final_project_description = Column(Text, nullable=True)
    final_project_outcomes = Column(JSON, default=list)

    # Relationships
    lessons = relationship("Lesson", back_populates="topic_rel", cascade="all, delete-orphan", order_by="Lesson.order_index")


class Lesson(Base):
    __tablename__ = "lessons"

    id = Column(String(50), primary_key=True)  # e.g., "lesson-python-1"
    topic_id = Column(String(50), ForeignKey("topics.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(200), nullable=False)
    difficulty = Column(String(50), default="Beginner")
    summary = Column(Text, nullable=False)
    content = Column(Text, nullable=False)  # Markdown formatted
    key_takeaways = Column(JSON, default=list)  # list of strings
    order_index = Column(Integer, default=1)

    # Relationships
    topic_rel = relationship("Topic", back_populates="lessons")


class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(String(50), primary_key=True)  # e.g., "quiz-py-basic"
    title = Column(String(200), nullable=False)
    topic = Column(String(100), nullable=False)
    difficulty = Column(String(50), default="Beginner")
    total_questions = Column(Integer, default=5)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Questions relationship
    questions = relationship("QuizQuestion", back_populates="quiz", cascade="all, delete-orphan")


class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id = Column(String(50), primary_key=True, default=lambda: f"q-{uuid.uuid4().hex[:8]}")
    quiz_id = Column(String(50), ForeignKey("quizzes.id", ondelete="SET NULL"), nullable=True)
    topic = Column(String(100), nullable=False)
    question = Column(Text, nullable=False)
    options = Column(JSON, nullable=False)  # List of strings [opt0, opt1, opt2, opt3]
    correct_index = Column(Integer, nullable=False)
    difficulty = Column(String(50), default="Beginner")
    explanation = Column(Text, nullable=False)
    concept_tag = Column(String(100), nullable=False)
    is_placement = Column(Boolean, default=False)

    # Relationship
    quiz = relationship("Quiz", back_populates="questions")


class PlacementResult(Base):
    __tablename__ = "placement_results"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String(36), ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    quiz_title = Column(String(200), nullable=False)
    topic = Column(String(100), nullable=False)
    score = Column(Integer, nullable=False)
    total = Column(Integer, nullable=False)
    percentage = Column(Float, nullable=False)
    assigned_level = Column(String(50), nullable=False)  # Beginner, Intermediate, Advanced
    summary = Column(Text, nullable=False)
    weak_areas = Column(JSON, default=list)
    strong_areas = Column(JSON, default=list)
    questions_data = Column(JSON, default=list)  # Audit: list of questions asked (id, question, options, correct_index, explanation, etc.)
    submitted_answers = Column(JSON, default=list)  # Audit: student's submitted answers
    review_breakdown = Column(JSON, default=list)  # Audit: question-by-question review with is_correct, student_choice, correct_choice
    completed_at = Column(DateTime, default=datetime.utcnow)

    # Relationship
    student = relationship("Student", back_populates="placement_results")


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String(36), ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    quiz_id = Column(String(50), ForeignKey("quizzes.id", ondelete="SET NULL"), nullable=True)
    quiz_title = Column(String(200), nullable=False)
    topic = Column(String(100), nullable=False)
    difficulty = Column(String(50), default="Beginner")
    score = Column(Integer, nullable=False)
    total = Column(Integer, nullable=False)
    percentage = Column(Float, nullable=False)
    weak_areas = Column(JSON, default=list)
    strong_areas = Column(JSON, default=list)
    selected_answers = Column(JSON, default=list)
    questions_data = Column(JSON, default=list)  # Audit: list of questions asked
    review_breakdown = Column(JSON, default=list)  # Audit: question-by-question review
    module_day = Column(Integer, nullable=True)
    quiz_type = Column(String(50), default="practice", nullable=False)  # "placement" | "practice"
    completed_at = Column(DateTime, default=datetime.utcnow)

    # Relationship
    student = relationship("Student", back_populates="quiz_attempts")
