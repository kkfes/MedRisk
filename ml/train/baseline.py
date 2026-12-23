"""Train and evaluate the logistic-regression baselines (DIP-15).

    python -m ml.train.baseline

Writes the reports to ml/reports/baseline/ and the served bundle to models/risk_model.json.
"""

import json
import platform
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pandas as pd
import sklearn
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, roc_curve
from sklearn.model_selection import StratifiedKFold, cross_val_predict, cross_val_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from data.download import SOURCES, fetch
from ml.evaluate.metrics import evaluate, save_plots
from ml.pipeline.datasets import DATASETS, SEED, split

ROOT = Path(__file__).resolve().parents[2]
REPORT_DIR = ROOT / "ml" / "reports" / "baseline"
BUNDLE_PATH = ROOT / "models" / "risk_model.json"
VERSION = "0.1.0-baseline"
SOURCE_OF = {"cvd": "cleveland", "t2d": "pima"}


def build_pipeline() -> Pipeline:
    return Pipeline(
        [
            ("impute", SimpleImputer(strategy="median")),
            ("scale", StandardScaler()),
            ("model", LogisticRegression(max_iter=1000)),
        ]
    )


def folds() -> StratifiedKFold:
    return StratifiedKFold(5, shuffle=True, random_state=SEED)


def fit(train: pd.DataFrame, features: list[str]) -> Pipeline:
    return build_pipeline().fit(train[features], train["target"])


def out_of_fold(train: pd.DataFrame, features: list[str]) -> np.ndarray:
    """Training predictions made by models that have not seen the row."""
    return cross_val_predict(
        build_pipeline(), train[features], train["target"], cv=folds(), method="predict_proba"
    )[:, 1]


def category_thresholds(train: pd.DataFrame, features: list[str]) -> list[float]:
    """Quartiles of the study sample: the categories are relative, not clinical."""
    return [float(q) for q in np.quantile(out_of_fold(train, features), [0.25, 0.5, 0.75])]


def operating_threshold(train: pd.DataFrame, features: list[str]) -> float:
    """The Youden threshold, chosen on the training data only."""
    probability = out_of_fold(train, features)
    false_positive, true_positive, thresholds = roc_curve(train["target"], probability)
    return float(thresholds[np.argmax(true_positive - false_positive)])


def export_model(pipeline: Pipeline, train: pd.DataFrame, features: list[str]) -> dict:
    """The numbers needed for a prediction, so that the server needs no scikit-learn."""
    impute, scale, model = (pipeline.named_steps[name] for name in ("impute", "scale", "model"))
    return {
        "intercept": float(model.intercept_[0]),
        "features": [
            {
                "name": name,
                "median": float(impute.statistics_[i]),
                "mean": float(scale.mean_[i]),
                "scale": float(scale.scale_[i]),
                "coefficient": float(model.coef_[0, i]),
                "min": float(train[name].min()),
                "max": float(train[name].max()),
            }
            for i, name in enumerate(features)
        ],
    }


def subgroup_report(test: pd.DataFrame, probability: np.ndarray, subgroups: dict) -> dict:
    report = {}
    for name, condition in subgroups.items():
        mask = condition(test).to_numpy()
        target = test["target"].to_numpy()[mask]
        events = int(target.sum())
        estimable = min(events, len(target) - events) >= 5
        report[name] = {
            "n": len(target),
            "events": events,
            "roc_auc": round(float(roc_auc_score(target, probability[mask])), 4)
            if estimable
            else None,
        }
    return report


def run(target_name: str) -> tuple[dict, dict]:
    dataset = DATASETS[target_name]
    source = SOURCES[SOURCE_OF[target_name]]
    frame = dataset.load(fetch(source))
    train, test = split(frame)
    prevalence = float(train["target"].mean())
    y_test = test["target"].to_numpy()

    feature_sets = {
        "served": list(dataset.served_features),
        # Reference only: every questionnaire answer, including the one with a misleading sign.
        **(
            {"served_plus_glucose": [*dataset.served_features, "glucose_high"]}
            if "glucose_high" in frame
            else {}
        ),
        # Reference only: contains clinical measurements the questionnaire does not collect.
        "all_study_features": [column for column in frame.columns if column != "target"],
    }
    experiments = {}
    for name, features in feature_sets.items():
        pipeline = fit(train, features)
        probability = pipeline.predict_proba(test[features])[:, 1]
        cv_auc = cross_val_score(
            build_pipeline(), train[features], train["target"], cv=folds(), scoring="roc_auc"
        )
        experiments[name] = {
            "features": features,
            "cv_roc_auc_mean": round(float(cv_auc.mean()), 4),
            "cv_roc_auc_std": round(float(cv_auc.std()), 4),
            "test": evaluate(y_test, probability, operating_threshold(train, features), prevalence),
            "subgroups": subgroup_report(test, probability, dataset.subgroups),
        }
        if name == "served":
            served = export_model(pipeline, train, features)
            save_plots(
                y_test, probability, f"{dataset.title}: served baseline",
                REPORT_DIR / f"{target_name}.png",
            )  # fmt: skip

    test_metrics = experiments["served"]["test"]
    report = {
        "dataset": dataset.title,
        "source_sha256": source.sha256,
        "outcome": dataset.outcome,
        "n": len(frame),
        "n_train": len(train),
        "events_train": int(train["target"].sum()),
        "experiments": experiments,
        "test_row_numbers": sorted(int(i) for i in test.index),
    }
    bundle = {
        "algorithm": "logistic_regression",
        "dataset": dataset.title,
        "outcome": dataset.outcome,
        "horizon_years": None,
        "category_thresholds": category_thresholds(train, feature_sets["served"]),
        "metrics": {key: test_metrics[key] for key in ("roc_auc", "roc_auc_ci95", "brier")},
        **served,
    }
    return report, bundle


def write_json(path: Path, content: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(content, indent=2) + "\n", encoding="utf-8", newline="\n")


def main() -> None:
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    results = {name: run(name) for name in DATASETS}
    environment = {
        "python": platform.python_version(),
        "scikit_learn": sklearn.__version__,
        "numpy": np.__version__,
        "pandas": pd.__version__,
        "seed": SEED,
    }
    write_json(
        REPORT_DIR / "metrics.json",
        {
            "model_version": VERSION,
            "environment": environment,
            "targets": {name: report for name, (report, _) in results.items()},
        },
    )
    write_json(
        BUNDLE_PATH,
        {
            "schema_version": 1,
            "version": VERSION,
            "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
            "models": {name: bundle for name, (_, bundle) in results.items()},
        },
    )
    for name, (report, _) in results.items():
        for experiment, result in report["experiments"].items():
            test = result["test"]
            print(
                f"{name:4} {experiment:19} CV AUC {result['cv_roc_auc_mean']:.3f} | "
                f"test AUC {test['roc_auc']:.3f} {test['roc_auc_ci95']} | "
                f"Brier {test['brier']:.3f} (prevalence {test['brier_prevalence_reference']:.3f})"
            )


if __name__ == "__main__":
    main()
