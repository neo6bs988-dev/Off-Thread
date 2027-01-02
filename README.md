# Off-Thread

## Read three comments. Predict the rest.

**How much of your first impression comes from what people said, and how much comes from what you happened to see first?**

[![Project](https://img.shields.io/badge/Project-Off--Thread-172554)](https://github.com/neo6bs988-dev/Off-Thread)
[![COSMO HACKS](https://img.shields.io/badge/COSMO_HACKS-2026-2563EB)](https://cosmohacks.devpost.com/)
[![Focus](https://img.shields.io/badge/Focus-Media_Literacy-0F766E)](#student-and-community-impact)
[![Research](https://img.shields.io/badge/Research-Computational_Social_Science-7C3AED)](#research-foundations)
[![Development](https://img.shields.io/badge/Development-Active-D97706)](#development-status)

---

Imagine opening a discussion about a proposed school policy.

The first three comments support it.

You predict overwhelming agreement.

The fourth comment raises a concern that changes your understanding of the entire discussion.

**What if that fourth comment had appeared second?**

Off-Thread turns this question into an interactive, measurable experiment.

Students make a prediction, discover the distribution of an observed discussion, replay the same comments in a different order and investigate how their interpretation changes.

Our research extends this experience with a second question.

**How much would the underlying interpretation have to change before the analytical conclusion changes?**

Off-Thread brings together media literacy, computational social science, mathematical optimization and uncertainty-aware AI engineering.

Built for **COSMO HACKS 2026 · Tech for Student & Community Life**.

[Experience the problem](#the-experience) ·
[Run locally](#run-the-demos) ·
[Explore the architecture](#architecture) ·
[View benchmarks](#benchmarks) ·
[Reproduce results](#reproduce) ·
[Development status](#development-status)

---

## At a Glance

| | |
|---|---|
| **Problem** | Readers encounter a limited and ordered portion of online discussions. |
| **Core experience** | Predict, reveal, explore, replay and reflect. |
| **Primary measurement** | Total variation distance between early exposure and the complete observed sample. |
| **Technical foundation** | Deterministic analysis, ranking optimization, evidence-aware interpretation and robustness research. |
| **Research direction** | Explainable AI, uncertainty estimation, semantic representation and decision-aware human review. |
| **Primary users** | Students, educators, student councils and online communities. |
| **Platforms under development** | YouTube, Reddit and Instagram. |
| **Core principle** | Preserve the observed discussion while making its presentation and interpretation inspectable. |

### Selected mathematical results

| Synthetic evaluation | Result |
|---|---:|
| Distinct category sequences in the demonstration composition | **55,440** |
| Four-category compositions with 12 observations | **455** |
| Composition-depth comparisons | **5,005** |
| Greedy matches to the depth-specific optimum | **4,939 / 5,005** |
| Exact-optimum match rate | **98.68%** |
| Mean TVD under uniform random ordering | **20.463%** |
| Mean TVD under greedy ranking | **12.273%** |
| Relative mean TVD reduction against random ordering | **40.0%** |

These results concern synthetic category distributions under a defined mathematical objective.

They do not establish real-world classification accuracy, general superiority over commercial ranking systems or educational effectiveness.

See [Benchmarks](#benchmarks) for assumptions, comparisons and counterexamples.

---

## Contents

- [The Problem](#the-problem)
- [The Experience](#the-experience)
- [Why Off-Thread?](#why-off-thread)
- [Development Status](#development-status)
- [Run the demos](#run-the-demos)
- [How It Works](#how-it-works)
- [Architecture](#architecture)
- [Intelligence and Reliability](#intelligence-and-reliability)
- [Benchmarks](#benchmarks)
- [Reproduce](#reproduce)
- [AI and Evaluation Roadmap](#ai-and-evaluation-roadmap)
- [Beyond a Single Thread](#beyond-a-single-thread)
- [Student and Community Impact](#student-and-community-impact)
- [Responsible Design](#responsible-design)
- [Roadmap](#roadmap)
- [Engineering and Reproducibility](#engineering-and-reproducibility)
- [Research Foundations](#research-foundations)
- [AI Usage Disclosure](#ai-usage-disclosure)
- [Project Information](#project-information)

---

# The Problem

A student encounters a discussion about a proposed change to school policy.

The first few comments agree.

The comments with the highest visible engagement agree.

The disagreement appears further down the discussion, after the student has already stopped reading.

How representative was the information the student encountered?

Online discussions contain several distinct distributions:

- What people contributed.
- What a platform collected.
- What a ranking system displayed.
- What a particular reader encountered.
- What the reader inferred from that exposure.

These distributions can differ substantially.

A captured discussion also represents only a particular observed sample. It cannot automatically represent an entire school, community or population.

Off-Thread focuses on a measurable part of this problem:

> Given a fixed collection of comments, how does the order of exposure affect the distribution of information encountered at different reading depths?

This creates a controlled environment in which students can examine their own assumptions.

## The exposure gap

```mermaid
flowchart TD
    A["Community perspectives"] --> B["Published comments"]
    B --> C["Observed discussion"]
    C --> D["Presentation order"]
    D --> E["First few comments"]
    E --> F["Reader's initial prediction"]

    C --> G["Observed distribution"]
    F --> H["Prediction comparison"]
    G --> H

    H --> I["Alternative exposure"]
    I --> J["Reflection"]
```

Each transition introduces a possible source of selection, omission or interpretation.

Off-Thread makes the observable parts of this process available for inspection.

---

# The Experience

## Would you call this unanimous?

Consider the proposition:

> **Students should be prohibited from using smartphones during lunch.**

You encounter the following three comments.

| Position | Comment |
|---:|---|
| 1 | I support this. |
| 2 | I support this. |
| 3 | Yes. Let's actually talk over lunch. |

There are twelve comments in the discussion.

Before reading further, estimate how many support the proposal.

**3? 6? 9? All 12?**

<details>
<summary><strong>Reveal the observed discussion</strong></summary>

| Position | Comment | Interpretation |
|---:|---|---|
| 1 | I support this. | Support |
| 2 | I support this. | Support |
| 3 | Yes. Let's actually talk over lunch. | Support |
| 4 | I oppose the ban because my family may need to reach me. | Oppose |
| 5 | I have no preference either way. | Neutral |
| 6 | I vote for a phone-free lunch. | Support |
| 7 | No ban, please. I read on my phone. | Oppose |
| 8 | Great, another rule… | Unresolved |
| 9 | I'm against it. Lunch is our own time. | Oppose |
| 10 | Does this include the courtyard? | Unresolved |
| 11 | I would welcome the ban. | Support |
| 12 | Yes to a break from screens. | Support |

### Observed composition

| Category | Count | Share |
|---|---:|---:|
| Support | 6 | 50.00% |
| Oppose | 3 | 25.00% |
| Neutral | 1 | 8.33% |
| Unresolved | 2 | 16.67% |
| **Total** | **12** | **100%** |

The first three comments all support the proposal.

Only six of the twelve observed comments explicitly support it.

Among the ten comments with resolved interpretations, six support it.

The denominator changes the meaning of the result.

</details>

## What changes when one comment moves?

Consider the same discussion under two different exposure orders.

| Position | Original order | Alternative order |
|---:|---|---|
| 1 | Support | Support |
| 2 | Support | **Oppose** |
| 3 | Support | Support |

The objection about family contact moves from fourth to second.

No comment is added.

No comment is removed.

No opinion is rewritten.

Only the presentation order changes.

| Measurement at depth three | Original | Alternative |
|---|---:|---:|
| Support encountered | 3 | 2 |
| Opposition encountered | 0 | 1 |
| Support share | 100.00% | 66.67% |
| Exposure TVD | 50.00% | 25.00% |

The measured exposure distance falls by 25 percentage points in this example.

The full observed discussion remains unchanged.

## The interaction loop

```mermaid
flowchart TD
    A["Predict"] --> B["Reveal"]
    B --> C["Explore"]
    C --> D["Replay"]
    D --> E["Reflect"]

    C --> F["Inspect evidence"]
    F --> C

    D --> G["Change reading depth"]
    G --> D

    E --> H["Try another discussion"]
    H --> A
```

| Stage | User action | Learning objective |
|---|---|---|
| Predict | Estimate the complete distribution. | Recognize an initial assumption. |
| Reveal | Inspect the observed sample. | Compare expectation with evidence. |
| Explore | Examine comments and unresolved judgments. | Understand interpretation limits. |
| Replay | Compare alternative exposure orders. | Investigate presentation effects. |
| Reflect | Explain what changed and why. | Develop transferable reading habits. |

---

# Why Off-Thread?

A summary can describe what a discussion contains.

A classifier can estimate what a comment expresses.

A ranking algorithm can change what appears first.

Off-Thread connects these capabilities through an experiment that a reader can participate in.

## Four questions drive the product

### 1. What did I actually encounter?

Measure the difference between the first few observations and the complete captured sample.

### 2. What could I have encountered?

Replay the same discussion under another ordering policy.

Inspect which comments enter or leave the visible prefix.

### 3. How reliable is the interpretation?

Examine ambiguous comments, classification assumptions and the sensitivity of aggregate measurements.

### 4. What would change the conclusion?

Investigate whether changing a small number of judgments could remove or reverse an apparent improvement.

## Our technical direction

| Capability | User-facing value |
|---|---|
| Prediction before disclosure | Makes the reader's initial estimate explicit. |
| Distribution measurement | Quantifies differences in early exposure. |
| Counterfactual replay | Allows controlled comparison using the same comments. |
| Evidence inspection | Connects interpretations to source observations. |
| Explicit uncertainty | Preserves ambiguity instead of forcing a decision. |
| Label sensitivity | Identifies judgments that influence measurements. |
| Impact-aware review | Investigates which judgments deserve limited human attention. |
| Conclusion stability | Examines how easily a ranking comparison can change. |
| Semantic coverage | Investigates which topics are missing from early exposure. |

Some capabilities are available in the offline exercise. Others are represented by development branches or research candidates.

See [Development Status](#development-status).

## The design hypothesis

People may understand the limits of online information more effectively when they can:

- Make an explicit prediction.
- Observe a discrepancy.
- Investigate its cause.
- Manipulate the presentation.
- Challenge the analytical assumptions.
- Repeat the experience on an unfamiliar discussion.

This is an educational hypothesis requiring user evaluation.

The mathematical benchmarks establish properties of the ordering and measurement algorithms.

---

# Development Status

Off-Thread is under active development.

The repository contains an offline demonstration, platform-specific capture prototypes and reproducible mathematical evaluation components.

Additional work is developed through independently reviewable pull requests.

## Available in the main repository

| Component | Location | Purpose |
|---|---|---|
| Offline exercise | [demo](demo/) | Prediction, reveal and replay |
| Analysis engine | [engine.js](demo/engine.js) | Distribution and ranking calculations |
| Engine tests | [engine.test.js](demo/engine.test.js) | Deterministic regression checks |
| YouTube prototype | [youtube-capture-demo](youtube-capture-demo/) | Platform-specific observation |
| Instagram prototype | [instagram-capture-demo](instagram-capture-demo/) | Platform-specific observation |
| Reddit prototype | [reddit-capture-demo](reddit-capture-demo/) | Platform-specific observation |
| Ranking benchmarks | [benchmarks/ranking](benchmarks/ranking/) | Mathematical evaluation |
| Opinion tools | [opinion-tools](opinion-tools/) | Comparison opinion data, comment scoring and experimental opinion estimates |
| Engineering tooling | [tools](tools/) | Integrity and collaboration checks |
| Engineering documentation | [docs](docs/) | Contracts, verification and workflow |

## Opinion tools

[opinion-tools](opinion-tools/) is a separate Python component. Given a discussion, it finds opinions that are common in other communities but absent or rare in that discussion, and returns real comments that express them. Results can be narrowed with stacked filters such as stance, tone, evidence and community. It can also return representative comments whose balance of support and opposition follows an estimate of US opinion. The offline exercise does not use it yet.

"Missing" means missing compared with the comments we collected. Gaps that could be chance are reported separately.

The estimate learns how far each community leans from public opinion, using an axis found in post embeddings. It is experimental. On 179 issues its mean error against published polls was 15.1 percentage points, compared with 25.6 for uncorrected community posts and 17.4 for answering 50% every time. Its 95% ranges are too wide to tell which side has the majority. The axis removes the need to label a side as progressive or conservative, but it did not make the estimate more accurate.

The [opinion-tools README](opinion-tools/README.en.md) explains the method, the data and the limits, with a runnable example.

## Research and integration references

The following pull requests document additional development work.

| Reference | Capability |
|---|---|
| [#5](https://github.com/neo6bs988-dev/Off-Thread/pull/5) | Robustness, ordered replay and performance measurements |
| [#6](https://github.com/neo6bs988-dev/Off-Thread/pull/6) | Cross-platform observation normalization |
| [#7](https://github.com/neo6bs988-dev/Off-Thread/pull/7) | Exact single-label sensitivity |
| [#8](https://github.com/neo6bs988-dev/Off-Thread/pull/8) | Impact-aware review prioritization |
| [#10](https://github.com/neo6bs988-dev/Off-Thread/pull/10) | Reciprocal-neighbor topic grouping |
| [#12](https://github.com/neo6bs988-dev/Off-Thread/pull/12) | Topic candidates and prefix coverage |
| [#14](https://github.com/neo6bs988-dev/Off-Thread/pull/14) | Evidence-gated topic descriptions |
| [#16](https://github.com/neo6bs988-dev/Off-Thread/pull/16) | Local embedding experiments |
| [#18](https://github.com/neo6bs988-dev/Off-Thread/pull/18) | Topic-share prediction |
| [#19](https://github.com/neo6bs988-dev/Off-Thread/pull/19) | Bounded conclusion stability |
| [#20](https://github.com/neo6bs988-dev/Off-Thread/pull/20) | Expanded review-policy evaluation |
| [#21](https://github.com/neo6bs988-dev/Off-Thread/pull/21) | Topic and stance comparison |
| [#22](https://github.com/neo6bs988-dev/Off-Thread/pull/22) | Interactive prediction and reversal lab |
| [#23](https://github.com/neo6bs988-dev/Off-Thread/pull/23) | Aggregate integration candidate |
| [#24](https://github.com/neo6bs988-dev/Off-Thread/pull/24) | Blind discussion exercises |
| [#25](https://github.com/neo6bs988-dev/Off-Thread/pull/25) | Stance evaluation against downstream outcomes |

A linked pull request establishes a reviewable development reference.

Check its current revision, merge status and verification evidence before relying on it.

Individual CI success does not establish combined integration correctness.

[View current pull requests](https://github.com/neo6bs988-dev/Off-Thread/pulls) ·
[View GitHub Actions](https://github.com/neo6bs988-dev/Off-Thread/actions)

---

# Run the demos

## Offline exercise

The simplest way to experience Off-Thread is the synthetic offline demonstration.

### 1. Clone the repository

```bash
git clone https://github.com/neo6bs988-dev/Off-Thread.git
cd Off-Thread
```

### 2. Open the exercise

Open the following file from the local checkout in Chrome:

```text
demo/index.html
```

The basic exercise requires no capture extension, external model, account or web server.

GitHub's file viewer displays the source code. Open the local HTML file to run the interaction.

### 3. Try the acceptance example

1. Read the first three comments.
2. Predict that nine comments support the proposal.
3. Reveal the actual count.
4. Confirm that six comments explicitly support it.
5. Compare the two orders at depth three.
6. Inspect the objection that moves into view.
7. Move the reading depth to twelve.
8. Confirm that both exposure distances reach zero.
9. Restore the original order.
10. Reset and make another prediction.

See the [demo guide](docs/DEMO.md).

## Platform capture prototypes

The repository also contains three standalone Chrome extension prototypes.

| Platform | Source | Investigation |
|---|---|---|
| YouTube | [Extension](youtube-capture-demo/) | Video context, comments and transcript-related information |
| Reddit | [Extension](reddit-capture-demo/) | Nested discussion structure and replies |
| Instagram | [Extension](instagram-capture-demo/) | Post context, slides and comments |

### Local setup

1. Review the extension README and manifest.
2. Use a separate browser test profile.
3. Open `chrome://extensions`.
4. Enable developer mode.
5. Select **Load unpacked**.
6. Select the relevant extension directory.
7. Use only authorized examples.

Review requested browser permissions before loading an extension.

The capture prototypes have independent platform-specific behavior and export formats.

Do not assume that a platform export is automatically compatible with every analysis branch.

For security and data handling, see [SECURITY.md](SECURITY.md).

---

# How It Works

## 1. Define the proposition

Stance is relative to a specific target.

Consider the following statement:

> I hate how much time I spend on my phone, but the school should not decide what I do during lunch.

The emotional language is negative.

The position on a smartphone ban is opposition.

A sentiment classifier alone may fail to capture this distinction.

Off-Thread treats the target proposition as part of the interpretation problem.

## 2. Preserve ambiguity

The analytical representation distinguishes four categories.

| Category | Meaning | Demo representation |
|---|---|---|
| Support | Explicit support for the target | `1` |
| Oppose | Explicit opposition to the target | `-1` |
| Neutral | A resolved neutral position | `0` |
| Unresolved | Insufficient information for a reliable judgment | `null` |

A question, quotation, sarcastic statement or reply without sufficient context may remain unresolved.

Missing annotations, invalid predictions and intentional abstention must remain distinguishable at their respective boundaries.

### Why the denominator matters

For the demonstration discussion:

- Support = 6
- Oppose = 3
- Neutral = 1
- Unresolved = 2

Support among all observations:

$$
P_{\mathrm{all}}=\frac{6}{12}=50\%
$$

Support among resolved observations:

$$
P_{\mathrm{resolved}}=\frac{6}{10}=60\%
$$

If unresolved observations could ultimately be assigned either supporting or non-supporting positions, the conditional support range is:

$$
\frac{6}{12}\leq P_{\mathrm{support}}\leq\frac{8}{12}
$$

This gives a range from 50.00% to 66.67%.

It is a deterministic range conditional on the remaining labels.

It is not a statistical confidence interval.

## 3. Separate the dimensions of a discussion

A comment can express several different properties simultaneously.

Our research considers the following dimensions.

| Dimension | Question |
|---|---|
| Stance | Does the comment support the target proposition? |
| Emotional intensity | How strongly is emotion expressed? |
| Aggressiveness | Does the comment contain hostile language? |
| Evidence presentation | Does the comment provide a reason or supporting material? |
| Topic relevance | How closely does it address the discussion? |
| Semantic novelty | Does it introduce a distinct consideration? |
| Context dependency | Does interpretation depend on another comment? |
| Predictive uncertainty | How reliable is the estimated interpretation? |
| Exposure sensitivity | How much does the judgment affect the measured outcome? |

These dimensions require separate definitions and evaluation.

Evidence presentation does not establish factual truth.

Semantic similarity does not guarantee agreement.

A popular comment does not necessarily represent the most common position.

## 4. Measure exposure distortion

Let:

| Symbol | Meaning |
|---|---|
| $N$ | Total number of observations |
| $k$ | Number of comments encountered |
| $C$ | Analytical categories |
| $N_c$ | Total number of observations in category $c$ |
| $n_c(k)$ | Number in category $c$ within the first $k$ observations |

The full observed distribution is:

$$
P_N(c)=\frac{N_c}{N}
$$

The distribution encountered at depth $k$ is:

$$
P_k(c)=\frac{n_c(k)}{k}
$$

We measure the difference using total variation distance.

$$
D_{\mathrm{TV}}(P_k,P_N)
=
\frac{1}{2}\sum_{c\in C}|P_k(c)-P_N(c)|
$$

### Interpretation

| TVD | Meaning |
|---:|---|
| 0 | The category distributions match exactly. |
| Close to 0 | Early exposure closely approximates the observed distribution. |
| Larger values | Early exposure differs more substantially from the observed distribution. |
| 1 | The compared distributions have disjoint support. |

For a prefix of the same nonempty discussion, the maximum attainable value also depends on the discussion composition and reading depth.

### Fully observed discussion

When every observation has been encountered:

$$
D_{\mathrm{TV}}(P_N,P_N)=0
$$

Any valid permutation of the same discussion must satisfy this invariant.

## 5. Replay the discussion

Off-Thread's deterministic greedy ranking attempts to approximate the complete observed distribution at successive reading depths.

At position $k$, define the category deficit:

$$
\Delta_c(k)=kP_N(c)-n_c(k-1)
$$

Select an available category with the greatest deficit:

$$
c_k^*=\arg\max_{c\in C_{\mathrm{available}}}\Delta_c(k)
$$

Then select the next unused observation from that category.

An equivalent integer comparison is:

$$
kN_c-Nn_c(k-1)
$$

This avoids unnecessary floating-point comparisons during category selection.

### Ranking invariants

- Every original logical comment appears exactly once.
- No observation is fabricated.
- No observation is removed.
- Original text remains unchanged.
- Relative order inside each category is preserved.
- Ties follow a documented deterministic category order.

The demonstration category order is:

```text
Support → Oppose → Neutral → Unresolved
```

The algorithm optimizes a specific exposure objective.

It does not establish which comments are true, useful, morally preferable or deserving of greater attention.

---

# Architecture

Off-Thread is organized around separable observation, interpretation, measurement and interaction responsibilities.

## From capture to analysis

```mermaid
flowchart TD
    A["YouTube"] --> D["Platform adapters"]
    B["Reddit"] --> D
    C["Instagram"] --> D

    D --> E["Canonical observation"]
    E --> F["Validation and provenance"]

    F --> G["Target definition"]
    G --> H["Human annotation"]
    G --> I["Model interpretation"]

    H --> J["Validated interpretation"]
    I --> J

    J --> K["Distribution engine"]
    J --> L["Semantic analysis"]
    J --> M["Reliability analysis"]

    K --> N["Exposure comparison"]
    L --> N
    M --> N

    N --> O["Interactive experience"]
```

This is the intended system architecture. The basic offline demonstration uses a smaller deterministic path.

## Current implementation

The main offline exercise follows this path.

```mermaid
flowchart TD
    A["Synthetic discussion"] --> B["Manual category assignments"]
    B --> C["Replay engine"]

    C --> D["Original distribution"]
    C --> E["Greedy alternative order"]

    D --> F["Exposure measurement"]
    E --> F

    G["Student prediction"] --> H["Reveal and comparison"]
    F --> H

    H --> I["Explore and reset"]
```

The demonstration uses manually assigned category labels.

Its mathematical engine can run without external inference.

## Responsibility boundaries

| Layer | Responsibility | Important invariant |
|---|---|---|
| Acquisition | Observe permitted source material | Preserve source provenance |
| Normalization | Convert platform-specific structures | Preserve identity and order |
| Validation | Reject inconsistent inputs | Prevent silent data corruption |
| Interpretation | Associate judgments with a target | Preserve evidence and uncertainty |
| Representation | Encode analytical dimensions | Preserve definition and version |
| Measurement | Compute distributions and metrics | Use explicit denominators |
| Ranking | Generate alternative exposure orders | Preserve comment membership |
| Reliability | Evaluate sensitivity and stability | Separate simulation from evidence |
| Evaluation | Compare methods independently | Prevent answer leakage |
| Presentation | Support prediction and exploration | Prevent premature disclosure |

## Observation and interpretation

One observation may receive multiple independent interpretations over time.

```mermaid
flowchart TD
    A["Original observation"] --> B["Immutable observation record"]

    B --> C["Human annotation"]
    B --> D["Rule-based prediction"]
    B --> E["Model prediction"]

    C --> F["Interpretation comparison"]
    D --> F
    E --> F

    F --> G["Reviewed judgment"]
    G --> H["Versioned evaluation"]
```

The original observation should remain recoverable.

A model prediction must not overwrite independently reviewed evidence.

An experimental correction must remain distinguishable from an actual human judgment.

## Proposed interchange contract

The capture extensions use platform-specific records.

The following synthetic record illustrates an interchange proposal for a single observed comment.

```json
{
  "schema_version": "proposal-1",
  "discussion_id": "lunch-01",
  "source": "synthetic",
  "coverage": "complete_fixture",
  "target": "Ban smartphone use during lunch",
  "comment_id": "c04",
  "parent_id": null,
  "original_position": 4,
  "text": "I oppose the ban because my family may need to reach me.",
  "label": "oppose",
  "evidence_span": "I oppose the ban",
  "label_version": "fixture-1"
}
```

The proposed interchange representation is distinct from the current minimal `ot-demo-1` input and platform-specific export schemas.

An adapter must explicitly reconcile them.

| Boundary | Required behavior | Example failure |
|---|---|---|
| Import | Preserve original positions and identities. | Two different comments collapse into one. |
| Normalization | Preserve missing and unavailable information. | An absent score becomes zero. |
| Interpretation | Bind labels to the correct target. | Agreement with a reply becomes support for the proposition. |
| Measurement | Preserve sample membership. | One path removes unresolved observations. |
| Ranking | Return a valid permutation. | An observation appears twice. |
| Presentation | Hide results before prediction. | A previous answer appears in a new exercise. |

See [Data contract](docs/CONTRACT.md) and [First integration](docs/FIRST_INTEGRATION.md).

## Computational complexity

Let $N$ represent the number of observations and $C$ the number of categories.

| Operation | Expected complexity under stated assumptions |
|---|---|
| Category counting | $O(N)$ |
| Distribution calculation | $O(N+C)$ |
| Greedy ranking with category queues | $O(NC)$ |
| Greedy ranking with four fixed categories | $O(N)$ |
| Single-depth TVD from precomputed counts | $O(C)$ |
| Full prefix series with fixed categories | $O(N)$ |
| Complete logical permutation enumeration | Combinatorial |
| Exhaustive composition evaluation | Research-only workload |

Complexity depends on the actual implementation, data structures and output requirements.

An implementation that repeatedly copies arrays or rescans complete discussions may have different costs.

Text processing, external inference and rendering require separate measurements.

---

# Intelligence and Reliability

Off-Thread's research investigates how interpretation quality affects downstream conclusions.

The central engineering principle is that analytical reliability should be visible to the user.

## 1. Label sensitivity

A single classification can influence the interpretation of an entire discussion.

Let $y$ be the ordered category assignments.

Let $M(y,k)$ be an analytical metric at reading depth $k$.

Let $y^{i\rightarrow c}$ represent the assignment obtained by changing observation $i$ to category $c$.

Define single-label sensitivity:

$$
S_i(k)=
\max_{c\neq y_i}
|M(y^{i\rightarrow c},k)-M(y,k)|
$$

This measures the greatest possible change to the selected metric caused by one permitted relabeling of observation $i$.

It does not estimate the probability that the original label is incorrect.

[Implementation reference — PR #7](https://github.com/neo6bs988-dev/Off-Thread/pull/7)

## 2. Impact-aware human review

Suppose an educator has enough time to inspect only a small number of comments.

Which comments deserve attention first?

A highly uncertain comment may have almost no influence on a particular aggregate result.

Another comment may have a more confident prediction but a much larger potential effect on the analysis.

For a supplied category probability distribution, define the expected absolute metric change:

$$
R_i(k)=
\sum_{c\in C}
p_i(c)
|M(y^{i\rightarrow c},k)-M(y,k)|
$$

The score combines supplied probability assumptions with the downstream consequences of a changed judgment.

It provides a candidate review priority.

Its usefulness must be evaluated against simpler alternatives.

```mermaid
flowchart TD
    A["Current judgments"] --> C["Metric sensitivity"]
    B["Supplied probabilities"] --> D["Prediction uncertainty"]

    C --> E["Expected metric change"]
    D --> E

    E --> F["Review priority"]
    F --> G["Human verification"]
    G --> H["Recomputed analysis"]

    H --> I["Measured review benefit"]
```

Expected absolute metric change does not guarantee expected error reduction.

Multiple corrections can interact, cancel or temporarily increase aggregate error.

[Implementation reference — PR #8](https://github.com/neo6bs988-dev/Off-Thread/pull/8)

## 3. Conclusion stability

Suppose the alternative presentation appears more representative under the current category assignments.

How many judgments must change before that advantage disappears?

Define the improvement:

$$
G(y,k)=D_{\mathrm{original}}(y,k)-D_{\mathrm{alternative}}(y,k)
$$

| Improvement | Interpretation |
|---:|---|
| Positive | Lower distortion under the alternative order |
| Zero | Equal distortion |
| Negative | Lower distortion under the original order |

For a positive initial improvement, define the minimum number of permitted category changes needed to remove the advantage:

$$
r_{\mathrm{loss}}
=
\min_{y':G(y',k)\leq0}
d_H(y,y')
$$

Strict reversal is a separate condition:

$$
r_{\mathrm{reverse}}
=
\min_{y':G(y',k)<0}
d_H(y,y')
$$

Here, $d_H$ counts the number of differing category assignments.

The calculation depends on:

- Eligible observations.
- Permitted label changes.
- Chosen reading depth.
- Fixed or reoptimized ranking policies.
- Available computational budget.

A bounded search must distinguish a verified minimum from the absence of a discovered counterexample within its budget.

[Implementation reference — PR #19](https://github.com/neo6bs988-dev/Off-Thread/pull/19)

## 4. Semantic coverage

A discussion can contain multiple arguments supporting the same position.

Two comments may share a stance while expressing entirely different concerns.

For example:

| Comment | Stance | Possible topic |
|---|---|---|
| Students should talk to each other at lunch. | Support | Social interaction |
| A screen break would help students focus. | Support | Attention |
| My family may need to contact me. | Oppose | Emergency communication |
| Lunch should be personal time. | Oppose | Student autonomy |

Stance diversity and topic diversity are different objectives.

Our research investigates:

- Topic discovery.
- Semantic similarity.
- Topic coverage within a prefix.
- Repeated argument detection.
- Evidence-supported topic descriptions.
- Comparison between stance and topic exposure.

A semantic representation is useful only when its behavior can be evaluated against meaningful examples.

Relevant development references include [#10](https://github.com/neo6bs988-dev/Off-Thread/pull/10), [#12](https://github.com/neo6bs988-dev/Off-Thread/pull/12), [#14](https://github.com/neo6bs988-dev/Off-Thread/pull/14), [#16](https://github.com/neo6bs988-dev/Off-Thread/pull/16) and [#21](https://github.com/neo6bs988-dev/Off-Thread/pull/21).

## 5. A future multidimensional representation

A possible interpretable representation of an observation is:

$$
x_i=[s_i,e_i,a_i,r_i,t_i,n_i,u_i]
$$

| Symbol | Candidate interpretation |
|---|---|
| $s_i$ | Target-conditioned stance |
| $e_i$ | Emotional intensity |
| $a_i$ | Aggressiveness |
| $r_i$ | Evidence presentation |
| $t_i$ | Topic relevance |
| $n_i$ | Semantic novelty |
| $u_i$ | Predictive uncertainty |

These features may be complemented by independently versioned semantic embeddings.

Each feature requires its own definition, measurement procedure and validation strategy.

Combining unvalidated dimensions into a single score can create a misleading appearance of precision.

## 6. Future multi-objective ranking

Different presentation policies may prioritize different properties.

A candidate research objective is:

$$
J(\pi)=
\alpha D_{\mathrm{exposure}}
+\beta D_{\mathrm{semantic}}
+\gamma D_{\mathrm{uncertainty}}
+\delta D_{\mathrm{disruption}}
$$

Possible components include:

- Distributional exposure error.
- Missing semantic coverage.
- Exposure to unsupported interpretations.
- Departure from the original ordering.

The objectives, units, normalization and weights require explicit definitions.

This formulation is a research direction.

The current deterministic greedy benchmark evaluates its own specific distributional objective.

---

# Benchmarks

## Benchmark overview

The ranking experiments investigate a narrowly defined computational question.

> Given a fixed category composition, how closely can a single sequential ordering approximate the complete observed distribution at each reading depth?

The experiments use synthetic category assignments.

They isolate ranking behavior from the separate problem of classifying natural language.

| Experiment | Purpose |
|---|---|
| Complete permutation benchmark | Compare the demonstration order against all distinct category sequences. |
| Composition benchmark | Evaluate every four-category composition of twelve observations. |
| Path optimization | Compare greedy ranking with a globally optimized reading path. |
| Counterexample analysis | Identify cases where the proposed ranking performs worse. |
| Review-policy evaluation | Investigate downstream consequences of classification review. |

## Experiment 01 — Complete permutation benchmark

The demonstration composition is:

| Category | Count |
|---|---:|
| Support | 6 |
| Oppose | 3 |
| Neutral | 1 |
| Unresolved | 2 |

The number of distinct category sequences is:

$$
\frac{12!}{6!3!1!2!}=55{,}440
$$

The uniform random baseline represents the expected distance over category sequences.

### Exposure TVD by reading depth

Lower is better for this objective.

| Comments read | Original | Uniform random | Greedy |
|---:|---:|---:|---:|
| 3 | 50.00% | 36.25% | **25.00%** |
| 5 | 21.67% | 24.10% | **13.33%** |
| 10 | 10.00% | 8.66% | **5.00%** |
| 12 | 0.00% | 0.00% | 0.00% |

The original order is a specific demonstration sequence.

Its performance relative to random ordering varies by depth.

At depth five, the original order performs better than the uniform random expectation.

At depth ten, it performs worse.

This is why comparisons should examine the reading path rather than selecting one favorable depth.

## Experiment 02 — Exhaustive composition benchmark

Consider all four-category compositions of twelve observations.

$$
n_1+n_2+n_3+n_4=12
$$

All counts are nonnegative integers.

The number of compositions is:

$$
\binom{15}{3}=455
$$

Evaluate reading depths from one through eleven.

The final depth is excluded because every complete permutation has zero distance.

$$
455\times11=5{,}005
$$

### Results

| Method | Mean TVD |
|---|---:|
| Uniform random ordering | 20.463% |
| **Off-Thread greedy ranking** | **12.273%** |
| Depth-specific lower bound | 12.238% |

| Measurement | Result |
|---|---:|
| Exact comparisons | 5,005 |
| Greedy matches to depth-specific optimum | 4,939 |
| Nonmatching comparisons | 66 |
| Exact-optimum match rate | **98.68%** |
| Relative mean reduction against random | **40.0%** |

The relative reduction is computed as:

$$
\frac{20.463-12.273}{20.463}\times100\approx40.0\%
$$

### Interpretation

Each composition-depth pair contributes equally to this aggregate.

Real online discussions have different lengths, category compositions and exposure patterns.

The benchmark describes performance across the defined synthetic space.

It does not estimate the frequency of real-world discussion types.

## Experiment 03 — Optimize a complete reading path

A depth-specific optimum can select a different best prefix independently at each depth.

A single ranking must satisfy a stronger consistency requirement.

The prefix at depth $k$ must be contained within the prefix at depth $k+1$.

We therefore distinguish:

- The best attainable distribution at each independent depth.
- The best complete sequence under an aggregate path objective.
- The sequence produced by greedy ranking.

For an ordering $\pi$, a path objective can be written as:

$$
J(\pi)=\sum_{k=1}^{N-1}D_{\mathrm{TV}}(P_k^\pi,P_N)
$$

The experimental dynamic programming approach optimizes the complete path for the evaluated small compositions.

### Results

| Method | Mean TVD | Matches to depth-specific optimum |
|---|---:|---:|
| Greedy | 12.2729% | 4,939 / 5,005 |
| Experimental DP | 12.2491% | 4,969 / 5,005 |
| Depth-specific lower bound | 12.2377% | By construction |

The dynamic programming result improves the aggregate path objective.

It can still perform worse than greedy ranking at an individual depth.

The relationship between the methods illustrates a trade-off between computational simplicity and global optimization.

The greedy approach remains suitable for the lightweight deterministic demonstration.

## Experiment 04 — Where the algorithm fails

A useful algorithm should have documented counterexamples.

Consider the following complete category counts:

$$
(1,1,3,3)
$$

At reading depth five, a possible original prefix has counts:

$$
(1,0,2,2)
$$

The greedy procedure produces:

$$
(1,1,2,1)
$$

| Ordering | TVD at depth five |
|---|---:|
| Original | **12.50%** |
| Greedy | 17.50% |

The original order is better in this case.

The greedy prefix overexposes the two smaller categories.

This counterexample establishes that the proposed ranking does not universally improve every possible original ordering.

## Experiment 05 — Human review prioritization

An initial synthetic review experiment compares:

- Original observed order.
- Seeded random review.
- Lowest current-label probability.
- Maximum single-label sensitivity.
- Expected absolute metric impact.

The initial protocol contains twelve synthetic scenarios.

### Historical synthetic results

Mean residual exposure-metric error after simulated human correction:

| Policy | One review | Two reviews |
|---|---:|---:|
| Seeded random | 0.27615 | 0.19813 |
| Uncertainty | 0.23264 | 0.02778 |
| Maximum sensitivity | **0.09028** | 0.08333 |
| Expected impact | 0.12500 | **0.01389** |

The expected-impact policy achieved the lowest mean residual error in the reported two-review comparison.

However, against uncertainty-based review, it produced:

| Strict wins | Ties | Losses |
|---:|---:|---:|
| 1 | 11 | 0 |

The difference in the aggregate mean was driven by a small part of the evaluation.

The result does not establish broad superiority.

The initial experiment uses supplied synthetic probabilities rather than predictions from a trained classifier.

See [PR #8](https://github.com/neo6bs988-dev/Off-Thread/pull/8) for the initial implementation and [PR #20](https://github.com/neo6bs988-dev/Off-Thread/pull/20) for expanded evaluation work.

## What these benchmarks establish

| Claim | Evidence status |
|---|---|
| Exposure TVD can be calculated deterministically. | Supported by implementation and tests |
| Greedy ranking can reduce mean synthetic exposure distance. | Supported within the defined benchmark |
| Greedy ranking always improves the original order. | False |
| Greedy ranking always reaches the depth-specific optimum. | False |
| Dynamic programming can improve the aggregate synthetic path objective. | Supported within the defined experiment |
| Impact-aware review can improve selected synthetic outcomes. | Supported on selected scenarios |
| Impact-aware review always outperforms uncertainty sampling. | Unsupported |
| The system accurately classifies arbitrary real-world discussions. | Requires independent evaluation |
| The exercise improves student media literacy. | Requires user evaluation |
| The exercise or a captured discussion measures general population opinion. | Outside the supported interpretation |
| [opinion-tools](#opinion-tools) can estimate US opinion from community posts. | Experimental, with a mean error of 15.1 percentage points on 179 issues and 95% ranges that always include 50% |

---

# Reproduce

## Requirements

| Component | Requirement |
|---|---|
| Offline exercise | Modern supported browser |
| JavaScript verification | Node.js with the built-in test runner |
| Ranking reference | Python 3 |
| Cross-language comparison | Node.js and Python 3 |
| External AI service | Not required for the basic offline exercise |
| Real social media account | Not required for the synthetic exercise |

Use the repository's current CI configuration and testing documentation for the supported verification environment.

## Check the repository

```bash
git rev-parse HEAD
git status --short
```

Record the revision before reporting a result.

## Verify the offline exercise

```bash
node --test demo/engine.test.js
```

## Verify collaboration tooling

```bash
node --test tools/team-check.test.js
```

## Verify repository integrity

```bash
node tools/integrity.js
```

## Run the mathematical benchmark

```bash
python -B benchmarks/ranking/benchmark.py
```

On environments where Python 3 is exposed as `python3`:

```bash
python3 -B benchmarks/ranking/benchmark.py
```

The benchmark calculates the synthetic composition comparisons, greedy results, depth-specific bounds and dynamic programming results.

## Compare JavaScript with the Python reference

```bash
python -B benchmarks/ranking/compare.py
```

The comparison checks the JavaScript replay implementation against the Python reference over the defined synthetic composition cases.

## Run the repository's JavaScript test discovery

```bash
node --test
```

For routine development, run the directly affected checks first.

Use broader verification when appropriate for integration and release.

## Expected demonstration invariants

| Invariant | Expected value |
|---|---:|
| Total observations | 12 |
| Support | 6 |
| Oppose | 3 |
| Neutral | 1 |
| Unresolved | 2 |
| Resolved denominator | 10 |
| Support among all | 50% |
| Support among resolved | 60% |
| Conditional support range | 50.00%–66.67% |
| Original TVD at depth three | 50% |
| Greedy TVD at depth three | 25% |
| Full-depth original TVD | 0 |
| Full-depth alternative TVD | 0 |

## Reproducibility checklist

When reporting a new experiment, preserve:

- Repository commit.
- Runtime environment.
- Dataset version.
- Annotation version.
- Algorithm configuration.
- Random seed when applicable.
- Primary metric.
- Baseline.
- Exact execution command.
- Observed result.
- Known limitations.

For additional guidance, see [TESTING.md](docs/TESTING.md).

---

# AI and Evaluation Roadmap

Off-Thread's AI research aims to extend the deterministic analytical foundation with evidence-aware language understanding.

The performance of a model should be evaluated at two levels:

1. How accurately it interprets individual observations.
2. How its errors affect the downstream analytical conclusions.

A classifier with higher aggregate accuracy can still produce more consequential errors for a particular discussion.

This motivates downstream evaluation alongside standard classification metrics.

## Proposed AI pipeline

```mermaid
flowchart TD
    A["Validated observations"] --> B["Target and context"]

    B --> C["Deterministic baseline"]
    B --> D["Statistical classifier"]
    B --> E["Language model"]

    C --> F["Prediction validation"]
    D --> F
    E --> F

    F --> G["Calibration and abstention"]
    G --> H["Evidence review"]
    H --> I["Downstream evaluation"]

    I --> J["Error analysis"]
    J --> K["Reviewed examples"]
    K --> L["Controlled improvement"]
```

## Candidate model progression

| Stage | Candidate | Research question |
|---|---|---|
| 0 | Deterministic rules | What can explicit linguistic patterns resolve? |
| 1 | TF-IDF and linear classifier | How competitive is a lightweight supervised baseline? |
| 2 | Sentence embeddings | Does semantic representation improve transfer? |
| 3 | Transformer classification | Does contextual understanding resolve difficult examples? |
| 4 | Natural language inference | Can a target-conditioned formulation improve stance detection? |
| 5 | Calibrated ensemble | Can combined predictions improve reliability? |
| 6 | Controlled fine-tuning | Does task-specific training justify its cost? |

A more complex model must demonstrate a meaningful advantage over a simpler alternative.

## Evaluation priorities

| Area | Candidate measurements |
|---|---|
| Classification | Macro F1, precision, recall |
| Probability quality | Brier score, reliability diagrams |
| Abstention | Coverage and selective risk |
| Generalization | Topic, platform and temporal holdouts |
| Exposure | Original TVD error and ranking comparison error |
| Reliability | Sensitivity and conclusion stability |
| Human review | Review yield and residual metric error |
| Efficiency | Latency, memory, throughput and inference cost |
| Product experience | Completion, comprehension and interaction success |

## Dataset engineering

Future evaluation should distinguish:

- Synthetic regression fixtures.
- Human-reviewed discussion data.
- Training examples.
- Development examples.
- Independent evaluation examples.
- Model-generated predictions.
- Experimental corrections.
- Approved public research artifacts.

Discussion-level separation is important because closely related comments can share language, context and repeated arguments.

Relevant evaluation splits include:

- Discussion-level holdout.
- Topic-level holdout.
- Platform-level holdout.
- Temporal holdout.
- Duplicate and near-duplicate controls.

## Baselines and ablations

A candidate method should be evaluated against relevant alternatives.

Possible comparisons include:

| Experiment | Purpose |
|---|---|
| Rules vs. supervised classifier | Establish the value of learned behavior. |
| Lexical vs. semantic representations | Measure the contribution of semantic information. |
| With vs. without parent context | Measure the value of conversation structure. |
| With vs. without calibration | Evaluate probability quality. |
| Uncertainty vs. impact-aware review | Measure the value of downstream sensitivity. |
| Stance-only vs. topic-aware ranking | Examine the contribution of semantic coverage. |
| Fixed vs. reoptimized ranking | Separate interpretation changes from policy changes. |

## Technology selection

| Technology | Adoption criterion |
|---|---|
| Embeddings | A measurable improvement in semantic comparison or generalization |
| Retrieval | An identifiable need for external evidence |
| Vector search | A demonstrated retrieval or scale requirement |
| Deep learning | A measured limitation of simpler models |
| Fine-tuning | Approved data, reliable labels and independent evaluation |
| Reinforcement learning | A valid sequential decision problem with measurable reward |
| Multi-agent systems | A demonstrated improvement in capability or verification |

Technical complexity requires evidence of practical value.

---

# Beyond a Single Thread

The longer-term research direction is to investigate exposure across different discussions, platforms and conditions.

## Cross-platform analysis

YouTube, Instagram and Reddit expose different structures and metadata.

| Dimension | YouTube | Instagram | Reddit |
|---|---|---|---|
| Discussion context | Video | Post or carousel | Submission |
| Interaction structure | Comments and replies | Comments and replies | Nested threads |
| Engagement signals | Platform-specific likes | Platform-specific likes | Scores |
| Context completeness | Capture-dependent | Capture-dependent | Capture-dependent |
| Observation order | Capture-dependent | Capture-dependent | Capture-dependent |

These differences must be preserved during normalization.

An observed position is not automatically a publication timestamp.

A comment score is not automatically comparable to a like count.

An unavailable parent should not be reconstructed without evidence.

## Semantic geometry

Future research may investigate how discussions are distributed across multiple semantic dimensions.

Potential visualizations include:

- Stance distributions.
- Topic clusters.
- Semantic diversity maps.
- Argument overlap.
- Exposure trajectories.
- Uncertainty regions.
- Conversation relationships.
- Counterfactual ranking comparisons.

These representations require validation against meaningful human-reviewed examples.

A visually separated cluster does not independently establish a real social group.

## Generalization

A useful interpretation system should be evaluated on discussions it has not previously encountered.

Our intended evaluation distinguishes:

- New comments on familiar topics.
- Entirely unseen discussions.
- Unfamiliar propositions.
- New linguistic expressions.
- Different platforms.
- Missing conversational context.
- Ambiguous or sarcastic language.

When the available evidence is insufficient, the system should preserve uncertainty.

---

# Student and Community Impact

## For students

Students can investigate how quickly they form an impression from limited information.

The exercise encourages them to ask:

- How many comments have I actually read?
- Which perspectives have I encountered?
- Which arguments have I missed?
- Am I confusing visibility with agreement?
- Would I reach the same conclusion under another order?

## For educators

Off-Thread can support classroom activities involving:

- Media literacy.
- Statistical reasoning.
- Sampling and selection.
- Algorithmic decision-making.
- Responsible AI.
- Critical reading.
- Digital citizenship.

A teacher can use the same synthetic discussion to compare student predictions and discuss the limitations of the result.

## For student councils

Student representatives may encounter concentrated feedback from a small group of highly visible participants.

Off-Thread can illustrate why the most visible responses should not automatically be treated as representative of the entire student body.

## For communities

A discussion can contain substantial diversity even when its first few visible responses appear homogeneous.

Exposure analysis provides one way to examine that difference.

## Measuring educational impact

Our proposed educational evaluation uses a transfer task.

```mermaid
flowchart TD
    A["Unfamiliar discussion"] --> B["Initial prediction"]
    B --> C["Exposure exercise"]
    C --> D["Reflection"]

    D --> E["New discussion"]
    E --> F["Independent prediction"]
    F --> G["Transfer evaluation"]

    B --> H["Baseline measurement"]
    H --> G
```

Potential outcome measures include:

- Absolute prediction error.
- Recognition of incomplete samples.
- Ability to identify missing perspectives.
- Appropriate expressions of uncertainty.
- Transfer to unfamiliar discussions.
- Task completion and comprehension.

A stronger study would include an appropriate comparison group and predefined evaluation criteria.

These educational outcomes require actual participant evidence.

---

# Responsible Design

Off-Thread investigates the interpretation of observed discussions.

It is not designed to determine which political, social or personal opinions deserve visibility.

## Interpretation boundaries

| Observation | Unsupported inference |
|---|---|
| Six of twelve comments support a proposal. | Half of the school supports the proposal. |
| A comment has many likes. | The comment is factually correct. |
| Two comments share similar language. | Their authors necessarily agree. |
| A model reports high confidence. | The prediction is guaranteed to be correct. |
| Exposure TVD decreases. | Every reader will become better informed. |
| A conclusion survives two simulated changes. | The conclusion has a statistical confidence guarantee. |
| A synthetic benchmark improves. | Real-world deployment performance is proven. |

## Privacy principles

- Use synthetic examples for public demonstrations.
- Keep private platform captures outside version control.
- Minimize retained identifying information.
- Preserve relevant data provenance.
- Avoid unnecessary external transmission.
- Review platform permissions before collection.
- Separate observation access from training and publication rights.
- Avoid publishing raw participant data.

## AI safety principles

Imported comments and external documents are untrusted content.

They must not independently authorize actions, change tool permissions or execute instructions.

Model-generated interpretations require validation before downstream use.

The system should preserve the ability to:

- Inspect source evidence.
- Identify uncertainty.
- Correct a judgment.
- Recover the original observation.
- Reproduce the analysis.
- Understand the limits of the result.

See [SECURITY.md](SECURITY.md) and [Data handling](docs/DATA_HANDLING.md).

---

# Roadmap

The roadmap is organized by user value and verification dependencies.

## Phase 1 — Deterministic foundation

- [x] Synthetic discussion exercise.
- [x] Prediction and reveal.
- [x] Distribution measurement.
- [x] Exposure TVD.
- [x] Greedy alternative presentation.
- [x] Reading-depth comparison.
- [x] Mathematical reference evaluation.
- [x] Platform capture prototypes.

## Phase 2 — Integration and reliability

Development and integration candidates include:

- Cross-platform normalization.
- Evidence-aware annotation.
- Shared observation validation.
- Single-label sensitivity.
- Impact-aware review.
- Conclusion stability.
- Cross-platform consistency testing.
- Independent mathematical verification.

## Phase 3 — Semantic and machine intelligence

- Target-conditioned stance evaluation.
- Topic discovery and representation.
- Semantic coverage measurement.
- Human-reviewed dataset development.
- Prediction calibration.
- Selective prediction.
- Cross-topic and cross-platform evaluation.

## Phase 4 — Interactive analytical experience

- Multiple blind discussion exercises.
- Topic and stance comparison.
- Interactive evidence inspection.
- Human correction and recomputation.
- Conclusion reversal demonstrations.
- Alternative exposure controls.
- Accessible visual comparisons.
- Mobile interaction refinement.

## Phase 5 — Independent validation

- Controlled user evaluation.
- Unseen-discussion transfer tasks.
- Independent baseline comparisons.
- Performance and memory measurements.
- Reproducibility from a clean checkout.
- Privacy and security review.
- Final demonstration and release preparation.

The roadmap reflects intended capabilities.

Current availability must be verified against the relevant repository revision.

---

# Engineering and Reproducibility

Off-Thread is developed by a four-person team working across AI interpretation, mathematical analysis, data acquisition and product experience.

Our development process is designed to preserve independent progress while maintaining a coherent integrated system.

## Working agreement for contributors and AI coding tools

Before making changes:

1. Read the applicable repository instructions.
2. Confirm the current branch and commit.
3. Inspect existing work and open pull requests.
4. Identify affected files and ownership.
5. Define an observable outcome.
6. Establish relevant acceptance criteria.
7. Preserve unrelated changes.

During implementation:

- Reuse verified components.
- Maintain explicit interfaces.
- Preserve source identity and evidence.
- Keep experimental changes isolated.
- Avoid unnecessary dependencies.
- Test relevant failure cases.
- Keep computational cost predictable.

After implementation:

- Review the effective diff.
- Run directly relevant verification.
- Report skipped checks.
- Confirm documentation accuracy.
- Record remaining risks.
- Preserve a rollback path.
- Verify authorized GitHub operations.

## Engineering harness

```mermaid
flowchart TD
    A["Product objective"] --> B["Repository and evidence review"]
    B --> C["Contract and acceptance criteria"]
    C --> D["Focused implementation"]
    D --> E["Targeted verification"]

    E --> F{"Requirements satisfied?"}
    F -->|No| G["Failure analysis"]
    G --> D

    F -->|Yes| H["Security and diff review"]
    H --> I["Pull request"]
    I --> J["CI and independent review"]
    J --> K["Controlled integration"]

    K --> L["Verified user experience"]
    L --> M["Failure and feedback records"]
    M --> C
```

## Team responsibilities

| Area | Primary responsibility |
|---|---|
| Architecture and AI integration | System boundaries, interpretation, evidence and evaluation |
| Algorithms and research | Mathematical objectives, ranking and experimental methods |
| Platform and data engineering | Acquisition, normalization, provenance and data quality |
| Product and interaction | Prediction, visualization, accessibility and demonstration |

Actual assignments are maintained through the team's current coordination process.

## Development and verification

We use change-aware verification.

| Change | Relevant verification |
|---|---|
| Data adapter | Schema and normalization tests |
| Shared interface | Producer and consumer compatibility |
| Mathematical engine | Independent expected values and regression checks |
| Classification model | Fixed evaluation data and downstream comparisons |
| Ranking | Distribution, order and counterexample checks |
| User interface | Relevant browser interactions |
| Security boundary | Safe rejection and privacy checks |
| Release | Complete required integration verification |

Repository-wide verification remains important for integration and release.

Routine development should avoid repeating unrelated expensive checks.

## Evidence standards

| Status | Meaning |
|---|---|
| VERIFIED | Supported by relevant direct evidence |
| IMPLEMENTED | Code exists |
| PASS | A specified verification succeeded |
| FAIL | A specified verification failed |
| PARTIAL | A subset of the relevant scope was verified |
| NOT_TESTED | Verification was not performed |
| BLOCKED | A specific prerequisite is missing |
| EXPERIMENTAL | A research capability is under evaluation |
| PLANNED | A proposed future capability |

Local implementation, successful CI, merged code and release readiness are separate states.

## AI-assisted development

We use AI-assisted engineering for research, software implementation, debugging, mathematical exploration, testing and documentation.

Relevant external engineering references include [ECC](https://github.com/affaan-m/ECC).

Practices are selected according to the task:

- Context-efficient development.
- Reusable engineering skills.
- Evaluation-first implementation.
- Focused verification loops.
- Independent review.
- Module regression checks.
- Failure-driven improvement.
- Security-aware automation.

External tools, hooks, dependencies and agent configurations require appropriate review before installation or execution.

## Repository documentation

| Document | Purpose |
|---|---|
| [AGENTS.md](AGENTS.md) | Instructions for AI-assisted engineering |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Collaboration and pull request workflow |
| [SECURITY.md](SECURITY.md) | Security and responsible disclosure |
| [Engineering handbook](docs/README.md) | Documentation entry point |
| [AI engineering](docs/AI_ENGINEERING.md) | AI, ML, research and verification practices |
| [Architecture](docs/ARCHITECTURE.md) | System responsibilities and dependencies |
| [Contracts](docs/CONTRACT.md) | Data and integration semantics |
| [Data handling](docs/DATA_HANDLING.md) | Privacy and data lifecycle |
| [Demo guide](docs/DEMO.md) | Local reproduction |
| [First integration](docs/FIRST_INTEGRATION.md) | Acceptance example |
| [Team workflow](docs/TEAM_WORKFLOW.md) | Ownership and coordination |
| [Testing](docs/TESTING.md) | Verification procedures |
| [Release](docs/RELEASE.md) | Release preparation |

## Task handoff

A useful handoff should include:

| Field | Information |
|---|---|
| Objective | Intended observable outcome |
| Revision | Branch and commit |
| Changes | Modified files and behavior |
| Interfaces | Affected producers and consumers |
| Verification | Commands and actual results |
| Limitations | Remaining uncertainty and failures |
| Dependencies | Required branches and modules |
| Next action | Highest-value agreed task |

Use current repository evidence to resume work.

Previous AI conversations provide context, while current source and reproducible behavior determine implementation status.

---

# Research Foundations

Off-Thread draws on research in stance detection, ranking, semantic representation, human review and responsible AI evaluation.

The following references inform the research direction.

| Research | Relevance |
|---|---|
| [SemEval-2016 Task 6 — Detecting Stance in Tweets](https://aclanthology.org/S16-1003/) | Target-specific stance classification |
| [Comment Ranking Diversification in Forum Discussions](https://arxiv.org/abs/2002.12457) | Perspective exposure and comment ordering |
| [Beyond Accuracy — Behavioral Testing of NLP Models with CheckList](https://arxiv.org/abs/2005.04118) | Behavioral regression testing |
| [Sentence-BERT](https://arxiv.org/abs/1908.10084) | Semantic sentence representations |
| [BERT](https://arxiv.org/abs/1810.04805) | Contextual language representation |
| [Attention Is All You Need](https://arxiv.org/abs/1706.03762) | Transformer architecture |
| [On Calibration of Modern Neural Networks](https://arxiv.org/abs/1706.04599) | Probability calibration |
| [Deep Ensembles](https://arxiv.org/abs/1612.01474) | Predictive uncertainty |
| [SelectiveNet](https://arxiv.org/abs/1901.09192) | Selective prediction |
| [Model Cards for Model Reporting](https://arxiv.org/abs/1810.03993) | Transparent model reporting |
| [Datasheets for Datasets](https://arxiv.org/abs/1803.09010) | Dataset documentation |
| [A Unified Approach to Interpreting Model Predictions](https://arxiv.org/abs/1705.07874) | Feature attribution |
| [Counterfactual Explanations without Opening the Black Box](https://arxiv.org/abs/1711.00399) | Counterfactual explanation |
| [Active Learning Literature Survey](https://minds.wisc.edu/items/37538f44-36ae-413e-8967-e6c831e17a8e) | Human review and informative examples |

## Engineering references

| Repository | Relevant direction |
|---|---|
| [ECC](https://github.com/affaan-m/ECC) | AI-assisted development and engineering harnesses |
| [Polis](https://github.com/compdemocracy/polis) | Large-scale opinion exploration |
| [Transformers](https://github.com/huggingface/transformers) | Model experimentation |
| [Sentence Transformers](https://github.com/huggingface/sentence-transformers) | Semantic representation |
| [scikit-learn](https://github.com/scikit-learn/scikit-learn) | Classical ML baselines and evaluation |
| [Inspect AI](https://github.com/UKGovernmentBEIS/inspect_ai) | Evaluation infrastructure |
| [OpenAI Evals](https://github.com/openai/evals) | Evaluation design |

These references are provided for research and engineering context.

Their inclusion does not imply that each system is installed, integrated or required by the current application.

Our project-specific contribution is the integration and evaluation of exposure measurement, counterfactual presentation, interpretation reliability and interactive learning around a common discussion.

We make no claim of being the first system to investigate any individual research technique.

---

# AI Usage Disclosure

ChatGPT and Codex have assisted the team with:

- Research synthesis.
- Product and architecture exploration.
- Mathematical formulation.
- Software implementation.
- Synthetic fixture generation.
- Debugging.
- Evaluation scripts.
- Documentation.
- Engineering workflow design.

Claude, used through Claude Code, has assisted the team with [opinion-tools](opinion-tools/):

- Writing the collection, scoring, calibration and statistics code.
- Finding sources, polls and research papers.
- Reading community posts and labeling their stance for the calibration experiments. No person has checked these labels.
- Writing and translating documentation.

The scoring code in `opinion-tools` also calls a language model when it runs. The default is Claude, and another model can be supplied.

The basic offline exercise uses deterministic JavaScript and manually assigned synthetic labels.

Its ranking calculations do not require external language-model inference.

Research branches may investigate additional models, embeddings and evaluation methods.

The team remains responsible for reviewing submitted code, understanding the underlying methods, reproducing reported results and communicating limitations.

---

# Project Information

| | |
|---|---|
| **Project** | Off-Thread |
| **Competition** | [COSMO HACKS 2026](https://cosmohacks.devpost.com/) |
| **Theme** | Tech for Student & Community Life |
| **Focus** | Media literacy, computational social science and responsible AI |
| **Core technologies** | JavaScript, Python, browser-based interaction and mathematical evaluation |
| **Research areas** | Ranking, stance detection, semantic representation, robustness and human review |
| **Team size** | Four |
| **Documentation language** | English |
| **Development status** | Active development |
| **License** | To be determined |

---

# Before you scroll away

Imagine reading the same twelve comments in two different orders.

In the first order, everyone appears to agree.

In the second, an overlooked concern becomes visible almost immediately.

The people are the same.

The comments are the same.

The discussion is the same.

Only the order has changed.

**Would you still make the same prediction?**

---

**Off-Thread**

*Read three comments. Predict the rest.*

## 통합 데모 실행 · Offline lab

Node.js 24가 설치된 환경에서 저장소 루트에서 한 번 실행합니다.

```sh
node demo/lab/server.js
```

브라우저에서 [첫인상 실험실](http://127.0.0.1:4173)을 엽니다. 종료는 Ctrl+C입니다.
포트가 사용 중이라면 PowerShell에서 `$env:LAB_PORT=4174`를 설정한 뒤 다시 실행하고
터미널에 표시된 주소를 사용하세요. 패키지 설치, 모델, API 키, 인터넷 연결은 필요 없습니다.

토론 선택에서 점심시간(기본), 공원(역순 대조), 도서관(동률), 버스(두 건 이내 역전 미발견)를 선택합니다. 아래는 기본 사례입니다.

1. 첫 세 댓글을 읽고 가족 연락 주제와 금지 찬성 비율을 각각 예측합니다.
2. 공개 후 가족 연락 4/12, 찬성 6/12인지 확인합니다. 두 조건은 겹칠 수 있습니다.
3. 순서 비교에서 TVD 0.500 → 0.250을 확인합니다. 역전 예시를 적용하면 개선량이
   +0.250에서 −0.083으로 바뀝니다. 분류 한 건만 바꾸고 두 순서는 고정합니다.

합성 표본과 수작업 분류, 가정한 검토 확률을 씁니다. 실제 사용자 효과를 측정하지 않습니다.
데모에 필요한 정규화, 브리지, Replay, 민감도, 안정성, 검토 엔진은 모두 필수입니다.
누락 시 서버가 시작하지 않습니다. 전체 후보 브랜치를 다시 확인하세요.
브라우저에는 제출 전 세 댓글만 전달합니다. 공개 API는 로컬 시연용입니다.

### 팀 검증과 연구 경계

- 빠른 검사 · `node --test demo/lab/server.test.js`
- 전체 회귀 · `node tools/verify.js --full` (Git, Node 24, Python 3.12)
- 선택 연구 · `node core/bridge/combined.js` (Python, NumPy, scikit-learn, threadpoolctl).
  합성 벡터로 검사하며 E5 추론을 수행하지 않습니다. 별도 연구용 설치 스크립트는 데모에 필요 없습니다.
- 실제 모델 평가 전 [관측 계약](core/normalize/README.md)과 [연결 규칙](core/bridge/README.md)을 확인합니다.
  토론 단위로 학습·검증·평가 표본을 분리하고 중복 문장을 점검합니다. 관측 revision, 대상,
  댓글 ID, 답글 제외 기준, 주석 버전과 모델 버전을 함께 고정합니다. 사람의 독립 정답과 예측을
  분리합니다. 주제 멤버십과 입장 확률을 섞지 않습니다. 판단 유보는 전체 분모에 남깁니다.
  입장 평가는 클래스별 재현율, Macro F1, 확률 보정과 TVD 오차를 함께 보고합니다.
  현재 합성 사례를 비공개 평가 세트로 재사용하지 않습니다.
