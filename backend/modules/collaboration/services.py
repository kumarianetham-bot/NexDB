"""Orchestration for collaboration messages and comments."""
from modules.collaboration.repository import CollaborationRepository


class CollaborationService:
    def __init__(self, repository: CollaborationRepository):
        self._repository = repository

    async def send_message(self, *, deb_id: str, user_id: str, content: str):
        return await self._repository.save_message(deb_id=deb_id, user_id=user_id, content=content)

    async def get_messages(self, deb_id: str):
        return await self._repository.get_messages_for_deb(deb_id)

    async def add_comment(self, *, deb_id: str, user_id: str, content: str, target_line: int | None = None):
        return await self._repository.save_comment(
            deb_id=deb_id,
            user_id=user_id,
            content=content,
            target_line=target_line,
        )

    async def resolve_comment(self, *, deb_id: str, comment_id: str, resolved: bool):
        return await self._repository.resolve_comment(comment_id, resolved, deb_id=deb_id)

    async def get_comments(self, deb_id: str):
        return await self._repository.get_comments_for_deb(deb_id)
