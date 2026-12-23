# Evaluation Report v1 (DIP-15, DIP-21 to DIP-24, DIP-27)

**Date:** 23 December 2026 · **Served version:** `0.1.0-baseline`
**Machine-readable results:** `ml/reports/baseline/metrics.json`, `ml/reports/lightgbm/metrics.json`

```bash
python -m ml.train.baseline     # logistic regression, writes models/risk_model.json
python -m ml.train.candidate    # LightGBM tuning and comparison
```

Method: stratified 70/30 split with seed 42; tuning on the training part only; 95 % intervals from
1,000 stratified bootstrap draws of the test part.

## Results on the held-out test set

| Target | Model | Predictors | CV AUC (train) | Test AUC (95 % CI) | Brier |
|---|---|---|---|---|---|
| Heart disease | Logistic, **served** | age, sex, systolic pressure, cholesterol | 0.725 | 0.669 (0.558 to 0.780) | 0.231 |
| Heart disease | LightGBM | same | 0.723 | 0.714 (0.612 to 0.817) | 0.215 |
| Heart disease | Logistic, reference | all 13 study measurements | 0.905 | 0.915 (0.853 to 0.968) | 0.115 |
| Diabetes | Logistic, **served** | age, BMI | 0.735 | 0.736 (0.674 to 0.793) | 0.199 |
| Diabetes | LightGBM | same | 0.741 | 0.781 (0.727 to 0.836) | 0.182 |
| Diabetes | Logistic, reference | all 8 study measurements | 0.837 | 0.836 (0.782 to 0.884) | 0.163 |

CV AUC of the served models and LightGBM comes from 5 × 5 repeated folds; that of the references
from one 5-fold run. The Brier score of always predicting the prevalence is 0.248 (heart disease)
and 0.228 (diabetes). The test part has 91 rows (42 events) and 231 rows (81 events).

## Conclusions

1. **The served models do not reach the project target** (test AUC of at least 0.78 with a lower
   bound above 0.70). The diabetes LightGBM model does; the heart models do not.
2. **The limit is the data, not the algorithm.** With all study measurements logistic regression
   reaches 0.915 and 0.836, but those need an ECG, an exercise test or a glucose tolerance test,
   which the questionnaire does not collect.
3. **Logistic regression stays in the service.** The rule, written before the test results were
   seen, asks for a gain of at least 0.01 in cross-validated AUC. LightGBM gained −0.003 and
   +0.006. On the test part it was better by 0.046 (−0.006 to 0.097) for heart disease and by 0.046
   (0.017 to 0.076) for diabetes. Changing the choice because of that would mean selecting on the
   test set, and an unbiased estimate would then need new data.

## Calibration and subgroups of the served models

| Target | Slope (ideal 1) | Intercept (ideal 0) | Within the 0.8 to 1.2 range |
|---|---|---|---|
| Heart disease | 0.69 | 0.08 | no, too extreme predictions |
| Diabetes | 0.94 | 0.06 | yes |

| Target | Subgroup | n (events) | Test AUC |
|---|---|---|---|
| Heart disease | women / men | 31 (11) / 60 (31) | 0.627 / 0.676 |
| Heart disease | under 55 / 55 and older | 40 (12) / 51 (30) | 0.625 / 0.619 |
| Diabetes | under 30 / 30 and older | 129 (25) / 102 (56) | 0.740 / 0.613 |

The gap to the overall AUC exceeds 0.05 for diabetes at 30 and older. The subgroups are too small
for a conclusion about fairness.

![Heart disease](../../ml/reports/baseline/cvd.png)
![Diabetes](../../ml/reports/baseline/t2d.png)

## Explanations

For logistic regression the SHAP values are exact: coefficient × (value − mean) / scale. A unit test
compares them with the `shap` library. LightGBM is explained with TreeSHAP; its mean absolute values
are in the report file. Contributions describe the model, not causes.

## Not evaluated

The Framingham comparison (DIP-16) stays blocked: neither dataset follows people over time.
