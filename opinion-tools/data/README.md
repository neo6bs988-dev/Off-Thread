# opinion-tools/data

사회 이슈 의견 데이터베이스의 **공개용 판**이다. 다시 배포해도 되는 자료는 글과 댓글 내용까지 넣었다. 그렇지 않은 커뮤니티는 글 번호와, 실행하면 내 컴퓨터에 글과 댓글을 다시 받아 주는 코드를 넣었다. 이 레포의 다른 코드는 아직 이 폴더를 읽지 않는다.

*Public release of our opinion database: 19,194 opinions written by UK adults with the agreement each writer chose (SQLite, CC BY 4.0), 24,574 posts and comments from five openly licensed forums, and a script that rebuilds the Hacker News, Bluesky, Nostr and Lemmy parts on your own machine from post ids.*

## 들어 있는 것

| 파일 | 내용 | 크기 |
|---|---|--:|
| `uk-policy-questions.db` | 영국 성인이 정책 질문 2,263개에 쓴 의견 19,194개와 본인이 고른 찬반. **글 원문 포함** | 8.6 MB |
| `board-comments.db` | 게시판 5곳의 글타래 876개에 달린 글과 댓글 24,574개. **원문 포함**, 어느 글에 단 댓글인지 이어져 있음 | 15.4 MB |
| `fetch.py` | 아래 글 번호로 글과 댓글을 다시 받아 DB로 만드는 코드 | 15 KB |
| `post-ids/` | 해커뉴스 510,984개, 블루스카이 85,477개, 노스트르 30,879개의 글 번호와 레미 글타래 28개의 번호 | 4.6 MB |
| `community-stats/communities.csv` | 커뮤니티별 전체 글 수와 연도 | 1 KB |
| `community-stats/posts_by_issue.csv` | 커뮤니티 10곳 × 이슈 38개의 글 수. 글이 없으면 0 | 20 KB |
| `community-stats/posts_by_month.csv` | 커뮤니티별, 달별 글 수 | 10 KB |

## 댓글 바로 써 보기

파이썬만 있으면 된다. 레포 맨 위 폴더에서 실행한다.

```python
import sqlite3

db = sqlite3.connect('opinion-tools/data/board-comments.db')

# 자율주행차 안건에서, 윗글과 거기에 달린 댓글을 나란히
for source, parent, reply, url in db.execute('''
    select t.source, p.text, c.text, c.url
    from comments c
    join comments p on p.id = c.parent_id
    join threads t on t.thread_id = c.thread_id
    join comment_issues i on i.comment_id = c.id
    where i.issue = 'self_driving' and i.basis = 'text'
    limit 3'''):
    print(source, url, '\n  윗글:', parent[:100], '\n  댓글:', reply[:100])
```

## 나머지 커뮤니티의 글과 댓글 받기

해커뉴스, 블루스카이, 노스트르, 레미의 글은 쓴 사람에게 권리가 있어 레포에 올리지 않았다. 대신 `fetch.py`를 실행하면 공식 API와 공개 자료에서 직접 받아 `opinion-tools/data/local/<이름>.db`를 만든다. 이 파일은 깃에 올라가지 않는다. 표는 `board-comments.db`와 거의 같다.

```sh
pip install pyarrow websocket-client
python3 opinion-tools/data/fetch.py hackernews --months 2026-08   # 한 달만, 20초쯤
python3 opinion-tools/data/fetch.py hackernews                    # 전체, 약 900MB를 받음
python3 opinion-tools/data/fetch.py bluesky --limit 500           # 앞에서 500개만
python3 opinion-tools/data/fetch.py bluesky                       # 전체, 1시간 넘게 걸림
```

