"""Tune LightGBM, compare it with the logistic baseline and explain it with SHAP.

    python -m ml.train.candidate

Covers DIP-21 to DIP-23. Tuning and the choice of the served model use the training data only;
the held-out test set is used once, for the report in ml/reports/lightgbm/.
"""

import lightgbm
import numpy as np
import pandas as pd
import shap
from lightgbm import LGBMClassifier
from sklearn.model_selection import GridSearchCV, RepeatedStratifiedKFold, cross_val_score

from data.download import SOURCES, fetch
from ml.evaluate.metrics import evaluate, paired_auc_difference
from ml.pipeline.datasets import DATASETS, SEED, split
from ml.train.baseline import ROOT, SOURCE_OF, build_pipeline, fit, subgroup_report, write_json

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
    """The risk may only rise with every predictor: all of them are known risk factors."""

    def fit(self, X, y, **kwargs):
        self.set_params(monotone_constraints=[1] * X.shape[1])
        return super().fit(X, y, **kwargs)


def build_candidate(**parameters) -> LGBMClassifier:
    return MonotoneLGBM(
        random_state=SEED, deterministic=True, force_row_wise=True, n_jobs=1, verbose=-1,
        **parameters,
    )  # fmt: skip


def choose_served(baseline_auc: float, candidate_auc: float) -> str:
    gain = candidate_auc - baseline_auc
    return "lightgbm" if gain >= MINIMUM_GAIN else "logistic_regression"


def run(target_name: str) -> dict:
    dataset = DATASETS[target_name]
    train, test = split(dataset.load(fetch(SOURCES[SOURCE_OF[target_name]])))
    features = list(dataset.served_features)
    x_train, y_train, x_test = train[features], train["target"], test[features]
    y_test = test["target"].to_numpy()

    folds = RepeatedStratifiedKFold(n_splits=5, n_repeats=5, random_state=SEED)
    search = GridSearchCV(build_candidate(), GRID, scoring="roc_auc", cv=folds, n_jobs=-1).fit(
        x_train, y_train
    )
    baseline_auc = float(
        cross_val_score(build_pipeline(), x_train, y_train, cv=folds, scoring="roc_auc").mean()
    )
    model = search.best_estimator_
    probability = model.predict_proba(x_test)[:, 1]
    baseline_probability = fit(train, features).predict_proba(x_test)[:, 1]
    difference, interval = paired_auc_difference(y_test, probability, baseline_probability)
    shap_values = shap.TreeExplainer(model)(x_test).values
    if shap_values.ndim == 3:
        shap_values = shap_values[:, :, 1]
    return {
        "features": features,
        "best_parameters": search.best_params_,
        "cv_roc_auc_lightgbm": round(float(search.best_score_), 4),
        "cv_roc_auc_logistic": round(baseline_auc, 4),
        "served_model": choose_served(baseline_auc, float(search.best_score_)),
        "test": evaluate(y_test, probability, 0.5, float(y_train.mean())),
        "test_auc_difference_to_logistic": round(difference, 4),
        "test_auc_difference_ci95": [round(value, 4) for value in interval],
        "subgroups": subgroup_report(test, probability, dataset.subgroups),
        "mean_absolute_shap": {
            name: round(float(value), 4)
            for name, value in zip(features, np.abs(shap_values).mean(axis=0), strict=True)
        },
    }


def main() -> None:
    results = {name: run(name) for name in DATASETS}
    environment = {
        "lightgbm": lightgbm.__version__,
        "shap": shap.__version__,
        "pandas": pd.__version__,
        "seed": SEED,
        "minimum_gain": MINIMUM_GAIN,
    }
    write_json(REPORT_PATH, {"environment": environment, "targets": results})
    for name, result in results.items():
        print(
            f"{name}: CV AUC LightGBM {result['cv_roc_auc_lightgbm']:.3f}, "
            f"logistic {result['cv_roc_auc_logistic']:.3f} -> {result['served_model']}; "
            f"test AUC {result['test']['roc_auc']:.3f}, difference "
            f"{result['test_auc_difference_to_logistic']:+.3f} "
            f"{result['test_auc_difference_ci95']}"
        )


if __name__ == "__main__":
    main()
