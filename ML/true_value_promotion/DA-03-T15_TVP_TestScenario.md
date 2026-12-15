DA-03-T15 - TVP test scenarios

Overview:
The purpose of this task is to develop test scenarios for the TVP model to assess its ability to identify genuine discounts, prices, misleading promotions and incomplete/ unusual pricing
The scenarios were developed following the previous task (DA-03-T12) audit of existing TVP files and resources with the pipeline findings found in task DA-03-T13

Testing objectives:
- Verify that the discounts are correctly identified
- Ensure correct prices are not incorrectly shown as genuine promotions
- Identify fake and misleading promotions
- Assess how missing values affect scoring and classification
- Evaluate the handling of extreme and invalid prices
- Assess model behaviour when prior historical pricing is unavailable
- identify inconsistencies between final deal classification and promotion detection

Scope and Methodology
The primary focus is the V2 TVP model for Coles, Woolworths and IGA.
Synthetic pricing data is used to create controlled and reproducible scenarios without requiring access to the original retailer datasets.
The scenarios are based on the existing scoring, promotion detection, historical context and final classification logic.
These are proposed test scenarios. Expected results are documented separately from predicted behaviour under the existing implementation. Automated test execution is outside the scope of this task

(each scenario uses)

- Retailer: Coles
- Category: Pantry
- Product name: Unique synthetic test product
- Size value: 1
- Unit price: Equal to current price
- Promotion type: Special
- Historical prices: Unavailable

Existing Scoring Rules
The current TVP model calculates its base score using five components:

Scoring Component- Weight 
Discount strength- 40% 
Unit price fairness- 25% 
Historical context- 15% 
Category relevance- 10% 
Confidence- 10% 

The existing promotion detection rules include-
- Strong promotion: Discount strength >= 20% and confidence >= 0.60.
- Weak promotion: Discount strength <= 20% or confidence < 0.40.
- Misleading promotion: Discount strength > 20% and unit price fairness < 0.30.
- Fake promotion: A promotion is advertised without true reduction from the stated original price.
- Invalid promotion: Required pricing information, promotion type, positive discount strength or minimum confidence requirements are not satisfied.
Historical context is calculated as the proportion of historical prices that are higher than the current price.
When historical data is unavailable, the existing model assigns a neutral historical context score of 0.5.

Test Scenarios
TC-01 – Genuine Strong Discount
Category: Genuine discounts

Input data:
- Product: Synthetic cereal
- Original price: $10.00
- Current price: $5.00
- Unit price: $5.00
- Promotion type: Special
- Historical prices: [10, 10, 10, 10, 10]

Expected result:
- Discount strength: 0.50
- Historical context score: 1.00
- Confidence score: 1.00
- Promotion valid: True
- Expected deal label: Strong Deal

Explanation:
The current price represents a genuine 50% reduction compared with the original and historical prices. The complete product information supports a high confidence score.

TC-02 – Rare Historical Discount
Category:Genuine discounts

Input data:
- Product: Woolworths Full Cream Milk 2L
- Retailer: Woolworths
- Category: Dairy & Refrigerated
- Original price: $3.00
- Current price: $2.00
- Size value: 2
- Unit price: $1.00
- Historical prices: [3, 3, 3, 3, 3, 2, 3, 3]

Expected result:
- Discount strength: Approximately 0.333
- Historical context score: 0.875
- Promotion valid: True
- Expected deal label: Strong Deal

Explanation:
Seven out of eight historical prices are higher than the current price. This indicates that the discount is relatively uncommon and represents genuine value.

TC-03 – Frequently Occurring Discount
Category: Genuine discounts

Input data:
- Product: Cadbury Dairy Milk Chocolate Bar 50g
- Retailer: Woolworths
- Category: Snacks & Confectionery
- Original price: $3.50
- Current price: $2.00
- Unit price: $2.00
- Historical prices: [3.5, 2, 3.5, 2, 3.5, 2, 3.5, 2]

Expected result:
- Discount strength: Approximately 0.429
- Historical context score: 0.50
- Promotion valid: True
- Expected deal label: Strong Deal

Explanation:
Although the product has a genuine price reduction, the same discounted price occurs frequently. Its historical context score should therefore be lower than that of a rare discount.

TC-04 – Normal Price Without Promotion
Category:Normal prices

Input data:
- Product: Synthetic bread
- Category: Bakery
- Original price: $4.00
- Current price: $4.00
- Unit price: $4.00
- Promotion type: NULL
- Historical prices: [4, 4, 4, 4, 4]

Expected result:
- Discount strength: 0.00
- Historical context score: 0.00
- Promotion valid: False
- Expected deal label: Invalid Deal

Explanation:
The product is being sold at its normal price. There is no measurable saving and it should not be recommended as a promotion.

