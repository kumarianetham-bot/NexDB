from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from modules.auth.models import User


async def get_user_by_id(db: AsyncSession, userid: int) -> User | None:
    """
    Fetches a unique User record by its primary identifier.
    Returns None if no matching entity intersects the database boundary.
    """
    result = await db.execute(select(User).where(User.userid == userid))
    return result.scalar_one_or_none()


async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    """
    Looks up a User record using a unique email address constraint.
    Used during registration checks to prevent duplicate sign-ups.
    """
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()


async def get_user_by_username(db: AsyncSession, username: str) -> User | None:
    """
    Looks up a User record using a unique username constraint.
    Used during username collision scans.
    """
    result = await db.execute(select(User).where(User.username == username))
    return result.scalar_one_or_none()


async def get_user_by_email_or_username(db: AsyncSession, identifier: str) -> User | None:
    """
    Resolves an identity claim using either an email or a username string block.
    Optimizes authentication pipelines by scanning both unique indices in a single query pass.
    """
    stmt = select(User).where(or_(User.email == identifier, User.username == identifier))
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def create_user(db: AsyncSession, email: str, username: str, full_name: str, hashed_password: str) -> User:
    """
    Persists a sanitized and cryptographically hashed User profile record.
    The session commit lifecycle is managed safely upstream by the get_db dependency.
    """
    new_user = User(
        email=email,
        username=username,
        full_name=full_name,
        hashed_password=hashed_password,
        is_active=True
    )
    db.add(new_user)
    await db.flush()  # Populates the database-generated userid field without closing transaction
    return new_user


async def update_user(
    db: AsyncSession,
    userid: int,
    *,
    full_name: str | None = None,
    bio: str | None = None,
    avatar_url: str | None = None,
    hashed_password: str | None = None,
) -> User | None:
    user = await get_user_by_id(db, userid)
    if not user:
        return None
    if full_name is not None:
        user.full_name = full_name
    if bio is not None:
        user.bio = bio
    if avatar_url is not None:
        user.avatar_url = avatar_url
    if hashed_password is not None:
        user.hashed_password = hashed_password
    await db.flush()
    return user


async def get_users(db: AsyncSession) -> list[User]:
    """
    Retrieves all registered User records from the database.
    Uses .scalars().unique().all() to ensure proper SQLAlchemy 2.0 object hydration.
    """
    result = await db.execute(select(User))
    return list(result.scalars().unique().all())
