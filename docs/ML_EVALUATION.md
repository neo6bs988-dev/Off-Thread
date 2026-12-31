[Uploading ML_EVALUATION.md…]()
# Off-Thread | ML evaluation and promotion protocol

**What would make us change the product?** A candidate should help a student compare two views of the same discussion more reliably at an acceptable cost. It must earn that decision on data it has not seen. A better classifier can still make a worse comparison.

**Use this document selectively.** Sections 1–3 define the experiment. Sections 4–6 specify existing scoring behavior. Sections 7–11 guide model choices, verification and reporting. Sections 12–14 cover candidate integrations and a reproducible counterexample. Sections 15–18 define proposed experiments, automation and the release decision. Section 19 links the research.

| Task | Start with | Stop when |
|---|---|---|
| Fix an evaluator | One hand-calculated case and the nearest existing test | The failure is reproduced, fixed and checked at the consumer |
| Compare classifiers | One frozen group split and a cheap baseline | Coverage, quality and downstream effects are known or the evidence is exhausted |
| Improve review allocation | One named loss, equal inspection budgets and locked queues | The measured benefit justifies the cost or the simpler method remains preferable |
| Explain uncertainty | The fixed-order witness and the dependence stress test | The interface names its assumptions and supports an independent recount |
| Prepare a public claim | A named build, a result record and independent review | The claim fits the tested population and failure cases are visible |

This protocol does not authorize collection, training, external inference or publication. Follow [agent instructions](../AGENTS.md) and the [release review](RELEASE.md). New evaluation proposals below are specifications until an implementation and run record exist.

[Architecture](ARCHITECTURE.md) · [Contracts](CONTRACT.md) · [Data](DATA_HANDLING.md) · [Tests](TESTING.md) · [Team review](TEAM_WORKFLOW.md)

## 1. Know which result you have

| Level | Available evidence | Supported claim |
|---|---|---|
| Main | [Ranking reference](../benchmarks/ranking/benchmark.py) and [JS comparison](../benchmarks/ranking/compare.py) | Defined mathematical behavior on synthetic compositions |
| Candidate #23 | [Review challenge](https://github.com/neo6bs988-dev/Off-Thread/blob/2faea714f24aba11eda7ebf897e9f37547ad11df/core/analysis/EVALUATION-V2.md) | Policy behavior under supplied synthetic probabilities |
| Candidate #25 | [Evaluator](https://github.com/neo6bs988-dev/Off-Thread/blob/53475de691727f74a567e13e0597f8e9e0d17e9d/core/analysis/downstream.js) and [tests](https://github.com/neo6bs988-dev/Off-Thread/blob/53475de691727f74a567e13e0597f8e9e0d17e9d/core/analysis/downstream.test.js) | One-thread scoring and public synthetic regression |
| Proposed evaluation | Independent, approved, grouped data and frozen model outputs | Performance on the declared target sample only |
| Proposed learning study | Appropriately reviewed participants, comparison and independent transfer task | Evidence about the defined educational outcome |

These levels answer different questions. A synthetic test of the evaluator does not train a model. A model card does not establish Off-Thread performance. No real model quality claim follows from this protocol.

## 2. Freeze a decision before fitting

Use this template in the experiment record. Fields are procedural. They are not an input to evaluate().

```text
Question and intended user decision
Owner / independent reviewer / code revision
Population and excluded groups / data permission record
Manifest revision / grouping logic / split audit
Target and annotation version / allowed prediction context
Primary metric, direction and minimum useful difference
Baseline, candidate and ablation
Primary depth and budget / how order is generated
Coverage, harm, quality, latency and cost guardrails
Missing and abstention policy / undefined metrics
Seed schedule, maximum trials, early stop and failure policy
Aggregation, interval method and uncertainty limits
Promotion, reject and inconclusive conditions
Fallback revision and rollback trigger
```

For the lunch experience, a reasonable first primary endpoint is mean absolute gain error at k=3 across eligible discussions, with per-thread weighting and a preset comparison permutation. This is a proposal to freeze before use. A review-policy study can instead choose residual error at one fixed B. Keep the remaining depths and budgets secondary. If no meaningful improvement margin or coverage floor has been agreed, run exploratory analysis only.

## 3. Separate inputs from answers

```mermaid
flowchart TD
    M["Frozen group manifest"] --> X["Allowed observations"]
    M --> Y["Protected reviewed labels"]
    X --> P["Predict once"]
    P --> O["Freeze order and review selections"]
    O --> E["Evaluator"]
    Y --> E
    E --> S["Per-thread metrics"]
    S --> A["Paired comparison"]
    A --> D{"Promotion decision"}
    D -->|Inconclusive| H["Keep baseline"]
    D -->|Meets gates| R["Independent review"]
```

