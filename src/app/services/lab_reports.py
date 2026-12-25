"""Saving laboratory reports, by their owner (FR-14) or from a laboratory (FR-31)."""

from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.models import LabConnection, LabReport, User
from app.schemas import LabReportInput


@dataclass(frozen=True)
class IncomingReport:
    """What a laboratory sends, whatever format it uses: `services/fhir.py` reads one of them."""

    source: str
    # The code that the patient told the laboratory.
    code: str
    # The number of the report in the laboratory.
    number: str
    report: LabReportInput


class UnknownCodeError(Exception):
    """Nobody gave this code, or the consent was taken back."""


def columns(report: LabReportInput) -> dict:
    return {
        "taken_on": report.taken_on,
        "sex": report.sex,
        "entries": [entry.model_dump() for entry in report.entries],
        "others": [other.model_dump() for other in report.others],
        "conditions": report.conditions.model_dump() if report.conditions else None,
    }


def find_copy(
    session: Session, user_id: str, report: LabReportInput, except_id: str | None = None
) -> LabReport | None:
    """The same file uploaded twice would look like a value that did not change."""
    same_day = session.scalars(
        select(LabReport).where(LabReport.user_id == user_id, LabReport.taken_on == report.taken_on)
    )
    new = columns(report)
    for row in same_day:
        if row.id != except_id and (row.entries, row.others) == (new["entries"], new["others"]):
            return row
    return None


def receive(session: Session, incoming: IncomingReport) -> LabReport | None:
    """Stores a report for the user with this code. None when the account already has it."""
    user_id = session.scalar(
        select(LabConnection.user_id)
        .join(User, User.id == LabConnection.user_id)
        .where(LabConnection.code == incoming.code, User.is_active)
    )
    if user_id is None:
        raise UnknownCodeError
    external_id = f"{incoming.source}:{incoming.number}"
    known = select(LabReport.id).where(
        LabReport.user_id == user_id, LabReport.external_id == external_id
    )
    if session.scalar(known) or find_copy(session, user_id, incoming.report):
        return None
    row = LabReport(
        user_id=user_id,
        received_from=incoming.source,
        external_id=external_id,
        **columns(incoming.report),
    )
    session.add(row)
    try:
        session.commit()
    except IntegrityError:  # the laboratory sent it twice at the same time
        session.rollback()
        if session.scalar(known):
            return None
        raise UnknownCodeError from None  # the account was deleted meanwhile
    return row
