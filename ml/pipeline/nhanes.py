"""NHANES 2011 to March 2020: the survey answers expressed in the terms of the questionnaire.

The cycle 2021-2023 is prepared in the same way, but only to check the finished models.
"""

from pathlib import Path

import numpy as np
import pandas as pd

CYCLES = ("G", "H", "I", "P")  # 2011-2012, 2013-2014, 2015-2016, 2017-March 2020
LATER_CYCLE = "L"  # August 2021-August 2023, never used for training or for a choice
FILES = ("DEMO", "BMX", "TCHOL", "HDL", "GLU", "GHB", "MCQ", "DIQ", "BPQ", "SMQ", "PAQ",
         "BIOPRO", "ALB_CR", "RHQ")  # fmt: skip
OUTCOMES = ("cvd", "t2d", "ckd", "fld")
CARDIOVASCULAR = ["MCQ160B", "MCQ160C", "MCQ160D", "MCQ160E", "MCQ160F"]
# Question, days per week, minutes per day, and the WHO weight: a vigorous minute counts twice.
ACTIVITIES = (
    ("PAQ605", "PAQ610", "PAD615", 2),  # vigorous work
    ("PAQ620", "PAQ625", "PAD630", 1),  # moderate work
    ("PAQ635", "PAQ640", "PAD645", 1),  # walking or cycling to places
    ("PAQ650", "PAQ655", "PAD660", 2),  # vigorous recreation
    ("PAQ665", "PAQ670", "PAD675", 1),  # moderate recreation
)
# The later cycle asks about leisure only: times, unit of time, minutes, and the same weight.
LATER_ACTIVITIES = (("PAD790Q", "PAD790U", "PAD800", 1), ("PAD810Q", "PAD810U", "PAD820", 2))
TIMES_PER_WEEK = {b"D": 7, b"W": 1, b"M": 12 / 52, b"Y": 1 / 52}
# The family history and diabetes in a pregnancy.
NOT_ASKED_LATER = ("MCQ300A", "MCQ300C", "RHQ162")
SURVEY_YEARS = 9.2
FATTY_LIVER_CAP = 285  # dB/m, ultrasound attenuation of the liver (Siddiqui et al., 2019)


def load_cycle(directory: Path, cycle: str) -> pd.DataFrame:
    prepandemic = cycle == "P"

    def read(name: str) -> pd.DataFrame:
        filename = f"P_{name}.xpt" if prepandemic else f"{name}_{cycle}.xpt"
        return pd.read_sas(directory / filename).set_index("SEQN")

    frame = read(FILES[0])
    for name in FILES[1:]:
        table = read(name)
        frame = frame.join(table[table.columns.difference(frame.columns)])
    later = cycle == LATER_CYCLE
    if later:
        frame["active"] = active_in_leisure(frame)
        frame[list(NOT_ASKED_LATER)] = np.nan
    # The liver is examined by elastography since 2017.
    if prepandemic or later:
        liver = read("LUX")
        # 1 = a complete examination; the values of a partial one are not reliable.
        frame["liver_cap"] = liver["LUXCAPM"].where(liver["LUAXSTAT"] == 1)
    else:
        frame["liver_cap"] = np.nan
    # Since 2017 the pressure is measured by another device and stored under other names.
    pressure, prefix = (read("BPXO"), "BPXOSY") if prepandemic or later else (read("BPX"), "BPXSY")
    frame["systolic_bp"] = pressure[[f"{prefix}{i}" for i in (1, 2, 3)]].mean(axis=1)
    frame["pulse"] = resting_pulse(pressure)
    weight, years = ("WTMECPRP", 3.2) if prepandemic else ("WTMEC2YR", 2)
    frame["survey_weight"] = frame[weight] * years / SURVEY_YEARS
    return frame


def resting_pulse(pressure: pd.DataFrame) -> pd.Series:
    """Beats per minute, measured together with the pressure.

    A zero means "not measured", and the SAS files store it as a tiny number.
    """
    if "BPXPLS" in pressure:
        return pressure["BPXPLS"].where(pressure["BPXPLS"] >= 1)
    return pressure[["BPXOPLS1", "BPXOPLS2", "BPXOPLS3"]].mean(axis=1)


def yes(answers: pd.Series) -> pd.Series:
    """1 = yes, 2 = no; refused, do not know and empty are missing."""
    return answers.map({1: 1.0, 2: 0.0})


def any_yes(answers: pd.DataFrame) -> np.ndarray:
    """One yes is enough, but a no needs every answer to be a no."""
    known = answers.apply(yes)
    return np.where((known == 1).any(axis=1), 1.0, np.where((known == 0).all(axis=1), 0.0, np.nan))


def gestational_diabetes(raw: pd.DataFrame) -> np.ndarray:
    """A doctor has found diabetes in a pregnancy. Borderline is not a diagnosis.

    Only women who have been pregnant were asked, so for everybody else the answer is no.
    """
    return ((raw["RIAGENDR"] == 2) & (raw["RHQ162"] == 1)).astype(float).to_numpy()


def active_150_minutes(raw: pd.DataFrame) -> np.ndarray:
    total = np.zeros(len(raw))
    for question, days, minutes, weight in ACTIVITIES:
        plausible = (raw[question] == 1) & (raw[days] <= 7) & (raw[minutes] <= 1440)
        total += weight * np.where(
            raw[question] == 2,
            0.0,
            np.where(plausible, raw[days] * raw[minutes], np.nan),
        )
    return np.where(np.isnan(total), np.nan, (total >= 150).astype(float))


