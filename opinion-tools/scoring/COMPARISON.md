# 비교 기준과 필터로 비교 여론 고르기

`comparison.py`는 댓글창 옆에 놓을 댓글을 고른다. **비교 기준 하나**를 정하고 **필터를 원하는 만큼** 겹친다. 화면은 들어 있지 않다. 전체 설명은 [opinion-tools README](../README.md)에 있고, 여기에는 형식만 적는다.

```python
from prepared_samples import Samples
from comparison import compare
S = Samples('표본_폴더')
r = compare(S, 'absent', topic, axes, comments, issue='guns', filters={'axes': {'emotion': 'low', 'evidence': [0, 1]}})
```
```sh
python3 comparison.py absent 댓글.json 결과.json --samples 표본_폴더 --issue guns --filters '{"side": "opposite"}'
```

## 입력
- `basis`: `us`, `lacking`, `absent`, `community` 가운데 하나.
- `comments`: 화면에 나온 댓글 `[{id, text, context, on, scores, tags}]`. `lacking`, `absent`, `side` 필터에 필요하다. `scores`가 없는 댓글만 `ask`로 채점한다. `on`이 false이거나 입장이 null인 댓글은 의견으로 세지 않는다.
- `count`: 고를 댓글 수. 안 주면 댓글창의 의견 수만큼.
- `axes`에는 찬반 축이 꼭 있어야 한다. 표본과 똑같이 적힌 축이면 AI를 쓰지 않는다.

## 필터
| 칸 | 값 | 거는 곳 |
|---|---|---|
| `axes` | `{'축': 'low' \| 'middle' \| 'high' \| [최소, 최대]}` | 의견 |
| `side` | `'same'`, `'opposite'`: 댓글창 다수와 같은 편, 반대편 | 의견 |
| `tags`, `not_tags` | 이유 태그. 글에 `tags`가 있을 때만 | 의견 |
| `community`, `not_community` | `bluesky`, `hackernews`, `nostr`, `reddit`, `lemmy` | 바깥 |
| `years`, `group` | `[2026, 2026]`, `['학생']` | 바깥 |
| `length` | `[0, 200]` (글자 수) | 보이는 글 |

- **의견**에 거는 필터는 댓글창의 댓글에도 똑같이 걸어서 견준다.
- **바깥**에 거는 필터는 견줄 대상을 바꾼다. 그래서 찬반 비율도 미국 추정 대신 고른 글에서 센 비율을 쓴다. 센 글이 20개 미만이면 `note`에 자료 부족이라고 적는다. 이때 `us`는 비율을 말하지 않고 조건에 맞는 글만 돌려주고, 나머지 기준은 고르지 않는다.
- **보이는 글**에 거는 필터는 비율 계산에 영향을 주지 않는다.
- 값을 모르는 글은 맞는 것으로 치지 않고 뺀다. 수는 `left.steps[].unknown`에 적는다.

`preset='calm_opposite'`는 반대편 + 공격성 낮음 + 근거가 가운데 이상이다. 조합을 더하려면 `PRESETS`에 한 줄 넣으면 된다.

지금 표본 1,410개에는 블루스카이 753개, 해커뉴스 479개, 노스트르 178개가 있고 모두 2025~2026년 글이다. **레딧, 레미, 이유 태그, 학생 여부는 표본에 값이 없어서 걸면 0개가 남는다.** 값이 든 표본이 들어오면 코드를 바꾸지 않아도 된다.

