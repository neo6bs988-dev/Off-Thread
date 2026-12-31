# 통계를 정하기 위해 모은 자료

- [METHOD_PAPERS.md](METHOD_PAPERS.md): 치우친 표본을 고치는 논문 비교
- [FORMULA.md](FORMULA.md): 추천 계산식, 근거, 부분마다 확인한 결과(`check_terms.py`)
- [COMMUNITIES.md](COMMUNITIES.md): 커뮤니티별 이용자 특징
- `split.py`: 나중 시험용 안건 10개를 값을 찾기 전에 떼어 둔 것
- `polls.py`, `polls.json`: 배우는 안건의 여론조사 값

여론조사는 "모르겠다"를 빼고 찬성 ÷ (찬성 + 반대)로 쓴다. 반대 비율을 확인하지 못한 안건은 비워 둔다. 안건마다 질문 하나를 골랐으므로, 글을 읽을 때도 같은 질문에 대한 찬반만 세어야 한다. 경찰 값은 여론조사 회사(YouGov)의 결과를 옮긴 글에서 가져왔다.
