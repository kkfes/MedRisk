"""The served models (since version 0.4.0): logistic regression whose slopes may change twice.

Kidney disease, for example, hardly depends on age below 60 and strongly above it, which one
straight line cannot express. Every measured answer gets three straight pieces, joined at the
thirds of the training sample. No piece may point against medical knowledge, so a healthier answer
never raises an estimate. The survey weights make the training sample resemble the population.

Since version 0.5.0 every combination of skipped answers has a model of its own, trained without
these answers. Before, a skipped answer counted as the median of the survey, and the kidney
estimates of older people without a pressure value were too low.
"""

from itertools import combinations

import numpy as np
import pandas as pd
from scipy.optimize import minimize
from sklearn.base import BaseEstimator, ClassifierMixin
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import cross_val_score

from data.download import fetch_nhanes
from ml.evaluate.metrics import evaluate, paired_auc_difference, save_plots
from ml.pipeline import nhanes
from ml.pipeline.datasets import DATASETS, EXPECTED_SIGN, LIVER_TESTS, SKIPPABLE, split
from ml.train import baseline
from ml.train.baseline import (
    ROOT,
    category_thresholds,
    environment,
    folds,
    operating_threshold,
    subgroup_report,
    survey_weighted,
    weights_for_fit,
    write_json,
)

REPORT_DIR = ROOT / "ml" / "reports" / "served"
LATER_SURVEY = "NHANES August 2021 to August 2023"
MEASURED = (
    "age", "bmi", "systolic_bp", "pulse", "total_cholesterol", "hdl_cholesterol", *LIVER_TESTS,
)  # fmt: skip
# A few people have values twenty times higher than others, so the models see the logarithm.
LOGARITHMIC = LIVER_TESTS


def to_scale(X: pd.DataFrame) -> pd.DataFrame:
    return X.assign(**{name: np.log(X[name]) for name in X if name in LOGARITHMIC})


def pieces(values: np.ndarray, knots: list[float]) -> np.ndarray:
    """One column per straight piece. The columns add up to the value."""
    edges = [-np.inf, *knots, np.inf]
    return np.column_stack(
        [
            np.clip(values, low, high) - (low if np.isfinite(low) else 0)
            for low, high in zip(edges[:-1], edges[1:], strict=True)
        ]
    )


class CurvedLogisticRegression(ClassifierMixin, BaseEstimator):
    """Skipped answers get the median. The penalty is the one of scikit-learn with C = 1."""

    def fit(self, X: pd.DataFrame, y, sample_weight=None):
        y = np.asarray(y, dtype=float)
        weight = np.ones(len(y)) if sample_weight is None else np.asarray(sample_weight)
        weight = weight / weight.mean()
        self.classes_ = np.array([0, 1])
        self.features_ = list(X)
        X = to_scale(X)
        self.medians_ = X.median()
        filled = X.fillna(self.medians_)
        self.knots_ = {
            name: np.unique(np.quantile(filled[name], [0.33, 0.67])).tolist()
            if name in MEASURED
            else []
            for name in self.features_
        }
        columns = self._columns(X)
        mean, scale = columns.mean(axis=0), columns.std(axis=0)
        design = np.column_stack([np.ones(len(y)), (columns - mean) / scale])

        def loss(beta):
            logit = design @ beta
            penalised = np.r_[0, beta[1:]]
            residual = weight * (1 / (1 + np.exp(-logit)) - y)
            value = weight @ (np.logaddexp(0, logit) - y * logit) + penalised @ penalised / 2
            return value / len(y), (design.T @ residual + penalised) / len(y)

        bounds = [(None, None)]
        for name in self.features_:
            allowed = (0, None) if EXPECTED_SIGN[name] > 0 else (None, 0)
            bounds += [allowed] * (len(self.knots_[name]) + 1)
        start = np.zeros(design.shape[1])
        result = minimize(
            loss, start, jac=True, method="L-BFGS-B", bounds=bounds, options={"maxiter": 1000}
        )
        if not result.success:
            raise RuntimeError(f"The training did not converge: {result.message}")
        self.coef_ = result.x[1:] / scale
        self.intercept_ = float(result.x[0] - self.coef_ @ mean)
        return self

    def transform(self, X: pd.DataFrame) -> np.ndarray:
        return self._columns(to_scale(X))

    def _columns(self, X: pd.DataFrame) -> np.ndarray:
        filled = X[self.features_].fillna(self.medians_)
        return np.column_stack(
            [pieces(filled[name].to_numpy(), self.knots_[name]) for name in self.features_]
        )

    def predict_proba(self, X: pd.DataFrame) -> np.ndarray:
        probability = 1 / (1 + np.exp(-(self.intercept_ + self.transform(X) @ self.coef_)))
        return np.column_stack([1 - probability, probability])

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        return (self.predict_proba(X)[:, 1] >= 0.5).astype(int)

    def slopes(self) -> dict[str, list[float]]:
        """Change of the log-odds per unit in every piece."""
        result, start = {}, 0
        for name in self.features_:
            end = start + len(self.knots_[name]) + 1
            result[name] = [float(value) for value in self.coef_[start:end]]
            start = end
        return result


