from typing import List, Optional
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from modules.auth.models import User
from modules.debs.collaborator_models import DebCollaborator
from modules.debs.models import Debs, DebVisibility



async def get_deb_by_id(db: AsyncSession, debid: int) -> Optional[Debs]:
    """
    Fetches a unique Deb workspace record by its primary key identifier.
    Returns None if no entry intersects the database boundaries.
    """
    result = await db.execute(select(Debs).where(Debs.debid == debid))
    return result.scalar_one_or_none()


async def get_debs_by_owner(db: AsyncSession, owner_id: int) -> List[Debs]:
    """
    Retrieves all active workspace records belonging to a specific user.
    Ordered by creation date descending to keep recent work visible.
    """
    stmt = (
        select(Debs)
        .where(Debs.owner_id == owner_id, Debs.is_active == True)
        .order_by(Debs.created_at.desc())
    )
    result = await db.execute(stmt)
    return list(result.scalars().unique().all())


async def get_public_debs(db: AsyncSession, limit: int = 20, offset: int = 0) -> List[Debs]:
    """
    Retrieves a paginated list of public workspaces for the Public Explorer.
    Imposes strict maximum pagination limits to mitigate Denial of Service (DoS) memory spikes.
    """
    # Defensive programming: Cap the upper maximum page size to 100 rows
    safe_limit = min(max(1, limit), 100)
    safe_offset = max(0, offset)

    stmt = (
        select(Debs)
        .where(Debs.visibility == DebVisibility.PUBLIC, Debs.is_active == True)
        .order_by(Debs.created_at.desc())
        .limit(safe_limit)
        .offset(safe_offset)
    )
    result = await db.execute(stmt)
    return list(result.scalars().unique().all())


async def create_deb(
    db: AsyncSession,
    owner_id: int,
    title: str,
    description: str,
    visibility: DebVisibility,
    sql_ddl_url: str,
    json_schema: str
) -> Debs:
    """
    Persists a brand new Deb workspace metadata layout.
    Flush action populates the auto-generated database keys before the transaction commits upstream.
    """
    new_deb = Debs(
        owner_id=owner_id,
        title=title,
        description=description,
        visibility=visibility,
        sql_ddl_url=sql_ddl_url,
        json_schema=json_schema,
        health_score=100,  # Default pristine quality baseline
        is_active=True
    )
    db.add(new_deb)
    await db.flush()  # Populates debid without terminating transactional cycles prematurely
    return new_deb


async def update_deb_schema(
    db: AsyncSession,
    debid: int,
    sql_ddl_url: str,
    json_schema: str,
    health_score: int
) -> Optional[Debs]:
    """
    Updates structural code contents and associated health quality metrics for a workspace.
    Employs 'with_for_update()' pessimistic row-locking to guarantee cross-worker concurrency safety.
    """
    # Security/Concurrency: Lock this row for the duration of the mutation block
    stmt = select(Debs).where(Debs.debid == debid).with_for_update()
    result = await db.execute(stmt)
    deb = result.scalar_one_or_none()
    
    if not deb:
        return None

    deb.sql_ddl_url = sql_ddl_url
    deb.json_schema = json_schema
    # Performance safety constraint: Bound health score parameters between 0 and 100
    deb.health_score = min(max(0, health_score), 100)
    
    await db.flush()
    return deb


async def update_deb_metadata(
    db: AsyncSession,
    debid: int,
    title: str,
    description: str,
    visibility: DebVisibility
) -> Optional[Debs]:
    """
    Modifies configuration parameters like descriptive texts and access visibility tags.
    Employs row locking to shield mutations from overlapping client modifications.
    """
    stmt = select(Debs).where(Debs.debid == debid).with_for_update()
    result = await db.execute(stmt)
    deb = result.scalar_one_or_none()
    
    if not deb:
        return None

    deb.title = title
    deb.description = description
    deb.visibility = visibility
    
    await db.flush()
    return deb


async def soft_delete_deb(db: AsyncSession, debid: int) -> bool:
    """
    Performs a safe, non-destructive soft deletion by flipping the is_active lifecycle flag.
    Preserves structural integrity for related historic data audits.
    """
    stmt = select(Debs).where(Debs.debid == debid).with_for_update()
    result = await db.execute(stmt)
    deb = result.scalar_one_or_none()
    
    if not deb:
        return False
        
    deb.is_active = False
    await db.flush()
    return True


async def delete_deb(db: AsyncSession, debid: int) -> bool:
    """
    Performs a destructive hard deletion by permanently removing the workspace record from the database.
    """
    stmt = delete(Debs).where(Debs.debid == debid)
    await db.execute(stmt)
    await db.flush()
    return True


async def add_collaborator(db: AsyncSession, debid: int, user_id: int, role: str = "viewer") -> DebCollaborator:
    existing = await is_collaborator(db, debid=debid, user_id=user_id)
    if existing:
        stmt = select(DebCollaborator).where(
            DebCollaborator.debid == debid,
            DebCollaborator.user_id == user_id,
        )
        result = await db.execute(stmt)
        collaborator = result.scalar_one()
        collaborator.role = role
        await db.flush()
        return collaborator

    collaborator = DebCollaborator(debid=debid, user_id=user_id, role=role)
    db.add(collaborator)
    await db.flush()
    return collaborator


async def get_collaborators_for_deb(db: AsyncSession, debid: int) -> list[dict]:
    stmt = (
        select(DebCollaborator, User)
        .join(User, User.userid == DebCollaborator.user_id)
        .where(DebCollaborator.debid == debid)
        .order_by(DebCollaborator.invited_at.asc())
    )
    result = await db.execute(stmt)
    return [
        {
            "user_id": user.userid,
            "username": user.username,
            "full_name": user.full_name,
            "role": collaborator.role,
            "invited_at": collaborator.invited_at,
        }
        for collaborator, user in result.all()
    ]


async def remove_collaborator(db: AsyncSession, debid: int, user_id: int) -> bool:
    stmt = delete(DebCollaborator).where(
        DebCollaborator.debid == debid,
        DebCollaborator.user_id == user_id,
    )
    result = await db.execute(stmt)
    await db.flush()
    return result.rowcount > 0


async def is_collaborator(db: AsyncSession, debid: int, user_id: int) -> bool:
    stmt = select(DebCollaborator).where(
        DebCollaborator.debid == debid,
        DebCollaborator.user_id == user_id,
    )
    result = await db.execute(stmt)
    return result.scalar_one_or_none() is not None


async def fork_deb(db: AsyncSession, source_deb_id: int, new_owner_id: int) -> Debs | None:
    source = await get_deb_by_id(db, source_deb_id)
    if not source or not source.is_active:
        return None

    can_fork = (
        source.visibility == DebVisibility.PUBLIC
        or source.owner_id == new_owner_id
        or await is_collaborator(db, debid=source_deb_id, user_id=new_owner_id)
    )
    if not can_fork:
        raise PermissionError("You do not have permission to fork this workspace")

    forked_deb = Debs(
        owner_id=new_owner_id,
        title=f"{source.title} (fork)",
        description=source.description,
        visibility=DebVisibility.PRIVATE,
        sql_ddl_url=source.sql_ddl_url,
        json_schema=source.json_schema,
        health_score=100,
        is_active=True,
    )
    db.add(forked_deb)
    await db.flush()
    return forked_deb
