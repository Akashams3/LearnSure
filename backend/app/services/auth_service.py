from datetime import datetime, date
from typing import Optional
from sqlalchemy.orm import Session
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.database.connection import get_db
from app.models.student import Student, StudentPreference
from app.schemas.student import StudentRegister, StudentUpdate, StudentPreferenceSchema
from app.core.security import hash_password, verify_password, create_access_token, decode_access_token

security = HTTPBearer(auto_error=False)


def get_student_by_email(db: Session, email: str) -> Optional[Student]:
    return db.query(Student).filter(Student.email == email.lower()).first()


def get_student_by_id(db: Session, student_id: str) -> Optional[Student]:
    return db.query(Student).filter(Student.id == student_id).first()


def register_student(db: Session, data: StudentRegister) -> tuple[Student, str]:
    existing = get_student_by_email(db, data.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A student with this email address already exists."
        )

    hashed_pw = hash_password(data.password)
    student = Student(
        name=data.name.strip(),
        email=data.email.lower().strip(),
        hashed_password=hashed_pw,
        topic=data.topic or "Computer Science",
        goal=data.goal or "Practical application and technical confidence",
        daily_minutes=data.daily_minutes or 30,
        level=data.level or "Beginner",
        role=data.role or "student",
        streak_days=1,
        last_active_date=date.today(),
        created_at=datetime.utcnow()
    )
    db.add(student)
    db.flush()

    # Create default learning preference
    preference = StudentPreference(
        student_id=student.id,
        topic=student.topic,
        goal=student.goal,
        daily_minutes=student.daily_minutes,
        preferred_difficulty=student.level,
        reminder_notifications=True
    )
    db.add(preference)
    db.commit()
    db.refresh(student)

    # Generate token with role
    token = create_access_token({"sub": student.id, "email": student.email, "role": student.role})
    return student, token


def login_student(db: Session, email: str, password: str) -> tuple[Student, str]:
    normalized_email = email.lower().strip()
    student = get_student_by_email(db, normalized_email)
    if not student and normalized_email == "admin@learnmate.ai":
        from app.database.init_db import ensure_single_admin
        student = ensure_single_admin(db)

    if not student or not verify_password(password, student.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )

    # Update streak/last active date
    today = date.today()
    if student.last_active_date != today:
        diff_days = (today - student.last_active_date).days
        if diff_days == 1:
            student.streak_days = max(1, student.streak_days) + 1
        elif diff_days > 1:
            student.streak_days = 1
        student.last_active_date = today
        db.commit()
        db.refresh(student)

    token = create_access_token({"sub": student.id, "email": student.email, "role": student.role})
    return student, token


def get_student_completed_topics(db: Session, student_id: str) -> list[str]:
    """Return unique curriculum topics where the student has passed the Final Capstone."""
    from app.models.project_submission import ProjectSubmission

    passed_subs = (
        db.query(ProjectSubmission)
        .filter(
            ProjectSubmission.student_id == student_id,
            ProjectSubmission.is_final == True,
            ProjectSubmission.passed == True,
        )
        .order_by(ProjectSubmission.submitted_at.asc())
        .all()
    )
    seen: set[str] = set()
    completed: list[str] = []
    for sub in passed_subs:
        if getattr(sub, "interview_status", "completed") != "completed":
            continue
        t = (sub.topic or "").strip()
        if t and t.lower() not in seen:
            seen.add(t.lower())
            completed.append(t)
    return completed


