import numpy as np
import pandas as pd
import pytest

from ml.pipeline.nhanes import active_in_leisure, filtration_rate, prepare, resting_pulse

NOBODY = {
    "RIDAGEYR": 50, "RIAGENDR": 2, "RIDEXPRG": np.nan, "survey_weight": 1.0, "BMXBMI": 25.0,
    "systolic_bp": 120.0, "LBDTCSI": 5.0, "LBDHDDSI": 1.4, "LBDGLUSI": np.nan, "LBXGH": 5.4,
    "BPQ020": 2, "SMQ020": 2, "SMQ040": np.nan, "MCQ300A": 2, "MCQ300C": 2, "DIQ010": 2,
    "RHQ162": np.nan, "pulse": 70.0, "LBXSATSI": 20.0, "LBXSGTSI": 20.0, "LBDSTRSI": 1.2,
    "LBXSCR": 0.7, "URDACT": 5.0, "liver_cap": 220.0,
    **{f"MCQ160{letter}": 2 for letter in "BCDEF"},
    **{question: 2 for question in ("PAQ605", "PAQ620", "PAQ635", "PAQ650", "PAQ665")},
    **{days: np.nan for days in ("PAQ610", "PAQ625", "PAQ640", "PAQ655", "PAQ670")},
    **{minutes: np.nan for minutes in ("PAD615", "PAD630", "PAD645", "PAD660", "PAD675")},
}  # fmt: skip


def person(**changes) -> pd.Series:
    return prepare(pd.DataFrame([{**NOBODY, **changes}])).iloc[0]


def test_healthy_person_has_no_disease_and_no_risk_habits():
    row = person()

    assert (row["cvd"], row["t2d"], row["ckd"], row["fld"]) == (0, 0, 0, 0)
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


@pytest.mark.parametrize(
    ("sex", "age", "creatinine", "expected"),
    [(2, 50, 0.7, 105.3), (1, 50, 0.9, 104.0), (1, 70, 1.8, 40.0), (2, 30, 0.5, 129.4)],
)
def test_filtration_rate_follows_ckd_epi_2021(sex, age, creatinine, expected):
    raw = pd.DataFrame([{"RIAGENDR": sex, "RIDAGEYR": age, "LBXSCR": creatinine}])

    assert filtration_rate(raw).iloc[0] == pytest.approx(expected, abs=0.5)


@pytest.mark.parametrize("changes", [{"LBXSCR": 2.0}, {"URDACT": 30.0}])
def test_one_sign_of_kidney_disease_is_enough(changes):
    assert person(**changes)["ckd"] == 1


def test_healthy_kidneys_need_both_tests():
    assert np.isnan(person(URDACT=np.nan)["ckd"])
    assert person(URDACT=np.nan, LBXSCR=2.0)["ckd"] == 1


def test_fatty_liver_starts_at_285_and_needs_the_examination():
    assert [person(liver_cap=cap)["fld"] for cap in (284.0, 285.0)] == [0, 1]
    assert np.isnan(person(liver_cap=np.nan)["fld"])


def test_borderline_diabetes_is_not_a_diagnosis():
    assert [person(DIQ010=answer)["diagnosed_diabetes"] for answer in (1, 2, 3)] == [1, 0, 0]
    assert np.isnan(person(DIQ010=9)["diagnosed_diabetes"])


def test_smoking_separates_current_and_former():
    current, former = person(SMQ020=1, SMQ040=2), person(SMQ020=1, SMQ040=3)

    assert (current["smoking_current"], current["smoking_former"]) == (1, 0)
    assert (former["smoking_current"], former["smoking_former"]) == (0, 1)


def test_the_family_answers_are_kept_apart():
    row = person(MCQ300C=1, MCQ300A=9)

    assert row["family_diabetes"] == 1
    assert np.isnan(row["family_heart"])


def test_diabetes_in_a_pregnancy_is_a_diagnosis_of_a_woman():
    # 3 is a borderline result; women who were never pregnant and men were not asked.
    assert [person(RHQ162=answer)["gestational_diabetes"] for answer in (1, 2, 3)] == [1, 0, 0]
    assert person()["gestational_diabetes"] == person(RIAGENDR=1)["gestational_diabetes"] == 0


def test_a_pulse_of_zero_was_not_measured():
    old = resting_pulse(pd.DataFrame({"BPXPLS": [72.0, 5e-79]}))
    new = resting_pulse(pd.DataFrame({f"BPXOPLS{i}": [70.0 + i] for i in (1, 2, 3)}))

    assert old[0] == new[0] == 72
    assert np.isnan(old[1])


def test_vigorous_minutes_count_twice():
    assert person(PAQ650=1, PAQ655=3, PAD660=25)["active"] == 1
    assert person(PAQ665=1, PAQ670=3, PAD675=25)["active"] == 0


def test_leisure_of_the_later_survey_is_counted_per_week():
    raw = pd.DataFrame(
        [
            {"PAD790Q": 5, "PAD790U": b"W", "PAD800": 30, "PAD810Q": 5e-79, "PAD810U": b""},
            {"PAD790Q": 5e-79, "PAD790U": b"", "PAD810Q": 13, "PAD810U": b"M", "PAD820": 24},
            {"PAD790Q": 5e-79, "PAD790U": b"", "PAD810Q": 9999, "PAD810U": b"", "PAD820": 60},
        ]
    )

    assert np.array_equal(active_in_leisure(raw), [1, 0, np.nan], equal_nan=True)


def test_children_pregnant_women_and_unexamined_people_are_excluded():
    people = [{"RIDAGEYR": 19}, {"RIDEXPRG": 1}, {"survey_weight": 0.0}, {}]

    assert len(prepare(pd.DataFrame([{**NOBODY, **change} for change in people]))) == 1
