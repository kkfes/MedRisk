"""The versioned model bundle written by ml/train and read by the server."""

import json
from pathlib import Path
from typing import Literal, get_args

from pydantic import AwareDatetime, BaseModel, ValidationError

from app.schemas import Target


class BundleError(RuntimeError):
    """The model file is missing or does not follow the contract."""


FeatureName = Literal[
    "age", "sex_male", "bmi", "systolic_bp", "total_cholesterol", "hdl_cholesterol",
    "hypertension", "smoking_current", "smoking_former", "family_history", "active",
    "diagnosed_diabetes",
]  # fmt: skip


class Feature(BaseModel):
    name: FeatureName
    median: float
    mean: float
    scale: float
    coefficient: float
    min: float
    max: float


class LogisticModel(BaseModel):
    algorithm: Literal["logistic_regression"]
    dataset: str
    outcome: str
    horizon_years: None
    category_thresholds: tuple[float, float, float]
    metrics: dict[str, float | tuple[float, float]]
    intercept: float
    features: list[Feature]

    def contributions(self, values: dict[str, float | None]) -> dict[str, float]:
        """Exact SHAP values of a linear model, in log-odds against the average participant."""
        result = {}
        for feature in self.features:
            value = values[feature.name]
            if value is None:
                value = feature.median
            result[feature.name] = feature.coefficient * (value - feature.mean) / feature.scale
        return result


class ModelBundle(BaseModel):
    schema_version: Literal[1]
    version: str
    trained_at: AwareDatetime
    models: dict[Target, LogisticModel]


def load_bundle(path: Path) -> ModelBundle:
    try:
        bundle = ModelBundle.model_validate(json.loads(path.read_text(encoding="utf-8")))
    except (OSError, ValueError, ValidationError) as error:
        raise BundleError(f"The model bundle {path} cannot be used: {error}") from error
    if set(bundle.models) != set(get_args(Target)):
        raise BundleError(f"The model bundle {path} must contain a model for {get_args(Target)}")
    return bundle
