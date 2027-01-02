# Which community does the first screen resemble?

A student council is preparing a slide about lunchtime phones. The first three comments all support a ban. Would showing a different three better represent this thread? Would the same slide resemble another forum? Decide who the slide is meant to describe before choosing the order.

Run `node demo/lab/server.js`, visit http://127.0.0.1:4173/#lunch, submit both predictions and open the second disclosure. Switch A to B. Then inspect the evidence and try a single edit or shared errors on the next screen. No model, survey, tracking or install required.

## Reproduce the public synthetic experiment

Base [integration #41](https://github.com/neo6bs988-dev/Off-Thread/pull/41), Node 24.24.0 on Windows. Codex assisted. Run from root.

```sh
node --test core/analysis/references.test.js core/analysis/dependence.test.js demo/lab/server.test.js
node benchmarks/ranking/references.js
python -B experiments/topics/ot_ml_008/compare.py
```

**Fixed protocol.** Hold the first three positions of both orders fixed. Compare each against all eligible root comments, then against two constructed populations of 100 other root comments on that same proposition. The two scenarios deliberately span different compositions. Neither is a poll. No sampling from people, temporal inference, correction or calibration. Each comment gets one vote including unresolved. Count order is support, oppose, neutral, unresolved. A has 90/5/3/2 and B has 40/35/20/5. A fresh pair is constructed per question. This is a controlled sensitivity test with no probability assigned to either scenario.

For counts x and z of sizes m and n, TVD = sum |n xᵢ − m zᵢ| / (2mn). Lower is closer. Compare integer numerators within each reference. Require the same strict winner across both external scenarios or defer. Do not combine this decision with the observed winner. Independent oracle uses one minus summed overlapping mass, tolerance 1e−12. Existing Replay and Stability remain the authority for the observed comparison.

| Case | Observed original → alternative | A | B | Whole discussion vs A / B |
|---|---:|---:|---:|---:|
| Lunch | 50 → 25% | 10 → 28.33% | 60 → 26.67% | 40 / 21.67% |
| Park, reverse control | 11.11 → 55.56% | 58.67 → 10% | 13.33 → 60% | 47.56 / 6.67% |
| Books | 26.67 → 26.67% | 58.67 → 58.67% | 13.33 → 13.33% | 70 / 35% |
| Bus | 66.67 → 0% | 10 → 58.67% | 60 → 13.33% | 58.67 / 13.33% |

All four defer. Three reverse and one ties. No prevalence estimate follows from designed cases. Lunch misses all four family-contact mentions initially. Bus achieves perfect observed stance agreement while every alternative prefix comment mentions taxes, versus three in nine overall. A separate four-row test increases distinct reasons from one to two while stance TVD worsens from zero to 50%. In a five-row test retaining unresolved favors the alternative (26.67 → 20%), conditioning on resolved reverses this (0 → 50%). Never silently renormalize.

**Cost.** Nine alternating blocks per arm, 1,000 passes of four cases per block after 500 warmup passes. Median per discussion with zero-edit Stability alone 0.58 µs, adding two comparisons 1.87 µs. Added JSON 468–483 bytes. Whole benchmark peak RSS 120,752 KiB including fixture setup and stress analysis. No isolated heap or end-to-end speed claim. O(N + 4R) time and O(N + R) space including permutation validation, N ≤ 300, 2–8 panels, each ≤ 1 million counts. Integer intermediates stay below 2^53.

## Integration boundaries and independent evaluation

- [Snapshot](../core/bridge/snapshot.js) binds normalized revision, proposition, labels, ordered IDs and reviewed topic mask. Server-owned synthetic-root-all-v1 fixes the unit, all-inclusive policy, class order and common fixture window. Key each panel by binding, target and source. This is an internal fixture contract. It cannot authenticate an outside source. The preview omits comparisons. Guesses and hypothetical edits never change reference counts.
- [Topic research](../experiments/topics/README.md) supplies multi-label candidates. Keep ID, question, evidence and version per suggestion. Require review before joining to the exercise mask. No suggestion means unknown. Local rerun on 207 reference phrases and 84 English development cases gave micro F1 0.7231 → 0.8235 and macro 0.5803 → 0.6869 for lexical 007 vs learned 008. The team reports seven lost exact sets. No independent Korean validation. E5 requires a local cache and separate threshold. The lab uses synthetic membership.
- [Opinion tools](../opinion-tools/README.en.md) separates collection, data, scoring and calibration. Composition uses binary cells and poll priors (NumPy/SciPy). Embedding-axis predicts support and bounds with cluster exclusion and a zero-axis control. Compare held-out issue MAE and interval coverage. Representative selection matches quotas and text costs, so selected examples cannot recover the input denominator. Code reviewed only. No real corpus run. A support share cannot identify the four counts. Keep such estimates in a separately defined binary view pending target, time and population review.
- [Readiness](../core/analysis/readiness.js) locks groups, sources and normalized duplicates across splits. [Downstream](../core/analysis/downstream.js) plans review before using references. Keep human adjudications, model probabilities and topic vectors in separate tables keyed by source, unit ID, observation revision, target revision and producer version. An article, quote, reply and root have different eligibility. Record parent, language, platform, time, rights and sampling frame. Vector dimensions require encoder/version and normalization. Similarity is neither stance nor probability.
- Before real intake, verify permissions and redaction, freeze a dated inventory, cluster near duplicates and linked sources before splitting, hold out later unseen issues, fit calibration only on dev, freeze orders without labels, then blind two reviewers. Report coverage, unresolved cases, class F1, Brier, exposure error and wrong-direction rate by medium. Neither semantic deduplication nor time leakage is automatically ruled out.
- The next screen separately tests fixed-order label sensitivity, minimal changes, impact review and independent vs shared classification assumptions. Exact and seeded checks remain in dependence tests. External shifts here keep labels fixed. Joint shifts, selection bias, student learning and real model quality remain open.
