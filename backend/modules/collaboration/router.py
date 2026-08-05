from fastapi import APIRouter, WebSocket
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import Depends

from core.database import get_session
from modules.collaboration.repository import CollaborationRepository
from modules.collaboration.schemas import ChatMessageRequest, ChatMessageResponse, CommentRequest, CommentResponse
from modules.collaboration.services import CollaborationService

router = APIRouter(prefix="/collaboration", tags=["collaboration"])


def get_collaboration_service(session: AsyncSession = Depends(get_session)) -> CollaborationService:
    repository = CollaborationRepository(session)
    return CollaborationService(repository)


@router.get("/debs/{deb_id}/messages", response_model=list[ChatMessageResponse])
async def get_messages_for_deb(deb_id: str, service: CollaborationService = Depends(get_collaboration_service)):
    return await service.get_messages(deb_id)


@router.post("/debs/{deb_id}/messages", response_model=ChatMessageResponse)
async def create_message_for_deb(
    deb_id: str,
    payload: ChatMessageRequest,
    service: CollaborationService = Depends(get_collaboration_service),
):
    return await service.send_message(deb_id=deb_id, user_id=payload.user_id, content=payload.content)


@router.get("/debs/{deb_id}/comments", response_model=list[CommentResponse])
async def get_comments_for_deb(deb_id: str, service: CollaborationService = Depends(get_collaboration_service)):
    return await service.get_comments(deb_id)


@router.post("/debs/{deb_id}/comments", response_model=CommentResponse)
async def create_comment_for_deb(
    deb_id: str,
    payload: CommentRequest,
    service: CollaborationService = Depends(get_collaboration_service),
):
    return await service.add_comment(
        deb_id=deb_id,
        user_id=payload.user_id,
        content=payload.content,
        target_line=payload.target_line,
    )


@router.websocket("/ws/deb/{deb_id}")
async def deb_websocket(websocket: WebSocket, deb_id: str):
    """
    TODO (Squad B): wire this to core/websockets.py's ConnectionManager (Squad A)
    for connect/disconnect/broadcast, and to Redis Pub/Sub so messages fan out
    across multiple backend instances, not just in-process.
    """
    await websocket.accept()
    raise NotImplementedError("WebSocket handler not yet implemented — see TODO above")
