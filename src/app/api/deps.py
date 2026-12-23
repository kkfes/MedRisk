from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.config import Settings
from app.db.models import User
from app.ml.bundle import ModelBundle
from app.services import auth, login_guard

bearer = HTTPBearer(auto_error=False)


def get_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_bundle(request: Request) -> ModelBundle:
    return request.app.state.bundle


def get_session(request: Request) -> Iterator[Session]:
    with Session(request.app.state.engine, expire_on_commit=False) as session:
        yield session


SettingsDep = Annotated[Settings, Depends(get_settings)]
BundleDep = Annotated[ModelBundle, Depends(get_bundle)]
SessionDep = Annotated[Session, Depends(get_session)]


def get_optional_user(
    session: SessionDep,
    settings: SettingsDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    request: Request,
) -> User | None:
    """Nobody without the header; a header that is not valid is an error, never a guest."""
    if credentials is None and "authorization" not in request.headers:
        return None
    user = auth.user_of_token(session, credentials.credentials, settings) if credentials else None
    if user is None:
        raise unauthorized("The access token is invalid or has expired")
    return user


OptionalUser = Annotated[User | None, Depends(get_optional_user)]


def get_user(user: OptionalUser) -> User:
    if user is None:
        raise unauthorized("Sign in to use this endpoint")
    return user


CurrentUser = Annotated[User, Depends(get_user)]


def get_admin(user: CurrentUser) -> User:
    if user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only an administrator can do this")
    return user


AdminUserDep = Annotated[User, Depends(get_admin)]


def client_address(request: Request) -> str:
    return request.client.host if request.client else ""


AddressDep = Annotated[str, Depends(client_address)]


def require_mail(settings: SettingsDep) -> None:
    if not settings.smtp_host:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "This server is not set up to send e-mail"
        )


def too_many(error: login_guard.TooManyAttemptsError) -> HTTPException:
    return HTTPException(
        status.HTTP_429_TOO_MANY_REQUESTS,
        "Too many attempts. Try again later",
        headers={"Retry-After": str(error.retry_after)},
    )


def unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED, detail, headers={"WWW-Authenticate": "Bearer"}
    )
