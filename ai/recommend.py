"""
XenoSites AI — AI-02 Template Recommender Evaluation Harness (SRS Section 9.3)
Requires >=30 human-labeled briefs in ai/datasets/recommendation_labeling_template.csv (H-05).
"""

from __future__ import annotations

import csv
import math
from pathlib import Path


def dcg_at_k(relevances: list[float], k: int = 3) -> float:
    return sum(rel / math.log2(idx + 2) for idx, rel in enumerate(relevances[:k]))


def ndcg_at_k(ranked_slugs: list[str], gold_ranks: list[str], k: int = 3) -> float:
    rel_map = {slug: (3 - idx) for idx, slug in enumerate(gold_ranks[:3]) if slug}
    rels = [float(rel_map.get(s, 0.0)) for s in ranked_slugs[:k]]
    ideal = sorted(rel_map.values(), reverse=True)[:k]
    denom = dcg_at_k([float(x) for x in ideal], k)
    return round(dcg_at_k(rels, k) / denom, 4) if denom > 0 else 0.0


def main() -> None:
    label_path = Path("ai/datasets/recommendation_labeling_template.csv")
    with label_path.open("r", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    if len(rows) < 30:
        raise SystemExit(
            f"STOPPED (H-05): Found {len(rows)} labeled recommendation briefs; SRS requires >=30."
        )
    print(f"Loaded {len(rows)} labeled briefs ready for MRR / NDCG@3 evaluation.")


if __name__ == "__main__":
    main()
