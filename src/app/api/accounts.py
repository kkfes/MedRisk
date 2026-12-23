from fastapi import APIRouter, HTTPException, status

from app.api.deps import CurrentUser, SessionDep, SettingsDep, unauthorized
from app.config import Settings
from app.db.models import User
from app.schemas import Login, Registration, Token, UserOut
from app.services import auth

router = APIRouter(prefix="/api/v1", tags=["accounts"])


def user_out(user: User) -> UserOut:
    return UserOut(id=user.id, email=user.email, role=user.role, created_at=user.created_at)


def token_for(user: User, settings: Settings) -> Token:
    return Token(
        access_token=auth.create_token(user, settings),
        expires_in=settings.access_token_expire_minutes * 60,
        user=user_out(user),
    )


@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register(body: Registration, session: SessionDep, settings: SettingsDep) -> Token:
    try:
        user = auth.register(session, body.email, body.password)
    except auth.EmailTakenError:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "An account with this e-mail already exists"
        ) from None
    return token_for(user, settings)


@router.post("/auth/login")
def login(body: Login, session: SessionDep, settings: SettingsDep) -> Token:
    user = auth.authenticate(session, body.email, body.password)
    if user is None:
        raise unauthorized("Wrong e-mail or password")
    return token_for(user, settings)


@router.get("/auth/me")
def me(user: CurrentUser) -> UserOut:
    return user_out(user)


@router.delete("/account", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(user: CurrentUser, session: SessionDep) -> None:
    """Erases the account with all its assessments (NFR-04)."""
    session.delete(user)
    session.commit()
