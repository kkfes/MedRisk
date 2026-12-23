# Model Card: MedRisk 0.1.0-baseline

| | |
|---|---|
| Models | two logistic regressions: heart disease (`cvd`) and type 2 diabetes (`t2d`) |
| File | `models/risk_model.json`, readable without scikit-learn |
| Live metadata | `GET /api/v1/models/current` |
| Training data | UCI Heart Disease, Cleveland (212 of 303 rows) and Pima Indians Diabetes (537 of 768 rows) |
| Predictors | `cvd`: age, sex, systolic pressure, total cholesterol · `t2d`: age, BMI |

## Intended use

An educational demonstration of an explained risk estimate for adults. **Not** for diagnosis,
treatment, triage or any medical decision.

## What the number means

How similar the answers are to study participants who had the disease. It is **not** the probability
of falling ill within some number of years: the data support no time horizon.

The categories are quarters of the study sample (low, moderate, high, very high). They are not
clinical thresholds.

## Performance

| | Test AUC (95 % CI) | Brier | Calibration slope |
|---|---|---|---|
| `cvd` | 0.669 (0.558 to 0.780) | 0.231 | 0.69 |
| `t2d` | 0.736 (0.674 to 0.793) | 0.199 | 0.94 |

Both are below the project target of 0.78. Details, subgroups and the LightGBM comparison:
[evaluation report](../evaluation/evaluation-report.md).

## Limitations

- Small, old and selected samples; probabilities are too high for the general population.
- The diabetes model has seen no men. The API returns a warning for them and for values outside the
  range of the training data.
- Smoking, activity, family history, HDL, glucose and a hypertension diagnosis influence no estimate.
- For heart disease the calibration is outside the accepted range and women have only 11 events in
  the test part.
- The text and the warnings have not been reviewed by a physician.
