# Material collected to choose the statistics

The three documents are in Korean.

- [METHOD_PAPERS.md](METHOD_PAPERS.md): comparison of papers on correcting skewed samples
- [FORMULA.md](FORMULA.md): recommended formula, its basis and a check of each part (`check_terms.py`)
- [COMMUNITIES.md](COMMUNITIES.md): characteristics of each community's users
- `split.py`: sets aside 10 issues for later testing, before any values were looked up
- `polls.py`, `polls.json`: poll values for the issues used for learning

Polls are used as support ÷ (support + oppose), without "don't know". Issues whose opposing share could not be confirmed are left empty. We chose one question per issue, so when posts are read only the stance on that same question may be counted. The value for police comes from an article that reported the pollster's (YouGov) result.
