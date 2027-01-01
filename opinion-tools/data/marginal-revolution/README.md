# Marginal Revolution post ids and counts by issue

Ids of 120,141 posts and comments on social issues from the economics blog [Marginal Revolution](https://marginalrevolution.com), from January 2020 to December 29, 2026, a script that fetches them again, and counts by issue. **The texts are not here.**

## Terms of use

We downloaded the [archive the site itself released for AI and research](https://marginalrevolution.com/ai-archive/). It states no license that allows redistribution, so the texts are not in the repository. Do not redistribute the texts you fetch either.

## Files

| File | Contents |
|---|---|
| `post-ids.txt.gz` | Ids of posts (`p`) and comments (`c`), in shuffled order and without issues |
| `posts_by_issue.csv` | Post counts per issue. `issue_set` 38 refers to the issues in [`issues.py`](../../collection/community/issues.py), 97 to the issues added for the issue matrix |
| `communities.csv` | Total posts and posts that matched an issue word |
| `fetch.py` | Fetches the texts again from the ids |

`word_in_text` counts posts with an issue word in the text. `word_in_thread_title_only` counts comments with an issue word only in the post title. One post can belong to several issues.

## Fetch the texts

```sh
python3 opinion-tools/data/marginal-revolution/fetch.py
```

The script downloads about 380 MB. The result is `opinion-tools/data/local/marginal-revolution.local.db`, which Git ignores.

## Limitations

- **These are comments by readers of an economics blog.** They do not represent a whole population. The description of the readers as center to center-right comes from the [source document](../../../docs/COMMUNITY_SOURCES.md). We did not measure it.
- **Posts were found by words and not filtered by reading.** Some only mention an issue word.
- 2,812 blog posts were written by the site's authors. To see only comments, use rows where `comments.kind` is `comment`.
- Several posts by one person cannot be told apart, because writer names were not stored.
- We removed 614 posts with sexual or demeaning language or about a person's illness or harm.
- The data mixes seven years. Match the period before comparing it with a poll.
