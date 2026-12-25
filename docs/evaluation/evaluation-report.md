# Evaluation Report v5 (DIP-15, DIP-21 to DIP-24, DIP-27)

**Date:** 25 December 2026 · **Served version:** `0.5.0`, curved logistic regression trained on NHANES
**Machine-readable results:** `ml/reports/served/metrics.json`, `ml/reports/baseline/metrics.json`,
`ml/reports/lightgbm/metrics.json`

```bash
python -m ml.train     # downloads the data, trains, writes the reports and models/risk_model.json
```

Method: stratified 70/30 split with seed 42; tuning on the training part only; 95 % intervals from
1,000 stratified bootstrap draws of the test part.

## What changed in version 0.5.0

1. **A better family question.** "Heart disease or diabetes in the family" was one question. Now there are
   two: diabetes, and a heart attack or angina before the age of 50, as NHANES asks it.
2. **Two new questions**: diabetes in a pregnancy (women only) and the resting pulse, which can be skipped.
3. **A second step for the liver.** ALT, GGT and triglycerides are optional. The estimate without them stays
   as it was in 0.4.0.
4. **The heart model uses the diagnosis of diabetes**, which the questionnaire asks for anyway.
5. **A model for every combination of skipped answers.** Before, the typical value took the place of a skipped
   one. That made some estimates too low: for people of 65 and older who skipped pressure and HDL
   cholesterol the kidney estimate was 31 % on average, but 37 % had signs of the disease.

The kidney model did not change. The site shows no kidney percentage below 40 years any more, see the subgroups.

## Results on the held-out test set

| Outcome | Model | CV AUC (train) | Test AUC (95 % CI) | Brier | Prevalence only |
|---|---|---|---|---|---|
| Cardiovascular disease | Age only | 0.795 | 0.792 (0.777 to 0.807) | 0.088 | 0.101 |
| Cardiovascular disease | Version 0.4.0 | 0.838 | 0.838 (0.825 to 0.851) | 0.083 | 0.101 |
| Cardiovascular disease | Plain logistic | 0.847 | 0.847 (0.834 to 0.860) | 0.081 | 0.101 |
| Cardiovascular disease | Curved logistic, **served** | 0.846 | **0.846 (0.833 to 0.859)** | 0.081 | 0.101 |
| Cardiovascular disease | LightGBM | 0.847 | 0.846 (0.833 to 0.859) | 0.081 | 0.101 |
| Diabetes | Age only | 0.728 | 0.710 (0.696 to 0.722) | 0.145 | 0.156 |
| Diabetes | Version 0.4.0 | 0.824 | 0.817 (0.806 to 0.828) | 0.124 | 0.156 |
| Diabetes | Plain logistic | 0.837 | 0.829 (0.817 to 0.839) | 0.119 | 0.156 |
| Diabetes | Curved logistic, **served** | 0.838 | **0.832 (0.821 to 0.843)** | 0.119 | 0.156 |
| Diabetes | LightGBM | 0.840 | 0.834 (0.823 to 0.844) | 0.118 | 0.156 |
| Chronic kidney disease | Age only | 0.744 | 0.739 (0.723 to 0.755) | 0.133 | 0.153 |
| Chronic kidney disease | Plain logistic | 0.783 | 0.775 (0.761 to 0.791) | 0.126 | 0.153 |
| Chronic kidney disease | Curved logistic, **served** | 0.790 | **0.785 (0.770 to 0.800)** | 0.123 | 0.153 |
| Chronic kidney disease | LightGBM | 0.790 | 0.785 (0.770 to 0.800) | 0.122 | 0.153 |
| Fatty liver disease | Age only | 0.565 | 0.562 (0.539 to 0.588) | 0.231 | 0.234 |
| Fatty liver disease | Plain logistic | 0.805 | 0.810 (0.792 to 0.827) | 0.171 | 0.234 |
| Fatty liver disease | Curved logistic, **served** | 0.807 | **0.818 (0.801 to 0.835)** | 0.167 | 0.234 |
| Fatty liver disease | LightGBM | 0.808 | 0.818 (0.801 to 0.835) | 0.166 | 0.234 |
| Fatty liver disease | **Served, with ALT, GGT and triglycerides** | 0.828 | **0.837** | | 0.234 |

The test parts have 7,325 people (830 events), 7,072 (1,363), 6,901 (1,307) and 2,219 (825).

