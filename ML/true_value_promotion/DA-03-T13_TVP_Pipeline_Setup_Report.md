# DA-03-T13 – TVP Pipeline Setup and Execution Report

**Author:** Senushi Kalawitigoda  
**Date:** 1 December 2026  
**Branch:** `feature/DA-03-T13-tvp-pipeline`

## 1. Task Summary

The purpose of DA-03-T13 was to set up and run the existing True Value Promotion pipeline using the available sample data. Where the complete pipeline could not run, I tested the available components separately and recorded the setup issues, missing data and code-level blockers.

## 2. Environment Setup

I created a separate Python virtual environment for the TVP pipeline and installed the packages required for setup and testing.

- Operating system: macOS
- Python version: 3.13.9
- pandas version: 3.1.2
- NumPy version: 2.5.5
- pytest version: 9.2.0

The repository did not contain a requirements file specifically for the TVP feature. The required packages therefore had to be identified from the source code and installed manually.

## 3. Pipeline Structure Reviewed

The Trimester 2 modular TVP pipeline was selected as the main pipeline for this task. It includes the following stages:

1. Retailer data ingestion
2. Data cleaning
3. Schema harmonisation
4. Promotion scoring
5. Promotion detection
6. Final TVP score calculation
7. Deal ranking
8. Customer-facing deal labels
9. JSON-compatible output

The main files reviewed included:

- `pipeline.py`
- `ingestion.py`
- `cleaning.py`
- `harmonisation.py`
- `scoring.py`
- `promotion_detection.py`
- `final_scoring.py`
- `synthetic_price_history.py`

## 4. Full Pipeline Execution

The pipeline was run using:

`python -m ML.true_value_promotion.pipeline`

The module started successfully and reached Step 1, which is the data-ingestion stage. However, it could not continue because the required retailer CSV files were not included in the current organisation repository.

The pipeline expects the following files inside `ML/true_value_promotion/data`:

- `coles_brands_20260504_053141.csv`
- `woolworths_brands_20260504_074111.csv`
- `iga_all_products_20260504_053210.csv`

The first error was a `FileNotFoundError` for the Coles dataset. A repository-wide search confirmed that none of the three required files are currently available.

## 5. Component Test Results

The available automated tests were run to check which parts of the TVP implementation could still operate without the original datasets.

### Main TVP tests

- Passed: 19
- Failed: 14

The scoring, promotion-detection and final-scoring components were among the parts that could be tested successfully. Most failures occurred in the cleaning, harmonisation and integration tests because they attempted to load the missing retailer datasets.

An additional ingestion-test issue was identified. The active `load_all_retailers()` implementation requires three path arguments, while the test calls it without arguments. There are also multiple definitions of this function in `ingestion.py`, creating inconsistent behaviour.

## 6. Historical Context Check

The historical-context scoring script ran successfully and produced the expected results:

| Scenario | Expected behaviour | Actual score |
|---|---|---:|
| Woolworths Full Cream Milk 2L | High score for a rare discount | 0.875 |
| Cadbury Dairy Milk Chocolate Bar 50g | Medium or low score for a frequent discount | 0.5 |
| Woolworths Cavendish Bananas Each | Low score because the price is normal | 0.0 |
| Unknown product | Fallback score because no history is available | 0.5 |

These results show that the historical-context scoring logic can run independently of the missing retailer datasets.

## 7. Aldi Pipeline Findings

The Aldi tests initially required the `ML` directory to be added to the Python import path. After correcting the import path, the tests still could not be collected because the required Silver Layer dataset was unavailable.

The Aldi tests expect an `ALDI_DATA_PATH` environment variable pointing to a Silver Layer `fct_product_pricing` CSV.

A second issue was also identified. Two tests import `add_aldi_categories` from `category_mapping.py`, although the function is located in `aldi_category_mapping.py`.

## 8. Issues and Dependencies

| Issue | Effect | Required action |
|---|---|---|
| Coles CSV is missing | Full pipeline cannot begin ingestion | Locate the original sample or use an approved replacement dataset |
| Woolworths CSV is missing | Retailer cleaning and harmonisation cannot be validated | Locate the original sample or use an approved replacement dataset |
| IGA CSV is missing | Combined retailer pipeline cannot run | Locate the original sample or use an approved replacement dataset |
| Aldi Silver Layer CSV is unavailable | Aldi tests and integration cannot run | Obtain the dataset and configure `ALDI_DATA_PATH` |
| No TVP requirements file | Setup is not reproducible without manual investigation | Add documented TVP dependencies |
| Inconsistent `load_all_retailers()` definitions | Ingestion test cannot be collected correctly | Confirm the intended function interface and remove the duplicate definition |
| Incorrect Aldi category import | Two Aldi tests cannot be collected | Import the function from `aldi_category_mapping.py` |

## 9. Current Status

The environment has been successfully configured, the pipeline entry point has been confirmed and the available components have been tested. The complete end-to-end pipeline remains blocked by missing retailer datasets.

The missing files have been raised with the project leadership team. Once an approved sample or replacement Silver or Gold Layer dataset is provided, the pipeline can be rerun and its complete output can be validated.

## 10. Conclusion

DA-03-T13 confirmed that the existing TVP code is present and that several scoring components still operate correctly. However, the current repository is not fully reproducible because the required input datasets and a feature-specific requirements file are missing. The task also identified inconsistencies in the ingestion function and Aldi test imports that should be corrected before further integration and scoring improvements are completed.

## Final Outcome

The required Coles, Woolworths and IGA datasets were located in the approved Google Cloud Storage bucket. Their timestamps and schemas were checked against the fields required by the TVP cleaning and harmonisation code. Local copies were stored in the pipeline data directory and excluded from Git to prevent the source datasets from being committed.

After the datasets were added, the full TVP pipeline completed successfully through ingestion, cleaning, harmonisation, scoring, promotion detection, final scoring and deal ranking.

Two code issues were found while running the complete test suite:

1. The `load_all_retailers()` function expected three file paths even though the retailer loading functions use the configured local data directory.
2. IGA categories were stored as JSON strings, but the cleaning code only handled Python lists. Pandas 3 also returned the parsed size units using its newer string data type.

I corrected the ingestion helper, added safe JSON parsing for IGA categories and made the size-unit output compatible with the existing pipeline tests.

### Final Verification

- Full TVP pipeline: completed successfully
- Automated tests: 33 passed
- Failed tests: 0
- Source CSV files committed to Git: no
- Remaining warning: mixed data types in several optional IGA columns
- Follow-up issue: some records labelled as invalid promotions can still receive a Strong Deal label. This should be reviewed under the later TVP scoring tasks rather than DA-03-T13.

## Conclusion

DA-03-T13 is complete. The existing TVP pipeline can now be reproduced using the matching approved datasets, and all current automated tests pass.