def active_in_leisure(raw: pd.DataFrame) -> np.ndarray:
    total = np.zeros(len(raw))
    for times, unit, minutes, weight in LATER_ACTIVITIES:
        # 7777 and 9999 mean refused and do not know.
        known = (raw[times] < 7777) & (raw[minutes] < 7777)
        weekly = raw[times] * raw[unit].map(TIMES_PER_WEEK) * raw[minutes]
        # SAS files store a zero as a tiny number.
        total += weight * np.where(raw[times] < 1e-9, 0.0, np.where(known, weekly, np.nan))
    return np.where(np.isnan(total), np.nan, (total >= 150).astype(float))


def filtration_rate(raw: pd.DataFrame) -> pd.Series:
    """eGFR in ml/min/1.73 m² from serum creatinine in mg/dL (CKD-EPI 2021, without race)."""
    female = raw["RIAGENDR"] == 2
    ratio = raw["LBXSCR"] / np.where(female, 0.7, 0.9)
    return (
        142
        * ratio.clip(upper=1) ** np.where(female, -0.241, -0.302)
        * ratio.clip(lower=1) ** -1.200
        * 0.9938 ** raw["RIDAGEYR"]
        * np.where(female, 1.012, 1)
    )


def kidney_disease(raw: pd.DataFrame) -> np.ndarray:
    """A KDIGO sign of kidney disease: a low filtration rate or albumin in the urine.

    The survey measured once, while the diagnosis needs the sign for three months.
    """
    rate, albumin = filtration_rate(raw), raw["URDACT"]
    known = rate.notna() & albumin.notna()
    return np.where((rate < 60) | (albumin >= 30), 1.0, np.where(known, 0.0, np.nan))


def prepare(raw: pd.DataFrame) -> pd.DataFrame:
    """Adults from 20 years who are not pregnant, with every outcome. See also `examined`."""
    raw = raw[(raw["RIDAGEYR"] >= 20) & (raw["RIDEXPRG"] != 1) & (raw["survey_weight"] > 0)]
    smoked = yes(raw["SMQ020"])
    now = raw["SMQ040"].map({1: 1.0, 2: 1.0, 3: 0.0})
    laboratory = (raw["LBXGH"] >= 6.5) | (raw["LBDGLUSI"] >= 7.0)
    no_diagnosis = raw["DIQ010"].isin([2, 3])
    return pd.DataFrame(
        {
            "age": raw["RIDAGEYR"].astype(float),
            "sex_male": (raw["RIAGENDR"] == 1).astype(float),
            "bmi": raw["BMXBMI"],
            "systolic_bp": raw["systolic_bp"],
            "total_cholesterol": raw["LBDTCSI"],
            "hdl_cholesterol": raw["LBDHDDSI"],
            "fasting_glucose": raw["LBDGLUSI"],
            "hypertension": yes(raw["BPQ020"]),
            "smoking_current": np.where(smoked == 0, 0.0, np.where(smoked == 1, now, np.nan)),
            "smoking_former": np.where(smoked == 0, 0.0, np.where(smoked == 1, 1 - now, np.nan)),
            "family_diabetes": yes(raw["MCQ300C"]),
            # A heart attack or angina before the age of 50.
            "family_heart": yes(raw["MCQ300A"]),
            # Borderline diabetes is not a diagnosis.
            "diagnosed_diabetes": raw["DIQ010"].map({1: 1.0, 2: 0.0, 3: 0.0}),
            "gestational_diabetes": gestational_diabetes(raw),
            "pulse": raw["pulse"],
            "alt": raw["LBXSATSI"],
            "ggt": raw["LBXSGTSI"],
            "triglycerides": raw["LBDSTRSI"],
            "active": raw["active"] if "active" in raw else active_150_minutes(raw),
            "survey_weight": raw["survey_weight"],
            "cvd": any_yes(raw[CARDIOVASCULAR]),
            "t2d": np.where(
                (raw["DIQ010"] == 1) | laboratory,
                1.0,
                np.where(no_diagnosis & raw["LBXGH"].notna(), 0.0, np.nan),
            ),
            "ckd": kidney_disease(raw),
            "fld": np.where(
                raw["liver_cap"].notna(),
                (raw["liver_cap"] >= FATTY_LIVER_CAP).astype(float),
                np.nan,
            ),
        }
    ).reset_index(drop=True)


def examined(frame: pd.DataFrame) -> pd.DataFrame:
    """Without the people who were interviewed but never examined.

    Their weight is zero, which the SAS files store as a tiny number, so `prepare` keeps them.
    They are removed after the split: removing them before it would move people between the
    training part and the test part, which stay frozen since version 0.2.0.
    """
    return frame[frame["survey_weight"] > 1e-9]


def load(directory: Path, outcome: str, cycles: tuple[str, ...] = CYCLES) -> pd.DataFrame:
    frame = prepare(pd.concat([load_cycle(directory, cycle) for cycle in cycles]))
    target = frame[outcome]
    frame = frame.drop(columns=list(OUTCOMES)).assign(target=target)
    frame = frame[target.notna()].reset_index(drop=True)
    return frame.astype({"target": int})
