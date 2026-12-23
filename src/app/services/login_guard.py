"""Limits the guessing of passwords (NFR-03).

An attempt is stored before the password is checked and removed when it succeeds, so that
requests sent at the same time cannot pass the limit together.
"""

import hashlib
import hmac
from datetime import datetime, timedelta

from sqlalchemy import ColumnElement, delete, func, select
from sqlalchemy.orm import Session

from app.config import Settings
from app.db.models import LoginAttempt, now

WINDOW = timedelta(minutes=15)
# For one account from one address: somebody who mistypes the password.
PAIR_LIMIT = 5
# From one address over all accounts. Higher, because a university shares one address.
ADDRESS_LIMIT = 50
# For one account over all addresses. Higher, so that a stranger cannot easily lock the owner out.
ACCOUNT_LIMIT = 100


class TooManyAttemptsError(Exception):
    def __init__(self, retry_after: int):
        super().__init__(f"Too many failed sign-ins, retry after {retry_after} s")
        self.retry_after = retry_after


def keyed_hash(kind: str, value: str, settings: Settings) -> str:
    secret = settings.jwt_secret.get_secret_value().encode()
    return hmac.new(secret, f"{kind}:{value}".encode(), hashlib.sha256).hexdigest()


def begin(session: Session, email: str, address: str, settings: Settings) -> LoginAttempt:
    """Records an attempt, or raises TooManyAttemptsError when a limit is reached."""
    moment = now()
    session.execute(delete(LoginAttempt).where(LoginAttempt.created_at <= moment - WINDOW))
    attempt = LoginAttempt(
        account_key=keyed_hash("account", email, settings),
        address_key=keyed_hash("address", address, settings),
        created_at=moment,
    )
    session.add(attempt)
    session.commit()

    same_account = LoginAttempt.account_key == attempt.account_key
    same_address = LoginAttempt.address_key == attempt.address_key
    waits = [
        wait_for(session, moment, PAIR_LIMIT, same_account, same_address),
        wait_for(session, moment, ADDRESS_LIMIT, same_address),
        wait_for(session, moment, ACCOUNT_LIMIT, same_account),
    ]
    if any(waits):
        # A refused attempt does not count, otherwise the block would never end.
        session.delete(attempt)
        session.commit()
        raise TooManyAttemptsError(max(waits))
    return attempt


def wait_for(
    session: Session, moment: datetime, limit: int, *conditions: ColumnElement[bool]
) -> int:
    """Seconds until one more attempt is allowed, 0 when it is allowed now."""
    used = select(func.count()).select_from(LoginAttempt).where(*conditions)
    if session.scalar(used) <= limit:
        return 0
    # Counted from the newest, skipping the attempt that is being checked.
    blocking = session.scalar(
        select(LoginAttempt.created_at)
        .where(*conditions)
        .order_by(LoginAttempt.created_at.desc(), LoginAttempt.id.desc())
        .offset(limit)
        .limit(1)
    )
    if blocking is None:
        return 1
    return max(1, int((blocking + WINDOW - moment).total_seconds()) + 1)


def succeed(session: Session, attempt: LoginAttempt) -> None:
    """Forgets the failed attempts of this account from this address."""
    session.execute(
        delete(LoginAttempt).where(
            LoginAttempt.account_key == attempt.account_key,
            LoginAttempt.address_key == attempt.address_key,
        )
    )
    session.commit()
