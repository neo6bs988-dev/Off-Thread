# Reddit post ids and counts by issue

Ids of 58,165 posts and comments on social issues from 11 subreddits in December 2025, a script that fetches them again, and counts by issue. **The texts are not here.**

## Terms of use

- **Non-commercial use only.** We use this data only to compute opinion statistics for this competition project.
- Source: [Binxk/pushshift-reddit](https://huggingface.co/datasets/Binxk/pushshift-reddit). The page states no license for the posts and asks users to follow Reddit's terms, which forbid automated collection without prior consent. We did not scrape Reddit and used an archive that was already public, but we do not have Reddit's permission.
- Posts belong to the people who wrote them. Do not upload the fetched texts to the repository or redistribute them.
- Opening a post by its id shows the writer's account. For that reason the ids carry no issue or date, and their order is shuffled. Do not use this list to find or classify particular people.

## Files

| File | Contents |
|---|---|
| `post-ids.txt.gz` | Ids of posts (`t3_`) and comments (`t1_`) |
| `posts_by_issue.csv` | Post counts per subreddit and issue. 0 means no posts. `issue_set` 38 refers to the issues in [`issues.py`](../../collection/community/issues.py), 97 to the issues added for the issue matrix |
| `communities.csv` | Total posts in the month and posts that matched an issue word, per subreddit |
| `fetch.py` | Fetches the texts again from the ids |

`word_in_text` counts posts with an issue word in the text. `word_in_thread_title_only` counts comments with an issue word only in the thread title. One post can belong to several issues. The counts leave out 4,059 posts written by bots.

## Fetch the texts

You need `zstd` and `ripgrep`. The script downloads about 56 GB, keeps only the lines it needs and does not store the original. It took 9 minutes in our environment and needs about 2 GB of disk space.

```sh
python3 opinion-tools/data/reddit/fetch.py
```

The result is `opinion-tools/data/local/reddit.local.db`, which Git ignores. Its tables are `threads`, `comments` and `comment_issues`.

## Subreddits

| Subreddit | Posts in the month | Posts on issues |
|---|--:|--:|
| r/moderatepolitics | 11,944 | 3,589 |
| r/NeutralPolitics | 173 | 11 |
| r/centrist | 29,168 | 9,364 |
| r/AskConservatives | 75,636 | 17,380 |
| r/Conservative | 31,230 | 7,403 |
| r/Libertarian | 6,142 | 1,274 |
| r/college | 6,038 | 204 |
| r/GenZ | 85,917 | 5,491 |
| r/Teachers | 110,390 | 7,097 |
| r/education | 5,800 | 651 |
| r/Parenting | 81,286 | 1,642 |

Subreddits for teenagers were not included.

## Limitations

- **Posts were found by words and not filtered by reading.** Some only mention an issue word.
- **Deleted posts are missing.** We left out 139,535 posts marked as deleted by the writer or a moderator. If moderators removed more opinions from one side, the shares in the remaining posts are skewed accordingly.
- We removed 225 posts with sexual or demeaning language or about a person's illness or harm.
- Several posts by one person cannot be told apart, because writer names were not stored.
- The data covers one month and leans toward that month's news. For example, there are many posts about Venezuela.
- Subreddit users do not represent a whole population.