Implementation concern:
The existing weak promotion rule may flag this product as weak because its discount strength is below 20%. The final classification may consequently return Weak Deal instead of Invalid Deal.


TC-05 – Advertised Promotion Without Price Reduction
Category: Misleading promotions

Input data:
- Product: Synthetic pasta
- Original price: $5.00
- Current price: $5.00
- Unit price: $5.00
- Promotion type: Special
- Historical prices: [5, 5, 5, 5, 5]

Expected result:
- Discount strength: 0.00
- Promotion valid: False
- Promotion fake: True
- Expected deal label: Fake Deal

Explanation:
The product is advertised as a special despite having no actual price reduction. Customers receive no measurable saving.

Implementation concern:
Both the fake and weak promotion flags may be True. The existing final classification prioritises Weak Deal over Fake Deal, which could produce an incorrect customer-facing label.

TC-06 – Discount With Unfair Unit Pricing
Category: Misleading promotions

Input data:

| Product | Category | Original Price | Current Price | Unit Price |
| Target product | Pantry | $20.00 | $10.00 | $10.00 |
| Comparison A | Pantry | $4.00 | $4.00 | $4.00 |
| Comparison B | Pantry | $6.00 | $6.00 | $6.00 |

The target product has a promotion type of Special. Comparison products have no promotion.

Expected result:
- Target discount strength: 0.50
- Target unit price fairness: 0.00
- Promotion misleading: True
- Expected deal label: Misleading Deal

Explanation:
Despite the advertised 50% discount, the target product has the highest unit price within its category. Its unit price fairness is below the misleading promotion threshold of 0.30.

Implementation concern:
The strong promotion flag may also be True. The current final classification prioritises Strong Deal over Misleading Deal.

TC-07 – Missing Original Price
Category:Missing values

Input data:
- Product: Synthetic rice
- Original price: NULL
- Current price: $5.00
- Unit price: $5.00

Expected result:
- Discount strength: 0.00
- Confidence score: 0.80
- Promotion valid: False
- Expected deal label: Invalid Deal

Explanation:
Without an original price, the discount cannot be reliably calculated. The confidence score should decrease by 0.20.

The product should not be recommended as a genuine promotion.


TC-08 – Missing Current Price
Category:Missing values

Input data:
- Product: Synthetic juice
- Original price: $6.00
- Current price: NULL
- Unit price: $3.00

Expected result:
- Discount strength: 0.00
- Promotion valid: False
- Expected deal label: Invalid Deal
- Product should not be recommended.

Explanation:
The current price is required to calculate a measurable saving. Missing current pricing information makes the promotion unreliable.

Implementation concern:
The existing confidence calculation does not explicitly penalise a missing current price. The weak promotion flag may also produce an incorrect final label.

TC-09 – Missing Product Information
Category:Missing values

Input data:
- Product: Synthetic snack
- Original price: $3.00
- Current price: $2.00
- Category: NULL
- Unit price: NULL
- Size value: NULL

Expected result:
- Discount strength: Approximately 0.333
- Confidence score: 0.40
- Category relevance score: 0.00
- Unit price fairness score: 0.00
- Promotion valid: False
- Expected deal label: Invalid Deal

Explanation:
Three missing product attributes reduce the confidence score by a combined 0.60. Although a price reduction exists, the confidence score is below the minimum validity threshold of 0.50.

TC-10 – Extremely High Current Price
Category: Extreme prices

Input data:
- Product: Synthetic household item
- Original price: $10.00
- Current price: $1000.00
- Unit price: $1000.00
- Promotion type: NULL
- Historical prices: [10, 10, 10, 10, 10]

Expected result:
- Discount strength: 0.00
- Historical context score: 0.00
- Promotion valid: False
- Expected deal label: Invalid Deal
- Potential pricing anomaly should be flagged for review.

Explanation:
The current price is significantly higher than the original and historical prices. The product does not represent a discount.

Implementation concern:
The reviewed scoring code does not contain a dedicated extreme-price anomaly detection rule. Anomaly flagging is therefore a proposed improvement rather than confirmed existing functionality.

TC-11 – Negative Current Price
Category: Extreme prices

Input data:
- Product: Synthetic detergent
- Original price: $10.00
- Current price: -$5.00
- Unit price: -$5.00
- Historical prices: [10, 10, 10, 10, 10]

Expected result:
- Input should be rejected or flagged as invalid.
- Product should not receive a Strong Deal label.
- Product should be excluded from recommended promotions.

Explanation:
A negative retail price is invalid for this test scenario and should not be interpreted as a genuine saving.

Implementation concern:
If the negative value reaches the scoring stage, discount strength is clipped to 1.00. This may incorrectly result in a strong promotion because the reviewed scoring and promotion detection functions do not explicitly reject negative current prices.


