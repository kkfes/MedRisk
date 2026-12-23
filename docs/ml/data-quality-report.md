# Data-Quality Report (DIP-13)

**Date:** 23 December 2026 · **Code:** `data/download.py`, `ml/pipeline/`

## Datasets

| | NHANES, used by the service | Cleveland, benchmark | Pima, benchmark |
|---|---|---|---|
| Source | CDC, 48 files, cycles 2011 to March 2020 | UCI, `processed.cleveland.data` | pinned public copy |
| Rows | 25,883 (heart), 23,756 (diabetes) | 303 | 768 |
| Positive label | 2,983 (11.5 %), 4,728 (19.9 %) | 139 (45.9 %) | 268 (34.9 %) |
| Population | adults of the USA, 20 years and older | patients referred for angiography | women of Pima heritage |

Every file is pinned by its SHA-256 (`data/nhanes_checksums.json`, `data/download.py`).

NHANES was added on 23 December 2026 because the two benchmark datasets lack most questionnaire
answers. With them only age, sex, pressure, cholesterol and BMI could be used.

## Who is included from NHANES

Examined participants aged 20 and older who were not pregnant: 26,001 people. A person whose outcome
is unknown is left out of that model only.

| Outcome | Definition |
|---|---|
| Cardiovascular disease | ever told by a doctor: heart failure, coronary disease, angina, heart attack or stroke |
| Diabetes | diagnosed, or HbA1c of at least 6.5 %, or fasting glucose of at least 7.0 mmol/L |

Both describe a disease that **is already present** at the time of the survey. They say nothing about
the coming years. Type 1 and type 2 diabetes cannot be separated.

## Questionnaire answers in NHANES

| Answer | NHANES source | Missing (heart / diabetes) |
|---|---|---|
| Age, sex | interview; every age above 80 is stored as 80 | 0 % |
| Height, weight | measured, as BMI | 6.7 % / 2.1 % |
| Systolic pressure | mean of up to three measurements | 10.9 % / 6.3 % |
| Total and HDL cholesterol | laboratory | 11.2 % / 3.0 % |
| Fasting glucose | laboratory, only a morning subsample | 56.2 % / 52.2 % |
| Smoking | 100 cigarettes in life, and smoking now | 0.1 % |
| Activity of 150 minutes per week | work, transport and leisure; vigorous minutes count twice (WHO) | 0.6 % |
| Diagnosed hypertension | interview | 0.1 % |
| Family history | close relative with diabetes, or with a heart attack or angina before 50 | 2.2 % |

Missing values are replaced by the median of the training folds only.

## Answers left out on purpose

- **Total cholesterol (both models), systolic pressure (heart) and smoking (diabetes)** have a sign
  opposite to medical knowledge. A likely reason is that ill people already take medicines that lower
  cholesterol and pressure, and some have stopped smoking. With them the report would say that high
  cholesterol lowers the risk. The loss in cross-validated AUC is at most 0.005.
- **Fasting glucose** defines the diabetes outcome, so using it as a predictor would be circular.
  It is also missing for more than half of the participants.

The API reports total cholesterol and fasting glucose as `unused_inputs`. The other ten of the twelve
answers influence at least one model.

## Known limits

- Diagnoses and habits are self-reported. The pressure device changed in 2017.
- NHANES describes the USA, not Kazakhstan.
- The training does not use the survey weights; the evaluation reports weighted results as well.
- In the Pima file impossible zeros encode missing values: insulin 374, skin thickness 227, pressure
  35, BMI 11, glucose 5. In Cleveland `ca` has 4 and `thal` 2 missing values.
