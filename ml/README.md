# ML pipeline

```
ml/pipeline/   # loading, cleaning, the frozen split
ml/train/      # baseline.py (logistic regression, served), candidate.py (LightGBM, SHAP)
ml/evaluate/   # metrics, bootstrap intervals, calibration, plots
ml/reports/    # committed results
```

From the repository root, after `pip install -r requirements-dev.txt`:

```bash
python -m ml.train.baseline     # writes ml/reports/baseline/ and models/risk_model.json
python -m ml.train.candidate    # writes ml/reports/lightgbm/
```

Results: [evaluation report](../docs/evaluation/evaluation-report.md) ·
[model card](../docs/ml/model-card.md) · [data quality](../docs/ml/data-quality-report.md)
