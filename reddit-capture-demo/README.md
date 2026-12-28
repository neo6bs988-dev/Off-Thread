# Off-Thread · 레딧 수집 데모 크롬 확장 프로그램

레딧(`www.reddit.com` Shreddit 및 `old.reddit.com`)의 게시물과 **중첩 댓글 스레드(depth/parentId/OP/MOD/논란/점수)**를 사용자 안내에 따라 수집하고 로컬(IndexedDB)에 저장하는 Manifest V3 크롬 확장 프로그램 데모입니다.

> **핵심 장점**
> - **DOM + `.json` 하이브리드**: 게시물 선택 직후 같은 출처 `.json?raw_json=1`으로 본문·추천 비율(`upvote_ratio`)·갤러리·플레어를 자동 보강하고, 댓글 단계에서는 사용자가 스크롤한 **실제 노출 순서 + 증거 캡처**를 기록하면서 원할 때 **`스레드 트리 불러오기 (.json)`** 버튼으로 중첩 댓글 트리를 한 번에 병합할 수 있습니다.
> - 기존 `instagram-capture-demo/`, `youtube-capture-demo/`, 저장소 루트 파일은 건드리지 않고 독립 폴더(`reddit-capture-demo/`)로 구성했습니다.

---

## 1. Chrome에 바로 설치(로드)하기

1. Chrome 주소창에 `chrome://extensions` 입력 후 이동합니다.
2. 오른쪽 상단 **개발자 모드**를 켭니다.
3. 왼쪽 상단 **압축해제된 확장 프로그램을 로드합니다**를 클릭합니다.
4. 아래 폴더를 선택합니다.
   ```
   E:\해커톤\Off-Thread\reddit-capture-demo
   ```
5. 이미 열려 있던 레딧 탭이 있다면 **`F5` 새로고침** 후 사용하세요.
6. 툴바 아이콘 색상으로 세 데모를 바로 구분할 수 있습니다: 인스타(청록) · 유튜브(코랄 레드) · **레딧(오렌지)**

---

## 2. 사용 방법 (4단계 안내 흐름)

1. **게시물 선택**: 레딧 게시물 상세 페이지(`/r/.../comments/...`)에서 확장 아이콘 → **레딧 게시물 수집 시작** → **이 게시물 수집 시작** 클릭.
2. **본문 & 메타 보강**:
   - 첫 개요 화면이 자동 캡처되고, 동시에 `.json`에서 전체 본문·추천 비율·플레어·갤러리 URL을 보강합니다.
   - 갤러리 게시물이면 넘기면서 `현재 화면 캡처` 버튼으로 이미지를 추가할 수 있습니다.
3. **댓글 스레드 수집**:
   - **댓글 수집으로 이동 →** 클릭 후 아래로 스크롤해 댓글이 화면에 보이면 첫 증거 캡처가 자동으로 찍힙니다.
   - 천천히 스크롤하면 노출 순서(`observedOrder`)·중첩 깊이(`depth`)·`parentId`·점수(`score`)·`OP`/`MOD`/`고정` 여부가 누적되고 일정 간격마다 자동 캡처됩니다.
   - 접힌 대댓글까지 빠르게 가져오고 싶다면 **`스레드 트리 불러오기 (.json)`** 버튼을 누르세요. 이미 DOM으로 본 댓글의 노출 순서는 유지하면서 빠진 댓글과 `controversiality` 등을 보강합니다.
4. **저장 및 뷰어 확인**:
   - **수집 완료 및 저장**을 누르면 로컬 IndexedDB(`offthread_reddit_capture_db`)에 저장됩니다.
   - 뷰어에서 **들여쓰기된 댓글 트리**, `전체/최상위만/대댓글만` 필터, 작성자 익명화 토글, **댓글↔캡처 연결 점프**, 캡처 확대 보기를 사용할 수 있습니다.

---

## 3. 내보내기 형식 (`offthread-reddit-capture-v1`)

- **전체 JSON (캡처 포함)**: 게시물 메타 + 댓글 트리 + 증거 캡처 Base64
- **분석용 경량 JSON (본문+트리)**: 이미지 제외, 후속 Off-Thread 주장 추출·분포 분석에 바로 투입 가능
- **댓글 CSV**: UTF-8 BOM 포함 (`commentId`, `parentId`, `depth`, `isOp`, `isModerator`, `controversiality`, `score` 등 포함)

---

## 4. 폴더 구조

```
reddit-capture-demo/
├── manifest.json                 # Chrome MV3 매니페스트
├── README.md                     # 설치 및 사용 안내
├── icons/                        # 확장 아이콘 (레딧 오렌지 테마 PNG)
├── src/
│   ├── shared/
│   │   ├── extractor-utils.js    # URL/.json/카운트 파싱, 중첩 트리 평탄화, 익명화
│   │   ├── schema.js             # 세션 스키마(offthread-reddit-capture-v1), 커버리지, 내보내기
│   │   └── storage.js            # IndexedDB 래퍼 (offthread_reddit_capture_db)
│   ├── background/
│   │   └── service-worker.js     # captureVisibleTab 큐/재시도, 레딧 탭 가드, 저장소 브리지
│   ├── content/
│   │   ├── reddit-dom.js         # Shreddit + Old Reddit DOM 추출기 & .json fetcher
│   │   ├── hud.js                # Shadow DOM 드래그 가능 안내 패널
│   │   └── main.js               # 4단계 가이드 상태 머신
│   ├── popup/
│   │   └── popup.html / .css / .js
│   └── viewer/
│       └── viewer.html / .css / .js  # 중첩 댓글 스레드 뷰어
└── tests/
    ├── extractor-utils.test.js
    └── schema.test.js
```

---

## 5. 테스트 실행

```bash
node --test tests/extractor-utils.test.js tests/schema.test.js
```
