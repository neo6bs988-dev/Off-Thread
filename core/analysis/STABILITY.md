# Fixed-order conclusion stability v1

After prediction reveal only, call from the repository root.

```js
const {stability} = require('./core/analysis/stability');
const y = [1,1,1,-1,0,1,-1,null,-1,null,1,1];
const order = [0,3,1,7,2,6,4,5,10,9,8,11];
console.log(stability(y,order,3,'resolved',2));
```

The synthetic lunch replay reduces prefix TVD from 0.50 to 0.25.
Changing index 0 from support to oppose makes the fixed alternative worse
by 1/12. Both minimum distances are one. This tests dependence on labels,
without claiming that any annotation is wrong.

Supply one validated discussion in original order and a zero-based permutation.
Keep target, source revision, label version and order with results upstream.
Plain dense arrays only. Bound bytes before parsing. Use 1 (support), -1
(oppose), 0 (neutral), null (unresolved). Binary edits move within the first
two categories, resolved within three and stress within four. Others stay fixed
and count in both denominators. Pass lowercase policy names. Depth 1..N,
N <= 10000, budget 0..2. Invalid inputs throw TypeError.

Gain = original minus alternative TVD at the same depth against the changed
full distribution. For each class the residual is N times prefix count minus
k times total count. Divide the sum of absolute residuals by 2Nk. Integer
numerators decide loss (gain <= 0) and reversal (gain < 0). Neither order
is reoptimized. ALREADY statuses have radius zero for conditions already met.
FOUND_EXACT reports the first minimal simulated witness. NOT_FOUND_WITHIN_BUDGET
leaves radius null. A tie can still be searched for strict reversal. singleMin
is null when singles are skipped or unavailable. evaluated counts distinct
representative trials by depth, including the unchanged baseline.

Moving a label transfers the same residual in each order for any two rows
with identical source category and two membership bits. Thus their effects
are exchangeable, including in pairs by additivity before absolute values.
One representative per transition and two distinct indices for repeated
groups suffice. All singles precede pairs. Explicitly recount each witness.
At most 4C(C-1)=48 moves and 1176 unordered pairs with repetition.
Time O(N + C M²) for M moves and C=4, space O(N+C+M).
Run node --test core/analysis/stability.test.js.
