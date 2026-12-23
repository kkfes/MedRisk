"""Loading, cleaning and splitting of the two training datasets."""

from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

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
    return train, test


@dataclass(frozen=True)
class Dataset:
    title: str
    load: Callable[[Path], pd.DataFrame]
    outcome: str
    # Predictors that the questionnaire really collects with the same meaning.
    served_features: tuple[str, ...]
    # Subgroup name -> condition on the frame (NFR-09).
    subgroups: dict[str, Callable[[pd.DataFrame], pd.Series]]


DATASETS = {
    "cvd": Dataset(
        title="UCI Heart Disease, Cleveland (processed)",
        load=load_cleveland,
        outcome="heart disease present at coronary angiography",
        # High fasting glucose is available too, but in this referral sample its coefficient is
        # negative: the report would tell people that high glucose lowers their risk.
        served_features=("age", "sex_male", "systolic_bp", "total_cholesterol"),
        subgroups={
            "female": lambda frame: frame["sex_male"] == 0,
            "male": lambda frame: frame["sex_male"] == 1,
            "age < 55": lambda frame: frame["age"] < 55,
            "age >= 55": lambda frame: frame["age"] >= 55,
        },
    ),
    # The study glucose is a 2-hour OGTT value while the questionnaire asks for a fasting one,
    # and the pedigree function is not a yes/no family history. Neither is interchangeable.
    "t2d": Dataset(
        title="Pima Indians Diabetes",
        load=load_pima,
        outcome="diabetes label in the Pima study",
        served_features=("age", "bmi"),
        subgroups={
            "age < 30": lambda frame: frame["age"] < 30,
            "age >= 30": lambda frame: frame["age"] >= 30,
        },
    ),
}
