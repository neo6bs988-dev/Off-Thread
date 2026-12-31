# Fixed-order stance evaluation

Run `node --test core/analysis/downstream.test.js` on Node 24. The test is a
public synthetic regression, including a deliberately adverse case. No model
has been run. Import `evaluate(manifest,batch,reference)` from downstream.js
for one discussion at a time. The test contains a complete call.

1. Freeze the full manifest before tuning. Supply one {group,revision,split}
   per snapshot. Group related threads, duplicates and translations together.
   Keep train, dev, public-synthetic and holdout in separate stores. Only dev
   informs tuning. Train cannot be scored here. Holdout requires model output.
   Group isolation is checked within the supplied manifest. Completeness,
   deduplication, source declarations and prior exposure need human audit.
2. Pin the target and ordered observation revision, model version and ranking
   policy in the run record. Supply batch {target,revision,source,k,budget,order,rows}.
   Use synthetic or model as source. Each of 4–300 rows has unique opaque string
   id and p (support, oppose, neutral probabilities in that tie order, or null
   to abstain). Use zero-based permutation order from predictions or a preset
   baseline, never from reference labels. Freeze both prefixes at depth k.
   Topic memberships are separate. Do not use topic scores as stance probabilities.
3. Keep reference {target,revision,rows} evaluator-only. Match IDs in order
   with label 1, -1, 0 or null (unresolved). Never pass gold to the predictor.
   Do not commit private inputs. Review plans use predictions alone.

Coverage uses all rows. Resolved coverage uses known gold. Classification
excludes unknown gold and counts abstentions on known gold as misses.
Macro F1 averages classes present in gold or predictions on known gold.
Brier is the mean summed squared probability error. ECE uses ten equal-width
top-confidence bins including 1 in the last. Both use scored rows only.
Undefined ratios return null. TVD errors use all four buckets, including
unknowns, and compare absolute differences at fixed k. Disagreement compares
the sign of original minus alternative TVD, ties included. Review simulates
perfect replacement on selected non-abstained rows. Negative reduction per
review means increased absolute gain error. Report each thread separately
with denominators. Do not infer population or cross-platform performance.