def can_student_switch_topic(db: Session, student: Student) -> tuple[bool, str]:
    """Check whether the student has completed all study days and passed the Final Project for their current topic."""
    if not student.topic:
        return True, ""

    from app.models.study_plan import StudyPlan
    from app.models.project_submission import ProjectSubmission

    # Find active/matching study plan for current topic
    plans = (
        db.query(StudyPlan)
        .filter(StudyPlan.student_id == student.id)
        .order_by(StudyPlan.generated_at.desc())
        .all()
    )
    active_plan = next(
        (p for p in plans if (p.topic or "").strip().lower() == student.topic.strip().lower()),
        plans[0] if plans else None,
    )

    if not active_plan or not active_plan.modules:
        return False, f"Complete all study modules and the Final Project for '{student.topic}' before switching topics."

    incomplete_days = [m.day for m in active_plan.modules if not m.completed]
    if incomplete_days:
        return False, f"Complete all study days for '{student.topic}' ({len(active_plan.modules) - len(incomplete_days)}/{len(active_plan.modules)} done) before switching topics."

    passed_final = (
        db.query(ProjectSubmission)
        .filter(
            ProjectSubmission.student_id == student.id,
            ProjectSubmission.is_final == True,
            ProjectSubmission.passed == True,
        )
        .all()
    )
    has_passed_for_topic = any(
        (sub.topic or "").strip().lower() == student.topic.strip().lower()
        and getattr(sub, "interview_status", "completed") == "completed"
        for sub in passed_final
    )
    if not has_passed_for_topic:
        return False, f"Pass the Admin Final Project and Proctored Interview for '{student.topic}' before switching topics."

    return True, ""


def update_student_profile(db: Session, student: Student, data: StudentUpdate) -> Student:
    if data.topic is not None and data.topic.strip().lower() != (student.topic or "").strip().lower():
        completed_topics = {t.lower() for t in get_student_completed_topics(db, student.id)}
        if data.topic.strip().lower() in completed_topics:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"You have already completed '{data.topic.strip()}'. Completed topics cannot be selected again; please choose a new topic.",
            )
        allowed, reason = can_student_switch_topic(db, student)
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=reason,
            )
    if data.name is not None:
        student.name = data.name.strip()
    if data.email is not None and data.email.lower().strip() != student.email:
        other = get_student_by_email(db, data.email)
        if other and other.id != student.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This email address is already in use by another account."
            )
        student.email = data.email.lower().strip()
    if data.topic is not None:
        student.topic = data.topic.strip()
    if data.goal is not None:
        student.goal = data.goal.strip()
    if data.daily_minutes is not None:
        student.daily_minutes = data.daily_minutes
    if data.level is not None:
        student.level = data.level
    if data.role is not None:
        student.role = data.role
    if data.password:
        student.hashed_password = hash_password(data.password)

    db.commit()
    db.refresh(student)
    return student


def get_or_create_preferences(db: Session, student: Student) -> StudentPreference:
    pref = db.query(StudentPreference).filter(StudentPreference.student_id == student.id).first()
    if not pref:
        pref = StudentPreference(
            student_id=student.id,
            topic=student.topic,
            goal=student.goal,
            daily_minutes=student.daily_minutes,
            preferred_difficulty=student.level,
            reminder_notifications=True
        )
        db.add(pref)
        db.commit()
        db.refresh(pref)
    return pref


def update_preferences(db: Session, student: Student, data: StudentPreferenceSchema) -> StudentPreference:
    pref = get_or_create_preferences(db, student)
    if data.topic is not None and data.topic.strip().lower() != (student.topic or "").strip().lower():
        allowed, reason = can_student_switch_topic(db, student)
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=reason,
            )
        pref.topic = data.topic
        student.topic = data.topic
    if data.goal is not None:
        pref.goal = data.goal
        student.goal = data.goal
    if data.daily_minutes is not None:
        pref.daily_minutes = data.daily_minutes
        student.daily_minutes = data.daily_minutes
    if data.preferred_difficulty is not None:
        pref.preferred_difficulty = data.preferred_difficulty
    if data.reminder_notifications is not None:
        pref.reminder_notifications = data.reminder_notifications

    db.commit()
    db.refresh(pref)
    db.refresh(student)
    return pref


def get_current_student(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> Student:
    """Dependency to retrieve the currently logged in student from Bearer JWT token."""
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please provide a valid Bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    student_id = payload.get("sub")
    if not student_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload."
        )

    student = get_student_by_id(db, student_id)
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found."
        )

    return student


def get_current_admin(
    student: Student = Depends(get_current_student)
) -> Student:
    """Dependency ensuring user has admin role."""
    if student.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges required to access this resource."
        )
    return student


def get_current_student_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> Optional[Student]:
    """Dependency that returns current student if authenticated, or None."""
    if not credentials:
        return None

    token = credentials.credentials
    payload = decode_access_token(token)
    if not payload:
        return None

    student_id = payload.get("sub")
    if not student_id:
        return None

    return get_student_by_id(db, student_id)
