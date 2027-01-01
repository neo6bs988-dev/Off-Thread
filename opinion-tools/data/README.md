# opinion-tools/data

사회 이슈 의견 데이터베이스의 **공개용 판**이다. 원문을 다시 배포해도 되는 자료는 글까지, 그렇지 않은 커뮤니티 글은 통계만 넣었다. 이 레포의 다른 코드는 아직 이 폴더를 읽지 않는다.

*Public release of our opinion database: 19,194 opinions written by UK adults with the agreement each writer chose (SQLite, CC BY 4.0), plus post counts for 10 online communities whose texts we may not redistribute.*

## 들어 있는 것

| 파일 | 내용 | 크기 |
|---|---|--:|
| `uk-policy-questions.db` | 영국 성인이 정책 질문 2,263개에 쓴 의견 19,194개와 본인이 고른 찬반. **글 원문 포함** | 8.6 MB |
| `community-stats/communities.csv` | 커뮤니티별 전체 글 수와 연도 | 1 KB |
| `community-stats/posts_by_issue.csv` | 커뮤니티 10곳 × 이슈 38개의 글 수. 글이 없으면 0 | 20 KB |
| `community-stats/posts_by_month.csv` | 커뮤니티별, 달별 글 수 | 10 KB |

## 바로 써 보기

파이썬만 있으면 된다. 레포 맨 위 폴더에서 실행한다.

```python
import sqlite3

db = sqlite3.connect('opinion-tools/data/uk-policy-questions.db')

# 질문에 "nuclear"가 들어간 의견을 찬반과 함께 5개
for statement, choice, text in db.execute('''
    select q.statement, o.own_choice, o.text
    from opinions o join questions q using(question_id)
    where q.question like '%nuclear%' and o.own_stance is not null
    limit 5'''):
    print(choice, '|', statement, '\n  ', text[:150])

# 의견이 많은 질문과 찬성, 반대, 중립 수
for row in db.execute('''
    select q.statement, sum(own_stance = 'support'), sum(own_stance = 'oppose'), sum(own_stance = 'neutral')
    from opinions join questions q using(question_id)
    group by question_id order by count(*) desc limit 5'''):
    print(row)
```

```python
import csv

# 커뮤니티마다 총기 규제 글이 몇 개인지
with open('opinion-tools/data/community-stats/posts_by_issue.csv') as f:
    for r in csv.DictReader(f):
        if r['issue'] == 'guns':
            print(r['community'], r['posts'])
```

## 표와 열

### `uk-policy-questions.db`

| 표 | 열 | 뜻 |
|---|---|---|
| `questions` | `question_id` | 질문 번호 |
| | `question` | 참가자가 받은 질문 |
| | `statement` | 같은 내용을 평서문으로 바꾼 문장. 찬반은 이 문장에 대한 것 |
| `opinions` | `id` | 글 번호. 이 파일 안에서만 쓴다 |
| | `question_id` | 어떤 질문에 쓴 글인지 |
| | `text` | 참가자가 쓴 의견. 영어 |
| | `own_choice` | 참가자가 고른 7단계: `STRONGLY_AGREE`, `AGREE`, `SOMEWHAT_AGREE`, `NEUTRAL`, `SOMEWHAT_DISAGREE`, `DISAGREE`, `STRONGLY_DISAGREE` |
| | `own_stance` | 7단계를 셋으로 묶은 것: `support`, `oppose`, `neutral`. 답이 없으면 비어 있음 |
| `source` | `name`, `url`, `license`, `note` | 출처와 이용 조건 |

찬반 수는 `support` 10,149개, `oppose` 6,722개, `neutral` 2,256개, 빈칸 67개다. **`own_stance`는 이슈가 아니라 `statement`에 대한 찬반이다.** "원자력 발전을 멈춰야 한다"에 `support`면 원자력에 반대하는 사람이다. 이슈별로 합치려면 질문마다 방향을 먼저 맞춰야 한다.

### `community-stats/posts_by_issue.csv`

| 열 | 뜻 |
|---|---|
| `community` | 커뮤니티 이름 |
| `issue`, `issue_name` | 이슈 코드와 영어 이름. 코드는 [`issues.py`](../collection/community/issues.py)와 같다 |
| `word_in_text` | 본문에 이슈 단어가 있는 글 |
| `word_in_thread_title_only` | 글타래 제목에만 이슈 단어가 있는 댓글 |
| `search_hit_only` | 본문에 이슈 단어는 없고, 찬반 표현으로 검색했을 때 걸린 블루스카이 글 |
| `posts` | 위 셋의 합 |

글 하나가 여러 이슈에 들어갈 수 있어서 이슈별 수를 더하면 전체 글 수보다 많다. `posts_by_month.csv`는 `community`, `month`, `posts`, `communities.csv`는 `community`, `posts`, `first_year`, `last_year`다.

## 출처별 글 수와 이용 조건

