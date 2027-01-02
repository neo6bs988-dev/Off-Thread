# Fixed-population protocol, before results

Synthetic school phones, a–g (include quote reply g, exclude premarked off-topic h and truncated i). Hold provisional assignments fixed. Unknown rows independently admit either membership in one named topic, without assuming probabilities. Evaluate learning, emergency and locker cluster, original abc versus every three-seat set, including itself. Display emergency abc vs adg. Evaluate both fixed and hybrid at budgets 0,1,2. Use the E18 manual key only in scorer. Exact signed gain = original absolute prevalence error minus alternative error versus all seven. Strictly positive lower bound favors alternative, strictly negative upper favors original, exact zero interval ties, otherwise defer. Primary endpoint mean residual gain interval width, secondary deferral and wrong decisions. Choose the row minimizing worst remaining width, ties earliest. Compare source order and deterministic shuffled order seed 19. No holdout or population claim.

Check endpoints against independent completion enumeration to 1e-12. Cap 12 unknowns and 300 rows. For diverse rankings preserve grouped limit 32. Compare exact enumeration when possible with a separate bounded search using one-swap improvements on the stance-first objective. Up to 1000 rows, 16 topics, 3 sweeps. Include 24, 64, 300, 1000 rows. Require non-worsening vs starting triple on the priority objective, no optimality claim. Five timed calls after warmup. No default promotion.

## Reproduction and interpretation

Run with Node 24 from root. No live model needed.

```sh
node --test core/analysis/missing.test.js core/analysis/grouped.test.js demo/lab/server.test.js
node benchmarks/ranking/missing.js
node benchmarks/ranking/semantic.js
node demo/lab/server.js
```

Open http://127.0.0.1:4173/#lunch after starting the server. Predict, reveal, open the English experiment, then the one-review disclosure. The older selected-only analysis uses a different denominator. Here keep a–g, fix five provisional rows, vary c (no tags proposed) and g (held reply with quoted language). Changing to zero confirms absence of emergency mentions only. It never labels all other topics or stance. Unknown is null. The reply is not a vote. h is explicitly unrelated, i cut, neither reviewed here. The nine rows remain intact. No human annotation saved.

For m confirmed mentions and u unknowns, conditional prevalence spans m/N to (m+u)/N. Evaluate both prefixes under each SAME completion. Use integer residuals before division by 3N. The identified gain extrema are exact conditional on fixed bits being correct. Values between endpoints need not be attainable. No guarantee against errors in those bits or population selection. Minimize the maximum width after resolving one unknown either way, break ties by index. O(N + u 2^u) time, O(u) scratch. Not a probabilistic expected gain. Existing stance review requires a different prediction contract. Select a new review only if useful to the decision maker.

Independent recursive arithmetic checked 243 ternary inputs × 3 pairs including ties. On the English example emergency prevalence is 1/7–3/7. Gain 0–14.29 pp. Reviewing c first guarantees width at most 4.76 pp. Confirming c absent and g present gives a tie. Confirming both absent favors adg.

## Results on one synthetic thread

Three binary tasks × 35 triples, not independent trials. F1 counts abstentions as no positive output for scoring only. Manually align candidate.1 with locker costs. Fixed coverage 2/7, precision 1, recall .3333, micro .50, macro .5556. Hybrid 5/7, 1, .8333, .9091, .8889. Deferral costs below are counts of unanswered comparisons, no monetary utility assumed. No wrong strict decisions or wrong certified ties on this key. The provisional predictions agree on assigned rows by construction of this small diagnostic, so zero errors do not establish real safety. Answers enter the simulated policy only after each choice. Seed 19 uses sequential uniform index draws without replacement.

| mode and policy | mean width at 0/1/2 | deferred at 0/1/2 | mean absolute midpoint prevalence error at 0/1/2 |
|---|---|---|---|
| fixed ordered | .68390/.53878/.39365 | 102/102/98 | .21429/.19048/.11905 |
| fixed random | .68390/.57324/.43129 | 102/100/93 | .21429/.17143/.14218 |
| fixed minimax | .68390/.53878/.39864 | 102/102/102 | .21429/.19048/.12041 |
| hybrid ordered | .34286/.14558/0 | 78/54/0 | .09524/.07143/0 |
| hybrid random | .34286/.16145/0 | 78/51/0 | .09524/.07143/0 |
| hybrid minimax | .34286/.10612/0 | 78/33/0 | .09524/.07143/0 |

The midpoint is a diagnostic, never imputed into selection. Fixed minimax loses to ordered at two reviews. A narrower interval need not resolve a tie. No default policy replacement.

## Diverse ranking stress

Use row index binary bits as additional tags beside one shared tag, stance unresolved every fifth row and cycle remaining labels. Each signature unique, unlike [previous cyclic benchmark](SEMANTIC.md). Start from reversed input. Three sweeps maximum, evaluate all replacements per sweep, stop when unchanged. Approximate only. At fixed topic cap O(N) time and storage, at most 1+9(N−3) evaluations. Never silently sample rows. Node Windows, medians ms after warmup, cumulative process peak KiB.

| rows | evaluations | ms | stance TVD | topic error | missing | peak |
|---|---|---|---|---|---|---|
|24|190|1.672|.20833|.08333|0|49080|
|64|550|1.746|.203125|.14286|0|55548|
|300|2674|14.386|.20|.12667|.10|56444|
|1000|8974|31.150|.20|.14533|0|56444|

At 24 exact 19.335 ms and grouped 8.608 ms agreed. Swap matched the first two scores but selected different IDs. Larger optimality gaps unknown. RSS includes earlier arms. Test high-diversity data separately before promotion.

## Provenance

Input and outputs from [E18](SEMANTIC.md) at 65528d0. Python 3.12.10 sklearn 1.9.0 (team pin 1.8.0). Re-export matched parsed JSON. To reproduce with existing stack:

```sh
python -B -c "import json,subprocess,sys; assert json.loads(subprocess.check_output([sys.executable,'-B','benchmarks/ranking/export_review.py'])) == json.load(open('demo/lab/review-output.json'))"
```

Before real data, require permission, unit and parent keys, target and time boundaries, group and source locks in readiness, near-duplicate clustering across platforms, independent adjudication and held-out later threads. No measured generalization or calibration. Background: [Horowitz and Manski on nonresponse](https://www.sciencedirect.com/science/article/pii/S0304407697000778), [SelectiveNet](https://proceedings.mlr.press/v97/geifman19a.html) and [public code](https://github.com/geifmany/selectivenet). No neural rejector training. Codex assisted.
