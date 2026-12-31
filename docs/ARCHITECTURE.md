# Off-Thread — System Architecture

> Make the relationship between exposure, interpretation
> and analytical reliability observable.

**Architecture scope:** Product, data, algorithms, AI,
evaluation, integration and operational boundaries.

**Audience:** Contributors, AI coding agents, research
reviewers and technical evaluators.

[Project overview](../README.md) ·
[Agent instructions](../AGENTS.md) ·
[Data contract](CONTRACT.md) ·
[Testing](TESTING.md) ·
[Security](../SECURITY.md)

---

## 1. Executive summary

Off-Thread is an interactive system for investigating how
the order of observed comments affects the information
encountered by a reader.

Its central design separates three questions:

1. What information was observed?
2. How was that information interpreted?
3. How does a presentation policy change the analytical result?

This separation allows the same discussion to support
multiple interpretations, ranking policies, robustness
analyses and educational experiences.

The architecture is designed around a reusable deterministic
analytical foundation with replaceable language, semantic
and decision-support components.

The fundamental product experience is:

**Predict → Reveal → Explore → Replay → Reflect**

The engineering objective is to preserve this experience
as the underlying research and implementation evolve.

---

## 2. Architecture status

This document distinguishes three levels of implementation.

| Status | Meaning |
|---|---|
| MAIN | Source available in the referenced main snapshot |
| CANDIDATE | Implementation represented by a development branch or PR |
| TARGET | Intended design requiring implementation or additional verification |

Reference main snapshot:

