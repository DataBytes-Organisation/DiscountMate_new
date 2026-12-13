# AD-02-T1 – Price Comparison UI and Error Handling

## 1. Task Information

- Project: DiscountMate
- Stream: App Development – Frontend
- Sprint: Sprint 1
- Task ID: AD-02-T1
- Story Points: 3
- Author: Nawal Bin Dawood
- Date: 3 December 2026
- Branch: fix/AD-02-T1-comparison-ui

## 2. Task Objective

The objective of this task was to review and improve the existing
Price Comparison frontend, focusing on retailer totals, savings,
unavailable products, price presentation, loading states, empty
states, and error handling.

The task also included identifying frontend issues, implementing
feasible improvements, adding regression tests, and documenting
testing results and integration limitations.

## 3. Frontend Review

The following areas were reviewed:

- Single-product comparison interface.
- Grocery list comparison interface.
- Retailer totals and savings presentation.
- Product and retailer availability.
- Exact matches and product substitutions.
- Price formatting and price history presentation.
- Product search and empty states.
- Loading, error, retry, and refresh behaviour.
- Comparison controller state management.

## 4. Issues Identified and Fixed

### BUG-01 – Invalid Price Formatting

Problem:
Invalid or missing monetary values could produce misleading
or invalid currency output.

Solution:
Updated the shared formatMoney function to handle missing,
blank, non-numeric, and non-finite values safely while
preserving valid prices, including zero.

Result:
Invalid monetary values are displayed as "Unavailable".

Status: Fixed and tested.

### BUG-02 – Hidden Grocery Comparison Refresh Errors

Problem:
When refreshing an existing grocery comparison failed,
the error was not clearly displayed to the user.

Solution:
Added a warning banner that displays the refresh error
while preserving the previous comparison results.

Result:
Users receive clear feedback without losing their existing
comparison information.

Status: Fixed and tested.

### BUG-03 – Incorrect Product Substitution Labels

Problem:
Substituted products could be presented using labels
that implied an exact product match.

Solution:
Updated the grocery comparison and basket breakdown labels
to distinguish substitutions from exact matches.

Result:
Users can identify whether a retailer offer represents
an exact match or a substituted product.

Status: Fixed and tested.

### BUG-05 – Missing Product Search Empty-State Feedback

Problem:
Searching for a product that did not exist returned an
empty result without explaining why no products appeared.

Solution:
Updated the product comparison controller to track successful
search completion using the search query and revision.
Added a clear no-results message to the frontend.

The message is displayed only when an eligible search
has completed successfully without matching products.

Result:
The interface now displays:

"No matching products found. Try a different product name."

Status: Fixed, tested, and verified in the browser.

## 5. Additional Observations

### BUG-04 – Potential Grocery Item Matching Ambiguity

The existing grocery item matching logic includes a product-name
fallback. This may require further investigation when multiple
items have similar names.

No change was made because the issue was not confirmed through
a reproducible test.

### Product Comparison Metadata

During local API integration testing, the nested product
metadata returned an empty availableRetailers array and an
offerCount of zero despite the comparison response containing
two available retailer offers.

This is consistent with an existing integration observation.
The tested frontend comparison still displayed both offers
correctly.

No backend changes were made as part of this task.

## 6. Automated Testing

The original comparison test suite contained 31 tests.

A total of 32 additional automated tests were added to improve
coverage of frontend presentation and error handling.

| Testing stage | Passed | Failed | Total |
|---|---:|---:|---:|
| Original baseline | 31 | 0 | 31 |
| Initial frontend improvements | 56 | 0 | 56 |
| Empty-search regression before fix | 15 | 1 | 16 |
| Empty-search regression after fix | 16 | 0 | 16 |
| Final full comparison suite | 63 | 0 | 63 |

Final results:

- Test suites: 11 passed out of 11.
- Tests: 63 passed out of 63.
- Failed tests: 0.
- Execution time: 1.227 seconds.

Test command, executed from the Frontend directory:

    npm test -- --runInBand --watchAll=false --watch=false features/comparison/__tests__

### Test Coverage

- Invalid and missing monetary values.
- Valid zero-value price formatting.
- Retailer totals and savings presentation.
- Partial retailer coverage and unavailable products.
- Product substitution labels.
- Loading and error states.
- Retry actions.
- Refresh failures with existing comparison results.
- Empty product search feedback.
- Search completion and query changes.
- Existing comparison functionality regression coverage.

Automated component and controller tests use mocked data
and services where appropriate.

## 7. Database and Environment Verification

Additional integration preparation was completed to support
frontend testing.

Activities included:

