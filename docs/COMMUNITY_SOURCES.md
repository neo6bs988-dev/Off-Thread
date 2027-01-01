# 커뮤니티 글 수집 출처 정리 (규모 · 성격 · 활용 원칙)

> Off-Thread의 **외부 여론 분포 탐지**와 **학생·일반 성인 관점 비교**를 위해, 직접 HTTP/API/아카이브로 접근·규모·`robots.txt`를 확인한 커뮤니티 출처를 **용도별 3개 바구니**로 정리한 문서입니다.  
> *(이 문서는 공개 가능한 메타데이터·집계 수치·출처 링크만 기록하며, 비공개 원문은 포함하지 않습니다. 또한 **접근 검증**과 **이슈별 여론 오차(MAE) 실측 검증**을 구분해 표기합니다.)*

---

## 1. 핵심 분류 원칙 (섞으면 안 되는 3개 바구니)

| 바구니 | 용도 | 여론 비율 계산 포함 여부 | 원문 공개 인용 여부 |
|---|---|---:|---:|
| **Pool A** | **여론 분포 측정용** (자연 수집 글만) | ✅ 포함 | ❌ 비재배포 (통계·요약만) |
| **Pool B1** | **학생·일반 성인 비교 & 공개 인용용** (CC BY / MIT 등) | ❌ 제외 | ✅ 라이선스 조건 준수 시 가능 |
| **Pool B2** | **드문 찬반 논거 탐색용** (토론/찬반 검색 글) | ❌ 제외 | ❌ 비재배포 (요약만, `odc-by`/`mit` 제외) |

- **수집 품질 기준**: 무조건 양을 늘리기보다 **① 찬반 표현 밀도, ② 성향 균형(진보·중도·중도우파·보수·IT·학생·학부모·교사), ③ 시점 일치(연도 정렬), ④ 1인 1표 중복 제거**를 우선합니다.

---

## 2. Pool A — 여론 분포 측정용 커뮤니티 (자연 수집 전용 · 비재배포)

### 2-1. 즉시 확보 가능한 메인 출처 (2026~2027 최신)

