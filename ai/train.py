"""
XenoSites AI — AI-01 Business Classifier Training & Evaluation (SRS Sections 8 & 9.2)

Usage (once Python 3.11+ is installed and H-04 test rows are supplied):
  python ai/train.py --train ai/datasets/train.csv --test ai/datasets/test_non_synthetic_template.csv
"""

from __future__ import annotations

import argparse
import csv
import json
from collections import Counter
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.pipeline import FeatureUnion, Pipeline

CLASSES = ["restaurant", "salon", "education", "cleaning", "photography", "other"]
SEED = 42


def load_rows(path: Path) -> list[dict]:
    with path.open("r", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def assert_zero_synthetic_in_test(test_rows: list[dict]) -> None:
    bad = [r["id"] for r in test_rows if str(r.get("synthetic", "")).strip().lower() == "true"]
    if bad:
        raise ValueError(f"DATA LEAKAGE ERROR: Test set contains synthetic rows: {bad[:5]}")


def expected_calibration_error(y_true: list[str], probs: np.ndarray, classes: list[str], bins: int = 10) -> float:
    confidences = probs.max(axis=1)
    preds = [classes[i] for i in probs.argmax(axis=1)]
    correct = np.array([1.0 if p == t else 0.0 for p, t in zip(preds, y_true)])
    ece = 0.0
    for b in range(bins):
        lo, hi = b / bins, (b + 1) / bins
        mask = (confidences > lo) & (confidences <= hi)
        if mask.any():
            ece += abs(correct[mask].mean() - confidences[mask].mean()) * (mask.sum() / len(y_true))
    return round(float(ece), 4)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--train", type=Path, required=True)
    parser.add_argument("--test", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=Path("docs/evidence/classification/metrics.json"))
    args = parser.parse_args()

    train_rows = load_rows(args.train)
    test_rows = load_rows(args.test)

    if len(test_rows) < 100:
        raise SystemExit(
            f"STOPPED (H-04): Found {len(test_rows)} non-synthetic test rows; SRS requires >=100. "
            "Do NOT fabricate test rows."
        )

    assert_zero_synthetic_in_test(test_rows)

    x_train = [r["text"] for r in train_rows]
    y_train = [r["label"] for r in train_rows]
    x_test = [r["text"] for r in test_rows]
    y_test = [r["label"] for r in test_rows]

    # TF-IDF (word + char n-grams fit on train ONLY) + Logistic Regression
    pipe = Pipeline(
        [
            (
                "features",
                FeatureUnion(
                    [
                        ("word", TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True)),
                        ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=3)),
                    ]
                ),
            ),
            ("clf", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=SEED)),
        ]
    )
    pipe.fit(x_train, y_train)

    probs = pipe.predict_proba(x_test)
    model_classes = list(pipe.named_steps["clf"].classes_)
    preds = [model_classes[i] for i in probs.argmax(axis=1)]

    # Baseline 1: Majority class
    majority_label = Counter(y_train).most_common(1)[0][0]
    maj_preds = [majority_label] * len(y_test)

    # Abstention curve
    curve = []
    for thresh in [0.4, 0.5, 0.6, 0.62, 0.7, 0.8]:
        covered_idx = [
            i for i, p in enumerate(probs)
            if p.max() >= thresh and model_classes[p.argmax()] != "other"
        ]
        cov = len(covered_idx) / len(y_test)
        acc = (
            accuracy_score([y_test[i] for i in covered_idx], [preds[i] for i in covered_idx])
            if covered_idx
            else 0.0
        )
        curve.append({"threshold": thresh, "coverage": round(cov, 4), "covered_accuracy": round(acc, 4)})

    report = {
        "seed": SEED,
        "train_size": len(train_rows),
        "test_size": len(test_rows),
        "zero_synthetic_in_test_verified": True,
        "model": {
            "accuracy": round(float(accuracy_score(y_test, preds)), 4),
            "macro_f1": round(float(f1_score(y_test, preds, average="macro", zero_division=0)), 4),
            "ece": expected_calibration_error(y_test, probs, model_classes),
            "per_class": classification_report(y_test, preds, output_dict=True, zero_division=0),
            "confusion_matrix": confusion_matrix(y_test, preds, labels=CLASSES).tolist(),
            "abstention_curve": curve,
        },
        "baselines": {
            "majority_class": {
                "label": majority_label,
                "accuracy": round(float(accuracy_score(y_test, maj_preds)), 4),
                "macro_f1": round(float(f1_score(y_test, maj_preds, average="macro", zero_division=0)), 4),
            }
        },
    }

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Saved real classification metrics to {args.out}")


if __name__ == "__main__":
    main()
