"""The consent of a user to receive results from the laboratory (FR-31)."""

import secrets

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUser, SessionDep, SettingsDep
from app.config import Settings
from app.db.models import LabConnection, LabReport, User
from app.schemas import LabConnectionOut, LabConsent

router = APIRouter(prefix="/api/v1/lab-connection", tags=["laboratory"])


@router.get("")
def get(user: CurrentUser, session: SessionDep, settings: SettingsDep) -> LabConnectionOut:
    return to_out(session, user, settings)


@router.post(
    "",
    responses={503: {"description": "This server works with no laboratory"}},
)
def connect(
    _consent: LabConsent, user: CurrentUser, session: SessionDep, settings: SettingsDep
) -> LabConnectionOut:
    """Records the consent and creates the code. A connected account keeps its code."""
    if not settings.lab_api_key.get_secret_value():
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "This server is not connected to a laboratory"
        )
    while session.get(LabConnection, user.id) is None:
        session.add(LabConnection(user_id=user.id, code=new_code()))
        try:
            session.commit()
        except IntegrityError:  # the code is taken, or a second click was faster
            session.rollback()
    return to_out(session, user, settings)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def disconnect(user: CurrentUser, session: SessionDep) -> None:
    """Takes the consent back: the code stops working, received reports stay."""
    session.execute(delete(LabConnection).where(LabConnection.user_id == user.id))
    session.commit()


def new_code() -> str:
    """Eight digits, the last one by the Luhn formula: no code is one wrong digit from another."""
    digits = f"{secrets.randbelow(10**7):07}"
    doubled = [int(digit) * (2 if place % 2 == 0 else 1) for place, digit in enumerate(digits)]
    return digits + str(-sum(value // 10 + value % 10 for value in doubled) % 10)


def to_out(session: SessionDep, user: User, settings: Settings) -> LabConnectionOut:
    connection = session.get(LabConnection, user.id)
    new_reports = session.scalars(
        select(LabReport.id)
        .where(
            LabReport.user_id == user.id,
            LabReport.external_id.is_not(None),
            LabReport.opened_at.is_(None),
        )
        .order_by(LabReport.created_at.desc())
    )
    return LabConnectionOut(
        available=bool(settings.lab_api_key.get_secret_value()),
        code=connection.code if connection else None,
        consented_at=connection.consented_at if connection else None,
        new_reports=list(new_reports),
    )
