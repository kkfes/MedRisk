import numpy as np
import pandas as pd
import pytest
import shap

from app.ml.bundle import RiskModel, Variant
from ml.train.curves import CurvedLogisticRegression, answered_sets, export_model, pieces

FEATURES = ["age", "bmi", "active"]


@pytest.fixture(scope="module")
def frame() -> pd.DataFrame:
    rng = np.random.default_rng(0)
    age, bmi = rng.uniform(20, 80, 3000), rng.uniform(18, 40, 3000)
    active = rng.integers(0, 2, 3000).astype(float)
    logit = 0.15 * np.maximum(0, age - 60) + 0.1 * (bmi - 29) - 0.5 * active - 1
    target = (rng.uniform(size=3000) < 1 / (1 + np.exp(-logit))).astype(int)
    result = pd.DataFrame({"age": age, "bmi": bmi, "active": active, "target": target})
    result.loc[:99, "bmi"] = np.nan
    return result


@pytest.fixture(scope="module")
def model(frame):
    return CurvedLogisticRegression().fit(frame[FEATURES], frame["target"])


@pytest.fixture(scope="module")
def served(model, frame) -> RiskModel:
    """The model as the server reads it."""
    return RiskModel(
        algorithm="curved_logistic_regression", dataset="", outcome="", horizon_years=None,
        category_thresholds=(0.1, 0.2, 0.3), metrics={}, variants=[export_model(model, frame)],
    )  # fmt: skip


def contributions(served: RiskModel, row: pd.Series) -> dict[str, float]:
    return served.variants[0].contributions({k: None if pd.isna(v) else v for k, v in row.items()})


def test_pieces_add_up_to_the_value():
    values = np.array([-5.0, 10.0, 15.0, 99.0])

    assert pieces(values, [10.0, 20.0]).sum(axis=1) == pytest.approx(values)


def test_server_reproduces_the_training_prediction_also_for_a_skipped_answer(model, served, frame):
    for row_number in (0, 1500, 2999):
        row = frame.loc[row_number, FEATURES]
        logit = served.variants[0].intercept + sum(contributions(served, row).values())
        expected = model.predict_proba(frame.loc[[row_number], FEATURES])[0, 1]
        assert 1 / (1 + np.exp(-logit)) == pytest.approx(expected)


def test_served_contributions_equal_the_shap_library(model, served, frame):
    columns = model.transform(frame[FEATURES])
    explainer = shap.LinearExplainer(
        (model.coef_, model.intercept_), shap.maskers.Independent(columns, len(columns))
    )
    by_piece = explainer.shap_values(columns[[5]])[0]

    expected = [by_piece[:3].sum(), by_piece[3:6].sum(), by_piece[6]]
    assert list(contributions(served, frame.loc[5, FEATURES]).values()) == pytest.approx(
        expected, abs=1e-6
    )


def test_a_laboratory_value_works_by_its_logarithm_and_is_exported_in_its_unit(frame):
    rng = np.random.default_rng(2)
    train = frame.assign(alt=np.exp(rng.normal(3, 0.5, len(frame))))
    model = CurvedLogisticRegression().fit(train[["age", "alt"]], train["target"])
    variant = Variant(**export_model(model, train))
    _, alt = variant.features

    assert alt.median == pytest.approx(train["alt"].median(), rel=0.01)
    for row_number in (0, 1500):
        row = train.loc[row_number, ["age", "alt"]]
        logit = variant.intercept + sum(variant.contributions(row.to_dict()).values())
        expected = model.predict_proba(train.loc[[row_number], ["age", "alt"]])[0, 1]
        assert 1 / (1 + np.exp(-logit)) == pytest.approx(expected)


def test_every_combination_of_skipped_answers_gets_a_model():
    assert answered_sets(["age", "pulse", "alt"]) == [
        ["age", "pulse", "alt"], ["age", "alt"], ["age", "pulse"], ["age"],
    ]  # fmt: skip


def test_a_change_of_the_slope_is_found(model):
    young, _, old = model.slopes()["age"]

    assert old > 0.08 > 4 * young


def test_no_piece_points_against_medical_knowledge():
    rng = np.random.default_rng(1)
    age = rng.uniform(20, 80, 1000)
    healthier_with_age = (rng.uniform(size=1000) < 1 / (1 + np.exp(0.1 * (age - 50)))).astype(int)

    model = CurvedLogisticRegression().fit(pd.DataFrame({"age": age}), healthier_with_age)

    assert model.slopes()["age"] == [0, 0, 0]


def test_people_without_weight_do_not_influence_the_slopes(frame):
    train = frame.dropna()
    flipped = train.assign(target=1 - train["target"])
    weight = np.r_[np.ones(len(train)), np.zeros(len(train))]

    alone = CurvedLogisticRegression().fit(train[FEATURES], train["target"])
    both = pd.concat([train, flipped])
    mixed = CurvedLogisticRegression().fit(both[FEATURES], both["target"], weight)

    assert mixed.coef_ == pytest.approx(alone.coef_, abs=0.005)
