"""Retrain everything from the raw public data (FR-10): python -m ml.train

Writes the reports to ml/reports/ and the served models to models/risk_model.json.
"""

from datetime import UTC, datetime

from ml.pipeline.datasets import DATASETS
from ml.train import baseline, candidate

VERSION = "0.3.0"
BUNDLE_PATH = baseline.ROOT / "models" / "risk_model.json"

if __name__ == "__main__":
    served = [name for name, dataset in DATASETS.items() if dataset.served]
    logistic, preferred = baseline.run_all(), candidate.run_all()
    if any(preferred[name] != "logistic_regression" for name in served):
        raise SystemExit("LightGBM is preferred now, but the service can only run logistic models")
    baseline.write_json(
        BUNDLE_PATH,
        {
            "schema_version": 1,
            "version": VERSION,
            "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
            "models": {name: logistic[name] for name in served},
        },
    )
