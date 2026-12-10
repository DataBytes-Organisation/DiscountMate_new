"""
DA-01-T15: Review synthetic dataset quality and GA4 fit.

Run from: Data Analysis/GA4 Behavioural Segmentation - T2 2026
    python3 t15_synthetic_review.py

Outputs (written to Documentation/T15/):
    data_dictionary.csv      - one row per synthetic column
    quality_checks.csv       - data-quality checks on the synthetic data
    real_vs_synthetic.csv    - feature-by-feature comparison with the real GA4 export
    schema_gaps.csv          - columns present in one dataset but not the other
"""
from pathlib import Path

import pandas as pd

SYN_PATH = Path("Data/synthetic_users_20260831.csv")
REAL_PATH = Path("Data/Original_bigquery_data.csv")
OUT = Path("Documentation/T15")
OUT.mkdir(parents=True, exist_ok=True)

RATIOS = ["compare_ratio", "specials_ratio", "mylists_ratio",
          "category_browse_ratio", "product_detail_ratio"]

syn = pd.read_csv(SYN_PATH)
real = pd.read_csv(REAL_PATH)
print(f"Synthetic: {syn.shape[0]} rows x {syn.shape[1]} cols")
print(f"Real GA4:  {real.shape[0]} rows x {real.shape[1]} cols\n")

# ---------------------------------------------------------------- 1. Data dictionary
DESCRIPTIONS = {
    "user_pseudo_id": ("ID", "Anonymous user/device ID (GA4 user_pseudo_id). Synthetic IDs use syn_YYYYMMDD_NNNNNN."),
    "sessions_count": ("count", "Number of sessions by the user in the reporting window."),
    "avg_engagement_time_sec": ("seconds", "Mean engaged time per session (GA4 engagement_time_msec / 1000)."),
    "pageviews_per_session": ("pages/session", "page_view events divided by sessions."),
    "avg_percent_scrolled": ("percent", "Mean scroll depth (GA4 scroll event, fires at 90%)."),
    "compare_ratio": ("proportion 0-1", "Share of page views on price-comparison pages."),
    "specials_ratio": ("proportion 0-1", "Share of page views on specials/deals pages."),
    "mylists_ratio": ("proportion 0-1", "Share of page views on shopping-list pages."),
    "category_browse_ratio": ("proportion 0-1", "Share of page views on category browse pages."),
    "product_detail_ratio": ("proportion 0-1", "Share of page views on product detail pages."),
    "unique_pages_visited": ("count", "Distinct pages viewed in the window."),
    "browsing_entropy": ("0-1 (normalised)", "How evenly views are spread across page types; 0 = one type only."),
    "days_since_first_visit": ("days", "Days from first visit to end of reporting window."),
    "days_since_last_activity": ("days", "Days from last activity to end of reporting window (recency)."),
    "reporting_window_start": ("date", "Start of the reporting window."),
    "reporting_window_end": ("date", "End of the reporting window."),
    "is_included_in_run": ("flag 0/1", "Whether the user is eligible for the segmentation run."),
}

rows = []
for col in syn.columns:
    s = syn[col]
    unit, desc = DESCRIPTIONS.get(col, ("", "TODO: describe"))
    numeric = pd.api.types.is_numeric_dtype(s)
    rows.append({
        "column": col,
        "dtype": str(s.dtype),
        "unit": unit,
        "description": desc,
        "min": round(s.min(), 4) if numeric else "",
        "median": round(s.median(), 4) if numeric else "",
        "max": round(s.max(), 4) if numeric else "",
        "n_unique": s.nunique(),
        "missing": int(s.isna().sum()),
        "missing_pct": round(100 * s.isna().mean(), 1),
        "in_real_ga4_export": col in real.columns,
    })
pd.DataFrame(rows).to_csv(OUT / "data_dictionary.csv", index=False)

# ---------------------------------------------------------------- 2. Quality checks
ratio_sum = syn[RATIOS].sum(axis=1)
checks = [
    ("Duplicate user IDs", int(syn["user_pseudo_id"].duplicated().sum())),
    ("Users with missing days_since_first_visit", int(syn["days_since_first_visit"].isna().sum())),
    ("Users where last activity > first visit (impossible)",
     int((syn["days_since_last_activity"] > syn["days_since_first_visit"]).sum())),
    ("Users with any ratio outside 0-1", int(((syn[RATIOS] < 0) | (syn[RATIOS] > 1)).any(axis=1).sum())),
    ("Users whose ratios sum > 1", int((ratio_sum > 1).sum())),
    ("Users with avg engagement < 10 sec", int((syn["avg_engagement_time_sec"] < 10).sum())),
    ("...of those, still flagged is_included_in_run = 1",
     int(((syn["avg_engagement_time_sec"] < 10) & (syn["is_included_in_run"] == 1)).sum())),
    ("Users at engagement cap (= max value)",
     int((syn["avg_engagement_time_sec"] == syn["avg_engagement_time_sec"].max()).sum())),
    ("Distinct reporting windows", int(syn[["reporting_window_start", "reporting_window_end"]].drop_duplicates().shape[0])),
    ("Distinct is_included_in_run values", int(syn["is_included_in_run"].nunique())),
    ("Users with all page ratios = 0 (synthetic)", int((ratio_sum == 0).sum())),
    ("Users with all page ratios = 0 (real)", int((real[RATIOS].sum(axis=1) == 0).sum())),
]
qc = pd.DataFrame(checks, columns=["check", "result"])
qc.to_csv(OUT / "quality_checks.csv", index=False)
print("QUALITY CHECKS\n", qc.to_string(index=False), "\n")

# ---------------------------------------------------------------- 3. Real vs synthetic
shared = [c for c in real.columns if c in syn.columns and c != "user_pseudo_id"
          and pd.api.types.is_numeric_dtype(real[c]) and pd.api.types.is_numeric_dtype(syn[c])]
cmp_rows = []
for col in shared:
    r, s = real[col].dropna(), syn[col].dropna()
    cmp_rows.append({
        "feature": col,
        "real_median": round(r.median(), 3), "syn_median": round(s.median(), 3),
        "real_mean": round(r.mean(), 3), "syn_mean": round(s.mean(), 3),
        "real_min": round(r.min(), 3), "syn_min": round(s.min(), 3),
        "real_max": round(r.max(), 3), "syn_max": round(s.max(), 3),
        "syn_to_real_median_ratio": round(s.median() / r.median(), 2) if r.median() else "real median = 0",
    })
cmp = pd.DataFrame(cmp_rows)
cmp.to_csv(OUT / "real_vs_synthetic.csv", index=False)
print("REAL vs SYNTHETIC\n", cmp[["feature", "real_median", "syn_median", "real_max", "syn_max"]].to_string(index=False), "\n")

# ---------------------------------------------------------------- 4. Schema gaps
gaps = ([{"column": c, "present_in": "real only"} for c in real.columns if c not in syn.columns] +
        [{"column": c, "present_in": "synthetic only"} for c in syn.columns if c not in real.columns])
pd.DataFrame(gaps).to_csv(OUT / "schema_gaps.csv", index=False)
print("SCHEMA GAPS\n", pd.DataFrame(gaps).to_string(index=False))
print(f"\nDone. Files saved in {OUT}/")
