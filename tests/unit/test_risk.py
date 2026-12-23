import math

import pytest

from app.config import DEFAULT_MODEL_PATH
from app.ml.bundle import BundleError, load_bundle
from app.schemas import AssessmentInput
from app.services.risk import assess
from tests.conftest import INPUT


@pytest.fixture(scope="module")
def bundle():
    return load_bundle(DEFAULT_MODEL_PATH)


def run(bundle, **changes):
    values = {key: value for key, value in {**INPUT, **changes}.items() if value is not None}
    return assess(AssessmentInput(**values), bundle)


def risk(result, target):
    return next(item for item in result.risks if item.target == target)


def test_contributions_add_up_to_the_predicted_log_odds(bundle):
    result = run(bundle)
    signed = sum(
        factor.contribution * (1 if factor.direction == "increases" else -1)
        for factor in result.factors
        if factor.target == "cvd"
    )
    probability = risk(result, "cvd").probability

    assert bundle.models["cvd"].intercept + signed == pytest.approx(
        math.log(probability / (1 - probability)), abs=1e-3
    )


def test_probability_and_category_grow_with_age(bundle):
    order = ["low", "moderate", "high", "very_high"]
    young, old = (risk(run(bundle, age=age), "cvd") for age in (36, 76))

    assert young.probability < old.probability
    assert order.index(young.category) < order.index(old.category)


def test_full_answers_give_at_least_five_sorted_factors(bundle):
    contributions = [factor.contribution for factor in run(bundle).factors]

    assert len(contributions) >= 5
    assert contributions == sorted(contributions, reverse=True)


def test_skipped_measurement_is_imputed_and_not_shown_as_a_factor(bundle):
    result = run(bundle, systolic_bp=None)

    assert result.imputed_inputs == ["systolic_bp"]
    assert "Systolic blood pressure" not in [factor.name for factor in result.factors]


def test_answers_the_model_ignores_are_listed(bundle):
    result = run(bundle)

    assert "smoking_status" in result.unused_inputs
    assert "fasting_glucose" in result.unused_inputs
    assert not {"age", "sex", "height_cm", "weight_kg"} & set(result.unused_inputs)


def test_no_ten_year_horizon_is_claimed(bundle):
    result = run(bundle)

    assert all(item.horizon_years is None for item in result.risks)
    assert "year" not in " ".join(item.summary for item in result.risks).lower()


def test_warns_outside_the_studied_population(bundle):
    assert any("women" in text for text in risk(run(bundle, sex="male"), "t2d").warnings)
    assert not any("women" in text for text in risk(run(bundle), "t2d").warnings)
    assert any("Age" in text for text in risk(run(bundle, age=20), "cvd").warnings)


def test_warns_when_an_ignored_glucose_value_is_very_high(bundle):
    assert any("7.0" in text for text in risk(run(bundle, fasting_glucose=7.0), "t2d").warnings)
    assert not any("7.0" in text for text in risk(run(bundle), "t2d").warnings)


def test_unknown_bundle_schema_is_rejected(tmp_path):
    path = tmp_path / "model.json"
    path.write_text('{"schema_version": 2}')

    with pytest.raises(BundleError):
        load_bundle(path)


def test_factor_is_explained_against_the_study_average(bundle):
    details = {(f.target, f.name): f.detail for f in run(bundle).factors}

    assert details["t2d", "Body mass index"] == (
        "Your value of 25.7 kg/m² is below the study average of 32.6 kg/m²."
    )
    assert details["cvd", "Sex"] == "Women in the study had heart disease less often than men."
