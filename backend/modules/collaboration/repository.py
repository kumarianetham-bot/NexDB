"""Repository for collaboration chat messages and comments."""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from modules.collaboration.models import ChatMessageModel, CommentModel


class CollaborationRepository:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def save_message(self, *, deb_id: str, user_id: str, content: str) -> ChatMessageModel:
        message = ChatMessageModel(deb_id=deb_id, user_id=user_id, content=content)
        self._session.add(message)
        await self._session.commit()
        await self._session.refresh(message)
        return message

    async def get_messages_for_deb(self, deb_id: str) -> list[ChatMessageModel]:
        stmt = select(ChatMessageModel).where(ChatMessageModel.deb_id == deb_id).order_by(ChatMessageModel.created_at.asc())
        rows = await self._session.execute(stmt)
        return list(rows.scalars().all())

    async def save_comment(self, *, deb_id: str, user_id: str, content: str, target_line: int | None = None) -> CommentModel:
        comment = CommentModel(deb_id=deb_id, user_id=user_id, content=content, target_line=target_line)
        self._session.add(comment)
        await self._session.commit()
        await self._session.refresh(comment)
        return comment

    async def resolve_comment(self, comment_id: str, resolved: bool, deb_id: str | None = None) -> CommentModel | None:
        stmt = select(CommentModel).where(CommentModel.id == comment_id)
        if deb_id is not None:
            stmt = stmt.where(CommentModel.deb_id == deb_id)
        rows = await self._session.execute(stmt)
        comment = rows.scalar_one_or_none()
        if comment is None:
            return None
        comment.resolved = resolved
        await self._session.commit()
        await self._session.refresh(comment)
        return comment

    async def get_comments_for_deb(self, deb_id: str) -> list[CommentModel]:
        stmt = select(CommentModel).where(CommentModel.deb_id == deb_id).order_by(CommentModel.created_at.asc())
        rows = await self._session.execute(stmt)
        return list(rows.scalars().all())
