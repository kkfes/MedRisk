# Model Card: MedRisk 0.4.0

| | |
|---|---|
| Models | four logistic regressions with curves for the measured answers: cardiovascular disease (`cvd`), diabetes (`t2d`), chronic kidney disease (`ckd`) and fatty liver disease (`fld`) |
| File | `models/risk_model.json`, readable without scikit-learn |
| Live metadata | `GET /api/v1/models/current` |
| Training data | NHANES 2011 to March 2020: 17,213, 16,509 and 16,102 adults of the USA, with survey weights; `fld`: 5,176 adults, 2017 to March 2020 only |
| Predictors of all | age, BMI, HDL cholesterol, activity |
| Additional | `cvd`: sex, hypertension, family history, smoking · `t2d`: sex, hypertension, family history, systolic pressure · `ckd`: hypertension, systolic pressure, diagnosed diabetes · `fld`: sex, total cholesterol, diagnosed diabetes |

## Intended use

An educational demonstration of an explained risk estimate for adults. **Not** for diagnosis,
treatment, triage or any medical decision.

## What the number means

The share of survey participants with similar answers who **already had** the disease. It is **not**
the probability of falling ill in the future: the data support no time horizon.

The categories are quarters of the survey participants (low, moderate, high, very high). They are not
clinical thresholds.

## Performance

| | Test AUC (95 % CI) | AUC on new people, 2021 to 2023 | Brier | Calibration slope |
|---|---|---|---|---|
| `cvd` | 0.838 (0.825 to 0.851) | 0.828 | 0.083 | 0.97 |
| `t2d` | 0.817 (0.806 to 0.828) | 0.802 | 0.124 | 0.92 |
| `ckd` | 0.785 (0.770 to 0.800) | 0.799 | 0.123 | 0.96 |
| `fld` | 0.818 (0.801 to 0.835) | 0.827 | 0.167 | 0.93 |

Subgroups, the LightGBM comparison and the benchmarks:
[evaluation report](../evaluation/evaluation-report.md).

## Limitations

- Trained on people in the USA and not tested on people from Kazakhstan.
- Weaker for people aged 60 and older (AUC 0.73 and 0.74). Age explains a large part of the
  cardiovascular result.
- `ckd` is hardly better than chance below 40 years (AUC 0.59); the API warns about it. It is weaker
  for women (0.75) than for men (0.83).
- Kidney signs were measured once. The diagnosis needs them for three months, so some of the counted
  people have no chronic disease.
- `fld` means fat in the liver from any cause. The questionnaire does not ask about alcohol.
- `t2d` does not use the answer about diagnosed diabetes; the API warns people with a diagnosis.
- Fasting glucose influences no estimate, total cholesterol only `fld`; the
  [data-quality report](data-quality-report.md) explains why. The API warns about a fasting glucose
  of 7.0 mmol/L or more.
- Diagnoses are self-reported, and type 1 diabetes is not separated from type 2.
- Contributions show associations. They do not show that changing an answer changes the risk.
- The text and the warnings have not been reviewed by a physician.
