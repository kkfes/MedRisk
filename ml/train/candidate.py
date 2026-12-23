"""LightGBM: tuning, comparison with logistic regression and SHAP (DIP-21 to DIP-23).

Tuning and the choice of the preferred model use the training data only. The held-out test set is
used once, for the report.
"""

import lightgbm
import numpy as np
import shap
from lightgbm import LGBMClassifier
from sklearn.base import clone
from sklearn.impute import SimpleImputer
from sklearn.model_selection import GridSearchCV, RepeatedStratifiedKFold, cross_val_score
from sklearn.pipeline import Pipeline

from ml.evaluate.metrics import evaluate, paired_auc_difference
from ml.pipeline.datasets import DATASETS, EXPECTED_SIGN, SEED, split
from ml.train.baseline import (
    ROOT,
    build_pipeline,
    fit,
    operating_threshold,
    subgroup_report,
    survey_weighted,
    write_json,
)

REPORT_PATH = ROOT / "ml" / "reports" / "lightgbm" / "metrics.json"
# A smaller gain in cross-validated AUC does not justify the more complex model.
MINIMUM_GAIN = 0.01
GRID = {
    "n_estimators": [50, 100, 200],
    "learning_rate": [0.03, 0.1],
    "num_leaves": [3, 7],
    "min_child_samples": [10, 30],
}


class MonotoneLGBM(LGBMClassifier):
    """Every predictor may only act in the direction known from medicine."""

    def fit(self, X, y, **kwargs):
        self.set_params(monotone_constraints=[EXPECTED_SIGN[name] for name in X])
        return super().fit(X, y, **kwargs)


def build_candidate(**parameters) -> Pipeline:
    # The same treatment of skipped answers as in the service. LightGBM could read missing values
    # itself, but in a survey they tell who missed the examination, which a user cannot tell.
    impute = SimpleImputer(strategy="median").set_output(transform="pandas")
    model = MonotoneLGBM(
        random_state=SEED, deterministic=True, force_row_wise=True, n_jobs=1, verbose=-1,
        **parameters,
    )  # fmt: skip
    return Pipeline([("impute", impute), ("model", model)])


def choose_served(baseline_auc: float, candidate_auc: float) -> str:
    gain = candidate_auc - baseline_auc
    return "lightgbm" if gain >= MINIMUM_GAIN else "logistic_regression"


def run(name: str) -> dict:
    dataset = DATASETS[name]
    train, test = split(dataset.load())
    features = list(dataset.features)
    x_train, y_train, x_test = train[features], train["target"], test[features]
    y_test = test["target"].to_numpy()

    # Small samples need repeated folds for a stable choice.
    repeats = 5 if len(train) < 5000 else 1
    folds = RepeatedStratifiedKFold(n_splits=5, n_repeats=repeats, random_state=SEED)
    grid = {f"model__{key}": values for key, values in GRID.items()}
    search = GridSearchCV(build_candidate(), grid, scoring="roc_auc", cv=folds, n_jobs=-1).fit(
        x_train, y_train
    )
    baseline_auc = float(
        cross_val_score(build_pipeline(), x_train, y_train, cv=folds, scoring="roc_auc").mean()
    )
    model = search.best_estimator_
    probability = model.predict_proba(x_test)[:, 1]
    baseline_probability = fit(train, features).predict_proba(x_test)[:, 1]
    difference, interval = paired_auc_difference(y_test, probability, baseline_probability)
    shap_values = shap.TreeExplainer(model["model"])(model["impute"].transform(x_test)).values
    if shap_values.ndim == 3:
        shap_values = shap_values[:, :, 1]
    threshold = operating_threshold(train, features, clone(model))
    test_metrics = evaluate(y_test, probability, threshold, float(y_train.mean()))
    report = {
        "features": features,
        "best_parameters": {
            key.removeprefix("model__"): value for key, value in search.best_params_.items()
        },
        "cv_roc_auc_lightgbm": round(float(search.best_score_), 4),
        "cv_roc_auc_logistic": round(baseline_auc, 4),
        "preferred_model": choose_served(baseline_auc, float(search.best_score_)),
        "test": test_metrics,
        "test_auc_difference_to_logistic": round(difference, 4),
        "test_auc_difference_ci95": [round(value, 4) for value in interval],
        "subgroups": subgroup_report(test, probability, dataset.subgroups),
        "mean_absolute_shap": {
            feature: round(float(value), 4)
            for feature, value in zip(features, np.abs(shap_values).mean(axis=0), strict=True)
        },
    }
    if "survey_weight" in test:
        report["test_survey_weighted"] = survey_weighted(test, probability)
    return report


def run_all() -> dict[str, str]:
    """Write the report and return the name of the preferred model of every dataset."""
    reports = {name: run(name) for name in DATASETS}
    environment = {
        "lightgbm": lightgbm.__version__,
        "shap": shap.__version__,
        "seed": SEED,
        "minimum_gain": MINIMUM_GAIN,
    }
    write_json(REPORT_PATH, {"environment": environment, "targets": reports})
    for name, report in reports.items():
        print(
            f"{name}: CV AUC LightGBM {report['cv_roc_auc_lightgbm']:.3f}, "
            f"logistic {report['cv_roc_auc_logistic']:.3f} -> {report['preferred_model']}; "
            f"test AUC {report['test']['roc_auc']:.3f}, difference "
            f"{report['test_auc_difference_to_logistic']:+.3f} "
            f"{report['test_auc_difference_ci95']}"
        )
    return {name: report["preferred_model"] for name, report in reports.items()}
