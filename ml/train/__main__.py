"""Retrain everything from the raw public data (FR-10): python -m ml.train

Writes the reports to ml/reports/ and the served models to models/risk_model.json.
"""

from datetime import UTC, datetime

from ml.train import baseline, candidate, curves

VERSION = "0.5.0"
BUNDLE_PATH = baseline.ROOT / "models" / "risk_model.json"

if __name__ == "__main__":
    baseline.run_all()
    preferred = candidate.run_all()
    served = curves.run_all()
    if any(preferred[name] != "logistic_regression" for name in served):
        raise SystemExit("LightGBM is preferred now, but the service cannot run it")
    baseline.write_json(
        BUNDLE_PATH,
        {
            "schema_version": 3,
            "version": VERSION,
            "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
            "models": served,
        },
    )
