#!/usr/bin/env python3
"""
Build the clustering-ready (min-max scaled) dataset expected by
DiscountMate_Clustering_Model.ipynb.

Input : Data/cleaned_synthetic_users_20260831.csv  (output of clean_discountmate_data.py)
Output: discountmate_clustering_ready_minmax_20260831.csv  (next to the notebook)

The output has 15 columns: user_pseudo_id, reporting_window_start,
reporting_window_end, and the 12 behavioural features min-max scaled to 0-1
with an "mm_" prefix. IDs and dates are kept for joins but are not model features.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd
from sklearn.preprocessing import MinMaxScaler

FEATURES = [
    "sessions_count",
    "avg_engagement_time_sec",
    "pageviews_per_session",
    "compare_ratio",
    "specials_ratio",
    "mylists_ratio",
    "category_browse_ratio",
    "product_detail_ratio",
    "unique_pages_visited",
    "browsing_entropy",
    "days_since_first_visit",
    "days_since_last_activity",
]
ID_COLUMNS = ["user_pseudo_id", "reporting_window_start", "reporting_window_end"]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", default="Data/cleaned_synthetic_users_20260831.csv")
    parser.add_argument("--output", default="discountmate_clustering_ready_minmax_20260831.csv")
    args = parser.parse_args()

    df = pd.read_csv(args.input)

    missing = [c for c in FEATURES + ID_COLUMNS if c not in df.columns]
    if missing:
        raise SystemExit(f"Input is missing columns: {missing}")
    if df[FEATURES].isna().any().any():
        raise SystemExit("Input has missing feature values - run clean_discountmate_data.py first.")

    if "is_included_in_run" in df.columns:
        df = df[df["is_included_in_run"] == 1]

    scaled = MinMaxScaler().fit_transform(df[FEATURES])
    out = df[ID_COLUMNS].reset_index(drop=True)
    out[[f"mm_{c}" for c in FEATURES]] = scaled

    out.to_csv(args.output, index=False)
    print(f"Wrote {len(out)} rows x {out.shape[1]} columns to {Path(args.output)}")


if __name__ == "__main__":
    main()
