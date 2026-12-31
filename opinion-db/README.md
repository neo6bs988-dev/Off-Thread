# Opinion database

A comparison group for Off-Thread: real opinions written by students and non-students, searchable by topic. Nothing else in this repository reads it yet.

| Version | Contents | Size | Where |
| --- | --- | --- | --- |
| `student-opinions.db` | 13,017 student essays on 12 school and society prompts | 10 MB | In this folder |
| Full database | The same essays plus 263,245 blog passages (109,754 student, 153,491 non-student) | 284 MB | Built on your own computer |

The blog passages are not committed. That corpus is limited to non-commercial research, its text is personal writing that can name real people, many authors were 13 to 17, and the file exceeds GitHub's 100 MB limit. **Never commit the full database.**

## Search

```python
import sqlite3
db = sqlite3.connect('opinion-db/student-opinions.db')
rows = db.execute("""
    select p.id, p.grp, p.who, p.text
    from posts_fts f join posts p on p.id = f.rowid
    where posts_fts match ? order by rank limit 20
""", ('"cell phone" OR "cell phones"',)).fetchall()
```

The text is English, so search with English words. `grp` is `학생` (student) or `비학생` (non-student). Column notes are in [schema.sql](schema.sql).

## Build the full database

Python 3 is enough, with no packages to install. The script does not download anything itself.

1. Download the PERSUADE 2.0 training CSV linked from the [PERSUADE repository](https://github.com/scrosseye/persuade_corpus_2.0) (617 MB).
2. Get the Blog Authorship Corpus as a zip of its XML files. The [authors' page](https://u.cs.biu.ac.il/~koppel/BlogCorpus.htm) states the terms. The build was checked with the copy at `github.com/mdibaiee/blogs-corpus`, commit `37d7c6d`.
3. From the repository root, run:

```sh
python opinion-db/build.py --persuade train.csv --blogs blogs.zip --out opinion-db/local/opinions-full.db
```

Git ignores `opinion-db/local/`. To rebuild the committed file, leave out `--blogs` and add `--no-full-text`.

## Limits

- **No stance labels.** A search returns passages about a topic, not support or oppose. Each passage needs a `support`, `oppose`, `neutral` or `unresolved` label for a specific target before it can be compared with comments under the [demo contract](../docs/CONTRACT.md).
- **The committed file has students only.** Non-student passages exist only in the full build.
- **Neither group is a representative sample.** The essays are US school assignments. The blogs are from 2004 and cannot cover later topics such as AI or TikTok.
- **Filtering is by keyword.** Sexual, self-harm and slur vocabulary is removed. Emails, phone numbers and links are also removed from blogs, but names inside blog text are not.

## Credit

Crossley, S. A., Baffour, P., Tian, Y., Franklin, A., Benner, M., & Boser, U. (2024). A large-scale corpus for assessing written argumentation: PERSUADE 2.0. *Assessing Writing, 61*. Licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: the claim passages of each essay were joined and cut at 700 characters, three reading-comprehension prompts and sensitive texts were dropped, and author details other than grade were left out.

Schler, J., Koppel, M., Argamon, S., & Pennebaker, J. (2006). Effects of age and gender on blogging. *AAAI Spring Symposium on Computational Approaches to Analyzing Weblogs*. Used only by the local build.
