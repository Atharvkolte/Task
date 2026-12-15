from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException, Request, status
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from backend.core.security import (
    create_access_token,
    create_refresh_token,
    generate_csrf_token,
    hash_password,
    hash_refresh_token,
    needs_password_rehash,
    refresh_token_expiry,
    verify_password,
)
from backend.models.auth import RefreshToken, User
from backend.models.todo import TaskList

DUMMY_PASSWORD_HASH = hash_password("dummy-password-for-timing")


def _utc_now() -> datetime:
    return datetime.now(UTC)


def normalize_email(email: str) -> str:
    return email.strip().lower()


async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == normalize_email(email)))
    return result.scalar_one_or_none()


async def create_user(db: AsyncSession, *, email: str, password: str, name: str = "") -> User:
    user = User(
        email=normalize_email(email),
        name=name.strip(),
        password_hash=hash_password(password),
    )
    db.add(user)
    try:
        # Keep registration's user and refresh-token writes in one transaction.
        # issue_refresh_token commits after creating the token row.
        await db.flush()
        db.add_all(
            [
                TaskList(user_id=user.id, name="My Tasks", position=0),
                TaskList(user_id=user.id, name="computer", position=1),
            ]
        )
    except IntegrityError:
        await db.rollback()
        # Unique email constraint violation.
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        ) from None
    return user


async def authenticate_user(db: AsyncSession, *, email: str, password: str) -> User:
    user = await get_user_by_email(db, email)
    if user is None:
        # Reduce user-enumeration timing difference.
        verify_password(password, DUMMY_PASSWORD_HASH)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user",
        )

    # Transparent rehash if Argon2 parameters change.
    if needs_password_rehash(user.password_hash):
        user.password_hash = hash_password(password)
        await db.commit()
        await db.refresh(user)

    return user


def create_access_token_for_user(user: User) -> str:
    return create_access_token(subject=str(user.id))


async def issue_refresh_token(
    db: AsyncSession,
    *,
    user: User,
    request: Request | None = None,
) -> str:
    raw_token = create_refresh_token()
    token_row = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(raw_token),
        expires_at=refresh_token_expiry(),
        user_agent=request.headers.get("user-agent") if request else None,
        ip_address=request.client.host if request and request.client else None,
    )
    db.add(token_row)
    await db.commit()
    return raw_token


async def _get_refresh_token_row(db: AsyncSession, raw_token: str) -> RefreshToken | None:
    token_hash = hash_refresh_token(raw_token)
    result = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    return result.scalar_one_or_none()


async def rotate_refresh_token(
    db: AsyncSession,
    *,
    raw_token: str,
    request: Request | None = None,
) -> tuple[User, str]:
    token_row = await _get_refresh_token_row(db, raw_token)
    now = _utc_now()

    if token_row is None or token_row.expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    # Reuse detection: if a revoked token is presented again, revoke all active tokens for the user.
    if token_row.revoked_at is not None:
        await revoke_all_user_refresh_tokens(db, user_id=token_row.user_id)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token reuse detected",
        )

    user_result = await db.execute(select(User).where(User.id == token_row.user_id))
    user = user_result.scalar_one_or_none()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )

    # Rotate: revoke old token and issue a new one.
    token_row.revoked_at = now
    new_raw_token = create_refresh_token()
    new_row = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(new_raw_token),
        expires_at=refresh_token_expiry(),
        user_agent=request.headers.get("user-agent") if request else None,
        ip_address=request.client.host if request and request.client else None,
    )
    db.add(new_row)
    await db.flush()  # populate new_row.id
    token_row.replaced_by_token_id = new_row.id
    await db.commit()

    return user, new_raw_token


async def revoke_refresh_token(db: AsyncSession, *, raw_token: str) -> None:
    token_row = await _get_refresh_token_row(db, raw_token)
    if token_row is None or token_row.revoked_at is not None:
        return
    token_row.revoked_at = _utc_now()
    await db.commit()


async def revoke_all_user_refresh_tokens(db: AsyncSession, *, user_id: UUID) -> None:
    now = _utc_now()
    await db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    await db.commit()


def new_csrf_token() -> str:
    return generate_csrf_token()
