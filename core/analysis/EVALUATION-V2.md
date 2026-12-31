# Review challenge v2

Public synthetic stress cases only. Preserve challenge.js as v1. Use separate,
discussion-disjoint validation data for future model selection. Do not tune here.

Run node core/analysis/challenge-v2.js for the full report and
node --test core/analysis/challenge-v2.test.js for checks. Requires the review
API in PR #8. No training, model calls or source records.

Twelve equally weighted scenarios with N=6..10, k=1..4. The start string
uses +, -, 0 and ? (fixed unresolved). Each digit/10 supplies current-class
probability. Split the remaining mass between the other two classes cyclically
by source index. These are assumptions, not calibration measurements. Cases
include prefix and tail shifts, errors cancelling in the aggregate, overconfidence
and no errors. All one-shot selections precede key decoding. Perfect corrections
are simulated on copies for budgets 1, 2 and 3. Use original TVD only.

Compare observed order, Fisher-Yates (32 uint32 seeds from multiples of
2654435761), low current probability, high Shannon entropy, small top-two
margin, maximum sensitivity and expected absolute impact. Ties use source
index. Runtime per ranking O(N log N) for fixed categories, memory O(N).
Evaluation has 456 rankings, three prefix budgets each. No latency claims.

Report absolute error against true-label TVD. Gain = initial minus residual.
Harm is fraction with gain below -1e-12. Yield = corrected errors / budget.
Median and worst include individual random trials. W/T/L compares impact
against each policy by scenario mean with tolerance 1e-12. Each budget
has 12 observations per deterministic policy and 384 for random.

At one review, margin beats impact on mean error (.0819 vs .1049).
At two, uncertainty ties impact in all 12 cases. At three, impact wins one
and ties eleven. In cancel, correcting one of two opposing errors can worsen
TVD accuracy. Do not adopt impact as the default on this evidence.
