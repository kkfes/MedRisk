import json

import pandas as pd
import pytest

from ml.pipeline.datasets import DATASETS, EXPECTED_SIGN, load_cleveland, load_pima, split
from ml.train.baseline import ROOT

CLEVELAND_ROWS = """\
63.0,1.0,1.0,145.0,233.0,1.0,2.0,150.0,0.0,2.3,3.0,0.0,6.0,0
67.0,1.0,4.0,160.0,286.0,0.0,2.0,108.0,1.0,1.5,2.0,?,3.0,2
"""
PIMA_ROWS = """\
6,148,72,35,0,33.6,0.627,50,1
1,0,66,29,0,0,0.351,31,0
"""


def test_cleveland_target_is_presence_of_disease(tmp_path):
    path = tmp_path / "cleveland.data"
    path.write_text(CLEVELAND_ROWS)

    frame = load_cleveland(path)

    assert frame["target"].tolist() == [0, 1]
    assert pd.isna(frame.loc[1, "ca"])


def test_cleveland_cholesterol_is_converted_to_mmol(tmp_path):
    path = tmp_path / "cleveland.data"
    path.write_text(CLEVELAND_ROWS)

    assert load_cleveland(path).loc[0, "total_cholesterol"] == pytest.approx(6.025, abs=0.001)


def test_pima_zero_codes_become_missing_but_zero_pregnancies_stay(tmp_path):
    path = tmp_path / "pima.csv"
    path.write_text(PIMA_ROWS.replace("1,0,66", "0,0,66"))

    frame = load_pima(path)

    assert pd.isna(frame.loc[1, "glucose_2h"])
    assert pd.isna(frame.loc[1, "bmi"])
    assert frame.loc[1, "pregnancies"] == 0


def test_split_is_reproducible_stratified_and_disjoint():
    frame = pd.DataFrame({"x": range(100), "target": [0] * 60 + [1] * 40})

    train, test = split(frame)
    train_again, test_again = split(frame)

    assert (len(train), len(test)) == (70, 30)
    assert set(train.index).isdisjoint(test.index)
    assert test["target"].sum() == 12
    assert train.index.equals(train_again.index) and test.index.equals(test_again.index)


def test_people_who_were_only_interviewed_leave_both_parts_after_the_split():
    frame = pd.DataFrame({"target": [0, 1] * 50, "survey_weight": [1.0] * 80 + [1e-79] * 20})

    train, test = split(frame)
    full_train, full_test = split(frame.drop(columns="survey_weight"))

    assert len(train) + len(test) == 80
    assert set(train.index) < set(full_train.index) and set(test.index) < set(full_test.index)


def test_served_models_use_only_predictors_with_a_known_direction():
    served = [dataset for dataset in DATASETS.values() if dataset.served]

    assert len(served) == 4
    for dataset in served:
        assert set(dataset.features) <= set(EXPECTED_SIGN)


def test_served_coefficients_have_the_medically_expected_sign():
    bundle = json.loads((ROOT / "models" / "risk_model.json").read_text())

    for model in bundle["models"].values():
        assert all(any(feature["slopes"]) for feature in model["variants"][0]["features"])
        for feature in (item for variant in model["variants"] for item in variant["features"]):
            directed = [slope * EXPECTED_SIGN[feature["name"]] for slope in feature["slopes"]]
            assert min(directed) >= 0, feature["name"]
