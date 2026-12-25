"""Where a laboratory sends its results, in HL7 FHIR R4 (FR-31)."""

import hmac
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.api.deps import SessionDep, SettingsDep
from app.config import Settings
from app.services import push
from app.services.fhir import (
    Issue,
    LabBundle,
    OperationOutcome,
    ResponseBundle,
    ResponseEntry,
    ResponseStatus,
    UnclearReportError,
    read_bundle,
)
from app.services.lab_reports import UnknownCodeError, receive


class FhirResponse(JSONResponse):
    media_type = "application/fhir+json"


class FhirError(Exception):
    def __init__(self, status_code: int, code: str, *texts: str):
        super().__init__(code)
        self.status_code = status_code
        self.outcome = OperationOutcome(
            issue=[Issue(code=code, diagnostics=text) for text in texts]
        )


def error_response(_request: Request, error: FhirError) -> FhirResponse:
    headers = {"WWW-Authenticate": "Bearer"} if error.status_code == 401 else None
    return FhirResponse(error.outcome.model_dump(), error.status_code, headers)


def invalid_request(error: RequestValidationError) -> FhirResponse:
    """What is wrong and where, without the submitted values."""
    texts = [
        f"{'.'.join(str(part) for part in item['loc'][1:])}: {item['msg']}"
        for item in error.errors()
    ]
    outcome = FhirError(status.HTTP_422_UNPROCESSABLE_ENTITY, "invalid", *texts)
    return FhirResponse(outcome.outcome.model_dump(), outcome.status_code)


bearer = HTTPBearer(
    auto_error=False, scheme_name="LaboratoryKey", description="The key of a laboratory."
)


def get_laboratory(
    settings: SettingsDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> str:
    """The laboratory that owns the key. Another one needs its own key and name here."""
    key = settings.lab_api_key.get_secret_value()
    if not key:
        raise FhirError(503, "transient", "This server is not connected to a laboratory")
    given = credentials.credentials if credentials else ""
    if not hmac.compare_digest(given.encode(), key.encode()):
        raise FhirError(401, "login", "The key of the laboratory is missing or wrong")
    return "test_lab"


router = APIRouter(prefix="/api/v1/fhir", tags=["laboratory"], default_response_class=FhirResponse)


@router.post(
    "",
    responses={
        401: {"model": OperationOutcome, "description": "The key is missing or wrong"},
        422: {"model": OperationOutcome, "description": "Nothing was stored, see the issues"},
        503: {"model": OperationOutcome, "description": "The server works with no laboratory"},
    },
)
def receive_report(
    bundle: LabBundle,
    laboratory: Annotated[str, Depends(get_laboratory)],
    request: Request,
    session: SessionDep,
    settings: SettingsDep,
    background: BackgroundTasks,
) -> ResponseBundle:
    """Stores one laboratory report for the user whose code the Patient carries.

    The transaction is taken over as a whole or not at all. A report that is already there is
    answered with "200" in the entries and changes nothing, so it can be sent again safely.
    """
    try:
        row = receive(session, read_bundle(bundle, laboratory))
    except UnclearReportError as error:
        raise FhirError(422, "not-supported", str(error)) from None
    except UnknownCodeError:
        raise FhirError(422, "not-found", "No account has this connection code") from None
    if row is not None:
        # After the answer: a slow push service must not hold up the laboratory.
        background.add_task(announce, request.app.state.engine, settings, row.user_id, row.id)
    entry = ResponseEntry(response=ResponseStatus(status="201 Created" if row else "200 OK"))
    return ResponseBundle(entry=[entry] * len(bundle.entry))


def announce(engine: Engine, settings: Settings, user_id: str, report_id: str) -> None:
    with Session(engine, expire_on_commit=False) as session:
        push.announce_results(session, settings, user_id, report_id)


@router.get("/metadata")
def capabilities() -> dict:
    """What this FHIR server can do: it only receives laboratory reports."""
    return {
        "resourceType": "CapabilityStatement",
        "status": "active",
        "experimental": True,
        "date": "2026-12-25",
        "kind": "instance",
        "implementation": {"description": "MedRisk receives laboratory reports"},
        "fhirVersion": "4.0.1",
        "format": ["application/fhir+json"],
        "rest": [
            {
                "mode": "server",
                "security": {"description": "Authorization: Bearer and the laboratory key"},
                "interaction": [{"code": "transaction"}],
            }
        ],
    }
