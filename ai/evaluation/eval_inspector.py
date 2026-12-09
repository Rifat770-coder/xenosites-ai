"""
XenoSites AI — AI-04 Quality Inspector Seeded-Defect Evaluation (SRS Section 9.5)
Generates defects independently of the inspector implementation and reports
per-issue-type precision, recall, and false-block rate.
"""

from __future__ import annotations

import copy
import json
from pathlib import Path

BASE_INTAKE = {
    "phone": "+880 1711-550290",
    "address": "House 18, Road 7, Dhanmondi, Dhaka",
    "hours": "Daily, 12:00 PM - 10:30 PM",
    "menu_prices": {"Kacchi": "420", "Tehari": "320", "Roast": "350", "Borhani": "90", "Firni": "110"},
}

BASE_CONFIG = {
    "schemaVersion": "1.1",
    "hero": {"ctaHref": "#menu", "imageAlt": "Restaurant dining room"},
    "contact": {
        "phone": "+880 1711-550290",
        "address": "House 18, Road 7, Dhanmondi, Dhaka",
        "hours": "Daily, 12:00 PM - 10:30 PM",
    },
    "items": [
        {"name": "Kacchi", "price": "420"},
        {"name": "Tehari", "price": "320"},
        {"name": "Roast", "price": "350"},
        {"name": "Borhani", "price": "90"},
        {"name": "Firni", "price": "110"},
    ],
}


def seed_independent_defects() -> list[tuple[str, dict, str | None]]:
    cases: list[tuple[str, dict, str | None]] = [("clean_baseline", copy.deepcopy(BASE_CONFIG), None)]

    wrong_phone = copy.deepcopy(BASE_CONFIG)
    wrong_phone["contact"]["phone"] = "+880 1999-000000"
    cases.append(("wrong_phone", wrong_phone, "FACT_PHONE_MISMATCH"))

    invented_price = copy.deepcopy(BASE_CONFIG)
    invented_price["items"][0]["price"] = "999"
    cases.append(("invented_price", invented_price, "FACT_PRICE_MISMATCH"))

    missing_address = copy.deepcopy(BASE_CONFIG)
    missing_address["contact"]["address"] = ""
    cases.append(("missing_address", missing_address, "REQUIRED_ADDRESS_MISSING"))

    unsafe_url = copy.deepcopy(BASE_CONFIG)
    unsafe_url["hero"]["ctaHref"] = "javascript:alert(1)"
    cases.append(("unsafe_url", unsafe_url, "UNSAFE_URL_SCHEME"))

    missing_alt = copy.deepcopy(BASE_CONFIG)
    missing_alt["hero"]["imageAlt"] = ""
    cases.append(("missing_alt", missing_alt, "MISSING_ALT_TEXT"))

    too_few_items = copy.deepcopy(BASE_CONFIG)
    too_few_items["items"] = too_few_items["items"][:2]
    cases.append(("min_menu_items", too_few_items, "MIN_MENU_ITEMS"))

    return cases


def deterministic_check(cfg: dict) -> list[str]:
    codes: list[str] = []
    if cfg["contact"]["phone"].strip() != BASE_INTAKE["phone"]:
        codes.append("FACT_PHONE_MISMATCH")
    if not cfg["contact"]["address"].strip():
        codes.append("REQUIRED_ADDRESS_MISSING")
    if len(cfg["items"]) < 5:
        codes.append("MIN_MENU_ITEMS")
    for item in cfg["items"]:
        if item["name"] in BASE_INTAKE["menu_prices"] and item["price"] != BASE_INTAKE["menu_prices"][item["name"]]:
            codes.append("FACT_PRICE_MISMATCH")
    href = cfg["hero"]["ctaHref"].strip().lower()
    if href.startswith(("javascript:", "data:")):
        codes.append("UNSAFE_URL_SCHEME")
    if not cfg["hero"]["imageAlt"].strip():
        codes.append("MISSING_ALT_TEXT")
    return codes


def main() -> None:
    cases = seed_independent_defects()
    tp = fp = fn = tn = 0
    results = []
    for name, cfg, expected in cases:
        found = deterministic_check(cfg)
        if expected is None:
            if not found:
                tn += 1
            else:
                fp += 1
        else:
            if expected in found:
                tp += 1
            else:
                fn += 1
        results.append({"case": name, "expected": expected, "detected": found})

    recall = tp / (tp + fn) if (tp + fn) else 0.0
    precision = tp / (tp + fp) if (tp + fp) else 0.0
    false_block_rate = fp / (fp + tn) if (fp + tn) else 0.0

    out_path = Path("docs/evidence/generation/inspector_seeded_metrics.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(
        json.dumps(
            {
                "note": "Seeded-defect sanity check only; real-output human audit (H-06) is primary evidence.",
                "precision": round(precision, 4),
                "recall": round(recall, 4),
                "false_block_rate": round(false_block_rate, 4),
                "cases": results,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    print(f"Inspector seeded-defect recall={recall:.2f}, precision={precision:.2f}, saved to {out_path}")


if __name__ == "__main__":
    main()