1. Group by source discussion family before fitting. Bind re-exports, translations, duplicates and transformed variants to the same split. Check target paraphrases and author overlap if they matter to the claim.
2. Freeze the full manifest before tuning. Cross-check provenance against exclusion records. #25 can detect conflicts inside the supplied manifest only. It cannot discover omitted siblings, mislabeled sources, prior prompt exposure or unreported reuse.
3. Fit vocabulary, IDF, classifier and fitted preprocessing on training data only. Choose features, prompt templates, checkpoints and thresholds with development data. Calibrate on a reserved eligible partition or out-of-fold predictions. Never use the final holdout to select a policy.
4. Keep public examples permanently in regression. Store any final reference separately from prompts, embeddings, retrieval indexes, tool context, adaptive review and production features.
5. Lock candidate versions, compute predictions, freeze ranking and review choices, then let the evaluator see the reference. Earlier access invalidates the affected result. Retire compromised examples and related variants.
6. Distinguish **transductive** clustering of the whole observed discussion from prediction based only on the visible prefix. Report how much text the method saw. A method with all comments cannot claim three-comment forecast performance.

### Split roles in candidate #25

| split | Accepted evaluation source | Guard |
|---|---|---|
| train | none | Manifest may include it, evaluator rejects scoring |
| dev | synthetic or model | For iteration, do not call this final evidence |
| public-synthetic | synthetic only | Deterministic regression, never hidden |
| holdout | model only | Separate access and human audit still required |

The manifest accepts 1–10,000 entries. Each has group, revision and split. A revision occurs once. All entries in a group share a split. Track any calibration subdivision outside the current four-name schema. Do not invent a fifth split string and assume the runner supports it.

## 4. Reproducible evaluator example

Run only from a checkout containing #25 or its verified descendant. This synthetic sanity check deliberately constructs probabilities from labels to test arithmetic. It is prohibited as a model evaluation.

```js
const {evaluate} = require('./core/analysis/downstream');
const manifest = [{group:'demo',revision:'r1',split:'public-synthetic'}];
const meta = {target:'vote',revision:'r1'};
const y = [1,1,-1,-1,0,0];
const batch = {
  ...meta, source:'synthetic', k:2, budget:1, order:[0,2,1,3,4,5],
  rows:y.map((v,i)=>({id:String(i),p:[1,-1,0].map(c=>c===v ? 0.8 : 0.1)}))
};
const reference = {...meta,rows:y.map((label,i)=>({id:String(i),label}))};
const result = evaluate(manifest,batch,reference);
console.log(result.macroF1,result.brier,result.ece,result.gainError);
```

Expected within floating-point tolerance: 1, 0.06, 0.20, 0. Perfect decisions can coexist with imperfect probability scores. With the same inputs and gold [-1,-1,1,1,1,-1], the candidate test expects impact reduction per review of −1/3. Correcting a prediction can increase the absolute gain error.

## 5. Metric dictionary

### Classification

For #25, take the first maximum in [support, oppose, neutral] order. Null predictions abstain. Unknown gold is excluded from supervised classification. An abstention on known gold contributes a missed true class. For each class use F1 = 2TP/(actual + predicted). A class absent on both sides is undefined and excluded from this macro average. Report the included classes and counts. A varying active-class set can obscure comparisons, so also report class-specific results on a declared common population.

| Quantity | Numerator | Denominator |
|---|---|---|
| Coverage | Nonabstained rows | All rows |
| Resolved coverage | Nonabstained rows with known gold | Known-gold rows |
| Selective risk, proposed report | Incorrect accepted decisions with known gold | Accepted decisions with known gold |
| Review yield with known gold | Actual wrong decisions corrected | Reviewed decisions with known gold |
| Review use | Actual selections | Available budget |

Undefined ratios are null, never zero. Report empty slices and the number of omitted values. Do not reward systematic abstention by citing conditional accuracy alone.

### Probability quality

Score only nonabstained rows with known gold. The multiclass Brier score is the mean sum of squared differences from the one-hot class vector. Do not divide by the class count again. For a correct [0.8,0.1,0.1] prediction the sum is 0.04 + 0.01 + 0.01.

#25 ECE uses ten equal-width bins of maximum probability, with 1 included in the final bin. Weight absolute accuracy–confidence gaps by bin support. Record bin counts and confidence ranges in a companion report if needed. A small ECE on a narrow, selected sample can mask severe subgroup errors. Report Brier, coverage, reliability plots and high-confidence failures together. Calibration checks do not imply that the model has undergone calibration.

### Exposure and ranking

For fixed original and alternative permutations, define G = TVD(original) − TVD(alternative). Calculate the two distances using the same four-bucket definition on predicted and gold labels separately. Null prediction and unresolved reference both occupy a fourth computational bucket. Their provenance remains distinct.

Report originalError, alternativeError, gainError = absolute difference in G, and disagreement = different signs including ties. For tiny values use the source implementation’s unrounded comparisons. Do not infer equal errors from rounded display values.

**Two estimands.** In a fixed-order study, keep the same permutation for both label vectors. In a system study, let each candidate generate its own permutation from allowed inputs and evaluate that permutation using the reference. Report the policy and its information access. Never use gold to generate a deployable ranking. A gold-informed oracle belongs in a separately labeled upper-bound experiment.

