# Data-Quality Report (DIP-13)

**Date:** 23 December 2026 · **Code:** `data/download.py`, `ml/pipeline/datasets.py`

| | Cleveland heart disease | Pima diabetes |
|---|---|---|
| File | `processed.cleveland.data` | `pima-indians-diabetes.data.csv` |
| SHA-256 (first 12) | `a74b7efa387b` | `6bfe5d0f379d` |
| Rows, duplicates | 303, 0 | 768, 0 |
| Positive label | 139 (45.9 %) | 268 (34.9 %) |
| Label meaning | heart disease present at angiography (`num` 1 to 4) | diabetes label of the study |
| Population | patients referred for angiography; 68 % men; age 29 to 77 | women of Pima heritage; age 21 to 81 |

UCI no longer distributes the Pima file, so a pinned public copy is used. The Cleveland file is
requested from UCI first and from a pinned copy if UCI is unreachable. For this report the copy was
used: the UCI address was not reachable from the build machine. Five other public copies have the
same checksum.

## Missing values

| Dataset | Column | Missing | How it is encoded |
|---|---|---|---|
| Cleveland | `ca` / `thal` | 4 / 2 | `?` |
| Pima | insulin | 374 (48.7 %) | impossible zero |
| Pima | skin thickness | 227 (29.6 %) | impossible zero |
| Pima | diastolic pressure | 35 (4.6 %) | impossible zero |
| Pima | BMI | 11 (1.4 %) | impossible zero |
| Pima | 2-hour glucose | 5 (0.7 %) | impossible zero |

Zeros in these Pima columns become missing values. Zero pregnancies is a real value and stays.
Missing values are replaced by the median of the training folds only.

## Which questionnaire answers the data can support

| Questionnaire answer | Cleveland | Pima |
|---|---|---|
| Age | yes | yes |
| Sex | yes | no, women only |
| Systolic pressure | yes | no, diastolic only |
| Total cholesterol | yes, converted to mmol/L (÷ 38.67) | no |
| BMI (height, weight) | no | yes |
| Fasting glucose | only above/below 120 mg/dL, excluded, see below | no, 2-hour OGTT value |
| Family history | no | no, a numeric pedigree score |
| HDL, smoking, activity, hypertension diagnosis | no | no |

**Six of the twelve answers influence no model.** The API lists them as `unused_inputs`.

High fasting glucose is excluded from the served cardiovascular model. In this referral sample its
coefficient is negative, so the report would tell people that high glucose lowers their risk. The
variant with glucose is kept in `ml/reports/baseline/metrics.json` for comparison.

## Known biases

- Both samples are small, old and selected. The share of ill people is far above that of the general
  population, so the probabilities are too high for it.
- Neither sample represents Kazakhstan, and men are absent from the diabetes data.