| 이름 | 무엇을 받나 | 알아 둘 것 |
|---|---|---|
| `hackernews` | 댓글과 거기에 달린 댓글 전부 | `pyarrow` 필요. [공개 사본](https://huggingface.co/datasets/open-index/hacker-news)에서 받고, 사본에 없는 최근 댓글은 공식 API로 받는다 |
| `bluesky` | 글과 거기에 달린 댓글 전부 | 지금 남아 있는 글만 받아진다. `--no-replies`를 붙이면 댓글은 빼고 빨리 받는다 |
| `nostr` | 글과 최근 몇 달의 댓글 | `websocket-client` 필요. 공개 서버가 오래된 글을 지워서 옛 댓글은 못 받는다. 서버가 바쁘면 몇 번 다시 시도한다 |
| `lemmy` | 글타래 28개의 댓글 | 사이트가 정한 60초 간격을 지키므로 1시간쯤 걸린다 |

중간에 멈춰도 다시 실행하면 이어서 받는다. 쓴 사람이 글을 지우면 다시 받을 때 빠진다. 받아 둔 파일에서도 지워진 글은 지워야 한다.

## 영국 시민 의견과 글 수 써 보기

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

### `board-comments.db`

| 표 | 열 | 뜻 |
|---|---|---|
| `threads` | `thread_id`, `title` | 글타래 번호와 제목 |
| | `source` | 게시판 이름 |
| | `url`, `license` | 글타래 주소와 이용 조건 |
| `comments` | `id`, `thread_id` | 댓글 번호와 어느 글타래인지. 번호는 이 파일 안에서만 쓴다 |
| | `parent_id` | 어느 글에 단 댓글인지. 윗글이 지워졌거나 글타래의 첫 글이면 비어 있음 |
| | `kind` | `post`(글타래의 첫 글), `comment`(댓글), `question`, `answer` |
| | `text` | 내용. 영어 |
| | `posted_on`, `likes` | 쓴 날짜와 추천 수 |
| | `url` | 원글 주소. 이용 조건에 따른 출처 표시 |
| `comment_issues` | `comment_id`, `issue` | 댓글에 붙은 이슈. 코드는 [`issues.py`](../collection/community/issues.py)와 같다 |
| | `basis` | `text`: 본문에 이슈 단어가 있음. `thread_title`: 글타래 제목에 있음. `parent`: 둘 다 아니고 윗글의 이슈를 물려받음 |

`fetch.py`가 만드는 파일도 `threads`, `comments`, `comment_issues`로 되어 있다. `url`과 `license` 대신 서비스가 쓰는 번호인 `key`와 `parent_key`가 있다.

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
| [Bluesky](https://bsky.app) | 85,477 | 번호와 받는 코드 | 쓴 사람이 글을 지우면 우리도 지워야 한다. 레포 기록에 남으면 지킬 수 없다 |
| [Hacker News](https://news.ycombinator.com) | 510,984 | 번호와 받는 코드 | 댓글의 저작권은 쓴 사람에게 있다 |
| [Nostr](https://nostr.com) | 30,879 | 번호와 받는 코드 | 글의 저작권은 쓴 사람에게 있고, 다시 배포해도 된다는 표시가 없다 |
| [Truth Social](https://zenodo.org/records/22664795) | 28,164 | 글 수만 | 연구자가 CC BY 4.0으로 공개한 자료지만, 플랫폼 약관이 수집을 제한해 글도 번호도 넣지 않는다 |
| [Lemmy](https://lemmy.world) | 3,508 | 번호와 받는 코드 | 글의 저작권은 쓴 사람에게 있고, 다시 배포해도 된다는 표시가 없다 |
| [Stack Exchange](https://stackexchange.com) | 1,324 | 원문과 댓글 | CC BY-SA 4.0. 출처를 밝히고, 고쳐서 낼 때도 같은 조건을 붙인다 |
| [Car Talk](https://community.cartalk.com) | 9,896 | 원문과 댓글 | CC BY-NC-SA 3.0. **비상업용으로만** 쓰고, 고쳐서 낼 때도 같은 조건을 붙인다 |
| [BioLogos](https://discourse.biologos.org) | 6,968 | 원문과 댓글 | CC BY-NC-SA 3.0. **비상업용으로만** 쓰고, 고쳐서 낼 때도 같은 조건을 붙인다 |
| [Peaceful Science](https://discourse.peacefulscience.org) | 4,709 | 원문과 댓글 | CC BY-NC-SA 3.0. **비상업용으로만** 쓰고, 고쳐서 낼 때도 같은 조건을 붙인다 |
| [Quarter to Three](https://forum.quartertothree.com) | 1,677 | 원문과 댓글 | CC BY-NC-SA 3.0. **비상업용으로만** 쓰고, 고쳐서 낼 때도 같은 조건을 붙인다 |
| [미국 성인 토론](https://huggingface.co/datasets/seantw/DEBATE_LLM) | 28,242 | 글 수만 | 연구·비상업용 라이선스. 다시 배포하는 조건이 따로 있어 원자료 페이지에서 직접 받는 것이 맞다 |

원문이 든 전체 데이터베이스는 팀 안에서만 쓴다. 학생·비학생 글 데이터베이스는 다른 자료이고 여기에 없다.

## 어떻게 모았나

- **영국 시민 의견:** 구글 딥마인드의 하버마스 머신 연구(2023년 3~10월 실험)에서 공개한 자료다. 사람이 쓴 의견만 골랐고, 찬반은 토론하기 전에 고른 첫 답이다. AI가 쓴 의견, 참가자 번호, 정확한 시각은 넣지 않았다.
- **커뮤니티 글:** 공식 API나 공개 자료에서 이슈 38개의 검색어와 단어로 찾았다. 코드는 [`collection/community`](../collection/community/collect.py)에 있다. 블루스카이는 최근 1년에서 날짜를 골라 받았고, 해커뉴스는 공개 사본에서, 노스트르는 공개 검색 서버에서, 트루스소셜은 연구자가 공개한 자료(TruthStance)에서 받았다.
- 글쓴이 이름과 계정 번호는 처음부터 저장하지 않았고, 글쓴이가 누구인지 추측하지 않았다.
- **댓글:** 게시판 5곳은 고른 글타래의 댓글을 넣었다. 글타래당 최근 400개까지이고, 안건 단어가 없거나 짧은 댓글도 그대로 두었다. 해커뉴스는 모은 댓글에 이어지는 댓글을 모두 더했고, 스택익스체인지는 질문과 답변에 달린 댓글을 더했다.
- **글 번호로 글쓴이를 알 수 있다.** 번호로 원글을 열면 쓴 사람의 계정이 보이고, 블루스카이는 번호 자체에 계정 번호가 들어 있다. 그래서 목록에 안건, 날짜, 찬반을 적지 않았고 순서도 섞었다. 블루스카이 댓글은 글에서 찾아가므로 번호를 적지 않았다. 이 목록으로 특정한 사람을 찾거나 분류하지 말 것.

## 한계

- **무관한 글을 거르지 않았다.** 커뮤니티 글과 글 수에는 단어만 스친 글, 기사 공유, 복사한 글이 섞여 있다. 거르기 전 글에서 445개를 뽑아 읽었을 때 안건과 무관한 글이 약 23%였다. Claude가 읽었고 사람이 점검하지 않은 값이다.
- **`board-comments.db`의 댓글은 대부분 안건 이야기가 아니다.** 정치나 사회 낱말이 제목에 있는 글타래를 통째로 받았기 때문이다. 안건에 대한 댓글만 보려면 `comment_issues`에서 `basis`가 `text`인 것을 쓴다. 성적이거나 비하하는 표현이 있는 댓글과 개인의 병이나 피해를 쓴 댓글은 뺐다. `fetch.py`는 이런 글을 빼지 않는다.
- **`community-stats`에는 이번에 더한 댓글이 들어 있지 않다.** 안건 단어로 찾은 글만 센 수다. 네 단어가 안 되는 글, 이슈 단어가 없는 글, 성적이거나 비하하는 표현이 있는 글, 개인의 병이나 피해를 쓴 글, 노스트르의 영어가 아닌 글이다. 이 글들은 `community-stats`의 수에 들어 있지 않다. 글쓴이가 밝힌 자기 이름, 계정 이름, 연락처는 자동으로 지웠지만 본문에서 서로 부르는 이름은 남았을 수 있다. 지워 달라는 요청이 오면 그 줄을 지운다.
- **글 수는 관심도가 아니다.** 커뮤니티와 이슈마다 찾은 방법과 기간이 달라서 글 수를 서로 비교하면 안 된다.
- **어느 자료도 국민 전체를 대표하지 않는다.** 영국 자료는 연구 실험의 참가자가 쓴 글이고, 영국 질문이 많아 미국 여론으로 읽으면 안 된다.
- 커뮤니티 글에는 본인이 고른 찬반이 없다. 그래서 통계에도 찬반 수를 넣지 않았다.
- 트루스소셜 글은 대부분 2024년이다. 다른 커뮤니티와 견줄 때 시기를 맞춰야 한다. 이 플랫폼의 약관은 허락 없는 자동 수집을 막으므로, 우리는 연구자가 공개한 자료만 썼고 글은 공개하지 않는다.

## 출처 표시

- `board-comments.db`: 글마다 적힌 `url`이 원글이고, 글쓴이는 그 주소에 표시된다. 이용 조건은 `threads.license`에 있다. 바꾼 점: 주소, 이메일, 전화번호, 계정 이름을 지우고, 인용문과 그림을 빼고, 긴 글은 2,500자에서 잘랐다.
- Tessler, M. H. 외 (2024). AI can help humans find common ground in democratic deliberation. *Science*. [자료](https://github.com/google-deepmind/habermas_machine), CC BY 4.0. 바꾼 점: 사람이 쓴 의견만 남기고 표를 새로 짰다.
- Chuang 외 (2025). DEBATE. [arXiv:2510.25110](https://arxiv.org/abs/2510.25110).

## 안건 × 집단 행렬

[issue-matrix/](issue-matrix/)에 안건 119개와 전국 조사 98문항의 집단별 찬성률(issue_matrix.db), 행렬 분해, 보정 변수 31개의 통계적 중요도 평가([REPORT.md](issue-matrix/REPORT.md))가 있다. 글 원문은 없다.
