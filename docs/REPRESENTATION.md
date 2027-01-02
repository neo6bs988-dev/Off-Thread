# Three seats on a student council slide

Protocol frozen before measurement on #42. Synthetic inputs only. No training or user data.
Compare observed, replay greedy, minimum topic error alone and two lexicographic choices on exactly three seats. Preserve observed order inside chosen sets. Optimize only at depth three. No claim about other depths.

Use four-way stance TVD including unresolved. For each reviewed topic take absolute prefix prevalence error vs all rows, then average across active topics. Multi-label rows count once per topic. Minimize stance then topic error, or the reverse. For both break ties by fewer missing topics, then fewer pairs sharing any topic, then earliest indices. The latter is a repetition proxy only. Also show a coverage-first extreme. No single weighted winner.

Require agreement within 1e-12 against all ordered triples and a separate overlap calculation. Require zero lexicographic gap and no strict dominance on the first two axes for both priority choices. Preserve the bus failure. No default promotion. Check one resolved-label change on frozen orders. Benchmark four cases on equal depth with warmup, report added cost and process peak.

## Reproduce

Run `node demo/lab/server.js` and open http://127.0.0.1:4173/#bus. Predict, reveal and expand the student council disclosure. Switch from greedy to stance first and then coverage. The next screen retains the previous frozen comparison, including the reversed park control. The new panel uses actual Replay greedy even for park.

Run `node --test core/analysis/seats.test.js demo/lab/server.test.js` with Node 24 and Python 3 (PowerShell `$env:PYTHON='python'`). Run `node benchmarks/ranking/seats.js` for every score, shared pairs, reversal radius and timings. No downloads. Codex assisted.

## Results

Each cell gives stance TVD / mean absolute topic prevalence error / missing fraction in percent units. Manual topic groups from [reasons](../demo/lab/reasons.js) supplement the original [synthetic cases](../demo/lab/cases.js) by position. Park row 5 has two tags. Empty lists mean no listed reason. Unreviewed memberships cannot be scored. No importance weights or external reference optimization.

| Case | Observed | Greedy | Topic only | Both priority orders | Coverage first |
|---|---|---|---|---|---|
| Lunch | 50/29.17/75 | 25/12.5/50 | 25/12.5/50 | 25/12.5/25 | 25/12.5/25 |
| Park | 11.11/19.44/50 | 11.11/19.44/50 | 22.22/8.33/25 | 11.11/8.33/25 | 33.33/11.11/0 |
| Books | 26.67/13.33/33.33 | 26.67/13.33/33.33 | 40/11.11/0 | 26.67/11.11/0 | 26.67/11.11/0 |
| Bus | 66.67/11.11/25 | 0/27.78/75 | 33.33/8.33/50 | 0/8.33/50 | 0/11.11/25 |

The two priorities coincide in all four. Zero priority gap within tolerance against 2,388 ordered triples (1320 + 504 + 60 + 504). No strict dominance against either priority on the first two axes. Bus drops from three shared pairs to zero but misses more topics than observed. Park coverage sacrifices stance. A single resolved edit can make the priority choice worse than observed on stance in lunch, park and books, none found within one edit for bus. Additional diagnostic after the main run: three untagged supporters and two opponents citing distinct reasons. Stance first selects one opponent, topic first both. This constructed witness is separate from the four UI cases.

Windows Node v24.24.0, 40 alternating warmups, seven alternating blocks per arm of 100 calls each. Median microseconds Replay alone vs Replay plus all policy calculations: lunch 3.40 vs 445.03, park 2.55 vs 160.86, books 1.83 vs 25.19, bus 2.49 vs 157.52. Process peak RSS 125616 KiB including fixtures. No isolated memory or speed gain claim. Each combination reuses Stability for a linear scan, hence O(N^4) at fixed topic cap. Limit 24 rows, 16 topics, at most 2024 triples, cached per server fixture. Keep this exact method as a small exercise.

## Integration contract and research

Keep [snapshot](../core/bridge/snapshot.js) identity, source/platform, content unit and parent, capture time vs publishing time, exposure permutation, population and eligible denominator. Bind reviewed topic sets and stance evidence to observation ID, observation and target revisions. Sentiment stays separate. Store model version, calibration and abstention separately from reviewed labels. Embeddings need encoder, dimension, normalization and version. Articles, quotes and replies need separate eligibility. These are handoff requirements. Current static tags are fixture-local and must be rechecked when reordering rows.

[OT-ML-008](../experiments/topics/ot_ml_008/suggest.py) learned mode ran locally on two English diagnostic sentences. Join by issue and ID with mode and threshold. Two provisional tags for one, abstention for the other. No automatic acceptance. Lexical 007 is the reference, E5 needs its own cache. No independent accuracy claim. [Representative selection](../opinion-tools/scoring/representative_comments.py) optimizes quotas and reading costs. Binary composition and embedding-axis support estimates cannot determine four stance counts.

[MMR implementation](https://github.com/MaartenGr/KeyBERT/blob/master/keybert/_mmr.py) trades relevance against similarity. [xQuAD](https://theses.gla.ac.uk/4106/) models query aspects. [Non-dominated sorting](https://pymoo.org/algorithms/moo/nsga2.html) supports larger searches. Here two exact priority extremes are enough. No embedding redundancy inference, diminishing returns assumption, genetic search or global robustness claim. Future work should blind topic review and stress missing labels before ranking real content.