## Results on new people, 2021 to 2023

The next cycle of the survey was used neither for training nor for any choice. It shows how the
finished models work on people who were examined later.

| Outcome | People (events) | Plain logistic | Curved logistic, **served** (95 % CI) | Difference (95 % CI) |
|---|---|---|---|---|
| Cardiovascular disease | 5,995 (773) | 0.835 | **0.834 (0.821 to 0.848)** | −0.002 to 0.001 |
| Diabetes | 5,779 (1,091) | 0.803 | **0.810 (0.797 to 0.822)** | 0.004 to 0.010 |
| Chronic kidney disease | 5,437 (1,053) | 0.789 | **0.799 (0.784 to 0.814)** | 0.005 to 0.016 |
| Fatty liver disease | 5,276 (1,828) | 0.822 | **0.827 (0.815 to 0.838)** | 0.002 to 0.007 |

With ALT, GGT and triglycerides the liver model reaches 0.846 on these people.

This cycle asks neither about the family nor about diabetes in a pregnancy, and it asks about activity in
another way. The missing answers count as "no". So the heart and diabetes models give too low values here
(8.5 % against 9.7 %, and 9.6 % against 15.6 %), and this check says nothing about their calibration. It also
cannot confirm the gain of the new family questions, only of the pulse and of the diagnosis of diabetes. The kidney
and liver models do not use these answers: 15.4 % against 15.7 %, and 36.2 % against 34.7 %.

## Skipped answers

Every combination of skipped answers has its own model. The table shows the case in which a person skips
everything that can be skipped, on the test set.

| Outcome | AUC, all answers | AUC, all skipped | Weighted to the population: observed / predicted, all skipped |
|---|---|---|---|
| Cardiovascular disease | 0.846 | 0.845 | 8.8 % / 9.2 % |
| Diabetes | 0.832 | 0.818 | 15.2 % / 14.9 % |
| Chronic kidney disease | 0.785 | 0.776 | 14.5 % / 14.9 % |
| Fatty liver disease | 0.818, with the liver tests 0.837 | 0.806 | 36.9 % / 36.4 % |

## Conclusions

1. **All four served models reach the project target**: AUC of at least 0.78 with a lower bound above
   0.70, on the test set and on the new people.
2. **The gain in cross-validation passes our own rule of 0.01 for diabetes (+0.014) and for the liver with the
   blood tests (+0.021).** For the heart it is +0.008, below the rule. It was taken all the same, because it needs
   no extra question: the family question had to be split for diabetes, and the diagnosis is asked anyway.
3. **The test set was seen before**, for versions 0.3.0 and 0.4.0. The changes of 0.5.0 were chosen by
   cross-validation on the training part only. The people of 2021 to 2023 were also seen for 0.4.0.
4. **A large part of the heart result comes from age.** Age alone gives 0.792.
5. **LightGBM is not served.** Its cross-validated gain over the plain logistic regression is 0.000,
   0.003, 0.007 and 0.002, and it does not differ from the curved model by more than 0.002.

An earlier LightGBM variant read missing values itself and gained 0.013 for diabetes (test 0.829).
It was rejected: in a survey a missing value shows that a person skipped the examination, and a
visitor of the site gives no such signal. This change was made after the test result of that variant
was known.

## What else was tried for version 0.5.0

Only the cross-validated AUC on the training part was used.

| Idea | Change of the AUC | Decision |
|---|---|---|
| Highest weight in life, a new question | diabetes +0.006 | not used: people without a diagnosis are found worse (0.784 instead of 0.786). It recognises those who lost weight after the diagnosis |
| Medicine against high cholesterol | heart +0.009, diabetes +0.011 | not used: it is prescribed to people who are already ill |
| Waist | liver +0.006 | not used |
| Pulse, heart disease, insulin and nightly urination together | kidney +0.010 | not used: several questions for a gain at the limit |
| Alcohol, sleep, sitting, education, menopause, height, lower pressure, snoring | at most +0.001 | not used |
| HbA1c and creatinine | heart +0.001 | not used |
| Training on a kidney disease confirmed by a second sample | 0.863 instead of 0.862 | not used |

**The kidney outcome is noisy.** In 2009 and 2010 a second urine sample was taken. Raised albumin was found
again in only 42 % of the people. Against the confirmed disease the model has an AUC of 0.862, against a single
sample 0.812 in the same people. So the percentage on the site is higher than the share with a lasting disease.

