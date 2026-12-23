# Model Card: MedRisk 0.2.0

| | |
|---|---|
| Models | two logistic regressions: cardiovascular disease (`cvd`) and diabetes (`t2d`) |
| File | `models/risk_model.json`, readable without scikit-learn |
| Live metadata | `GET /api/v1/models/current` |
| Training data | NHANES 2011 to March 2020: 18,118 and 16,629 adults of the USA |
| Predictors of both | age, sex, BMI, HDL cholesterol, diagnosed hypertension, family history, activity |
| Additional | `cvd`: smoking · `t2d`: systolic pressure |

## Intended use

An educational demonstration of an explained risk estimate for adults. **Not** for diagnosis,
treatment, triage or any medical decision.

## What the number means

The share of survey participants with similar answers who **already had** the disease. It is **not**
the probability of falling ill in the future: the data support no time horizon.

The categories are quarters of the survey participants (low, moderate, high, very high). They are not
clinical thresholds.

## Performance

| | Test AUC (95 % CI) | Brier | Calibration slope |
|---|---|---|---|
| `cvd` | 0.842 (0.830 to 0.853) | 0.083 | 1.03 |
| `t2d` | 0.815 (0.804 to 0.827) | 0.126 | 0.97 |

Subgroups, the LightGBM comparison and the benchmarks:
[evaluation report](../evaluation/evaluation-report.md).

## Limitations

- Trained on people in the USA and not tested on people from Kazakhstan.
- Weaker for people aged 60 and older (AUC 0.73 and 0.74). Age explains a large part of the
  cardiovascular result.
- Total cholesterol and fasting glucose influence no estimate; the
  [data-quality report](data-quality-report.md) explains why. The API warns about a fasting glucose
  of 7.0 mmol/L or more.
- Diagnoses are self-reported, and type 1 diabetes is not separated from type 2.
- Contributions show associations. They do not show that changing an answer changes the risk.
- The text and the warnings have not been reviewed by a physician.
