"""One-time codes from letters: to register and as a second way to sign in (FR-15).

Whoever enters the code can read the mailbox, so it confirms the address.
"""

import secrets
from datetime import timedelta

from sqlalchemy import ColumnElement, delete, update
from sqlalchemy.orm import Session

from app.config import Settings
from app.db.models import EmailCode, RegistrationCode, User, now
from app.services.login_guard import keyed_hash

LIFETIME = timedelta(minutes=10)
MAX_ATTEMPTS = 5


def create(session: Session, user: User, settings: Settings) -> str:
    """A new code to sign in. The code of an earlier letter stops working."""
    code = new_code()
    session.merge(
        EmailCode(
            user_id=user.id,
            code_hash=code_hash(user.id, code, settings),
            attempts=0,
            created_at=now(),
        )
    )
    session.commit()
    return code


def use(session: Session, user: User, code: str, settings: Settings) -> bool:
    """Whether the code is right. A right code works once and confirms the address."""
    right = redeem(
        session, EmailCode, EmailCode.user_id == user.id, code_hash(user.id, code, settings)
    )
    if right:
        user.email_confirmed = True
    session.commit()
    return right


def create_for_registration(session: Session, email: str, settings: Settings) -> str:
    """A new code for an address without an account."""
    code = new_code()
    # Nobody else removes the codes of people who never finished.
    session.execute(delete(RegistrationCode).where(RegistrationCode.created_at <= now() - LIFETIME))
    session.merge(
        RegistrationCode(
            email_key=email_key(email, settings),
            code_hash=code_hash(email, code, settings),
            attempts=0,
            created_at=now(),
        )
    )
    session.commit()
    return code


def use_for_registration(session: Session, email: str, code: str, settings: Settings) -> bool:
    right = redeem(
        session,
        RegistrationCode,
        RegistrationCode.email_key == email_key(email, settings),
        code_hash(email, code, settings),
    )
    session.commit()
    return right


def redeem(
    session: Session,
    table: type[EmailCode] | type[RegistrationCode],
    owner: ColumnElement[bool],
    expected_hash: str,
) -> bool:
    # Counted and compared by the database, so that requests sent at the same time get neither
    # extra attempts nor a second use of one code.
    counted = session.execute(
        update(table)
        .where(owner, table.attempts < MAX_ATTEMPTS, table.created_at > now() - LIFETIME)
        .values(attempts=table.attempts + 1)
    )
    if not counted.rowcount:
        return False
    used = session.execute(delete(table).where(owner, table.code_hash == expected_hash))
    return used.rowcount > 0


def new_code() -> str:
    return f"{secrets.randbelow(1_000_000):06}"


def code_hash(owner: str, code: str, settings: Settings) -> str:
    return keyed_hash("code", f"{owner}:{code}", settings)


def email_key(email: str, settings: Settings) -> str:
    return keyed_hash("registration", email, settings)
