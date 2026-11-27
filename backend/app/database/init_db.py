"""Database Initialization & Single Admin Bootstrapper for LearnMate AI.

Automates first-time setup:
1. Connects to MySQL server and automatically creates the target database (e.g. `learnmate_db`) if it doesn't exist.
2. Creates all ORM tables via SQLAlchemy metadata.
3. Seeds standard curriculum topics, lessons, and diagnostic placement questions.
4. Creates exactly ONE administrator account (`admin@learnmate.ai` / `admin123`) if not already present.
5. Keeps the student roster clean for real student registrations.
"""

from datetime import datetime, date
import uuid
from typing import Optional
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.database.connection import SessionLocal, Base, engine
from app.models.student import Student
from app.models.quiz import Quiz, QuizQuestion
from app.routers.topics import ensure_default_topics_and_lessons
from app.services.quiz_service import get_predefined_placement_questions


def ensure_database_exists() -> bool:
    """Connect to MySQL and ensure the target database exists before table creation."""
    hosts = [settings.effective_host, "localhost", "127.0.0.1", "::1"]
    unique_hosts = list(dict.fromkeys(hosts))

    last_error: Optional[Exception] = None
    for host in unique_hosts:
        try:
            import pymysql

            conn = pymysql.connect(
                host=host,
                port=settings.effective_port,
                user=settings.effective_user,
                password=settings.effective_password,
                charset="utf8mb4",
                autocommit=True,
            )
            with conn.cursor() as cur:
                cur.execute(
                    f"CREATE DATABASE IF NOT EXISTS `{settings.effective_db_name}` "
                    f"CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
                )
            conn.close()
            print(f"[InitDB] Verified/created MySQL database: '{settings.effective_db_name}' via {host}:{settings.effective_port}")
            return True
        except Exception as exc:
            last_error = exc
            continue

    print(f"[InitDB] Warning: Could not auto-create database (might already exist): {last_error}")
    return False


def ensure_single_admin(db: Session) -> Student:
    """Ensure exactly one platform administrator exists with default credentials."""
    from app.core.security import verify_password

    admin_user = (
        db.query(Student)
        .filter((Student.role == "admin") | (Student.email == "admin@learnmate.ai"))
        .first()
    )

    if not admin_user:
        admin_user = Student(
            id=f"admin-{uuid.uuid4().hex[:8]}",
            name="System Administrator",
            email="admin@learnmate.ai",
            hashed_password=hash_password("admin123"),
            topic="System Administration",
            goal="Oversee curriculum and student performance",
            daily_minutes=60,
            level="Advanced",
            role="admin",
            streak_days=1,
            last_active_date=date.today(),
            created_at=datetime.utcnow(),
        )
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        print("[InitDB] Created default Administrator on first run: admin@learnmate.ai / admin123")
    else:
        changed = False
        # Ensure role is admin
        if admin_user.role != "admin":
            admin_user.role = "admin"
            changed = True
        # Ensure default admin password hash is valid
        if admin_user.email == "admin@learnmate.ai" and not verify_password("admin123", admin_user.hashed_password):
            admin_user.hashed_password = hash_password("admin123")
            changed = True
        if changed:
            db.commit()
            db.refresh(admin_user)
            print("[InitDB] Verified and synced default Administrator credentials: admin@learnmate.ai / admin123")

    return admin_user


def cleanup_dummy_students(db: Session) -> None:
    """Remove any dummy/mock student accounts so only the single admin exists initially."""
    dummy = db.query(Student).filter(Student.email == "alex@learnmate.ai").first()
    if dummy:
        try:
            db.delete(dummy)
            db.commit()
            print("[InitDB] Cleaned up legacy demo student account.")
        except Exception as e:
            db.rollback()
            print(f"[InitDB] Note on cleanup: {e}")


def reset_to_single_admin(db: Session) -> None:
    """Clear all non-admin students and associated records, ensuring only 1 admin remains."""
    non_admins = db.query(Student).filter(Student.role != "admin").all()
    count = len(non_admins)
    for s in non_admins:
        db.delete(s)
    db.commit()
    print(f"[InitDB] Reset complete: removed {count} student accounts. Only 1 administrator remains.")


