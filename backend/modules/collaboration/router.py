# Collaboration router endpoints - Real-time shared workspace features

from fastapi import APIRouter, Depends, Request, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from core.database import get_db
from core.security import get_current_user_id, limiter
from modules.collaboration import schemas as collab_schemas
from modules.collaboration import services as collab_services
from modules.debs import repository as debs_repo

router = APIRouter(
    prefix="/collaboration",
    tags=["Workspace Collaboration & Sharing"],
    responses={
        status.HTTP_404_NOT_FOUND: {"description": "Resource not found"},
        status.HTTP_403_FORBIDDEN: {"description": "Access denied"},
        status.HTTP_429_TOO_MANY_REQUESTS: {"description": "Rate limit exceeded"}
    },
)


# ==============================================================================
# 🤝 1. Collaboration Invitation & Access Management
# ==============================================================================

@router.post(
    "/{deb_id}/invite",
    response_model=collab_schemas.CollaborationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Invite a user to collaborate on a workspace"
)
@limiter.limit("10/minute")
async def invite_collaborator(
    request: Request,
    deb_id: int,
    payload: collab_schemas.InvitePayload,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """
    Creates an invitation for another user to collaborate on a workspace.
    The owner maintains control; collaborators can view and edit schema.
    """
    # Verify ownership
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only owner can invite collaborators")
    
    if not deb.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Workspace is archived")
    
    result = await collab_services.create_invitation(
        db=db,
        deb_id=deb_id,
        inviter_id=current_user_id,
        invitee_email=payload.email,
        role=payload.role
    )
    
    return result


@router.post(
    "/invitation/{invitation_id}/accept",
    response_model=collab_schemas.CollaborationResponse,
    status_code=status.HTTP_200_OK,
    summary="Accept a collaboration invitation"
)
async def accept_invitation(
    invitation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Accepts a pending collaboration invitation."""
    result = await collab_services.accept_invitation(
        db=db,
        invitation_id=invitation_id,
        user_id=current_user_id
    )
    
    if not result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found or expired")
    
    return result


@router.post(
    "/invitation/{invitation_id}/decline",
    status_code=status.HTTP_200_OK,
    summary="Decline a collaboration invitation"
)
async def decline_invitation(
    invitation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Declines a pending collaboration invitation."""
    await collab_services.decline_invitation(
        db=db,
        invitation_id=invitation_id,
        user_id=current_user_id
    )
    
    return {"status": "invitation_declined"}


@router.get(
    "/{deb_id}/collaborators",
    response_model=List[collab_schemas.CollaboratorInfo],
    status_code=status.HTTP_200_OK,
    summary="List all collaborators on a workspace"
)
async def list_collaborators(
    deb_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Lists all users with access to a workspace."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or (deb.owner_id != current_user_id and not await collab_services.is_collaborator(db, deb_id, current_user_id)):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    collaborators = await collab_services.get_collaborators(db, deb_id)
    return collaborators


@router.delete(
    "/{deb_id}/collaborators/{user_id}",
    status_code=status.HTTP_200_OK,
    summary="Remove a collaborator from a workspace"
)
async def remove_collaborator(
    deb_id: int,
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Removes a collaborator from a workspace (owner only)."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only owner can remove collaborators")
    
    await collab_services.remove_collaborator(db, deb_id, user_id)
    
    return {"status": "collaborator_removed"}


# ==============================================================================
# 👁️ 2. Shared Workspace Visibility & Permissions
# ==============================================================================

@router.patch(
    "/{deb_id}/permissions/{user_id}",
    response_model=collab_schemas.PermissionUpdate,
    status_code=status.HTTP_200_OK,
    summary="Update a collaborator's permissions"
)
async def update_collaborator_permissions(
    deb_id: int,
    user_id: int,
    payload: collab_schemas.PermissionPayload,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Updates a collaborator's role and permissions (owner only)."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only owner can modify permissions")
    
    result = await collab_services.update_permissions(
        db=db,
        deb_id=deb_id,
        user_id=user_id,
        new_role=payload.role
    )
    
    return result


@router.get(
    "/pending-invitations",
    response_model=List[collab_schemas.PendingInvitation],
    status_code=status.HTTP_200_OK,
    summary="Get all pending invitations for the current user"
)
async def get_pending_invitations(
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Lists all pending collaboration invitations for the current user."""
    invitations = await collab_services.get_pending_invitations(db, current_user_id)
    return invitations


# ==============================================================================
# 🔄 3. Activity Tracking & Audit Trail
# ==============================================================================

@router.get(
    "/{deb_id}/activity",
    response_model=List[collab_schemas.ActivityLog],
    status_code=status.HTTP_200_OK,
    summary="Get activity history for a workspace"
)
async def get_activity_history(
    deb_id: int,
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Retrieves activity logs showing who changed what and when."""
    deb = await debs_repo.get_deb_by_id(db, deb_id)
    if not deb or (deb.owner_id != current_user_id and not await collab_services.is_collaborator(db, deb_id, current_user_id)):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    activities = await collab_services.get_activity_history(
        db=db,
        deb_id=deb_id,
        limit=limit,
        offset=offset
    )
    
    return activities