| 출처 | 접근 경로 | 확인된 전체 규모 | 수집량 / 최신성 | 성향 · 글 성격 | 검증 상태 & 주의사항 |
|---|---|---|---|---|---|
| **Hacker News** | [open-index/hacker-news](https://huggingface.co/datasets/open-index/hacker-news) *(HF 월별 Parquet)* | **1,000만~1억 건**<br>*(파일 374개, 계속 갱신)* | 38개 이슈 **269,635건**<br>중앙값 **3,564건** *(329~31,004 / 34개 500건+)* · `2027-01-01` | **IT·기술·실용 성향**<br>긴 논리적 댓글·경험담 비중 높음 | ✅ **MAE 실측 완료**: 다수편 일치 **10/12**, 원시 오차 16.5%p<br>⚠️ 개발자 중심, 종교·학교 주제는 상대적으로 적음 |
| **Bluesky** | `https://api.bsky.app` *(공식 API 무료)* | **제한 거의 없음**<br>*(기간 분할 지속 수집)* | 38개 이슈 **85,535건**<br>중앙값 **1,964건** *(351~6,213 / 37개 500건+)* · `2026` | **진보·사회 성향**<br>짧은 최신 반응, 찬반이 또렷함 | ✅ **MAE 실측 완료**: 다수편 일치 **10/12**, 원시 오차 24.0%p<br>⚠️ 기존 샘플에 찬반 검색어(`search_hit_only`) 혼재(`nuclear` 59.0%, `unions` 68.3%, `gaza` 46.4%) → **비율 측정엔 중립 검색분만 사용 필수**. 삭제 반영(`prune.py`) 의무 |
| **Marginal Revolution AI Archive** ⭐ *중도~중도우파 보강* | [marginalrevolution.com/ai-archive](https://marginalrevolution.com/ai-archive/) *(`manifest.json` + zip)* | **댓글 1,917,890건**<br>*(글 40,642건)* | baseline **375.4 MB**(`2026-09-30`, 댓글 1,899,480) + 주간 갱신 **3.9 MB**(`2026-12-29`, 댓글 +18,410) | **중도~중도우파 · 고전자유·경제학**<br>정책·경제·AI·교육 관련 장문 토론 댓글 | ✅ **접근·규모 확인 완료** (`HTTP 200`, `robots.txt`에 `Allow: /ai-archive/` 명시, SHA-256 검증, 이메일·IP·전화번호 마스킹)<br>⏳ *이슈별 수율·MAE 실측 전* · 경제학 블로그 독자층(고학력) 편향 주의 |
| **College Confidential** ⭐ *학생+학부모 보강* | `https://talk.collegeconfidential.com` *(Discourse JSON, `/c/`·`/t/`)* | **글 11,129,251건**<br>*(토픽 855,578건, 29개 게시판)* | `Parent Cafe` **222만** · `Parents Forum` **160만** · `College Search` **131만** · `Applying to College` **122만** · `Paying for College` **50만** · `College Life` **47만** · `2027-01-01` | **미국 학부모 + 고등학생·대학생**<br>입시·등록금·캠퍼스 생활·교육 정책 | ✅ **접근·규모 확인 완료** (`HTTP 200`, `robots.txt` `/` 허용, `/search`만 차단)<br>⏳ *이슈별 수율·MAE 실측 전* · 입시·잡담(`Wordle`, `독서` 등) 비중이 높아 **논쟁/주제 필터 필수**. 미국 중상위권 입시 학부모 편향 주의 |

### 2-2. 전(全) 빈자리 통합 보강 — 무인증 공개 Reddit 월별 아카이브 (2005-12 ~ 2025-12)

> 기존 `open-index/arctic`·`REDDIT_comments`는 `HTTP 401`(인증/게이트)로 막혀 있었으나, 아래 HF 미러는 **별도 토큰·승인 없이 `HTTP 302` 직접 다운로드(`gated: false`)**가 가능함을 확인했습니다.

| 출처 | 접근 경로 | 확인된 전체 규모 | 채울 수 있는 빈자리(서브레딧) | 검증 상태 & 주의사항 |
|---|---|---|---|---|
| **Pushshift Reddit (`Binxk` / `Avni2110`)** ⭐ *중도·보수·학생·교사·학부모 동시 해결* | [Binxk/pushshift-reddit](https://huggingface.co/datasets/Binxk/pushshift-reddit)<br>*(미러: [Avni2110/pushshift-reddit](https://huggingface.co/datasets/Avni2110/pushshift-reddit))* | **댓글 241개월 파일** (`RC_2005-12` ~ `RC_2025-12`) + **글 247개월 파일** (`RS_2005-06` ~ `RS_2025-12`)<br>*2025년 월별 댓글 약 **35.6~38.9 GB**, 글 약 **15.9~18.4 GB*** | • **중도**: `r/moderatepolitics`, `r/NeutralPolitics`, `r/centrist`<br>• **온건 보수**: `r/AskConservatives`, `r/Conservative`, `r/libertarian`<br>• **학생·Gen Z**: `r/college`, `r/GenZ`, `r/ApplyingToCollege`<br>• **교사·학부모**: `r/Teachers`, `r/education`, `r/Parenting` | ✅ **접근·파일 크기 확인 완료** (`RC_2025-12.zst` 38.18 GB, `RS_2025-12.zst` 18.24 GB 무인증 `HTTP 302`)<br>⏳ *대상 서브레딧 추출·이슈별 수율·MAE 실측 전*<br>⚠️ 용량이 크므로 **필요한 월(예: 2025년 하반기 몇 달)만 받아 목표 서브레딧만 필터링 후 원본 `.zst` 삭제** 권장. **2025-12까지만 수록**(2026년분은 위 2-1 출처로 보완). 미성년자 서브레딧(`r/teenagers`) 제외 권장. 원문 비재배포 |
| **Pushshift Reddit (2012+ 장기 Parquet)** | [fddemarco/pushshift-reddit-comments](https://huggingface.co/datasets/fddemarco/pushshift-reddit-comments) *(53개 파일)* | **10억~100억 건**<br>*(`gated: false`, 다운로드 44,400회)* | 과거 장기 추세 비교 시 보조 | ✅ **메타 확인 완료** (`lastModified: 2023-05-14`) — 최신 여론보다는 장기 시계열용 |

### 2-3. 조건부 보조 & 분석·합리주의 출처

| 출처 | 접근 경로 | 확인된 규모 / 최신성 | 성향 · 글 성격 | 검증 상태 & 주의사항 |
|---|---|---|---|---|
| **LessWrong** | [x65617379/lesswrong_260509](https://huggingface.co/datasets/x65617379/lesswrong_260509) + 실시간 `https://www.lesswrong.com/graphql` | **댓글 906,338건 / 글 45,933건** (`2026-05-09`, `gated: false`) · 실시간 API `HTTP 200` | **합리주의 · AI 안전 · 예측·과학 토론**<br>부모 ID·깊이·점수·작성자 메타 포함 | ✅ **접근·규모 확인 완료** (`license: unknown` → 비재배포)<br>⏳ *이슈별 수율 실측 전* · AI·과학 주제에 강하나 일반 생활 주제는 적음 |
| **EA Forum** | `https://forum-bots.effectivealtruism.org/graphql` *(봇 전용 공식 GraphQL)* | 실시간 최신 글(`2027-01-01` 확인) | **효과적 이타주의 · AI 거버넌스·기후·빈곤 정책** | ✅ **API 응답 확인 완료** (`HTTP 200`)<br>⏳ *이슈별 수율 실측 전* · 사회정책·윤리 주제에 강점, 고학력·특수 집단 편향 주의 |
| **Truth Social** (`TruthStance`) | [Zenodo 22664795](https://zenodo.org/records/22664795) *(114 MB xlsx)* | **523,359행** (주로 2024년) · 38개 이슈 **28,164건**, 중앙값 **77건** *(1~7,816)* | **보수·우파 성향**<br>블라인드 채점 찬반 명확 **49.3%**(102/207) | ✅ **MAE 실측 완료**: 원시 오차 **49.3%p**, 단독 수축 **15.4%p**, 다수편 일치 **4/11**<br>⚠️ 정치 큰 이슈에만 낮은 비중으로 보조. 학생·기술 주제는 표본 고갈(`gambling` 1, `ai_school` 2, `ubi` 3, `books` 4, `ai_rules` 6, `school_phones` 6건). 약관상 비재배포 |
| **Lemmy** | `https://lemmy.world/api/v3/` *(공식 API)* | 2026년 **3,508건** | **진보·오픈소스 성향** | ⚠️ `TopWeek` 정렬은 10/10건 추천비 **0.980~0.998**(만장일치) → **`Controversial` 정렬** 필요. `robots.txt` **60초 간격** 준수 |
| **BioLogos** | `https://discourse.biologos.org` *(공개 JSON, `/c/`·`/t/`)* | **1,842건** (2016~2026) | 기독교 신앙과 과학 토론 *(Track A 통과율 15.6%)* | 종교·과학·윤리·백신 주제 보조 *(Discourse `/search` 차단, 원문 비재배포)* |
| **Car Talk** | `https://community.cartalk.com` *(공개 JSON, `/c/`·`/t/`)* | **1,382건** (2018~2026) | 일반 생활·자동차·중장년층 *(Track A 통과율 20.8%)* | 전기차·수리권·관세·소비 주제 보조 *(원문 비재배포)* |
| **Peaceful Science** | `https://discourse.peacefulscience.org` *(공개 JSON, `/c/`·`/t/`)* | **1,048건** (2018~2026) | 신앙과 과학 토론 | 과학·윤리 주제 소량 보조 *(원문 비재배포)* |

> **소규모 참고 (`Tildes.net`)**: `robots.txt`에 정보성 크롤링 허용 명시(`HTTP 200`, 합리적 요청 속도 조건). 다만 광고·마케팅용 금지 및 소규모 초대 기반 커뮤니티이므로 보조 후보로만 둡니다.

---

## 3. Pool B1 — 공개 원문 인용 & 학생·교사·성인 비교용 (오픈 라이선스 · 보정 제외)

저작권 걱정 없이 **UI에서 실제 글을 보여 주거나 학생·교사 vs 일반 성인을 대조**할 때 쓰는 바구니입니다.

| 출처 | 위치 / 주소 | 규모 | 성향 · 글 성격 | 라이선스 · 주의사항 |
|---|---|---|---|---|
| **영국 성인 정책 의견 (`uk-policy-questions.db`)** | 레포 내장 [opinion-tools/data/uk-policy-questions.db](../opinion-tools/data/uk-policy-questions.db) | **19,194건** / 질문 **2,263개** | 2023년 영국 성인 유급 실험 참가자. **본인 선택 찬반(7단계)** 포함 | `CC BY 4.0` · `opinion_points.py`와 스키마가 달라 **전용 어댑터 필요**. `own_stance`는 이슈가 아닌 **평서문(`statement`) 기준 찬반**이며 영국 표본임을 명시 |
| **PERSUADE 2.0** | [scrosseye/PERSUADE_corpus](https://github.com/scrosseye/PERSUADE_corpus) *(별도 다운로드)* | **25,000건+** | 미국 **6~12학년 학생** 논증 에세이 (주장·근거·반론 표시) | `CC BY 4.0` · 학교 휴대폰·원격수업·자율주행차·선거인단 등 한정. 과제 글이라 SNS보다 말투가 온건함 |
| **ASAP 2.0 / ELLIPSE** | `opinion-tools/collection/first-batch/small.py` 참조 | 중·대규모 | 미국 **6~12학년 학생** 시험·영어학습자 에세이 | 학교 생활·교육 주제 풍부, 과제 글 말투 차이 주의 |
| **Edustories-en** ⭐ *교사 현장 사례 보강* | [MU-NLPC/Edustories-en](https://huggingface.co/datasets/MU-NLPC/Edustories-en) | **1,492건** (`2026-10-19`, `gated: false`) | **교사-학생 교실 실제 사례**(문제·대응·결과 주석 포함, 체코 마사리크대, 영어·체코어) | `MIT` · 찬반 여론 통계가 아니라 **교사 시점 교육 현장 문제·해결 사례** 비교용 |
| **Student Feedback Analysis** | [NLPC-UOM/Student_feedback_analysis_dataset](https://huggingface.co/datasets/NLPC-UOM/Student_feedback_analysis_dataset) | 수천 건 (`2025-03-28`, `gated: false`) | **대학생 수업 피드백** 댓글 (주제·감성 주석) | 교육·평가 UX 관련 보조 (라이선스 표기 확인 후 사용) |

---

## 4. Pool B2 — 논거·반론 탐색 전용 (보정 제외)

여론 비율 계산에는 **절대 넣지 않고**, “어떤 이유로 찬성·반대하는가”를 보여 줄 때만 씁니다.

| 출처 | 접근 경로 | 규모 · 상태 | 라이선스 · 활용 |
|---|---|---|---|
| **Bluesky 찬반 검색 글 (`stance.py`)** | `api.bsky.app` (`--stance`) | 수집량 조절 가능 | 비재배포 · 자연 검색에서 드문 소수 반론 확보용 |
| **`arguments-and-debates` (ProCon 포함)** | [DebateLabKIT/arguments-and-debates](https://huggingface.co/datasets/DebateLabKIT/arguments-and-debates) | **26개 파일** (`2025-07-22`, `gated: false`) | **`ODC-By`** · ProCon.org 찬반 논거 세트 포함 |
| **ProCon20** | [marjanhs/procon20](https://github.com/marjanhs/procon20) | **419개 쟁점 / 6,090건+** | ACL 논문 기반 찬반 논거 |
| **`r/changemyview` 정제 코퍼스** | [Siddish/change-my-view-subreddit-cleaned](https://huggingface.co/datasets/Siddish/change-my-view-subreddit-cleaned) | **즉시 다운로드** (`2023-09`) | 비재배포 · 근거가 뚜렷한 설득형 토론 |
| **Kialo 찬반 트리** | [timchen0618/Kialo](https://huggingface.co/datasets/timchen0618/Kialo) | `kialo.dev/test.jsonl` (`gated: false`) | **`MIT`** · 쟁점별 찬성·반대 트리 구조 |
| **Qbias (AllSides 기반)** | [irgroup/Qbias](https://github.com/irgroup/Qbias) | 수천 건 (좌·중·우 매체 라벨) | 진보·중도·보수 매체 프레이밍 대조용 |
| **Cornell ConvoKit** | [CornellNLP/ConvoKit](https://github.com/CornellNLP/ConvoKit) | 대규모 공개 툴킷 | `CMV`, `Wikipedia AfD` 등 대화·논쟁 데이터 |
| **OpenCaselist** | [Yusuf5/OpenCaselist](https://huggingface.co/datasets/Yusuf5/OpenCaselist) | **350만 건+** | 학생·경기 토론 근거 문서 |
| **DEBATE_LLM** | [seantw/DEBATE_LLM](https://huggingface.co/datasets/seantw/DEBATE_LLM) | 성인 토론 2.8만 건+ | 연구·비상업용 (초기/최종 입장 포함) |

*(참고: 추가 참고용 학술 데이터셋으로 **`Zenodo 3941387` (`Reddit Mental Health Dataset`, `odc-pddl`)**도 존재를 확인했습니다. 다만 이 레포 안의 `opinion-tools/collection/universities/` · `recent-students/` · `non-students/`는 스크립트만 있으며 원자료는 별도 확보가 필요합니다.)*

---

## 5. 한국어 커뮤니티·토론 후보 (한국어 확장 시)

| 출처 | 접근 경로 | 특징 및 주의사항 |
|---|---|---|
| **AI-Hub** | https://www.aihub.or.kr | 국내 최대 무료 AI 데이터 개방(토론·대화 요약, 텍스트 윤리검증 등). 회원가입·본인인증 후 신청 |
| **청와대 국민청원 아카이브** | [lovit/petitions_archive](https://github.com/lovit/petitions_archive) | 2017~2019 한국어 청원 (`small.py` 코드 존재). 이용 조건 미표시·비식별 한계로 **공개 금지** |
| **Hugging Face 한국어셋** | https://huggingface.co/datasets | `korean debate`, `korean community`, `korean ethics` 검색 |

---

## 6. 직접 테스트·확인 후 **제외 / 차단된** 출처 (시간 절약용)

| 출처 | 상태 / 제외 이유 | 근거 |
|---|---|---|
| **Stack Exchange** (`politics`, `economics`, `law`) | **제외** — 개인 의견 제한 | 블라인드 채점 **148/163(90.8%)**이 중립 설명(`0`), 찬반 15건뿐 |
| **Nostr** (`wss://search.nos.today`) | **제외** — 뉴스·잡담 비중 과다 | 블라인드 채점 **54/70(77.1%)**이 모호/뉴스(`0`), 찬반 16건뿐 |
| **Quarter to Three** (`everything-else`) | **제외** — 잡담 비중 과다 | Track A 논쟁 필터 통과율 **1.3%**(2/150) |
| **Reddit 공식 무료 OAuth / `reddit.com/*.json`** | **차단** — 즉시 발급 종료 | Responsible Builder Policy 수동 승인/Devvit 전환, `.json` **HTTP 403** |
| **Arctic Shift 검색 API / PullPush / Lemmy 검색** | **불안정** — 현재 실수집 불가 | 직접 프로브 시 Arctic Shift **HTTP 500**, PullPush·Lemmy 검색 **타임아웃** |
| **`open-index/arctic` / `REDDIT_comments` / `DataDump1/*`** | **인증·승인 필요** | `HTTP 401` 또는 `gated: manual` — 무인증 `Binxk/pushshift-reddit`으로 대체 |
| **`MetaFilter`** | **제외** — `robots.txt` AI 학습 제한 | `Content-Signal: search=yes,ai-train=no,use=reference` 명시 |
| **`Mumsnet`** | **제외** — 약관상 수집 금지 | Terms of Use에서 자동 수집·TDM 명시적 금지 |
| **`VoiceOfML/Teachers`** | **제외** — 오탐(교사 포럼 아님) | 실제 확인 시 중국어 도서(LFS) 저장소 |
| **`Jiangsatan/bfc-l03-parenting`** | **제외** — 오탐(커뮤니티 글 아님) | 실제 확인 시 일반 육아 가이드 문체 텍스트 |
| **`mo-mittal/reddit_political_subs`** | **제외** — 데이터 없음 | 실제 파일 목록에 `.py` 스크립트만 존재 |

---

## 7. 성향·주제 균형 현황 (모든 빈자리 → 검증된 출처 매핑 완료)

| 축 | 확보 상태 | 매핑된 출처 | 남은 실측/제약 |
|---|---|---|---|
| **진보·사회** | ✅ 확보·실측 완료 | `Bluesky` (중립 검색분) | 찬반 검색 혼입 제거 후 재집계 |
| **IT·실용** | ✅ 확보·실측 완료 | `Hacker News` (`open-index/hacker-news`) | 학교·종교 주제 보완 필요 |
| **중도 · 고전자유 · 경제정책** | ✅ **채움 (최신 2026-12)** | **`Marginal Revolution AI Archive`** (192만 댓글) + **`Binxk/pushshift-reddit`** (`r/moderatepolitics`, `r/NeutralPolitics`, `r/centrist`) | MR은 이슈별 수율·MAE 실측 전, Reddit은 2025-12까지·월 35~39 GB 필터링 필요 |
| **온건 보수 · 보수** | ✅ **채움** | **`Binxk/pushshift-reddit`** (`r/AskConservatives`, `r/Conservative`, `r/libertarian`) + **`Truth Social`** *(정치 큰 이슈 보조)* | Reddit 2025-12 기준, Truth Social은 2024년·극단 편향 |
| **합리주의 · AI/과학 정책** | ✅ **채움 (최신 2026~2027)** | **`LessWrong`** (90.6만 댓글) + **`EA Forum`** (실시간 GraphQL) | 특수 집단(고학력·합리주의) 편향, 이슈별 수율 실측 전 |
| **학생 · 학교 생활** | ✅ **채움 (최신 2027-01)** | **`College Confidential`** (`Applying to College` 122만 + `College Life` 47만) + **`Binxk/pushshift-reddit`** (`r/college`, `r/GenZ`) + **`PERSUADE 2.0`** *(B1)* | CC는 잡담·입시 필터 필수, 미국 중상위권 편향 |
| **학부모** | ✅ **채움 (최신 2027-01)** | **`College Confidential`** (`Parent Cafe` 222만 + `Parents Forum` 160만 + `Paying for College` 50만) + **`Binxk/pushshift-reddit`** (`r/Parenting`) | CC는 중상위권 입시 학부모 편향 |
| **교사 · 교육 현장** | ✅ **채움 (2025-12 Reddit + MIT 사례)** | **`Binxk/pushshift-reddit`** (`r/Teachers`, `r/education`) + **`Edustories-en`** (1,492건, `MIT`, *B1*) | *2026년 실시간 교사 포럼의 대규모 공개 데이터는 별도 미확보* |
| **공개 원문 인용** | ✅ 즉시 가능 | `uk-policy-questions.db` + `PERSUADE 2.0` + `Edustories-en` + `DebateLabKIT` (`ODC-By`) + `Kialo` (`MIT`) | `uk-policy-questions.db` 어댑터 필요 |

### 바로 검증할 우선순위 (수집·채점 검증)
1. **`Marginal Revolution` baseline + 최신 주간 업데이트 다운로드** (총 **~379 MB**로 가볍고 `robots.txt` 명시 허용) → 우리 38개 이슈·12개 여론조사 기준표에 **실제 수율과 오차(MAE) 측정**.
2. **`Binxk/pushshift-reddit`에서 2025년 1~2개월치만 받아** `moderatepolitics` · `AskConservatives` · `Conservative` · `Teachers` · `Parenting` · `college` · `GenZ`만 스트리밍 추출 후 원본 `.zst` 삭제 → **중도·보수·학생·교사·학부모 실측치 확보**.
3. **`College Confidential`** `/c/`·`/t/` 소량 샘플 수집 → 입시·잡담을 제외한 **교육·정책 논쟁글 수율 검증**.
4. 여론조사 기준표는 **[Pew](https://www.pewresearch.org/datasets/) / [Gallup](https://news.gallup.com) / [ANES](https://electionstudies.org/data-center/) / [GSS](https://gssdataexplorer.norc.org/) / [Roper iPoll](https://ropercenter.cornell.edu/) / [KOSSDA](https://kossda.snu.ac.kr)**에서 **30~50개 이슈**로 확장.
