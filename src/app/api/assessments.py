import hashlib
import hmac
import logging

from fastapi import APIRouter, HTTPException, status

from app.api.deps import BundleDep, CurrentUser, OptionalUser, SessionDep, SettingsDep
from app.db.models import Assessment, User
from app.schemas import AssessmentInput, AssessmentResult, AssessmentSummary
from app.services import history
from app.services.risk import assess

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


def find_or_404(session: SessionDep, user: User, assessment_id: str) -> Assessment:
    row = history.find(session, user, assessment_id)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "The assessment was not found")
    return row
