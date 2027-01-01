# opinion-tools

Python code that collects comparison opinions (students and non-students), scores them on supplied axes, computes statistics and compares the results with opinion polls. No other code in this repository uses this folder yet.

- [`scoring/`](scoring/README.md): turns posts into points on supplied axes, and computes statistics per group
- [`calibration/`](calibration/): experiments that compare the support share in community posts with opinion polls and correct it
- [`collection/`](collection/README.md): collects posts source by source into SQLite files
- [`data/`](data/README.md): public opinion and comment databases, and code that fetches the posts and comments of the other communities again

The code does not come with real posts, links to posts, post ids or per-post scores. `data/` is the only exception. It holds posts and comments that may be redistributed, and the ids needed to fetch the others again. Each folder's README lists the material it needs.

The READMEs are in English. Detailed method notes, code comments and some identifiers are still in Korean.
