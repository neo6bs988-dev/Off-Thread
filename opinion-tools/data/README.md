# opinion-tools/data

The **public release** of our database of opinions on social issues. Where redistribution is allowed, the posts and comments themselves are included. For the other communities there are post ids and a script that fetches the posts and comments again onto your own machine. No other code in this repository reads this folder yet.

## Contents

| File | Contents | Size |
|---|---|--:|
| `uk-policy-questions.db` | 19,194 opinions written by UK adults on 2,263 policy questions, with the agreement each writer chose. **Full text included** | 8.6 MB |
| `board-comments.db` | 24,574 posts and comments from 876 threads on five forums. **Full text included**, with each reply linked to its parent | 15.4 MB |
| `fetch.py` | Fetches posts and comments again from the ids below and builds a database | 15 KB |
| `post-ids/` | Ids of 510,984 Hacker News, 85,477 Bluesky and 30,879 Nostr posts, and of 28 Lemmy threads | 4.6 MB |
| `community-stats/communities.csv` | Total posts and years covered, per community | 1 KB |
| `community-stats/posts_by_issue.csv` | Post counts for 10 communities × 38 issues. 0 means no posts | 20 KB |
| `community-stats/posts_by_month.csv` | Post counts per community and month | 10 KB |
| `issue-matrix/` | [Support rates per issue and population group](issue-matrix/README.md) | |
| `reddit/` | [Reddit post ids and counts](reddit/README.md) | |
| `marginal-revolution/` | [Marginal Revolution post ids and counts](marginal-revolution/README.md) | |

## Try the comments

You only need Python. Run this from the repository root.

```python
import sqlite3

db = sqlite3.connect('opinion-tools/data/board-comments.db')

# Self-driving cars: each parent post next to a reply to it
for source, parent, reply, url in db.execute('''
    select t.source, p.text, c.text, c.url
    from comments c
    join comments p on p.id = c.parent_id
    join threads t on t.thread_id = c.thread_id
    join comment_issues i on i.comment_id = c.id
    where i.issue = 'self_driving' and i.basis = 'text'
    limit 3'''):
    print(source, url, '\n  parent:', parent[:100], '\n  reply:', reply[:100])
```

## Fetch the other communities

Posts on Hacker News, Bluesky, Nostr and Lemmy belong to the people who wrote them, so they are not in this repository. `fetch.py` downloads them from official APIs and public datasets and creates `opinion-tools/data/local/<name>.db`, which Git ignores. Its tables are almost the same as in `board-comments.db`.

```sh
pip install pyarrow websocket-client
python3 opinion-tools/data/fetch.py hackernews --months 2026-08   # one month, about 20 seconds
python3 opinion-tools/data/fetch.py hackernews                    # everything, downloads about 900 MB
python3 opinion-tools/data/fetch.py bluesky --limit 500           # the first 500 only
python3 opinion-tools/data/fetch.py bluesky                       # everything, takes over an hour
```

