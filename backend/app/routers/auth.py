"""Authentication API router with sliding-window rate limiting and clean profile serialization."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.rate_limiter import auth_rate_limiter
from app.database.connection import get_db
from app.models.student import Student
from app.schemas.student import StudentLogin, StudentProfileResponse, StudentRegister, TokenResponse
from app.services.auth_service import login_student, register_student

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _build_token_response(student: Student, token: str) -> TokenResponse:
    profile = StudentProfileResponse(
        id=student.id,
        name=student.name,
        email=student.email,
        topic=student.topic,
        goal=student.goal,
        daily_minutes=student.daily_minutes,
        level=student.level,
        role=student.role,
        streak_days=student.streak_days,
        last_active_date=str(student.last_active_date),
        created_at=student.created_at.isoformat(),
    )
    return TokenResponse(access_token=token, token_type="bearer", student=profile)


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(auth_rate_limiter)],
)
def register(data: StudentRegister, db: Session = Depends(get_db)):
    """Register a new student account."""
    student, token = register_student(db, data)
    return _build_token_response(student, token)


@router.post("/login", response_model=TokenResponse, dependencies=[Depends(auth_rate_limiter)])
def login(data: StudentLogin, db: Session = Depends(get_db)):
    """Authenticate an existing account and return JWT token."""
    student, token = login_student(db, data.email, data.password)
    return _build_token_response(student, token)


@router.post("/admin/login", response_model=TokenResponse, dependencies=[Depends(auth_rate_limiter)])
def admin_login(data: StudentLogin, db: Session = Depends(get_db)):
    """Dedicated Administrator authentication endpoint. Strictly validates admin privileges."""
    from app.database.init_db import ensure_single_admin

    ensure_single_admin(db)
    student, token = login_student(db, data.email, data.password)
    if student.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. This account does not possess administrator privileges. Please log in at the Student Portal.",
        )
    return _build_token_response(student, token)


@router.post("/student/login", response_model=TokenResponse, dependencies=[Depends(auth_rate_limiter)])
def student_login(data: StudentLogin, db: Session = Depends(get_db)):
    """Dedicated Student authentication endpoint. Strictly validates student accounts."""
    student, token = login_student(db, data.email, data.password)
    if student.role != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has administrative privileges. Please log in at the Administrator Portal (/admin/login).",
        )
    return _build_token_response(student, token)
