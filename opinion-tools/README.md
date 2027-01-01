# opinion-tools

Python code that collects comparison opinions (students and non-students), scores them on supplied axes, computes statistics and compares the results with opinion polls. No other code in this repository uses this folder yet.

- [`scoring/`](scoring/README.md): turns posts into points on supplied axes, and computes statistics per group
- [`calibration/`](calibration/): experiments that compare the support share in community posts with opinion polls and correct it
- [`collection/`](collection/README.md): collects posts source by source into SQLite files
- [`data/`](data/README.md): public opinion and comment databases, and code that fetches the posts and comments of the other communities again

The code does not come with real posts, links to posts, post ids or per-post scores. `data/` is the only exception. It holds posts and comments that may be redistributed, and the ids needed to fetch the others again. Each folder's README lists the material it needs.

## From community posts to corrected comments

The code below corrects the support share in community posts toward an estimate of US opinion, then selects real comments that match it.

```mermaid
flowchart TD
    A["Scored community posts"] --> B["Supporting and opposing posts per community"]
    B --> C["ratio_model.py: estimated US support share and 95% range"]
    C --> D["corrected_points.py: points for the wider internet"]
    C --> E["prepared_samples.py: the requested number of comments"]
```

| Step | Code | Input | Output |
|---|---|---|---|
| 1. Estimate | [`ratio_model.py`](calibration/composition/ratio_model.py), called through `estimate()` in [`corrected_points.py`](scoring/corrected_points.py) | Per community, the number of supporting posts and of posts with a stance, and which end of the axis is the progressive side | `share` (estimated US support), `low` and `high` (95% range), `without_posts` (estimate without reading posts), `polls_left_out` |
| 2a. Select points | `correct()` in [`corrected_points.py`](scoring/corrected_points.py) | Scored points and the spec | The same point format, with real posts selected so that support and oppose match `share`, and a `correction` record |
| 2b. Select comments | `Samples.serve()` in [`prepared_samples.py`](scoring/prepared_samples.py) | Issue, axes and number of comments | Up to that many real comments with text and axis scores, matching the same kind of estimate, and a `selection` record |

Step 1 models each community as a mix of progressives and conservatives. It learns each community's mix, exaggeration and remaining error from 22 issues with published polls, and leaves out polls on the issue being estimated. The formula is in [`composition/METHOD.md`](calibration/composition/METHOD.md) (Korean).

Step 1 runs with this repository alone. It needs numpy and scipy. Run this from the repository root:

```python
import json, sys
sys.path.insert(0, 'opinion-tools/scoring')
from corrected_points import estimate

# [supporting posts, posts with a stance] for b Bluesky, h Hacker News, t Truth Social, n Nostr
counts = json.load(open('opinion-tools/calibration/more-posts/counts_after.json'))['guns']['cells']
spec = json.load(open('opinion-tools/scoring/spec_guns.json'))
print(counts, estimate(counts, spec))
```

Step 2 needs posts that are not in this repository. `corrected_points.py` reads scored points, and `prepared_samples.py` reads a folder of samples scored in advance. Commands and formats are in [`CORRECTED.md`](scoring/CORRECTED.md) and [`REPRESENTATIVE.md`](scoring/REPRESENTATIVE.md) (both Korean).

### Limits

- Only the support share is corrected. Emotional intensity, aggressiveness, evidence and every other axis keep the scores the posts were given.
- The estimate is experimental. Its mean error was 14.5 percentage points on 109 issues, and reading the posts added no measurable accuracy ([report](data/issue-matrix/REPORT.md), Korean). Show the 95% range with the share.
- Posts are never invented or copied to fill a gap. If one side has too few posts, fewer are returned.
- Automatic scoring of new posts has not been run with a real AI connected. The flow was checked with stored answers.

## Language

The READMEs are in English. Detailed method notes, code comments and some identifiers are still in Korean.
