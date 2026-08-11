from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from fastapi.encoders import jsonable_encoder
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_session
from core.security import get_current_user_id
from modules.collaboration.repository import CollaborationRepository
from modules.collaboration.schemas import (
    ChatMessageRequest,
    ChatMessageResponse,
    CommentRequest,
    CommentResponse,
    ResolveCommentRequest,
)
from modules.collaboration.services import CollaborationService

router = APIRouter(prefix="/collaboration", tags=["collaboration"])

active_connections: dict[str, list[WebSocket]] = {}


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


@router.patch("/debs/{deb_id}/comments/{comment_id}", response_model=CommentResponse)
async def resolve_comment_for_deb(
    deb_id: str,
    comment_id: str,
    payload: ResolveCommentRequest,
    service: CollaborationService = Depends(get_collaboration_service),
    current_user_id: int = Depends(get_current_user_id),
):
    comment = await service.resolve_comment(deb_id=deb_id, comment_id=comment_id, resolved=payload.resolved)
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")
    return jsonable_encoder(comment)


@router.websocket("/ws/deb/{deb_id}")
async def deb_websocket(websocket: WebSocket, deb_id: str):
    """
    In-memory WebSocket router for real-time collaboration messages.

    This implementation is intentionally single-process-only. A production
    multi-instance deployment should replace this with Redis Pub/Sub or a
    dedicated fan-out layer.
    """
    await websocket.accept()
    active_connections.setdefault(deb_id, []).append(websocket)

    try:
        while True:
            message = await websocket.receive_text()
            for connection in list(active_connections.get(deb_id, [])):
                if connection is websocket:
                    continue
                try:
                    await connection.send_text(message)
                except RuntimeError:
                    # Skip failed send attempts; cleanup happens on disconnect.
                    continue
    except WebSocketDisconnect:
        pass
    finally:
        connections = active_connections.get(deb_id, [])
        if websocket in connections:
            connections.remove(websocket)
        if not connections:
            active_connections.pop(deb_id, None)