def export_model(model: CurvedLogisticRegression, train: pd.DataFrame) -> dict:
    """The numbers needed for a prediction, so that the server needs no scikit-learn."""
    features, intercept = [], model.intercept_
    scaled = to_scale(train[model.features_])
    for name, slopes in model.slopes().items():
        logarithm = name in LOGARITHMIC

        def in_unit(value: float, logarithm: bool = logarithm) -> float:
            return float(np.exp(value) if logarithm else value)

        filled = scaled[name].fillna(model.medians_[name])
        average_effect = float((pieces(filled.to_numpy(), model.knots_[name]) @ slopes).mean())
        intercept += average_effect
        features.append(
            {
                "name": name,
                "logarithm": logarithm,
                # In the unit of the answer; for a logarithm the mean is the geometric one.
                "median": in_unit(model.medians_[name]),
                "mean": in_unit(filled.mean()),
                "min": float(train[name].min()),
                "max": float(train[name].max()),
                "knots": model.knots_[name],
                "slopes": slopes,
                # The contribution of an answer is its effect minus this average.
                "average_effect": average_effect,
            }
        )
    return {"intercept": intercept, "features": features}


def check(
    frame: pd.DataFrame, model, reference, features: list[str], threshold: float, prevalence: float
) -> dict:
    """The metrics on people the model has not seen, next to the plain logistic regression."""
    target = frame["target"].to_numpy()
    probability = model.predict_proba(frame[features])[:, 1]
    reference_probability = reference.predict_proba(frame[features])[:, 1]
    difference, interval = paired_auc_difference(target, probability, reference_probability)
    return {
        "metrics": evaluate(target, probability, threshold, prevalence),
        "plain_logistic_roc_auc": round(float(roc_auc_score(target, reference_probability)), 4),
        "auc_difference_to_plain_logistic": round(difference, 4),
        "auc_difference_ci95": [round(value, 4) for value in interval],
        "survey_weighted": survey_weighted(frame, probability),
        "plain_logistic_survey_weighted": survey_weighted(frame, reference_probability),
    }


def answered_sets(features: list[str]) -> list[list[str]]:
    """The full list and what is left of it for every combination of skipped answers."""
    optional = [name for name in features if name in (*SKIPPABLE, *LIVER_TESTS)]
    return [
        [name for name in features if name not in skipped]
        for count in range(len(optional) + 1)
        for skipped in combinations(optional, count)
    ]


