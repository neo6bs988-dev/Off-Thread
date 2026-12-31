# 치우친 표본을 고치는 논문 비교 (2026-12-31)

읽기는 웹 페이지 요약 도구로 했고 원문을 한 줄씩 대조하지 않았다. 긴 글은 앞부분만 읽힌 것도 있다. 목록이 이 분야의 모든 논문은 아니다.

우리 자료: 커뮤니티 글의 찬반과 글 수, 다른 안건의 여론조사 결과. **글쓴이의 나이·성별·정당, 같은 사람인지, 글을 안 쓴 사람 수는 모른다.**

| 갈래 | 논문 | 필요한 자료 | 확인된 정확도 | 우리 자료로 되나 |
|---|---|---|---|---|
| 1. 인구 구성 맞추기 | Wang 외 2015, [Forecasting elections with non-representative polls](https://sites.stat.columbia.edu/gelman/research/unpublished/forecasting-with-nonrepresentative-polls.pdf) | 사람마다 성별·나이·학력·정당·지난 투표 | 엑스박스 이용자 345,858명. 보정 뒤 전국 0.6%p, 51개 지역 평균 2.5%p 차이 | 안 됨. 글쓴이 정보가 없음 |
| 1 | Landsman 외 2026, [여러 기준 조사로 보정](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12928181/) | 사람마다 보조 정보, 확률표본 조사 | 모의실험에서 상대 치우침 −42.8% → 0.0%. 중요한 정보가 빠지면 약 −35% 남음 | 안 됨 |
| 1 | [트위터 투표 보정](https://arxiv.org/html/2406.03340v1) 2024 | 이용자 속성을 AI로 짐작, 출구조사 | 대선 오차 0.9%p(2016), 1.9%p(2020) | 안 함. 나이·성별을 짐작해야 함 |
| 2. 조사에 답할 확률의 차이 | Little·Gelman 1998, [Modeling differential nonresponse](https://sites.stat.columbia.edu/gelman/research/published/nonresp2.pdf) | 표본 비율, 찬반별로 답할 확률의 비(R) | 정확도 시험이 아니라 식과 범위를 보임. R을 모르면 답이 정해지지 않음 | **됨.** R을 다른 안건에서 배우면 됨 |
| 2 | West·Andridge 2023, [MUBP](https://academic.oup.com/poq/article/87/S1/575/7192379) | 응답자별 자료와 모집단 평균 | 선거 조사 18개 가운데 7개는 기존 가중치가 가장 나았음 | 안 됨. 글쓴이 정보가 없음 |
| 3. 지난 치우침을 옮기기 | Metrick·Wang 2026, [지난 선거로 보정](https://arxiv.org/html/2611.31662) | 결과를 아는 지난 선거 | 선거구별 오차 13.4 → 4.1%p(MRP 포함) | **됨.** 지난 선거 대신 다른 안건 |
| 3 | Isakov·Kuriwaki 2020, [Principled Unskewing](https://hdsr.mitpress.mit.edu/pub/cnxbwum6/release/3) | 지난 조사와 실제 결과 | 추정이 약 0.8%p 움직임. 불확실함을 범위에 넣음 | **됨** |
| 4. 표본 오차 밖의 오차 | Shirani-Mehr 외 2018, [Disentangling Bias and Variance](https://sites.stat.columbia.edu/gelman/research/unpublished/pollposition_v2.pdf) | 여러 조사와 실제 결과 | 선거 조사도 평균 1~2%p 치우침이 남음 | **됨** |
| 4 | Meng 2018, [Big data paradox](https://par.nsf.gov/servlets/purl/10207573) | 전체 인구에서 뽑힐 확률과 의견의 상관 | 약 231만 명 표본이 무작위 약 400명과 같은 정도일 수 있음 | 식은 못 씀. 글을 더 모아도 치우침은 안 없어진다는 근거 |
| 5. 의견이 센 사람이 더 씀 | Small·Schulz 2026, [Falsely Polarized by Self-Selection](https://www.willschulz.com/papers/2026_Online_Discourse_is_Falsely_Polarized.pdf) | 설문과 트윗을 이은 318명, 40개국 47,719명 설문 | 양 끝 의견은 가운데보다 약 3.1배(트윗), 2.0배(설문) 더 씀 | 고치는 식은 없음. 온라인 비율이 여론보다 과장될 수 있다는 배경 |
| 5 | [Vocal Minority vs. Silent Majority](https://cs.wellesley.edu/~eni/papers/Silent-minority-Vocal-majority.pdf) | 트윗 234,697개, 계정 56,165개 | 계정의 58.4%는 한 번만 씀. 574개 계정이 글의 29.5% | 고치는 식은 없음. 글 수를 사람 수로 볼 수 없다는 근거 |
| 6. AI가 잘못 읽은 것 | Egami 외 2023, [DSL](https://arxiv.org/pdf/2306.04746) | 사람이 직접 읽은 글 일부(예: 100개) | 정확도 90%여도 AI 값만 쓰면 95% 범위가 약 40%만 맞음 | 사람이 읽은 글이 생기면 됨 |
| 6 | Zhang·Martinez, [반복 판정 모형](https://arxiv.org/html/2510.23874) | 글마다 5번 이상 다시 판정 | 10번 다시 읽어도 독립된 1.07~1.81번과 같음 | 다시 읽기만으로는 부족함 |
| 7. 진짜 조사와 섞기 | Wiśniowski 외 2020, [확률·비확률 표본 합치기](https://academic.oup.com/jssam/article/8/1/120/5716393?login=false) | 같은 질문의 작은 확률표본 | 표본이 50~100명일 때 도움이 가장 큼 | 안 씀. 추정할 안건의 조사는 검증에만 쓰기로 함 |
| 7 | Krsteski 외 2025, [Valid Survey Simulations](https://arxiv.org/pdf/2510.11408v2) | 같은 질문에 사람 약 100명의 답 | 치우침이 5% 안팎으로 줄어듦 | 안 씀(같은 이유) |

참고: Skoric 외 2020, [소셜미디어 여론 예측 메타분석](https://www.mdpi.com/2078-2489/11/4/187)은 74개 연구를 모았고, 평균적으로 조사보다 정확도가 낮았다고 한다.

못 연 것: Barberá의 트위터 인구 가중치 논문(초록 소개만 읽음), Hammon 2025, 참여 편향 논문(Quantifying participation biases on social media).
