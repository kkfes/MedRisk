# Evaluation Report v3 (DIP-15, DIP-21 to DIP-24, DIP-27)

**Date:** 23 December 2026 · **Served version:** `0.3.0`, logistic regression trained on NHANES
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
| Chronic kidney disease | Age only | 0.744 | 0.739 (0.723 to 0.755) | 0.133 | 0.153 |
| Chronic kidney disease | Logistic, **served** | 0.783 | **0.775 (0.761 to 0.791)** | 0.126 | 0.153 |
| Chronic kidney disease | LightGBM | 0.790 | 0.785 (0.770 to 0.800) | 0.122 | 0.153 |
| Fatty liver disease | Age only | 0.565 | 0.562 (0.539 to 0.588) | 0.231 | 0.234 |
| Fatty liver disease | Logistic, **served** | 0.805 | **0.810 (0.792 to 0.827)** | 0.171 | 0.234 |
| Fatty liver disease | LightGBM | 0.808 | 0.818 (0.801 to 0.835) | 0.166 | 0.234 |

The test parts have 7,765 people (895 events), 7,127 (1,418), 6,901 (1,307) and 2,219 (825).

## Conclusions

1. **Three of the four served models reach the project target**: AUC of at least 0.78 with a lower
   bound above 0.70. **The kidney model misses it by a little**: 0.775 on the test set, although it
   had 0.783 in the cross-validation that decided its inclusion. It stays in the service with this
   note. The target was set for a dataset-specific label, which here is an existing disease.
2. **A large part of the heart result comes from age.** Age alone gives 0.796. Within one age group
   the model separates people less well, see the subgroups.
3. **Logistic regression stays in the service.** The rule asks for a gain of at least 0.01 in
   cross-validated AUC. LightGBM gained 0.000, 0.007, 0.007 and 0.003.

An earlier LightGBM variant read missing values itself and gained 0.013 for diabetes (test 0.829).
It was rejected: in a survey a missing value shows that a person skipped the examination, and a
visitor of the site gives no such signal. This change was made after the test result of that variant
was known.

## Calibration and subgroups of the served models

| Outcome | Slope (ideal 1) | Intercept (ideal 0) | Weighted to the population: observed / predicted |
|---|---|---|---|
| Cardiovascular disease | 1.03 | 0.05 | 8.8 % / 9.4 % |
| Diabetes | 0.97 | −0.05 | 15.2 % / 18.1 % |
| Chronic kidney disease | 0.95 | −0.06 | 14.5 % / 16.4 % |
| Fatty liver disease | 1.02 | 0.03 | 36.9 % / 36.0 % |

All slopes are inside the accepted range of 0.8 to 1.2. For the general population the diabetes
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

| Subgroup | Kidney: n (events), AUC | Liver: n (events), AUC |
|---|---|---|
| Women | 3,555 (699), 0.744 | 1,162 (387), 0.789 |
| Men | 3,346 (608), 0.813 | 1,057 (438), 0.835 |
| 20 to 39 years | 2,217 (159), **0.565** | 682 (181), 0.846 |
| 40 to 59 years | 2,347 (323), 0.704 | 746 (319), 0.812 |
| 60 and older | 2,337 (825), 0.714 | 791 (325), 0.766 |

**Below 40 years the kidney model is hardly better than chance.** The service says so next to the
estimate. The model is also weaker in every single age group, because age carries much of it.

## How the two new diseases were chosen (23 December 2026)

The topic of the project is the risk of diseases in general, so more outcomes of the same survey
were tried with the questionnaire answers and logistic regression. Only the cross-validated AUC on
the training part was used, the bar was 0.78.

| Outcome in NHANES | CV AUC | Decision |
|---|---|---|
| Fatty liver: elastography, CAP of at least 285 dB/m | 0.80 | added |
| Kidney disease: eGFR below 60 or urine albumin of at least 30 mg/g | 0.77, 0.78 with a question about diabetes | added with that question |
| Kidney disease by eGFR alone | 0.88 | not used: age alone gives 0.87, and it misses early disease |
| Arthritis, reported | 0.81 | not used: one answer mixes different diseases |
| Hypertension, reported or measured | 0.81 | not used: the questionnaire already asks for the diagnosis |
| Liver stiffness of at least 8 kPa | 0.77 | below the bar |
| Chronic lung disease, reported | 0.76 | below the bar |
| Anaemia, haemoglobin | 0.70 | below the bar |
| Any liver condition, reported | 0.67 | below the bar |

![Cardiovascular disease](../../ml/reports/baseline/cvd.png)
![Diabetes](../../ml/reports/baseline/t2d.png)
![Chronic kidney disease](../../ml/reports/baseline/ckd.png)
![Fatty liver disease](../../ml/reports/baseline/fld.png)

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
