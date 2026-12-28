# Off-Thread · 유튜브 수집 데모 크롬 확장 프로그램

유튜브 영상(일반 `/watch` 및 `/shorts`)을 녹화하거나 슬라이드처럼 캡처하지 않고, **메타데이터 + 챕터 + 타임스탬프 전체 자막(스크립트) + 대표 화면 1장 + 댓글 증거 캡처**를 가볍고 빠르게 수집해 로컬(IndexedDB)에 저장하는 Manifest V3 크롬 확장 프로그램 데모입니다.

> **핵심 장점**
> - 20분짜리 영상도 **타임스탬프 포함 자막 텍스트(수 KB)**로 1초 만에 확보합니다.
> - 댓글 속 타임스탬프(`"3:42 발언은 좀..."`)를 자동 추출해, 뷰어에서 클릭하면 **해당 시점 자막 구간으로 즉시 점프·하이라이트**합니다.
> - 기존 `instagram-capture-demo/` 및 저장소 루트 파일은 건드리지 않고 독립 폴더(`youtube-capture-demo/`)로 구성했습니다.

---

## 1. Chrome에 바로 설치(로드)하기

1. Chrome 주소창에 `chrome://extensions` 입력 후 이동합니다.
2. 오른쪽 상단 **개발자 모드**를 켭니다.
3. 왼쪽 상단 **압축해제된 확장 프로그램을 로드합니다**를 클릭합니다.
4. 아래 폴더를 선택합니다.
   ```
   E:\해커톤\Off-Thread\youtube-capture-demo
   ```
5. 이미 열려 있던 유튜브 탭이 있다면 **`F5` 새로고침** 후 사용하세요.

---

## 2. 사용 방법 (4단계 안내 흐름)

1. **영상 선택**: 유튜브 영상(`/watch?v=...` 또는 `/shorts/...`)에서 확장 아이콘 → **유튜브 영상 수집 시작** → **이 영상 수집 시작** 클릭.
2. **자막 & 메타데이터 자동 수집**:
   - 시작 직후 **영상 대표 화면 1장 캡처**와 함께 **자막(타임스탬프 전체)·전체 설명란·챕터를 자동으로 추출**합니다 (1순위: `captionTracks` `json3`/`xml`, 2순위: Innertube `get_transcript`).
   - 자동 추출이 실패하는 경우에만 **`스크립트 표시`** 패널 DOM 추출 안내로 자동 폴백됩니다. (자막이 아예 없는 영상이면 바로 다음 단계로 넘어가고, 필요 시 `현재 화면 캡처` 버튼으로 시각 프레임을 보완할 수 있습니다.)
3. **댓글 수집**:
   - **댓글 수집으로 이동 →** 클릭 후 아래로 스크롤해 댓글창을 띄우면(쇼츠는 댓글 아이콘 클릭) 첫 증거 캡처가 자동으로 시작됩니다.
   - 댓글창을 천천히 스크롤하면 **댓글·대댓글·고정/하트 여부·타임스탬프 언급**이 중복 없이 누적되고, 일정 스크롤/새 댓글 수마다 증거 캡처를 남깁니다.
4. **저장 및 뷰어 확인**:
   - **수집 완료 및 저장**을 누르면 로컬 IndexedDB에 저장됩니다.
   - 뷰어에서 자막 검색, **댓글 타임스탬프 클릭 → 자막 점프/스니펫 미리보기**, 캡처 확대 보기, 작성자 익명화 토글을 사용할 수 있습니다.

---

## 3. 내보내기 형식 (`offthread-yt-capture-v1`)

- **전체 JSON (캡처 포함)**: 영상 메타 + 챕터 + 자막 + 댓글 + 증거 캡처 Base64
- **분석용 경량 JSON (자막+댓글)**: 이미지 제외, 후속 AI 분석/주장 추출 파이프라인에 바로 투입 가능
- **댓글 CSV**: UTF-8 BOM 포함 (`mentionedTimestamps` 컬럼 포함)
- **자막 TXT**: `[MM:SS] 발화 내용` 형식

---

## 4. 폴더 구조

```
youtube-capture-demo/
├── manifest.json                 # Chrome MV3 매니페스트
├── README.md                     # 설치 및 사용 안내
├── icons/                        # 확장 아이콘 (코랄 레드 테마 PNG)
├── src/
│   ├── shared/
│   │   ├── extractor-utils.js    # URL/타임스탬프/챕터/카운트 파싱, 자막 문맥 매칭, 익명화
│   │   ├── schema.js             # 세션 스키마(offthread-yt-capture-v1), 커버리지, 내보내기
│   │   └── storage.js            # IndexedDB 래퍼 (offthread_yt_capture_db)
│   ├── background/
│   │   └── service-worker.js     # captureVisibleTab 큐/재시도, 유튜브 탭 가드, 저장소 브리지
│   ├── content/
│   │   ├── youtube-dom.js        # 한/영 유튜브 DOM 추출기 (watch/shorts, 자막, 댓글)
│   │   ├── hud.js                # Shadow DOM 드래그 가능 안내 패널
│   │   └── main.js               # 4단계 가이드 상태 머신
│   ├── popup/
│   │   └── popup.html / .css / .js
│   └── viewer/
│       └── viewer.html / .css / .js  # 자막-댓글 타임스탬프 연동 뷰어
└── tests/
    ├── extractor-utils.test.js
    └── schema.test.js
```

---

## 5. 테스트 실행

```bash
node --test tests/extractor-utils.test.js tests/schema.test.js
```
