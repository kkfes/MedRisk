"""The training and benchmark datasets and their frozen split."""

from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

from data.download import SOURCES, fetch, fetch_nhanes
from ml.pipeline import nhanes

SEED = 42
TEST_SIZE = 0.3
MG_DL_PER_MMOL_CHOLESTEROL = 38.67

CLEVELAND_COLUMNS = [
    "age", "sex_male", "chest_pain_type", "systolic_bp", "total_cholesterol", "glucose_high",
    "rest_ecg", "max_heart_rate", "exercise_angina", "st_depression", "st_slope", "ca", "thal",
    "num",
]  # fmt: skip
PIMA_COLUMNS = [
    "pregnancies", "glucose_2h", "diastolic_bp", "skin_thickness", "insulin_2h", "bmi",
    "pedigree", "age", "target",
]  # fmt: skip
# A zero is physiologically impossible in these columns: it encodes a missing value.
PIMA_ZERO_IS_MISSING = ["glucose_2h", "diastolic_bp", "skin_thickness", "insulin_2h", "bmi"]


def load_cleveland(path: Path) -> pd.DataFrame:
    """Target: angiographic heart disease is present (num 1-4) or absent (num 0)."""
    frame = pd.read_csv(path, header=None, names=CLEVELAND_COLUMNS, na_values="?")
    frame["target"] = (frame.pop("num") > 0).astype(int)
    frame["total_cholesterol"] = frame["total_cholesterol"] / MG_DL_PER_MMOL_CHOLESTEROL
    return frame


def load_pima(path: Path) -> pd.DataFrame:
    """Target: diabetes label of the study (WHO criteria at that time)."""
    frame = pd.read_csv(path, header=None, names=PIMA_COLUMNS)
    frame[PIMA_ZERO_IS_MISSING] = frame[PIMA_ZERO_IS_MISSING].replace(0, np.nan)
    return frame


