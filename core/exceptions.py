# Shared exception types + handlers

import logging
from typing import Any, Dict
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from slowapi.errors import RateLimitExceeded
from sqlalchemy.exc import SQLAlchemyError

logger = logging.getLogger("nexdb.core.exceptions")

# ==============================================================================
# 🛠️ 1. Custom Core System Exceptions
# ==============================================================================

class NexDBException(Exception):
    """Base exception class for all custom NexDB platform errors."""
    def __init__(self, message: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class EntityNotFoundException(NexDBException):
    """Raised when a requested database record does not intersect storage boundaries."""
    def __init__(self, message: str = "The requested resource could not be found."):
        super().__init__(message, status_code=status.HTTP_404_NOT_FOUND)


class AuthorizationException(NexDBException):
    """Raised when a user breaches domain ownership guardrails or access controls."""
    def __init__(self, message: str = "Access denied. Insufficient permissions."):
        super().__init__(message, status_code=status.HTTP_403_FORBIDDEN)


# ==============================================================================
# ⚡ 2. Centralized Exception Handlers (Payload Standardizers)
# ==============================================================================

async def custom_base_exception_handler(request: Request, exc: NexDBException) -> JSONResponse:
    """Handles all specialized internal NexDBException errors cleanly."""
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "error": exc.message, "code": exc.__class__.__name__}
    )


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """
    Intercepts Pydantic validation failures at the API gate.
    Sanitizes output formatting to match UI error parsing contracts.
    """
    logger.warning(f"Input validation failure recorded at path: {request.url.path}. Details: {exc.errors()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=jsonable_encoder({
            "success": False,
            "error": "The request payload structure contains invalid or malformed data attributes.",
            "details": exc.errors()
        })
    )


async def rate_limit_exception_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    """Handles SlowAPI rate-limiting overruns to protect against DoS attacks."""
    logger.warning(f"Rate limit exceeded by IP client mapping against route: {request.url.path}")
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={
            "success": False,
            "error": "Too many requests. Please slow down and try again later.",
            "retry_after": exc.detail
        }
    )


async def database_exception_handler(request: Request, exc: SQLAlchemyError) -> JSONResponse:
    """
    Critical Security Guardrail: Catches raw database execution errors.
    Logs full stack traces internally for debug tracking, but hides table schemas,
    query parameters, and connection logs from the public JSON response.
    """
    logger.critical(f"Database infrastructure anomaly intercepted at transaction level: {str(exc)}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "error": "An internal data storage transaction anomaly occurred. Core engineers have been notified."
        }
    )


async def global_panic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch-all fallback router block mapping unhandled Python runtime crashes."""
    logger.critical(f"Unhandled system panic exception triggered: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "error": "An unexpected critical platform error occurred. Service execution aborted."
        }
    )


# ==============================================================================
# ⚙️ 3. Registration Hook Interface
# ==============================================================================

def register_exception_handlers(app: FastAPI) -> None:
    """Binds all centralized exception hooks to the main FastAPI application workflow instance."""
    app.add_exception_handler(NexDBException, custom_base_exception_handler)
    app.add_exception_handler(EntityNotFoundException, custom_base_exception_handler)
    app.add_exception_handler(AuthorizationException, custom_base_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(RateLimitExceeded, rate_limit_exception_handler)
    app.add_exception_handler(SQLAlchemyError, database_exception_handler)
    app.add_exception_handler(Exception, global_panic_exception_handler)