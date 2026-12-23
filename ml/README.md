# ML pipeline

```
ml/pipeline/   # NHANES and benchmark datasets, the frozen split
ml/train/      # baseline.py (logistic regression, served), candidate.py (LightGBM, SHAP)
ml/evaluate/   # metrics, bootstrap intervals, calibration, plots
ml/reports/    # committed results
```

From the repository root, after `pip install -r requirements-dev.txt`:

```bash
python -m ml.train     # about two minutes; writes ml/reports/ and models/risk_model.json
```

Results: [evaluation report](../docs/evaluation/evaluation-report.md) ·
[model card](../docs/ml/model-card.md) · [data quality](../docs/ml/data-quality-report.md)
