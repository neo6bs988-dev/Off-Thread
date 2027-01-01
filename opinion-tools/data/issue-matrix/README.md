# Issue × group matrix and correction variables

To learn what explains the gap between support in community posts and US opinion, we extended the issues from 22 to 119, built a matrix of support rates by population group and decomposed it. Results are in [REPORT.md](REPORT.md). The criteria set in advance and the later changes are in [METHOD.md](METHOD.md). Both are in Korean.

## issue_matrix.db (SQLite)

| Table | Contents |
|---|---|
| issues | Issues: 97 `new` (added here), 22 `learned` (used before) and 98 `gss` (national survey questions without community posts). Flags for progressive, restriction, change and government, and whether a poll was found |
| cells | Support rate per issue and group, with number of people, standard error, pollster, period, question and address. Groups without a value have no row |
| community | Per issue and community (b Bluesky, h Hacker News, n Nostr): supporting and opposing posts, emotional intensity, aggressiveness, length, share of replies and likes |
| traits, axes, loadings | Size of each group trait, axis scores of the questions and axis values of the groups |
| variables | r, 95% range, p and q for each variable |

## What is included and why

- GSS is included because polls on the community issues mostly report only party groups, which leaves the matrix nearly empty. A decomposition needs a matrix with few gaps, and GSS raw data is public.
- Ten issues without a poll were kept. When a value is found, add it to `polls.tsv` and run the steps again.
- Post texts, addresses, post ids and per-post scores are not included. Questions that are effectively the same as the 10 issues held out for testing, and Truth Social posts, are not included either.

## Run it again

`gss_matrix.py <table.pkl>` → `build_db.py` → `decompose.py` → `current_formula.py <calibration path>` → `variables.py` → `models.py` → `make_report.py`

`current_formula.py` runs the previous formula in [`calibration/composition`](../../calibration/composition/), so pass the path of the `calibration` folder. The GSS table is the public 1972–2024 file reduced to 2014 and later.
