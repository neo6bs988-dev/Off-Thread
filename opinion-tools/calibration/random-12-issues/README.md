# 12 random issues: community posts compared with polls (2026-12-31)

Claude read and scored 1,066 Bluesky and Hacker News posts once, and we compared the result with opinion polls. No person checked the scores.

`python3 compare.py` rebuilds the table and `result.json` from `counts.json` (supporting and opposing posts). The per-post scores (`labels.json`) are not included.

- Mean error: 16.1 pp before correction and 8.4 pp after it. Answering 50% for every issue gives 15.4 pp.
- Scoring was finished before the poll texts were opened. However, some figures, such as those for labor unions and guns, were visible in search result titles while we looked for polls.
- For Ukraine we used the question "maintain or increase military support 61 / reduce or stop 33". The question on sending more weapons (49 in favor) was published without an opposing share. Assuming about 50% for that question gives 17.4 before and 8.4 after.
- Guns were computed as "stricter 56 / less strict 15 + keep as now 27". Without "keep as now" the overall mean goes from 16.7 to 10.1, and the 95% range crosses 0.
- Gambling is "good for society 7 / bad 43", leaving out the 50% who said neither.

## Files

- `compare.py`, `by_community.py`: run with `counts.json` alone. They need numpy
- `pick.py` (selects issues), `sample.py` (draws posts), `rubric.md` (scoring rubric, in Korean)
- `pick_balanced.py`, `make_xlsx.py`: build a corrected sample. They need the community post databases and `labels.json`, which contain real posts or post ids and are not in this repository
