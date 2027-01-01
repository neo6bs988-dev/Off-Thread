# Collecting posts

Each source becomes one SQLite file. The common rules are in [shared](shared/README.md).

- `shared/`: table structure, removal of names and contact details, detection of roles that writers state themselves, and checks
- `community/`: posts on social issues from Bluesky, Lemmy, Stack Exchange, Hacker News, Truth Social, Nostr and four forums with Creative Commons licenses. Writers' roles are not determined. `matrix12.py` counts posts per community for 12 issues that have opinion polls. `bash update.sh 7` adds posts from the last 7 days
- `universities/`: US government public comments whose writers state their university
- `api/`: Hacker News, Stack Exchange, US government comments and Korean public petitions
- `recent-students/`: student writing released since 2018
- `non-students/`: writing by parents, teachers and other non-students
- `first-batch/`: the first sources we collected, including debate.org, UK petitions, the Hawaii legislature and student writing

## Good to know

- These scripts are closer to a record of one-time work than to a reusable tool. Paths such as `/tmp/...` are written in the code, and you must download the raw material yourself.
- `community/update.sh` expects a folder that already holds `raw/` and `hnold/` from earlier collection.
- `universities/school.py` reads `ipeds.csv`, a list of US universities, from its own folder. The file is not in this repository. Required columns: unitid, institution_name, alias, state, control, level, size, status.
- `shared/names1.py` reads name lists from the US Census.
- Names that remain in the texts handled by `non-students/ar.py` are removed by passing them in the `EXTRA_NAMES` environment variable.
- The public repository holds only texts that may be redistributed, in [`data/`](../data/README.md). Every source has its own terms. Posts deleted on Bluesky must be deleted on our side too (`prune.py`).
