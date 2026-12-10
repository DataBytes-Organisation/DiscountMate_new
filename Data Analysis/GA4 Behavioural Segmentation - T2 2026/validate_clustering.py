#!/usr/bin/env python3
"""
DA-01-T16 - Validate cluster count and model stability.

Input : discountmate_clustering_ready_minmax_20260831.csv
        (built by prepare_clustering_data.py)
Output: printed results tables, plus CSV results and PNG figures in
        Documentation/T16_results/

Checks
  1. K = 3-6: inertia (elbow), silhouette (higher is better) and
     Davies-Bouldin (lower is better), with K-means settings matching the
     T2 notebook (random_state=42, n_init=10).
  2. Seed stability at K=4: 20 random seeds, each with a single
     initialisation (n_init=1), compared with the reference model using
     the Adjusted Rand Index (ARI; 1.0 = identical clusters).
  3. Subsample stability at K=4: 20 random 80% subsamples, each refitted
     and compared with the reference labels on the same users (ARI).
"""

from __future__ import annotations

import argparse
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, davies_bouldin_score, silhouette_score

FEATURES = [
    "mm_sessions_count",
    "mm_avg_engagement_time_sec",
    "mm_pageviews_per_session",
    "mm_compare_ratio",
    "mm_specials_ratio",
    "mm_mylists_ratio",
    "mm_category_browse_ratio",
    "mm_product_detail_ratio",
    "mm_unique_pages_visited",
    "mm_browsing_entropy",
    "mm_days_since_first_visit",
    "mm_days_since_last_activity",
]
K_VALUES = [3, 4, 5, 6]
CHOSEN_K = 4
N_RUNS = 20


def evaluate_k(X: np.ndarray) -> pd.DataFrame:
    rows = []
    for k in K_VALUES:
        model = KMeans(n_clusters=k, random_state=42, n_init=10).fit(X)
        sizes = np.bincount(model.labels_)
        rows.append(
            {
                "k": k,
                "inertia": round(model.inertia_, 2),
                "silhouette": round(silhouette_score(X, model.labels_), 4),
                "davies_bouldin": round(davies_bouldin_score(X, model.labels_), 4),
                "cluster_sizes": "/".join(str(s) for s in sizes),
            }
        )
    return pd.DataFrame(rows)


def seed_stability(X: np.ndarray, reference: np.ndarray) -> pd.DataFrame:
    rows = []
    for seed in range(N_RUNS):
        labels = KMeans(n_clusters=CHOSEN_K, random_state=seed, n_init=1).fit_predict(X)
        rows.append(
            {
                "seed": seed,
                "ari_vs_reference": round(adjusted_rand_score(reference, labels), 4),
                "silhouette": round(silhouette_score(X, labels), 4),
            }
        )
    return pd.DataFrame(rows)


def subsample_stability(X: np.ndarray, reference: np.ndarray) -> pd.DataFrame:
    rng = np.random.default_rng(20261210)
    n = len(X)
    rows = []
    for run in range(N_RUNS):
        idx = rng.choice(n, size=int(0.8 * n), replace=False)
        labels = KMeans(n_clusters=CHOSEN_K, random_state=42, n_init=10).fit_predict(X[idx])
        rows.append(
            {
                "run": run,
                "n_users": len(idx),
                "ari_vs_reference": round(adjusted_rand_score(reference[idx], labels), 4),
            }
        )
    return pd.DataFrame(rows)


