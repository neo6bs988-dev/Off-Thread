# opinion-tools

[한국어](README.md)

**Give it an issue, and it returns a small set of real comments whose balance of support and opposition follows an estimate of US opinion.**

Online communities lean one way or another, so a plain sample of their comments misrepresents how divided people are. This Python code collects community comments, scores them, estimates how the whole country would split on the issue, and then picks **representative comments** to match that split. Off-Thread can place them next to a captured discussion to show which views the discussion is missing.

This page explains the whole system. You do not need to open the subfolders to follow it. Nothing else in this repository calls this code yet.

## What goes in and what comes out

| Input | Example |
|---|---|
| Issue | Should US gun control be stricter? |
| Axes, each with a low (-1) and a high (+1) end | Stance: against to for. Aggressiveness: mild to aggressive |
| Number of comments | 8 |

The output is the estimate and the selected comments. Run this example from the repository root. It needs numpy and scipy, but no AI and no extra data.

```sh
pip install numpy scipy
python3 opinion-tools/scoring/example.py
```

**The comments in this example are invented.** The vote counts behind the estimate are real totals. The example has 13 comments to choose from, and it returns these 8:

| Stance | Aggressiveness | Comment |
|--:|--:|---|
| +1.0 | -1.0 | Background checks should cover every sale, including private ones. |
| +0.5 | -0.5 | I lean toward tighter rules, mostly for high-capacity magazines. |
| +1.0 | +1.0 | How many more times do we have to watch this before Congress grows a spine? |
| +1.0 | 0.0 | Safe storage laws are the least we can ask of gun owners. |
| -1.0 | -1.0 | Rural police can be an hour away. People there need a way to defend themselves. |
| -1.0 | +0.5 | Criminals ignore the rules, so you only disarm everyone else. |
| -1.0 | 0.0 | The laws we already have are not enforced, so new ones will not help. |
| 0.0 | -1.0 | I can see both sides and would like better data first. |

| Result | Value |
|---|--:|
| Support in the community posts | 50.8% |
| Estimated US support | 55.9% |
| 95% range of the estimate | 36.8% to 72.5% |
| Support among the selected comments that take a side | 4 of 7 (57.1%) |

## How it works

```mermaid
flowchart TD
    A["1. Collect community posts on an issue"] --> B["2. Score each post on the axes"]
    B --> C["3. Count support and opposition per community"]
    C --> D["4. Estimate US support and its 95% range"]
    B --> E["Pool of scored comments"]
    D --> F["5. Select comments that match the estimate"]
    E --> F
    F --> G["Representative comments"]
```

### 1. Collect

Posts are found with neutral search words, so that the words themselves do not favor a side. The same number is drawn at random from each community. Bots, bare links, repeated posts and copied slogans are removed. Estimates use Bluesky, Hacker News and Nostr. Truth Social is left out by default because its terms restrict automated collection. Writer names are not stored.

Code: [`collection/community/`](collection/community/), and `find()` in [`corrected_points.py`](scoring/corrected_points.py)

### 2. Score

A language model reads each post and gives it one of five values from -1 to +1 on every axis. `0` means the middle. `null` means the post does not say. The model is not told which community a post came from. The axes are an input and can be anything, but one of them has to be support against opposition.

Code: [`opinion_points.py`](scoring/opinion_points.py)

### 3. Count

Only posts that take a side count toward the support share. For guns the counts are 37 supporting of 52 on Bluesky, 18 of 32 on Hacker News and 6 of 36 on Nostr. Many posts can be read for stance alone to make these counts larger, without scoring them on the other axes.

Code: `counts()` in [`corrected_points.py`](scoring/corrected_points.py), and the totals in [`counts_after.json`](calibration/more-posts/counts_after.json)

### 4. Estimate US opinion

Each community is treated as a mix of progressives and conservatives. For one issue, let $L$ and $C$ be the support among progressives and conservatives, and $w_j$ the share of progressives in community $j$.

$$
m_j = w_j L + (1-w_j)C
$$

$$
\mathrm{logit}(\zeta_j) = g_j\mathrm{logit}(m_j) + e_j,\qquad e_j \sim N(0,\sigma_j^2),\qquad y_j \sim \mathrm{Binomial}(n_j,\zeta_j)
$$

$$
\pi = 0.522L + 0.478C
$$

- $y_j$ of the $n_j$ posts that take a side support the issue, and $\zeta_j$ is the support rate behind them.
- $g_j$ is how much a community exaggerates its majority, and $\sigma_j$ is the error that remains.
- $\pi$ is the estimated support in the whole country. The weights are the two parties' shares among US adults who lean to either one.