def compare_answers(
    train: pd.DataFrame, parts: dict[str, pd.DataFrame], sets: dict[str, list[str]]
) -> dict:
    """The served model against the models for people who skip answers or know more."""
    report = {}
    for title, features in sets.items():
        weight = train["survey_weight"]
        model = CurvedLogisticRegression().fit(train[features], train["target"], weight)
        cv_auc = cross_val_score(
            CurvedLogisticRegression(), train[features], train["target"],
            cv=folds(), scoring="roc_auc", params=weights_for_fit(weight),
        )  # fmt: skip
        report[title] = {"features": features, "cv_roc_auc_mean": round(float(cv_auc.mean()), 4)}
        for part, frame in parts.items():
            probability = model.predict_proba(frame[features])[:, 1]
            weighted = survey_weighted(frame, probability)
            report[title][part] = {
                "roc_auc": round(float(roc_auc_score(frame["target"], probability)), 4),
                "observed_share": weighted["observed_share"],
                "predicted_share": weighted["predicted_share"],
            }
    return report


def run(name: str) -> tuple[dict, dict]:
    dataset = DATASETS[name]
    train, test = split(dataset.load())
    later = nhanes.examined(nhanes.load(fetch_nhanes(), name, cycles=(nhanes.LATER_CYCLE,)))
    features, weight = list(dataset.features), train["survey_weight"]
    model = CurvedLogisticRegression().fit(train[features], train["target"], weight)
    reference = baseline.fit(train, features)
    cv_auc = cross_val_score(
        CurvedLogisticRegression(), train[features], train["target"],
        cv=folds(), scoring="roc_auc", params=weights_for_fit(weight),
    )  # fmt: skip
    threshold = operating_threshold(train, features, CurvedLogisticRegression(), weight)
    checked = (model, reference, features, threshold, float(train["target"].mean()))
    probability = model.predict_proba(test[features])[:, 1]
    save_plots(
        test["target"].to_numpy(),
        probability,
        f"{name}: {dataset.title}",
        REPORT_DIR / f"{name}.png",
    )
    variants = [
        export_model(
            CurvedLogisticRegression().fit(train[answered], train["target"], weight), train
        )
        for answered in answered_sets([*features, *dataset.second_step])
    ]
    sets = {"skipped": [feature for feature in features if feature not in SKIPPABLE]}
    if dataset.second_step:
        sets["with_second_step"] = [*features, *dataset.second_step]
    report = {
        "features": features,
        "cv_roc_auc_mean": round(float(cv_auc.mean()), 4),
        "cv_roc_auc_std": round(float(cv_auc.std()), 4),
        "test": check(test, *checked) | {
            "subgroups": subgroup_report(test, probability, dataset.subgroups)
        },
        "other_answers": compare_answers(train, {"test": test, "later_survey": later}, sets),
        "later_survey": check(later, *checked) | {
            "dataset": LATER_SURVEY,
            "subgroups": subgroup_report(
                later, model.predict_proba(later[features])[:, 1], dataset.subgroups
            ),
        },
    }  # fmt: skip
    metrics = report["test"]["metrics"]
    bundle = {
        "algorithm": "curved_logistic_regression",
        "dataset": dataset.title,
        "outcome": dataset.outcome,
        "horizon_years": None,
        "category_thresholds": category_thresholds(
            train, features, CurvedLogisticRegression(), weight
        ),
        "metrics": {key: metrics[key] for key in ("roc_auc", "roc_auc_ci95", "brier")},
        "variants": variants,
    }
    return report, bundle


def run_all() -> dict[str, dict]:
    """Write the report of the served models and return them for the bundle."""
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    results = {name: run(name) for name, dataset in DATASETS.items() if dataset.served}
    reports = {name: report for name, (report, _) in results.items()}
    write_json(REPORT_DIR / "metrics.json", {"environment": environment(), "targets": reports})
    for name, report in reports.items():
        for part in ("test", "later_survey"):
            result = report[part]
            print(
                f"{name} served, {part}: CV AUC {report['cv_roc_auc_mean']:.3f} | "
                f"AUC {result['metrics']['roc_auc']:.4f} {result['metrics']['roc_auc_ci95']}, "
                f"plain logistic {result['plain_logistic_roc_auc']:.4f}, "
                f"difference {result['auc_difference_ci95']}"
            )
    return {name: bundle for name, (_, bundle) in results.items()}