[582141a](https://github.com/neo6bs988-dev/Off-Thread/tree/582141a68ea7017bde7c098cb860281c5fce6102)

Development references:

- [Cross-platform normalization](https://github.com/neo6bs988-dev/Off-Thread/pull/6)
- [Sensitivity](https://github.com/neo6bs988-dev/Off-Thread/pull/7)
- [Impact-aware review](https://github.com/neo6bs988-dev/Off-Thread/pull/8)
- [Topic and stance bridge](https://github.com/neo6bs988-dev/Off-Thread/pull/21)
- [Conclusion stability](https://github.com/neo6bs988-dev/Off-Thread/pull/19)
- [Integration candidate](https://github.com/neo6bs988-dev/Off-Thread/pull/23)
- [Blind discussion exercises](https://github.com/neo6bs988-dev/Off-Thread/pull/24)
- [Downstream evaluation](https://github.com/neo6bs988-dev/Off-Thread/pull/25)

Always inspect the actual checked-out revision.

A design diagram does not independently establish that
every represented path is available at runtime.

---

## 3. Architectural objectives

| Objective | Engineering consequence |
|---|---|
| Correctness | Explicit invariants and independent verification |
| Adaptability | Replaceable boundaries and compatible data contracts |
| Originality | Exposure, interpretation and reliability investigated together |
| Efficiency | Deterministic local computation where practical |
| Transparency | Traceable observations and interpretable results |
| Reliability | Explicit uncertainty and reproducible failure behavior |
| Privacy | Local-first processing and minimized data exposure |
| Reproducibility | Versioned inputs, configurations and results |
| Accessibility | Direct interaction with understandable measurements |
| Collaboration | Independent development with controlled integration |

### Architectural principles

- Preserve original observations.
- Keep interpretation replaceable.
- Keep mathematical calculations deterministic.
- Keep evidence and uncertainty visible.
- Keep research separate from deployment decisions.
- Keep evaluation independent of candidate behavior.
- Keep the primary demonstration reproducible.
- Introduce infrastructure only when justified.

---

## 4. System context

```mermaid
flowchart TD
    A["Student or educator"] --> B["Interactive exercise"]

    C["Authorized source material"] --> D["Capture and import"]
    E["Synthetic fixtures"] --> F["Observation layer"]

    D --> F
    F --> G["Interpretation layer"]

    G --> H["Measurement"]
    G --> I["Semantic analysis"]
    G --> J["Reliability analysis"]

    H --> K["Exposure comparison"]
    I --> K
    J --> K

    K --> B
    B --> L["Prediction and reflection"]

    K --> M["Evaluation evidence"]
    L --> N["Approved learning evaluation"]
```

The architecture supports both a lightweight offline exercise
and a broader research environment.

These environments have different requirements.

| Environment | Primary objective |
|---|---|
| Offline demonstration | Reliable interaction with synthetic examples |
| Capture prototype | Preserve authorized observations |
| Research environment | Compare methods and investigate failure |
| Integration candidate | Verify compatible behavior across components |
| Future deployment | Deliver a reviewed, supported user experience |

---

## 5. Current main architecture

The main repository contains independent capture extensions,
a deterministic browser exercise and mathematical evaluation
components.

```mermaid
flowchart TD
    A["Instagram extension"] --> D["Platform export"]
    B["Reddit extension"] --> D
    C["YouTube extension"] --> D

    E["Synthetic labeled discussion"] --> F["Replay engine"]
    F --> G["Original distribution"]
    F --> H["Alternative order"]

    G --> I["TVD comparison"]
    H --> I

    I --> J["Browser exercise"]

    K["Python mathematical reference"] --> L["Cross-language checks"]
    F --> L

    D -.-> M["Shared integration candidate"]
    M -.-> F
```

Dashed edges represent integration work outside the
basic main-branch exercise.

### Main repository map

| Component | Location | Responsibility |
|---|---|---|
| Browser exercise | [demo](../demo/) | Student interaction |
| Exercise controller | [app.js](../demo/app.js) | Prediction, reveal and replay |
| Mathematical engine | [engine.js](../demo/engine.js) | Validation, counts, ranking and TVD |
| Engine verification | [engine.test.js](../demo/engine.test.js) | Deterministic regression checks |
| Instagram capture | [Instagram](../instagram-capture-demo/) | Post and comment observations |
| Reddit capture | [Reddit](../reddit-capture-demo/) | Nested discussion context |
| YouTube capture | [YouTube](../youtube-capture-demo/) | Video and comment context |
| Mathematical benchmarks | [Ranking](../benchmarks/ranking/) | Reference calculations |
| Repository tooling | [Tools](../tools/) | Integrity and collaboration |
| Workflows | [GitHub Actions](../.github/workflows/) | Continuous verification |

### Offline runtime

The basic exercise uses:

- HTML.
- CSS.
- JavaScript.
- Manually labeled synthetic observations.
- Deterministic distribution calculations.
- Deterministic alternative ranking.

It does not require an external AI model.

The analysis engine exposes:

| Function | Responsibility |
|---|---|
| `convert` | Convert a validated labeled discussion into the demo representation |
| `measure` | Compute counts, distributions, alternative order and exposure distances |
| `session` | Produce a prediction-first interaction boundary |

Actual function signatures and error behavior are defined by
the checked-out implementation and relevant tests.

---

## 6. Integrated research architecture

**Status: CANDIDATE**

The aggregate integration candidate combines several
independently developed research contributions.

```mermaid
flowchart TD
    A["Platform export"] --> B["Observation validation"]
    B --> C["Canonical observation"]

    C --> D["Evidence-aware annotation"]
    D --> E["Validated interpretation"]

    E --> F["Stance distribution"]
    E --> G["Topic membership"]
    E --> H["Sensitivity analysis"]

    F --> I["Shared discussion snapshot"]
    G --> I

    I --> J["Exposure replay"]
    H --> K["Impact-aware review"]

    J --> L["Conclusion stability"]
    K --> M["Interactive research lab"]
    L --> M
```

### Candidate implementation map

Paths in this table refer to the relevant development
revision and may not exist on main.

| Candidate path | Responsibility |
|---|---|
| `core/normalize/observation.js` | Shared observation validation |
| `core/normalize/youtube.js` | YouTube compatibility |
| `core/normalize/platforms.test.js` | Cross-platform regression |
| `core/analysis/sensitivity.js` | Category transition effects |
| `core/analysis/review.js` | Review prioritization |
| `core/analysis/stability.js` | Bounded conclusion stability |
| `core/analysis/challenge.js` | Initial synthetic review evaluation |
| `core/analysis/challenge-v2.js` | Expanded synthetic evaluation |
| `core/bridge/snapshot.js` | Consistent topic and stance snapshot |
| `core/bridge/combined.js` | Combined analysis integration |
| `experiments/topics/` | Semantic and topic experiments |
| `demo/lab/server.js` | Local experimental interaction |
| `demo/lab/lab.js` | Interactive lab controller |

Additional candidate work:

| Candidate | Responsibility |
|---|---|
| PR #24 | Multiple blind exercises and bounded reversal behavior |
| PR #25 | Downstream evaluation of supplied stance predictions |

The integrated candidate is a reviewable development target.

Its existence does not establish complete release readiness
or compatibility with every subsequent change.

---

## 7. Target reference architecture

The target system uses a layered analytical architecture.

```mermaid
flowchart TD
    A["Source adapters"] --> B["Observation validation"]
    B --> C["Canonical data"]

    C --> D["Context resolution"]
    D --> E["Interpretation providers"]

    E --> F["Prediction validation"]
    F --> G["Versioned interpretations"]

    G --> H["Statistical representation"]
    G --> I["Semantic representation"]
    G --> J["Conversation structure"]

    H --> K["Ranking and exposure"]
    I --> K
    J --> K

    K --> L["Reliability analysis"]
    L --> M["Human review"]
    M --> N["Reviewed interpretations"]

    N --> O["Interactive product"]
    N --> P["Independent evaluation"]

    P --> Q["Controlled improvement"]
```

This diagram describes logical responsibilities.

It does not require separate microservices.

The preferred initial implementation is a modular local
application with narrow interfaces and deterministic
execution wherever practical.

A service boundary should be introduced only when justified
by isolation, deployment, performance or ownership needs.

---

## 8. Data acquisition

### Platform adapters

Each platform has a distinct observation model.

| Property | YouTube | Instagram | Reddit |
|---|---|---|---|
| Primary context | Video | Post or carousel | Submission |
| Conversation structure | Comments and replies | Comments and replies | Nested threads |
| Engagement | Likes | Likes | Scores |
| Parent relationship | Capture-dependent | Capture-dependent | Explicit references when available |
| Ordering | Observation-dependent | Observation-dependent | Observation-dependent |
| Missing context | Possible | Possible | Possible |

Keep platform-specific extraction in the platform adapter.

Do not impose identical semantics on unrelated source fields.

### Capture boundary

An adapter should preserve supported information about:

- Platform.
- Session.
- Discussion.
- Observation order.
- Original text.
- Source identity.
- Parent references.
- Capture membership.
- Observation time.
- Publication time where available.
- Engagement.
- Missing information.
- Collection coverage.

A reported total equal to the observed count does not
independently establish completeness.

An observed order is not necessarily chronological.

A platform score is not universally equivalent to a like.

---

## 9. Canonical observation layer

The canonical observation layer provides a stable boundary
between platform-specific records and downstream analysis.

```mermaid
flowchart TD
    A["Imported record"] --> B["Schema validation"]
    B --> C["Identity validation"]
    C --> D["Ordering validation"]
    D --> E["Context validation"]
    E --> F["Resource checks"]

    F --> G["Accepted observation"]
    F --> H["Rejected input"]

    G --> I["Versioned snapshot"]
    H --> J["Safe diagnostics"]
```

### Canonical invariants

1. Every observation belongs to a declared discussion.
2. Every logical identifier is unique within scope.
3. Original text is preserved.
4. Original observation order remains recoverable.
5. Missing values remain distinguishable from zero.
6. Repeated identical text may represent distinct comments.
7. Parent references cannot silently cross discussions.
8. Unavailable context remains explicit.
9. Derived results bind to the correct input revision.
10. Invalid data cannot silently produce a valid analysis.

### Identity

Distinguish:

- Source identity.
- Session-scoped canonical identity.
- Logical analysis reference.
- Display identity.

An identifier built from author and text may change when
author aliases change.

A session-scoped identifier does not establish global identity.

A digest may detect changes in a selected data projection.

It does not independently establish authenticity, ownership
or permission.

### Existing representation boundaries

| Representation | Purpose |
|---|---|
| Platform-specific export | Preserve source-specific observations |
| `proposal-1` | Illustrative interchange proposal |
| `ot-observation-1` | Candidate normalized observation |
| `ot-labels-1` | Candidate annotation sidecar |
| `schemaVersion: 0.1` | Labeled replay conversion input |
| `ot-demo-1` | Minimal deterministic demonstration input |

These formats are not interchangeable.

Use explicit adapters and validate the producer and consumer
versions before conversion.

See [Contract](CONTRACT.md).

---

## 10. Interpretation architecture

An interpretation associates an observation with a defined
target and analytical task.

```mermaid
flowchart TD
    A["Observation"] --> B["Target proposition"]
    B --> C["Available context"]

    C --> D["Human judgment"]
    C --> E["Deterministic rules"]
    C --> F["Model prediction"]

    D --> G["Interpretation validation"]
    E --> G
    F --> G

    G --> H["Resolved interpretation"]
    G --> I["Insufficient evidence"]
    G --> J["Invalid output"]

    I --> K["Review candidate"]
    J --> L["Safe rejection"]
```

### Stance semantics

| State | Meaning |
|---|---|
| Support | Supports the target |
| Oppose | Opposes the target |
| Neutral | An identifiable neutral position |
| Unresolved | Insufficient evidence for a reliable stance |
| Missing | No supplied judgment |
| Invalid | Malformed or incompatible judgment |
| Abstained | A model or decision policy declined to decide |

The mathematical demonstration uses four categories.

The broader engineering system must preserve distinctions
between analytical categories and workflow states.

### Target conditioning

A statement can express negative sentiment while opposing
a negatively worded proposition.

The target should be explicit whenever stance is evaluated.

Preserve:

- Target identifier.
- Target text.
- Discussion identifier.
- Observation revision.
- Label definition.
- Evidence.
- Uncertainty reason where applicable.

### Evidence validation

When a judgment references text evidence:

- Verify the source record.
- Verify the declared offsets.
- Validate the offset encoding.
- Preserve the original text.
- Reject incompatible revisions.
- Preserve exact quoted content.

A correctly located quote establishes that the text occurs
in the source.

It does not establish that its interpretation is correct.

---

## 11. AI inference architecture

**Status: TARGET, with experimental components**

The inference layer should support several independent
providers behind compatible boundaries.

```mermaid
flowchart TD
    A["Validated input"] --> B["Inference request"]

    B --> C["Rules"]
    B --> D["Classical ML"]
    B --> E["Transformer or NLI"]
    B --> F["Structured LLM"]

    C --> G["Output validation"]
    D --> G
    E --> G
    F --> G

    G --> H["Calibration"]
    H --> I["Decision policy"]

    I --> J["Accepted prediction"]
    I --> K["Abstention"]
    I --> L["Human review"]
```

### Provider responsibilities

An inference provider should:

- Accept a declared input contract.
- Preserve the target proposition.
- Report model and configuration identity.
- Return validated outputs.
- Expose supported uncertainty information.
- Respect resource limits.
- Fail predictably.

An inference provider should not:

- Modify original observations.
- Decide training or publication rights.
- Change the evaluation answer key.
- Execute instructions embedded in comments.
- Write directly to unrelated application state.

### Candidate prediction record

Illustrative future format:

```json
{
  "schemaVersion": "prediction-candidate-1",
  "discussionId": "synthetic-discussion",
  "observationRevision": "example-revision",
  "commentId": "c04",
  "targetId": "lunch-policy",
  "provider": "synthetic",
  "modelVersion": "illustrative",
  "probabilities": {
    "support": 0.12,
    "oppose": 0.76,
    "neutral": 0.12
  },
  "calibrationStatus": "unverified",
  "decision": "abstain",
  "reason": "insufficient_validated_confidence"
}
```

This record is an architectural example.

It is not a production model output or a replacement for
existing contracts.

### Model promotion

A candidate becomes a product default only after:

1. Data-use requirements are satisfied.
2. A baseline is documented.
3. Independent evaluation is completed.
4. Relevant failure slices are examined.
5. Performance requirements are met.
6. Downstream behavior is evaluated.
7. A fallback and rollback strategy exist.

---

## 12. Semantic representation

**Status: CANDIDATE and TARGET**

Stance and semantic coverage answer different questions.

Two comments can support the same position while expressing
different reasons.

### Candidate semantic pipeline

```mermaid
flowchart TD
    A["Observed comments"] --> B["Text preparation"]
    B --> C["Lexical baseline"]
    B --> D["Semantic embeddings"]

    C --> E["Similarity evaluation"]
    D --> E

    E --> F["Candidate topic groups"]
    F --> G["Assignment consistency"]
    G --> H["Evidence validation"]

    H --> I["Supported topic"]
    H --> J["Unresolved grouping"]

    I --> K["Prefix coverage"]
```

Potential representations include:

- Character and word TF-IDF.
- Sentence embeddings.
- Multilingual encoders.
- Topic membership.
- Interpretable analytical features.

### Similarity

For nonzero vectors $u$ and $v$, cosine similarity is:

$$
\operatorname{sim}(u,v)=
\frac{u\cdot v}{\|u\|\|v\|}
$$

Similarity alone does not establish agreement.

A comment supporting an argument and another rejecting
that argument may have highly similar semantic representations.

### Topic quality

Evaluate:

- Assignment stability.
- Human interpretability.
- Topic coverage.
- Redundant representation.
- Sensitivity to thresholds.
- Contradictory statements.
- Missing context.
- Unseen discussions.

Topic descriptions must be grounded in available evidence.

Do not allow a generated topic name to imply stronger
evidence than the underlying observations provide.

### Scalability

A dense pairwise similarity matrix grows quadratically
with the number of observations.

Before adopting approximate neighbor search, measure:

- Dataset size.
- Retrieval recall.
- Latency.
- Memory.
- Index construction cost.
- Privacy implications.

Small discussions may be better served by a simpler
exact implementation.

---

## 13. Conversation graph

**Status: TARGET**

A conversation can be represented as a directed graph:

$$
G=(V,E)
$$

where:

- $V$ represents observed comments.
- $E$ represents supported reply relationships.

Potential graph information includes:

- Parent-child relations.
- Reply depth.
- Branch structure.
- Missing parent context.
- Topic transitions.
- Cross-position interaction.

### Graph invariants

- Preserve declared identity.
- Reject invalid self-parent references.
- Reject inconsistent cross-discussion links.
- Distinguish missing parents from verified roots.
- Avoid uncontrolled recursive traversal.
- Preserve available evidence for each relationship.

A reply relationship does not independently establish
agreement, disagreement or influence.

Graph-based methods should be compared against a
context-free baseline before adoption.

---

## 14. Distribution and exposure engine

The deterministic measurement engine is the mathematical
foundation of Off-Thread.

Let:

| Symbol | Definition |
|---|---|
| $N$ | Total observations |
| $k$ | Reading depth |
| $C$ | Category set |
| $N_c$ | Full count of category $c$ |
| $n_c(k)$ | Prefix count of category $c$ |
| $\pi$ | Observation permutation |

The full observed distribution is:

$$
P_N(c)=\frac{N_c}{N}
$$

The prefix distribution is:

$$
P_k^\pi(c)=\frac{n_c^\pi(k)}{k}
$$

Exposure TVD is:

$$
D(\pi,y,k)
=
\frac{1}{2}\sum_{c\in C}
|P_k^\pi(c)-P_N(c)|
$$

An equivalent count-based representation is:

$$
D(\pi,y,k)
=
\frac{\sum_{c\in C}|Nn_c^\pi(k)-kN_c|}
{2Nk}
$$

The count-based form supports exact numerator comparisons
when integer bounds are respected.

### Invariants

- Valid reading depths satisfy $1\leq k\leq N$.
- Measurements use consistent category definitions.
- The same observation set is used for compared orders.
- Full-depth TVD is zero.
- Undefined quantities are handled explicitly.
- Presentation rounding does not alter internal decisions.

### Interpretation

Exposure TVD measures category distribution discrepancy.

It does not directly measure:

- User beliefs.
- Educational effectiveness.
- Political bias.
- Factual correctness.
- Population opinion.

---

## 15. Ranking architecture

Ranking policies consume validated observations and return
a permutation of logical references.

```mermaid
flowchart TD
    A["Validated discussion"] --> B["Ranking boundary"]

    B --> C["Original order"]
    B --> D["Uniform random"]
    B --> E["Greedy deficit"]
    B --> F["Research policy"]

    C --> G["Permutation validation"]
    D --> G
    E --> G
    F --> G

    G --> H["Matched exposure evaluation"]
    H --> I["Interactive comparison"]
```

### Greedy policy

At position $k$, compute:

$$
\Delta_c(k)=kN_c-Nn_c(k-1)
$$

Select an available category maximizing the deficit.

Use the documented deterministic tie-breaking order.

Select the earliest unused observation from that category.

### Ranking policy contract

A ranking policy must:

- Preserve observation membership.
- Return a valid permutation.
- Avoid duplicate identifiers.
- Preserve original order when required by policy.
- Declare tie behavior.
- Declare its optimization objective.
- Expose relevant configuration.
- Respect the computation budget.

### Candidate research policies

- Uniform random.
- Distribution matching.
- Semantic coverage.
- Evidence-aware ordering.
- Minimal-disruption ordering.
- Multi-objective optimization.
- Globally optimized small-instance paths.

The research policy must be evaluated against matched
baselines.

Do not present lower distributional distortion as proof
that the resulting order is universally better.

---

## 16. Sensitivity analysis

**Status: CANDIDATE**

Sensitivity analysis investigates how changes in category
assignments affect a selected metric.

Let $M(y,k)$ denote an analysis metric.

For observation $i$, changing its current category to $c$
produces:

$$
\Delta_i(c,k)
=
M(y^{i\rightarrow c},k)-M(y,k)
$$

The maximum single-observation sensitivity is:

$$
S_i(k)=
\max_{c\neq y_i}|\Delta_i(c,k)|
$$

### Supported analytical concepts

- Overall support fraction.
- Original-order exposure TVD.
- Fixed alternative exposure TVD.
- Improvement between fixed orders.
- Maximum single-label deviation.
- Representative influential transitions.

### Efficiency

For a fixed depth, a single category reassignment affects
only a limited number of full and prefix counts.

A correct incremental implementation can avoid rebuilding
the entire discussion for every candidate transition.

Validate optimized calculations against an independent
small-instance reference.

Sensitivity represents possible metric change.

It does not measure classification error probability.

---

## 17. Impact-aware review

**Status: CANDIDATE**

Human verification is a limited resource.

Review prioritization investigates how to allocate that
resource to judgments with consequential downstream effects.

For supplied probabilities $p_i(c)$:

$$
R_i(k)=
\sum_{c\in C}
p_i(c)|\Delta_i(c,k)|
$$

Potential competing policies include:

- Observed order.
- Random review.
- Lowest current-label probability.
- Probability entropy.
- Smallest classification margin.
- Maximum sensitivity.
- Expected absolute impact.

### Evaluation objective

Let $y^*$ represent independently reviewed labels.

Initial metric error:

$$
E_0=|M(y,k)-M(y^*,k)|
$$

Residual error after a review budget $B$:

$$
E_B=|M(y_{\mathrm{corrected}},k)-M(y^*,k)|
$$

Observed error reduction:

$$
I_B=E_0-E_B
$$

An improvement can be negative.

Corrections can remove previous error cancellation.

### Evaluation requirements

- Match review budgets.
- Separate ground truth from selection.
- Preserve adverse scenarios.
- Report wins, ties and losses.
- Report realistic probability assumptions.
- Distinguish one-shot and sequential review.
- Evaluate both label accuracy and downstream error.

Expected absolute impact is a candidate prioritization
criterion.

Its effectiveness depends on the probability estimates,
error structure and selected metric.

---

## 18. Conclusion Stability Engine

**Status: CANDIDATE**

The stability engine investigates whether the direction of
an analytical comparison survives changes in interpretation.

For fixed original and alternative permutations:

$$
G(y,k)=D(\pi_o,y,k)-D(\pi_a,y,k)
$$

| Condition | Meaning |
|---|---|
| $G>0$ | Alternative order has lower exposure distortion |
| $G=0$ | Equal exposure distortion |
| $G<0$ | Original order has lower exposure distortion |

### Loss of advantage

$$
r_{\mathrm{loss}}=
\min_{y':G(y',k)\leq0}d_H(y,y')
$$

### Strict reversal

$$
r_{\mathrm{reverse}}=
\min_{y':G(y',k)<0}d_H(y,y')
$$

The distance counts permitted category assignment changes.

### Candidate computation strategy

For fixed orders and a fixed depth, a comment's contribution
depends on:

- Current category.
- Membership in the original prefix.
- Membership in the alternative prefix.
- Eligibility under the edit policy.

Equivalent observations may be grouped when the selected
metric and constraints permit it.

Group multiplicities must be preserved.

Representative witnesses must refer to distinct observations.

### Candidate v1 constraints

The reviewed stability implementation defines a bounded
fixed-order analysis with:

- Selected depth from 1 through N.
- At most 10,000 observations.
- Edit budget from zero through two.
- Binary, resolved and stress policies.
- Explicit frozen permutations.

Confirm the actual implementation before relying on these
limits.

### Worked example

Consider the synthetic lunch discussion.

At depth three:

| Measurement | Baseline |
|---|---:|
| Original TVD | 0.50 |
| Alternative TVD | 0.25 |
| Improvement | 0.25 |

Now simulate changing the first observation from support
to opposition while holding both permutations fixed.

The changed complete counts become:

$$
(5,4,1,2)
$$

The original prefix counts become:

$$
(2,1,0,0)
$$

The frozen alternative prefix counts become:

$$
(1,2,0,0)
$$

The recomputed results are:

| Measurement | After one simulated change |
|---|---:|
| Original TVD | 0.2500 |
| Alternative TVD | 0.3333 |
| Improvement | −0.0833 |

One permitted change is sufficient to reverse the comparison.

Under this specified policy:

$$
r_{\mathrm{loss}}=1
$$

$$
r_{\mathrm{reverse}}=1
$$

This demonstrates dependence on a classification assumption.

It does not establish that the original judgment was wrong.

### Stability result requirements

A result should distinguish:

- Verified minimum.
- Condition already satisfied.
- No witness found within budget.
- Proven impossibility where independently established.
- Resource limit.
- Invalid configuration.

Never present an incomplete search as an exact guarantee.

---

## 19. Shared snapshot and analytical consistency

**Status: CANDIDATE**

Topic prediction, stance measurement and ranking comparison
must refer to compatible observations.

```mermaid
flowchart TD
    A["Normalized discussion"] --> B["Validated labels"]
    A --> C["Topic producer"]

    B --> D["Shared snapshot"]
    C --> E["Revision-bound topic membership"]

    D --> F["Compatibility checks"]
    E --> F

    F --> G["Prediction session"]
    G --> H["Reveal"]

    H --> I["Stance analysis"]
    H --> J["Topic comparison"]
    H --> K["Frozen-order stability"]
```

A shared snapshot should bind:

- Observation revision.
- Target proposition.
- Selected logical rows.
- Interpretation version.
- Topic membership.
- Topic prompt.
- Relevant method version.
- Observation order.

### Candidate bridge behavior

The reviewed bridge implementation operates on a scoped
set of top-level observations.

Its candidate contract includes:

- Four through three hundred eligible top-level rows.
- Explicit reporting of excluded rows.
- Preservation of source position gaps.
- Validation of relevant source annotations.
- Revision-bound topic membership.
- Separate topic and stance calculations.

Do not apply these limits automatically to unrelated engines.

### Important unit distinction

The main offline stance exercise asks for a count of
supporting observations.

The candidate topic exercise asks for a percentage.

| Interaction | Input unit |
|---|---|
| Offline stance prediction | Integer count |
| Candidate topic prediction | Percentage |
| Internal distribution | Fraction |
| Presentation | Explicitly formatted count or percentage |

Do not reuse input validation or error calculations without
checking the expected unit.

---

## 20. Interactive product architecture

The presentation layer should expose analytical capability
without requiring users to understand the implementation.

### Interaction state machine

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Predicting
    Predicting --> Predicting: Invalid estimate
    Predicting --> Revealed: Valid prediction
    Revealed --> Exploring
    Exploring --> Replaying
    Replaying --> Exploring
    Exploring --> Reflecting
    Reflecting --> Ready: New exercise
    Replaying --> Ready: Reset
    Revealed --> Ready: Reset
```

### Prediction boundary

Before prediction:

- Show the proposition.
- Show the intended visible comments.
- Explain the prediction unit.
- Validate the permitted input range.
- Avoid exposing annotated labels or aggregate answers.

After prediction:

- Reveal the observed distribution.
- Compare predicted and observed values.
- Explain the denominator.
- Expose relevant interpretation uncertainty.
- Allow meaningful replay.

### Accessibility requirements

- Keyboard navigation.
- Clear focus movement.
- Labels for controls.
- Readable contrast.
- Mobile-width compatibility.
- Text alternatives for visual measurements.
- Accessible validation messages.
- No dependence on color alone.
- No premature answer disclosure through accessible names.

### Offline exercise

The existing browser exercise uses a local JavaScript
session and a manually labeled fixture.

Its prediction boundary supports educational interaction.

A locally distributed source file cannot guarantee
confidentiality of its embedded answers.

### Candidate local lab

The integration candidate includes a local Node-based
research lab.

Its reviewed server structure includes:

- Loopback binding.
- Local static interface.
- A preview endpoint.
- A reveal endpoint.
- Host and origin validation.
- Explicit content-type expectations.

The candidate lab currently demonstrates a controlled
synthetic integration path.

Do not advertise unrestricted platform imports or public
production deployment without corresponding verification.

---

## 21. Evaluation architecture

Evaluation is a separate responsibility from application
inference and ranking.

```mermaid
flowchart TD
    A["Frozen evaluation manifest"] --> B["Candidate inputs"]
    A --> C["Independent reference"]

    B --> D["Candidate model or algorithm"]
    D --> E["Validated output"]

    E --> F["Independent evaluator"]
    C --> F

    F --> G["Classification metrics"]
    F --> H["Exposure error"]
    F --> I["Reliability metrics"]
    F --> J["Resource measurements"]

    G --> K["Promotion decision"]
    H --> K
    I --> K
    J --> K
```

### Evaluation levels

| Level | Question |
|---|---|
| Functional | Does the implementation execute correctly? |
| Mathematical | Does the result match an independent reference? |
| Data | Does the representation preserve intended meaning? |
| Model | How accurate are the predictions? |
| Calibration | Do probability estimates correspond to observed frequencies? |
| Downstream | How do model errors affect analytical conclusions? |
| Robustness | What happens under controlled input changes? |
| Generalization | What happens on unfamiliar discussions? |
| Human outcomes | Does the experience improve understanding? |
| Operational | Does the system remain reliable within its resource budget? |

### Dataset boundaries

Maintain separate roles for:

- Synthetic regression fixtures.
- Approved training data.
- Development examples.
- Calibration data.
- Locked evaluation data.
- Human-reviewed reference annotations.
- Experimental outputs.

Group related discussions and duplicate content before
constructing evaluation splits.

Do not allow production selection policies to inspect
hidden reference judgments.

### Candidate downstream evaluation

PR #25 introduces a candidate evaluation path for supplied
stance predictions and downstream analytical outcomes.

The reviewed documentation distinguishes synthetic
regression from actual model evaluation.

The existence of an evaluator does not establish that
a real classifier has been trained or validated.

---

## 22. AI improvement lifecycle

Future models should improve through an evidence-driven
and reviewable process.

```mermaid
flowchart TD
    A["Approved observations"] --> B["Annotation and review"]
    B --> C["Versioned dataset"]

    C --> D["Training partition"]
    C --> E["Development partition"]
    C --> F["Independent evaluation"]

    D --> G["Candidate model"]
    G --> H["Development evaluation"]
    E --> H

    H --> I["Frozen candidate"]
    I --> J["Independent assessment"]
    F --> J

    J --> K{"Promotion criteria met?"}
    K -->|Yes| L["Reviewed deployment candidate"]
    K -->|No| M["Failure analysis"]

    M --> N["New development evidence"]
    N --> B
```

Do not automatically incorporate production observations
or user corrections into training.

Each data source requires appropriate permission,
quality checks and provenance.

### Promotion criteria

A model should demonstrate:

- Reproducible improvement.
- Appropriate performance across relevant slices.
- Acceptable calibration or explicit uncertainty.
- Acceptable downstream metric behavior.
- Appropriate inference cost.
- Predictable failure behavior.
- Compatibility with existing consumers.
- A recoverable previous version.

If a final evaluation result is used to tune a candidate,
the affected evaluation is no longer an independent final test.

---

## 23. Security architecture

Security controls should follow the movement of data and
the authority of each component.

```mermaid
flowchart TD
    A["Untrusted source content"] --> B["Input validation"]
    B --> C["Bounded canonical records"]

    C --> D["Local analysis"]
    C --> E["Authorized inference"]

    E --> F["Output validation"]
    F --> D

    D --> G["Safe presentation"]

    H["Approved permissions"] --> E
    I["Secrets and credentials"] --> J["Isolated runtime"]
    J --> E
```

### Trust boundaries

| Boundary | Primary controls |
|---|---|
| Browser capture | Permission minimization and authorized collection |
| Import | Schema, size and resource validation |
| Normalization | Identity, provenance and context checks |
| AI inference | Evidence boundaries and structured outputs |
| Evaluation | Answer isolation and reproducible manifests |
| Presentation | Safe text rendering and disclosure control |
| GitHub | Secret isolation and reviewed publication |
| External services | Explicit transmission and usage authorization |

### Security invariants

- Imported text is data.
- Imported text cannot authorize execution.
- Predictions cannot modify original observations.
- Untrusted input cannot select arbitrary executable code.
- Private captures stay outside public source control.
- Diagnostic output avoids raw sensitive content.
- New permissions require justification.
- Model artifacts require trusted provenance.
- External services require explicit authorization.

See [Security](../SECURITY.md) and
[Data handling](DATA_HANDLING.md).

---

## 24. Performance architecture

Performance optimization should target measured bottlenecks.

### Workload variables

| Symbol | Meaning |
|---|---|
| N | Number of observations |
| C | Number of categories |
| T | Processed text length |
| E | Graph or capture references |
| D | Embedding dimensions |
| B | Human review budget |
| K | Requested output size |

### Expected computational properties

| Operation | Target or typical complexity |
|---|---|
| Observation validation | O(N + E + T) |
| Identity lookup | Expected O(1) per lookup |
| Category counting | O(N) |
| Greedy ranking | O(NC) |
| Prefix TVD series | O(NC) |
| Single-label sensitivity | O(NC) with constant-time category updates |
| Review sorting | O(N log N) |
| Top-B selection | O(N log B) when justified |
| Graph traversal | O(N + E) |
| Dense embedding comparison | O(N²D) |
| Exact bounded stability | Depends on policy, grouping and edit budget |

These expressions describe relevant algorithmic designs.

Confirm the actual implementation before claiming a measured
performance characteristic.

### Optimization principles

- Avoid unnecessary repeated scans.
- Reuse precomputed counts.
- Bound expensive searches.
- Separate computation from rendering.
- Avoid large unnecessary payload copies.
- Use incremental recomputation when verified.
- Preserve stable deterministic tie behavior.
- Version caches according to input and configuration.
- Measure cold and warm execution separately.

### Benchmark reporting

Record:

- Hardware.
- Runtime version.
- Input characteristics.
- Warm-up.
- Trial count.
- Median latency.
- Relevant tail latency.
- Memory requirements.
- Excluded operations.
- Numerical agreement.

Do not compare measurements obtained under substantially
different workloads without explaining the difference.

---

## 25. Observability and reproducibility

Each material analytical result should be reproducible
from its supporting inputs and configuration.

Possible experiment metadata includes:

```json
{
  "experimentVersion": "example-1",
  "datasetVersion": "synthetic-lunch",
  "annotationVersion": "manual-1",
  "metric": "exposure-tvd",
  "depth": 3,
  "rankingPolicy": "greedy-deficit",
  "comparisonMode": "frozen",
  "executionStatus": "illustrative"
}
```

For actual experiments, record the precise revision and
real execution status.

### Observability requirements

- Relevant algorithm version.
- Input revision.
- Target and label version.
- Selected policy.
- Evaluation conditions.
- Measured output.
- Resource consumption when relevant.
- Failure category.
- Verification status.

Avoid storing raw private observations in public experiment
records.

A digest or experiment identifier should support consistency
checks without being treated as proof of authenticity.

---

## 26. Engineering harness

The development harness is separate from the analytical
runtime.

```mermaid
flowchart TD
    A["Authorized task"] --> B["Repository preflight"]
    B --> C["Ownership and contracts"]
    C --> D["Baseline and acceptance"]

    D --> E["Implementation"]
    E --> F["Targeted verification"]

    F --> G{"Verified?"}
    G -->|No| H["Failure isolation"]
    H --> E

    G -->|Yes| I["Diff and security review"]
    I --> J["Authorized GitHub operations"]
    J --> K["CI"]
    K --> L["Human integration review"]
    L --> M["Release evidence"]
```

Relevant engineering references include:

- [ECC](https://github.com/affaan-m/ECC)
- [Eval Harness](https://github.com/affaan-m/ECC/blob/main/skills/eval-harness/SKILL.md)
- [Verification Loop](https://github.com/affaan-m/ECC/blob/main/skills/verification-loop/SKILL.md)
- [Context Budget](https://github.com/affaan-m/ECC/blob/main/skills/context-budget/SKILL.md)
- [Continuous Learning](https://github.com/affaan-m/ECC/blob/main/skills/continuous-learning-v2/SKILL.md)

External engineering practices should be adopted selectively.

The application does not require the complete external
development framework at runtime.

See [AGENTS.md](../AGENTS.md) and
[AI Engineering](AI_ENGINEERING.md).

---

## 27. Team integration architecture

The four-person development model separates responsibilities
while preserving a shared analytical contract.

| Area | Primary responsibility | Critical consumer |
|---|---|---|
| Integration and AI | Interpretation, evaluation and system boundaries | Analysis and product |
| Algorithms | Ranking, measurement and optimization | Evaluation and replay |
| Acquisition | Platform-specific records and normalization | Interpretation |
| Experience | Prediction, visualization and interaction | Students and educators |

Actual assignments must be confirmed against current team
coordination records.

### Integration invariants

- One authoritative definition for each shared metric.
- One active owner for overlapping implementation changes.
- Approved contract changes before incompatible migration.
- Independent verification for significant changes.
- No duplicate landing of aggregate and constituent changes.
- Verification of the final combined revision.

### Integration dependency map

The following represents the reviewed development structure.

```mermaid
flowchart TD
    A["Main baseline"] --> B["Capture normalization"]
    A --> C["Sensitivity"]
    A --> D["Topic research"]
    A --> E["Stability"]

    B --> F["Topic and stance bridge"]
    D --> F

    C --> G["Impact-aware review"]
    G --> H["Review evaluation"]

    F --> I["Interactive lab"]
    E --> I

    H --> J["Integration candidate"]
    I --> J

    J --> K["Blind discussion exercises"]
    J --> L["Downstream model evaluation"]
```

This diagram shows logical dependencies.

Use actual Git history and PR base branches to determine
the correct integration sequence.

See [Team workflow](TEAM_WORKFLOW.md).

---

## 28. Architecture decision policies

| Decision | Preferred approach |
|---|---|
| New model | Compare against the simplest credible baseline |
| New framework | Establish a concrete integration need |
| New data source | Review provenance and permissions |
| New metric | Define semantics and counterexamples |
| New ranking policy | Verify permutation and measurement behavior |
| Shared schema change | Identify producers, consumers and migration |
| New dependency | Review license, security and removal cost |
| New automation | Define trigger, authority and failure recovery |
| New research result | Preserve reproducible evaluation evidence |
| New product default | Require an appropriate promotion decision |

Use [architecture decision records](decisions/TEMPLATE.md)
for material cross-module changes.

Avoid converting temporary research assumptions into
permanent architectural requirements.

---

## 29. Failure modes

| Failure | Required response |
|---|---|
| Unsupported schema | Reject safely |
| Duplicate identity | Reject or resolve through an approved explicit policy |
| Missing parent | Preserve missing-context status |
| Missing label | Do not infer a neutral judgment |
| Stale prediction | Reject incompatible revisions |
| Invalid probability | Reject or follow a documented explicit policy |
| Unavailable model | Use an approved fallback or abstain |
| Invalid permutation | Prevent misleading comparisons |
| Excessive computation | Stop within the declared resource budget |
| Answer leakage | Invalidate affected evaluation |
| Conflicting branches | Isolate and verify integration |
| Unexpected private data | Stop affected publication |
| Invalid public claim | Correct the claim and preserve evidence |
| Broken demonstration | Recover the last verified working revision |

Failures should be visible, attributable and recoverable.

---

## 30. Research foundations

| Reference | Architectural relevance |
|---|---|
| [SemEval-2016 Stance Detection](https://aclanthology.org/S16-1003/) | Target-conditioned interpretation |
| [Sentence-BERT](https://aclanthology.org/D19-1410/) | Semantic representations |
| [CheckList](https://aclanthology.org/2020.acl-main.442/) | Behavioral evaluation |
| [Comment Ranking Diversification](https://arxiv.org/abs/2002.12457) | Perspective exposure |
| [On Calibration of Modern Neural Networks](https://proceedings.mlr.press/v70/guo17a.html) | Confidence calibration |
| [SelectiveNet](https://proceedings.mlr.press/v97/geifman19a.html) | Selective prediction |
| [WILDS](https://proceedings.mlr.press/v139/koh21a.html) | Distribution shift |
| [Datasheets for Datasets](https://arxiv.org/abs/1803.09010) | Data governance |
| [Model Cards](https://arxiv.org/abs/1810.03993) | Model reporting |
| [LoRA](https://arxiv.org/abs/2106.09685) | Parameter-efficient adaptation |
| [PPO](https://arxiv.org/abs/1707.06347) | Sequential policy research |

### Engineering references

- [ECC](https://github.com/affaan-m/ECC)
- [Polis](https://github.com/compdemocracy/polis)
- [Hugging Face Transformers](https://github.com/huggingface/transformers)
- [Sentence Transformers](https://github.com/huggingface/sentence-transformers)
- [scikit-learn](https://github.com/scikit-learn/scikit-learn)
- [PyTorch](https://github.com/pytorch/pytorch)

These references inform design and evaluation.

Their inclusion does not imply installation, integration,
equivalent performance or endorsement.

---

## 31. Architecture evolution

The preferred evolution path is:

1. Preserve a stable deterministic demonstration.
2. Integrate validated platform observations.
3. Establish reviewed interpretation datasets.
4. Evaluate lightweight classification baselines.
5. Introduce calibrated predictions when justified.
6. Evaluate downstream analytical consequences.
7. Integrate semantic coverage and reliability.
8. Improve interactive explanation and human review.
9. Validate educational outcomes independently.
10. Expand only after identifying measured limitations.

The system should remain usable when optional AI components
are unavailable.

Every major expansion should preserve the ability to:

- Reproduce an observation.
- Inspect a judgment.
- Compare an alternative.
- Challenge an assumption.
- Recover a previous state.
- Explain a conclusion.

---

## 32. Architectural success criterion

Off-Thread succeeds when a student can move from an initial
impression to an independently inspectable explanation of
how that impression was formed.

A technically successful system should allow the user to
discover:

- What they encountered.
- What they missed.
- What changed under another presentation.
- Which assumptions influenced the result.
- How easily the conclusion could change.

The architecture exists to make that investigation reliable,
understandable and reproducible.
| PROPOSED | The [adapter and replay contract](CONTRACT.md) and student session still need an integrated test. |
| NOT_VERIFIED | Live platform compatibility, classroom learning gains and classification accuracy require separate evidence. |

Inspect each extension's `src/shared/schema.js` before mapping records. Instagram and YouTube expose `commentKey`. Reddit also carries `commentId`. Treat missing or colliding keys as validation failures until the adapter can demonstrate stable identity.
