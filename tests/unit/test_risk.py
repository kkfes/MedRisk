import math
from typing import get_args

import pytest

from app.config import DEFAULT_MODEL_PATH
from app.ml.bundle import BundleError, load_bundle
from app.schemas import AssessmentInput, Target, WhatIfChange
from app.services.risk import assess, what_if
from tests.conftest import INPUT

TARGETS = get_args(Target)


@pytest.fixture(scope="module")
def bundle():
    return load_bundle(DEFAULT_MODEL_PATH)


def run(bundle, **changes):
    values = {key: value for key, value in {**INPUT, **changes}.items() if value is not None}
    return assess(AssessmentInput(**values), bundle)


def risk(result, target):
    return next(item for item in result.risks if item.target == target)


@pytest.mark.parametrize("target", TARGETS)
def test_contributions_add_up_to_the_predicted_log_odds(bundle, target):
    result = run(bundle)
    signed = sum(
        factor.contribution * (1 if factor.direction == "increases" else -1)
        for factor in result.factors
        if factor.target == target
    )
    probability = risk(result, target).probability

    assert bundle.models[target].intercept + signed == pytest.approx(
        math.log(probability / (1 - probability)), abs=1e-3
    )


def test_probability_and_category_grow_with_age(bundle):
    order = ["low", "moderate", "high", "very_high"]
    young, old = (risk(run(bundle, age=age), "cvd") for age in (36, 76))

    assert young.probability < old.probability
    assert order.index(young.category) < order.index(old.category)


def test_full_answers_give_at_least_five_sorted_factors(bundle):
    factors = run(bundle).factors
    contributions = [factor.contribution for factor in factors]

    for target in TARGETS:
        assert sum(factor.target == target for factor in factors) >= 5
    assert contributions == sorted(contributions, reverse=True)


def test_skipped_measurement_is_imputed_and_not_shown_as_a_factor(bundle):
    result = run(bundle, systolic_bp=None)

    assert result.imputed_inputs == ["systolic_bp"]
    assert "Systolic blood pressure" not in [factor.name for factor in result.factors]


def test_answers_the_model_ignores_are_listed(bundle):
    result = run(bundle)

    assert result.unused_inputs == ["fasting_glucose"]


def test_no_ten_year_horizon_is_claimed(bundle):
    result = run(bundle)

    assert all(item.horizon_years is None for item in result.risks)
    assert all("does not say what will happen" in item.summary for item in result.risks)


def test_warns_outside_the_studied_population(bundle):
    assert any("Age" in text for text in risk(run(bundle, age=18), "cvd").warnings)
    assert risk(run(bundle), "cvd").warnings == []


def test_warns_when_an_ignored_glucose_value_is_very_high(bundle):
    assert any("7.0" in text for text in risk(run(bundle, fasting_glucose=7.0), "t2d").warnings)
    assert not any("7.0" in text for text in risk(run(bundle), "t2d").warnings)


def test_diagnosed_diabetes_raises_kidney_and_liver_risk_and_is_explained(bundle):
    before, after = run(bundle), run(bundle, diagnosed_diabetes="yes")

    for target in ("ckd", "fld"):
        assert risk(after, target).probability > risk(before, target).probability
    assert risk(after, "t2d").probability == risk(before, "t2d").probability
    assert any("already have a diagnosis" in text for text in risk(after, "t2d").warnings)
    assert risk(before, "t2d").warnings == []


def test_warns_that_the_kidney_model_is_weak_for_young_people(bundle):
    assert any("under 40" in text for text in risk(run(bundle, age=39), "ckd").warnings)
    assert risk(run(bundle, age=40), "ckd").warnings == []


def test_unknown_bundle_schema_is_rejected(tmp_path):
    path = tmp_path / "model.json"
    path.write_text('{"schema_version": 1}')

    with pytest.raises(BundleError):
        load_bundle(path)


def test_ages_above_the_highest_recorded_one_are_treated_alike(bundle):
    assert run(bundle, age=81).risks == run(bundle, age=90).risks


