# DA-01-T14 – Segmentation Pipeline Reproduction (T3 2026)

**Task:** DA-01-T14 – Set up and run the existing segmentation pipeline
**Owner:** Chiranthi Hangarapitiya Arachchilage
**Date run:** 10 December 2026
**Branch:** `ga4-clustering-prep`

## Summary

The T2 2026 behavioural segmentation pipeline was set up from scratch and run end to end on the synthetic dataset. Every stage reproduced the T2 results exactly once one blocker was fixed: the clustering notebook could not run because its input file, `discountmate_clustering_ready_minmax_20260831.csv`, was missing from the repository. A new script, `prepare_clustering_data.py`, rebuilds that file from the cleaned synthetic data. With it in place, the notebook produced the same K=4 model, silhouette score and cluster sizes as T2.

**Outcome:** the 4 segments were reproduced on synthetic data. This confirms the pipeline is reproducible. It does not validate the segments for real users (see Limitations).

## Environment

| Item | Version |
| --- | --- |
| Machine | MacBook Air (Apple Silicon), macOS |
| Python | 3.13.9 (virtual environment `~/venvs/discountmate`) |
| pandas | 3.1.2 |
| numpy | 2.5.5 |
| scikit-learn | 1.10.0 |
| matplotlib | 3.11.2 |
| seaborn | 0.13.2 |
| Jupyter Notebook | 7.6.6 (launched with `python3 -m jupyter notebook` so the kernel uses the venv) |

## Steps run

All commands were run from `Data Analysis/GA4 Behavioural Segmentation - T2 2026`.

```bash
python3 generate_discountmate_synthetic_users.py
python3 clean_discountmate_data.py --input Data/synthetic_users_20260831.csv \
  --output Data/cleaned_synthetic_users_20260831.csv --report Documentation/cleaning_report.json
python3 -m unittest -v
git status
python3 prepare_clustering_data.py
python3 -m jupyter notebook DiscountMate_Clustering_Model.ipynb
```

The notebook was run with Kernel -> Restart Kernel and Run All Cells.

## Results compared with T2

| Check | T2 result | T3 reproduction | Match |
| --- | --- | --- | --- |
| Synthetic generator | 1,500 rows, seed 20260831, Validation PASS | 1,500 rows, seed 20260831, Validation PASS; file byte-identical to the committed CSV (`git status` clean) | ✅ |
| Generated persona mix | 525 / 375 / 225 / 75 / 75 / 225 | 525 / 375 / 225 / 75 / 75 / 225 | ✅ |
| Cleaning script | 1,500 cleaned rows, Validation PASS | 1,500 cleaned rows, Validation PASS; cleaned CSV byte-identical | ✅ |
| Unit tests | 9 passed | Ran 9 tests – OK | ✅ |
| Notebook input | `discountmate_clustering_ready_minmax_20260831.csv` | Missing from repo → `FileNotFoundError`; rebuilt with `prepare_clustering_data.py` (1,500 × 15) | ⚠️ Fixed |
| Inertia K=2…8 | 792.03, 518.68, 323.89, 305.02, 287.02, 277.65, 266.88 | Same values | ✅ |
| Silhouette K=2…8 | Peak 0.484 at K=4 | 0.364, 0.411, **0.484**, 0.378, 0.312, 0.226, 0.167 | ✅ |
| Selected K | 4 | 4 (elbow at K=4, highest silhouette) | ✅ |
| Cluster sizes (0/1/2/3) | 300 / 525 / 300 / 375 | 300 / 525 / 300 / 375 | ✅ |
| PCA explained variance (PC1 + PC2) | ~67.9% | 44.7% + 23.2% = 67.9% | ✅ |
| Cluster profiles / heatmap | 4 distinct profiles | Same profile means and heatmap | ✅ |
| DBSCAN (eps 0.30, min_samples 10) | 1 cluster (293), 1,207 noise | 1 cluster (293), 1,207 noise | ✅ |

## Issues found

1. **Missing notebook input (blocker, fixed).** `DiscountMate_Clustering_Model.ipynb` loads `discountmate_clustering_ready_minmax_20260831.csv`, which was never committed, so the notebook failed on a fresh clone. `prepare_clustering_data.py` now rebuilds it: it takes the 12 behavioural features from `Data/cleaned_synthetic_users_20260831.csv`, applies min-max scaling (0–1) with an `mm_` prefix, keeps `user_pseudo_id`, `reporting_window_start` and `reporting_window_end` for joins, checks for missing columns and values, and keeps only rows with `is_included_in_run == 1`.
2. **Machine-specific paths in `cleaning_report.json`.** The report stores absolute `input_file` and `output_file` paths (from the T2 author's laptop), so it shows as modified on every machine even when the data is identical. All counts and SHA-256 checksums matched. Recommendation: store paths relative to the project folder.
3. **Jupyter can pick up the wrong Python.** With Anaconda installed, `jupyter notebook` started from Anaconda instead of the project venv. Launching with `python3 -m jupyter notebook` fixed this; the kernel was confirmed as `~/venvs/discountmate/bin/python3`.
4. **Notebook stored stale outputs.** The committed notebook contains saved outputs from T2, which looked like a successful run even though the input file was missing.

## Limitations

- These results use **synthetic data only**. The synthetic users were generated from predefined persona settings, so recovering clear clusters partly reflects how the data was generated, not real user behaviour.
- The real BigQuery export contains only 21 users, which is too few for reliable clustering.
- Cluster stability across random seeds and alternative metrics (Davies-Bouldin, K = 3–6) were not tested here; they are covered by DA-01-T16.

## Evidence

Screenshots T14_01–T14_15 (environment, generator, cleaning, tests, `git status`, the original `FileNotFoundError`, the prep script output and each notebook result) are attached to the DA-01-T14 Planner card.

## Next steps

- **DA-01-T16:** validate the choice of K (elbow, silhouette, Davies-Bouldin for K = 3–6) and test seed stability.
- **DA-01-T17:** profile the 4 segments and check the labels against the existing persona dashboards.
- Team decision: whether to commit the generated min-max CSV or keep only the script that rebuilds it.
