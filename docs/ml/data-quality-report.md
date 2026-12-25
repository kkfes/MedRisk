# Data-Quality Report (DIP-13)

**Date:** 25 December 2026 · **Code:** `data/download.py`, `ml/pipeline/`

## Datasets

| | NHANES, used by the service | Cleveland, benchmark | Pima, benchmark |
|---|---|---|---|
| Source | CDC, 61 files, cycles 2011 to March 2020; 16 files of 2021 to 2023 for the final check only | UCI, `processed.cleveland.data` | pinned public copy |
| Rows | 24,538 (heart), 23,581 (diabetes), 23,003 (kidney), 7,395 (liver) | 303 | 768 |
| Positive label | 2,791 (11.4 %), 4,553 (19.3 %), 4,356 (18.9 %), 2,748 (37.2 %) | 139 (45.9 %) | 268 (34.9 %) |
| Population | adults of the USA, 20 years and older | patients referred for angiography | women of Pima heritage |

Every file is pinned by its SHA-256 (`data/nhanes_checksums.json`, `data/download.py`).

NHANES was added on 23 December 2026 because the two benchmark datasets lack most questionnaire
answers. With them only age, sex, pressure, cholesterol and BMI could be used.

## Who is included from NHANES

Examined participants aged 20 and older who were not pregnant: 24,646 people. A person whose outcome
is unknown is left out of that model only.

**Correction of 25 December 2026.** Up to version 0.3.0 another 1,355 people were included who were
interviewed but never examined. Their survey weight is zero, but the SAS files store a zero as a tiny
number, and the check "weight above 0" let them pass. All their measurements were missing. They were
1,345 of the 25,883 people of the heart data and 175 of the 23,756 people of the diabetes data.

| Outcome | Definition |
|---|---|
| Cardiovascular disease | ever told by a doctor: heart failure, coronary disease, angina, heart attack or stroke |
| Diabetes | diagnosed, or HbA1c of at least 6.5 %, or fasting glucose of at least 7.0 mmol/L |
| Chronic kidney disease | eGFR below 60 ml/min/1.73 m² (CKD-EPI 2021, serum creatinine) or urine albumin of at least 30 mg/g creatinine (KDIGO), measured once |
| Fatty liver disease | controlled attenuation parameter of at least 285 dB/m in a complete elastography, only in the cycle 2017 to March 2020 |

All describe a disease that **is already present** at the time of the survey. They say nothing about
the coming years. Type 1 and type 2 diabetes cannot be separated.

## Questionnaire answers in NHANES

| Answer | NHANES source | Missing (heart / diabetes) |
|---|---|---|
| Age, sex | interview; every age above 80 is stored as 80 | 0 % |
| Height, weight | measured, as BMI | 1.5 % / 1.4 % |
| Systolic pressure | mean of up to three measurements | 6.0 % / 5.6 % |
| Total and HDL cholesterol | laboratory | 6.3 % / 2.2 % |
| Fasting glucose | laboratory, only a morning subsample | 53.8 % / 51.8 % |
| Smoking | 100 cigarettes in life, and smoking now | 0.1 % |
| Activity of 150 minutes per week | work, transport and leisure; vigorous minutes count twice (WHO) | 0.6 % |
| Diagnosed hypertension | interview | 0.1 % |
| Diagnosed diabetes | interview; borderline counts as no | 0.1 % |
| Diabetes in the family | a close relative with diabetes | 1.8 % |
| Early heart disease in the family | a close relative with a heart attack or angina before the age of 50 | 2.4 % |
| Diabetes in a pregnancy | women: told by a doctor; men, women who were never pregnant and borderline results count as no | 0 % |
| Resting pulse | measured with the pressure; a zero means "not measured" | 8.5 % / 8.1 % |
| ALT, GGT, triglycerides | laboratory; the models use the logarithm. Many participants had eaten before the test | 6.7 % / 2.7 %, liver data 6.6 % |

In the training, missing values are replaced by the median of the training folds only. For a visitor who skips an
answer the service uses a model that was trained without it (since version 0.5.0).

## Answers left out on purpose

- **Total cholesterol (heart, diabetes, kidney), systolic pressure (heart) and smoking (diabetes)** have a sign
  opposite to medical knowledge. A likely reason is that ill people already take medicines that lower
  cholesterol and pressure, and some have stopped smoking. With them the report would say that high
  cholesterol lowers the risk. The loss in cross-validated AUC is at most 0.005.
- **Smoking (kidney, liver)**: former smokers would look healthier than the average person. **Sex and
  the family (kidney)** have an unexpected sign. **Pressure, hypertension and the family
  (liver)** add nothing. The loss in cross-validated AUC is at most 0.001 in each model.
- **Diagnosed diabetes** is a part of the diabetes outcome. The heart, kidney and liver models use it.
- **Fasting glucose** defines the diabetes outcome, so using it as a predictor would be circular.
  It is also missing for more than half of the participants.

The API reports fasting glucose as `unused_inputs`. All other answers influence
at least one model.

## Known limits

- Diagnoses and habits are self-reported. The pressure device changed in 2017.
- NHANES describes the USA, not Kazakhstan.
- The served models are trained with the survey weights since version 0.4.0; the plain logistic
  regression and LightGBM, reported for comparison, are not.
- In the Pima file impossible zeros encode missing values: insulin 374, skin thickness 227, pressure
  35, BMI 11, glucose 5. In Cleveland `ca` has 4 and `thal` 2 missing values.
