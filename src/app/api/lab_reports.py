"""Saved blood test results of registered users (FR-14)."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, SessionDep
from app.db.models import LabReport, User, now
from app.schemas import LabReportInput, LabReportOut
from app.services.lab_reports import columns, find_copy

router = APIRouter(prefix="/api/v1/lab-reports", tags=["lab reports"])
SAME_REPORT = {409: {"description": "The account already has a report with this date and values"}}


@router.get("")
def list_all(user: CurrentUser, session: SessionDep) -> list[LabReportOut]:
    """All reports with their values, the newest sample first."""
    rows = session.scalars(
        select(LabReport)
        .where(LabReport.user_id == user.id)
        .order_by(LabReport.taken_on.desc(), LabReport.created_at.desc())
    )
    return [to_out(row) for row in rows]


@router.post("", status_code=status.HTTP_201_CREATED, responses=SAME_REPORT)
def create(report: LabReportInput, user: CurrentUser, session: SessionDep) -> LabReportOut:
    refuse_copy(session, user, report)
    row = LabReport(user_id=user.id, **columns(report))
    session.add(row)
    session.commit()
    return to_out(row)


@router.put("/{report_id}", responses=SAME_REPORT)
def replace(
    report_id: str, report: LabReportInput, user: CurrentUser, session: SessionDep
) -> LabReportOut:
    """Corrects a saved report, for example a value that was misread."""
    row = find_or_404(session, user, report_id)
    refuse_copy(session, user, report, except_id=row.id)
    new = columns(report)
    if any(getattr(row, name) != new[name] for name in ("taken_on", "entries", "others")):
        # The values are no longer the ones of the laboratory.
        row.received_from = None
    for name, value in new.items():
        setattr(row, name, value)
    session.commit()
    return to_out(row)


@router.post("/{report_id}/opened", status_code=status.HTTP_204_NO_CONTENT)
def mark_opened(report_id: str, user: CurrentUser, session: SessionDep) -> None:
    """The user has seen a report that a laboratory sent (FR-31)."""
    row = find_or_404(session, user, report_id)
    row.opened_at = row.opened_at or now()
    session.commit()


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_one(report_id: str, user: CurrentUser, session: SessionDep) -> None:
    session.delete(find_or_404(session, user, report_id))
    session.commit()


def to_out(row: LabReport) -> LabReportOut:
    return LabReportOut(
        id=row.id,
        created_at=row.created_at,
        taken_on=row.taken_on,
        sex=row.sex,
        entries=row.entries,
        others=row.others,
        conditions=row.conditions,
        received_from=row.received_from,
        is_new=row.external_id is not None and row.opened_at is None,
    )


def refuse_copy(
    session: SessionDep, user: User, report: LabReportInput, except_id: str | None = None
) -> None:
    copy = find_copy(session, user.id, report, except_id)
    if copy is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "This report is already saved")


def find_or_404(session: SessionDep, user: User, report_id: str) -> LabReport:
    row = session.scalar(
        select(LabReport).where(LabReport.id == report_id, LabReport.user_id == user.id)
    )
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "The report was not found")
    return row
