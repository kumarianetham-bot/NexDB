import logging
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy import event
from core.config import settings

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
)


# 3. Configure transaction isolation level for SQLAlchemy connections
@event.listens_for(async_engine.sync_engine, "connect")
def set_isolation_level(dbapi_conn, connection_record):
    """Sets transaction isolation to REPEATABLE_READ to prevent dirty reads and most anomalies."""
    dbapi_conn.isolation_level = "REPEATABLE_READ"


async_session_factory = async_sessionmaker(
    bind=async_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False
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

    logger.debug("Database session closed.")