def split(frame: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """The frozen stratified 70/30 split of the verification plan."""
    train, test = train_test_split(
        frame, test_size=TEST_SIZE, random_state=SEED, stratify=frame["target"]
    )
    if "survey_weight" in frame:
        return nhanes.examined(train), nhanes.examined(test)
    return train, test


@dataclass(frozen=True)
class Dataset:
    title: str
    load: Callable[[], pd.DataFrame]
    outcome: str
    # Predictors of the main model: the questionnaire collects them with the same meaning.
    features: tuple[str, ...]
    # Other predictor sets, reported for comparison only. An empty set means all columns.
    references: dict[str, tuple[str, ...]]
    # Subgroup name -> condition on the frame (NFR-09).
    subgroups: dict[str, Callable[[pd.DataFrame], pd.Series]]
    # The models of the service. The others are benchmarks.
    served: bool = False
    # Answers that make the served model more exact when a person has them.
    second_step: tuple[str, ...] = ()


# The direction known from medicine. A predictor is served only if the training data agree:
# in a survey treated people have lower cholesterol and pressure, which can turn the sign around,
# and the report would then tell people that high cholesterol lowers their risk.
EXPECTED_SIGN = {
    "age": 1, "sex_male": 1, "bmi": 1, "systolic_bp": 1, "total_cholesterol": 1,
    "hdl_cholesterol": -1, "hypertension": 1, "smoking_current": 1, "smoking_former": 1,
    "family_diabetes": 1, "family_heart": 1, "gestational_diabetes": 1, "pulse": 1,
    "active": -1, "diagnosed_diabetes": 1, "alt": 1, "ggt": 1, "triglycerides": 1,
}  # fmt: skip
# The questionnaire lets a person skip these. Every combination of skipped answers gets a model of
# its own, because a typical value in their place made some estimates too low.
SKIPPABLE = ("systolic_bp", "pulse", "total_cholesterol", "hdl_cholesterol")
# The second, voluntary step: values of a blood test that few people have at hand.
LIVER_TESTS = ("alt", "ggt", "triglycerides")
ALL_ANSWERS = tuple(EXPECTED_SIGN)
# A diagnosis of diabetes is a part of the diabetes outcome.
ALL_BUT_DIABETES = tuple(name for name in ALL_ANSWERS if name != "diagnosed_diabetes")
SURVEY = "NHANES 2011 to March 2020"
LIVER_SURVEY = "NHANES 2017 to March 2020"  # the only cycle with elastography
SURVEY_SUBGROUPS = {
    "female": lambda frame: frame["sex_male"] == 0,
    "male": lambda frame: frame["sex_male"] == 1,
    "age 20-39": lambda frame: frame["age"] < 40,
    "age 40-59": lambda frame: frame["age"].between(40, 59),
    "age 60+": lambda frame: frame["age"] >= 60,
}

DATASETS = {
    "cvd": Dataset(
        title=SURVEY,
        load=lambda: nhanes.load(fetch_nhanes(), "cvd"),
        outcome="ever diagnosed heart failure, coronary disease, angina, heart attack or stroke",
        features=(
            "age",
            "sex_male",
            "bmi",
            "hdl_cholesterol",
            "hypertension",
            "smoking_current",
            "smoking_former",
            "family_diabetes",
            "family_heart",
            "diagnosed_diabetes",
            "active",
        ),  # fmt: skip
        references={"age_only": ("age",), "all_answers": ALL_ANSWERS},
        subgroups=SURVEY_SUBGROUPS,
        served=True,
    ),
    # Fasting glucose is a part of the definition of the outcome, so it cannot be a predictor.
    "t2d": Dataset(
        title=SURVEY,
        load=lambda: nhanes.load(fetch_nhanes(), "t2d"),
        outcome="diagnosed diabetes, HbA1c of at least 6.5 % or fasting glucose of at least 7.0",
        features=(
            "age",
            "sex_male",
            "bmi",
            "systolic_bp",
            "hdl_cholesterol",
            "hypertension",
            "family_diabetes",
            "gestational_diabetes",
            "pulse",
            "active",
        ),  # fmt: skip
        references={"age_only": ("age",), "all_answers": ALL_BUT_DIABETES},
        subgroups=SURVEY_SUBGROUPS,
        served=True,
    ),
    # Smoking is left out of both models below: former smokers would look healthier than average.
    "ckd": Dataset(
        title=SURVEY,
        load=lambda: nhanes.load(fetch_nhanes(), "ckd"),
        outcome="eGFR below 60 ml/min/1.73 m2 or urine albumin of at least 30 mg/g, measured once",
        features=(
            "age",
            "bmi",
            "systolic_bp",
            "hdl_cholesterol",
            "hypertension",
            "active",
            "diagnosed_diabetes",
        ),  # fmt: skip
        references={"age_only": ("age",), "all_answers": ALL_ANSWERS},
        subgroups=SURVEY_SUBGROUPS,
        served=True,
    ),
    "fld": Dataset(
        title=LIVER_SURVEY,
        load=lambda: nhanes.load(fetch_nhanes(), "fld"),
        outcome="liver fat at elastography, controlled attenuation parameter of at least 285 dB/m",
        features=(
            "age",
            "sex_male",
            "bmi",
            "total_cholesterol",
            "hdl_cholesterol",
            "active",
            "diagnosed_diabetes",
        ),  # fmt: skip
        second_step=LIVER_TESTS,
        references={"age_only": ("age",), "all_answers": ALL_ANSWERS},
        subgroups=SURVEY_SUBGROUPS,
        served=True,
    ),
    "cleveland": Dataset(
        title="UCI Heart Disease, Cleveland (processed)",
        load=lambda: load_cleveland(fetch(SOURCES["cleveland"])),
        outcome="heart disease present at coronary angiography",
        features=("age", "sex_male", "systolic_bp", "total_cholesterol"),
        references={"all_study_features": ()},
        subgroups={
            "female": lambda frame: frame["sex_male"] == 0,
            "male": lambda frame: frame["sex_male"] == 1,
            "age < 55": lambda frame: frame["age"] < 55,
            "age >= 55": lambda frame: frame["age"] >= 55,
        },
    ),
    # The study glucose is a 2-hour OGTT value while the questionnaire asks for a fasting one,
    # and the pedigree function is not a yes/no family history. Neither is interchangeable.
    "pima": Dataset(
        title="Pima Indians Diabetes",
        load=lambda: load_pima(fetch(SOURCES["pima"])),
        outcome="diabetes label in the Pima study",
        features=("age", "bmi"),
        references={"all_study_features": ()},
        subgroups={
            "age < 30": lambda frame: frame["age"] < 30,
            "age >= 30": lambda frame: frame["age"] >= 30,
        },
    ),
}
