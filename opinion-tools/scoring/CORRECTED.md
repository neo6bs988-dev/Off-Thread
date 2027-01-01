# 여론에 맞춰 고른 '인터넷 전반' 점

주제와 축을 받아, 커뮤니티의 실제 글을 채점하고, 찬반 비율이 추정한 미국 여론과 같아지도록 글을 고른다. 결과 형식은 opinion_points.py와 같은 `axis-points-1`이다. 점 하나는 실제 글 하나이고, 글을 만들거나 복사하지 않는다. 화면은 들어 있지 않다.

## 쓰는 법
```
python3 corrected_points.py find spec_guns.json 후보.json --db DB폴더
python3 opinion_points.py prompts 후보.json p/          # 답을 p/0000.answer.json처럼 저장
python3 opinion_points.py merge 후보.json p/ 보정전.json --by '모델 이름'
python3 corrected_points.py correct 보정전.json spec_guns.json 보정점.json
```
코드에서는 `보정전, 보정점 = run(spec, ask, db_dir)`. numpy가 필요하다. 임베딩 축까지 쓰려면 onnxruntime과 tokenizers를 설치하고 `python3 ../calibration/embedding-axis/embedder.py`로 모델을 한 번 받는다. 없으면 글 찬성률만으로 추정한다. 진짜 AI를 연결한 자동 실행은 아직 안 해 봤다(가짜 답으로만 확인).

## 입력에 더하는 것
- `correction.axis`: 여론에 맞출 축의 id. 찬반 축이어야 한다.
- `issue`(DB에 있는 안건 이름) 또는 `search`(검색어 묶음). 글은 영어 글만 쓴다.
- `correction.same_polls`: 식이 여론조사로 배운 안건 가운데 이 안건과 같은 주제의 id 목록. 그 안건이 든 묶음 전체를 추정에서 뺀다. 없으면 `[]`. `issue`가 배운 안건이면 저절로 빠지므로 안 적어도 된다.
- `options.per_community`: 커뮤니티마다 읽을 글 수(기본 50).

## 계산
1. 블루스카이, 해커뉴스, 노스트르에서 같은 수를 무작위로 뽑는다. 봇, 링크만 옮긴 글, 되풀이된 글, 여덟 단어 넘게 같은 문구를 돌려쓴 글은 뺀다.
2. opinion_points.py의 지시문으로 채점한다. 댓글(파란 점)도 같은 지시문으로 채점해야 비교할 수 있다. 지시문에는 어느 커뮤니티 글인지 적지 않는다.
3. 커뮤니티별 찬반 수와 (찬성 글 평균 벡터 − 반대 글 평균 벡터)를 글 찬성률 + 임베딩 축 식(calibration/embedding-axis/METHOD.md)에 넣어 여론과 95% 범위를 추정한다. 진보·보수는 입력하지 않는다.
4. 모자란 쪽 글은 다 쓰고, 넉넉한 쪽은 커뮤니티를 돌아가며 무작위로 뽑아 비율을 맞춘다. 0점과 null인 글은 원래 비율만큼 남긴다.

## 결과에 더해지는 것: `correction`
- `estimate`: 추정한 high 쪽 비율(share)과 95% 범위(low, high). axis_used는 임베딩 축을 썼는지(한쪽 글이 3개 미만이거나 모델이 없으면 false, 그때는 글 찬성률만 쓴다). polls_left_out은 배우는 데서 뺀 안건.
- `before`, `after`: 고르기 전후의 high 쪽 비율. `points_before`, `dropped`: 원래 점 수와 뺀 점 수.
- `corrected_axes`, `uncorrected_axes`: 여론에 맞춘 축과 맞추지 않은 축.
- `few`: 찬반이 드러난 글이 30개보다 적으면 true.

## 화면에서 지킬 것
- **여론에 맞춘 것은 찬반 비율뿐이다.** 공격성, 근거 수준 같은 다른 축에는 견줄 여론조사가 없다. 고르는 과정에서 그 축의 분포도 달라지지만 여론에 가까워졌다는 뜻이 아니다. 찬성의 세기(0.5와 1)도 맞추지 않았다.
- 추정 범위가 넓다. 비율을 보여 줄 때 범위도 함께 보여 준다.
- 한쪽 의견이 0개면 맞출 수 없어 멈춘다.
- 결과에는 글 원문이 들어 있으니 공개 레포에 올리지 않는다.