| Name | What it fetches | Good to know |
|---|---|---|
| `hackernews` | Comments and all replies to them | Needs `pyarrow`. Downloads from a [public copy](https://huggingface.co/datasets/open-index/hacker-news), and uses the official API for recent comments missing from the copy |
| `bluesky` | Posts and all replies to them | Only posts that still exist can be fetched. `--no-replies` skips the replies and is faster |
| `nostr` | Posts, and replies from recent months | Needs `websocket-client`. Public relays delete old posts, so old replies are not available. Retries a few times when a relay is busy |
| `lemmy` | Comments in 28 threads | Takes about an hour because it respects the site's 60-second interval |

If a run is interrupted, run it again and it continues. Posts deleted by their writers are missing from a new download. Delete them from files you have already downloaded too.

## Try the UK opinions and the post counts

```python
import sqlite3

db = sqlite3.connect('opinion-tools/data/uk-policy-questions.db')

# Five opinions on questions that mention "nuclear", with the writer's own choice
for statement, choice, text in db.execute('''
    select q.statement, o.own_choice, o.text
    from opinions o join questions q using(question_id)
    where q.question like '%nuclear%' and o.own_stance is not null
    limit 5'''):
    print(choice, '|', statement, '\n  ', text[:150])

# Questions with the most opinions, and their support, oppose and neutral counts
for row in db.execute('''
    select q.statement, sum(own_stance = 'support'), sum(own_stance = 'oppose'), sum(own_stance = 'neutral')
    from opinions join questions q using(question_id)
    group by question_id order by count(*) desc limit 5'''):
    print(row)
```

```python
import csv

# Number of gun control posts per community
with open('opinion-tools/data/community-stats/posts_by_issue.csv') as f:
    for r in csv.DictReader(f):
        if r['issue'] == 'guns':
            print(r['community'], r['posts'])
```

## Tables and columns

### `board-comments.db`

| Table | Column | Meaning |
|---|---|---|
| `threads` | `thread_id`, `title` | Thread number and title |
| | `source` | Forum name |
| | `url`, `license` | Thread address and license |
| `comments` | `id`, `thread_id` | Comment number and its thread. The numbers are only valid inside this file |
| | `parent_id` | The post this one replies to. Empty if the parent was deleted or this is the first post in the thread |
| | `kind` | `post` (first post in a thread), `comment`, `question`, `answer` |
| | `text` | The text, in English |
| | `posted_on`, `likes` | Date written and number of likes |
| | `url` | Address of the original, as the attribution the license requires |
| `comment_issues` | `comment_id`, `issue` | Issues attached to a comment. Codes are the same as in [`issues.py`](../collection/community/issues.py) |
| | `basis` | `text`: an issue word is in the text. `thread_title`: it is in the thread title. `parent`: neither, and the issue is inherited from the parent |

Files made by `fetch.py` also have `threads`, `comments` and `comment_issues`. Instead of `url` and `license` they have `key` and `parent_key`, the ids used by the service.

### `uk-policy-questions.db`

| Table | Column | Meaning |
|---|---|---|
| `questions` | `question_id` | Question number |
| | `question` | The question participants were asked |
| | `statement` | The same content as a statement. Agreement refers to this statement |
| `opinions` | `id` | Opinion number, only valid inside this file |
| | `question_id` | The question it answers |
| | `text` | The opinion the participant wrote, in English |
| | `own_choice` | The participant's choice on a seven-step scale: `STRONGLY_AGREE`, `AGREE`, `SOMEWHAT_AGREE`, `NEUTRAL`, `SOMEWHAT_DISAGREE`, `DISAGREE`, `STRONGLY_DISAGREE` |
| | `own_stance` | The seven steps grouped into `support`, `oppose` and `neutral`. Empty if there was no answer |
| `source` | `name`, `url`, `license`, `note` | Source and license |

There are 10,149 `support`, 6,722 `oppose`, 2,256 `neutral` and 67 empty values. **`own_stance` is agreement with `statement`, not with the issue.** Someone who marks `support` for "We should stop using nuclear power" opposes nuclear power. Align the direction of each question before combining questions by issue.

### `community-stats/posts_by_issue.csv`

| Column | Meaning |
|---|---|
| `community` | Community name |
| `issue`, `issue_name` | Issue code and English name. Codes are the same as in [`issues.py`](../collection/community/issues.py) |
| `word_in_text` | Posts with an issue word in the text |
| `word_in_thread_title_only` | Comments with an issue word only in the thread title |
| `search_hit_only` | Bluesky posts without an issue word in the text that were found by searching for support or oppose phrases |
| `posts` | Sum of the three columns above |

One post can belong to several issues, so the issue counts add up to more than the total. `posts_by_month.csv` has `community`, `month` and `posts`. `communities.csv` has `community`, `posts`, `first_year` and `last_year`.

## Counts and licenses by source

| Source | Posts | Included here | License, and why text was left out |
|---|--:|---|---|
| [UK opinions](https://github.com/google-deepmind/habermas_machine) | 19,194 | Text and agreement | CC BY 4.0. May be redistributed with attribution |
| [Bluesky](https://bsky.app) | 85,477 | Ids and fetch script | When a writer deletes a post we must delete it too, which is impossible once it is in the repository history |
| [Hacker News](https://news.ycombinator.com) | 510,984 | Ids and fetch script | Writers hold the copyright to their comments |
| [Nostr](https://nostr.com) | 30,879 | Ids and fetch script | Writers hold the copyright, and nothing says the posts may be redistributed |
| [Truth Social](https://zenodo.org/records/22664795) | 28,164 | Counts only | Researchers released the dataset under CC BY 4.0, but the platform's terms restrict collection, so neither text nor ids are included |
| [Lemmy](https://lemmy.world) | 3,508 | Ids and fetch script | Writers hold the copyright, and nothing says the posts may be redistributed |
| [Stack Exchange](https://stackexchange.com) | 1,324 | Text and comments | CC BY-SA 4.0. Requires attribution, and adaptations must carry the same license |
| [Car Talk](https://community.cartalk.com) | 9,896 | Text and comments | CC BY-NC-SA 3.0. **Non-commercial use only**, and adaptations must carry the same license |
| [BioLogos](https://discourse.biologos.org) | 6,968 | Text and comments | CC BY-NC-SA 3.0. **Non-commercial use only**, and adaptations must carry the same license |
| [Peaceful Science](https://discourse.peacefulscience.org) | 4,709 | Text and comments | CC BY-NC-SA 3.0. **Non-commercial use only**, and adaptations must carry the same license |
| [Quarter to Three](https://forum.quartertothree.com) | 1,677 | Text and comments | CC BY-NC-SA 3.0. **Non-commercial use only**, and adaptations must carry the same license |
| [US adult debates](https://huggingface.co/datasets/seantw/DEBATE_LLM) | 28,242 | Counts only | Research and non-commercial license with its own redistribution terms, so get it from the original page |

The full database with all texts is used only inside the team. The database of student and non-student posts is separate and is not here.

## How it was collected

- **UK opinions:** released by Google DeepMind's Habermas Machine study (experiments from March to October 2023). We kept only opinions written by people, with the first answer each person chose before any discussion. AI-written opinions, participant numbers and exact times are not included.
- **Community posts:** found through official APIs or public datasets with search terms and words for 38 issues. The code is in [`collection/community`](../collection/community/collect.py). Bluesky posts come from selected dates in the past year, Hacker News from a public copy, Nostr from a public search relay and Truth Social from a dataset released by researchers (TruthStance).
- Writer names and account numbers were never stored, and we did not try to guess who a writer is.
- **Comments:** for the five forums we included the comments of the selected threads, up to the latest 400 per thread, and kept comments that are short or have no issue word. For Hacker News we added every reply that follows a collected comment. For Stack Exchange we added the comments on questions and answers.
- **A post id can reveal the writer.** Opening the original shows the writer's account, and a Bluesky id contains the account number. For that reason the lists contain no issue, date or stance, and their order is shuffled. Bluesky replies are found through their parent posts, so their ids are not listed. Do not use these lists to find or classify particular people.

## Limitations

- **Off-topic posts were not filtered out.** The community posts and counts include posts that only mention a word, shared articles and copied text. In 445 posts sampled before any filtering, about 23% were not about the issue. Claude read them and no person checked that figure.
- **Most comments in `board-comments.db` are not about an issue.** We took whole threads whose title contains a political or social word. To see only comments about an issue, use rows of `comment_issues` where `basis` is `text`. Comments with sexual or demeaning language and comments about a person's illness or harm were removed. `fetch.py` does not remove such posts.
- **`community-stats` does not include the comments added later.** It counts only posts found by issue words. It also leaves out posts under four words, posts without an issue word, posts with sexual or demeaning language, posts about a person's illness or harm, and Nostr posts that are not in English.
- **Some names may remain.** Names, account names and contact details that writers gave about themselves were removed automatically, but names people use for each other in the text may remain. If someone asks for removal, we delete the row.
- **Post counts do not measure interest.** Search methods and periods differ by community and issue, so do not compare the counts with each other.
- **No source represents a whole population.** The UK opinions come from participants in a research experiment and many questions are about the UK, so do not read them as US opinion.
- Community posts have no stance chosen by the writer, so the statistics contain no support or oppose counts.
- Most Truth Social posts are from 2024. Match the period before comparing them with other communities. The platform's terms forbid automated collection without permission, so we used only the dataset released by researchers and do not publish the posts.

## Attribution

- `board-comments.db`: the `url` of each row is the original, and the writer is shown at that address. The license is in `threads.license`. Changes: removed addresses, emails, phone numbers and account names, removed quotations and images, and cut long posts at 2,500 characters.
- Tessler, M. H. et al. (2024). AI can help humans find common ground in democratic deliberation. *Science*. [Data](https://github.com/google-deepmind/habermas_machine), CC BY 4.0. Changes: kept only opinions written by people and rebuilt the tables.
- Chuang et al. (2025). DEBATE. [arXiv:2510.25110](https://arxiv.org/abs/2510.25110).

## Issue × group matrix

[issue-matrix/](issue-matrix/) holds support rates by group for 119 issues and 98 national survey questions (`issue_matrix.db`), a matrix decomposition, and a statistical assessment of 31 correction variables ([REPORT.md](issue-matrix/REPORT.md), in Korean). It contains no post text.
