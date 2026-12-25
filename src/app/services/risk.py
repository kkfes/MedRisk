"""Turns questionnaire answers into the explained risk estimates (FR-02 to FR-04)."""

import math
from bisect import bisect_right
from collections import defaultdict
from datetime import UTC, datetime
from uuid import uuid4

from app.ml.bundle import ModelBundle, RiskModel
from app.schemas import (
    AssessmentInput,
    AssessmentResult,
    FactorContribution,
    RiskEstimate,
    RiskSummary,
    Target,
    WhatIfChange,
    WhatIfResult,
    WhatIfRisk,
)
from app.services.recommendations import DIABETES_RANGE_GLUCOSE, recommend

DISCLAIMER = (
    "This is a statistical estimate from an educational research project, not a diagnosis and "
    "not medical advice. Discuss questions about your health with a doctor."
)
CATEGORIES = ("low", "moderate", "high", "very_high")
FACTOR_NAMES = {
    "age": "Age",
    "sex_male": "Sex",
    "bmi": "Body mass index",
    "systolic_bp": "Systolic blood pressure",
    "total_cholesterol": "Total cholesterol",
    "hdl_cholesterol": "HDL cholesterol",
    "hypertension": "Diagnosed high blood pressure",
    "smoking_current": "Smoking",
    "smoking_former": "Smoking",
    "family_history": "Family history",
    "active": "Physical activity",
    "diagnosed_diabetes": "Diagnosed diabetes",
}
# Unit and decimal places of the measured features. The others are yes/no answers.
UNITS = {
    "age": ("years", 0),
    "bmi": ("kg/m²", 1),
    "systolic_bp": ("mmHg", 0),
    "total_cholesterol": ("mmol/L", 1),
    "hdl_cholesterol": ("mmol/L", 1),
}
# Model feature -> questionnaire answers it is made of.
INPUTS_OF = {
    "age": ("age",),
    "sex_male": ("sex",),
    "bmi": ("height_cm", "weight_kg"),
    "systolic_bp": ("systolic_bp",),
    "total_cholesterol": ("total_cholesterol",),
    "hdl_cholesterol": ("hdl_cholesterol",),
    "hypertension": ("diagnosed_hypertension",),
    "smoking_current": ("smoking_status",),
    "smoking_former": ("smoking_status",),
    "family_history": ("family_history",),
    "active": ("physical_activity_150min",),
    "diagnosed_diabetes": ("diagnosed_diabetes",),
}
DISEASES = {
    "cvd": "a cardiovascular disease (heart disease or stroke)",
    "t2d": "diabetes, diagnosed or not",
    "ckd": "signs of chronic kidney disease in their blood or urine",
    "fld": "fatty liver disease on an ultrasound examination",
}
POSITION = (
    "in the lowest quarter",
    "in the second lowest quarter",
    "in the second highest quarter",
    "in the highest quarter",
)
SUMMARY = (
    "Among adults with similar answers in a large health survey in the USA, about {percent} "
    "already had {disease}. This estimate is {position} of all participants. It does not say "
    "what will happen in the future."
)
OLDEST_RECORDED_AGE = 80  # the survey stores every higher age as 80
# Test AUC of the kidney model below this age: 0.59, hardly better than chance.
KIDNEY_MODEL_AGE = 40


def model_values(answers: AssessmentInput) -> dict[str, float | None]:
    return {
        "age": min(answers.age, OLDEST_RECORDED_AGE),
        "sex_male": float(answers.sex == "male"),
        "bmi": answers.weight_kg / (answers.height_cm / 100) ** 2,
        "systolic_bp": answers.systolic_bp,
        "total_cholesterol": answers.total_cholesterol,
        "hdl_cholesterol": answers.hdl_cholesterol,
        "hypertension": float(answers.diagnosed_hypertension == "yes"),
        "smoking_current": float(answers.smoking_status == "yes"),
        "smoking_former": float(answers.smoking_status == "former"),
        "family_history": float(answers.family_history == "yes"),
        "active": float(answers.physical_activity_150min == "yes"),
        "diagnosed_diabetes": (
            None
            if answers.diagnosed_diabetes is None
            else float(answers.diagnosed_diabetes == "yes")
        ),
    }


def percent_text(probability: float) -> str:
    return "less than 1 %" if probability < 0.01 else f"{round(probability * 100)} %"


