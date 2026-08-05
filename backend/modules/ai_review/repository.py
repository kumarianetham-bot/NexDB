"""
Owns ALL database access for ai_review. services.py and skills/*.py call this,
never the SQLAlchemy session directly — this is what makes services.py
unit-testable with a fake repository instead of a live database.
"""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from modules.ai_review.models import AnalysisResultModel


class AIAnalysisRepository:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def save_result(
        self,
        *,
        deb_id: str,
        skill: str,
        result: dict,
        prompt_tokens: int = 0,
        completion_tokens: int = 0,
    ) -> AnalysisResultModel:
        record = AnalysisResultModel(
            deb_id=deb_id,
            skill=skill,
            result=result,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
        )
        self._session.add(record)
        await self._session.commit()
        await self._session.refresh(record)
        return record

    async def get_history_for_deb(self, deb_id: str, *, skill: str | None = None) -> list[AnalysisResultModel]:
        stmt = select(AnalysisResultModel).where(AnalysisResultModel.deb_id == deb_id)
        if skill:
            stmt = stmt.where(AnalysisResultModel.skill == skill)
        stmt = stmt.order_by(AnalysisResultModel.created_at.desc())
        rows = await self._session.execute(stmt)
        return list(rows.scalars().all())
