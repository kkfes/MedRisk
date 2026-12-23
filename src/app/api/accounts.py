import logging

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status

from app.api.deps import (
    AddressDep,
    CurrentUser,
    SessionDep,
    SettingsDep,
    require_mail,
    too_many,
    unauthorized,
)
from app.config import Settings
from app.db.models import User
from app.schemas import CodeLogin, CodeRequest, CodeSent, Login, Registration, Token, UserOut
from app.services import auth, email_codes, letters, login_guard, mail

logger = logging.getLogger("app.accounts")

router = APIRouter(prefix="/api/v1", tags=["accounts"])


def user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        email=user.email,
        role=user.role,
        email_confirmed=user.email_confirmed,
        created_at=user.created_at,
    )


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


@router.post(
    "/auth/login",
    responses={
        403: {"description": "The account is deactivated"},
        429: {"description": "Too many failed sign-ins, see the Retry-After header"},
    },
)
def login(body: Login, address: AddressDep, session: SessionDep, settings: SettingsDep) -> Token:
    try:
        attempt = login_guard.begin(session, body.email, address, settings)
    except login_guard.TooManyAttemptsError as error:
        raise too_many(error) from None
    user = auth.authenticate(session, body.email, body.password)
    if user is None:
        raise unauthorized("Wrong e-mail or password")
    login_guard.succeed(session, attempt)
    # Told only to somebody who knows the password.
    if not user.is_active:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This account is deactivated")
    return token_for(user, settings)


@router.post(
    "/auth/code",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(require_mail)],
    responses={
        429: {"description": "Too many letters, see the Retry-After header"},
        503: {"description": "The server is not set up to send e-mail"},
    },
)
def request_code(
    body: CodeRequest,
    address: AddressDep,
    session: SessionDep,
    settings: SettingsDep,
    background: BackgroundTasks,
) -> CodeSent:
    """Sends a one-time code. The answer is the same when there is no such account."""
    try:
        login_guard.count_letter(session, body.email, address, settings)
    except login_guard.TooManyAttemptsError as error:
        raise too_many(error) from None
    user = auth.find_active(session, body.email)
    if user is not None:
        letter = letters.code_letter(email_codes.create(session, user, settings), body.language)
        # After the answer, so that its duration does not reveal whether the account exists.
        background.add_task(send_code, settings, user.email, letter)
    return CodeSent(expires_in=int(email_codes.LIFETIME.total_seconds()))


def send_code(settings: Settings, to: str, letter: letters.Letter) -> None:
    try:
        mail.send(settings, to, letter)
    except mail.MailError as error:
        logger.error("A letter with a code was not sent: %s", error)


@router.post(
    "/auth/code/login",
    responses={429: {"description": "Too many failed sign-ins, see the Retry-After header"}},
)
def login_with_code(
    body: CodeLogin, address: AddressDep, session: SessionDep, settings: SettingsDep
) -> Token:
    """Signs in with the code of the last letter and confirms the address."""
    try:
        attempt = login_guard.begin(session, body.email, address, settings)
    except login_guard.TooManyAttemptsError as error:
        raise too_many(error) from None
    user = auth.find_active(session, body.email)
    if user is None or not email_codes.use(session, user, body.code, settings):
        raise unauthorized("Wrong or expired code")
    login_guard.succeed(session, attempt)
    return token_for(user, settings)


@router.get("/auth/me")
def me(user: CurrentUser) -> UserOut:
    return user_out(user)


@router.delete("/account", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(user: CurrentUser, session: SessionDep) -> None:
    """Erases the account with all its assessments (NFR-04)."""
    session.delete(user)
    session.commit()
