import numpy as np
import pandas as pd
import pytest

from ml.evaluate.metrics import calibration_line, evaluate
from ml.train.baseline import category_thresholds, export_model, fit


@pytest.fixture
def frame() -> pd.DataFrame:
    rng = np.random.default_rng(0)
    age = rng.uniform(30, 70, 300)
    bmi = rng.uniform(18, 40, 300)
    logit = 0.08 * (age - 50) + 0.15 * (bmi - 29)
    target = (rng.uniform(size=300) < 1 / (1 + np.exp(-logit))).astype(int)
    result = pd.DataFrame({"age": age, "bmi": bmi, "target": target})
    result.loc[:9, "bmi"] = np.nan
    return result


def test_exported_numbers_reproduce_the_pipeline_prediction(frame):
    features = ["age", "bmi"]
    pipeline = fit(frame, features)
    model = export_model(pipeline, frame, features)

    z = model["intercept"]
    row = frame.iloc[0]  # its BMI is missing, so the median must be used
    for feature in model["features"]:
        value = row[feature["name"]]
        value = feature["median"] if pd.isna(value) else value
        z += feature["coefficient"] * (value - feature["mean"]) / feature["scale"]

    expected = pipeline.predict_proba(frame[features].iloc[[0]])[0, 1]
    assert 1 / (1 + np.exp(-z)) == pytest.approx(expected)


def test_category_thresholds_are_increasing_probabilities(frame):
    thresholds = category_thresholds(frame, ["age", "bmi"])

    assert len(thresholds) == 3
    assert 0 < thresholds[0] < thresholds[1] < thresholds[2] < 1


def test_calibration_line_of_true_probabilities_is_close_to_ideal():
    rng = np.random.default_rng(1)
    probability = rng.uniform(0.05, 0.95, 20000)
    target = (rng.uniform(size=20000) < probability).astype(int)

    slope, intercept = calibration_line(target, probability)

    assert slope == pytest.approx(1, abs=0.06)
    assert intercept == pytest.approx(0, abs=0.06)


def test_evaluate_reports_counts_interval_and_reference(frame):
    pipeline = fit(frame, ["age", "bmi"])
    probability = pipeline.predict_proba(frame[["age", "bmi"]])[:, 1]

    report = evaluate(frame["target"].to_numpy(), probability, 0.5, prevalence=0.5, repetitions=50)

    assert report["n"] == 300
    assert report["events"] == int(frame["target"].sum())
    low, high = report["roc_auc_ci95"]
    assert low < report["roc_auc"] < high
    assert report["brier"] < report["brier_prevalence_reference"]
