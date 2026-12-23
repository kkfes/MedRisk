"""Accounts, password hashing and access tokens (FR-05, NFR-03, NFR-04)."""

from datetime import timedelta

import bcrypt
import jwt
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import Settings
from app.db.models import User, now

ALGORITHM = "HS256"
# Compared when the e-mail is unknown, so that the response time does not reveal it.
UNKNOWN_USER_HASH = bcrypt.hashpw(b"unknown user", bcrypt.gensalt()).decode()


class EmailTakenError(Exception):
    pass


def register(session: Session, email: str, password: str, email_confirmed: bool) -> User:
    user = User(
        email=email,
        password_hash=bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode(),
        email_confirmed=email_confirmed,
    )
    session.add(user)
    try:
        session.commit()
    except IntegrityError as error:
        session.rollback()
        raise EmailTakenError from error
    return user


def authenticate(session: Session, email: str, password: str) -> User | None:
    user = session.scalar(select(User).where(User.email == email))
    stored = user.password_hash if user else UNKNOWN_USER_HASH
    secret = password.encode()
    matches = len(secret) <= 72 and bcrypt.checkpw(secret, stored.encode())
    return user if matches else None


def is_taken(session: Session, email: str) -> bool:
    return session.scalar(select(User.id).where(User.email == email)) is not None


def find_active(session: Session, email: str) -> User | None:
    return session.scalar(select(User).where(User.email == email, User.is_active))


def create_token(user: User, settings: Settings) -> str:
    issued = now()
    expires = issued + timedelta(minutes=settings.access_token_expire_minutes)
    return jwt.encode(
        {"sub": user.id, "iat": issued, "exp": expires},
        settings.jwt_secret.get_secret_value(),
        algorithm=ALGORITHM,
    )


def user_of_token(session: Session, token: str, settings: Settings) -> User | None:
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret.get_secret_value(),
            algorithms=[ALGORITHM],
            options={"require": ["sub", "exp"]},
        )
    except jwt.InvalidTokenError:
        return None
    user = session.get(User, payload["sub"])
    return user if user and user.is_active else None
