import hashlib
import hmac
import logging

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import (
    AddressDep,
    BundleDep,
    CurrentUser,
    OptionalUser,
    SessionDep,
    SettingsDep,
    require_mail,
    too_many,
)
from app.db.models import Assessment, User
from app.schemas import (
    AssessmentInput,
    AssessmentResult,
    AssessmentSummary,
    LetterRequest,
    WhatIfRequest,
    WhatIfResult,
)
from app.services import history, letters, login_guard, mail
from app.services.risk import assess, what_if

logger = logging.getLogger("app.assessment")
router = APIRouter(prefix="/api/v1/assessments", tags=["assessments"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create(
    answers: AssessmentInput,
    user: OptionalUser,
    session: SessionDep,
    bundle: BundleDep,
    settings: SettingsDep,
) -> AssessmentResult:
    """Computes both risks. Only the result of a signed-in user is stored."""
    result = assess(answers, bundle)
    if user is not None:
        history.save(session, user, result, bundle)
    # Keyed: a plain hash of so few possible answers could be reversed by trying them all.
    digest = hmac.new(
        settings.jwt_secret.get_secret_value().encode(),
        answers.model_dump_json().encode(),
        hashlib.sha256,
    ).hexdigest()
    output = " ".join(f"{risk.target}={risk.probability}" for risk in result.risks)
    logger.info("input=%s model=%s %s", digest, bundle.version, output)
    return result


@router.post("/what-if")
def compare_change(body: WhatIfRequest, bundle: BundleDep) -> WhatIfResult:
    """How the estimates move when some answers change. Nothing is stored or logged."""
    return what_if(body.answers, body.change, bundle)


@router.get("")
def list_all(user: CurrentUser, session: SessionDep) -> list[AssessmentSummary]:
    return history.summaries(session, user)


@router.get("/{assessment_id}")
def get_one(assessment_id: str, user: CurrentUser, session: SessionDep) -> AssessmentResult:
    return history.to_result(find_or_404(session, user, assessment_id))


@router.delete("/{assessment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_one(assessment_id: str, user: CurrentUser, session: SessionDep) -> None:
    session.delete(find_or_404(session, user, assessment_id))
    session.commit()


@router.post(
    "/{assessment_id}/email",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_mail)],
    responses={
        409: {"description": "The address of the account is not confirmed"},
        429: {"description": "Too many letters, see the Retry-After header"},
        502: {"description": "The mail server did not accept the letter"},
        503: {"description": "The server is not set up to send e-mail"},
    },
)
def send_by_email(
    assessment_id: str,
    body: LetterRequest,
    user: CurrentUser,
    address: AddressDep,
    session: SessionDep,
    settings: SettingsDep,
) -> None:
    """Sends the result to the address of the account, never to another one (NFR-04)."""
    result = history.to_result(find_or_404(session, user, assessment_id))
    # Health data must not reach a stranger because of a typing mistake at the registration.
    if not user.email_confirmed:
        raise HTTPException(status.HTTP_409_CONFLICT, "Confirm the e-mail address first")
    try:
        login_guard.count_letter(session, f"result:{user.email}", address, settings)
    except login_guard.TooManyAttemptsError as error:
        raise too_many(error) from None
    try:
        mail.send(settings, user.email, letters.result_letter(result, body.language, settings))
    except mail.MailError as error:
        logger.error("A letter with a result was not sent: %s", error)
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "The letter could not be sent. Try again later"
        ) from None


def find_or_404(session: SessionDep, user: User, assessment_id: str) -> Assessment:
    row = history.find(session, user, assessment_id)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "The assessment was not found")
    return row