The values of $w_j$, $g_j$ and $\sigma_j$ are learned from 22 issues that have published polls. Polls on the issue being estimated are left out, so the code never looks up its own answer. The estimate is the median of $\pi$, and the range covers 2.5% to 97.5%.

Code: [`ratio_model.py`](calibration/composition/ratio_model.py), called by `estimate()` in [`corrected_points.py`](scoring/corrected_points.py)

### 5. Select representative comments

1. The requested number is split into support and opposition by the estimate. Comments in the middle keep the share they had in the collected posts.
2. Within each side, comments are picked one at a time so that the scores on the other axes and the mix of communities stay as close as possible to all collected comments on that side.
3. If one side has too few comments, fewer are returned. Comments are never invented or copied to fill a gap.

Code: [`representative_comments.py`](scoring/representative_comments.py) collects and scores on request. [`prepared_samples.py`](scoring/prepared_samples.py) picks from comments scored in advance and needs no AI when the issue and axes match.

## How accurate it is

We estimated 109 issues one at a time, each time leaving that issue out of the learning, and compared the result with a published poll.

| Method | Mean absolute error |
|---|--:|
| Community posts without correction | 24.9 percentage points |
| Answering 50% for every issue | 16.9 percentage points |
| This method | **14.5 percentage points** |
| This method without reading any posts | 14.5 percentage points |

- **The estimate is experimental.** It is much closer to the polls than raw community posts, but that gain comes from knowing which political side a claim belongs to. Reading the posts added no measurable accuracy.
- The 95% range contained the poll for 94 of 109 issues (86%). The ranges are wide, so always show them with the estimate.
- It fails most on claims from the conservative side that a majority of all Americans supports, such as limits on transgender athletes (poll 82%, estimate 25%).

## What to keep in mind

- **Only the balance of support and opposition is corrected.** Aggressiveness, emotion, evidence and every other axis keep the distribution of the collected comments.
- Claude read and labeled the posts once. No person has checked those labels.
- The comments are in English and the polls are American. The result says nothing about other countries.
- "Representative" refers to the scores. It does not promise that every reason people give is covered.
- Scoring new posts with a real AI connected has not been run from start to finish. That path was checked with made-up answers.

## Data

| Data | In this repository |
|---|---|
| 19,194 opinions by UK adults, with the agreement each writer chose | Full text |
| 24,574 posts and comments from five openly licensed forums | Full text |
| Hacker News, Bluesky, Nostr and Lemmy posts | Ids and a script that fetches the texts again |
| Reddit and Marginal Revolution posts | Ids, counts per issue and a fetch script for each |
| Poll values and support rates by population group | Values only |
| The scored comments that step 5 selects from | Not included, because they contain texts we may not redistribute |

Columns, licenses and examples are in the [data README](data/README.md).

## Run it on real comments

```python
import sys; sys.path.insert(0, 'opinion-tools/scoring')
from prepared_samples import Samples

samples = Samples('SAMPLE_FOLDER')                      # comments scored in advance, one file per issue
result = samples.serve(topic, axes, 40, issue='guns')   # no AI needed if the axes match the sample

result['points']       # the selected comments, with text, scores and source
result['correction']   # the estimate, its range, and the support share before and after
result['selection']    # requested and selected numbers, and whether it fell short
```

For an issue without a prepared sample, `run(topic, axes, count, ask, db_dir)` in `representative_comments.py` performs all five steps. It needs the community databases and `ask`, a function that sends a prompt to a language model and returns the answer.

Tests use invented comments and run without an AI:

```sh
cd opinion-tools/scoring
python3 test_opinion_points.py
python3 test_corrected_points.py
python3 test_representative_comments.py
python3 test_prepared_samples.py
```

## Where to find details

You only need these to change or check a part. Notes marked * are in Korean, as are the code comments and some identifiers.

| Folder | What it holds | Details |
|---|---|---|
| `scoring/` | Scoring, correction, selection and group statistics | [Formats and commands](scoring/README.md), [correction](scoring/CORRECTED.md)\*, [selection](scoring/REPRESENTATIVE.md)\* |
| `calibration/` | The formula and the experiments that led to it | [Formula](calibration/composition/METHOD.md)\*, [result on 22 issues](calibration/composition/RESULT.md)\*, [papers](calibration/evidence/METHOD_PAPERS.md)\* |
| `data/` | Public databases and the issue matrix | [Data](data/README.md), [evaluation on 109 issues](data/issue-matrix/REPORT.md)\* |
| `collection/` | Scripts that build one database per source | [Collection](collection/README.md) |
