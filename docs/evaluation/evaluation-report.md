# Evaluation Report v2 (DIP-15, DIP-21 to DIP-24, DIP-27)

**Date:** 23 December 2026 · **Served version:** `0.2.0`, logistic regression trained on NHANES
**Machine-readable results:** `ml/reports/baseline/metrics.json`, `ml/reports/lightgbm/metrics.json`

```bash
python -m ml.train     # downloads the data, trains, writes the reports and models/risk_model.json
```

Method: stratified 70/30 split with seed 42; tuning on the training part only; 95 % intervals from
1,000 stratified bootstrap draws of the test part.

## Results on the held-out test set

| Outcome | Model | CV AUC (train) | Test AUC (95 % CI) | Brier | Prevalence only |
|---|---|---|---|---|---|
| Cardiovascular disease | Age only | 0.795 | 0.796 (0.782 to 0.809) | 0.089 | 0.102 |
| Cardiovascular disease | Logistic, **served** | 0.838 | **0.842 (0.830 to 0.853)** | 0.083 | 0.102 |
| Cardiovascular disease | LightGBM | 0.838 | 0.841 (0.829 to 0.852) | 0.083 | 0.102 |
| Diabetes | Age only | 0.730 | 0.714 (0.700 to 0.727) | 0.147 | 0.159 |
| Diabetes | Logistic, **served** | 0.821 | **0.815 (0.804 to 0.827)** | 0.126 | 0.159 |
| Diabetes | LightGBM | 0.828 | 0.823 (0.813 to 0.834) | 0.123 | 0.159 |

The test part has 7,765 people (895 events) and 7,127 people (1,418 events).

## Conclusions

1. **Both served models reach the project target**: AUC of at least 0.78 with a lower bound above
   0.70. The target was set for a dataset-specific label, which here is an existing disease.
2. **A large part of the heart result comes from age.** Age alone gives 0.796. Within one age group
   the model separates people less well, see the subgroups.
3. **Logistic regression stays in the service.** The rule asks for a gain of at least 0.01 in
   cross-validated AUC. LightGBM gained 0.000 and 0.007.

An earlier LightGBM variant read missing values itself and gained 0.013 for diabetes (test 0.829).
It was rejected: in a survey a missing value shows that a person skipped the examination, and a
visitor of the site gives no such signal. This change was made after the test result of that variant
was known.

## Calibration and subgroups of the served models

| Outcome | Slope (ideal 1) | Intercept (ideal 0) | Weighted to the population: observed / predicted |
|---|---|---|---|
| Cardiovascular disease | 1.03 | 0.05 | 8.8 % / 9.4 % |
| Diabetes | 0.97 | −0.05 | 15.2 % / 18.1 % |

Both slopes are inside the accepted range of 0.8 to 1.2. For the general population the diabetes
model gives somewhat too high values.

| Subgroup | Cardiovascular: n (events), AUC | Diabetes: n (events), AUC |
|---|---|---|
| Women | 3,960 (430), 0.825 | 3,611 (700), 0.808 |
| Men | 3,805 (465), 0.860 | 3,516 (718), 0.824 |
| 20 to 39 years | 2,507 (42), 0.815 | 2,184 (94), 0.770 |
| 40 to 59 years | 2,616 (200), 0.773 | 2,376 (484), 0.774 |
| 60 and older | 2,642 (653), 0.730 | 2,567 (840), 0.739 |

The gap to the overall AUC exceeds 0.05 for people aged 60 and older in both models and for those
aged 40 to 59 in the cardiovascular one. No sex gap exceeds it.

![Cardiovascular disease](../../ml/reports/baseline/cvd.png)
![Diabetes](../../ml/reports/baseline/t2d.png)

## Benchmarks on Cleveland and Pima

| Dataset | Predictors | Model | Test AUC (95 % CI) |
|---|---|---|---|
| Cleveland | available in the questionnaire | Logistic / LightGBM | 0.669 (0.558 to 0.780) / 0.714 (0.612 to 0.817) |
| Cleveland | all 13 clinical measurements | Logistic | 0.915 (0.853 to 0.968) |
| Pima | age, BMI | Logistic / LightGBM | 0.736 (0.674 to 0.793) / 0.780 (0.725 to 0.834) |
| Pima | all 8 measurements | Logistic | 0.836 (0.782 to 0.884) |

These were the models of version `0.1.0-baseline`. Results on different datasets are not directly
comparable: the outcomes and the populations differ.

## Explanations

For logistic regression the SHAP values are exact: coefficient × (value − mean) / scale. A unit test
compares them with the `shap` library. LightGBM is explained with TreeSHAP in its report. The
contributions describe the model, not causes.

## Not evaluated

- The Framingham comparison (DIP-16) stays blocked: no dataset here follows people over time.
- There is no external test on people from Kazakhstan.
