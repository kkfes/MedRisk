"""Plain logistic regression: the baseline of every dataset (DIP-15), not served since 0.4.0."""

import json
import platform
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

from ml.evaluate.metrics import evaluate, save_plots
from ml.pipeline.datasets import DATASETS, SEED, split

ROOT = Path(__file__).resolve().parents[2]
REPORT_DIR = ROOT / "ml" / "reports" / "baseline"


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


def weights_for_fit(weight: pd.Series | None) -> dict | None:
    return None if weight is None else {"sample_weight": weight.to_numpy()}


def out_of_fold(
    train: pd.DataFrame, features: list[str], estimator=None, weight: pd.Series | None = None
) -> np.ndarray:
    """Training predictions made by models that have not seen the row."""
    return cross_val_predict(
        estimator or build_pipeline(),
        train[features],
        train["target"],
        cv=folds(),
        method="predict_proba",
        params=weights_for_fit(weight),
    )[:, 1]


def category_thresholds(
    train: pd.DataFrame, features: list[str], estimator=None, weight: pd.Series | None = None
) -> list[float]:
    """Quartiles of the study sample: the categories are relative, not clinical."""
    probability = out_of_fold(train, features, estimator, weight)
    return [float(q) for q in np.quantile(probability, [0.25, 0.5, 0.75])]


def operating_threshold(
    train: pd.DataFrame, features: list[str], estimator=None, weight: pd.Series | None = None
) -> float:
    """The Youden threshold, chosen on the training data only."""
    probability = out_of_fold(train, features, estimator, weight)
    false_positive, true_positive, thresholds = roc_curve(train["target"], probability)
    return float(thresholds[np.argmax(true_positive - false_positive)])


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


def survey_weighted(test: pd.DataFrame, probability: np.ndarray) -> dict:
    """The same test set weighted to represent the adult population of the USA."""
    target, weight = test["target"].to_numpy(), test["survey_weight"].to_numpy()
    return {
        "roc_auc": round(float(roc_auc_score(target, probability, sample_weight=weight)), 4),
        "observed_share": round(float(np.average(target, weights=weight)), 4),
        "predicted_share": round(float(np.average(probability, weights=weight)), 4),
    }


def run(name: str) -> dict:
    dataset = DATASETS[name]
    frame = dataset.load()
    train, test = split(frame)
    used = pd.concat([train, test])
    prevalence = float(train["target"].mean())
    y_test = test["target"].to_numpy()

    predictors = [column for column in frame if column not in ("target", "survey_weight")]
    main_features = list(dataset.features)
    feature_sets = {"main": main_features} | {
        reference: list(features) or predictors
        for reference, features in dataset.references.items()
    }
    experiments = {}
    for experiment, features in feature_sets.items():
        pipeline = fit(train, features)
        probability = pipeline.predict_proba(test[features])[:, 1]
        cv_auc = cross_val_score(
            build_pipeline(), train[features], train["target"], cv=folds(), scoring="roc_auc"
        )
        result = {
            "features": features,
            "standardized_coefficients": {
                feature: round(float(value), 4)
                for feature, value in zip(features, pipeline["model"].coef_[0], strict=True)
            },
            "cv_roc_auc_mean": round(float(cv_auc.mean()), 4),
            "cv_roc_auc_std": round(float(cv_auc.std()), 4),
            "test": evaluate(y_test, probability, operating_threshold(train, features), prevalence),
            "subgroups": subgroup_report(test, probability, dataset.subgroups),
        }
        if "survey_weight" in test:
            result["test_survey_weighted"] = survey_weighted(test, probability)
        experiments[experiment] = result
        if experiment == "main":
            save_plots(y_test, probability, f"{name}: {dataset.title}", REPORT_DIR / f"{name}.png")

    return {
        "dataset": dataset.title,
        "outcome": dataset.outcome,
        "served": dataset.served,
        "n": len(used),
        "n_train": len(train),
        "events_train": int(train["target"].sum()),
        "missing_share": {
            feature: round(float(used[feature].isna().mean()), 4) for feature in predictors
        },
        "experiments": experiments,
    }


def write_json(path: Path, content: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(content, indent=2) + "\n", encoding="utf-8", newline="\n")


def environment() -> dict:
    return {
        "python": platform.python_version(),
        "scikit_learn": sklearn.__version__,
        "numpy": np.__version__,
        "pandas": pd.__version__,
        "seed": SEED,
    }


def run_all() -> None:
    """Write the reports of all datasets."""
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    reports = {name: run(name) for name in DATASETS}
    write_json(REPORT_DIR / "metrics.json", {"environment": environment(), "targets": reports})
    for name, report in reports.items():
        for experiment, result in report["experiments"].items():
            test = result["test"]
            print(
                f"{name:9} {experiment:18} CV AUC {result['cv_roc_auc_mean']:.3f} | "
                f"test AUC {test['roc_auc']:.3f} {test['roc_auc_ci95']} | "
                f"Brier {test['brier']:.3f} (prevalence {test['brier_prevalence_reference']:.3f})"
            )
