# Does adding posts for the statistics help? (2027-01-01)

We separated the comments shown as representatives (few, scored on every axis in advance) from the posts used only to compute the share (many, read only for stance). This experiment adds more of the second kind.

## What we did

- From posts found with neutral search terms, we drew 1,497 more posts on 12 issues at random within each community. Posts already read and Truth Social were left out.
- Claude read each post once and recorded only support, oppose or neither. Posts that only touch the topic or insult someone without a view on the issue were not counted. For long posts only the first 150 and last 85 characters were read. No person checked the labels.
- 410 posts (27%) expressed a stance. Across all 22 issues the number rose from 818 to 1,228.

## Results (`compare.py`, leaving out one issue at a time and comparing it with its poll)

| The 12 extended issues | Before | After |
|---|---|---|
| Posts with a stance | 286 | 696 |
| Mean error of the uncorrected share | 26.8 pp | 19.7 pp |
| Mean error of the corrected share | 11.6 pp | 11.3 pp |
| Mean width of the 95% range | 34.2 pp | 33.2 pp |
| Issues whose range contains the poll | 10 | 10 |

- The uncorrected share moved clearly closer. Values that jumped by chance on issues with only 15 posts settled down.
- The corrected share barely changed. The difference of -0.3 pp (95% range -1.9 to 0.8) may be chance.
- Ten times as many posts with the same shares would narrow the range only from 33.9 to 32.7 pp (`gain.py`). The remaining error does not come from the number of posts. It comes from communities departing from the US average differently on each issue.
- Issues that were far off stay far off with more posts: transgender athletes 30% (poll 82%), remote work 64% (85%), religion in schools 36% (51%). Many posts on transgender topics support rights in general and do not discuss athletes, so they answer a different question from the poll.

Files: `counts_before.json` and `counts_after.json` (supporting posts and posts with a stance per community: b Bluesky, h Hacker News, t Truth Social, n Nostr), `result.json`. There is no post text.
