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
