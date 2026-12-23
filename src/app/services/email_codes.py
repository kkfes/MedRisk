"""One-time codes from letters: the second way to sign in (FR-15).

Whoever enters the code can read the mailbox, so it also confirms the address.
"""

import secrets
from datetime import timedelta

from sqlalchemy import delete, update
from sqlalchemy.orm import Session

from app.config import Settings
from app.db.models import EmailCode, User, now
from app.services.login_guard import keyed_hash

LIFETIME = timedelta(minutes=10)
MAX_ATTEMPTS = 5


def create(session: Session, user: User, settings: Settings) -> str:
    """A new code. The code of an earlier letter stops working."""
    code = f"{secrets.randbelow(1_000_000):06}"
    session.merge(
        EmailCode(
            user_id=user.id, code_hash=code_hash(user, code, settings), attempts=0, created_at=now()
        )
    )
    session.commit()
    return code


def use(session: Session, user: User, code: str, settings: Settings) -> bool:
    """Whether the code is right. A right code works once and confirms the address."""
    # Counted and compared by the database, so that requests sent at the same time get neither
    # extra attempts nor a second use of one code.
    counted = session.execute(
        update(EmailCode)
        .where(
            EmailCode.user_id == user.id,
            EmailCode.attempts < MAX_ATTEMPTS,
            EmailCode.created_at > now() - LIFETIME,
        )
        .values(attempts=EmailCode.attempts + 1)
    )
    used = counted.rowcount and session.execute(
        delete(EmailCode).where(
            EmailCode.user_id == user.id, EmailCode.code_hash == code_hash(user, code, settings)
        )
    )
    if used and used.rowcount:
        user.email_confirmed = True
    session.commit()
    return bool(used and used.rowcount)


def code_hash(user: User, code: str, settings: Settings) -> str:
    return keyed_hash("code", f"{user.id}:{code}", settings)