## 결과 (네 기준 모두 같은 칸)
- `points[]`: 고른 댓글. 형식은 다른 도구와 같다. `lacking`과 `absent`에서는 `region`이 몇 번째 구역인지 알려 준다.
- `regions[]`: 뚜렷하게 부족하거나 없는 구역. 화면의 빨간 상자 하나가 된다.
  - `box`: 축마다 [최소, 최대]. `words`: 말로 적은 것.
  - `outside`, `comments`: 바깥과 댓글창에서의 비율. `count` / `of`: 구역 안 댓글 수와 판단한 댓글 수. `expected`: 바깥과 같다면 있었을 수.
  - `chance`: 우연히 이만큼 비어 보일 확률. `any_ratio`: 미국 추정의 95% 범위 어느 끝을 넣어도 댓글창 비율이 바깥의 절반보다 적은지.
  - `judged_on`: `region`이면 위의 수가 필터를 걸기 전 구역 전체의 값이고, `region_and_filters`면 필터까지 건 값이다. `available`: 그 안에서 보여 줄 수 있는 댓글 수.
- `unsure[]`: 비어 보이지만 우연일 수 있는 구역. 형식은 같고 댓글은 주지 않는다. 화면에서 빠진 의견이라고 단정하지 말 것.
- `is_us_estimate`: 고른 댓글의 찬반 비율을 미국 전반의 추정이라고 불러도 되는지. `us`이고 `length` 말고는 필터가 없을 때만 true다.
- `ratio`: 바깥의 찬반 비율과 그 출처(`us_estimate`, `community_posts`, `sample_posts`). `selected_share`: 고른 댓글의 찬성률.
- `left`: 필터 전 수(`pool`), 다 건 뒤 남은 수(`after`), 하나씩 걸 때마다 남은 수(`steps`).
- `majority`: 댓글창의 다수. `side` 1은 high 쪽, -1은 low 쪽, 0은 같은 수. `clear`가 false면 차이가 작다.
- `communities[]`: `community` 기준에서 커뮤니티마다의 비율(`share`), 센 글 수(`n`), 20개 이상인지(`enough`), 남은 수, 고른 수.
- `needs[]`, `fill`: 모자란 댓글과 채운 결과. `filler`를 넘기면 모자란 쪽을 원문 DB에서 채운다. [FILL.md](FILL.md) 참고.
- `note`: 화면에 그대로 보여 줄 수 있는 설명.

## 찾는 법
1. 입력한 댓글, 똑같은 글, 같은 글타래의 글을 바깥에서 뺀다.
2. 바깥 글에 무게를 준다. 찬성과 반대의 합이 `ratio`를 따르고, 같은 쪽 안에서는 같다. 찬반 표현으로 더 찾은 글(`found_by`)은 말투가 달라서, 중립 검색어로 찾은 글이 10개 이상인 쪽에서는 무게를 0으로 두고 보여 줄 때만 쓴다.
3. 입장 세 칸(반대, 가운데, 찬성)에 다른 축 최대 두 개를 겹친 구역을 모두 살핀다. 바깥 비율 $x$가 5% 이상이고 댓글창 비율 $y$가 $x/2$보다 작은 구역만 남긴다. `absent`는 댓글 수 $k=0$, `lacking`은 $k>0$이다.
4. 남은 구역을 이항분포의 로그가능도비 $m\left(y\ln\frac{y}{x}+(1-y)\ln\frac{1-y}{1-x}\right)$가 큰 순서로 세우고, 겹치지 않는 것을 3개까지 고른다. $m$은 판단한 댓글 수다.
5. 댓글창이 바깥에서 아무렇게나 뽑힌 경우를 2,000번 흉내 내고, 그때마다 모든 구역에서 가장 큰 값을 적는다. 실제 값이 그 가운데 상위 5%에 들면 뚜렷하다고 한다. 바깥 글이 적어서 생기는 흔들림도 넣는다.
6. `absent`에 의견 필터를 걸면 먼저 필터 없이 찾는다. 구역 전체가 없으면 그 안의 필터에 맞는 의견도 없기 때문이다. 거기서 못 찾으면 필터를 건 채로 다시 찾고, 두 번 찾은 만큼 `chance`를 두 배로 적는다.

시험: `python3 test_comparison.py`. 판정이 맞는지는 [`../calibration/missing-opinions/`](../calibration/missing-opinions/)에서 확인했다.
