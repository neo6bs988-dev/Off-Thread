# Off-Thread

**How much of a discussion can you see in the first three comments?**

A media literacy project built for [COSMO HACKS 2026](https://cosmohacks.devpost.com/).

---

## The problem

Your school is considering a policy that would prohibit smartphone use during lunch breaks.

You open the discussion and read the first three comments.

All three support the policy.

Before reading any further, what percentage of the discussion would you expect to agree?

Most online discussions are encountered in fragments. Readers see a particular ordering of comments, often without knowing how much of the conversation they have missed or how representative those comments are.

Off-Thread gives students a way to examine that gap.

## What is Off-Thread?

Off-Thread is an interactive media literacy project that investigates how comment ordering, selective exposure, and missing perspectives influence our understanding of online discussions.

Students can estimate the distribution of opinions, compare their expectations with an observed sample, inspect the reasoning behind individual comments, and explore how different rankings change the discussion they encounter.

The central research question is simple.

> Can we help people develop a more accurate understanding of a discussion without changing what anyone actually said?

## Three comments, three different numbers

Consider a synthetic classroom discussion containing twelve comments about a proposed smartphone restriction.

The first three comments support the restriction.

Across the complete sample, the distribution looks different.

| Position | Comments |
|---|---:|
| Support | 6 |
| Opposition | 3 |
| Neutral | 1 |
| Unresolved | 2 |
| Total | 12 |

Depending on which comments we count, we obtain three different observations.

| Observation | Support |
|---|---:|
| First three visible comments | 100% |
| Comments with an assigned position | 60% |
| All comments, accounting for unresolved positions | 50.0–66.7% |

Each number answers a different question.

The first describes what a reader initially encountered. The second describes the comments that could be classified. The third expresses how much uncertainty remains if the assigned labels are correct.

None of these observations establishes how the entire school would vote.

Understanding that distinction is the purpose of Off-Thread.

---

## What makes Off-Thread different?

| Approach | Primary question |
|---|---|
| Sentiment analysis | How positive or negative is the language? |
| Text summarization | What are people discussing? |
| Popularity ranking | Which comments received the most engagement? |
| Opinion polling | What does a defined population report? |
| Off-Thread | How closely does what I see represent the discussion available to me? |

Off-Thread brings together several perspectives on the same conversation.

### Target-aware interpretation

A comment may support one part of a proposal while opposing another.

For example:

> I agree that phones should be restricted during class, but students should be able to use them during lunch.

The position depends on the proposition being evaluated.

Off-Thread's research approach treats the target of an opinion as an explicit part of the analysis.

### Uncertainty-aware analysis

Ambiguous comments, missing context, sarcasm, and indirect expressions can make classification unreliable.

An unresolved comment remains visible in the analysis.

Readers can examine how these unresolved cases affect the conclusions they are able to draw.

### Ranking-sensitive analysis

The composition of a discussion may look different after reading three, five, ten, or fifty comments.

Off-Thread examines these differences across multiple reading depths.

### Counterfactual exploration

What would the same discussion look like if comments appeared in a different order?

The prototype preserves the original comments and evaluates an alternative ordering intended to approximate the stance distribution of the observed sample.

### Evidence traceability

Readers can return to the original wording behind an analysis and inspect the comments associated with particular positions and concerns.

---

## A ranking experiment

The local prototype includes a synthetic discussion with twelve comments.

We compare the original ordering with a distribution-aware alternative across several reading depths.

The following results were reproduced using the local implementation.

| Comments read | Original order | Alternative order |
|---:|---:|---:|
| 3 | 50.00% | 25.00% |
| 5 | 21.67% | 13.33% |
| 10 | 10.00% | 5.00% |
| 12 | 0.00% | 0.00% |

These percentages represent total variation distance between the visible comments and the complete observed sample.

Lower values indicate a closer match.

The experiment keeps the underlying comments unchanged.

The results come from a deliberately constructed example. They do not establish universal ranking superiority or demonstrate that human judgment has improved.

The current algorithm can also produce less representative rankings in some cases. Investigating those failures is part of the project.

---

## Methodology

### Opinion representation

The analysis distinguishes several properties of a discussion.

- Position toward a specified proposition
- Emotional intensity
- Presentation of supporting evidence
- Aggressive language
- Topic-specific dimensions
- Classification uncertainty
- Original source and observed position

The current prototype combines rule-based text interpretation with a separate manually scored multidimensional explorer.

### Distribution comparison

Let P represent the distribution of positions in the full observed sample and Q represent the distribution among the first k comments.

We measure their difference using total variation distance.

$$
D_{TV}(P,Q)=\frac{1}{2}\sum_{c\in C}|P(c)-Q(c)|
$$

A distance of zero indicates identical distributions.

The measure describes a difference in composition. It does not establish intentional manipulation or identify the cause of that difference.

### Missing-label bounds

Let N be the number of observed comments, Y the number of supporting comments, and U the number of unresolved comments.

The possible support range is

$$
p_{min}=\frac{Y}{N}
$$

$$
p_{max}=\frac{Y+U}{N}
$$

These bounds describe uncertainty introduced by unresolved labels, assuming all assigned positions are correct.

They are not statistical confidence intervals.

### Alternative ranking

The current ranking approach tracks how far each position group falls behind its share of the complete observed sample.

At each step, the algorithm selects the group with the largest remaining representation deficit and preserves the original order within that group.

This approach supports an interactive comparison of alternative reading experiences.

It does not reconstruct the proprietary recommendation system of any social media platform.

---

## Current architecture

```mermaid
flowchart TD
    A[Prepared discussion data] --> B[Input validation]
    B --> C[Target-aware interpretation]
    C --> D[Position assignment or abstention]
    D --> E[Distribution analysis]
    D --> F[Alternative ordering]
    E --> G[Reading-depth comparison]
    F --> G
    G --> H[Interactive interpretation]

    I[Manually scored comments] --> J[Axis selection]
    J --> K[Multidimensional visualization]
    K --> H
```

The local prototype runs in a browser using JavaScript, HTML, CSS, and SVG.

Node.js provides offline data conversion and automated testing.

The current implementation uses deterministic rules and local computation. It does not require an external language model or API key.

---

## Project status

Off-Thread is under active development for COSMO HACKS 2026.

The following capabilities have been implemented in the local prototype.

| Capability | Status |
|---|---|
| Interactive opinion estimation | Implemented locally |
| Korean target-aware rules | Experimental |
| Classification abstention | Implemented locally |
| Distribution comparison | Implemented locally |
| Alternative ranking | Implemented locally |
| One-dimensional histograms | Implemented locally |
| Two-dimensional visualization | Implemented locally |
| Original comment inspection | Implemented locally |
| Six prepared offline input formats | Implemented locally |
| Automated verification | 25 local tests passed |

The implementation and supporting documentation are being prepared for publication in this repository.

Browser compatibility, real-world classification performance, and educational outcomes require further evaluation.

---

## Research directions

### 1. Opinion and argument representation

Develop methods for separating complex comments into individual propositions, identifying their targets, and preserving relationships between arguments.

### 2. Multilingual stance detection

Evaluate language models and multilingual representations on independently annotated discussions, including indirect expressions, sarcasm, and context-dependent replies.

### 3. Evidence-grounded retrieval

Investigate retrieval methods that connect factual claims with relevant supporting or contradictory material.

### 4. Perspective coverage

Explore whether alternative rankings can preserve both opinion distributions and meaningful differences in reasoning.

### 5. Cross-platform analysis

Develop comparable representations of discussions collected from authorized sources while preserving differences in sampling, timing, and participation.

### 6. Human perception calibration

Evaluate whether students become better at estimating the composition of unfamiliar discussions after using Off-Thread.

Each research direction requires independent evaluation before it becomes a documented product capability.

---

## Student and community impact

Off-Thread is designed for situations where students encounter competing opinions and need to decide what conclusions the available information supports.

Potential applications include:

- Classroom discussions about media literacy
- Student council policy debates
- School community feedback
- Debate and critical thinking exercises
- Discussions about generative AI in education
- Community decision-making workshops

A teacher could use Off-Thread to introduce sampling bias.

A student council could use it to identify questions that require a separate survey.

Students could use it to examine how their initial impression changes after reading a wider range of perspectives.

Our long-term objective is to measure whether these experiences improve judgment beyond the original discussion.

---

## Evaluation philosophy

A useful system must demonstrate that its outputs are accurate, interpretable, and appropriate for the information available.

Our evaluation framework separates five questions.

| Evaluation area | Question |
|---|---|
| Classification | Did the system identify the intended position? |
| Quantification | Did it estimate the distribution accurately? |
| Ranking | How representative were different reading depths? |
| Evidence | Can readers verify the underlying interpretation? |
| Human outcomes | Did the experience improve subsequent judgment? |

The project prioritizes reproducible experiments, independent test cases, explicit failure analysis, and comparisons against simpler approaches.

Synthetic demonstrations and automated tests are reported separately from real-world performance.

---

## Privacy and responsible use

The local prototype processes prepared data on the user's device.

The project follows several design principles.

- Collect only information necessary for the analysis.
- Use authorized and appropriately de-identified material.
- Preserve the distinction between observed comments and population-level opinion.
- Avoid inferring personal ideology or individual beliefs.
- Maintain access to original wording and classification limitations.
- Keep unresolved cases visible.
- Avoid presenting engagement counts as measures of public support.

Off-Thread does not determine which political or social position a person should hold.

Its purpose is to help readers examine the information behind their own conclusions.

---

## Research foundations

The project draws on research in computational social science, natural language processing, information retrieval, ranking, and behavioral evaluation.

| Research | Relevance |
|---|---|
| [SemEval-2016: Detecting Stance in Tweets](https://aclanthology.org/S16-1003/) | Target-aware stance classification |
| [Fairness of Exposure in Rankings](https://arxiv.org/abs/1802.07281) | Exposure and ranking |
| [Comment Ranking Diversification in Forum Discussions](https://arxiv.org/abs/2002.12457) | Diversity in comment presentation |
| [Quantitative Argument Summarization](https://aclanthology.org/2020.emnlp-main.3/) | Argument representation |
| [Beyond Accuracy: Behavioral Testing of NLP Models](https://arxiv.org/abs/2005.04118) | Behavioral evaluation |
| [Prediction-Powered Inference](https://arxiv.org/abs/2301.09633) | Statistical inference with machine predictions |

These references inform the project's design and research agenda. Their inclusion does not imply that all methods have been implemented or that their reported results transfer to Off-Thread.

---

## Engineering and AI disclosure

Off-Thread is being developed by a student team participating in COSMO HACKS 2026.

ChatGPT and Codex have assisted with research, software development, synthetic examples, test preparation, and technical documentation.

The current local prototype uses rule-based computation during execution.

The development workflow also draws inspiration from the verification and evaluation practices documented in [ECC](https://github.com/affaan-m/ECC).

AI-assisted development and runtime AI capabilities are documented separately.

---

## License

A project license has not yet been declared.

Third-party research, software, models, and datasets remain subject to their respective licenses and usage conditions.

---

**Off-Thread**

Read three comments. Predict the rest.
