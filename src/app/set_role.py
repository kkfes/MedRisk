"""Give or take administrator rights: python -m app.set_role name@example.com admin|user

There is no endpoint for this on purpose: only somebody with access to the server can do it.
"""

import argparse

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import Settings
from app.db.models import User
from app.db.session import build_engine


def set_role(session: Session, email: str, role: str) -> bool:
    user = session.scalar(select(User).where(User.email == email.strip().lower()))
    if user is None:
        return False
    user.role = role
    session.commit()
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description="Give or take administrator rights.")
    parser.add_argument("email", help="the e-mail of a registered account")
    parser.add_argument("role", choices=["admin", "user"])
    arguments = parser.parse_args()
    with Session(build_engine(Settings().database_url)) as session:
        if not set_role(session, arguments.email, arguments.role):
            parser.error("there is no account with this e-mail, register it on the site first")
    print(f"The role of the account is now: {arguments.role}")


if __name__ == "__main__":
    main()
