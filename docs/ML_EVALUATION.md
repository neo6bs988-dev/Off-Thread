# Off-Thread | ML evaluation and promotion protocol

**Decision:** Can this method improve a student-facing comparison on unfamiliar discussions, at the same review cost and acceptable coverage? A better classifier can still make a worse decision about which order is more representative.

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

## 12. Research anchors

| Method | How it changes this protocol |
|---|---|
| [SemEval stance](https://aclanthology.org/S16-1003/) and [VAST](https://aclanthology.org/2020.emnlp-main.717/) | Separate target-specific decisions and hold out entire targets |
| [CheckList](https://aclanthology.org/2020.acl-main.442/) | Include minimum-functionality, invariance and directional cases |
| [Calibration](https://proceedings.mlr.press/v70/guo17a.html) and [SelectiveNet](https://proceedings.mlr.press/v97/geifman19a.html) | Evaluate confidence, coverage and risk separately |
| [WILDS](https://proceedings.mlr.press/v139/koh21a.html) and [Leakage in ML-based science](https://arxiv.org/abs/2207.07048) | Test distribution shifts and inspect preprocessing and split boundaries |
| [Sentence-BERT](https://aclanthology.org/D19-1410/) and [LoRA](https://arxiv.org/abs/2106.09685) | Compare frozen representations with adaptation under matched conditions |
| [PPO](https://arxiv.org/abs/1707.06347) | Treat policy training as a separate controlled experiment |
| [Model Cards](https://arxiv.org/abs/1810.03993) | Record intended use, limitations and slices before promotion |

The references motivate tests. They do not establish performance for this project.
