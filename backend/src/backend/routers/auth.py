from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse

from backend.core.config import settings
from backend.core.deps import CsrfProtected, CurrentUser, DbSession
from backend.core.security import clear_auth_cookies, set_auth_cookies
from backend.schemas.auth import AuthResponse, CsrfResponse, LoginRequest, MessageResponse, RegisterRequest, UserResponse
from backend.services.auth_service import (
    authenticate_user,
    create_access_token_for_user,
    create_user,
    issue_refresh_token,
    new_csrf_token,
    revoke_refresh_token,
    rotate_refresh_token,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_session_cookies(
    response: Response,
    *,
    access_token: str,
    refresh_token: str,
    csrf_token: str,
) -> None:
    set_auth_cookies(
        response,
        access_token=access_token,
        refresh_token=refresh_token,
        csrf_token=csrf_token,
    )


@router.get("/csrf", response_model=CsrfResponse, summary="Issue CSRF token")
def get_csrf_token(response: Response) -> CsrfResponse:
    """
    Sets a non-httpOnly CSRF cookie and returns the token.
    Frontend must send this value in the X-CSRF-Token header for state-changing requests.
    """
    csrf_token = new_csrf_token()
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf_token,
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
        path="/",
        httponly=False,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        domain=settings.cookie_domain,
    )
    return CsrfResponse(csrf_token=csrf_token)


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
    dependencies=[CsrfProtected],
)
async def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: DbSession,
) -> AuthResponse:
    user = await create_user(db, email=payload.email, password=payload.password, name=payload.name)
    access_token = create_access_token_for_user(user)
    refresh_token = await issue_refresh_token(db, user=user, request=request)
    csrf_token = new_csrf_token()
    _set_session_cookies(
        response,
        access_token=access_token,
        refresh_token=refresh_token,
        csrf_token=csrf_token,
    )
    return AuthResponse(user=UserResponse.model_validate(user), message="Registered successfully")


@router.post(
    "/login",
    response_model=AuthResponse,
    summary="Log in",
    dependencies=[CsrfProtected],
)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: DbSession,
) -> AuthResponse:
    user = await authenticate_user(db, email=payload.email, password=payload.password)
    access_token = create_access_token_for_user(user)
    refresh_token = await issue_refresh_token(db, user=user, request=request)
    csrf_token = new_csrf_token()
    _set_session_cookies(
        response,
        access_token=access_token,
        refresh_token=refresh_token,
        csrf_token=csrf_token,
    )
    return AuthResponse(user=UserResponse.model_validate(user), message="Logged in successfully")


@router.post(
    "/refresh",
    response_model=MessageResponse,
    summary="Refresh access token (rotates refresh token)",
    dependencies=[CsrfProtected],
)
async def refresh(
    request: Request,
    response: Response,
    db: DbSession,
    refresh_token_cookie: Annotated[str | None, Cookie(alias=settings.refresh_cookie_name)] = None,
) -> MessageResponse | JSONResponse:
    if not refresh_token_cookie:
        # Don't wipe valid access/CSRF cookies just because refresh cookie wasn't sent.
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing refresh token cookie",
        )

    try:
        user, new_refresh_token = await rotate_refresh_token(
            db, raw_token=refresh_token_cookie, request=request
        )
    except HTTPException as exc:
        # Invalid/expired/reused refresh token: clear auth cookies.
        # Return this response directly so the Set-Cookie deletion headers are sent
        # alongside the error body (raising HTTPException discards injected headers).
        error_response = JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail},
            headers=exc.headers,
        )
        clear_auth_cookies(error_response)
        return error_response

    access_token = create_access_token_for_user(user)
    csrf_token = new_csrf_token()
    _set_session_cookies(
        response,
        access_token=access_token,
        refresh_token=new_refresh_token,
        csrf_token=csrf_token,
    )
    return MessageResponse(message="Token refreshed")


@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="Log out (revokes refresh token and clears cookies)",
    dependencies=[CsrfProtected],
)
async def logout(
    response: Response,
    db: DbSession,
    refresh_token_cookie: Annotated[str | None, Cookie(alias=settings.refresh_cookie_name)] = None,
) -> MessageResponse:
    revoked = False
    if refresh_token_cookie:
        await revoke_refresh_token(db, raw_token=refresh_token_cookie)
        revoked = True

    clear_auth_cookies(response)
    if revoked:
        return MessageResponse(message="Logged out")
    return MessageResponse(message="Logged out (no refresh cookie received; no DB token revoked)")


@router.get("/me", response_model=UserResponse, summary="Get current authenticated user")
async def me(current_user: CurrentUser) -> UserResponse:
    return UserResponse.model_validate(current_user)
