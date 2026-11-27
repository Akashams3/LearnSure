"""Modular global exception handling for LearnSure FastAPI application."""

from fastapi import FastAPI, Request, HTTPException, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.core.logging_config import get_logger

logger = get_logger("learnsure.exceptions")


def setup_exception_handlers(app: FastAPI) -> None:
    """Register centralized exception handlers with production-safe error redaction."""

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException):
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "detail": exc.detail,
                "status_code": exc.status_code,
                "request_id": getattr(request.state, "request_id", None),
                "success": False,
            },
            headers=getattr(exc, "headers", None),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        error_messages = []
        for err in exc.errors():
            loc = " -> ".join(str(l) for l in err.get("loc", []))
            msg = err.get("msg", "Invalid value")
            error_messages.append(f"{loc}: {msg}")
        formatted_msg = "; ".join(error_messages)
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "detail": formatted_msg,
                "errors": exc.errors() if settings.DEBUG else None,
                "status_code": status.HTTP_422_UNPROCESSABLE_ENTITY,
                "request_id": getattr(request.state, "request_id", None),
                "success": False,
            },
        )

    @app.exception_handler(SQLAlchemyError)
    async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
        req_id = getattr(request.state, "request_id", None)
        logger.exception("Database error on %s %s [req=%s]", request.method, request.url.path, req_id)
        detail = (
            f"Database transaction error: {str(exc).splitlines()[0]}"
            if settings.DEBUG
            else "A database error occurred while processing your request."
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "detail": detail,
                "status_code": status.HTTP_500_INTERNAL_SERVER_ERROR,
                "request_id": req_id,
                "success": False,
            },
        )

    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        req_id = getattr(request.state, "request_id", None)
        logger.exception("Unhandled exception on %s %s [req=%s]", request.method, request.url.path, req_id)
        detail = (
            f"An unexpected server error occurred: {str(exc)}"
            if settings.DEBUG
            else "An unexpected server error occurred. Reference the request_id for support."
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "detail": detail,
                "status_code": status.HTTP_500_INTERNAL_SERVER_ERROR,
                "request_id": req_id,
                "success": False,
            },
        )
