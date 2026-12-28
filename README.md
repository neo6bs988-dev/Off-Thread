# Off-Thread

**Read three comments. Predict the rest.**

Off-Thread is an interactive media literacy tool that helps students understand how the order of online comments shapes their perception of public opinion.

Estimate what a discussion looks like. Reveal its underlying distribution. Discover which perspectives you would have encountered if the same comments had appeared in a different order.

**Built for [COSMO HACKS 2026](https://cosmohacks.devpost.com/) · Tech for Student & Community Life**

[The Experience](#the-experience) · [How It Works](#how-it-works) · [Architecture](#architecture) · [Benchmarks](#benchmarks) · [Roadmap](#roadmap) · [Research](#research-foundations)

---

> **Project status — Local prototype**
>
> The current prototype supports Korean-language examples, local processing, interactive distribution exploration, and deterministic comment reordering. The results below come from our local implementation. Source code and reproducible evaluation artifacts are pending publication in this repository.

## The Problem

How many comments does it take to convince you that everyone agrees?

A student opens a discussion about a proposed school policy. The first three comments support it. The next few repeat the same arguments. By the time the student stops scrolling, the outcome feels obvious.

But what if the fourth comment raised a concern that changed the entire discussion?

Online conversations have several properties that make them difficult to interpret.

- **Visibility is uneven.** Readers encounter some perspectives earlier and more frequently than others.
- **Attention is limited.** A reader may leave before encountering meaningful disagreement.
- **Emotion and stance are different.** An angry comment can support a proposal, while a polite comment can oppose it.
- **Participation is selective.** People who comment cannot automatically represent everyone affected by a decision.
- **Uncertainty is easy to hide.** Sarcasm, missing context, and ambiguous language can produce misleadingly precise conclusions.

Students need a way to examine these effects while forming their own judgments.

Off-Thread makes that process interactive.

## The Experience

### Would you call this unanimous?

Your student council is considering a ban on smartphones during lunch.

These are the first three comments in a fictional discussion, translated from Korean.

> “I support the lunchtime ban. It would help us concentrate.”
>
> “I’m in favor of the ban for safety reasons.”
>
> “I support it because it helps us learn.”

**What percentage of the classifiable comments do you think support the proposal?**

Make a prediction before opening the results.

<details>
<summary><strong>Reveal the full discussion</strong></summary>

| Position | Comments | Share of all comments |
| :--- | ---: | ---: |
| Support | 6 | 50.0% |
| Oppose | 3 | 25.0% |
| Neutral | 1 | 8.3% |
| Unresolved | 2 | 16.7% |
| **Total** | **12** | **100%** |

The first three comments were unanimous.

Across the complete discussion, **6 of the 10 classifiable comments support the proposal.**

One unresolved comment reads `점심 금지 찬성ㅋㅋ`. The laughter could change its intended meaning. Another asks for clarification about the proposal.

Off-Thread preserves both as unresolved.

Assuming the ten assigned labels are correct, between 6 and 8 of the 12 comments could support the ban. That places the possible support share between **50.0% and 66.7%**.

This range captures uncertainty from unresolved labels. It does not account for classification errors, participation bias, or students who never commented.

</details>

### What changes when one comment moves?

In the original order, the first objection appears fourth. A student wants to remain reachable by their family.

In an alternative order, that comment appears second.

Every comment remains intact. Every participant retains their original words. Yet a reader who stops after three comments now encounters a meaningful reason to disagree.

That difference is the starting point for Off-Thread.

### The interaction loop

| Step | User experience |
| :--- | :--- |
| **01 — Predict** | Estimate the distribution of opinions from the first few comments. |
| **02 — Reveal** | Compare the prediction against the complete observed discussion. |
| **03 — Explore** | Inspect individual comments and the evidence behind their classifications. |
| **04 — Replay** | Experience the same discussion under a different ordering. |
| **05 — Reflect** | Identify overlooked perspectives and reconsider the original conclusion. |

The educational objective is to help students recognize when the evidence available to them is insufficient to support a broader claim.

## Why Off-Thread?

A conventional sentiment dashboard can tell a reader that a discussion sounds negative. That leaves several important questions unanswered.

Negative toward whom? Opposed to which proposal? Based on what evidence? Visible to which readers? How much of the discussion was actually observed?

Off-Thread organizes these questions around five design principles.

| Principle | Product decision |
| :--- | :--- |
| **Target-specific analysis** | Define the proposition before assigning a position. |
| **Evidence traceability** | Keep every interpretation connected to its original comment. |
| **Exposure awareness** | Measure how the visible portion differs from the complete observed sample. |
| **Explicit uncertainty** | Preserve unresolved cases and display the denominator behind every percentage. |
| **Counterfactual interaction** | Let readers experience how alternative rankings change the perspectives they encounter. |

The most important comparison happens between what a reader initially believed and what the available evidence supports.

## How It Works

### 1. Define the proposition

A meaningful stance requires a clearly defined target.

Consider the following comment.

> “Phones should stay out of classrooms, but students should be able to contact their families during lunch.”

The same author expresses different positions toward two proposals.

| Proposition | Position |
| :--- | :--- |
| Smartphones should be restricted during class. | Support |
| Smartphones should be prohibited during lunch. | Oppose |

Off-Thread starts with a specific question and evaluates comments relative to that question.

The current prototype uses predefined targets and Korean-language rules. Automated proposition extraction is planned.

### 2. Preserve ambiguity

Some comments cannot be interpreted reliably without additional context.

| Comment | Illustrative interpretation |
| :--- | :--- |
| “I support the lunch ban.” | Support |
| “Students should be allowed to use their phones.” | Oppose |
| “Both approaches have advantages.” | Neutral |
| “Yeah, because banning everything always works.” | Requires interpretation |
| “Which policy are we talking about?” | Unresolved |

An unresolved position remains distinct from a neutral position.

This distinction matters because assigning every ambiguous comment to the center can distort the estimated distribution.

### 3. Separate the dimensions of a discussion

The broader product design represents opinions along multiple distinct dimensions.

| Dimension | −1 | +1 | Status |
| :--- | :--- | :--- | :--- |
| Stance | Oppose | Support | Prototype |
| Emotional intensity | Calm | Intense | Manual exploration |
| Evidence presentation | Unsupported assertion | Explicit supporting evidence | Planned |
| Aggressiveness | Respectful | Hostile | Planned |
| Topic-specific position | Context-dependent | Context-dependent | Planned |

Missing information is represented separately from a score of zero.

The planned visualization system supports one-dimensional distributions, multidimensional exploration, and inspection of individual source comments.

### 4. Measure exposure distortion

Off-Thread quantifies the difference between the opinions a reader has encountered and the distribution across the complete observed discussion.

The system uses **Total Variation Distance (TVD)** as its primary distributional metric.

```text
TVD(P_k, P_N) = 0.5 × Σ |P_k(c) − P_N(c)|
```

Where:

| Symbol | Definition |
| :--- | :--- |
| `N` | Total number of observed comments |
| `k` | Number of comments encountered by the reader |
| `c` | A category in the classification space |
| `P_k(c)` | Proportion of category c among the first k comments |
| `P_N(c)` | Proportion of category c across all observed comments |
| `Σ` | Sum across all classification categories |

The classification space consists of four categories:

```text
C = {support, oppose, neutral, unresolved}
```

TVD ranges from 0 to 1 and can also be expressed as a percentage.

- **0%:** The visible comments and the complete observed sample have identical category proportions.
- **100%:** The two distributions have completely disjoint category support.
- **Higher values:** Greater distributional discrepancy between the visible prefix and the complete observed sample.

This measurement makes the effect of reading depth directly inspectable.

It measures representation within the observed discussion, not ideological correctness or population-level public opinion.

### 5. Replay the discussion

The prototype constructs an alternative ordering by selecting the category furthest behind its expected representation at each position.

This approach is based on a deterministic **representation-deficit ranking algorithm**.

For each available category, the representation deficit is calculated as:

```text
Deficit(c, k) = k × P_N(c) − n_c(k − 1)
```

The next category is selected according to:

```text
Next category = argmax Deficit(c, k)
```

Where:

| Symbol | Definition |
| :--- | :--- |
| `c` | Candidate category |
| `k` | Position being filled |
| `P_N(c)` | Target category proportion in the observed discussion |
| `n_c(k − 1)` | Number of comments already selected from category c |
| `argmax` | Select the available category with the largest deficit |

The algorithm preserves the original order within each category.

This creates a second reading experience under controlled conditions.

- The same comments.
- The same language.
- The same category totals.
- A different sequence of exposure.

The original order remains available throughout the exercise.

The alternative ordering is an educational counterfactual, not a claim that the platform's original ranking is intentionally biased.

## Architecture

The system separates language interpretation, statistical measurement, ranking, and presentation so that each component can be evaluated independently.

```mermaid
flowchart TD
    A["Prepared discussion data"] --> B["Input normalization"]
    B --> C["Target definition"]
    C --> D["Stance classification"]
    D --> E{"Sufficient evidence?"}
    E -->|Yes| F["Assigned position"]
    E -->|No| G["Unresolved"]
    F --> H["Distribution engine"]
    G --> H
    H --> I["Exposure measurement"]
    H --> J["Alternative ranking"]
    I --> K["Interactive comparison"]
    J --> K
    K --> L["Source inspection"]
    K --> M["Prediction feedback"]
```

### Current implementation

| Component | Implementation |
| :--- | :--- |
| Runtime | Browser-based JavaScript |
| Input | Prepared local discussion data |
| Language | Korean-language examples |
| Classification | Deterministic, target-aware text rules |
| Distribution analysis | Category counts, proportions, and unresolved-label bounds |
| Exposure measurement | Total variation distance |
| Ranking | Greedy representation-deficit selection |
| Visualization | Interactive browser-based exploration |
| Validation | Automated tests and exhaustive synthetic evaluation |
| External inference | No model API required |
| Processing | Local |

### Computational complexity

With a fixed number of categories, the ranking procedure requires a constant number of category comparisons per position after grouping.

| Operation | Complexity |
| :--- | :--- |
| Category aggregation | `O(N)` |
| Alternative ordering | `O(N × C)` |
| Alternative ordering with four fixed categories | `O(N)` |
| Storage | `O(N + C)` |

Where:

- `N` is the number of comments.
- `C` is the number of classification categories.

The linear-time bound assumes constant-time access to the next comment within each category.

The ranking procedure requires access to the complete observed sample before constructing its alternative sequence.

## Benchmarks

A ranking algorithm should be evaluated against explicit baselines, across multiple reading depths, including cases where it fails.

We evaluated the local prototype using deterministic synthetic experiments.

### Benchmark overview

| Metric | Result |
| :--- | ---: |
| Distinct category orderings enumerated | 55,440 |
| Category compositions evaluated | 455 |
| Composition-depth comparisons | 5,005 |
| Exact-optimum matches | 4,939 |
| Optimality match rate | **98.68%** |
| Relative mean distance reduction vs. random | **40.0%** |
| Mean gap from depth-specific optimum | **0.035 pp** |
| Local automated tests passed | 25 |

These results describe ranking performance under controlled synthetic conditions, not language-model accuracy or real-world educational effectiveness.

### Experiment 01 — Complete Permutation Benchmark

**Research question:** How closely does the beginning of a discussion reflect its complete distribution?

The example contains twelve comments.

| Category | Count |
| :--- | ---: |
| Support | 6 |
| Oppose | 3 |
| Neutral | 1 |
| Unresolved | 2 |
| **Total** | **12** |

The number of distinct category orderings is calculated using the multinomial coefficient.

```text
Unique orderings = 12! / (6! × 3! × 1! × 2!)
                 = 55,440
```

We enumerated every distinct category ordering to calculate the exact expected distance under a uniformly random shuffle.

**Metric — Total variation distance. Lower is better.**

| Comments read | Original order | Random mean | Off-Thread |
| ---: | ---: | ---: | ---: |
| 3 | 50.00% | 36.25% | **25.00%** |
| 5 | 21.67% | 24.10% | **13.33%** |
| 10 | 10.00% | 8.66% | **5.00%** |
| 12 | 0.00% | 0.00% | 0.00% |

At reading depths of 3, 5, and 10, Off-Thread matched the minimum achievable distance for this example.

Multiple orderings achieved the same result. At depth five alone, 8,400 distinct category orderings tied for the minimum.

### Experiment 02 — Exhaustive Composition Benchmark

**Research question:** Does the ranking algorithm generalize beyond a single handpicked discussion?

To eliminate dependence on a favorable example, we evaluated every possible distribution of twelve comments across four categories: support, oppose, neutral, and unresolved.

| Evaluation parameter | Value |
| :--- | ---: |
| Comments per discussion | 12 |
| Classification categories | 4 |
| Unique category compositions | 455 |
| Reading depths per composition | 11 |
| Total evaluation conditions | 5,005 |

The number of possible category-count compositions is calculated using combinations with repetition.

```text
Unique compositions = Choose(12 + 4 − 1, 4 − 1)
                    = Choose(15, 3)
                    = 455
```

Using combinatorial enumeration, we generated all 455 valid category-count compositions and evaluated each at every reading depth from 1 through 11.

```text
Total evaluation conditions = 455 × 11
                            = 5,005
```

Each composition-depth pair received equal weight, ensuring that the benchmark was not dominated by any particular opinion distribution.

#### Benchmark results

| Method | Mean TV Distance ↓ |
| :--- | ---: |
| Uniform random ordering | 20.463% |
| **Off-Thread greedy ranking** | **12.273%** |
| Theoretical depth-specific optimum | 12.238% |

| Performance metric | Result |
| :--- | ---: |
| Exact-optimum matches | 4,939 / 5,005 |
| Optimality match rate | **98.68%** |
| Relative reduction vs. random ordering | **40.0%** |
| Mean gap from theoretical optimum | **0.035 pp** |
| Largest observed optimality gap | 8.33 pp |
| Non-optimal cases | 66 |
| Local automated tests passed | 25 |

`pp` denotes percentage points.

#### Technical significance

Off-Thread achieves near-optimal distributional representation across the evaluated synthetic search space using a deterministic greedy algorithm.

With four fixed classification categories and constant-time queue access, the ranking procedure has linear time complexity, `O(N)`, and requires no external model inference.

This architecture provides three engineering advantages:

- **Computational efficiency:** Linear-time ranking with a fixed category space.
- **Reproducibility:** Deterministic outputs under fixed inputs and tie-breaking rules.
- **Measurable quality:** Direct comparison against both random ordering and independently calculated depth-specific optima.

The independently optimal category mix is calculated separately for each reading depth. Those individual optima may not be jointly achievable through a single ordering.

### Where the algorithm fails

In a separate eight-comment counterexample, the original ordering performs better.

| Method | Distance after five comments |
| :--- | ---: |
| Original order | **12.5%** |
| Off-Thread | 17.5% |

The greedy algorithm makes a locally informed choice at each position. A decision that improves one prefix can reduce the quality of a later prefix.

We retain these cases because they provide concrete targets for future algorithm development.

### What these benchmarks establish

The experiments establish measurable properties of the ranking algorithm under fixed category assignments.

They do not establish:

- Language-model accuracy.
- Real-world social media performance.
- Population-level representativeness.
- Improvements in student learning.
- Superiority over production recommendation systems.
- Generalization to arbitrary discussion sizes.

The 5,005 comparisons are mathematical test conditions derived from twelve-comment compositions. They are not 5,005 independently observed conversations.

The next stage of evaluation will extend these experiments to larger discussions, human-annotated datasets, and alternative ranking baselines.

## AI and Evaluation Roadmap

The next stage of Off-Thread will introduce language-model capabilities where deterministic rules demonstrate measurable limitations.

Our central engineering question is whether improved language understanding produces more faithful representations of entire discussions.

A model can classify more individual comments correctly while still introducing systematic errors into the estimated distribution.

We therefore plan to evaluate both individual predictions and aggregate outcomes.

### Proposed AI pipeline

```mermaid
flowchart TD
    A["Authorized discussion sample"] --> B["Privacy filtering and normalization"]
    B --> C["Analysis eligibility"]
    C -->|Eligible| D["Proposition extraction"]
    C -->|Insufficient context| E["Abstain or request context"]
    D --> F["Claim-level interpretation"]
    F --> G["Target-aware stance estimation"]
    G --> H["Evidence verification"]
    H --> I{"Supported interpretation?"}
    I -->|Yes| J["Verified structured output"]
    I -->|No| K["Unresolved or review"]
    J --> L["Distribution analysis"]
    K --> L
    M["Reference evidence retrieval"] --> N["Comparability checks"]
    N --> L
    L --> O["Interactive exploration"]
```

All components in this diagram describe the planned model-assisted architecture.

### Evaluation priorities

| Capability | Primary evaluation |
| :--- | :--- |
| Analysis eligibility | Precision, recall, false acceptance rate |
| Proposition extraction | Target agreement and semantic fidelity |
| Stance classification | Macro-F1 and per-class recall |
| Ambiguity handling | Risk-coverage curves |
| Confidence estimation | Calibration error and Brier score |
| Distribution estimation | Total variation distance and absolute share error |
| Evidence retrieval | Recall@k and relevance |
| Evidence verification | Unsupported attribution rate |
| Ranking | Prefix distribution distance and perspective coverage |
| Robustness | Negation, sarcasm, quotation, and target-switching tests |
| Efficiency | End-to-end p50/p95 latency and cost per comment |
| Educational impact | Change in estimation error on previously unseen discussions |

### Dataset engineering

Our planned evaluation dataset will preserve the information required to investigate a model's mistakes.

- Original comment and surrounding context.
- Explicit target proposition.
- Claim-level interpretation.
- Human-assigned stance.
- Supporting text spans.
- Ambiguity and disagreement annotations.
- Source, collection method, and permitted use.
- Annotation version and adjudication history.

Evaluation splits will separate discussions and topics to reduce leakage between development and testing.

Human disagreement will be recorded rather than silently discarded.

### Baselines and ablations

Each additional component must demonstrate a measurable benefit against a simpler alternative.

| Configuration | Research question |
| :--- | :--- |
| Deterministic rules | What can we accomplish without model inference? |
| Direct language-model classification | How much does contextual interpretation improve accuracy? |
| Proposition-conditioned classification | Does explicit target definition reduce stance confusion? |
| Context-aware classification | Does conversational context resolve ambiguous replies? |
| Evidence retrieval | Does external evidence improve reference matching? |
| Independent verification | Does verification reduce unsupported interpretations? |
| Adaptive inference | Can additional computation be reserved for difficult cases? |

Experiments will compare quality, coverage, latency, and cost under controlled conditions.

## Beyond a Single Thread

The long-term goal is to help readers distinguish among three different sources of information.

| Reference | What it describes | Required context |
| :--- | :--- | :--- |
| Observed discussion | Comments included in the current sample | Coverage, ordering, collection method |
| Cross-platform reference | A defined collection of comparable online discussions | Platforms, time window, topic, sampling policy |
| Public opinion survey | Responses from a specified surveyed population | Survey organization, question wording, dates, methodology |

A reference becomes useful only when the underlying questions are comparable.

For example, a survey asking whether smartphones should be restricted during class cannot automatically serve as a baseline for a discussion about lunch restrictions.

The planned reference system will check:

- Target proposition.
- Question wording.
- Population and geographic scope.
- Collection period.
- Sampling methodology.
- Available response categories.
- Source provenance.

When the evidence does not support a comparison, the interface will display **No comparable reference available**.

Retrieval-augmented generation is being considered for locating relevant reference material. Retrieved evidence will remain subject to explicit comparability and provenance checks.

## Student and Community Impact

Off-Thread is designed around situations where interpreting disagreement matters.

### For students

Practice distinguishing visible opinions from broader conclusions. Investigate the evidence behind a claim before repeating it.

### For educators

Turn a classroom discussion into an interactive lesson about sampling, uncertainty, argumentation, and digital media literacy.

### For student councils

Identify concerns that receive limited visibility before using online feedback to inform school decisions.

### For communities

Explore disagreement without requiring participants to surrender their original wording or reducing every discussion to a single sentiment score.

### Measuring educational impact

Our next user study will evaluate whether students transfer what they learn to unfamiliar discussions.

Participants will estimate opinion shares in a new discussion after completing an Off-Thread exercise. A comparison group will encounter the same source material without the distribution interface.

The primary outcome will be the difference in absolute estimation error.

Additional outcomes will include:

- Recognition of missing information.
- Ability to distinguish comments from population-level opinion.
- Identification of overlooked perspectives.
- Confidence calibration.
- Accuracy on a subsequent unfamiliar discussion.

These outcomes remain unmeasured.

## Responsible Design

An opinion analysis system can create new problems if it presents uncertain interpretations with excessive confidence.

Off-Thread follows six operating principles.

1. **Preserve the original evidence.** Readers should be able to inspect the wording behind an interpretation.
2. **Expose uncertainty.** Missing context and unresolved classifications remain visible.
3. **Declare the denominator.** Every percentage must identify what was counted.
4. **Respect collection boundaries.** Use authorized, appropriately de-identified material.
5. **Separate contributions from people.** Multiple comments may come from the same participant.
6. **Preserve reader agency.** Alternative orderings remain inspectable alongside the original sequence.

The current prototype processes prepared data locally. It does not scrape social platforms, infer private personal characteristics, or call an external language model.

## Roadmap

| Phase | Focus | Status |
| :--- | :--- | :--- |
| 01 | Interactive prediction and reveal | Local prototype |
| 02 | Distribution visualization and source inspection | Local prototype |
| 03 | Counterfactual ordering and exhaustive ranking evaluation | Locally evaluated |
| 04 | Human-annotated Korean stance benchmark | Planned |
| 05 | Claim extraction and context-aware classification | Planned |
| 06 | Authorized cross-platform input adapters | Planned |
| 07 | Reference retrieval and comparability verification | Planned |
| 08 | Classroom evaluation and educational impact measurement | Planned |

Development priorities are determined by demonstrated failure cases, measurable user benefit, and implementation cost.

## Engineering and Reproducibility

Our development workflow follows a test-driven evaluation loop informed by [Everything Claude Code](https://github.com/affaan-m/ECC).

```mermaid
flowchart TD
    A["Define expected behavior"] --> B["Establish baseline"]
    B --> C["Implement minimal change"]
    C --> D["Run deterministic tests"]
    D --> E["Evaluate quality and cost"]
    E --> F{"Acceptance criteria met?"}
    F -->|Yes| G["Record evidence and review"]
    F -->|No| H["Analyze failure"]
    H --> I["Add regression case"]
    I --> C
    G --> J["Release candidate"]
```

The local evaluation package includes:

- Deterministic test cases.
- Synthetic discussion fixtures.
- Automated interaction checks.
- Complete category-permutation enumeration.
- Exhaustive composition evaluation.
- Counterexamples and failure analysis.

Future model evaluations will record model versions, prompt versions, dataset revisions, evaluation settings, and computational budgets alongside their results.

## Research Foundations

Off-Thread draws on research in stance detection, ranking, behavioral evaluation, and evidence-grounded language processing.

| Research | Relevance |
| :--- | :--- |
| [SemEval-2016 Task 6 — Detecting Stance in Tweets](https://aclanthology.org/S16-1003/) | Target-specific opinion classification |
| [Comment Ranking Diversification in Forum Discussions](https://arxiv.org/abs/2002.12457) | Perspective exposure and comment ordering |
| [Beyond Accuracy — Behavioral Testing of NLP Models with CheckList](https://arxiv.org/abs/2005.04118) | Behavioral regression testing and linguistic robustness |
| [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) | Planned retrieval of external reference evidence |
| [Making Language Models Better Reasoners with Step-Aware Verifier](https://arxiv.org/abs/2206.02336) | Research direction for intermediate verification |

These works inform the design and evaluation strategy. Their published performance does not transfer automatically to Off-Thread.

## AI Usage Disclosure

ChatGPT and Codex assisted the team with research synthesis, architecture exploration, implementation, synthetic examples, evaluation scripts, and documentation.

The current runtime uses deterministic JavaScript logic. Its ranking benchmarks do not require language-model inference.

Model-assisted interpretation, retrieval, and verification remain future development work.

## Project Information

| | |
| :--- | :--- |
| **Project** | Off-Thread |
| **Hackathon** | [COSMO HACKS 2026](https://cosmohacks.devpost.com/) |
| **Theme** | Tech for Student & Community Life |
| **Focus** | Media literacy, computational social science, responsible AI |
| **Prototype language** | Korean |
| **Documentation** | English |
| **Development status** | Active development |
| **License** | To be determined |

---

## Before you scroll away

Imagine reading the same twelve comments in two different orders.

In one version, everyone appears to agree.

In the other, you encounter a concern that makes you reconsider the question.

The discussion has not changed. Your understanding of it has.

**Off-Thread makes that difference visible.**
