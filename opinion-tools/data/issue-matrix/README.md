# 안건 × 집단 행렬과 보정 변수 찾기

커뮤니티 글의 찬성률이 미국 여론과 어긋나는 정도를 무엇이 설명하는지 알아보려고 안건을 22개에서 119개로 늘리고, 집단별 찬성률 행렬을 만들어 분해한 것이다. 결과는 [REPORT.md](REPORT.md), 미리 정한 기준과 나중에 바꾼 것은 [METHOD.md](METHOD.md)에 있다.

## issue_matrix.db (SQLite)
| 표 | 내용 |
|---|---|
| issues | 안건: new 97개(이번에 늘림), learned 22개(전부터 씀), gss 98문항(전국 조사 문항, 커뮤니티 글 없음). 진보·제한·변화·정부 표시, 조사를 찾았는지 |
| cells | 안건 × 집단의 찬성률과 사람 수, 표준오차, 기관, 시기, 물음, 주소. 값이 없는 집단은 줄이 없다 |
| community | 안건 × 커뮤니티(b 블루스카이, h 해커뉴스, n 노스트르)의 찬반 글 수, 감정 강도, 공격성, 길이, 답글 비율, 좋아요 |
| traits, axes, loadings | 집단 특성의 크기, 문항의 축 점수, 집단의 축 값 |
| variables | 변수마다 r, 95% 범위, p, q |

## 무엇을 왜 넣었나
- GSS를 넣은 까닭: 커뮤니티 안건의 조사는 집단 값이 대부분 정당뿐이라 행렬이 비어 있다. 원자료가 공개된 GSS로 빈칸이 거의 없는 행렬을 만들어야 분해할 수 있다.
- 조사를 못 찾은 안건 10개도 남겼다. 나중에 값을 찾으면 polls.tsv에 더하고 다시 돌리면 된다.
- 글 원문, 주소, 글 번호, 글 하나하나의 점수는 넣지 않았다. 시험용 안건 10개와 사실상 같은 물음, 트루스소셜 글도 넣지 않았다.

## 다시 돌리기
`gss_matrix.py <표.pkl>` → `build_db.py` → `decompose.py` → `current_formula.py <calibration 경로>` → `variables.py` → `models.py` → `make_report.py`
지금 식의 코드(calibration/composition)는 `claude/representative-comments` 브랜치에 있어 그 경로를 넘겨 준다. GSS 표는 1972~2024 공개 파일에서 2014년 이후만 남긴 것이다.
