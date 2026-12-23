"""Turns questionnaire answers into the two explained risk estimates (FR-02 to FR-04)."""

import math
from bisect import bisect_right
from datetime import UTC, datetime
from uuid import uuid4

from app.ml.bundle import Feature, LogisticModel, ModelBundle
from app.schemas import (
    AssessmentInput,
    AssessmentResult,
    FactorContribution,
    RiskEstimate,
    Target,
)

DISCLAIMER = (
    "This is a statistical estimate from an educational research project, not a diagnosis and "
    "not medical advice. Discuss questions about your health with a doctor."
)
CATEGORIES = ("low", "moderate", "high", "very_high")
FACTOR_NAMES = {
    "age": "Age",
    "sex_male": "Sex",
    "systolic_bp": "Systolic blood pressure",
    "total_cholesterol": "Total cholesterol",
    "bmi": "Body mass index",
}
UNITS = {
    "age": "years",
    "systolic_bp": "mmHg",
    "total_cholesterol": "mmol/L",
    "bmi": "kg/m²",
}
# Model feature -> questionnaire answers it is made of.
INPUTS_OF = {
    "age": ("age",),
    "sex_male": ("sex",),
    "systolic_bp": ("systolic_bp",),
    "total_cholesterol": ("total_cholesterol",),
    "bmi": ("height_cm", "weight_kg"),
}
POSITION = (
    "in the lowest quarter",
    "in the second lowest quarter",
    "in the second highest quarter",
    "in the highest quarter",
)
SUMMARIES = {
    "cvd": (
        "The model gives {percent} % for heart disease being present. This is {position} of the "
        "study participants. All of them had already been referred for a heart examination, so "
        "the number is higher than it would be for the general population."
    ),
    "t2d": (
        "The model gives {percent} % for type 2 diabetes. This is {position} of the study "
        "participants. They belong to a group in which diabetes is unusually common, so the "
        "number is higher than it would be for the general population."
    ),
}
DIABETES_RANGE_GLUCOSE = 7.0  # mmol/L, WHO fasting plasma glucose criterion


def model_values(answers: AssessmentInput) -> dict[str, float | None]:
    return {
        "age": answers.age,
        "sex_male": float(answers.sex == "male"),
        "systolic_bp": answers.systolic_bp,
        "total_cholesterol": answers.total_cholesterol,
        "bmi": answers.weight_kg / (answers.height_cm / 100) ** 2,
    }


def warnings_for(
    target: Target,
    model: LogisticModel,
    answers: AssessmentInput,
    values: dict[str, float | None],
) -> list[str]:
    warnings = []
    for feature in model.features:
        value = values[feature.name]
        if value is not None and not feature.min <= value <= feature.max:
            warnings.append(
                f"{FACTOR_NAMES[feature.name]} is outside the range of the study data "
                f"({feature.min:.0f} to {feature.max:.0f}), so the estimate is less reliable."
            )
    if target == "t2d":
        if answers.sex == "male":
            warnings.append(
                "The diabetes model was trained on data of women only. "
                "For men the estimate is less reliable."
            )
        glucose = answers.fasting_glucose
        if glucose is not None and glucose >= DIABETES_RANGE_GLUCOSE:
            warnings.append(
                "The model does not use your fasting glucose. A value of 7.0 mmol/L or more "
                "should be checked by a doctor, whatever this estimate says."
            )
    return warnings


def factor_detail(feature: Feature, value: float) -> str:
    """The direction of a factor is relative to the study, which has to be said."""
    if feature.name == "sex_male":
        if value:
            return "Men in the study had heart disease more often than women."
        return "Women in the study had heart disease less often than men."
    digits = 1 if feature.name in ("bmi", "total_cholesterol") else 0
    shown, average = f"{value:.{digits}f}", f"{feature.mean:.{digits}f}"
    unit = UNITS[feature.name]
    if shown == average:
        return f"Your value of {shown} {unit} is close to the study average."
    side = "above" if value > feature.mean else "below"
    return f"Your value of {shown} {unit} is {side} the study average of {average} {unit}."


def assess(answers: AssessmentInput, bundle: ModelBundle) -> AssessmentResult:
    values = model_values(answers)
    risks, factors = [], []
    for target, model in bundle.models.items():
        contributions = model.contributions(values)
        probability = 1 / (1 + math.exp(-(model.intercept + sum(contributions.values()))))
        level = bisect_right(model.category_thresholds, probability)
        risks.append(
            RiskEstimate(
                target=target,
                probability=round(probability, 4),
                category=CATEGORIES[level],
                summary=SUMMARIES[target].format(
                    percent=round(probability * 100), position=POSITION[level]
                ),
                horizon_years=None,
                warnings=warnings_for(target, model, answers, values),
            )
        )
        factors += [
            FactorContribution(
                target=target,
                name=FACTOR_NAMES[feature.name],
                direction="increases" if contributions[feature.name] > 0 else "decreases",
                contribution=round(abs(contributions[feature.name]), 4),
                detail=factor_detail(feature, values[feature.name]),
            )
            for feature in model.features
            if values[feature.name] is not None
        ]

    used_features = {feature.name for model in bundle.models.values() for feature in model.features}
    used_inputs = {name for feature in used_features for name in INPUTS_OF[feature]}
    given = answers.model_dump(exclude_none=True)
    return AssessmentResult(
        id=str(uuid4()),
        created_at=datetime.now(UTC),
        model_version=bundle.version,
        risks=risks,
        factors=sorted(factors, key=lambda factor: -factor.contribution),
        disclaimer=DISCLAIMER,
        input=answers,
        unused_inputs=[name for name in given if name not in used_inputs],
        imputed_inputs=[
            name
            for name in AssessmentInput.model_fields
            if name in used_inputs and name not in given
        ],
    )
