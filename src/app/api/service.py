from fastapi import APIRouter
from sqlalchemy import text

from app.api.deps import BundleDep, SessionDep
from app.schemas import Health, ModelInfo

router = APIRouter(tags=["service"])


@router.get("/health")
def health(session: SessionDep, bundle: BundleDep) -> Health:
    session.execute(text("SELECT 1"))
    return Health(status="ok", model_version=bundle.version)


@router.get("/api/v1/models/current")
def current_model(bundle: BundleDep) -> ModelInfo:
    metrics = {}
    for target, model in bundle.models.items():
        metrics[f"{target}_auc"] = model.metrics["roc_auc"]
        metrics[f"{target}_brier"] = model.metrics["brier"]
    return ModelInfo(
        version=bundle.version,
        trained_at=bundle.trained_at,
        datasets=sorted({model.dataset for model in bundle.models.values()}),
        metrics=metrics,
    )
