import numpy as np
import pandas as pd
import pytest
import shap

from ml.evaluate.metrics import paired_auc_difference
from ml.train.baseline import export_model, fit
from ml.train.candidate import build_candidate, choose_served


def test_candidate_risk_never_falls_when_a_risk_factor_rises():
    rng = np.random.default_rng(0)
    frame = pd.DataFrame({"age": rng.uniform(20, 80, 400), "bmi": rng.uniform(18, 45, 400)})
    target = (rng.uniform(size=400) < 0.5).astype(int)  # pure noise invites wrong steps
    model = build_candidate(n_estimators=50, num_leaves=4).fit(frame, target)

    ages = pd.DataFrame({"age": np.linspace(20, 80, 200), "bmi": 30.0})

    assert (np.diff(model.predict_proba(ages)[:, 1]) >= -1e-12).all()


def test_paired_difference_is_positive_for_a_better_model():
    target = np.array([0, 1] * 50)
    good = target * 0.6 + np.linspace(0, 0.3, 100)
    bad = np.linspace(0.3, 0, 100)

    difference, (low, high) = paired_auc_difference(target, good, bad, repetitions=50)

    assert difference > 0
    assert low <= difference <= high


@pytest.mark.parametrize(
    ("baseline", "candidate", "expected"),
    [(0.72, 0.75, "lightgbm"), (0.72, 0.72, "logistic_regression")],
)
def test_the_simpler_model_is_kept_without_a_clear_gain(baseline, candidate, expected):
    assert choose_served(baseline, candidate) == expected


def test_served_contributions_equal_the_shap_library():
    rng = np.random.default_rng(0)
    frame = pd.DataFrame({"age": rng.uniform(30, 70, 200), "bmi": rng.uniform(18, 40, 200)})
    frame["target"] = (rng.uniform(size=200) < 0.5).astype(int)
    features = ["age", "bmi"]
    pipeline = fit(frame, features)
    scaled = pipeline[:-1].transform(frame[features])
    explainer = shap.LinearExplainer(pipeline["model"], shap.maskers.Independent(scaled, 200))

    exported = export_model(pipeline, frame, features)["features"]
    ours = [f["coefficient"] * (frame.loc[0, f["name"]] - f["mean"]) / f["scale"] for f in exported]

    assert ours == pytest.approx(explainer.shap_values(scaled[:1])[0], abs=1e-6)
