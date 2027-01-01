# 레딧 글 번호와 안건별 글 수

2025년 12월 한 달 동안 서브레딧 11곳에 올라온 사회 이슈 글과 댓글 58,165개의 번호, 다시 받는 코드, 안건별 글 수다. **원문은 여기에 없다.**

*Ids and per-issue counts for 58,165 Reddit posts and comments (11 subreddits, December 2025), plus a script that fetches the texts to your own machine. No Reddit text is redistributed. Non-commercial use only.*

## 이용 조건

- **비상업 용도로만 쓴다.** 이 대회 프로젝트에서 여론 통계를 내는 데에만 쓴다.
- 출처: [Binxk/pushshift-reddit](https://huggingface.co/datasets/Binxk/pushshift-reddit). 이 페이지는 글의 라이선스를 밝히지 않고 레딧 약관을 지키라고 적어 두었다. 레딧 약관은 사전 동의 없는 자동 수집을 금지한다. 우리는 레딧 사이트에서 긁지 않고 이미 공개된 아카이브를 썼지만, 레딧의 허락을 받은 것은 아니다.
- 글의 권리는 쓴 사람에게 있다. 받은 원문을 레포에 올리거나 다시 배포하지 말 것.
- 번호로 원글을 열면 쓴 사람의 계정이 보인다. 그래서 번호에 안건이나 날짜를 적지 않고 순서를 섞었다. 이 목록으로 특정한 사람을 찾거나 분류하지 말 것.

## 파일

| 파일 | 내용 |
|---|---|
| `post-ids.txt.gz` | 글(`t3_`)과 댓글(`t1_`) 번호 |
| `posts_by_issue.csv` | 서브레딧 × 안건의 글 수. 글이 없으면 0. `issue_set` 38은 [`issues.py`](../../collection/community/issues.py)의 안건, 97은 안건 행렬에서 늘린 안건 |
| `communities.csv` | 서브레딧별 한 달 전체 글 수와 안건 단어가 걸린 글 수 |
| `fetch.py` | 번호로 원문을 다시 받는 코드 |

`word_in_text`는 본문에 안건 단어가 있는 글, `word_in_thread_title_only`는 글타래 제목에만 있는 댓글이다. 글 하나가 여러 안건에 들어갈 수 있다. 글 수 표에는 봇이 쓴 글 4,059개를 빼고 셌다.

## 원문 다시 받기

`zstd`와 `ripgrep`이 필요하다. 약 56GB를 내려받으면서 필요한 줄만 남기고 원본은 저장하지 않는다. 우리 환경에서는 9분 걸렸다. 디스크는 2GB쯤 필요하다.

```sh
python3 opinion-tools/data/reddit/fetch.py
```

결과는 `opinion-tools/data/local/reddit.local.db`에 생기고 깃에는 올라가지 않는다. 표는 `threads`, `comments`, `comment_issues`다.

## 서브레딧

| 서브레딧 | 한 달 글 | 안건 글 |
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

청소년 서브레딧은 넣지 않았다.

## 한계

- **단어로 찾았고 읽어서 거르지 않았다.** 안건 단어만 스친 글이 섞여 있다.
- **지워진 글은 없다.** 글쓴이나 운영자가 지운 것으로 표시된 글 139,535개를 뺐다. 운영자가 지운 의견이 한쪽에 몰려 있으면 남은 글의 비율도 그만큼 치우친다.
- 성적이거나 비하하는 표현이 있는 글과 개인의 병이나 피해를 쓴 글 225개를 뺐다.
- 한 사람이 쓴 여러 글을 구별하지 않는다. 글쓴이 이름을 저장하지 않았다.
- 한 달치라 그달의 뉴스에 쏠려 있다. 예를 들어 베네수엘라 글이 많다.
- 서브레딧 이용자는 국민 전체를 대표하지 않는다.