- Configuring Docker and local PostgreSQL.
- Installing ETL dependencies and applying local migrations.
- Creating an isolated local application database.
- Applying application database migrations locally.
- Authenticating with Google Cloud.
- Connecting to Cloud SQL through the Cloud SQL Proxy.
- Verifying cloud database connectivity and comparison views.
- Reviewing existing read-only transaction handling.
- Verifying MongoDB connectivity.

Cloud database inspection was performed using a session
configured for read-only operation.

The shared database account was not restricted to read-only
permissions. Therefore, session-level read-only configuration
was used as a precaution rather than treated as an access-control
guarantee.

No cloud database writes or migrations were performed.

Local integration testing was subsequently conducted using
isolated PostgreSQL databases. Shared MongoDB access and
automatic price alert checks were disabled during this testing.

## 8. Backend API Integration Testing

A fictional test product was created in the isolated local
PostgreSQL database:

Product: DemoBrand Oats 500g

| Retailer | Expected price | Result |
|---|---:|---|
| Woolworths | $4.20 | Passed |
| Coles | $4.50 | Passed |

The following endpoints were tested:

- GET /api/comparisons/products?search=DemoBrand
- GET /api/comparisons/products/:deProductId

Verified behaviour:

- Product search returned the expected synthetic product.
- Two retailer offers were available.
- Woolworths was identified as the cheapest retailer.
- The price difference was correctly reported as $0.30.
- ALDI and IGA were reported as unavailable.
- Price history data was returned.
- Insufficient historical data was handled through the
  baseline forecast fallback.

No backend source code changes were required.

## 9. Frontend Integration Testing

The Comparison V2 frontend was connected to the isolated
local backend and PostgreSQL environment.

| Test scenario | Result |
|---|---|
| Comparison page loads | Passed |
| Product search returns synthetic product | Passed |
| Product name, brand and pack size displayed | Passed |
| Available retailer offers displayed | Passed |
| Correct retailer prices displayed | Passed |
| Cheapest retailer highlighted | Passed |
| Correct price difference displayed | Passed |
| Unavailable retailers handled clearly | Passed |
| Price history and snapshot outlook displayed | Passed |
| Empty alternatives handled | Passed |
| Non-existent product search feedback | Passed after fix |

The final empty-search fix was manually verified using
NonExistentProduct123 in the browser.

The expected no-results message was displayed successfully.

## 10. Files Changed

All implementation and test changes are within Frontend:

- features/comparison/GroceryListComparison.tsx
- features/comparison/SingleProductComparison.tsx
- features/comparison/presentation.ts
- features/comparison/useComparisonControllers.ts
- features/comparison/__tests__/comparison-components.test.tsx
- features/comparison/__tests__/comparison-controller.test.tsx
- features/comparison/__tests__/presentation.test.ts
- features/comparison/__tests__/grocery-totals.test.tsx

No backend or database schema source files were modified.

Local environment configuration files are excluded from
the intended pull request.

## 11. Evidence References

Supporting evidence was collected during development and testing.

| Evidence reference | Description |
|---|---|
| 01–03 | Branch, initial automated tests and MongoDB connectivity |
| 04–11 | Docker, PostgreSQL, migrations and cloud tooling |
| 12–26 | Cloud authentication, database connections and verification |
| 27–31 | Local synthetic data and isolated backend setup |
| 32–33 | Backend API integration results |
| 34–37 | Frontend comparison integration results |
| 38 | Empty search state before fix |
| 39 | Failing regression test before fix |
| 40 | Successful component tests after fix |
| 41 | Final 63 passing automated tests |
| 42 | Browser verification of the empty-search fix |

Evidence screenshots are maintained separately in the
development evidence folder and are not included in this
repository report.

## 12. Testing Limitations

- End-to-end single-product comparison testing used synthetic
  local PostgreSQL data rather than live production prices.
- Grocery list comparison was tested using mocked data.
  Full authenticated grocery list integration was not verified.
- Shared MongoDB access was intentionally disabled during
  isolated integration testing.
- Reverse image search was unavailable in the isolated
  backend environment.
- Live production price freshness and forecasting accuracy
  were not independently validated.
- The automated comparison suite does not represent a full
  application-wide test or TypeScript validation.
- The baseline-browser-mapping dependency warning did not
  prevent successful test execution.

These limitations are outside the primary frontend review
scope and may be addressed in future integration work.

## 13. Conclusion

The Price Comparison frontend was reviewed and improved
through four confirmed frontend fixes and 32 additional
automated tests.

All 63 comparison tests across 11 test suites passed.

Local API and frontend integration testing also confirmed
successful single-product search, price comparison,
unavailable retailer handling, and empty-search feedback.

The changes improve usability, presentation accuracy,
error visibility, and regression test coverage while
preserving existing comparison functionality.

The implementation and testing work is ready for final
code review and pull request submission.
