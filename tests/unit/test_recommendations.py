import re
from typing import get_args

import pytest

from app.config import ROOT
from app.schemas import AssessmentInput, RecommendationId, RiskSummary
from app.services.letters import RECOMMENDATIONS
from app.services.recommendations import recommend

HEALTHY = {
    "age": 30, "sex": "female", "height_cm": 165, "weight_kg": 60, "systolic_bp": 112,
    "total_cholesterol": 4.5, "hdl_cholesterol": 1.5, "fasting_glucose": 5.0,
    "smoking_status": "no", "physical_activity_150min": "yes", "diagnosed_hypertension": "no",
    "diagnosed_diabetes": "no", "family_diabetes": "no", "family_heart": "no",
}  # fmt: skip
SITE_FILES = {"en": "advice.ts", "ru": "advice.ru.ts", "kk": "advice.kk.ts"}
SITE_TEXTS = [ROOT / "frontend/src/i18n" / name for name in SITE_FILES.values()]


def advice(raised=(), **changes) -> dict[str, list[str]]:
    values = {key: value for key, value in {**HEALTHY, **changes}.items() if value is not None}
    risks = [
        RiskSummary(target=target, probability=0.2, category="high" if target in raised else "low")
        for target in ("cvd", "t2d", "ckd", "fld")
    ]
    found: dict[str, list[str]] = {"today": [], "change": [], "tests": [], "doctor": []}
    for item in recommend(AssessmentInput(**values), risks):
        found[item.group].append(item.id)
    return found


def test_a_healthy_person_gets_only_the_advice_for_everybody():
    assert advice() == {
        "today": [], "change": ["eat_well"], "tests": [], "doctor": ["routine_visit"],
    }  # fmt: skip


@pytest.mark.parametrize(
    ("changes", "group", "expected"),
    [
        ({"smoking_status": "yes"}, "change", "quit_smoking"),
        ({"physical_activity_150min": "no"}, "change", "move_more"),
        ({"height_cm": 200, "weight_kg": 100}, "change", "lose_weight"),
        ({"systolic_bp": 120}, "change", "less_salt"),
        ({"diagnosed_hypertension": "yes"}, "change", "less_salt"),
        ({"systolic_bp": None}, "tests", "measure_pressure"),
        ({"fasting_glucose": 5.6}, "tests", "glucose_raised"),
        ({"fasting_glucose": None, "age": 35}, "tests", "check_glucose"),
        ({"fasting_glucose": None, "weight_kg": 80, "family_diabetes": "yes"}, "tests",
         "check_glucose"),
        ({"fasting_glucose": None, "gestational_diabetes": "yes"}, "tests", "check_glucose"),
        ({"triglycerides": 1.8}, "tests", "lipids_outside"),
        ({"alt": 41}, "doctor", "liver_outside"),
        ({"ggt": 41}, "doctor", "liver_outside"),
        ({"alt": 600}, "today", "liver_urgent"),
        ({"pulse": 101}, "doctor", "pulse_outside"),
        ({"pulse": 49}, "doctor", "pulse_outside"),
        ({"diagnosed_diabetes": "yes"}, "tests", "diabetes_checks"),
        ({"total_cholesterol": None}, "tests", "check_lipids"),
        ({"total_cholesterol": 5.1}, "tests", "lipids_outside"),
        ({"hdl_cholesterol": 1.1}, "tests", "lipids_outside"),
        ({"diagnosed_hypertension": "yes"}, "tests", "check_kidneys"),
        ({"raised": ["ckd"]}, "tests", "check_kidneys"),
        ({"raised": ["fld"]}, "tests", "check_liver"),
        ({"systolic_bp": 140}, "doctor", "pressure_high"),
        ({"systolic_bp": 89}, "doctor", "pressure_low"),
        ({"fasting_glucose": 7.0}, "doctor", "glucose_high"),
        ({"fasting_glucose": 3.8}, "doctor", "glucose_low"),
        ({"weight_kg": 50}, "doctor", "underweight"),
        ({"raised": ["cvd"]}, "doctor", "raised_estimates"),
        ({"systolic_bp": 180}, "today", "pressure_urgent"),
        ({"fasting_glucose": 25}, "today", "glucose_urgent"),
        ({"fasting_glucose": 2.5}, "today", "glucose_very_low"),
    ],
)  # fmt: skip
def test_an_answer_leads_to_its_advice(changes, group, expected):
    assert expected in advice(**changes)[group]


@pytest.mark.parametrize(
    ("changes", "absent"),
    [
        ({"smoking_status": "former"}, "quit_smoking"),
        ({"systolic_bp": 119}, "less_salt"),
        ({"systolic_bp": 139}, "pressure_high"),
        ({"fasting_glucose": None}, "check_glucose"),
        ({"fasting_glucose": None, "weight_kg": 80}, "check_glucose"),
        ({"hdl_cholesterol": 1.1, "sex": "male"}, "lipids_outside"),
        ({"total_cholesterol": None, "hdl_cholesterol": 1.1}, "check_lipids"),
        ({"diagnosed_diabetes": "yes", "fasting_glucose": 6.0}, "glucose_raised"),
        ({"weight_kg": 50}, "lose_weight"),
        ({"ggt": 41, "sex": "male"}, "liver_outside"),
        ({"alt": 600}, "liver_outside"),
        ({"alt": 41, "raised": ["fld"]}, "check_liver"),
        ({"pulse": 100}, "pulse_outside"),
    ],
)  # fmt: skip
def test_advice_that_does_not_fit_is_left_out(changes, absent):
    assert absent not in sum(advice(**changes).values(), [])


@pytest.mark.parametrize(
    "changes",
    [{"systolic_bp": 180}, {"systolic_bp": 150}, {"fasting_glucose": 25}, {"raised": ["fld"]}],
)
def test_nobody_with_a_reason_to_see_a_doctor_is_told_to_wait(changes):
    assert "routine_visit" not in advice(**changes)["doctor"]


def test_an_urgent_value_is_not_also_shown_as_a_matter_of_weeks():
    assert "pressure_high" not in advice(systolic_bp=200)["doctor"]
    assert "glucose_high" not in advice(fasting_glucose=30)["doctor"]


def test_every_recommendation_has_its_texts_on_the_site_and_in_the_letters():
    names = set(get_args(RecommendationId))
    for path in SITE_TEXTS:
        text = path.read_text(encoding="utf-8")
        for part in ("title", "text"):
            assert set(re.findall(rf"'advice\.(\w+)\.{part}':", text)) == names
    for path, language in zip(SITE_TEXTS, SITE_FILES, strict=True):
        assert RECOMMENDATIONS[language].keys() == names
        titles = dict(re.findall(r"'advice\.(\w+)\.title': '(.+)',", path.read_text("utf-8")))
        assert titles == RECOMMENDATIONS[language]