TC-12 – Zero Original Price
Category: Extreme prices

Input data:
- Product: Synthetic cleaning product
- Original price: $0.00
- Current price: $5.00
- Unit price: $5.00
- Promotion type: NULL

Expected result:
- Discount strength: 0.00
- Confidence score: 0.80
- Promotion valid: False
- Expected deal label: Invalid Deal
- No division-by-zero error.

Explanation:
A zero original price cannot be used to calculate a valid discount percentage. The existing scoring logic replaces zero original prices with missing values before calculating discount strength.

TC-13 – No Historical Pricing Data
Category: Limited historical data

Input data:
- Product: Newly introduced synthetic product
- Original price: $10.00
- Current price: $7.00
- Unit price: $7.00
- Historical prices: []

Expected result:
- Discount strength: 0.30
- Historical context score: 0.50
- Confidence score: 1.00 under existing rules
- Promotion valid: True
- Expected deal label: Strong Deal
- Historical discount rarity remains unverified.

Explanation:
The current price represents a 30% reduction from the stated original price. However, the absence of historical records prevents the model from determining whether the discount is historically uncommon.
The existing neutral fallback score of 0.50 should be applied.

TC-14 – Limited Historical Pricing Data
Category: Limited historical data

Input data:
- Product: Synthetic new grocery item
- Original price: $10.00
- Current price: $8.00
- Unit price: $8.00
- Historical prices: [10]

Expected result:
- Discount strength: 0.20
- Historical context score: 1.00 under the existing formula
- Historical evidence should be treated as insufficient.
- Historical discount rarity should not be presented as verified.

Explanation:
Only one historical price is available. Although that price is higher than the current price, a single observation is insufficient to establish a reliable historical pricing pattern.

Implementation concern:
The current historical scoring function does not enforce a minimum number of historical observations. Both strong and weak promotion flags may also be True at the 20% discount boundary.

TC-15 – Invalid Promotion Receiving a Strong Deal Label
Category: Promotion classification edge case

Input data:
- Product: Synthetic coffee
- Original price: $20.00
- Current price: $10.00
- Unit price: $10.00
- Promotion type: NULL
- Historical prices: [20, 20, 20, 20, 20]

Expected result:
- Discount strength: 0.50
- Confidence score: 1.00
- Promotion valid: False
- Promotion label: invalid
- Expected deal label: Invalid Deal

Explanation:
Although the product has a substantial price reduction, the missing promotion type means it does not satisfy the existing promotion validity requirements.

Implementation concern:
The strong promotion rule does not check promotion validity. The final classification may therefore assign Strong Deal despite the promotion being invalid.
This scenario directly addresses the scoring inconsistency documented in DA-03-T13.

6. Acceptance Criteria Coverage

| Required Scenario Category | Test Cases | Coverage |
| Genuine discounts | TC-01 to TC-03 | Covered |
| Normal prices | TC-04 | Covered |
| Misleading promotions | TC-05 to TC-06 | Covered |
| Missing values | TC-07 to TC-09 | Covered |
| Extreme prices | TC-10 to TC-12 | Covered |
| Limited historical data | TC-13 to TC-14 | Covered |
| Additional classification edge case | TC-15 | Covered |


7. Test Execution Considerations
Historical price scenarios require the specified historical price lists to be supplied through a controlled test fixture or temporary mocked price-history lookup.
The existing synthetic price history module already includes the milk and chocolate examples used in TC-02 and TC-03.
Unit price fairness should be evaluated using controlled category comparison data. Single-product scenarios use the existing identical-unit-price behaviour.
Missing and invalid pricing scenarios should be evaluated at both the input validation and scoring stages where applicable.
The scenarios have not been executed. Predicted implementation concerns require confirmation during subsequent testing.

8. Known Issues and Recommendations
The following areas should be considered during future TVP scoring improvements:

Issues and Recommendation 
Invalid promotions may receive Strong Deal labels - Check promotion validity before assigning customer-facing deal labels. 
Multiple promotion flags may conflict - Establish consistent classification priorities. 
Fake promotions may receive Weak Deal labels - Prioritise fake promotion detection over weak promotion classification. 
Misleading promotions may receive Strong Deal labels - Prioritise misleading promotion detection over strong promotion classification. 
Negative or extreme prices - Introduce appropriate input validation and anomaly detection. 
Missing current prices - Include current price completeness in confidence assessment. 
Limited historical data - Introduce minimum historical observation requirements or a separate historical confidence indicator. 

9. Aldi Model Considerations
The Aldi model uses a separate scoring approach based on previous observed prices, measurable savings and category-relative discount scores.
The scenario categories documented in this report can inform future Aldi testing. However, Aldi-specific expected scores and classifications should be calculated separately using its own scoring rules rather than applying the V2 model's deal labels.