def plot_k_metrics(results: pd.DataFrame, out_dir: Path) -> None:
    fig, axes = plt.subplots(1, 3, figsize=(15, 4.5))
    panels = [
        ("inertia", "Inertia (elbow)", "lower is tighter"),
        ("silhouette", "Silhouette score", "higher is better"),
        ("davies_bouldin", "Davies-Bouldin index", "lower is better"),
    ]
    for ax, (col, title, note) in zip(axes, panels):
        ax.plot(results["k"], results[col], marker="o")
        best = results.loc[results["k"] == CHOSEN_K, col].iloc[0]
        ax.scatter([CHOSEN_K], [best], s=120, facecolors="none", edgecolors="red", linewidths=2)
        ax.set_title(f"{title}\n({note})")
        ax.set_xlabel("Number of clusters (K)")
        ax.set_xticks(K_VALUES)
        ax.grid(alpha=0.3)
    fig.suptitle("DA-01-T16: K-means validation for K = 3-6 (K=4 circled)")
    fig.tight_layout()
    fig.savefig(out_dir / "t16_k_metrics.png", dpi=150)
    plt.close(fig)


def plot_stability(seeds: pd.DataFrame, subs: pd.DataFrame, out_dir: Path) -> None:
    fig, axes = plt.subplots(1, 2, figsize=(12, 4.5))
    axes[0].bar(seeds["seed"].astype(str), seeds["ari_vs_reference"])
    axes[0].set_title("Seed stability (K=4, n_init=1)\nARI vs reference model")
    axes[0].set_xlabel("Random seed")
    axes[1].bar(subs["run"].astype(str), subs["ari_vs_reference"], color="tab:green")
    axes[1].set_title("Subsample stability (K=4, 80% samples)\nARI vs reference model")
    axes[1].set_xlabel("Subsample run")
    for ax in axes:
        ax.set_ylim(0, 1.05)
        ax.axhline(0.9, color="red", linestyle="--", linewidth=1, label="ARI = 0.9")
        ax.set_ylabel("Adjusted Rand Index")
        ax.legend(loc="lower right")
    fig.tight_layout()
    fig.savefig(out_dir / "t16_stability.png", dpi=150)
    plt.close(fig)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", default="discountmate_clustering_ready_minmax_20260831.csv")
    parser.add_argument("--out-dir", default="Documentation/T16_results")
    args = parser.parse_args()

    df = pd.read_csv(args.input)
    missing = [c for c in FEATURES if c not in df.columns]
    if missing:
        raise SystemExit(f"Input is missing columns: {missing} - run prepare_clustering_data.py first.")
    X = df[FEATURES].to_numpy()
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    print(f"Loaded {len(df)} users x {len(FEATURES)} features from {args.input}\n")

    k_results = evaluate_k(X)
    print("1. K = 3-6 (random_state=42, n_init=10)")
    print(k_results.to_string(index=False), "\n")

    reference = KMeans(n_clusters=CHOSEN_K, random_state=42, n_init=10).fit_predict(X)

    seeds = seed_stability(X, reference)
    print(f"2. Seed stability, K={CHOSEN_K}, {N_RUNS} seeds, n_init=1")
    print(f"   ARI mean {seeds['ari_vs_reference'].mean():.4f}, "
          f"min {seeds['ari_vs_reference'].min():.4f}, "
          f"runs with ARI >= 0.9: {(seeds['ari_vs_reference'] >= 0.9).sum()}/{N_RUNS}\n")

    subs = subsample_stability(X, reference)
    print(f"3. Subsample stability, K={CHOSEN_K}, {N_RUNS} x 80% subsamples")
    print(f"   ARI mean {subs['ari_vs_reference'].mean():.4f}, "
          f"min {subs['ari_vs_reference'].min():.4f}, "
          f"runs with ARI >= 0.9: {(subs['ari_vs_reference'] >= 0.9).sum()}/{N_RUNS}\n")

    k_results.to_csv(out_dir / "t16_k_metrics.csv", index=False)
    seeds.to_csv(out_dir / "t16_seed_stability.csv", index=False)
    subs.to_csv(out_dir / "t16_subsample_stability.csv", index=False)
    plot_k_metrics(k_results, out_dir)
    plot_stability(seeds, subs, out_dir)
    print(f"Saved CSV results and figures to {out_dir}/")


if __name__ == "__main__":
    main()
