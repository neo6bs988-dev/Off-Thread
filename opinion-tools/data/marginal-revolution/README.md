# Marginal Revolution 글 번호와 안건별 글 수

경제학 블로그 [Marginal Revolution](https://marginalrevolution.com)에 2020년 1월부터 2026년 12월 29일까지 올라온 사회 이슈 글과 댓글 120,141개의 번호, 다시 받는 코드, 안건별 글 수다. **원문은 여기에 없다.**

*Ids and per-issue counts for 120,141 posts and comments from the economics blog Marginal Revolution (2020–2026), plus a script that fetches the texts from the site's own AI archive.*

## 이용 조건

사이트가 [AI와 연구용으로 직접 공개한 묶음](https://marginalrevolution.com/ai-archive/)을 받았다. 다시 배포해도 된다는 라이선스는 적혀 있지 않아서 원문은 레포에 넣지 않았다. 받은 원문도 다시 배포하지 말 것.

## 파일

| 파일 | 내용 |
|---|---|
| `post-ids.txt.gz` | 글(`p`)과 댓글(`c`) 번호. 순서를 섞었고 안건을 적지 않았다 |
| `posts_by_issue.csv` | 안건별 글 수. `issue_set` 38은 [`issues.py`](../../collection/community/issues.py)의 안건, 97은 안건 행렬에서 늘린 안건 |
| `communities.csv` | 전체 글 수와 안건 단어가 걸린 글 수 |
| `fetch.py` | 번호로 원문을 다시 받는 코드 |

`word_in_text`는 본문에 안건 단어가 있는 글, `word_in_thread_title_only`는 글 제목에만 있는 댓글이다. 글 하나가 여러 안건에 들어갈 수 있다.

## 원문 다시 받기

```sh
python3 opinion-tools/data/marginal-revolution/fetch.py
```

약 380MB를 내려받는다. 결과는 `opinion-tools/data/local/marginal-revolution.local.db`에 생기고 깃에는 올라가지 않는다.

## 한계

- **경제학 블로그 독자의 댓글이다.** 국민 전체를 대표하지 않는다. 중도에서 중도우파 쪽이라는 것은 [출처 문서](../../../docs/COMMUNITY_SOURCES.md)의 설명이고 우리가 재지 않았다.
- **단어로 찾았고 읽어서 거르지 않았다.** 안건 단어만 스친 글이 섞여 있다.
- 블로그 글 2,812개는 운영자가 쓴 것이다. 댓글만 보려면 `comments.kind`가 `comment`인 것을 쓴다.
- 한 사람이 쓴 여러 글을 구별하지 않는다. 글쓴이 이름을 저장하지 않았다.
- 성적이거나 비하하는 표현이 있는 글과 개인의 병이나 피해를 쓴 글 614개를 뺐다.
- 7년 치가 섞여 있다. 여론조사와 견줄 때는 시기를 맞춰야 한다.
