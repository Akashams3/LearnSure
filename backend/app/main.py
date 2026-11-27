import time
import uuid
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import setup_exception_handlers
from app.core.logging_config import get_logger, setup_logging
from app.database.connection import SessionLocal, get_db
import app.database.models  # Ensure all models are registered with Base
from app.database.init_db import ensure_database_exists, initialize_database

from app.routers import (
    auth,
    students,
    preferences,
    placement,
    study_plans,
    quizzes,
    topics,
    progress,
    ai,
    admin,
    project_verify,
)

setup_logging()
logger = get_logger("learnsure.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context: validate security, initialize database schema, and recover stale tasks."""
    settings.validate_production_security()

    try:
        ensure_database_exists()
        db = SessionLocal()
        try:
            initialize_database(db)
            try:
                from app.services.project_verify.submission_orchestrator import (
                    recover_stale_processing_submissions,
                )
                recovered = recover_stale_processing_submissions(db)
                if recovered:
                    logger.warning("Recovered %d stale processing project submissions on startup", recovered)
            except Exception as rec_err:
                logger.warning("Stale submission recovery skipped: %s", rec_err)
        finally:
            db.close()
    except Exception as e:
        logger.warning("Database initialization note: %s", e)

    logger.info("LearnSure Backend API started (env=%s)", settings.ENV)
    yield


app = FastAPI(
    title="LearnSure Backend API",
    description="Modular FastAPI + MySQL Platform for Adaptive Learning, AI Tutoring, and Proctored Project Verification.",
    version="1.1.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    lifespan=lifespan,
)

setup_exception_handlers(app)


@app.middleware("http")
async def security_and_request_id_middleware(request: Request, call_next):
    req_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex[:12]
    request.state.request_id = req_id
    start = time.perf_counter()

    response = await call_next(request)

    elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
    response.headers["X-Request-ID"] = req_id
    response.headers["X-Response-Time-Ms"] = str(elapsed_ms)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# Strict configured CORS origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
)

# Mount Modular API Routers
app.include_router(auth.router)
app.include_router(students.router)
app.include_router(preferences.router)
app.include_router(placement.router)
app.include_router(study_plans.router)
app.include_router(quizzes.router)
app.include_router(topics.router)
app.include_router(progress.router)
app.include_router(ai.router)
app.include_router(admin.router)
app.include_router(project_verify.router)


@app.get("/", tags=["Root"])
def root():
    return {
        "app": "LearnSure Backend API",
        "status": "online",
        "version": "1.1.0",
        "environment": settings.ENV,
        "docs": "/docs" if settings.DEBUG else None,
    }


@app.get("/api/health", tags=["Root"])
def health_check(db: Session = Depends(get_db)):
    """Execute a live MySQL ping and report database readiness."""
    started = time.perf_counter()
    try:
        db.execute(text("SELECT 1"))
        db_ms = round((time.perf_counter() - started) * 1000, 2)
        return {
            "status": "healthy",
            "mysql": "connected",
            "db_latency_ms": db_ms,
            "environment": settings.ENV,
        }
    except Exception as exc:
        logger.error("Health check failed: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "unhealthy",
                "mysql": "disconnected",
            },
        )
