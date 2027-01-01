# 안건과 축으로 대표 댓글 고르기

안건, 축, 화면에 나온 댓글 수를 넣으면, 커뮤니티의 실제 댓글을 **같은 수만큼** 골라 내용과 함께 돌려준다. 찬성과 반대의 비율은 보정한 미국 여론을 따른다. 축을 정하는 일과 화면은 들어 있지 않다.

## 쓰는 법
```python
from representative_comments import run
data = run('학교 휴대폰 금지', axes, count=80, ask=ask, db_dir='DB폴더', scored_by='모델 이름')   # ask(프롬프트) -> AI 답
```
```
python3 representative_comments.py run 입력.json 결과.json --db DB폴더 --count 80
python3 representative_comments.py run 입력.json 결과.json --db DB폴더 --comments 댓글점.json    # 댓글 점 파일에 든 수만큼
```
입력.json에는 `version`, `topic`, `axes`만 있으면 된다. 검색어, 찬반 축, 그 축의 어느 끝이 진보 쪽인지, 식이 배운 안건 가운데 같은 주제가 있는지는 AI에게 묻는다. 직접 적은 값(`search` 또는 `issue`, `correction`)이 있으면 그대로 쓴다.

AI를 손으로 부를 때: `setup` → 답을 입력.json에 옮김 → `corrected_points.py find` → `opinion_points.py prompts / merge` → `pick 보정전.json 입력.json 결과.json --count 80`

## 고르는 법
1. 커뮤니티 댓글을 찾아 채점하고, 진보·보수 비율 식으로 미국 여론의 찬반 비율을 추정한다(CORRECTED.md).
   추정할 안건과 같은 주제의 여론조사는 배우는 데서 뺀다(`correction.same_polls`). 이 칸을 모르면 계산하지 않고 멈춘다. 무엇을 뺐는지는 결과의 `estimate.polls_left_out`에 적힌다.
2. 댓글 수를 찬성, 반대에 그 비율대로 나눈다. 찬반이 가운데인 댓글은 보정할 수 없어 모은 비율대로 둔다.
3. 찬성과 반대 안에서는 나머지 축의 점수 분포와 커뮤니티 비율을 가장 비슷하게 닮은 댓글을 하나씩 고른다. 똑같이 닮았으면 80~350자이고 앞 댓글 없이 읽히는 것을 먼저 고른다.
4. 댓글이 모자라면 더 찾아 읽는다(`max_read`, 기본 600개 안팎까지). 그래도 모자라면 복사해 채우지 않고 적게 돌려준다.

## 결과 (axis-points-1)
- `points[]`: 고른 댓글. `text`가 댓글 내용, `context`가 답글이 달린 글이나 제목, `scores`가 축 점수, `source`가 출처다.
- `selection`: 요청한 수, 고른 수, 모자란지(`short`), 채점한 댓글 수(`pool`).
- `correction`: 추정한 비율과 95% 범위, 보정 전후 비율, 보정한 축과 보정하지 않은 축.

## 한계
- 여론에 맞춘 것은 찬반 비율뿐이다. 다른 축은 모은 커뮤니티 댓글의 점수 그대로다.
- 찬반을 나누는 축이 없으면 보정하지 않고 `note`에 그렇게 적는다.
- 댓글은 모두 영어다. 대표는 축 점수로 고르므로, 어떤 이유를 들었는지까지 골고루 담았다는 뜻은 아니다.
- 트루스소셜은 약관이 자동 수집을 금지해서 기본으로 뺀다(`options.exclude`).
- 진짜 AI를 연결한 자동 실행은 아직 안 해 봤다. 전체 흐름은 가짜 답으로, 고르기는 Claude가 직접 채점한 안건 두 개로 확인했다.
- 결과에는 댓글 원문이 들어 있으니 공개 레포에 올리지 않는다.
- 시험: `python3 test_representative_comments.py`. 시험 댓글은 모두 지어낸 것이다.
