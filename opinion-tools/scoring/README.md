# Turn supplied axes into points for "the wider internet"

This module does not choose axes. It scores real posts from the database on the axes it is given and returns point data. The screen and the calculation of the red box on it are not included.

Some values, such as genre and group names, are Korean strings in the code. They are shown below with their meaning and must be written in Korean.

## Input (for example, spec_phone.json)

```json
{"version":"axis-points-1","topic":"Ban phones in school","post":"Text of the post (optional)",
 "search":[["phone","휴대폰"],["school","학교"],["ban","금지"]],
 "axes":[{"id":"stance","name":"Stance","low":"Oppose","high":"Support"}],
 "options":{"candidates":400,"max_source_share":0.35,"genres":["인터넷"],"seed":1}}
```

- `low` is the meaning of -1 and `high` the meaning of +1. The number and content of the axes are free.
- `search`: finds posts that contain at least one word from every group. The first group must match in the text itself. Without `search`, `run()` asks the AI to create it.
- `search_more` (optional): additional sets of search groups. Posts that match `search` are used first, and the remaining places are filled from these.
- `read_chars` (optional, default 900): number of characters of each post shown to the AI.
- `genres`: `인터넷` (internet, the default), `과제 글` (school assignments), `청원·공공 의견` (petitions and public comments), `설문·연구` (surveys and research). Assignments are written in a much milder tone, so mixing them in shifts the aggressiveness axis (average for posts on school phones: assignments -0.69, debate.org -0.21, Hacker News -0.16).

## Use

```python
from opinion_points import run
data = run(spec, ask, 'DB folder', scored_by='model name')   # ask(prompt) -> the AI's answer as a string
```

To run everything with one command (search → score six prompts at a time → check → retry only missing posts → merge):

```
python3 opinion_points.py run spec.json points.json --db DB_FOLDER --cache scores.db
```

- The default AI is a signed-in Claude Code (`claude -p`, sonnet). To use another AI, pass `--ask 'command'` (a command that reads the prompt from standard input and prints the answer) and `--by 'model name'`. Always change `--by` together with the AI, or the cached scores will mix.
- With `--cache`, posts already scored by the same AI for the same topic and axes are not sent again. If a run stops, the finished scores are kept.
- `usage` in the result records the number of requests, characters and elapsed time. Token counts appear only if the AI reports them.
- Verified: the whole flow with a fake AI that returns stored answers. An automatic run connected to a real AI has not been tried yet.
- Rough usage: 200 posts need about 50,000 to 60,000 input tokens and about 7,000 output tokens, not counting thinking tokens.

To call the AI by hand: `find spec.json c.json --db FOLDER` → `prompts c.json p/` → save the answers as `p/0000.answer.json` and so on → `merge c.json p/ points.json`

Score the captured comments with `score_prompts()` and `read_answer()` too, so that they follow the same standard as the gray points.

## Output

- `points[]`: `id` (string), `text`, `context` (title the post was written under), `group` (`학생` student, `비학생` non-student, `미상` unknown), `group_confidence`, `genre`, `year`, `lang`, `source{name,url,license}`, `on` (always true, because only posts that state an opinion on the topic are returned), `scores{axis id: -1 to +1, or null}`
- `null` means "cannot be told from the post alone". It is different from 0, the middle. Leave these points out when the screen uses that axis, and show how many were left out.
- `counts`: `matched` (posts that matched the words), `judged` (posts read), `failed` (dropped because the AI's answer was invalid), `off_topic`, `points`, `null_by_axis`
- The distribution is that of the posts in the database. It is not the distribution of public opinion.

## Group statistics and missing opinions (point_stats.py)

```
python3 point_stats.py groups points.json --by group -o stats.json
python3 point_stats.py missing points.json comments.json -o missing.json
```

- `groups`: number of posts, share on each side with a 95% range, and a five-step distribution for each group. Any key in the points works, for example `--by school`. Groups with fewer than 20 posts are marked as insufficient (`enough=false`) and get no shares.
- `differences`: the plain difference, and the difference within the same source. Writers and tone differ between sources, so report a group difference only when it is `clear`, meaning it also holds within the same source.
- `missing`: one region (the red box) with many outside posts and few comments, and its representative posts. `comments.json` has the same format and holds the comments scored on the same axes. Posts from the same discussion are removed from the outside posts. If `clear` is false the gap may be chance, so the screen must not present it as certain.
- For posts in a region chosen on the screen, use `missing(ref, comments, axes, box=[[-1,-.5],[0,.5],[-1,0]])`.
- Sites differ in atmosphere, so a missing opinion may only be a difference between sites. For example, a Hacker News discussion on phones gives `clear=true` against all sources (0.9% probability of chance) but false against Hacker News alone (63%). Always state what the result was compared with.
- `--only group=학생` or `--only source.file=해커뉴스_학교·청소년·AI` narrows the outside posts.

## More tools

How these fit together is explained in the [opinion-tools README](../README.en.md).

- [CORRECTED.md](CORRECTED.md) (Korean): `corrected_points.py` selects real posts so that their support share matches the estimated US opinion
- [REPRESENTATIVE.md](REPRESENTATIVE.md) (Korean): `representative_comments.py` selects as many representative comments as the screen shows. `prepared_samples.py` does the same from samples scored in advance, without calling an AI when the issue and axes match
- [COMPARISON.md](COMPARISON.md) (Korean): `comparison.py` finds opinions that are absent or lacking in a thread and stacks filters. It searches every region, holds back gaps that may be chance, and weights the outside posts by the estimated split. Prefer it to `point_stats.py missing`, which compares raw posts and returns a single region
- [FILL.md](FILL.md) (Korean): `fill.py` adds scored comments to the side that is short. `stance_rules.py` sorts posts into support and opposition by word combinations
- [COLLECT.md](COLLECT.md) (Korean): `issue_list.py` lists issues and `pick_sides.py` collects up to 100 posts per side, both without an AI
- [AXES.md](AXES.md) (Korean): the common axes and their scoring rubric

## Files

- `spec_phone.json`, `spec_phone_4axes.json`: example input for the topic "Ban phones in school"
- `spec_rights_internet.json`, `spec_rights_petition.json`: example input for the topic "Should students' rights or teachers' authority be respected more?"
- Tests: `python3 test_opinion_points.py`, `python3 test_point_stats.py`. All posts used in the tests are invented.
- Scored results (`points_*.json`) and example comments contain real posts, so they are not in this repository.
- `opinion_points.py` reads the table structure of our original per-source opinion databases. Pass their folder with `--db`.
