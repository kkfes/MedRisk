# Data

`python -m data.download` (from the repository root) puts the public datasets into `data/raw/`,
which is git-ignored: NHANES (about 100 MB), Cleveland and Pima. Every file is verified by its SHA-256. Training downloads them
automatically when they are missing. What the data can and cannot support is described in the
[data-quality report](../docs/ml/data-quality-report.md).

**Policy:** public, de-identified datasets only. No real personal medical data may ever be
committed to this repository (see `.gitignore` and `CONTRIBUTING.md` §4).
