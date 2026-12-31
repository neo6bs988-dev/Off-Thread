# Single-label sensitivity

Run from the repository root with Node 24.

```js
const {analyze, analyzeReplay} = require('./core/analysis/sensitivity');
const r = analyze([1,1,-1,-1], 2, 'binary');
console.log(r.metrics.original); // baseline .5, min = max = .25, four tied changes

// For one validated 0.1 batch (including output from PR #6's toReplay):
function simulate(batch) {
  return analyzeReplay(require('./demo/engine').convert(batch), 1, 'stress');
}
```

Use one discussion, one target and one revision per call. Keep the original batch,
annotation revision and ID mapping together locally. Attach results to that snapshot
only. Replay drops revision information, so it cannot establish freshness or detect
mixed sources after conversion. Validate evidence and revision upstream. Never
write simulated assignments back. Coordinate boundary changes with replay and
normalization owners. Keep model predictions separate from reviewed labels.

- Mathematical input is a dense synthetic vector in original order. Codes are
  support 1, oppose -1, neutral 0, unresolved null. Optional fourth argument is a
  complete permutation of zero-based source indices. For real data use the
  replay route above, which calls measure once and freezes its greedy order.
- Choose one integer depth 1 ≤ k ≤ N ≤ 10,000 and an explicit policy.
  stress allows all four hypothetical categories. resolved fixes unresolved rows.
  binary fixes both neutral and unresolved. Each eligible row changes to every
  other eligible category once. All denominators include unresolved rows.
- supportAll = support count / N. original and frozen measure TVD between
  the first k and all N in the corresponding order. improvement = original
  minus frozen for the same assignment. Positive means lower alternative TVD.
  Orders never change during simulation. Reoptimization would answer a different
  question and repeated full ranking would be quadratic.
- Values are fractions. min and max exclude the unchanged case. maxAbs is
  the largest absolute change from baseline. With no eligible change all three
  are null. evaluated counts all assignments. exact means no sampling.
  tieCount counts assignments, including zero-change ties. witnesses lists
  the first 16 in source then code order, with signed delta (new minus baseline).
  truncated signals omitted ties. Local indices can still be linkable.
- For class c use residual N × prefixCount(c) − k × totalCount(c).
  TVD = sum of absolute residuals / (2Nk). A move transfers N−k inside
  the prefix or −k outside between two residuals. Compare integer numerators
  before division. O(NC + C) time and O(N + C) space for C=4, one depth,
  at most 3N moves, constant bounded output. Replay also scans input strings.
- Use plain parsed data. Bound bytes before parsing. Replay caps UTF-16 units
  at 256 per ID, 32,000 per text or target and 8 million combined.
  Invalid inputs throw TypeError or RangeError. No network, logging or storage.
  Results describe deterministic sensitivity only. They establish no probability,
  model accuracy, population representativeness or behavioral effect.

Run `node --test core/analysis/sensitivity.test.js` for the independent recount.


## One-shot review (experimental)

```js
const {review} = require('./core/analysis/review');
const input = {target:'t',revision:'r1',y:[1,-1,null]};
const predictions = {target:'t',revision:'r1',source:'synthetic',entries:[
  {index:0,p:[.8,.1,.1]}, {index:1,p:[.4,.5,.1]}
]};
const plan = review(input,predictions,{metric:'original',policy:'impact',k:1,budget:1});
```

Use a trusted snapshot of a single discussion. Bind revision to discussion, order,
labels and annotation version upstream. Matching opaque strings (1–128 UTF-16 units)
check consistency only. Use plain parsed data, cap bytes before parsing and retain
model version and calibration records separately. Never pass raw comments.
Each resolved index needs exactly one vector [support, oppose, neutral] with finite
entries in [0,1] summing to 1 within 1e-9. No renormalization. Source is synthetic,
model or human. Null indicates insufficient evidence and stays fixed in denominators.
Exclude it from entries. Reject missing inference or handle abstention upstream.
Invalid requests throw TypeError or RangeError.

Specify supportAll, original, frozen or improvement as above. The latter two
require order, held fixed. Choose observed, random (uint32 seed), uncertain
(lowest current probability), sensitive (largest possible absolute change)
or impact. Budget 0–10000 returns at most that many resolved rows. For each
index and label, current is the supplied probability of that label. For transitions
d = new metric minus baseline, maximum = max |d|, signed = sum p*d and
impact = sum p*|d| in metric units. Rank starts at 1. Impact sorts descending,
ties by source index. No rescoring after selection or annotation writes.
Time O(NC + N log N), memory O(NC + B), C=4. No model calls.

Support impact equals probability of crossing the support boundary divided by N.
For binary flips this duplicates uncertainty ordering. For original TVD the same
class and prefix membership give identical transition profiles. Equal vectors
then tie. Full depth gives zero TVD impact. Position can matter at short depths.
Expected magnitude does not guarantee error reduction. Opposing errors can
cancel and fixing one alone can increase error.

Run `node core/analysis/challenge.js` for synthetic v1. Twelve equally weighted
cases, original TVD, budgets 1 and 2, perfect simulated corrections. Random
uses Fisher-Yates with LCG seeds 1–32 per case. Worst is over individual runs.
Yield counts wrong labels selected per review. Gain is initial absolute error
minus residual. impactWTL compares impact with each row by case mean (1e-12 ties).
The short-prefix binary cases favor early review. No calibration or population
claim. Keep future held-out discussions separate from these synthetic fixtures.
