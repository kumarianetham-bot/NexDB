import logging
from typing import Dict, Any, Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from modules.debs.models import Debs, DebVisibility

logger = logging.getLogger("nexdb.modules.debs.reader")


class DebsPublicReader:
    """
    Public Shared Interface Gateway (Designed for Unified Squad A & B Fusion).
    Exposes unified cross-module read utilities while sharing the active database transaction window.
    """

    @staticmethod
    def _to_dto(deb: Debs) -> Dict[str, Any]:
        """Converts an internal SQLAlchemy ORM entity into a safe JSON-serializable dictionary."""
        return {
            "debid": deb.debid,
            "owner_id": deb.owner_id,
            "title": deb.title,
            "description": deb.description,
            "visibility": deb.visibility.value,
            "sql_ddl_url": deb.sql_ddl_url,
            "json_schema": deb.json_schema,
            "health_score": deb.health_score,
            "is_active": deb.is_active,
            "created_at": deb.created_at.isoformat(),
            "updated_at": deb.updated_at.isoformat(),
        }

    @classmethod
    async def get_deb_by_id_for_external_modules(
        cls, db: AsyncSession, debid: int
    ) -> Optional[Dict[str, Any]]:
        """
        Fetches a workspace record utilizing the current shared request transaction stream.
        """
        stmt = select(Debs).where(Debs.debid == debid)
        result = await db.execute(stmt)
        deb_record = result.scalar_one_or_none()

        if not deb_record:
            logger.warning(f"Shared read request failed. Deb ID {debid} not found.")
            return None

        return cls._to_dto(deb_record)

    @classmethod
    async def get_deb_context_for_ai_analysis(
        cls, db: AsyncSession, debid: int
    ) -> Optional[Dict[str, Any]]:
        """
        Specialized context provider optimized for the ai_review pipeline.
        Extracts structural payloads while riding on the existing database connection state.
        """
        stmt = select(Debs).where(Debs.debid == debid, Debs.is_active == True)
        result = await db.execute(stmt)
        deb_record = result.scalar_one_or_none()

        if not deb_record:
            logger.warning(f"AI contextual lookup failed. Workspace {debid} is missing or inactive.")
            return None

        # Return a minimized data packet tailored for LLM inputs to optimize token overhead bounds
        return {
            "debid": deb_record.debid,
            "title": deb_record.title,
            "sql_ddl_url": deb_record.sql_ddl_url,
            "json_schema": deb_record.json_schema,
            "current_health_score": deb_record.health_score
        }

    @classmethod
    async def verify_user_collaboration_access(
        cls, db: AsyncSession, debid: int, user_id: int
    ) -> bool:
        """
        Security verification utility built for live collaboration chat room handshakes.
        Shares the active transactional context to optimize pipeline evaluation response speeds.
        """
        stmt = select(Debs).where(Debs.debid == debid)
        result = await db.execute(stmt)
        deb_record = result.scalar_one_or_none()

        if not deb_record or not deb_record.is_active:
            return False

        # Owner has implicit full access
        if deb_record.owner_id == user_id:
            return True

        # Public workspaces allow global platform collaboration access
        if deb_record.visibility == DebVisibility.PUBLIC:
            return True

        return False

    @classmethod
    async def get_public_debs_for_collaboration(
        cls, db: AsyncSession, limit: int = 20, offset: int = 0
    ) -> List[Dict[str, Any]]:
        """
        Retrieves a paginated list of public workspaces shared for the collaboration module.
        Transforms the raw database models into safe, decoupled dictionaries.
        """
        # Lazy import inside the method to explicitly break circular dependency loops during startup routines
        from modules.debs import repository as debs_repo

        # Call the existing database access logic
        db_records = await debs_repo.get_public_debs(db, limit=limit, offset=offset)

        # Map each model object safely into a DTO dictionary
        return [cls._to_dto(deb) for deb in db_records]

class DebsReader:
    def __init__(self):
        pass
