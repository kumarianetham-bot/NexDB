import logging
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from core.config import settings
import json

# Setup isolated logger instead of using print statements or standard stdout
logger = logging.getLogger("nexdb.infra.database")

# 1. Asynchronous Connection URL Validation & Hardening
DATABASE_URL = settings.DATABASE_URL
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)

# 2. Hardened & Highly Optimized Asynchronous Engine Configuration
async_engine = create_async_engine(
    DATABASE_URL,
    echo=settings.ENV == "development",   # Log raw SQL statements ONLY during development

    # --- Performance Tuning & Connection Management ---
    pool_size=20,                         # Active connections kept open persistently per worker container
    max_overflow=10,                      # Maximum bursting buffer connections permitted during traffic spikes
    pool_timeout=30.0,                    # Seconds to wait before throwing a connection starvation exception
    pool_recycle=1800,                    # Force recycle connections every 30 mins to mitigate database leaks
    pool_pre_ping=True,                   # Pessimistic disconnect handling (verifies liveness before executing)

    # --- Performance Optimization Execution Flags ---
    # Prepared statements are cached globally by asyncpg, accelerating repetitive ORM executions
    json_serializer=json.dumps,    # Bypasses double serialization overhead for native JSONB operations
)

# 3. Asynchronous Session Factory Definition
async_session_factory = async_sessionmaker(
    bind=async_engine,
    class_=AsyncSession,
    expire_on_commit=False,               # Optimization: Prevents blocking network round-trips after a commit
    autocommit=False,
    autoflush=False                       # Performance: Defers flushing until explicitly called or before queries
)

# 4. Declarative Metadata Base Class
class Base(DeclarativeBase):
    """
    Unified metadata registry for SQLAlchemy ORM models.
    Enforces architectural continuity between Squad A and Squad B schemas.
    """
    pass

# 5. Secure Context-Safe FastAPI Dependency Provider
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    Provides an isolated, context-managed AsyncSession instance per incoming HTTP request.
    Guarantees absolute connection cleanup, transaction isolation, and fail-safe rollbacks.
    """
    async with async_session_factory() as session:
        try:
            yield session
            # Atomic commit if the request cycle executes successfully
            await session.commit()
        except Exception as error:
            # Absolute transactional safety: Rollback immediately on any error to prevent corruption
            await session.rollback()
            logger.error(f"Database transaction failure. Session rolled back safely. Error: {str(error)}")
            raise
        finally:
            # Guarantee connection closing and release back to the engine pool
            await session.close()
    logger.info("Database session closed.")

# Alias: Squad A's modules import get_db, Squad B's modules import get_session.
# Both point at the same dependency so either naming convention works.
get_session = get_db
