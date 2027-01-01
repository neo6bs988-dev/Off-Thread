# Correction that learns shift and stretch from other issues (2026-12-31)

We replaced the temporary correction (pulling toward 50%) with a formula from a recent paper and compared it with polls again. **It did not become more accurate. What we gained is a 95% range for each issue.**

| Mean error (pp) | 12 random issues | 14 debate.org issues (MRP values) | 14 debate.org issues (all members) |
|---|--:|--:|--:|
| Before correction | 16.1 | 8.5 | 9.3 |
| 50% for every issue | 15.4 | 9.6 | 9.6 |
| Previous method | 8.4 | 7.3 | 8.1 |
| **New method** | **9.2** | **7.5** | **8.4** |
| New method without the progressive–conservative direction | 8.5 | 7.2 | 8.2 |
| Version closer to the paper | 10.7 | 18.0 | 20.0 |
| Issues whose poll value is inside the new method's 95% range | 12 / 12 | 13 / 14 | 13 / 14 |

- All differences between the new method and the others are within chance. On the 12 issues the difference is −6.9 from the uncorrected values (95%: −14.4 to +0.1) and +0.8 from the previous method (−2.4 to +4.1).
- The 95% ranges are wide, 36 to 42 pp on average. Only for two of the 12 issues, health coverage and gambling, can we say which side has the majority.
- Bluesky clearly leans progressive (b 1.24, 0.40 to 2.10). Hacker News does not clearly lean either way (b 0.44, −0.30 to 1.18). Even so, including the direction did not reduce the error in this data.
- The paper's two conditions cannot be solved reliably with 11 to 13 issues. In some cases there was no solution or it lay on the boundary (`paper_fit_range` in `result.json`). The paper used 436 electoral districts. The large error of this version does not mean that the paper's method is bad.
- The new method met the criteria written in METHOD.md in advance (error no more than 1 pp worse, and a range that is right at least 80% of the time), so it became the default. It has since been replaced, first by the [composition](../composition/) formula and now by the [embedding axis](../embedding-axis/) formula.

## Limitations

- The poll values for both datasets were known before the method was chosen. It has to be checked on issues it has never seen.
- The 12 issues have only 407 posts with a stance, and Claude scored them once. Scoring error is not included in the ranges.

## Run

`pip install numpy scipy` → `python3 test_model.py` (check with made-up data) → `python3 evaluate.py` (about 50 seconds, writes `result.json`)

- PAPERS.md (Korean): papers read, and how much of each
- METHOD.md (Korean): the formula, changes from the paper and decision criteria, all set before scoring
