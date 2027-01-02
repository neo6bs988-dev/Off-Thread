# 모자란 쪽 댓글 채우기

`fill.py`는 채점해 둔 댓글이 모자랄 때만 원문 DB에서 모자란 쪽 글을 찾아 채점하고 저장한다. 다음부터는 저장한 것을 바로 쓴다. 전체 설명은 [opinion-tools README](../README.md)에 있다.

```python
filler = Filler(Samples('표본_폴더'), ask, 'DB_폴더', scored_by='모델 이름')   # ask(프롬프트) -> AI의 답. None이면 채우지 않는다
compare(samples, 'us', topic, axes, comments, issue='guns', filler=filler)       # 모자라면 채운 뒤 다시 고른다
filler.stock('guns', 100)                                                        # 찬성 100개, 반대 100개가 될 때까지 미리 모은다
```
```sh
python3 fill.py plan 표본_폴더                # 안건마다 모자란 수. AI를 쓰지 않는다
```

- 기본 목표는 안건마다 찬성 100개, 반대 100개(`PER_SIDE`)다. **보관해 둘 수일 뿐이고 여론 비율에는 들어가지 않는다.** 채운 댓글(`found_by: 'fill'`)은 찬반 비율, 빠진 구역 판정, 커뮤니티별 비율을 셀 때 모두 빠진다.
- 읽는 순서: [단어 규칙](stance_rules.py)이 그쪽이라고 한 글, 그다음 이미 있는 그쪽 댓글과 쓰는 말이 비슷한 글. 규칙이 맞는지와 상관없이 AI가 다시 읽고 채점한다.
- 혐오, 폭력, 자해를 부추기거나 개인 정보를 드러내는 글은 저장하지 않는다.
- 한 번 읽은 글은 다시 읽지 않는다. `표본_폴더/filled/안건.more.json`의 `read`에 글마다 결과를 적는다(`''` 채점함, `off` 딴 이야기, `unclear` 입장을 알 수 없음, `harm` 해로움). **원문이 들어 있으므로 공개 레포에 올리지 않는다.**

`compare()` 결과에 더해지는 칸:
- `needs[]`: 모자란 수(`need`)와 조건(`filters`). 채우지 않아도 나온다.
- `fill`: 읽은 수(`read`), 더한 수(`added`), AI를 부른 수(`calls`), 조건마다 `status`.

| `status` | 뜻 |
|---|---|
| `filled` | 다 채움 |
| `not_in_db` | DB의 글을 다 읽어도 모자람 |
| `read_limit` | 읽을 글의 상한(`max_read`)에 닿음 |
| `no_ai` | `ask`가 없음 |
| `ai_error` | AI가 답하지 않았거나 답의 형식이 틀림 |
| `needs_tags` | 이유 태그 조건은 여기서 채울 수 없음 |

`ask`에 진짜 AI를 연결해 돌려 본 적은 없다. 시험(`python3 test_fill.py`)은 지어낸 답으로 한다. 실제로 얼마나 맞는지는 [calibration/fill](../calibration/fill/README.md)에 있다.