def test_smoking_is_one_factor_and_raises_the_risk(bundle):
    def smoking(status):
        factors = run(bundle, smoking_status=status).factors
        (factor,) = [f for f in factors if (f.target, f.name) == ("cvd", "Smoking")]
        return factor

    assert smoking("yes").direction == smoking("former").direction == "increases"
    assert smoking("no").direction == "decreases"


def test_factor_text_never_contradicts_the_direction(bundle):
    compared = 0
    for age in range(20, 81):
        for factor in run(bundle, age=age).factors:
            if factor.name == "Age" and factor.detail.startswith("Your value"):
                average = next(
                    f.mean for f in bundle.models[factor.target].features if f.name == "age"
                )
                assert (age > average) == (factor.direction == "increases")
                compared += 1
    assert compared > 100
    # Older than the average, but below the age where kidney disease becomes frequent.
    (age,) = [f for f in run(bundle, age=54).factors if (f.target, f.name) == ("ckd", "Age")]
    assert age.direction == "decreases"
    assert age.detail == "In the survey, people with this answer had the disease less often."


def test_kidney_risk_grows_faster_with_age_after_60(bundle):
    at = {
        age: math.log(p / (1 - p))
        for age in (50, 60, 70)
        for p in [risk(run(bundle, age=age), "ckd").probability]
    }

    assert at[70] - at[60] > 3 * (at[60] - at[50])


def test_factor_text_names_the_value_and_the_average(bundle):
    details = {(f.target, f.name): f.detail for f in run(bundle).factors}

    assert details["cvd", "Body mass index"].startswith("Your value is 25.7 kg/m², the survey")
    assert details["cvd", "Family history"] == (
        "In the survey, people with this answer had the disease more often."
    )


@pytest.mark.parametrize(
    "changes",
    [
        {"family_history": "no"},
        {"diagnosed_hypertension": "no"},
        {"total_cholesterol": 4.0},
        {"physical_activity_150min": "yes"},
        {"hdl_cholesterol": 2.5},
        {"age": 30},
        {"weight_kg": 55},
    ],
)
def test_healthier_answer_never_raises_a_risk(bundle, changes):
    before, after = run(bundle), run(bundle, **changes)

    for target in TARGETS:
        assert risk(after, target).probability <= risk(before, target).probability


def moved(bundle, answers=INPUT, **change):
    result = what_if(AssessmentInput(**answers), WhatIfChange(**change), bundle)
    return {item.target: item for item in result.risks}


def test_what_if_agrees_with_an_assessment_of_the_changed_answers(bundle):
    result = moved(bundle, weight_kg=60, systolic_bp=120, physical_activity_150min="yes")
    before, after = (
        run(bundle),
        run(bundle, weight_kg=60, systolic_bp=120, physical_activity_150min="yes"),
    )

    for target in TARGETS:
        for side, expected in ((result[target].before, before), (result[target].after, after)):
            assert side.probability == risk(expected, target).probability
            assert side.category == risk(expected, target).category


def test_what_if_without_a_change_moves_nothing(bundle):
    assert all(item.before == item.after for item in moved(bundle).values())


def test_what_if_moves_only_the_models_that_use_the_answer(bundle):
    smoker = {**INPUT, "smoking_status": "yes"}
    for answers, change in (
        (INPUT, {"weight_kg": 60}),
        (INPUT, {"systolic_bp": 110}),
        (smoker, {"smoking_status": "former"}),
        (INPUT, {"physical_activity_150min": "yes"}),
    ):
        (name,) = change
        for item in moved(bundle, answers, **change).values():
            if name in item.uses:
                assert item.after.probability <= item.before.probability, (name, item.target)
            else:
                assert item.after == item.before
        moves = {
            item.target
            for item in moved(bundle, answers, **change).values()
            if item.after.probability < item.before.probability
        }
        assert moves, name
    uses = {target: item.uses for target, item in moved(bundle).items()}
    # The site explains that the measured pressure does not move the heart estimate.
    assert "systolic_bp" not in uses["cvd"]
    assert "systolic_bp" in uses["ckd"]