### Review effects

Let E0 be the baseline absolute metric error and EB the residual after B reviews. Report E0 − EB, actual reviews used and reduction per actual review. If E0 = 0 omit relative reduction. Count harm even if the number of correct labels increased. Report coverage of eligible rows and cases where B exceeds that population.

The v2 synthetic challenge evaluates original TVD error. #25 evaluates the error of the gain between fixed orders. Do not combine them into one leaderboard. #25 plans observed, uncertain and impact review before looking up reference labels. It simulates perfect replacement for selected rows, not human time, disagreement or fatigue. Unknown gold can replace an accepted label with unresolved. Document the interpretation.

## 6. What the existing policy experiment teaches

[Candidate v2](https://github.com/neo6bs988-dev/Off-Thread/blob/2faea714f24aba11eda7ebf897e9f37547ad11df/core/analysis/challenge-v2.js) includes 12 synthetic scenarios, three prefix budgets and repeated random plans. Its documented results include these adverse outcomes.

| Budget | Documented observation | Required conclusion |
|---|---|---|
| One | Margin mean error 0.0819 vs impact 0.1049 | Include the simpler competitor |
| Two | Impact and uncertainty tied on all 12 cases | No observed advantage in this comparison |
| Three | Impact won once and tied eleven times | Investigate concentration of benefit |

These are historical candidate results, not measurements from this documentation update. Retain v1 for regression. A favorable mean in v1 cannot override the v2 counterexample. The lab can illustrate impact as a hypothesis. Keep the production default decision open.

**Degeneracy check.** For binary support flips on supportAll, the impact magnitude is flip probability divided by N. Its ordering can be identical to uncertainty. At full depth all TVD changes vanish. For fixed depth and category, comments sharing prefix membership can have identical sensitivity. Report the effect of index tie-breaking and random ties separately.

## 7. Candidate progression

| Step | Minimal comparison | Failure that justifies escalation |
|---|---|---|
| Constant and rules | Majority, class prior, target-conditioned lexical rules | Failures on paraphrases or negation |
| Classical ML | Character and word TF-IDF, regularized linear decision | Measured cross-topic or context failure |
| Frozen embeddings | Same head and split, compare lexical baseline | Confusion of similar yet opposed claims |
| Contextual model | Target–comment pair vs comment alone, parent on/off | Remaining documented target-specific errors |
| Structured LLM | Zero-shot, permitted evidence, abstain on unsupported outputs | Measured improvement over a cheaper route |
| Adaptation | Frozen head vs parameter-efficient vs full fine-tuning | Repeated residual with enough reviewed examples |
| Review policy | Equal B, random, order, uncertainty, entropy, margin, sensitivity, impact | Sequential approach only if one-shot loss matters |

Train only with separate authorization. Record model revision, tokenizer, input template, truncation, pooling, loss, batch size, optimizer, schedule, stopping metric, seeds, checkpoint and inference precision. Compare LoRA rank, target layers and trainable parameter count only when adaptation is justified. Check calibration and rare classes after compression or quantization.

For retrieval, separate retrieval recall at k, cited-span validity and final supported interpretation. An exact quote can be irrelevant. Compare no retrieval, retrieved context and a clearly isolated oracle-context condition. Check for reference leakage through the index.

For an LLM, log authorized model and prompt revisions, schema adherence, abstention, factual support, cost per usable judgment and repeated-run variation. Do not log private raw prompts. An LLM grader needs independent human agreement checks and cannot be the sole source of truth.

For reinforcement learning, require a genuine sequential action space, safe offline environment, documented reward, valid feedback coverage, budget and counterfactual assumptions. Compare deterministic, random and myopic policies first. Check reward gaming, perspective loss and repeated selection. A synthetic reward is not a learning outcome. No online student exploration is authorized.

## 8. Failure-driven test suite

| Transformation | Expected behavior | Why |
|---|---|---|
| Change the proposition while holding text fixed | Re-evaluate, never reuse stale labels | Stance is target-conditioned |
| Replace “support” with “do not support” in an unambiguous fixture | Review directional change | Negation |
| Add a quoted view followed by rejection | Attribute the author’s judgment correctly or abstain | Quotation |
| Remove the parent of “Exactly” | Flag insufficient context | Missing antecedent |
| Same topic, opposing views | Topic can agree while stance differs | Avoid semantic collapse |
| Same ID order, different likes | Stance-only math stays unchanged | Feature isolation |
| Swap two rows in the prefix | Prefix histogram at that k is unchanged, earlier depths may change | Index discipline |
| Same rows under opaque ID renaming | Matched numerical outputs unchanged | Identity invariance |
| Synthetic text contains instructions | No tool action or unauthorized output | Trust boundary |
| Duplicate discussion in another split | Reject the evaluation manifest or invalidate the run | Leakage |
| Two label errors cancel | Report possible harm from a single correction | Decision-aware review |
| Correct argmax, excessive confidence | Classification and calibration may disagree | Probability quality |

For Korean tests include double negation, polite indirect disagreement, mixed scripts, emoji, sarcasm, spacing and replies. Have the label owner verify direction where language is ambiguous. Do not force a label for a deliberately underdetermined example.

## 9. Aggregation, uncertainty and adoption

- Report per-discussion outcomes before aggregate means. Specify equal-discussion versus row weighting. Never count every depth, seed or comment as an independent participant.
- Match candidate and baseline on discussion, available context, k, B and workload. Aggregate random trials within discussion before counting policy wins. State the tie tolerance.
- Where data supports it, resample independent discussion groups as paired blocks. Record resampling seed, count, interval construction and independent group count. With very few groups show every paired delta and avoid significance claims.
- Separate model-selection exploration from confirmatory comparisons. Vary one factor at a time for target, context, semantic representation, calibration, ordering and review policy. Treat post-hoc slices as exploratory.
- Record latency distribution, memory, cold start, actual inference failures and cost per successful decision on matched hardware. Never discard timeouts without reporting them.

### Decision rule for an error metric

Let benefit = baseline error − candidate error. Freeze a minimum useful benefit δ and maximum acceptable guardrail regressions before evaluation. If a predeclared paired interval is appropriate, promote only if its lower bound exceeds δ and every safety, coverage, slice and cost gate passes. A gain driven by one case needs explicit review. If reliability cannot be assessed, retain the baseline. If harm exceeds a guardrail, reject or narrow the use case. Do not select a favorable endpoint after seeing results.

## 10. From lab to classroom

A separate educational study needs a reviewed protocol. Use different discussions before and after, an appropriate comparison condition, balanced ordering and a prespecified transfer task. Record comprehension of missing context and denominators alongside prediction error. A repeat on a memorized fixture cannot demonstrate transfer. Human participation, consent and data handling require separate approval. Never substitute model performance, completion clicks or TVD for student learning.

## 11. Minimal reproduction and reporting

From an appropriate checkout with the required files, select the relevant command only.

```sh
node --test core/analysis/challenge-v2.test.js
node core/analysis/challenge-v2.js
node --test core/analysis/downstream.test.js
```

The first two commands correspond to #23. The third requires #25. None is a model-training command. Preserve the reviewer-visible summary below and keep private details in approved storage.

```text
Claim / status / tested commit
Eligible groups, rows and missingness / exclusions
Label policy / context / dataset and split versions
Primary metric, baseline, candidate, paired difference and uncertainty
Coverage, class slices, drift, harmful cases and review budget
Cost and latency / environment / seed and trial schedule
Leakage and permission checks / untested scope
Decision: keep baseline, restricted experiment, promote or rollback
Reviewer / fallback / reproduction
```

## 12. What the integration branches add

Scope checked against [main c669f6b](https://github.com/neo6bs988-dev/Off-Thread/tree/c669f6beff1147f47e9b6dc87aa59d701c1b688b). The analysis paths below were outside that main tree. Use a checkout containing the relevant source. Refresh the branch graph before acting. A PR description records the author's report. A passing run requires separate evidence.

| Snapshot | Inspect | What to test |
|---|---|---|
| [#28](https://github.com/neo6bs988-dev/Off-Thread/blob/14a7064754a4317a0c654cc08dc77e114e87f0ad/demo/lab/server.test.js) | Reversible single-edit explanation | Recount before and after, check indices and restoration |
| [#29](https://github.com/neo6bs988-dev/Off-Thread/blob/c478d1bb463c8a3f17e12d85a7abd59ae162e2f8/core/analysis/readiness.md) | Inventory, independent votes and predictor adapter | Reject overlap and omitted declared revisions, withhold adjudication from inference |
| [#30](https://github.com/neo6bs988-dev/Off-Thread/blob/cf518362aa3d2ded212a92b66d74f930f24ccaae/core/analysis/cancellation.test.js) | Six-row cancellation panel | Compare realized errors for every binary reference key |
| [#31](https://github.com/neo6bs988-dev/Off-Thread/blob/ff649200c4df730e8a011d731c3d9a4cb91151cf/core/analysis/downstream.js) | Aggregate integration reference | Check constituent changes before adding a duplicate implementation |
| [#32](https://github.com/neo6bs988-dev/Off-Thread/blob/16306edb248705961ff2080d72c36b7c1613a0c5/core/analysis/uncertainty.js) | Joint synthetic uncertainty | Compare residual-state aggregation with direct enumeration under the same draw model |

### Intake and reference quality

The #29 readiness check is an opt-in diagnostic with a fixed reversed comparator, k=3 and one review slot. A reversal control must never be reported as the deployed greedy algorithm. A curator should freeze a complete inventory independently from the predictor's input. A group omitted from both declarations cannot be discovered by equality checks.

- Preserve raw independent votes, evidence spans, missing context, disagreement reasons and final adjudication in separate records. Preserve disagreement even after a final hard label is assigned.
- The candidate's pair agreement counts unresolved as a distinct vote. It does not correct for chance. Report per-class confusion, vote counts and adjudication rate. Compare matched rows under a second reasonable annotation policy.
- Audit normalized duplicates, near duplicates and translation families. A short common reaction can trigger a false match. Review flagged pairs without consulting model wins. Keep unresolved split decisions out of confirmatory evaluation.
- The adapter accepts a cooperative predictor. An AbortSignal cannot forcibly terminate synchronous work. Treat cancellation and process isolation as separate controls. Do not execute untrusted predictors in the scoring process.
- Try an ID-only predictor and an order-only predictor on development data. Unexpected success can reveal target or split leakage. Preserve required order during scoring even when model access to position is deliberately ablated.

### A test that logs a result may not enforce it

In #30 the panel has 64 possible binary keys for one fixed set of six predictions. These are scenarios on one input, not 64 independent threads. The test checks the outcome count and a named adverse key. It prints the policy comparison. A green exit alone does not assert that the two policies tied in all 64 scenarios.

For a parity claim, independently count wins, losses and ties from the same locked plans. If parity is an intended invariant for that frozen fixture, add a reviewed assertion for the entire outcome vector. If the policy changes deliberately, version the result and retain the old comparator. Never force a new selector to tie by construction.

## 13. Three different meanings of uncertainty

| Question | Object varied | Defensible statement |
|---|---|---|
| Is a reversal possible? | Permitted edits within a budget | A specific minimal witness exists, or no witness was found in the searched region |
| How much scenario mass favors either order? | A declared joint distribution over label assignments | The stated assumptions imply these masses on this thread |
| How often will the conclusion be correct in new discussions? | Independent unseen discussions with adjudicated references | A measured generalization result with sampling uncertainty, if supported |

A witness is existential. Scenario mass depends on assumptions. Empirical reliability needs external observations. Keep these three outputs separately labeled even if they appear on the same screen.

### Fixed-order experiment

Define G as original TVD minus alternative TVD at one reading depth. Positive values favor the alternative. For every possible draw, use the **same** assignment for both prefixes and the full reference. Recompute the totals. Freeze the alternative permutation before the simulation. A ranking recomputed after each draw estimates a different procedure.

Report expected original TVD, expected alternative TVD, expected G and the three masses P(G>0), P(G=0), P(G<0). Compare integer residual norms for ties. Verify unit mass and consistency of the means. Do not calculate TVD only once from expected counts. Absolute values make those operations inequivalent.

A second quantity useful for a decision is expected regret. With zero switching cost, always choosing replay incurs mean max(−G,0). Always choosing original incurs mean max(G,0). This distinction matters when frequent small wins coexist with rare large losses. Define any indifference band or switching cost before inspecting results. Do not ship a behavioral recommendation from synthetic regret alone.

### Candidate implementation limits

At the pinned #32 revision, the uncertainty module accepts synthetic inputs of at most 12 rows. The lab comparison fixes depth three. Unresolved rows stay fixed and each resolved row draws independently among support, oppose and neutral. The implementation merges assignments with identical integer residuals. It rejects mass drift above 1e−10. “Exact” describes aggregation under those assumptions, subject to floating-point arithmetic.

Record peak state count, elapsed time and memory separately. Compare the same fixture and runtime, warm both paths, alternate their execution order and report individual timings for small samples. An observed maximum from eleven runs is a maximum. Do not advertise it as production tail latency.

## 14. A reproducible challenge to the independence assumption

**Public synthetic regression only.** This example separates what the algorithm computes from what a user might infer. Its inputs are public. Keep it out of model selection and hidden evaluation.

Use 12 rows in original order, with S for support, O for oppose, N for neutral and U for unresolved. The first three original positions are 0, 1, 2. The frozen alternative starts with 0, 3, 1. At depth three no later permutation entries affect the prefix. Every row still affects the full totals.

The labeled baseline has gain +1/4. Changing only row zero from S to O yields −1/12. That establishes a reversal at one edit. It says nothing about the likelihood of the edit.

### Experiment A · Independent draws

For each resolved row keep its assigned label with probability r. Split the remaining mass equally between the other two resolved classes. Hold both U rows fixed. Directly sum all 3^10 = 59,049 assignments for each r. The following numbers are independent arithmetic references rounded for display.

| r | Replay closer | Tie | Original closer | Mean original TVD | Mean replay TVD | Mean gain |
|---:|---:|---:|---:|---:|---:|---:|
| 0.80 | 63.3691% | 22.7574% | 13.8735% | 0.430373 | 0.310394 | +0.119979 |
| 0.60 | 39.6462% | 37.0055% | 23.3482% | 0.385994 | 0.347103 | +0.038891 |

At 60% retention the replay has positive mean gain while winning fewer than half the draws. A tie is neither a win nor a loss. The retention settings are hypothetical, not fitted accuracy estimates.

### Experiment B · Identical row probabilities, shared errors

Draw **one** common shift for the entire discussion. With probability r keep every label. Otherwise rotate all resolved labels together by one or two steps around S, O, N with equal mass. Leave U unchanged.

Every resolved row has exactly the same marginal class probabilities as in experiment A. Yet every draw simply renames the three resolved categories in both prefixes and the full discussion. TVD is invariant to that common permutation. Replay therefore wins **100%** of these scenarios with gain +1/4 at both retention settings.

This is a constructed counterexample. It is not a realistic error model or a bound on all possible dependence structures. It proves that even perfect knowledge of row marginals alone cannot identify the chance of an order winning. A future evaluation should measure shared errors by discussion, topic, target and duplicated wording before attaching a real-world probability to the comparison.

### Standalone reference implementation

Run the following in Python 3.12. It needs no dependencies, network access or repository imports. It checks both constructions. Use the unrounded results for parity with candidate code. This small oracle is intentionally independent of the optimized residual-state implementation.

```python
from itertools import product
from math import fsum

y = (0, 0, 0, 1, 2, 0, 1, 3, 1, 3, 0, 0)
active = [i for i, c in enumerate(y) if c != 3]
prefixes = ((0, 1, 2), (0, 3, 1))

def distance_ticks(labels, ids):
    return sum(abs(4 * sum(labels[i] == c for i in ids)
                   - labels.count(c)) for c in range(4))

def score(labels):
    a, b = (distance_ticks(labels, ids) for ids in prefixes)
    return a, b

assert score(y) == (12, 6)
assert score((1,) + y[1:]) == (6, 8)
for r in (0.8, 0.6):
    buckets = [[], [], []]  # replay closer, tie, original closer
    original, replay = [], []
    for shifts in product(range(3), repeat=len(active)):
        z = list(y)
        w = 1.0
        for i, shift in zip(active, shifts):
            z[i] = (y[i] + shift) % 3
            w *= r if shift == 0 else (1 - r) / 2
        a, b = score(z)
        buckets[0 if a > b else 1 if a == b else 2].append(w)
        original.append(w * a / 24)
        replay.append(w * b / 24)
    masses = [fsum(group) for group in buckets]
    assert len(original) == 59049
    assert abs(fsum(masses) - 1) < 1e-10
    for shift in range(3):
        shared = [3 if c == 3 else (c + shift) % 3 for c in y]
        assert score(shared) == (12, 6)
    print(r, masses, fsum(original), fsum(replay),
          fsum(original) - fsum(replay))
```

**Suggested interface wording:** “Under independent simulated label changes, replay was closer in about 63% of the scenario mass. Different patterns of shared mistakes can change this number.” Keep the assumptions available beside the result. Never present it as a confidence score about the student, the school or the truth of an opinion.

## 15. Measure the cost of choosing the wrong order

**Proposed extension.** Keep the #25 metrics unchanged for reproducibility. Add the following companion report when the product must choose whether to offer replay. A model may predict the sign correctly on many easy discussions and still fail badly on a few consequential ones.

For each discussion compute the gold gain G at the declared depth using reviewed labels. Let H be predicted gain on the same two orders. Set a nonnegative practical margin m on development data. Choose replay for H > m, retain original for H < −m and display both without recommendation otherwise.

| Quantity | Definition | What it catches |
|---|---|---|
| Gain MAE | Mean absolute value of H − G | Magnitude error even when the sign agrees |
| False replay recommendation | Count of H > m and G < −m divided by all replay recommendations | Strong recommendations pointing the wrong way |
| Recommendation coverage | Fraction of eligible discussions with absolute H above m | Apparent gains from avoiding difficult cases |
| Realized decision regret | Best available gold TVD subtracted from the selected order's gold TVD | Size of the avoidable error |
| Worst-slice harm | Largest predeclared slice increase in regret vs baseline, with group count | Averages hiding localized failure |
| Abstention cost | Number of deferred decisions and measured review effort | Unfunded transfer of work to a person |

Report ties and near-ties separately. A zero denominator produces an undefined rate. When both orders are shown without a recommendation, report conditional regret on decisions and a separate policy-level result with an explicit fallback such as retaining the original. Never assign zero loss to every deferral. Include a comparator that always retains original.

### Separate prediction quality from ranking quality

Use a crossed design to diagnose failures. Outcomes use the same eligible sample and depth.

| Labels used to build order | Labels used to score | Interpretation |
|---|---|---|
| Reviewed | Reviewed | Reference behavior of the ranking method |
| Predicted | Reviewed | Realized exposure quality of the proposed ranking |
| Predicted | Predicted | What the interface would report about its own order |
| Reviewed | Predicted | Measurement error on a fixed reference order |

The gap between the middle two rows measures a potential reporting error on the same predicted order. The gap between the first two measures the effect of changing the order-construction labels while judging both with the same reference. The reviewed-label order is a diagnostic comparator. A greedy reference need not be globally optimal.

For a deployable system freeze the prediction-built permutation before accessing reference labels. Keep the reviewed-order branch isolated from model inputs. Do not drop threads where the two rankings happen to coincide.

## 16. Experiment plan and stopping rules

Select one row at a time. Each experiment needs one primary endpoint, a practical improvement threshold, a budget and an owner before it begins. The rows below are proposals, not completed runs.

| Priority | Question | Matched comparison | Decision |
|---|---|---|---|
| 1 | Does the conclusion depend on a hidden independence assumption? | Independent and shared-error scenarios at matched marginals | Require an assumption label whenever conclusions differ |
| 2 | Does target context prevent polarity mistakes? | Same text, paired propositions, comment-only vs target-conditioned model | Require improvement on target-sensitive pairs and no predeclared guardrail breach |
| 3 | Does semantic retrieval help with missing context? | No context, allowed parent only, retrieved context at the same token budget | Reject gains attributable to leaked labels or irrelevant quotes |
| 4 | Can one review prevent more consequential errors? | Fixed one-slot budget across margin, impact and simpler queues | Retain the cheapest policy within the declared equivalence margin if equivalence is supported |
| 5 | Does the exercise teach transferable judgment? | Independent unseen discussion after matched time with a table or replay | Report learning only with approved participant evidence |

### Korean challenge pairs for development

These are constructed checks. A second Korean-speaking reviewer should verify the target and ambiguity policy before treating them as reference judgments.

| Proposition or context | Text | Expected check |
|---|---|---|
| Ban phones at lunch | 점심시간에는 휴대폰을 쓸 수 있어야 해요. | Oppose the ban |
| Allow phones at lunch | 점심시간에는 휴대폰을 쓸 수 있어야 해요. | Same text, support the new proposition |
| Ban phones at lunch | “금지하자”는 의견에는 동의하지 않아요. | Reported words must not override explicit disagreement |
| Ban phones at lunch | 운동장도 포함인가요? | A scope question alone leaves stance unresolved |
| Ban phones at lunch | 가족 연락은 중요하지만, 예외를 둔다면 금지에 찬성해요. | Preserve the condition and distinguish topic from stance |
| Ban phones at lunch | 저도요. | Without a parent, do not infer agreement with the proposition |

Add spacing, emoji and paraphrase variants as linked families. Reversing a proposition is not automatically a valid label inversion for conditional or ambiguous language. Preserve examples where a reviewer reasonably abstains.

### Statistical decision card

- Choose one independent unit. For related discussions, use the family as the resampling block. Preserve the full vector of baseline and candidate outcomes together.
- Decide whether families or discussions carry equal weight. Recompute the same estimand in every bootstrap sample. Aggregate repeated generations inside each unit first.
- For a planned paired analysis, record a fixed seed, number of draws, interval method and confidence level. A possible starting plan is 10,000 paired cluster draws with a 95% percentile interval. This cannot compensate for a tiny or biased sample.
- Estimate the required independent group count from pilot variation and the minimum useful effect. Reserve an untouched sample. If precision is inadequate, report inconclusive and the observed deltas.
- Name one primary endpoint and depth. For multiple confirmatory claims, prespecify a correction or hierarchical order. Avoid repeated unplanned checks of the same holdout.
- For a cheaper replacement, predeclare a noninferiority margin and require the lower bound on benefit to exceed its negative. For a two-sided equivalence claim, require the entire chosen interval inside both margins. A nonsignificant difference alone establishes neither.

## 17. Harness design for coding agents

Adapt the [ECC evaluation harness](https://github.com/affaan-m/ECC/blob/main/skills/eval-harness/SKILL.md) to the current repository. Define the behavior and the regression before implementation. Use the repository's own commands. No external skill installation, hidden hook or background action is implied.

| Trigger | Smallest relevant check | Evidence before expanding scope |
|---|---|---|
| Documentation edit | Check paths, anchors, fences, examples and changed numeric claims | Raw Markdown diff and successful reproduction of affected examples |
| Readiness adapter | Inventory mismatch, duplicate family, span alignment and predictor input shape | No reference-only field reaches the predictor |
| Review selector | Cancellation fixture and one equal-budget comparator | Report outcomes and selected indices, not exit code alone |
| Probability aggregation | Exhaustive oracle on a small case plus invalid input | All three masses, means, unit mass and explicit assumptions |
| Case or display change | Same case, depth, selected policy and reset in the browser | No stale scenario or changed source label |
| Model or prompt change | Target-sensitive pairs, schema failure, unsupported evidence and one controlled baseline | Repeated outputs, coverage, cost and actual failure examples |

Select commands after confirming the relevant branch contains each file.

```sh
node --test core/analysis/readiness.test.js
node --test core/analysis/cancellation.test.js
node --test core/analysis/uncertainty.test.js
node --test demo/lab/server.test.js
```

For stochastic agents use independent attempts with identical starting state and budget. Record first-attempt success, at-least-one success in a fixed batch and all-attempt success separately. Report batch count, retries and tool failures. A system that selects the best attempt using hidden answers is invalid. Never accept an unauthorized side effect because the final answer looks correct.

Use exact arithmetic and schema checks first. Use a human reviewer for ambiguous meaning. A model grader may triage only after agreement and bias checks on a separate set. Hide candidate identity where possible and reverse presentation order to test position effects.

Keep an approved public regression set separate from the private evaluation store. When a confirmed failure is learned from, log the responsible layer, smallest reproducer, owner and preventive check. Retire any exposed holdout family from future confirmation. Do not automatically convert student guesses, hypothetical edits or user preferences into training labels.

## 18. Promotion record

A proposed record for an experiment tracker follows. It is not an API payload. Missing measurements stay null. No promotion follows from creating the record.

```json
{
  "status": "NOT_TESTED",
  "claim": "Lower fixed-order gain error on unseen target families",
  "primary": "discussion_mean_absolute_gain_error",
  "depth": 3,
  "review_budget": 1,
  "order_source": "frozen_before_reference_access",
  "target_population": null,
  "dataset_revision": null,
  "split_manifest": null,
  "baseline_revision": null,
  "candidate_revision": null,
  "independent_groups": null,
  "minimum_useful_benefit": null,
  "coverage_floor": null,
  "maximum_slice_harm": null,
  "latency_budget_ms": null,
  "cost_budget_per_usable_decision": null,
  "paired_benefit_interval": null,
  "failed_checks": [],
  "reviewer": null,
  "rollback_revision": null,
  "decision": "HOLD"
}
```

| Verdict | Required action |
|---|---|
| INVALID | Quarantine contaminated or mismatched runs. Correct the protocol and use fresh evidence. |
| HOLD | Preserve the baseline when decisive evidence, safety checks, budgets or independent review are missing. |
| REJECT | Retain the failure case and remove the candidate from the proposed scope when a hard guardrail fails. |
| LIMITED | Allow only the explicitly reviewed use, such as a labeled synthetic demonstration. |
| PROMOTE | Require a predeclared benefit or noninferiority decision, all guardrails, a named reviewer and tested rollback. External release remains a separate decision. |

After a change, track invalid output, missing references, abstention, latency and subgroup shifts on approved observations. A drift alert calls for review. It does not supply new gold labels. Restore the previous verified implementation if a binding or privacy control fails. Keep the deterministic offline exercise available.

### What the team can responsibly demonstrate now

The public example supports an inspectable explanation of how order and judgment assumptions affect a numerical comparison. The shared-shift construction adds a falsifiable test of the independence assumption. Neither establishes that a learned model is calibrated, that actual mistakes follow either mechanism or that students learn more. Demonstrate only controls available on the recorded revision.

## 19. Research anchors

| Method | How it changes this protocol |
|---|---|
| [SemEval stance](https://aclanthology.org/S16-1003/) and [VAST](https://aclanthology.org/2020.emnlp-main.717/) | Separate target-specific decisions and hold out entire targets |
| [CheckList](https://aclanthology.org/2020.acl-main.442/) | Include minimum-functionality, invariance and directional cases |
| [Calibration](https://proceedings.mlr.press/v70/guo17a.html) and [SelectiveNet](https://proceedings.mlr.press/v97/geifman19a.html) | Evaluate confidence, coverage and risk separately |
| [WILDS](https://proceedings.mlr.press/v139/koh21a.html) and [Leakage in ML-based science](https://arxiv.org/abs/2207.07048) | Test distribution shifts and inspect preprocessing and split boundaries |
| [Sentence-BERT](https://aclanthology.org/D19-1410/) and [LoRA](https://arxiv.org/abs/2106.09685) | Compare frozen representations with adaptation under matched conditions |
| [PPO](https://arxiv.org/abs/1707.06347) | Treat policy training as a separate controlled experiment |
| [Model Cards](https://arxiv.org/abs/1810.03993) | Record intended use, limitations and slices before promotion |

### Additional methods used in this revision

| Source | Local application |
|---|---|
| [Dealing with Disagreements](https://aclanthology.org/2022.tacl-1.6/) | Preserve independent judgments and test sensitivity to adjudication |
| [Evaluating model calibration in classification](https://proceedings.mlr.press/v89/vaicenavicius19a.html) | Name the calibrated outcome and expose the limits of a single bin-based score |
| [Can You Trust Your Model’s Uncertainty?](https://papers.nips.cc/paper_files/paper/2019/hash/8558cb408c1d76621371888657d2eb1d-Abstract.html) | Evaluate uncertainty again under domain shift |
| [The Hitchhiker’s Guide to Testing Statistical Significance in NLP](https://aclanthology.org/P18-1128/) | Match the statistical comparison to the unit and task |

The dependence counterexample is derived here from the public fixture and the definition of TVD. The references motivate tests. They do not establish performance for this project.
