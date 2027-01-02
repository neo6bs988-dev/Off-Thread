# From suggestions to a three-comment decision

Frozen evaluation on #45. Use the public nine English school-phone rows in experiments/topics/engine/example.json. Never pass reference labels into prediction. Gold topic sets by ID: a learning, b emergency, c empty, d/e/f locker cost, g emergency, h/i unknown. Collapse a discovered group to locker cost only in scoring if its representative text concerns locker keys (manual alignment). Compare fixed vs hybrid suggestions, selective coverage over nine, micro P/R/F1 and macro F1 on seven known rows over learning/emergency/locker cost plus any extra emitted classes. Count held as no positive predictions only in scoring. Rank only assigned rows, report denominator changes, never equate unknown with reviewed empty. Hold on fewer than three. Evaluate stance-first three-seat choice against reference topic error on the same eligible set. Compare frozen stance with one resolved change. No model promotion.

Controlled topic edits on bus, fixed stance, compare true mean topic error and F1. Search all single binary tag flips for a higher F1 but worse selection. Include correlated loss, merge, split and unknown. Public diagnostics only.

Exact grouped search on 12/24/50/100/300/1000 cyclic synthetic rows. Compare all policy outputs including IDs against seats at 12/24, require exact equality. Preserve the original cap. Group budget 32 distinct signatures, 1000 rows, 16 labels. Abort outside budget. Median of five runs after two warmups, time and process RSS, no speed threshold or default replacement.

## Reproduce and challenge

Run from root with Node 24. On Windows set `$env:PYTHON='python'` for tests.

```sh
node demo/lab/server.js
# In another terminal
node --test core/analysis/grouped.test.js core/analysis/seats.test.js demo/lab/server.test.js
node benchmarks/ranking/semantic.js
python -B benchmarks/ranking/export_review.py
```

Visit http://127.0.0.1:4173/#lunch and reveal predictions, then expand the separate English experiment. [Offline exporter](../benchmarks/ranking/export_review.py) uses only the team's [synthetic input](../experiments/topics/engine/example.json). Compare its JSON to [saved output](../demo/lab/review-output.json) before any replacement. No student uploads, no Python subprocess on HTTP requests. Regeneration needs the team's existing Python stack. Local Python 3.12.10 sklearn 1.9.0 differs from the team's 1.8.0 pin. No installation performed. CI replays the projection, not the complete model build.

The source digest covers LF-normalized input including target and order. Producer comment-review-1.0 at 37a0618 uses learned English topic retrieval, TF-IDF discovery and explicit stance cues. Similarity is uncalibrated. Evidence is the keyed source text and cluster keywords, not a causal explanation. The fixture uses the same digest for target revision. Record separate source, observation, model artifact and target versions before independent intake. Keep parent links, publication time separate from exposure, opinion axes separate from sentiment and vectors. No embedding artifact, human adjudication or calibrated probabilities supplied. The reply and empty-label interventions are hypothetical only. Never treat a quote as the author's vote.

## Public diagnostic, not a holdout

Fixed assigned 2/9, hybrid 5/9. Precision 1 for both, recall .3333 vs .8333, micro F1 .5000 vs .9091, macro .5556 vs .8889. Manual alignment of candidate.1 to locker costs is for scoring only. Emergency reply g remains missed. Coverage is over nine and scores over seven. Fixed defers, hybrid selects a,d,e with stance TVD .2667 → .2000 and reference topic error .1333 on five eligible rows. One resolved stance edit did not reverse that comparison. Marking g as emergency gives a,d,g. Separately confirming c has no applicable topic gives a,b,d. Each changes eligibility to six, so do not infer causal improvement or review efficiency.

Bus annotation sensitivity, one bit at a time: 17/36 selected sets changed. With zero-based row 1, adding dispatch gives micro F1 .9333 and +.02778 true topic error vs clean, removing student cost gives .9231 and zero excess. These are different perturbations, not nested corrections. Removing all tax tags adds .08333, merging dispatch into student cost adds .02778, splitting one tax label adds zero. Park partial second-tag deletion changes [1,2,6] to [4,5,6] without increasing error. These are forced diagnostic faults, not observed model rates. No measured distribution shift or claim about real-world accuracy.

## Bounded exact search

Same stance and same sorted label set imply identical score contributions, including pair overlaps. For each multiset of three signatures retain earliest available IDs and compare sorted triples on ties. Global denominators still use all rows. At fixed topic cap runtime O(N + G^3), auxiliary space O(N + G) including permutation validation. No approximation. No claim for positional weights or semantic distances. G above 32 is rejected, even at small N. The original scorer remains the product default.

Windows Node 24, cyclic bus rows (8 signatures), reverse control input. Timings are medians in ms. RSS is cumulative process peak, not allocation per call.

| N | states | original | grouped | stance TVD | topic error | missing | peak KiB |
|---|---|---|---|---|---|---|---|
|12|84|0.8023|0.2537|.1667|.0833|.25|121280|
|24|119|6.7595|0.1418|.0833|.0833|.50|121388|
|50|120|outside cap|0.1630|.0333|.0800|.50|121388|
|100|120|outside cap|0.2949|.0067|.0850|.50|121388|
|300|120|outside cap|0.2771|.0067|.0833|.50|121388|
|1000|120|outside cap|0.5772|.0007|.0835|.50|121388|

All six outputs matched at 12 and 24, including IDs. Larger runs lack independent exhaustive confirmation. Grouping does not solve high-cardinality diversity. The synthetic benchmark cannot predict end-to-end latency.

Behavioral tests informed by [CheckList](https://aclanthology.org/2020.acl-main.442/) and [public implementation](https://github.com/marcotcr/checklist). See [previous protocol](REPRESENTATION.md) for priority definitions. Codex assisted.
