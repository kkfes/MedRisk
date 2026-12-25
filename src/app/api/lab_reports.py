"""Saved blood test results of registered users (FR-14)."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.api.deps import CurrentUser, SessionDep
from app.db.models import LabReport, User
from app.schemas import LabReportInput, LabReportOut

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
    for name, value in columns(report).items():
        setattr(row, name, value)
    session.commit()
    return to_out(row)


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_one(report_id: str, user: CurrentUser, session: SessionDep) -> None:
    session.delete(find_or_404(session, user, report_id))
    session.commit()


def columns(report: LabReportInput) -> dict:
    return {
        "taken_on": report.taken_on,
        "sex": report.sex,
        "entries": [entry.model_dump() for entry in report.entries],
        "others": [other.model_dump() for other in report.others],
        "conditions": report.conditions.model_dump() if report.conditions else None,
    }


def to_out(row: LabReport) -> LabReportOut:
    return LabReportOut(
        id=row.id,
        created_at=row.created_at,
        taken_on=row.taken_on,
        sex=row.sex,
        entries=row.entries,
        others=row.others,
        conditions=row.conditions,
    )


def refuse_copy(
    session: SessionDep, user: User, report: LabReportInput, except_id: str | None = None
) -> None:
    """The same file uploaded twice would look like a value that did not change."""
    same_day = session.scalars(
        select(LabReport).where(LabReport.user_id == user.id, LabReport.taken_on == report.taken_on)
    )
    new = columns(report)
    for row in same_day:
        if row.id != except_id and (row.entries, row.others) == (new["entries"], new["others"]):
            raise HTTPException(status.HTTP_409_CONFLICT, "This report is already saved")


def find_or_404(session: SessionDep, user: User, report_id: str) -> LabReport:
    row = session.scalar(
        select(LabReport).where(LabReport.id == report_id, LabReport.user_id == user.id)
    )
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "The report was not found")
    return row