| 자료 | 글 수 | 여기에 넣은 것 | 이용 조건과 원문을 뺀 까닭 |
|---|--:|---|---|
| [영국 시민 의견](https://github.com/google-deepmind/habermas_machine) | 19,194 | 원문과 찬반 | CC BY 4.0. 출처를 밝히면 다시 배포할 수 있다 |
| [Bluesky](https://bsky.app) | 85,535 | 글 수만 | 쓴 사람이 글을 지우면 우리도 지워야 한다. 레포 기록에 남으면 지킬 수 없다 |
| [Hacker News](https://news.ycombinator.com) | 269,635 | 글 수만 | 댓글의 저작권은 쓴 사람에게 있다 |
| [Nostr](https://nostr.com) | 30,879 | 글 수만 | 글의 저작권은 쓴 사람에게 있고, 다시 배포해도 된다는 표시가 없다 |
| [Truth Social](https://zenodo.org/records/22664795) | 28,164 | 글 수만 | 연구자가 CC BY 4.0으로 공개한 자료지만, 플랫폼 약관이 수집을 제한해 글은 내지 않는다 |
| [Lemmy](https://lemmy.world) | 3,508 | 글 수만 | 글의 저작권은 쓴 사람에게 있고, 다시 배포해도 된다는 표시가 없다 |
| [Stack Exchange](https://stackexchange.com) | 248 | 글 수만 | CC BY-SA 4.0. 글마다 원글 주소와 글쓴이를 적어야 하는데, 우리는 글쓴이를 저장하지 않는다 |
| [Car Talk](https://community.cartalk.com) | 1,382 | 글 수만 | CC BY-NC-SA 3.0. 출처 표시가 필요한데 글쓴이를 저장하지 않아 원문을 뺐다 |
| [BioLogos](https://discourse.biologos.org) | 1,842 | 글 수만 | CC BY-NC-SA 3.0. 출처 표시가 필요한데 글쓴이를 저장하지 않아 원문을 뺐다 |
| [Peaceful Science](https://discourse.peacefulscience.org) | 1,048 | 글 수만 | CC BY-NC-SA 3.0. 출처 표시가 필요한데 글쓴이를 저장하지 않아 원문을 뺐다 |
| [Quarter to Three](https://forum.quartertothree.com) | 661 | 글 수만 | CC BY-NC-SA 3.0. 출처 표시가 필요한데 글쓴이를 저장하지 않아 원문을 뺐다 |
| [미국 성인 토론](https://huggingface.co/datasets/seantw/DEBATE_LLM) | 28,242 | 글 수만 | 연구·비상업용 라이선스. 다시 배포하는 조건이 따로 있어 원자료 페이지에서 직접 받는 것이 맞다 |

원문이 든 전체 데이터베이스는 팀 안에서만 쓴다. 학생·비학생 글 데이터베이스는 다른 자료이고 여기에 없다.

## 어떻게 모았나

- **영국 시민 의견:** 구글 딥마인드의 하버마스 머신 연구(2023년 3~10월 실험)에서 공개한 자료다. 사람이 쓴 의견만 골랐고, 찬반은 토론하기 전에 고른 첫 답이다. AI가 쓴 의견, 참가자 번호, 정확한 시각은 넣지 않았다.
- **커뮤니티 글:** 공식 API나 공개 자료에서 이슈 38개의 검색어와 단어로 찾았다. 코드는 [`collection/community`](../collection/community/collect.py)에 있다. 블루스카이는 최근 1년에서 날짜를 골라 받았고, 해커뉴스는 공개 사본에서, 노스트르는 공개 검색 서버에서, 트루스소셜은 연구자가 공개한 자료(TruthStance)에서 받았다.
- 글쓴이 이름과 계정 번호는 처음부터 저장하지 않았고, 글쓴이가 누구인지 추측하지 않았다.
- 원글 주소와 원래 글 번호는 이 폴더에 넣지 않았다. 되찾으면 글쓴이를 알 수 있기 때문이다.

## 한계

- **무관한 글을 거르지 않았다.** 커뮤니티 글 수에는 단어만 스친 글, 기사 공유, 복사한 글이 섞여 있다. 거르기 전 글에서 445개를 뽑아 읽었을 때 안건과 무관한 글이 약 23%였다. Claude가 읽었고 사람이 점검하지 않은 값이다.
- **모을 때 처음부터 넣지 않은 글이 있다.** 네 단어가 안 되는 글, 이슈 단어가 없는 글, 성적이거나 비하하는 표현이 있는 글, 개인의 병이나 피해를 쓴 글, 노스트르의 영어가 아닌 글이다. 앞의 두 가지는 나중에 되살릴 수 있고, 지금 글 수에는 들어 있지 않다. 글쓴이가 밝힌 자기 이름과 연락처는 자동으로 지웠지만 놓친 것이 있을 수 있다. 지워 달라는 요청이 오면 그 줄을 지운다.
- **글 수는 관심도가 아니다.** 커뮤니티와 이슈마다 찾은 방법과 기간이 달라서 글 수를 서로 비교하면 안 된다.
- **어느 자료도 국민 전체를 대표하지 않는다.** 영국 자료는 연구 실험의 참가자가 쓴 글이고, 영국 질문이 많아 미국 여론으로 읽으면 안 된다.
- 커뮤니티 글에는 본인이 고른 찬반이 없다. 그래서 통계에도 찬반 수를 넣지 않았다.
- 트루스소셜 글은 대부분 2024년이다. 다른 커뮤니티와 견줄 때 시기를 맞춰야 한다. 이 플랫폼의 약관은 허락 없는 자동 수집을 막으므로, 우리는 연구자가 공개한 자료만 썼고 글은 공개하지 않는다.

## 출처 표시

- Tessler, M. H. 외 (2024). AI can help humans find common ground in democratic deliberation. *Science*. [자료](https://github.com/google-deepmind/habermas_machine), CC BY 4.0. 바꾼 점: 사람이 쓴 의견만 남기고 표를 새로 짰다.
- Chuang 외 (2025). DEBATE. [arXiv:2510.25110](https://arxiv.org/abs/2510.25110).

## 안건 × 집단 행렬

[issue-matrix/](issue-matrix/)에 안건 119개와 전국 조사 98문항의 집단별 찬성률(issue_matrix.db), 행렬 분해, 보정 변수 31개의 통계적 중요도 평가([REPORT.md](issue-matrix/REPORT.md))가 있다. 글 원문은 없다.
