"""The versioned model bundle written by ml/train and read by the server."""

import json
import math
from pathlib import Path
from typing import Literal, get_args

from pydantic import AwareDatetime, BaseModel, ValidationError, model_validator

from app.schemas import Target


class BundleError(RuntimeError):
    """The model file is missing or does not follow the contract."""


FeatureName = Literal[
    "age", "sex_male", "bmi", "systolic_bp", "total_cholesterol", "hdl_cholesterol",
    "hypertension", "smoking_current", "smoking_former", "family_diabetes", "family_heart",
    "gestational_diabetes", "pulse", "active", "diagnosed_diabetes", "alt", "ggt", "triglycerides",
]  # fmt: skip


class Feature(BaseModel):
    name: FeatureName
    # The knots and the slopes belong to the logarithm of the value.
    logarithm: bool
    median: float
    mean: float
    min: float
    max: float
    # The slope of the log-odds changes at the knots, so there is one slope more than knots.
    knots: list[float]
    slopes: list[float]
    average_effect: float

    @model_validator(mode="after")
    def check_pieces(self):
        if len(self.slopes) != len(self.knots) + 1 or self.knots != sorted(self.knots):
            raise ValueError(f"The pieces of {self.name} do not fit together")
        return self

    def effect(self, value: float) -> float:
        """The curve of this feature: straight pieces joined at the knots."""
        if self.logarithm:
            value = math.log(value)
        edges = [-math.inf, *self.knots, math.inf]
        return sum(
            slope * (min(max(value, low), high) - (low if math.isfinite(low) else 0))
            for slope, low, high in zip(self.slopes, edges[:-1], edges[1:], strict=True)
        )


class Variant(BaseModel):
    """The model of one disease for one set of answers."""

    intercept: float
    features: list[Feature]

    def contributions(self, values: dict[str, float | None]) -> dict[str, float]:
        """Exact SHAP values of an additive model, in log-odds against the average participant."""
        result = {}
        for feature in self.features:
            value = values[feature.name]
            if value is None:
                value = feature.median
            result[feature.name] = feature.effect(value) - feature.average_effect
        return result


# A person can skip these answers, and every combination has a variant of its own.
SKIPPABLE = frozenset(
    {"systolic_bp", "pulse", "total_cholesterol", "hdl_cholesterol", "alt", "ggt", "triglycerides"}
)


class RiskModel(BaseModel):
    algorithm: Literal["curved_logistic_regression"]
    dataset: str
    outcome: str
    horizon_years: None
    category_thresholds: tuple[float, float, float]
    metrics: dict[str, float | tuple[float, float]]
    # The first one uses every answer.
    variants: list[Variant]

    @model_validator(mode="after")
    def check_variants(self):
        optional = self.names & SKIPPABLE
        found = {frozenset(feature.name for feature in item.features) for item in self.variants}
        if len(found) != len(self.variants) or len(found) != 2 ** len(optional):
            raise ValueError("There must be one variant for every combination of skipped answers")
        if any(self.names - names - optional for names in found):
            raise ValueError("A variant lacks an answer that nobody can skip")
        return self

    @property
    def names(self) -> frozenset[str]:
        return frozenset(feature.name for feature in self.variants[0].features)

    def variant_for(self, values: dict[str, float | None]) -> Variant:
        """The variant that was trained without the answers this person has skipped."""
        skipped = {name for name in self.names & SKIPPABLE if values[name] is None}
        answered = self.names - skipped
        return next(
            item
            for item in self.variants
            if frozenset(feature.name for feature in item.features) == answered
        )


class ModelBundle(BaseModel):
    schema_version: Literal[3]
    version: str
    trained_at: AwareDatetime
    models: dict[Target, RiskModel]


def load_bundle(path: Path) -> ModelBundle:
    try:
        bundle = ModelBundle.model_validate(json.loads(path.read_text(encoding="utf-8")))
    except (OSError, ValueError, ValidationError) as error:
        raise BundleError(f"The model bundle {path} cannot be used: {error}") from error
    if set(bundle.models) != set(get_args(Target)):
        raise BundleError(f"The model bundle {path} must contain a model for {get_args(Target)}")
    return bundle