def initialize_database(db: Session, reset: bool = False) -> None:
    """Full initialization pipeline for first-time launch."""
    # 1. Create tables
    Base.metadata.create_all(bind=engine)

    # 1b. Verify/migrate runtime columns for existing tables
    try:
        from sqlalchemy import text
        with engine.connect() as conn:
            cur = conn.execute(text("SHOW COLUMNS FROM topics LIKE 'total_days'"))
            if not cur.fetchone():
                conn.execute(text("ALTER TABLE topics ADD COLUMN total_days INT NOT NULL DEFAULT 7"))
                conn.commit()
                print("[InitDB] Migrated: added 'total_days' column to topics table.")

            cur = conn.execute(text("SHOW COLUMNS FROM quiz_attempts LIKE 'module_day'"))
            if not cur.fetchone():
                conn.execute(text("ALTER TABLE quiz_attempts ADD COLUMN module_day INT NULL"))
                conn.commit()
                print("[InitDB] Migrated: added 'module_day' column to quiz_attempts table.")

            cur = conn.execute(text("SHOW COLUMNS FROM quiz_attempts LIKE 'quiz_type'"))
            if not cur.fetchone():
                conn.execute(text("ALTER TABLE quiz_attempts ADD COLUMN quiz_type VARCHAR(50) NOT NULL DEFAULT 'practice'"))
                conn.commit()
                print("[InitDB] Migrated: added 'quiz_type' column to quiz_attempts table.")

            # Migrate placement_results audit columns
            for col_name in ["questions_data", "submitted_answers", "review_breakdown"]:
                cur = conn.execute(text(f"SHOW COLUMNS FROM placement_results LIKE '{col_name}'"))
                if not cur.fetchone():
                    conn.execute(text(f"ALTER TABLE placement_results ADD COLUMN {col_name} JSON NULL"))
                    conn.commit()
                    print(f"[InitDB] Migrated: added '{col_name}' JSON column to placement_results table.")

            # Migrate quiz_attempts audit columns
            for col_name in ["questions_data", "review_breakdown"]:
                cur = conn.execute(text(f"SHOW COLUMNS FROM quiz_attempts LIKE '{col_name}'"))
                if not cur.fetchone():
                    conn.execute(text(f"ALTER TABLE quiz_attempts ADD COLUMN {col_name} JSON NULL"))
                    conn.commit()
                    print(f"[InitDB] Migrated: added '{col_name}' JSON column to quiz_attempts table.")

            # Migrate topics final project columns
            for col_name, col_def in [
                ("final_project_title", "VARCHAR(200) NULL"),
                ("final_project_description", "TEXT NULL"),
                ("final_project_outcomes", "JSON NULL"),
            ]:
                cur = conn.execute(text(f"SHOW COLUMNS FROM topics LIKE '{col_name}'"))
                if not cur.fetchone():
                    conn.execute(text(f"ALTER TABLE topics ADD COLUMN {col_name} {col_def}"))
                    conn.commit()
                    print(f"[InitDB] Migrated: added '{col_name}' column to topics table.")

            # Migrate project_submissions columns
            for col_name, col_def in [
                ("is_final", "TINYINT(1) NOT NULL DEFAULT 0"),
                ("assigned_project_id", "VARCHAR(36) NULL"),
                ("within_deadline", "TINYINT(1) NOT NULL DEFAULT 1"),
                ("tech_stack_json", "TEXT NULL"),
                ("interview_status", "VARCHAR(30) NOT NULL DEFAULT 'completed'"),
                ("interview_score", "FLOAT NOT NULL DEFAULT 0.0"),
                ("proctoring_violations", "INT NOT NULL DEFAULT 0"),
                ("interview_qa_json", "LONGTEXT NULL"),
                ("questions_generated_at", "DATETIME NULL"),
                ("interview_available_until", "DATETIME NULL"),
            ]:
                cur = conn.execute(text(f"SHOW COLUMNS FROM project_submissions LIKE '{col_name}'"))
                if not cur.fetchone():
                    conn.execute(text(f"ALTER TABLE project_submissions ADD COLUMN {col_name} {col_def}"))
                    conn.commit()
                    print(f"[InitDB] Migrated: added '{col_name}' column to project_submissions table.")
    except Exception as mig_err:
        print(f"[InitDB] Note on schema check: {mig_err}")

    # 2. Seed topics & curriculum lessons
    ensure_default_topics_and_lessons(db)

    # 3. Seed diagnostic placement questions
    get_predefined_placement_questions(db, "Computer Science")

    # 4. Seed practice quiz if none exists
    if not db.query(Quiz).first():
        sample_quiz = Quiz(
            id="quiz-web-intro",
            title="Web Architecture & React Fundamentals",
            topic="Web Development",
            difficulty="Beginner",
            total_questions=3,
            created_at=datetime.utcnow(),
        )
        db.add(sample_quiz)
        db.flush()

        q1 = QuizQuestion(
            id="prq-w1",
            quiz_id=sample_quiz.id,
            topic="Web Development",
            question="Why is immutability recommended when updating component state in modern web applications?",
            options=[
                "It enables predictable change detection and prevents unexpected side effects",
                "It bypasses the JavaScript virtual machine optimizer",
                "It compresses memory consumption by 90%",
                "It allows global variables to be modified from anywhere",
            ],
            correct_index=0,
            difficulty="Beginner",
            explanation="Immutability guarantees that object references change only when state changes, making re-rendering deterministic.",
            concept_tag="State Management",
            is_placement=False,
        )
        q2 = QuizQuestion(
            id="prq-w2",
            quiz_id=sample_quiz.id,
            topic="Web Development",
            question="Which HTTP method is idempotent and conventionally used to retrieve data without side effects?",
            options=["POST", "GET", "PATCH", "DELETE"],
            correct_index=1,
            difficulty="Beginner",
            explanation="GET requests are safe and idempotent; repeating them does not alter server state.",
            concept_tag="REST APIs",
            is_placement=False,
        )
        q3 = QuizQuestion(
            id="prq-w3",
            quiz_id=sample_quiz.id,
            topic="Web Development",
            question="What is the primary role of an error boundary in a modern component-based UI?",
            options=[
                "To automatically fix syntax errors in production",
                "To catch runtime exceptions in child component trees and render a graceful fallback UI",
                "To prevent any network requests from failing",
                "To accelerate CSS animation rendering speeds",
            ],
            correct_index=1,
            difficulty="Beginner",
            explanation="Error boundaries isolate JavaScript errors so a crash in one widget does not take down the entire application.",
            concept_tag="Resilience & Error Boundaries",
            is_placement=False,
        )
        db.add_all([q1, q2, q3])
        db.commit()

    # 5. Ensure single Administrator
    ensure_single_admin(db)

    # 6. Remove dummy students so only the 1 admin exists
    cleanup_dummy_students(db)

    # 7. If reset requested, clear all non-admin students
    if reset:
        reset_to_single_admin(db)

    print(f"[InitDB] Database '{settings.effective_db_name}' initialized successfully with 1 admin.")


if __name__ == "__main__":
    import sys
    is_reset = "--reset" in sys.argv
    ensure_database_exists()
    session = SessionLocal()
    try:
        initialize_database(session, reset=is_reset)
    finally:
        session.close()