def warnings_for(
    target: Target, model: RiskModel, answers: AssessmentInput, values: dict[str, float | None]
) -> list[str]:
    warnings = []
    for feature in model.features:
        value = values[feature.name]
        if value is not None and not feature.min <= value <= feature.max:
            _, digits = UNITS[feature.name]
            warnings.append(
                f"{FACTOR_NAMES[feature.name]} is outside the range of the study data "
                f"({feature.min:.{digits}f} to {feature.max:.{digits}f}), "
                "so the estimate is less reliable."
            )
    glucose = answers.fasting_glucose
    if target == "t2d" and glucose is not None and glucose >= DIABETES_RANGE_GLUCOSE:
        warnings.append(
            "The model does not use your fasting glucose. A value of 7.0 mmol/L or more "
            "should be checked by a doctor, whatever this estimate says."
        )
    if target == "ckd" and answers.age < KIDNEY_MODEL_AGE:
        warnings.append(
            "For people under 40 the kidney model was hardly better than chance in our test. "
            "Only blood and urine tests can show how your kidneys work."
        )
    if target == "t2d" and answers.diagnosed_diabetes == "yes":
        warnings.append(
            "You already have a diagnosis of diabetes. The model does not take it into account, "
            "so follow your doctor and not this estimate."
        )
    return warnings


def factors_for(
    target: Target,
    model: RiskModel,
    values: dict[str, float | None],
    contributions: dict[str, float],
) -> list[FactorContribution]:
    """One factor per question the person answered; its features are added up."""
    totals: dict[str, float] = defaultdict(float)
    details = {}
    for feature in model.features:
        value, name = values[feature.name], FACTOR_NAMES[feature.name]
        if value is None:
            continue
        totals[name] += contributions[feature.name]
        # The slope can change, so a value slightly above the average may still lower the estimate.
        # A comparison with the average would contradict that direction, so it is left out.
        raises = max(feature.slopes) > 0
        agrees = ((value > feature.mean) == raises) == (contributions[feature.name] > 0)
        if feature.name in UNITS and agrees:
            unit, digits = UNITS[feature.name]
            details[name] = (
                f"Your value is {value:.{digits}f} {unit}, "
                f"the survey average is {feature.mean:.{digits}f} {unit}."
            )
    return [
        FactorContribution(
            target=target,
            name=name,
            direction="increases" if total > 0 else "decreases",
            contribution=round(abs(total), 4),
            detail=details.get(
                name,
                "In the survey, people with this answer had the disease "
                f"{'more' if total > 0 else 'less'} often.",
            ),
        )
        for name, total in totals.items()
    ]


def estimate(
    target: Target, model: RiskModel, contributions: dict[str, float]
) -> tuple[RiskSummary, int]:
    """The rounded probability with its category, and the number of the category."""
    probability = 1 / (1 + math.exp(-(model.intercept + sum(contributions.values()))))
    level = bisect_right(model.category_thresholds, probability)
    summary = RiskSummary(
        target=target, probability=round(probability, 4), category=CATEGORIES[level]
    )
    return summary, level


def what_if(answers: AssessmentInput, change: WhatIfChange, bundle: ModelBundle) -> WhatIfResult:
    """The estimates before and after a change of the answers (FR-19).

    Both sides come from the current model, so a report of an older model is not compared
    with a new one.
    """
    before = model_values(answers)
    after = model_values(answers.model_copy(update=change.model_dump(exclude_none=True)))
    risks = []
    for target, model in bundle.models.items():
        used = {name for feature in model.features for name in INPUTS_OF[feature.name]}
        risks.append(
            WhatIfRisk(
                target=target,
                before=estimate(target, model, model.contributions(before))[0],
                after=estimate(target, model, model.contributions(after))[0],
                uses=[name for name in WhatIfChange.model_fields if name in used],
            )
        )
    return WhatIfResult(model_version=bundle.version, risks=risks)


def assess(answers: AssessmentInput, bundle: ModelBundle) -> AssessmentResult:
    values = model_values(answers)
    risks, factors = [], []
    for target, model in bundle.models.items():
        contributions = model.contributions(values)
        summary, level = estimate(target, model, contributions)
        risks.append(
            RiskEstimate(
                **summary.model_dump(),
                summary=SUMMARY.format(
                    percent=percent_text(summary.probability),
                    disease=DISEASES[target],
                    position=POSITION[level],
                ),
                horizon_years=None,
                warnings=warnings_for(target, model, answers, values),
            )
        )
        factors += factors_for(target, model, values, contributions)

    used_features = {feature.name for model in bundle.models.values() for feature in model.features}
    used_inputs = {name for feature in used_features for name in INPUTS_OF[feature]}
    given = answers.model_dump(exclude_none=True)
    return AssessmentResult(
        id=str(uuid4()),
        created_at=datetime.now(UTC),
        model_version=bundle.version,
        risks=risks,
        factors=sorted(factors, key=lambda factor: -factor.contribution),
        recommendations=recommend(answers, risks),
        disclaimer=DISCLAIMER,
        input=answers,
        unused_inputs=[name for name in given if name not in used_inputs],
        imputed_inputs=[
            name
            for name in AssessmentInput.model_fields
            if name in used_inputs and name not in given
        ],
    )
