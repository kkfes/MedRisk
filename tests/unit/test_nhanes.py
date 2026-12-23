import numpy as np
import pandas as pd
import pytest

from ml.pipeline.nhanes import prepare

NOBODY = {
    "RIDAGEYR": 50, "RIAGENDR": 2, "RIDEXPRG": np.nan, "survey_weight": 1.0, "BMXBMI": 25.0,
    "systolic_bp": 120.0, "LBDTCSI": 5.0, "LBDHDDSI": 1.4, "LBDGLUSI": np.nan, "LBXGH": 5.4,
    "BPQ020": 2, "SMQ020": 2, "SMQ040": np.nan, "MCQ300A": 2, "MCQ300C": 2, "DIQ010": 2,
    **{f"MCQ160{letter}": 2 for letter in "BCDEF"},
    **{question: 2 for question in ("PAQ605", "PAQ620", "PAQ635", "PAQ650", "PAQ665")},
    **{days: np.nan for days in ("PAQ610", "PAQ625", "PAQ640", "PAQ655", "PAQ670")},
    **{minutes: np.nan for minutes in ("PAD615", "PAD630", "PAD645", "PAD660", "PAD675")},
}  # fmt: skip


def person(**changes) -> pd.Series:
    return prepare(pd.DataFrame([{**NOBODY, **changes}])).iloc[0]


def test_healthy_person_has_no_disease_and_no_risk_habits():
    row = person()

    assert (row["cvd"], row["t2d"]) == (0, 0)
    assert (row["smoking_current"], row["smoking_former"], row["active"]) == (0, 0, 0)


@pytest.mark.parametrize("question", [f"MCQ160{letter}" for letter in "BCDEF"])
def test_any_reported_heart_disease_or_stroke_counts(question):
    assert person(**{question: 1})["cvd"] == 1


def test_unknown_answer_does_not_mean_healthy():
    assert np.isnan(person(MCQ160C=9)["cvd"])
    assert np.isnan(person(BPQ020=9)["hypertension"])


@pytest.mark.parametrize("changes", [{"DIQ010": 1}, {"LBXGH": 6.5}, {"LBDGLUSI": 7.0}])
def test_diabetes_is_a_diagnosis_or_a_laboratory_value(changes):
    assert person(**changes)["t2d"] == 1


def test_undiagnosed_person_without_laboratory_value_is_unknown():
    assert np.isnan(person(LBXGH=np.nan)["t2d"])


def test_smoking_separates_current_and_former():
    current, former = person(SMQ020=1, SMQ040=2), person(SMQ020=1, SMQ040=3)

    assert (current["smoking_current"], current["smoking_former"]) == (1, 0)
    assert (former["smoking_current"], former["smoking_former"]) == (0, 1)


def test_family_history_is_heart_disease_or_diabetes():
    assert person(MCQ300C=1, MCQ300A=9)["family_history"] == 1
    assert np.isnan(person(MCQ300A=9)["family_history"])


def test_vigorous_minutes_count_twice():
    assert person(PAQ650=1, PAQ655=3, PAD660=25)["active"] == 1
    assert person(PAQ665=1, PAQ670=3, PAD675=25)["active"] == 0


def test_children_pregnant_women_and_unexamined_people_are_excluded():
    people = [{"RIDAGEYR": 19}, {"RIDEXPRG": 1}, {"survey_weight": 0.0}, {}]

    assert len(prepare(pd.DataFrame([{**NOBODY, **change} for change in people]))) == 1