**Participants of Asian origin**, the nearest group to Kazakhstan in this survey: the order of the people is right (AUC
0.83 for diabetes), but the diabetes estimate is too low (9.2 % against 16.3 %). Most of them come from other
countries, so nothing was shifted for Kazakhstan. This was measured with version 0.4.0.

## What else was tried for version 0.4.0

Only the cross-validated AUC on the training part was used, before the correction of the sample.

| Idea | Change of the AUC | Decision |
|---|---|---|
| Four more years of data, 2007 to 2010 | 0.000 | not used |
| Diagnosed diabetes in the heart model | +0.004 | not used then, added in version 0.5.0 |
| Self-rated health, a new question | heart +0.018, diabetes +0.014 | not used: it recognises people who know their diagnosis. Among people without one, diabetes is found worse (0.762 instead of 0.766) |
| Chest pain, a new question | heart +0.027 | not used: angina is a part of the outcome |
| "Have you been told that you have weak kidneys?" | kidney +0.013 | not used: this is the diagnosis itself |
| Waist, a new question | liver +0.007, others at most +0.001 | not used |
| ALT, GGT and triglycerides | liver +0.025 | added in version 0.5.0 as an optional step |
| Uric acid, HbA1c and haemoglobin | kidney +0.026 | not used: the same blood test has creatinine, which answers directly |

## Calibration and subgroups of the served models

| Outcome | Slope (ideal 1) | Intercept (ideal 0) | Weighted to the population: observed / predicted | Predicted by the plain model |
|---|---|---|---|---|
| Cardiovascular disease | 0.97 | 0.00 | 8.8 % / 9.2 % | 9.4 % |
| Diabetes | 0.93 | 0.14 | 15.2 % / 14.9 % | 17.5 % |
| Chronic kidney disease | 0.96 | 0.06 | 14.5 % / 15.0 % | 16.4 % |
| Fatty liver disease | 0.93 | −0.08 | 36.9 % / 37.3 % | 36.0 % |

All slopes are inside the accepted range of 0.8 to 1.2. The intercept is measured without the survey
weights, so for diabetes it reflects that the survey invites groups with more diabetes more often.

| Subgroup | Cardiovascular: n (events), AUC | Diabetes: n (events), AUC |
|---|---|---|
| Women | 3,740 (399), 0.833 | 3,585 (674), 0.830 |
| Men | 3,585 (431), 0.860 | 3,487 (689), 0.836 |
| 20 to 39 years | 2,363 (41), 0.831 | 2,182 (92), 0.810 |
| 40 to 59 years | 2,493 (193), 0.779 | 2,365 (473), 0.797 |
| 60 and older | 2,469 (596), 0.748 | 2,525 (798), 0.756 |

The gap to the overall AUC exceeds 0.05 for people aged 60 and older in both models and for those
aged 40 to 59 in the cardiovascular one. No sex gap exceeds it.

| Subgroup | Kidney: n (events), AUC | Liver: n (events), AUC |
|---|---|---|
| Women | 3,555 (699), 0.750 | 1,162 (387), 0.798 |
| Men | 3,346 (608), 0.825 | 1,057 (438), 0.835 |
| 20 to 39 years | 2,217 (159), **0.590** | 682 (181), 0.853 |
| 40 to 59 years | 2,347 (323), 0.710 | 746 (319), 0.813 |
| 60 and older | 2,337 (825), 0.739 | 791 (325), 0.780 |

**Below 40 years the kidney model is still hardly better than chance** (0.662 among the new people).
The site and the letters show no kidney percentage there. They name the blood and urine
tests that answer the question. The model is also weaker in every single age group,
because age carries much of it.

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

![Cardiovascular disease](../../ml/reports/served/cvd.png)
![Diabetes](../../ml/reports/served/t2d.png)
![Chronic kidney disease](../../ml/reports/served/ckd.png)
![Fatty liver disease](../../ml/reports/served/fld.png)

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

The model adds up one curve per answer, so its SHAP values are exact: the value of the curve minus its
average over the training sample. A unit test compares them with the `shap` library. LightGBM is
explained with TreeSHAP in its report. The contributions describe the model, not causes.

## Not evaluated

- The Framingham comparison (DIP-16) stays blocked: no dataset here follows people over time.
- There is no external test on people from Kazakhstan.
