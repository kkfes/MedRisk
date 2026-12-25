"""General recommendations next to the risk estimates (FR-16).

They follow from the answers and from published guidelines, not from the contributions of the
model: a contribution shows what the estimate depends on, and does not prove a cause. The only
use of the estimates is to name the ones to discuss with a doctor and the tests that check them.

The rules live here only. The texts belong to whoever shows them: the site
(`frontend/src/i18n/advice.ts`) and the letters. No text names a diagnosis or a medicine.

The sources of every text are in `frontend/src/sources.ts`. The limits here follow WHO
(activity, diet, tobacco, body mass index), CDC (weight, cholesterol), ESC 2024 and AHA (blood
pressure), NHS (low blood pressure, cholesterol), Healthdirect (pulse), ADA 2026 (glucose),
KDIGO 2024 (kidneys), EASL-EASD-EASO 2024 (liver), Royal College of Pathologists (urgent glucose
and ALT values).
"""

from collections.abc import Iterable

from app.schemas import AssessmentInput, Recommendation, RecommendationId, RiskSummary

RAISED = ("high", "very_high")  # above the middle of the survey

OVERWEIGHT_BMI = 25  # WHO
UNDERWEIGHT_BMI = 18.5  # WHO

LOW_PRESSURE = 90  # NHS
ELEVATED_PRESSURE = 120  # ESC 2024
HIGH_PRESSURE = 140  # ESC 2024, measured by a professional
URGENT_PRESSURE = 180  # AHA

# mmol/L on an empty stomach. The same limits as on the lab page (frontend/src/labs/tests.ts).
VERY_LOW_GLUCOSE = 2.5
LOW_GLUCOSE = 3.9
RAISED_GLUCOSE = 5.6  # ADA, prediabetes
DIABETES_RANGE_GLUCOSE = 7.0  # ADA and WHO
URGENT_GLUCOSE = 25

GLUCOSE_TEST_AGE = 35  # ADA: from this age for everybody, earlier with extra weight and a risk,
# and always after diabetes in a pregnancy
HIGH_CHOLESTEROL = 5.0  # NHS: should be 5 or below
HIGH_TRIGLYCERIDES = 1.7  # NHS
LOW_HDL = {"female": 1.2, "male": 1.0}  # NHS

# U/L, the same limits as on the lab page.
HIGH_ALT = 40
HIGH_GGT = {"female": 40, "male": 50}
URGENT_ALT = 600
# Beats per minute at rest. Healthdirect: 60 to 100, and lower in fit people.
LOW_PULSE, HIGH_PULSE = 50, 100


def recommend(answers: AssessmentInput, risks: Iterable[RiskSummary]) -> list[Recommendation]:
    raised = {risk.target for risk in risks if risk.category in RAISED}
    today = _today(answers)
    doctor = _doctor(answers)
    # Nobody whose values need a doctor reads that there is no hurry.
    if raised:
        doctor.append("raised_estimates")
    elif not today and not doctor:
        doctor.append("routine_visit")
    groups = {
        "today": today,
        "change": _change(answers),
        "tests": _tests(answers, raised),
        "doctor": doctor,
    }
    return [
        Recommendation(id=name, group=group) for group, names in groups.items() for name in names
    ]


def _bmi(answers: AssessmentInput) -> float:
    return answers.weight_kg / (answers.height_cm / 100) ** 2


def _today(answers: AssessmentInput) -> list[RecommendationId]:
    pressure, glucose = answers.systolic_bp, answers.fasting_glucose
    found: list[RecommendationId] = []
    if pressure is not None and pressure >= URGENT_PRESSURE:
        found.append("pressure_urgent")
    if glucose is not None and glucose >= URGENT_GLUCOSE:
        found.append("glucose_urgent")
    if glucose is not None and glucose <= VERY_LOW_GLUCOSE:
        found.append("glucose_very_low")
    if answers.alt is not None and answers.alt >= URGENT_ALT:
        found.append("liver_urgent")
    return found


def _change(answers: AssessmentInput) -> list[RecommendationId]:
    found: list[RecommendationId] = []
    if answers.smoking_status == "yes":
        found.append("quit_smoking")
    if answers.physical_activity_150min == "no":
        found.append("move_more")
    if _bmi(answers) >= OVERWEIGHT_BMI:
        found.append("lose_weight")
    pressure = answers.systolic_bp
    if answers.diagnosed_hypertension == "yes" or (
        pressure is not None and pressure >= ELEVATED_PRESSURE
    ):
        found.append("less_salt")
    found.append("eat_well")
    return found


def _tests(answers: AssessmentInput, raised: set[str]) -> list[RecommendationId]:
    pressure, glucose = answers.systolic_bp, answers.fasting_glucose
    cholesterol, hdl = answers.total_cholesterol, answers.hdl_cholesterol
    hypertension = answers.diagnosed_hypertension == "yes"
    diabetes = answers.diagnosed_diabetes == "yes"
    found: list[RecommendationId] = []

    if pressure is None:
        found.append("measure_pressure")

    if diabetes:
        found.append("diabetes_checks")
    elif glucose is None:
        extra_risk = (
            hypertension
            or "yes" in (answers.family_diabetes, answers.family_history)
            or answers.physical_activity_150min == "no"
        )
        if (
            answers.age >= GLUCOSE_TEST_AGE
            or answers.gestational_diabetes == "yes"
            or (_bmi(answers) >= OVERWEIGHT_BMI and extra_risk)
            or "t2d" in raised
        ):
            found.append("check_glucose")
    elif RAISED_GLUCOSE <= glucose < DIABETES_RANGE_GLUCOSE:
        found.append("glucose_raised")

    if (
        (cholesterol is not None and cholesterol > HIGH_CHOLESTEROL)
        or (hdl is not None and hdl < LOW_HDL[answers.sex])
        or (answers.triglycerides is not None and answers.triglycerides > HIGH_TRIGLYCERIDES)
    ):
        found.append("lipids_outside")
    elif cholesterol is None:
        found.append("check_lipids")

    high_pressure = pressure is not None and pressure >= HIGH_PRESSURE
    if hypertension or diabetes or high_pressure or "ckd" in raised:
        found.append("check_kidneys")
    if not _liver_outside(answers) and (diabetes or "fld" in raised):
        found.append("check_liver")
    return found


def _liver_outside(answers: AssessmentInput) -> bool:
    return (answers.alt is not None and answers.alt > HIGH_ALT) or (
        answers.ggt is not None and answers.ggt > HIGH_GGT[answers.sex]
    )


def _doctor(answers: AssessmentInput) -> list[RecommendationId]:
    pressure, glucose = answers.systolic_bp, answers.fasting_glucose
    found: list[RecommendationId] = []
    if pressure is not None:
        if HIGH_PRESSURE <= pressure < URGENT_PRESSURE:
            found.append("pressure_high")
        elif pressure < LOW_PRESSURE:
            found.append("pressure_low")
    if answers.pulse is not None and not LOW_PULSE <= answers.pulse <= HIGH_PULSE:
        found.append("pulse_outside")
    if glucose is not None:
        if DIABETES_RANGE_GLUCOSE <= glucose < URGENT_GLUCOSE:
            found.append("glucose_high")
        elif VERY_LOW_GLUCOSE < glucose < LOW_GLUCOSE:
            found.append("glucose_low")
    # An urgent value has its own advice in the group "today".
    if _liver_outside(answers) and "liver_urgent" not in _today(answers):
        found.append("liver_outside")
    if _bmi(answers) < UNDERWEIGHT_BMI:
        found.append("underweight")
    return found
