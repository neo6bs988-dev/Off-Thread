# Off-Thread

## Read three comments. Predict the rest.

**How much of your first impression comes from what people
said, and how much comes from what you happened to see first?**

Imagine opening a discussion about a school policy.

The first three comments support it.

You predict overwhelming agreement.

The fourth comment introduces an objection that changes
your understanding of the entire discussion.

What if that fourth comment had appeared second?

Off-Thread turns this question into an interactive,
measurable experiment in media literacy.

We investigate how exposure order, interpretation and
uncertainty influence what a reader encounters in an
observed discussion.

Students can make a prediction, inspect the complete
observed sample, compare alternative reading orders and
investigate the assumptions behind an analysis.

**Built for [COSMO HACKS 2026](https://cosmohacks.devpost.com/)
· Tech for Student & Community Life**

[Try the exercise](#the-experience) ·
[Run locally](#run-the-demos) ·
[Architecture](#architecture) ·
[Benchmarks](#benchmarks) ·
[Reproduce](#reproduce) ·
[Contribute](CONTRIBUTING.md)

---

### The central idea

The same discussion can create different first impressions.

Off-Thread makes this difference measurable by holding
the observed comments fixed and changing their exposure order.

Our research extends this comparison with another question:

**How much would the interpretation have to change before
our analytical conclusion changes?**

This connects media literacy with computational measurement,
human judgment and uncertainty-aware AI engineering.

### Start locally

The offline exercise is available in
[`demo/index.html`](demo/index.html).

Open it from a local checkout in a supported browser.

No capture extension or external inference service is
required for the basic synthetic exercise.

See the [demo guide](docs/DEMO.md) for reproduction steps.

### Development status

The repository contains an offline exercise, platform
capture prototypes and reproducible mathematical evaluation
components.

Additional normalization, interpretation, reliability,
machine learning and interactive research capabilities may
be under development in separate branches.

See [open pull requests](https://github.com/neo6bs988-dev/Off-Thread/pulls)
for current integration candidates.

Features under review are distinguished from functionality
available on the checked-out main branch.

The examples and benchmark results in this document must
be interpreted according to their stated evaluation scope.

---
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

| Reading order | First three IDs | Support visible | Distance from all 12 |
|---|---|---:|---:|
| Original | 01 → 02 → 03 | 3 of 3 | 50% |
| Replay | 01 → 04 → 02 | 2 of 3 | 25% |

The complete distribution stays exactly the same. The distance measures what the ordering exposed. Your prediction error measures what you inferred.

```mermaid
flowchart TD
    A["Read three comments"] --> B["Commit a prediction"]
    B --> C["Reveal the observed sample"]
    C --> D["Check the estimate against the count"]
    C --> E["Compare two orders at the same depth"]
    E --> F{"Which order is closer?"}
    F -->|Replay| G["Show the improvement"]
    F -->|Original or tie| H["Show the exception"]
    G --> I["Inspect comments or restore the original"]
    H --> I
    I --> J["Change reading depth"]
    J --> E
```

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

## Run the demos

This repository contains three standalone Chrome extensions. Each has its own local viewer and JSON export. Choose one to inspect how a discussion is captured.

| Public source | What to inspect |
|---|---|
| [Instagram](./instagram-capture-demo/) | Post context, carousel slides and captured comments |
| [Reddit](./reddit-capture-demo/) | Nested replies, parent identifiers and thread depth |
| [YouTube](./youtube-capture-demo/) | Video context, timestamped transcripts and comments |

1. Download or clone this repository and open `chrome://extensions` in Chrome.
2. Enable **Developer mode**, choose **Load unpacked**, then select one of the three folders above containing `manifest.json`.
3. On the matching platform, choose content you have permission to use. Open the extension and follow its capture instructions.
4. Inspect the saved session in its viewer. Review the JSON and screenshots for personal information before sharing anything.

The extensions use local IndexedDB. Captured records may cover only part of a thread. Platform pages still make network requests. A local export can contain identifying details.

<details>
<summary>Run the extension unit tests</summary>

From the repository root, use a Node.js version with the built-in test runner. Each command checks extraction helpers and schema handling for one extension.

```sh
node --test instagram-capture-demo/tests/extractor-utils.test.js instagram-capture-demo/tests/schema.test.js
node --test reddit-capture-demo/tests/extractor-utils.test.js reddit-capture-demo/tests/schema.test.js
node --test youtube-capture-demo/tests/extractor-utils.test.js youtube-capture-demo/tests/schema.test.js
```

Live platform behavior and the full student interaction require separate browser checks.

</details>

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

The symbols below define the calculation.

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
- **Upper bound:** A prefix of its own sample has TVD at most (N − k) / N. A nonempty prefix always shares some mass with the full sample.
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

The notation is defined below.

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

### From capture to analysis

The diagram below separates the capture code from the local analysis prototype. The dashed connection is the proposed importer.

```mermaid
flowchart TD
    subgraph Capture["Public Chrome extensions"]
        I["Instagram"] --> V["Per-extension IndexedDB and viewer"]
        R["Reddit"] --> V
        Y["YouTube"] --> V
        V --> J["Platform-specific JSON"]
    end
    J -.-> P["Proposed import: validate, minimize and preserve context"]
    P -.-> S["Prepared discussion sample"]
    subgraph Analysis["Local prototype described by the team"]
        S --> T["Define the proposition"]
        T --> C["Assign one stance per comment"]
        C --> D["Count all four categories"]
        D --> O["Original order"]
        D --> G["Greedy replay"]
        O --> M["Measure both at depth k"]
        G --> M
    end
```

The proposed importer preserves the original position, stable comment ID, parent ID, source, capture time and available context. It records missing replies and partial coverage. A replay must preserve the same comments, labels and totals, with a way back to source order.

### Interpretation and measurement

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

This table describes the team-reported local analysis prototype. The public capture extensions have a separate runtime and test surface.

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

The notation is defined below.

- `N` is the number of comments.
- `C` is the number of classification categories.

The linear-time bound assumes constant-time access to the next comment within each category.

The ranking procedure requires access to the complete observed sample before constructing its alternative sequence.

### Proposed interchange contract

The three extensions export platform-specific records. This proposed importer record is a synthetic example. Keep raw captures separate from reviewed fixtures.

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

| Boundary | Required behavior | Example failure |
|---|---|---|
| Import | Retain source order and stable IDs. Mark partial captures and missing parents. | A duplicate ID silently changes a count. |
| Interpretation | Attach each label to one proposition. Keep evidence spans when available. | Agreement with a reply becomes support for the policy. |
| Measurement | Use the same sample, denominator and label version for both orders. | One path drops unresolved comments. |
| Replay | Return a permutation of IDs and preserve order within each category. | Identical text causes two IDs to merge. |
| Presentation | Hide totals until prediction. Reset when switching threads. | A previous estimate appears in a new exercise. |

Empty input should produce an empty state. Require 1 ≤ k ≤ N for measurement. With all comments unresolved, show the unresolved share and leave the classifiable support rate undefined. A one-category sample has zero TVD at every valid depth.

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
| Local tests reported by the prototype team | 25 (separate from this reproduction) |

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

One category sequence consistent with the original column is `S S S O N S O U O U S S`, where S, O, N and U denote support, oppose, neutral and unresolved. This sequence reconstructs the table for testing. At depth five the prefix is (3, 1, 1, 0).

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
| Local tests reported by the prototype team | 25 (separate from this reproduction) |

`pp` denotes percentage points.

#### Technical significance

Off-Thread achieves near-optimal distributional representation across the evaluated synthetic search space using a deterministic greedy algorithm.

With four fixed classification categories and constant-time queue access, the ranking procedure has linear time complexity, `O(N)`, and requires no external model inference.

This architecture provides three engineering advantages:

- **Computational efficiency:** Linear-time ranking with a fixed category space.
- **Reproducibility:** Deterministic outputs under fixed inputs and tie-breaking rules.
- **Measurable quality:** Direct comparison against both random ordering and independently calculated depth-specific optima.

The independently optimal category mix is calculated separately for each reading depth. Those individual optima may not be jointly achievable through a single ordering.

### Experiment 03 — Optimize a complete reading path

A depth-specific optimum may ask us to remove a comment we already showed. A reading path can only append the next comment. We tested a dynamic programming (DP) candidate that respects this constraint.

```text
cost(empty) = 0
cost(x) = TVD(x, full) + min over i with x[i] > 0 of cost(x - unit_i)
```

Here x is a vector of visible counts. Each predecessor removes one item. Store the minimizing predecessor, then trace backward from the full sample to recover a single order. State count grows as the product of (category count + 1) across categories.

| Method | Mean TVD | Matches to the depth-specific minimum |
|---|---:|---:|
| Greedy | 12.2729% | 4,939 / 5,005 |
| Experimental DP | 12.2491% | 4,969 / 5,005 |
| Depth-specific lower bound | 12.2377% | By construction |

With the tie rules in the script, DP improved 30 comparisons, tied 4,975 and worsened zero. The mean gain was **0.024 percentage points**. Other grids and tie choices can trade improvements at one depth for losses at another.

**Engineering decision.** Keep greedy as the interactive baseline. Use DP for small-instance comparisons until latency, memory and first-screen benefits justify a change. The proposed depth slider should let a student find the first point at which two orders differ.

### Where the algorithm fails

In a separate eight-comment counterexample, the original ordering performs better.

| Method | Distance after five comments |
| :--- | ---: |
| Original order | **12.5%** |
| Off-Thread | 17.5% |

For a reproducible example, take totals (1, 1, 3, 3). A possible original prefix has counts (1, 0, 2, 2). Greedy gives (1, 1, 2, 1) using the category order in the script. The second prefix overexposes both small categories at depth five.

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

Future evaluations should extend these experiments to larger discussions, human-annotated datasets, and alternative ranking baselines.

## Reproduce

<details>
<summary><strong>Copy the complete synthetic benchmark · Python 3.10+ · standard library only</strong></summary>

The script resolves greedy ties in the order support, oppose, neutral, unresolved. DP ties use the lexicographically smallest predecessor. This independent implementation checks the published aggregate results. The original browser implementation may resolve ties differently.

Save the code as `benchmark.py` and run `python benchmark.py`. It runs locally with synthetic counts. The script uses integer-scaled TVD for exact comparisons and combinatorial weights for random prefixes. It imports no extension code.

```python
"""Independent synthetic check. Python 3.10+. No network or product imports."""
from itertools import product
from math import comb, prod, lcm
import json
N = 12
# Use a common denominator for every prefix length.
S = 2 * N * lcm(*range(1, N + 1))

def tv(x, c):
    k = sum(x)
    return sum((abs(N * a - k * b) for a, b in zip(x, c))) * (S // (2 * N * k)) if k else 0

def step(x, i, d):
    return tuple((a + d * (i == j) for j, a in enumerate(x)))

def run(c):
    origin = (0,) * 4
    best = [S] * (N + 1)
    total = [0] * (N + 1)
    dp = {origin: (0, None)}
    for x in product(*(range(b + 1) for b in c)):
        k = sum(x)
        v = tv(x, c)
        best[k] = min(best[k], v)
        total[k] += v * prod((comb(b, a) for a, b in zip(x, c)))
        if k:
            cost, prev = min(((dp[y][0], y) for i, a in enumerate(x) if a for y in [step(x, i, -1)]))
            dp[x] = (cost + v, prev)
    # Recover the single minimum-cost path.
    path = []
    x = c
    while x != origin:
        path.append(tv(x, c))
        x = dp[x][1]
    path.reverse()
    x = origin
    # Break ties by category index.
    greedy = []
    for k in range(1, N + 1):
        available = [i for i in range(4) if x[i] < c[i]]
        # Compare N times the deficit using integers.
        i = max(available, key=lambda j: k * c[j] - N * x[j])
        x = step(x, i, 1)
        greedy.append(tv(x, c))
    assert sum(path) == dp[c][0] <= sum(greedy)
    return [(total[k] / comb(N, k), greedy[k - 1], best[k], path[k - 1]) for k in range(1, N)]
if __name__ == '__main__':
    rows = [r for c in product(range(N + 1), repeat=4) if sum(c) == N for r in run(c)]
    assert len(rows) == 5005 and all((min(g, d) >= b for _, g, b, d in rows))
    names = ['random_pct', 'greedy_pct', 'depth_bound_pct', 'path_dp_pct']
    out = {name: sum(col) * 100 / S / len(rows)
           for name, col in zip(names, zip(*rows))}
    out.update(
        n=len(rows),
        greedy_matches=sum(g == b for _, g, b, d in rows),
        dp_matches=sum(d == b for _, g, b, d in rows),
        dp_worse_depths=sum(d > g for _, g, b, d in rows),
        dp_better_depths=sum(d < g for _, g, b, d in rows),
        max_greedy_gap_pp=max(g - b for _, g, b, d in rows) * 100 / S,
    )
    print(json.dumps(out, indent=2))
```

Expected checks include `n = 5005`, `greedy_matches = 4939`, `dp_matches = 4969` and `dp_worse_depths = 0`. A mismatch should trigger an investigation of the counts, tie rules and weights. The script checks the mathematical experiment only.

</details>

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

Retain disagreement alongside adjudicated labels.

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

The local analysis app uses prepared data without an external model call. The extensions interact with live platforms. Review permission, coverage, retention and export contents separately. Treat comments as untrusted text. Keep raw screenshots, credentials and identifying details out of fixtures, logs and model prompts.

## Roadmap

| Phase | Focus | Status |
| :--- | :--- | :--- |
| 01 | Interactive prediction and reveal | Local prototype |
| 02 | Distribution visualization and source inspection | Local prototype |
| 03 | Counterfactual ordering and exhaustive ranking evaluation | Locally evaluated |
| 04 | Human-annotated Korean stance benchmark | Planned |
| 05 | Claim extraction and context-aware classification | Planned |
| 06 | Authorized cross-platform input adapters | Three capture demos public · shared importer planned |
| 07 | Reference retrieval and comparability verification | Planned |
| 08 | Classroom evaluation and educational impact measurement | Planned |

Development priorities are determined by demonstrated failure cases, measurable user benefit, and implementation cost.

## Engineering and Reproducibility

### Working agreement for contributors and AI coding tools

Start with the actual checkout. Read applicable AGENTS.md files, the relevant extension README, manifest, source and tests. Check the current branch, commit, working tree and CI before planning changes. Treat this document as a map of intent. When an implementation differs, report the discrepancy with a path and a way to reproduce it.

**First integration milestone.** Given one reviewed synthetic export per platform, produce a common sample, make a prediction, reveal the observed counts, compare two orders and restore the exact original IDs. Keep this path runnable without platform credentials or model inference.

| If changing | Inspect first | Prove before review |
|---|---|---|
| Capture | Platform manifest, content scripts and background worker | Correct target, incomplete coverage handling and no unintended collection |
| Export | Shared schema, storage, viewer and tests | Duplicate IDs rejected, distinct identical texts retained, sensitive fields reviewed |
| Labels | Target, parent context, evidence and label version | Ambiguity preserved, abstention recorded separately, downstream distribution recalculated |
| Ranking | Fixed fixture, tie rules, category queues and original order | Permutation, within-category stability, deterministic output and zero terminal TVD |
| UI | Prediction, reveal, depth control and reset | No early answer leak, keyboard access, mobile layout and exact restoration |
| Documentation | Current commit, recorded commands and generated results | Every claim has a scope and every linked path resolves |

### Development and verification

The proposed workflow adapts [ECC's Codex skills](https://github.com/affaan-m/ECC/tree/1ac9ecb1785281ed310d049b8561e09f8df6888e/.agents/skills) for development. The roles below are review responsibilities. The student experience does not require an agent service.

```mermaid
flowchart TD
    A["Lead: choose one observable student outcome"] --> B["Explorer: inspect source and affected modules"]
    B --> C["Freeze fixtures, baseline and acceptance checks"]
    C --> D["Implement one scoped change"]
    D --> E["Build, lint and run regression tests"]
    E --> F["Evaluator: check metrics and counterexamples"]
    E --> G["Reviewer: inspect diff and privacy"]
    F --> H["Walk through the demo on mobile and keyboard"]
    G --> H
    H --> I{"All required checks passed?"}
    I -->|Yes| J["Human release decision"]
    I -->|No| K["Save a failure case and reassess"]
    K --> L{"Repeated failure?"}
    L -->|No| D
    L -->|Yes| M["Narrow scope or roll back"]
```

Record the commit, fixture version, commands, outcomes and remaining risks. A skipped browser check remains untested. Before publishing, verify that a prediction cannot see the answer early, reset clears the previous estimate and the original comments can be recovered exactly.

### Task handoff

```text
Goal and observed failure
Base commit / branch / allowed paths
Input fixture and version / expected and forbidden behavior
Baseline / acceptance criteria / time and cost budget
Implementation summary / commands / actual results
Counterexamples / checks skipped / rollback / next owner
```

Use one writer per changed area. Independent reviewers can inspect code and evaluation in parallel. When the same failure recurs twice, keep the failing fixture and reassess the design. Keep public posting, dependency installation, merges and deployment under explicit project-owner control.

<details>
<summary><strong>Evaluation plan for engineering changes</strong></summary>

Use the same starting commit and comparable tasks for the baseline and candidate workflow. Freeze success criteria before editing. Keep answer keys out of agent prompts. Track first-attempt success, repeatability across trials, review corrections, elapsed time and cost. Record model and prompt versions when applicable.

| Failure class | Regression check |
|---|---|
| A missing reply changes interpretation | Remove the parent and check that uncertainty remains visible. |
| A model invents supporting text | Require a matching source span and a separate relevance check. |
| The ranking score improves by dropping difficult items | Compare the complete multiset of IDs before scoring. |
| A replay looks good only at one depth | Report all depths, the worst gap and cases where the original wins. |
| A student can see the answer early | Inspect visible UI and accessible labels before revealing results. |

</details>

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
