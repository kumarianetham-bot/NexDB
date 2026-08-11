# Debs router endpoints

from fastapi import APIRouter, Depends, Request, status, HTTPException
from fastapi.encoders import jsonable_encoder
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Dict, Any

from core.database import get_db
from core.security import get_current_user_id, limiter

from modules.auth import repository as auth_repo
from modules.debs import schemas as debs_schemas
from modules.debs import repository as debs_repo
from modules.debs import sql_executor

from modules.debs.services import DebsEditorService

router = APIRouter(
    prefix="/debs",
    tags=["Debs Workspace Explorer & Workbench"],
    responses={
        status.HTTP_404_NOT_FOUND: {"description": "Workspace resource not found"},
        status.HTTP_429_TOO_MANY_REQUESTS: {"description": "Rate limit exceeded"}
    },
)


@router.post(
    "", 
    response_model=debs_schemas.DebResponse, 
    status_code=status.HTTP_201_CREATED,
    summary="Create a blank database workspace blueprint"
)
@limiter.limit("5/minute")
async def create_workspace(
    request: Request,
    payload: debs_schemas.DebCreate,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """
    Initializes a new relational modeling canvas.
    Sets up an empty default JSON framework and maps the unique owner ID tracking.
    """
    return await DebsEditorService.create_new_workspace(
        db=db,
        owner_id=current_user_id,
        title=payload.title,
        description=payload.description,
        visibility=payload.visibility
    )


@router.get(
    "/my-debs", 
    response_model=List[debs_schemas.DebResponse], 
    status_code=status.HTTP_200_OK,
    summary="Retrieve all active workspaces belonging to the authenticated user"
)
async def get_my_workspaces(
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Fetches a private inventory list of non-deleted environments ordered by date."""
    return await debs_repo.get_debs_by_owner(db, owner_id=current_user_id)


@router.get(
    "/explorer", 
    response_model=List[debs_schemas.DebResponse], 
    status_code=status.HTTP_200_OK,
    summary="Fetch public workspaces for global platform discovery"
)
async def discover_public_workspaces(
    limit: int = 20,
    offset: int = 0,
    db: AsyncSession = Depends(get_db)
):
    """Returns a secure, paginated collection of community shared data models."""
    return await debs_repo.get_public_debs(db, limit=limit, offset=offset)


@router.get(
    "/{id}", 
    response_model=debs_schemas.DebResponse, 
    status_code=status.HTTP_200_OK,
    summary="Fetch full properties of a targeted workspace entry"
)
async def get_workspace_details(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Validates privacy access rights before returning complete model payload fields."""
    return await DebsEditorService.get_workspace_by_id(db, debid=id, user_id=current_user_id)


@router.patch(
    "/{id}/metadata", 
    response_model=debs_schemas.DebResponse, 
    status_code=status.HTTP_200_OK,
    summary="Modify configurations like title, comments, or access policies"
)
async def patch_workspace_metadata(
    id: int,
    payload: debs_schemas.DebUpdateMetadata,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Enforces workspace entity ownership rules before executing state updates."""
    # Ensure item existence and ownership boundaries first
    await DebsEditorService.get_workspace_by_id(db, debid=id, user_id=current_user_id)
    
    updated_record = await debs_repo.update_deb_metadata(
        db=db,
        debid=id,
        title=payload.title,
        description=payload.description,
        visibility=payload.visibility
    )
    return updated_record


@router.delete(
    "/{id}/soft", 
    status_code=status.HTTP_200_OK,
    summary="Move an ongoing project workspace safely into the archive recycle bin"
)
async def soft_delete_workspace(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Flips the active visibility flags without altering structural entity fields permanently."""
    return await DebsEditorService.remove_workspace_soft(db, debid=id, user_id=current_user_id)


@router.delete(
    "/{id}/hard", 
    status_code=status.HTTP_200_OK,
    summary="Permanently erase a workspace track layout from database boundaries"
)
async def hard_delete_workspace(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Executes non-reversible line removals. Cleans system storage entirely."""
    return await DebsEditorService.remove_workspace_hard(db, debid=id, user_id=current_user_id)



class MonacoSyncRequest(debs_schemas.BaseModel):
    sql_ddl: str
    sql_ddl_url: str

class CanvasSyncRequest(debs_schemas.BaseModel):
    json_schema: Dict[str, Any]
    sql_ddl_url: str


@router.post(
    "/{id}/sync/monaco", 
    status_code=status.HTTP_200_OK,
    summary="Push live code strings typed inside the text workspace"
)
async def sync_from_monaco_editor(
    id: int,
    payload: MonacoSyncRequest,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Parses raw text data to dynamically generate React Flow graph nodes."""
    return await DebsEditorService.sync_monaco_to_react_flow(
        db=db,
        debid=id,
        owner_id=current_user_id,
        sql_ddl=payload.sql_ddl,
        sql_ddl_url=payload.sql_ddl_url
    )


@router.post(
    "/{id}/sync/canvas", 
    status_code=status.HTTP_200_OK,
    summary="Push graphical model shifts made inside the UI canvas"
)
async def sync_from_react_flow_canvas(
    id: int,
    payload: CanvasSyncRequest,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Compiles structural component shifts to write back clean script blocks."""
    return await DebsEditorService.sync_react_flow_to_monaco(
        db=db,
        debid=id,
        owner_id=current_user_id,
        json_schema_input=payload.json_schema,
        sql_ddl_url=payload.sql_ddl_url
    )


@router.post(
    "/{id}/execute",
    response_model=debs_schemas.ExecuteSqlResponse,
    status_code=status.HTTP_200_OK,
    summary="Execute sandboxed SQL inside a Deb-specific database schema"
)
async def execute_deb_sql(
    id: int,
    payload: debs_schemas.ExecuteSqlRequest,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    """Runs SQL inside the Deb sandbox schema after validating workspace ownership."""
    await DebsEditorService.get_workspace_by_id(db, debid=id, user_id=current_user_id)
    try:
        await sql_executor.ensure_sandbox_schema(db, id)
        result = await sql_executor.execute_sql(db, id, payload.sql)
        return jsonable_encoder(result)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post(
    "/{id}/collaborators",
    response_model=debs_schemas.CollaboratorResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Invite a user to collaborate on a Deb workspace",
)
async def invite_collaborator(
    id: int,
    payload: debs_schemas.CollaboratorInvite,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id),
):
    deb = await debs_repo.get_deb_by_id(db, id)
    if not deb or not deb.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
    if deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the owner can invite collaborators")

    invited_user = await auth_repo.get_user_by_email_or_username(db, identifier=payload.identifier)
    if not invited_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invited user not found")

    collaborator = await debs_repo.add_collaborator(
        db,
        debid=id,
        user_id=invited_user.userid,
        role=payload.role,
    )
    return jsonable_encoder({
        "user_id": invited_user.userid,
        "username": invited_user.username,
        "full_name": invited_user.full_name,
        "role": collaborator.role,
        "invited_at": collaborator.invited_at,
    })


@router.get(
    "/{id}/collaborators",
    response_model=List[debs_schemas.CollaboratorResponse],
    status_code=status.HTTP_200_OK,
    summary="List collaborators for a Deb workspace",
)
async def list_collaborators(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id),
):
    deb = await debs_repo.get_deb_by_id(db, id)
    if not deb or not deb.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
    if deb.owner_id != current_user_id and not await debs_repo.is_collaborator(db, debid=id, user_id=current_user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this workspace")

    collaborators = await debs_repo.get_collaborators_for_deb(db, debid=id)
    return jsonable_encoder(collaborators)


@router.delete(
    "/{id}/collaborators/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove a collaborator from a Deb workspace",
)
async def delete_collaborator(
    id: int,
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id),
):
    deb = await debs_repo.get_deb_by_id(db, id)
    if not deb or not deb.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
    if deb.owner_id != current_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the owner can remove collaborators")

    removed = await debs_repo.remove_collaborator(db, debid=id, user_id=user_id)
    if not removed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collaborator not found")
    return None


@router.post(
    "/{id}/fork",
    response_model=debs_schemas.DebResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Fork a public or shared Deb workspace",
)
async def fork_workspace(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id),
):
    try:
        forked_deb = await debs_repo.fork_deb(db, source_deb_id=id, new_owner_id=current_user_id)
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    if not forked_deb:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
    return forked_deb
