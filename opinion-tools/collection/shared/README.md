# Common rules for the per-source opinion databases

One source is one SQLite file.

## Use

```python
import os,sys; os.environ['DB_OUT']='/tmp/out/'; sys.path.insert(0,'opinion-tools/collection/shared')
from common import *; from group import who, who_ko
d=DB('file_name',('source_id','Source name (year)','Original address','License','Commercial use allowed or not','Date downloaded','Basis for student/non-student','Notes'),NUMBER)
c=d.ctx('question','Question or title','Background','Category',2024)
g=who(text)
i=d.post(context_id=c,kind='comment',grp=g[0],grp_basis=g[1],grp_confidence=g[2],who=g[3],author_no=NUMBER*10_000_000+1,year=2024,text=clean(text,True))
d.link(i,'replies_to',other_post_id,None,'basis'); d.close()
```

## Rules

- **Numbers**: each source uses one number, and its `id`, `context_id` and `author_no` start at number × 10,000,000 so that they never overlap. 1–19 were used for the first student and non-student sources, 20–39 for student writing since 2018 and 40–59 for non-student writing on topics that lacked it.
- **uid**: a post number that stays the same when the file is rebuilt. `post()` assigns it automatically.
- **position**: the original order within one context, oldest first. Set it yourself if you know the original order.
- **grp**: if the group is not confirmed, do not guess and use `미상` (unknown). Write the basis in `grp_basis`.
- **own_stance**: only the stance the writer chose. Empty (null) means unknown, and `neutral` means the writer chose neutral. Values assigned by another person or an AI go into `stance_labels` with `made_by`.
- **Personal information**: do not store names, user names, profile addresses or addresses of the original post. `clean(text, True)` removes emails, phone numbers, links and common self-introductions, but it is not perfect.
- If many people sent copies of the same form, keep one and write the number of copies in `same_text_count`.
- Leave out posts that match `BAD` (sexual content, self-harm or demeaning language).
- Leave `propositions`, `axes` and `axis_scores` empty.
- Do not use sites whose robots.txt or terms forbid automated collection. Keep each file at 320 MB or less.
