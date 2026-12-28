(function () {
  'use strict';

  if (globalThis.__OFFTHREAD_YT_CAPTURE_INITIALIZED__) {
    return;
  }
  globalThis.__OFFTHREAD_YT_CAPTURE_INITIALIZED__ = true;

  const dom = globalThis.OffThreadYtDom;
  const schema = globalThis.OffThreadYtSchema;
  const hudApi = globalThis.OffThreadYtHud;
  const utils = globalThis.OffThreadYtExtractorUtils;

  const AUTO_CAPTURE_COOLDOWN_MS = 650;
  const MIN_COMMENTS_CAPTURE_THRESHOLD = 4;

  let stage = 'IDLE'; // IDLE | PICK_VIDEO | GUIDE_TRANSCRIPT | GUIDE_COMMENTS | REVIEW_AND_SAVE | SAVED
  let session = null;
  let autoCapture = true;
  let busy = false;
  let flashText = '';
  let flashType = 'info';
  let flashTimer = null;

  let latestMeta = null;
  let commentIndexByKey = new Map();
  let pendingNewCommentsSinceCapture = 0;
  let accumulatedScrollPx = 0;
  let lastScrollViewportHeight = window.innerHeight || 600;
  let lastCaptureTimestamp = 0;
  let lastScrollPositions = new WeakMap();
  let lastWindowScrollY = 0;
  let latestPrompts = { hasRepliesButtons: false, repliesButtonsCount: 0, hasReadMoreButtons: false };

  let waitingForCommentsView = false;
  let pendingScrollCapture = false;

  let domObserver = null;
  let watcherTimer = null;
  let commentDebounceTimer = null;
  let commentCooldownTimer = null;
  let transcriptExtractedOnce = false;
  let autoTranscriptStatus = 'idle'; // idle | loading | success | no_captions | fallback_manual
  let autoTranscriptNote = '';

  const hud = hudApi.createHud({
    onClose: stopAndClose,
    onReset: startSession,
    onConfirmVideo: confirmCurrentVideo,
    onRescanTranscript: () => {
      const tr = dom.extractTranscriptFromDom();
      if (tr.panelOpen && tr.segments.length > 0) {
        syncMetadataAndTranscript(true);
      } else {
        attemptAutoTranscript(true);
      }
    },
    onGoToComments: enterCommentsStage,
    onBackToTranscript: () => {
      if (!session) return;
      stage = 'GUIDE_TRANSCRIPT';
      waitingForCommentsView = false;
      logAction('back_to_transcript_stage');
      syncMetadataAndTranscript(false);
      refreshUi();
    },
    onManualCapture: () => {
      const capStage = stage === 'GUIDE_TRANSCRIPT' ? 'video_frame' : 'manual';
      takeScreenshot(capStage, '사용자 수동 캡처');
    },
    onToggleAutoCapture: (val) => {
      autoCapture = Boolean(val);
      logAction('toggle_auto_capture', { enabled: autoCapture });
      refreshUi();
    },
    onFinishAndSave: finishAndSave,
    onOpenViewer: () => {
      if (!session) return;
      sendMessageSafe({ type: 'OPEN_VIEWER', sessionId: session.sessionId });
    },
    onDownloadJson: downloadCurrentSessionJson
  });

  function sendMessageSafe(msg) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (response) => {
          if (chrome.runtime.lastError) {
            resolve({ ok: false, error: chrome.runtime.lastError.message });
          } else {
            resolve(response || { ok: false, error: 'Empty response' });
          }
        });
      } catch (err) {
        resolve({ ok: false, error: err && err.message ? err.message : String(err) });
      }
    });
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function logAction(action, detail) {
    if (!session) return;
    session.userActionsLog.push({
      action,
      at: new Date().toISOString(),
      detail: detail || null
    });
  }

  function setFlash(msg, type) {
    flashText = msg || '';
    flashType = type || 'info';
    if (flashTimer) clearTimeout(flashTimer);
    refreshUi();
    if (flashText) {
      flashTimer = setTimeout(() => {
        flashText = '';
        refreshUi();
      }, 3000);
    }
  }

  function buildUiState() {
    const cur = dom.detectCurrentVideo();
    const video = session ? session.video : latestMeta || {};
    const cov = session ? session.coverage : {};
    const segCount = session && session.transcript ? session.transcript.segments.length : 0;

    let guideTitle = '';
    let guideDesc = '';
    let tip = '';

    if (stage === 'PICK_VIDEO') {
      if (cur.videoId) {
        guideTitle = '현재 재생 중인 영상을 감지했어요';
        guideDesc = '아래 버튼을 눌러 메타데이터, 자막(스크립트), 댓글 수집을 시작하세요.';
      } else {
        guideTitle = '분석할 유튜브 영상을 열어 주세요';
        guideDesc = '원하는 일반 영상(/watch) 또는 쇼츠(/shorts)를 클릭하면 자동으로 감지합니다.';
      }
    } else if (stage === 'GUIDE_TRANSCRIPT') {
      if (segCount > 0) {
        const lang = session && session.transcript && session.transcript.language;
        const src = (session && session.transcript && session.transcript.source) || '';
        const srcLabel =
          src === 'youtube_transcript_panel'
            ? '패널 DOM'
            : src === 'youtube_player_timedtext'
              ? '플레이어 자막 자동 추출'
              : src === 'youtube_innertube_transcript'
                ? 'Innertube 자동 추출'
                : '자동 추출';
        guideTitle = `자막 ${segCount}개 구간 수집 완료!`;
        guideDesc = `${srcLabel}${lang ? ` (${lang})` : ''}로 타임스탬프와 전체 발화 텍스트를 확보했습니다. 이제 댓글 수집 단계로 이동해 주세요.`;
      } else if (autoTranscriptStatus === 'loading') {
        guideTitle = '자막과 설명란을 자동 추출하는 중...';
        guideDesc = '잠시만 기다려 주세요. 유튜브 플레이어에서 자막 트랙을 직접 불러오고 있습니다.';
      } else if (autoTranscriptStatus === 'no_captions') {
        guideTitle = '이 영상에는 제공되는 자막이 없어요';
        guideDesc = '필요하면 "현재 화면 캡처"로 대표 프레임을 남기고 댓글 수집 단계로 이동해 주세요.';
      } else {
        guideTitle = '자동 추출 실패 — "스크립트 표시"를 눌러 주세요';
        guideDesc = '설명란 → "스크립트 표시"를 열어 주시면 우측 패널에서 자막을 대신 읽어옵니다. 자막이 없으면 바로 다음 단계로 넘어가세요.';
      }

      const hints = [];
      if (segCount === 0 && autoTranscriptNote) {
        hints.push(`진단: ${autoTranscriptNote}`);
      }
      if (segCount === 0 && latestMeta && latestMeta.hasCollapsedDescription) {
        hints.push('설명란의 "더보기"를 누르면 전체 본문과 챕터까지 함께 수집됩니다.');
      }
      if (segCount === 0 && autoTranscriptStatus === 'fallback_manual' && latestMeta && latestMeta.hasTranscriptButtonVisible) {
        hints.push('"스크립트 표시" 버튼이 화면에 보입니다. 클릭해 주세요.');
      }
      if (hints.length > 0) tip = `💡 ${hints.join(' ')}`;
    } else if (stage === 'GUIDE_COMMENTS') {
      if (waitingForCommentsView) {
        guideTitle =
          video.videoType === 'shorts'
            ? '쇼츠 댓글 패널을 열어 주세요'
            : '아래로 스크롤해 댓글창을 띄워 주세요';
        guideDesc =
          video.videoType === 'shorts'
            ? '오른쪽 댓글 아이콘을 눌러 댓글창이 열리면 자동으로 첫 화면을 캡처합니다.'
            : '댓글 영역이 화면에 들어오면 자동으로 첫 증거 캡처와 댓글 수집을 시작합니다.';
      } else {
        guideTitle = '댓글창을 천천히 아래로 스크롤하세요';
        guideDesc = '댓글·대댓글·타임스탬프 언급("3:42")이 자동 수집되며 일정 간격마다 증거 캡처를 남깁니다.';

        const hints = [];
        if (latestPrompts.hasRepliesButtons) {
          hints.push(`"답글 보기" 버튼이 ${latestPrompts.repliesButtonsCount}개 보입니다. 펼치면 대댓글도 수집됩니다.`);
        }
        if (latestPrompts.hasReadMoreButtons) {
          hints.push('"자세히 보기"를 누르면 긴 댓글 원문이 저장됩니다.');
        }
        if (hints.length > 0) tip = `💡 ${hints.join(' ')}`;
      }
    } else if (stage === 'REVIEW_AND_SAVE') {
      guideTitle = '수집 데이터를 저장하고 있어요';
      guideDesc = '로컬 IndexedDB에 안전하게 기록 중입니다.';
    } else if (stage === 'SAVED') {
      guideTitle = '로컬 저장이 완료됐어요!';
      guideDesc = '뷰어에서 자막·댓글을 함께 보고, 댓글 속 타임스탬프를 눌러 해당 발화 구간으로 바로 이동할 수 있습니다.';
    }

    return {
      stage,
      hasVideo: Boolean(cur.videoId),
      videoTitle: video.title || (latestMeta && latestMeta.title) || '',
      channelName: video.channelName || (latestMeta && latestMeta.channelName) || '',
      videoType: video.videoType || cur.videoType,
      guideTitle,
      guideDesc,
      tip,
      flash: flashText,
      flashType,
      transcriptCount: segCount,
      commentsCount: session ? session.comments.length : 0,
      reportedComments: (video && video.reportedCommentCount) || null,
      capturesCount: cov.totalScreenshotsCount || 0,
      recentComments: session ? session.comments.slice(-2) : [],
      autoCapture,
      busy
    };
  }

  function refreshUi() {
    if (stage === 'IDLE') return;
    hud.render(buildUiState());
  }

  function syncMetadataAndTranscript(manualTrigger) {
    if (!session) return;
    const meta = dom.extractVideoMetadata();
    latestMeta = meta;

    if (meta.title) session.video.title = meta.title;
    if (meta.channelName) session.video.channelName = meta.channelName;
    if (meta.channelUrl) session.video.channelUrl = meta.channelUrl;
    if (meta.subscriberCountText) session.video.subscriberCountText = meta.subscriberCountText;
    if (meta.viewCountText) {
      session.video.viewCountText = meta.viewCountText;
      session.video.viewCount = meta.viewCount;
    }
    if (meta.publishedDateText) session.video.publishedDateText = meta.publishedDateText;
    if (meta.likeCountText) {
      session.video.likeCountText = meta.likeCountText;
      session.video.likeCount = meta.likeCount;
    }
    if (meta.description && meta.description.length >= (session.video.description || '').length) {
      session.video.description = meta.description;
    }
    if (meta.thumbnailUrl) session.video.thumbnailUrl = meta.thumbnailUrl;
    if (meta.reportedCommentCount !== null) {
      session.video.reportedCommentCount = meta.reportedCommentCount;
      session.video.reportedCommentCountText = meta.reportedCommentCountText;
    }
    if (meta.commentSortOrder) {
      session.video.commentSortOrder = meta.commentSortOrder;
    }
    if (Array.isArray(meta.chapters) && meta.chapters.length >= (session.chapters || []).length) {
      session.chapters = meta.chapters;
    }

    const tr = dom.extractTranscriptFromDom();
    if (tr.panelOpen && tr.segments.length > 0) {
      const prevCount = session.transcript.segments.length;
      if (tr.segments.length >= prevCount || manualTrigger) {
        session.transcript = {
          available: true,
          language: tr.language || session.transcript.language || '',
          source: 'youtube_transcript_panel',
          segmentCount: tr.segments.length,
          totalCharacters: tr.segments.reduce((acc, s) => acc + (s.text || '').length, 0),
          segments: tr.segments
        };
        if (!transcriptExtractedOnce || tr.segments.length > prevCount || manualTrigger) {
          transcriptExtractedOnce = true;
          logAction('transcript_extracted', { segmentCount: tr.segments.length, language: tr.language });
          setFlash(`자막 ${tr.segments.length}개 구간 자동 추출 완료!`);
        }
      }
    } else if (manualTrigger) {
      setFlash('열린 스크립트 패널을 찾지 못했습니다. "스크립트 표시"를 눌러 주세요.', 'error');
    }

    schema.recomputeCoverage(session);
    refreshUi();
  }

  function mergeComments() {
    if (!session) return { added: 0, visibleKeys: [] };
    const meta = dom.extractVideoMetadata();
    if (meta.reportedCommentCount !== null) {
      session.video.reportedCommentCount = meta.reportedCommentCount;
      session.video.reportedCommentCountText = meta.reportedCommentCountText;
    }
    if (meta.commentSortOrder) {
      session.video.commentSortOrder = meta.commentSortOrder;
    }

    const extracted = dom.extractVisibleComments();
    const visibleKeys = [];
    let added = 0;
    const nowIso = new Date().toISOString();

    for (let i = 0; i < extracted.length; i++) {
      const c = extracted[i];
      if (c.isVisibleNow) {
        visibleKeys.push(c.commentKey);
      }
      if (commentIndexByKey.has(c.commentKey)) {
        const existing = session.comments[commentIndexByKey.get(c.commentKey)];
        if (existing) {
          if (c.likeCount !== null && existing.likeCount === null) {
            existing.likeCount = c.likeCount;
            existing.likeCountText = c.likeCountText;
          }
          if (c.isReply && !existing.isReply) existing.isReply = true;
        }
        continue;
      }

      const record = {
        commentKey: c.commentKey,
        observedOrder: session.comments.length + 1,
        authorHandle: c.authorHandle,
        isReply: c.isReply,
        isPinned: c.isPinned,
        isHeartedByCreator: c.isHeartedByCreator,
        text: c.text,
        likeCountText: c.likeCountText,
        likeCount: c.likeCount,
        postedAtText: c.postedAtText,
        mentionedTimestamps: c.mentionedTimestamps || [],
        captureIds: [],
        firstSeenAt: nowIso
      };
      commentIndexByKey.set(record.commentKey, session.comments.length);
      session.comments.push(record);
      added += 1;
    }

    latestPrompts = dom.detectCommentPrompts();
    schema.recomputeCoverage(session);
    return { added, visibleKeys };
  }

  async function takeScreenshot(captureStage, note) {
    if (!session || busy) return null;
    busy = true;
    refreshUi();

    const isOverview = captureStage === 'video_overview' || captureStage === 'video_frame';
    try {
      const visibleInfo = !isOverview ? mergeComments() : { visibleKeys: [] };

      hud.setHiddenForCapture(true);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      const res = await sendMessageSafe({ type: 'CAPTURE_TAB' });
      hud.setHiddenForCapture(false);

      if (!res || !res.ok || !res.dataUrl) {
        setFlash(`캡처 실패: ${(res && res.error) || '알 수 없는 오류'}`, 'error');
        return null;
      }

      const captureId = `cap_${session.captures.length + 1}`;
      session.captures.push({
        captureId,
        stage: captureStage,
        capturedAt: new Date().toISOString(),
        note: note || '',
        visibleCommentKeys: visibleInfo.visibleKeys,
        dataUrl: res.dataUrl
      });

      lastCaptureTimestamp = Date.now();
      if (!isOverview) {
        pendingNewCommentsSinceCapture = 0;
        accumulatedScrollPx = 0;
      }

      for (let i = 0; i < visibleInfo.visibleKeys.length; i++) {
        const idx = commentIndexByKey.get(visibleInfo.visibleKeys[i]);
        if (typeof idx === 'number' && session.comments[idx]) {
          if (!session.comments[idx].captureIds.includes(captureId)) {
            session.comments[idx].captureIds.push(captureId);
          }
        }
      }

      schema.recomputeCoverage(session);
      logAction('capture', { captureId, stage: captureStage, note });
      setFlash(
        captureStage === 'video_overview'
          ? '영상 대표 화면 캡처 완료!'
          : `화면 캡처 완료 (${captureId})`
      );
      return captureId;
    } finally {
      hud.setHiddenForCapture(false);
      busy = false;
      refreshUi();

      if (stage === 'GUIDE_COMMENTS' && pendingScrollCapture && !waitingForCommentsView) {
        pendingScrollCapture = false;
        setTimeout(() => evaluateCommentCapture(), 80);
      }
    }
  }

  async function attemptAutoTranscript(isManualRetry) {
    if (!session) return;
    if (autoTranscriptStatus === 'loading') return;
    if (!isManualRetry && session.transcript && session.transcript.segments.length > 0) return;

    autoTranscriptStatus = 'loading';
    autoTranscriptNote = '';
    refreshUi();

    const res = await sendMessageSafe({
      type: 'FETCH_TRANSCRIPT_AUTO',
      videoId: session.video.videoId || ''
    });

    if (!session) return;

    // Merge full description & chapters even when no caption track exists
    if (res && res.fullDescription && res.fullDescription.length >= (session.video.description || '').length) {
      session.video.description = res.fullDescription;
      const mergedChapters = dom.extractChapters(session.video.description);
      if (mergedChapters.length >= (session.chapters || []).length) {
        session.chapters = mergedChapters;
      }
    }

    if (res && res.ok && Array.isArray(res.segments) && res.segments.length > 0) {
      session.transcript = {
        available: true,
        language: res.language || '',
        source: res.source || 'youtube_player_timedtext',
        segmentCount: res.segments.length,
        totalCharacters: res.segments.reduce((acc, s) => acc + (s.text || '').length, 0),
        segments: res.segments
      };
      transcriptExtractedOnce = true;
      autoTranscriptStatus = 'success';
      autoTranscriptNote = '';
      schema.recomputeCoverage(session);
      logAction('transcript_auto_extracted', {
        source: res.source,
        language: res.language,
        isAutoGenerated: res.isAutoGenerated,
        segmentCount: res.segments.length,
        debugTrail: res.debugTrail || []
      });
      setFlash(`자막 ${res.segments.length}개 구간 자동 추출 완료!${res.language ? ` (${res.language})` : ''}`);
      return;
    }

    if (res && res.reason === 'no_caption_tracks') {
      autoTranscriptStatus = 'no_captions';
      autoTranscriptNote = '';
      logAction('transcript_auto_none', { debugTrail: res.debugTrail || [] });
      setFlash('이 영상은 제공되는 자막 트랙이 없습니다.');
    } else {
      autoTranscriptStatus = 'fallback_manual';
      const trail = res && Array.isArray(res.debugTrail) ? res.debugTrail.join(' > ') : '';
      const errDetail = (res && (res.error || res.reason)) || 'unknown';
      autoTranscriptNote = trail ? `${errDetail} (${trail})` : errDetail;
      logAction('transcript_auto_fallback', { reason: errDetail, debugTrail: (res && res.debugTrail) || [] });
      syncMetadataAndTranscript(false);
      if (isManualRetry && session.transcript.segments.length === 0) {
        setFlash('자동 추출에 실패했어요. "스크립트 표시" 패널을 열어 주세요.', 'error');
      }
    }

    schema.recomputeCoverage(session);
    refreshUi();
  }

  async function confirmCurrentVideo() {
    const cur = dom.detectCurrentVideo();
    if (!cur.videoId) {
      setFlash('유튜브 영상 페이지(/watch 또는 /shorts)에서 실행해 주세요.', 'error');
      return;
    }

    latestMeta = dom.extractVideoMetadata();
    session = schema.createSession(latestMeta);
    commentIndexByKey = new Map();
    pendingNewCommentsSinceCapture = 0;
    accumulatedScrollPx = 0;
    pendingScrollCapture = false;
    waitingForCommentsView = false;
    transcriptExtractedOnce = false;
    autoTranscriptStatus = 'idle';
    autoTranscriptNote = '';
    lastCaptureTimestamp = 0;
    lastScrollPositions = new WeakMap();
    lastWindowScrollY = window.scrollY;

    stage = 'GUIDE_TRANSCRIPT';
    logAction('video_selected', { videoId: cur.videoId, videoType: cur.videoType, title: latestMeta.title });

    attachSessionListeners();
    syncMetadataAndTranscript(false);
    refreshUi();

    // Run automatic transcript extraction and overview capture concurrently
    const transcriptPromise = attemptAutoTranscript(false);
    await delay(200);
    await takeScreenshot('video_overview', '영상 대표 화면');
    await transcriptPromise;
  }

  async function onCommentsEnteredView() {
    if (stage !== 'GUIDE_COMMENTS' || !session || !waitingForCommentsView) return;
    waitingForCommentsView = false;
    accumulatedScrollPx = 0;
    pendingNewCommentsSinceCapture = 0;
    pendingScrollCapture = false;
    lastScrollPositions = new WeakMap();
    lastWindowScrollY = window.scrollY;
    refreshUi();

    await delay(220);
    if (stage !== 'GUIDE_COMMENTS' || !session) return;
    mergeComments();
    refreshUi();
    await takeScreenshot('comments_scroll', '댓글 수집 시작 화면');
  }

  async function enterCommentsStage() {
    if (!session) return;
    // Capture any late transcript/description updates before switching stages
    syncMetadataAndTranscript(false);
    stage = 'GUIDE_COMMENTS';
    accumulatedScrollPx = 0;
    pendingNewCommentsSinceCapture = 0;
    pendingScrollCapture = false;
    lastScrollPositions = new WeakMap();
    lastWindowScrollY = window.scrollY;
    logAction('enter_comments_stage');

    if (!dom.isCommentsSectionInView()) {
      waitingForCommentsView = true;
      setFlash('댓글창이 화면에 보이면 자동으로 첫 캡처를 시작합니다.');
      refreshUi();
      return;
    }

    waitingForCommentsView = false;
    mergeComments();
    refreshUi();
    await takeScreenshot('comments_scroll', '댓글 수집 시작 화면');
  }

  async function evaluateCommentCapture() {
    if (stage !== 'GUIDE_COMMENTS' || !session) return;

    if (waitingForCommentsView) {
      if (dom.isCommentsSectionInView()) {
        onCommentsEnteredView();
      }
      return;
    }

    const result = mergeComments();
    if (result.added > 0) {
      pendingNewCommentsSinceCapture += result.added;
    }
    refreshUi();

    if (!autoCapture) return;

    const decision = utils
      ? utils.shouldTriggerScrollCapture({
          accumulatedScrollPx,
          viewportHeight: lastScrollViewportHeight,
          pendingNewComments: pendingNewCommentsSinceCapture,
          minComments: MIN_COMMENTS_CAPTURE_THRESHOLD
        })
      : {
          trigger: accumulatedScrollPx >= 240 || pendingNewCommentsSinceCapture >= MIN_COMMENTS_CAPTURE_THRESHOLD,
          reason: accumulatedScrollPx >= 240 ? 'scroll' : 'comments'
        };

    if (!decision.trigger) return;

    if (busy) {
      pendingScrollCapture = true;
      return;
    }

    const sinceLast = Date.now() - lastCaptureTimestamp;
    if (sinceLast < AUTO_CAPTURE_COOLDOWN_MS) {
      pendingScrollCapture = true;
      if (!commentCooldownTimer) {
        commentCooldownTimer = setTimeout(() => {
          commentCooldownTimer = null;
          if (pendingScrollCapture && stage === 'GUIDE_COMMENTS' && !waitingForCommentsView) {
            pendingScrollCapture = false;
            evaluateCommentCapture();
          }
        }, AUTO_CAPTURE_COOLDOWN_MS - sinceLast + 20);
      }
      return;
    }

    await takeScreenshot(
      'comments_scroll',
      decision.reason === 'comments'
        ? `새 댓글 ${pendingNewCommentsSinceCapture}개 감지 자동 캡처`
        : '스크롤 이동 자동 캡처'
    );
  }

  function scheduleCommentCheck() {
    if (commentDebounceTimer) clearTimeout(commentDebounceTimer);
    commentDebounceTimer = setTimeout(() => {
      commentDebounceTimer = null;
      evaluateCommentCapture();
    }, 160);
  }

  function onSessionScroll(e) {
    if (stage !== 'GUIDE_COMMENTS') return;
    if (waitingForCommentsView) {
      if (dom.isCommentsSectionInView()) {
        onCommentsEnteredView();
      }
      return;
    }

    let delta = 0;
    const target = e.target;
    if (target === document || target === document.documentElement || target === window) {
      delta = Math.abs(window.scrollY - lastWindowScrollY);
      lastWindowScrollY = window.scrollY;
      lastScrollViewportHeight = window.innerHeight || 600;
    } else if (target instanceof Element) {
      const prev = lastScrollPositions.has(target) ? lastScrollPositions.get(target) : (target.scrollTop || 0);
      const cur = target.scrollTop || 0;
      delta = Math.abs(cur - prev);
      lastScrollPositions.set(target, cur);
      if (target.clientHeight > 120) {
        lastScrollViewportHeight = target.clientHeight;
      }
    }

    if (delta > 0) {
      accumulatedScrollPx += delta;
      scheduleCommentCheck();
    }
  }

  function onSessionClick(e) {
    if (!e.target || !(e.target instanceof Element)) return;
    if (e.target.closest('#offthread-yt-capture-host')) return;

    if (stage === 'GUIDE_TRANSCRIPT') {
      const btn = e.target.closest('button, tp-yt-paper-button, [role="button"]');
      if (btn) {
        setTimeout(() => syncMetadataAndTranscript(false), 300);
        setTimeout(() => syncMetadataAndTranscript(false), 900);
      }
    } else if (stage === 'GUIDE_COMMENTS') {
      const btn = e.target.closest('button, tp-yt-paper-button, [role="button"]');
      if (btn) {
        scheduleCommentCheck();
      }
    }
  }

  function attachSessionListeners() {
    detachSessionListeners();
    window.addEventListener('scroll', onSessionScroll, true);
    document.addEventListener('click', onSessionClick, true);

    domObserver = new MutationObserver(() => {
      if (stage === 'GUIDE_TRANSCRIPT') {
        syncMetadataAndTranscript(false);
      } else if (stage === 'GUIDE_COMMENTS') {
        if (waitingForCommentsView) {
          if (dom.isCommentsSectionInView()) onCommentsEnteredView();
        } else {
          scheduleCommentCheck();
        }
      }
    });

    if (document.body) {
      domObserver.observe(document.body, { childList: true, subtree: true });
    }

    watcherTimer = setInterval(() => {
      if (stage === 'GUIDE_TRANSCRIPT') {
        syncMetadataAndTranscript(false);
      } else if (stage === 'GUIDE_COMMENTS' && waitingForCommentsView) {
        if (dom.isCommentsSectionInView()) onCommentsEnteredView();
      }
    }, 350);
  }

  function detachSessionListeners() {
    window.removeEventListener('scroll', onSessionScroll, true);
    document.removeEventListener('click', onSessionClick, true);
    if (domObserver) {
      domObserver.disconnect();
      domObserver = null;
    }
    if (watcherTimer) {
      clearInterval(watcherTimer);
      watcherTimer = null;
    }
    if (commentDebounceTimer) {
      clearTimeout(commentDebounceTimer);
      commentDebounceTimer = null;
    }
    if (commentCooldownTimer) {
      clearTimeout(commentCooldownTimer);
      commentCooldownTimer = null;
    }
  }

  async function finishAndSave() {
    if (!session || busy) return;
    syncMetadataAndTranscript(false);
    mergeComments();

    stage = 'REVIEW_AND_SAVE';
    session.completedAt = new Date().toISOString();
    session.durationMs = Math.max(0, Date.now() - new Date(session.capturedAt).getTime());
    schema.recomputeCoverage(session);
    logAction('save_requested', {
      transcriptSegments: session.transcript.segments.length,
      commentsCount: session.comments.length,
      capturesCount: session.captures.length
    });
    detachSessionListeners();
    refreshUi();

    const res = await sendMessageSafe({ type: 'SAVE_SESSION', session });
    if (!res || !res.ok) {
      stage = 'GUIDE_COMMENTS';
      attachSessionListeners();
      setFlash(`저장 실패: ${(res && res.error) || '알 수 없는 오류'}`, 'error');
      return;
    }

    stage = 'SAVED';
    setFlash('로컬 보관함에 저장했습니다.');
    refreshUi();
  }

  function downloadCurrentSessionJson() {
    if (!session) return;
    const payload = schema.formatExportPayload(session, {
      includeScreenshots: true,
      anonymizeAuthors: false
    });
    const id = (session.video && session.video.videoId) || session.sessionId;
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `offthread-yt-${id}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setFlash('JSON 파일 다운로드를 시작했습니다.');
  }

  let pickPollTimer = null;

  function stopPickWatcher() {
    if (pickPollTimer) {
      clearInterval(pickPollTimer);
      pickPollTimer = null;
    }
    window.removeEventListener('yt-navigate-finish', onYouTubeNavigate);
  }

  function onYouTubeNavigate() {
    if (stage === 'PICK_VIDEO') {
      const cur = dom.detectCurrentVideo();
      if (cur.videoId) {
        latestMeta = dom.extractVideoMetadata();
      }
      refreshUi();
    }
  }

  function startSession() {
    detachSessionListeners();
    stopPickWatcher();
    session = null;
    latestMeta = dom.detectCurrentVideo().videoId ? dom.extractVideoMetadata() : null;
    flashText = '';
    stage = 'PICK_VIDEO';

    window.addEventListener('yt-navigate-finish', onYouTubeNavigate);
    pickPollTimer = setInterval(() => {
      if (stage !== 'PICK_VIDEO') {
        stopPickWatcher();
        return;
      }
      if (dom.detectCurrentVideo().videoId) {
        latestMeta = dom.extractVideoMetadata();
      } else {
        latestMeta = null;
      }
      refreshUi();
    }, 500);

    refreshUi();
  }

  function stopAndClose() {
    detachSessionListeners();
    stopPickWatcher();
    stage = 'IDLE';
    session = null;
    latestMeta = null;
    flashText = '';
    hud.unmount();
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message.type !== 'string') return;
    if (message.type === 'START_SESSION') {
      startSession();
      sendResponse({ ok: true, stage });
      return true;
    }
    if (message.type === 'TOGGLE_HUD') {
      if (stage === 'IDLE') startSession();
      else stopAndClose();
      sendResponse({ ok: true, stage });
      return true;
    }
    if (message.type === 'GET_STATUS') {
      sendResponse({
        ok: true,
        stage,
        transcriptCount: session && session.transcript ? session.transcript.segments.length : 0,
        commentsCount: session ? session.comments.length : 0,
        capturesCount: session ? session.captures.length : 0,
        videoId: session && session.video ? session.video.videoId : null
      });
      return true;
    }
  });
})();
