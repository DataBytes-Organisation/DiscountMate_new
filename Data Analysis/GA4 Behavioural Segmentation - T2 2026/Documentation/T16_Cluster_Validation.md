# DA-01-T16 – Validate Cluster Count and Model Stability (T3 2026)

**Task:** DA-01-T16 – Validate cluster count and model stability
**Owner:** Chiranthi Hangarapitiya Arachchilage
**Date run:** 10 December 2026
**Depends on:** DA-01-T14 (PR #367)
**Script:** `validate_clustering.py` – outputs in `Documentation/T16_results/`

## Conclusion

**K=4 is confirmed as the best number of clusters, and the 4-segment model is stable.** All three measures (elbow, silhouette, Davies-Bouldin) independently select K=4, and the clusters stay the same across random seeds and data subsamples. This validates the model **technically on synthetic data only**; it does not show these segments exist among real DiscountMate users.

## Method

- **Data:** `discountmate_clustering_ready_minmax_20260831.csv` – 1,500 synthetic users × 12 min-max scaled behavioural features (built by `prepare_clustering_data.py`).
- **K = 3–6:** K-means with the same settings as the T2 notebook (`random_state=42`, `n_init=10`), scored with inertia (elbow), silhouette (higher is better) and Davies-Bouldin (lower is better).
- **Seed stability:** K=4 refitted with 20 different random seeds, each with a single initialisation (`n_init=1`), compared with the reference model using the Adjusted Rand Index (ARI; 1.0 = identical clusters, ≥ 0.9 treated as stable).
- **Subsample stability:** K=4 refitted on 20 random 80% subsamples (1,200 users each) and compared with the reference labels for the same users (ARI).
- **Environment:** Python 3.13.9, pandas 3.1.2, numpy 2.5.5, scikit-learn 1.10.0, matplotlib 3.11.2 (venv `~/venvs/discountmate`).

## Results: K = 3–6

| K | Inertia | Silhouette ↑ | Davies-Bouldin ↓ | Cluster sizes |
| --- | --- | --- | --- | --- |
| 3 | 518.68 | 0.4109 | 1.0646 | 525 / 300 / 675 |
| **4** | **323.89** | **0.4836** | **0.8477** | **300 / 525 / 300 / 375** |
| 5 | 305.02 | 0.3778 | 1.3353 | 300 / 168 / 300 / 357 / 375 |
| 6 | 287.02 | 0.3117 | 1.4170 | 300 / 375 / 356 / 150 / 150 / 169 |

![K-means validation for K = 3–6](T16_results/t16_k_metrics.png)

- **Elbow:** inertia falls by 195 from K=3 to K=4, then by only 19 and 18 for K=5 and K=6.
- **Silhouette:** highest at K=4 (0.484); drops to 0.378 at K=5 and 0.312 at K=6.
- **Davies-Bouldin:** lowest at K=4 (0.848); rises to 1.335 and 1.417.
- **Cluster sizes:** K=3 merges two groups (300 + 375 = 675); K=5 and K=6 split existing groups into uneven fragments (168/357, 150/150/169) rather than finding new ones.

## Results: stability of K=4

| Test | Runs | ARI mean | ARI min | Runs with ARI ≥ 0.9 |
| --- | --- | --- | --- | --- |
| Seed stability (n_init=1) | 20 | 0.979 | 0.579 | 19 / 20 |
| Subsample stability (80%) | 20 | 1.000 | 1.000 | 20 / 20 |

![Seed and subsample stability](T16_results/t16_stability.png)

- **Subsample:** every 80% subsample reproduced exactly the same clusters (ARI = 1.0), so the segments do not depend on particular users.
- **Seed:** 19 of 20 single-start runs reproduced the reference model exactly. Seed 1 converged to a poorer local solution (ARI = 0.579). This confirms that **multiple initialisations (`n_init=10`) are required**; with them, the reference model is reached reliably.

## Interpretation and limitations

- **Synthetic data only.** The data was generated from 6 predefined personas (525 / 375 / 225 / 75 / 75 / 225). K-means finds 4 well-separated groups, and K=6 scores worst, so some designed personas overlap too much to separate. The 4 clusters reflect the structure of the generated data, not observed customer behaviour.
- **Real-data validation is out of scope.** The real BigQuery export has only 21 users – too few for K = 3–6. Real-data readiness is assessed in DA-01-T18.
- **Feature scaling:** min-max scaling is sensitive to outliers; with real data, standard scaling or outlier capping should be compared.

## Recommendation

- Keep **K=4** with `n_init=10` (or higher) and a fixed `random_state` for reproducibility.
- Proceed to **DA-01-T17** to profile the 4 segments and check the labels against the existing persona dashboards.
- Repeat this validation on real GA4 data once DA-01-T18 gives a go decision for Sprint 2.

## Reproduce

From `Data Analysis/GA4 Behavioural Segmentation - T2 2026`: run `python3 prepare_clustering_data.py`, then `python3 validate_clustering.py`. Runtime is about 3 seconds.
