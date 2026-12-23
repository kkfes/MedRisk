"""Held-out evaluation: discrimination, calibration and bootstrap intervals."""

from pathlib import Path

import matplotlib
import numpy as np
from sklearn.calibration import calibration_curve
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, confusion_matrix, roc_auc_score, roc_curve

from ml.pipeline.datasets import SEED

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402


def calibration_line(target: np.ndarray, probability: np.ndarray) -> tuple[float, float]:
    """Slope and intercept of the outcome regressed on the logit (ideal: 1 and 0)."""
    clipped = np.clip(probability, 1e-6, 1 - 1e-6)
    logit = np.log(clipped / (1 - clipped)).reshape(-1, 1)
    model = LogisticRegression(C=1e9, max_iter=1000).fit(logit, target)
    return float(model.coef_[0, 0]), float(model.intercept_[0])


def sensitivity_specificity(
    target: np.ndarray, probability: np.ndarray, threshold: float
) -> tuple[float, float]:
    tn, fp, fn, tp = confusion_matrix(target, probability >= threshold, labels=[0, 1]).ravel()
    return tp / (tp + fn), tn / (tn + fp)


def resample(target: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Row numbers of one stratified bootstrap draw."""
    groups = (np.flatnonzero(target == 1), np.flatnonzero(target == 0))
    return np.concatenate([rng.choice(group, len(group)) for group in groups])


def paired_auc_difference(
    target: np.ndarray, candidate: np.ndarray, baseline: np.ndarray, repetitions: int = 1000
) -> tuple[float, tuple[float, float]]:
    """AUC(candidate) - AUC(baseline) on the same rows, with its 95 % bootstrap interval."""
    rng = np.random.default_rng(SEED)
    draws = []
    for _ in range(repetitions):
        rows = resample(target, rng)
        draws.append(
            roc_auc_score(target[rows], candidate[rows])
            - roc_auc_score(target[rows], baseline[rows])
        )
    low, high = np.percentile(draws, [2.5, 97.5])
    difference = roc_auc_score(target, candidate) - roc_auc_score(target, baseline)
    return float(difference), (float(low), float(high))


def evaluate(
    target: np.ndarray,
    probability: np.ndarray,
    threshold: float,
    prevalence: float,
    repetitions: int = 1000,
) -> dict:
    """All metrics of one test set. `prevalence` is the event share of the training data."""
    rng = np.random.default_rng(SEED)
    draws = []
    for _ in range(repetitions):
        index = resample(target, rng)
        y, p = target[index], probability[index]
        draws.append(
            (roc_auc_score(y, p), brier_score_loss(y, p), *sensitivity_specificity(y, p, threshold))
        )
    low, high = np.percentile(draws, [2.5, 97.5], axis=0)

    def interval(column: int) -> list[float]:
        return [round(float(low[column]), 4), round(float(high[column]), 4)]

    slope, intercept = calibration_line(target, probability)
    sensitivity, specificity = sensitivity_specificity(target, probability, threshold)
    return {
        "n": len(target),
        "events": int(target.sum()),
        "roc_auc": round(float(roc_auc_score(target, probability)), 4),
        "roc_auc_ci95": interval(0),
        "brier": round(float(brier_score_loss(target, probability)), 4),
        "brier_ci95": interval(1),
        "brier_prevalence_reference": round(float(np.mean((target - prevalence) ** 2)), 4),
        "calibration_slope": round(slope, 3),
        "calibration_intercept": round(intercept, 3),
        "threshold": round(threshold, 4),
        "sensitivity": round(float(sensitivity), 4),
        "sensitivity_ci95": interval(2),
        "specificity": round(float(specificity), 4),
        "specificity_ci95": interval(3),
        "bootstrap_repetitions": repetitions,
    }


def save_plots(target: np.ndarray, probability: np.ndarray, title: str, path: Path) -> None:
    figure, (roc, reliability) = plt.subplots(1, 2, figsize=(10, 4.5))
    false_positive, true_positive, _ = roc_curve(target, probability)
    roc.plot(false_positive, true_positive, color="#2a5db0")
    roc.set(xlabel="1 - specificity", ylabel="Sensitivity", title="ROC curve, test set")
    observed, predicted = calibration_curve(target, probability, n_bins=5, strategy="quantile")
    reliability.plot(predicted, observed, marker="o", color="#2a5db0")
    reliability.set(
        xlabel="Predicted probability", ylabel="Observed share", title="Calibration, 5 equal groups"
    )
    for axis in (roc, reliability):
        axis.plot([0, 1], [0, 1], linestyle="--", color="#888888", linewidth=1)
        axis.set(xlim=(0, 1), ylim=(0, 1.02))
    figure.suptitle(title)
    figure.tight_layout()
    figure.savefig(path, dpi=130, metadata={"Software": None})
    plt.close(figure)
