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

The output is the estimate and the selected comments. Run this example from the repository root. It needs numpy, but no AI and no extra data.

```sh
pip install numpy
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
| Estimated US support | 50.6% |
| 95% range of the estimate | 11.9% to 88.6% |
| Support among the selected comments that take a side | 4 of 7 (57.1%) |

Comments come in whole numbers, so a small selection differs slightly from the estimate.

## How it works

```mermaid
flowchart TD
    A["1. Collect community posts on an issue"] --> B["2. Score each post on the axes"]
    B --> C["3. Count support and opposition per community"]
    C --> D["4. Estimate US support and its 95% range"]
    B --> X["Embedding difference between supporting and opposing posts"]
    X --> D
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

Posts in a community lean away from public opinion. We learn this lean from 179 issues that have polls and apply it to new issues. **Nobody labels a side as progressive or conservative.** The axis that moves with the lean is found in the embeddings of the posts.

**① Turn posts into vectors.** The sentence embedding model all-MiniLM-L6-v2 maps each post $a$ to a 384-dimensional unit vector $u_a$. With $P_i$ and $N_i$ the supporting and opposing posts on issue $i$:

$$
x_i = \frac{1}{|P_i|}\sum_{a\in P_i} u_a - \frac{1}{|N_i|}\sum_{a\in N_i} u_a
$$

The topic is present in both means and cancels out. What remains is the direction that separates the two sides.

**② Find the axis of the lean.** In community $c$, $k_{ic}$ of the $n_{ic}$ posts that take a side support the issue, and $p_i$ is the support in the poll. The lean $y_{ic}$ is approximated by a rank-one model.

$$
y_{ic} = z_{ic} - \mathrm{logit}(p_i) \approx (x_i^\top w)v_c,\qquad z_{ic} = \mathrm{logit}\frac{k_{ic}+0.5}{n_{ic}+1}
$$

Here $w$ is an axis in the embedding space and $v_c$ is how strongly community $c$ leans along it. With the issues stacked as rows of $X$ and $Y$, $w$ is the first left singular vector of $X^\top Y$. Among unit vectors, it gives the largest cross-product between $Xw$ and $Y$. We fit $v_c$ by least squares (PLS with one component). There are more dimensions (384) than issues, so learning every coefficient separately would overfit. That is why the model is limited to one axis.

**③ Combine it with the support rates.** The $z_{ic}$ of the three communities and the lean predicted by the axis enter a ridge regression that predicts the poll.

$$
\mathrm{logit}(\hat p_i) = \sum_c a_c z_{ic} + \sum_c b_c (x_i^\top w)v_c
$$

$$
(\hat a,\hat b) = \arg\min_{a,b} \sum_i \left(\mathrm{logit}(p_i) - \mathrm{logit}(\hat p_i)\right)^2 + \lambda\left(\lVert a\rVert^2+\lVert b\rVert^2\right)
$$

The variables are scaled before the penalty is applied. Posts say only a little about public opinion, so the penalty $\lambda$ shrinks the coefficients toward 0 and the estimates move toward 50%. There is no intercept, so swapping support and opposition turns the estimate into exactly $1-\hat p$.

**④ Cross-validate by cluster.** Similar issues form one cluster, for example the 6 issues about guns. $\lambda$ is the value with the smallest error when whole clusters are left out. To estimate a new issue, the clusters on the same topic are left out and $w$, $v$, $a$ and $b$ are learned again, so the code never sees the poll that would be the answer.

**⑤ 95% range.** The errors $|\mathrm{logit}(p_i)-\mathrm{logit}(\hat p_i)|$ from step ④ are sorted, and the $\lceil 0.95(m+1)\rceil$-th smallest is the half-width. $m$ is the number of issues used for learning.

If there are fewer than three supporting or three opposing posts, or the embedding model is not installed, $x_i=0$ and only the support rates are used. The result then says `axis_used: false`.

Code: [`model.py`](calibration/embedding-axis/model.py), called by `estimate()` in [`corrected_points.py`](scoring/corrected_points.py)

### 5. Select representative comments

1. The requested number is split into support and opposition by the estimate. Comments in the middle keep the share they had in the collected posts.
2. Within each side, comments are picked one at a time so that the scores on the other axes and the mix of communities stay as close as possible to all collected comments on that side.
3. If one side has too few comments, fewer are returned. Comments are never invented or copied to fill a gap.

Code: [`representative_comments.py`](scoring/representative_comments.py) collects and scores on request. [`prepared_samples.py`](scoring/prepared_samples.py) picks from comments scored in advance and needs no AI when the issue and axes match.

## How accurate it is

We estimated 179 issues, each time leaving out the whole cluster of similar issues, and compared the results with published polls.

| Method | Mean absolute error |
|---|--:|
| Community posts without correction | 25.6 percentage points |
| Answering 50% for every issue | 17.4 percentage points |
| Previous formula (a person labels the progressive side) | 15.6 percentage points |
| **Current formula (support rates + embedding axis)** | **15.1 percentage points** |
| Ridge on support rates alone, without the axis | 14.9 percentage points |

- **The embedding axis did not reduce the error.** The last three methods are about equally accurate, and the difference from the previous formula (-0.5 points, 95% range -1.3 to 0.5) may be chance. The advantage of the current formula is not accuracy. It is that nobody has to label a side as progressive or conservative.
- It is 2.3 points more accurate than answering 50% every time (95% range 0.9 to 3.4).
- **It cannot say with confidence which side has the majority.** The 95% range contained the poll for 171 issues (95.5%), but it is 75 points wide on average. For all 179 issues the range includes 50%. Always show the range with the estimate.
- It cannot fix issues on which the communities differ strongly from the public. For limits on transgender athletes the poll is 81.5% and the estimate 32.4%.

### What we found about the embedding axis

- Although no side was labeled, the axis correlates 0.44 with our progressive label. Its cross-validated $R^2$ for the lean is 0.12 (permutation test, q = 0.0025 after correction for multiple comparisons).
- An axis learned from 103 issues also predicted the lean on 76 new issues, with an $R^2$ of 0.09 (p = 0.001). It was not confirmed on the 22 issues whose topics do not overlap with the learned ones ($R^2$ 0.01, p = 0.19).

Full results are in [RESULT.md](data/issue-matrix/embedding/RESULT.md) (Korean).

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

For an issue without a prepared sample, `run(topic, axes, count, ask, db_dir)` in `representative_comments.py` performs all five steps. It needs the community databases and `ask`, a function that sends a prompt to a language model and returns the answer. To use the embedding axis on a new issue, download the model (90 MB) once.

```sh
pip install onnxruntime tokenizers
python3 opinion-tools/calibration/embedding-axis/embedder.py
```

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
| `calibration/` | The formula and the experiments that led to it | [Current formula](calibration/embedding-axis/METHOD.md)\*, [previous formula](calibration/composition/METHOD.md)\*, [papers](calibration/evidence/METHOD_PAPERS.md)\* |
| `data/` | Public databases and the issue matrix | [Data](data/README.md), [embedding axis tests](data/issue-matrix/embedding/RESULT.md)\*, [evaluation of the previous formula](data/issue-matrix/REPORT.md)\* |
| `collection/` | Scripts that build one database per source | [Collection](collection/README.md) |
