import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

# Core Infrastructure Imports (Squad A Foundations)
from core.config import settings
from core.database import async_engine, Base
from core.redis import redis_manager
from core.security import limiter
from core.exceptions import register_exception_handlers

# Domain Modules Routing Architecture (Squad A & B Unified Bridge)
from modules.auth.router import router as auth_router
from modules.debs.router import router as debs_router
from modules.collaboration.router import router as collaboration_router
from modules.ai_review.router import router as ai_review_router

# Model imports — required so each table registers with Base.metadata before
# create_all() runs below. Not directly used elsewhere in this file, but the
# import itself has the necessary side effect.
import modules.auth.models          # noqa: F401
import modules.debs.models          # noqa: F401
import modules.ai_review.models     # noqa: F401
import modules.collaboration.models # noqa: F401
 #import shared.rag.models            # noqa: F401

# Configure centralized root logging format matching standard system audits
logging.basicConfig(
    level=logging.INFO if settings.ENV == "production" else logging.DEBUG,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("nexdb.main")


# --- Application Lifecycle Management ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Manages cold start-up allocations and graceful container hot-swaps.
    Ensures zero dangling client connections or memory leaks during rolling updates.
    """
    # --- Startup Pipeline Actions ---
    logger.info(f"Booting NexDB API Engine Engine in '{settings.ENV}' environment context...")

    # Initialize the centralized Redis pipeline connection pool
    redis_manager.initialize_pool()

    # Dev convenience: auto-create tables that don't exist yet.
    # NOTE: does not alter existing tables — use Alembic migrations for schema
    # changes later (e.g. adding a column to an existing table).
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables verified/created.")

    yield  # -------------------------------------------------------------------
    # --- Shutdown Pipeline Actions (Graceful Container Cleanup) ---
    logger.info("Executing container shutdown protocols. Revoking system resources safely...")

    # Safely deallocate and drain the Redis pool channels
    await redis_manager.close_pool()

    # Dispose of the active asynchronous database engine connection frames
    await async_engine.dispose()
    logger.info("Application lifecycle termination completed successfully.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="High-utility asynchronous analytical backend core for database modeling and automated optimization.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs" if settings.ENV != "production" else None,      # Shield API docs from open networks in production
    redoc_url="/redoc" if settings.ENV != "production" else None,
)

# Bind the global SlowAPI distributed rate limiting tracker context state
app.state.limiter = limiter


# Define absolute valid explicit origin domains to support credential state handshakes
allowed_origins = [
    "http://localhost:5173",  # Vite Dev server pattern used by the React frontend
    "http://127.0.0.1:5173",
]

if settings.ENV == "production":
    # Restrict completely to valid production infrastructure boundaries on live nodes
    allowed_origins = [
        "https://nexdb.com",
        "https://nexdb.com"
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,       # Enforces secure state management (HttpOnly Cookies, JWT Authorization headers)
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Requested-With", "Accept"],
    max_age=3600,                 # Performance optimization: pre-flight OPTIONS request cached for 1 hour
)


# Bind custom validation, SQL sanitization, and global framework error wrappers
register_exception_handlers(app)

# Explicit application route registration
app.include_router(auth_router)
app.include_router(debs_router)
app.include_router(collaboration_router)
app.include_router(ai_review_router)


@app.get(
    "/",
    status_code=200,
    tags=["Platform Monitoring Infrastructure"],
    summary="Root checking path returning basic baseline status parameters"
)
async def root():
    """Returns basic container live checks parameters."""
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "mode": settings.ENV
    }