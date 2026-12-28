(function () {
  'use strict';

  if (globalThis.__OFFTHREAD_CAPTURE_INITIALIZED__) {
    return;
  }
  globalThis.__OFFTHREAD_CAPTURE_INITIALIZED__ = true;

  const dom = globalThis.OffThreadInstagramDom;
  const schema = globalThis.OffThreadSchema;
  const hudApi = globalThis.OffThreadHud;
  const utils = globalThis.OffThreadExtractorUtils;

  const AUTO_CAPTURE_COOLDOWN_MS = 650;
  const MIN_COMMENTS_CAPTURE_THRESHOLD = 4;

  let stage = 'IDLE'; // IDLE | PICK_POST | GUIDE_POST_MEDIA | GUIDE_COMMENTS | REVIEW_AND_SAVE | SAVED
  let session = null;
  let activeContainer = null;
  let autoCapture = true;
  let busy = false;
  let flashText = '';
  let flashType = 'info';
  let flashTimer = null;

  let seenSlideSignatures = new Set();
  let commentIndexByKey = new Map();
  let pendingNewCommentsSinceCapture = 0;
  let accumulatedScrollPx = 0;
  let lastScrollViewportHeight = window.innerHeight || 600;
  let lastCaptureTimestamp = 0;
  let lastScrollPositions = new WeakMap();
  let lastWindowScrollY = 0;
  let latestPrompts = { hasViewReplies: false, viewRepliesCount: 0, hasLoadMoreComments: false };
  let latestMeta = null;

  let waitingForCommentsPanel = false;
  let pendingScrollCapture = false;
  let pendingSlideCheck = false;

  let domObserver = null;
  let pickWatcherTimer = null;
  let commentPanelWatcherTimer = null;
  let slideDebounceTimer = null;
  let slidePollTimer = null;
  let commentDebounceTimer = null;
  let commentCooldownTimer = null;
  let lastUrl = window.location.href;
  let hoveredCandidate = null;
  let awaitingModalAfterClick = false;
  let initialMediaSignature = '';

  const hud = hudApi.createHud({
    onClose: stopAndClose,
    onReset: restartPickMode,
    onConfirmActivePost: () => {
      const container = dom.findActivePostContainer();
      if (container) {
        lockOntoPost(container);
      } else {
        setFlash('열려 있는 게시물을 찾지 못했어요. 게시물을 먼저 클릭해 주세요.', 'error');
      }
    },
    onGoToComments: enterCommentsStage,
    onBackToMedia: () => {
      if (!session) return;
      stage = 'GUIDE_POST_MEDIA';
      logAction('back_to_media_stage');
      refreshUi();
    },
    onManualCapture: () => {
      const captureStage = stage === 'GUIDE_POST_MEDIA' ? 'post_slide' : 'manual';
      takeScreenshot(captureStage, '사용자 수동 캡처');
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
      }, 2800);
    }
  }

  function buildUiState() {
    const post = session && session.post ? session.post : latestMeta || {};
    const cov = session && session.coverage ? session.coverage : {};
    let guideTitle = '';
    let guideDesc = '';
    let tip = '';

    const activeNow = dom.findActivePostContainer();

    if (stage === 'PICK_POST') {
      if (activeNow) {
        guideTitle = '열려 있는 게시물을 감지했어요';
        guideDesc = '아래 버튼을 눌러 이 게시물 수집을 시작하거나, 다른 게시물을 클릭해서 열어 주세요.';
      } else {
        guideTitle = '분석할 게시물을 클릭해 주세요';
        guideDesc = '인스타그램 피드나 프로필에서 원하는 게시물 위에 마우스를 올린 뒤 클릭하면 자동으로 수집 단계로 넘어갑니다.';
      }
    } else if (stage === 'GUIDE_POST_MEDIA') {
      const meta = latestMeta || post;
      if (meta.isCarousel && meta.hasNextSlide) {
        guideTitle = '사진/슬라이드를 한 장씩 넘겨 주세요';
        guideDesc = '오른쪽 화살표(>)나 키보드 → 키로 넘기면 새 슬라이드가 보일 때마다 자동으로 캡처합니다.';
      } else if (meta.isCarousel && !meta.hasNextSlide) {
        guideTitle = '마지막 슬라이드까지 도달했어요';
        guideDesc = '더 넘길 슬라이드가 없으면 "댓글 수집으로 이동 →" 버튼을 눌러 댓글을 읽어 주세요.';
      } else {
        guideTitle = '게시물 화면을 저장했어요';
        guideDesc = '본문이 잘렸다면 "더 보기"를 눌러 펼쳐 주세요. 준비가 되면 댓글 수집으로 이동하세요.';
      }

      if (meta.hasExpandableCaption) {
        tip = '💡 캡션에 "더 보기"가 보여요. 눌러서 펼치면 전체 본문을 함께 저장합니다.';
      } else if (meta.postType === 'reel') {
        tip = '💡 릴스 게시물입니다. 댓글 아이콘을 열어 댓글창을 띄운 뒤 다음 단계로 넘어가세요.';
      }
    } else if (stage === 'GUIDE_COMMENTS') {
      if (waitingForCommentsPanel) {
        guideTitle = '먼저 댓글창을 열어 주세요';
        guideDesc = '게시물의 말풍선(💬) 또는 "댓글 모두 보기"를 눌러 댓글창을 열면 자동으로 첫 화면을 캡처합니다.';
      } else {
        guideTitle = '댓글창을 천천히 아래로 스크롤하세요';
        guideDesc = '스크롤할 때마다 증거 캡처를 자동으로 남기고, 화면에 나타나는 댓글을 중복 없이 수집합니다.';

        const hints = [];
        if (latestPrompts.hasViewReplies) {
          hints.push(`"답글 보기" 버튼이 ${latestPrompts.viewRepliesCount}개 보여요. 눌러서 펼치면 답글도 수집됩니다.`);
        }
        if (latestPrompts.hasLoadMoreComments) {
          hints.push('"댓글 더 보기"를 누르면 더 많은 댓글을 불러올 수 있어요.');
        }
        if (hints.length > 0) {
          tip = `💡 ${hints.join(' ')}`;
        }
      }
    } else if (stage === 'REVIEW_AND_SAVE') {
      guideTitle = '수집 데이터를 정리하고 있어요';
      guideDesc = '잠시만 기다려 주세요. 로컬 IndexedDB에 안전하게 저장합니다.';
    } else if (stage === 'SAVED') {
      guideTitle = '로컬 저장이 완료됐어요!';
      guideDesc = '뷰어에서 캡처 이미지와 댓글 표를 확인하고, 전체 JSON · 경량 분석용 JSON · CSV로 내보낼 수 있습니다.';
    }

    return {
      stage,
      hasActivePost: Boolean(activeNow),
      postAuthor: post.authorHandle || '',
      shortcode: post.shortcode || '',
      postType: post.postType || '',
      guideTitle,
      guideDesc,
      tip,
      flash: flashText,
      flashType,
      slidesCaptured: cov.slidesCapturedCount || 0,
      commentCaptures: cov.commentScreenshotsCount || 0,
      commentsCount: session ? session.comments.length : 0,
      reportedComments: post.reportedCommentCount || null,
      recentComments: session ? session.comments.slice(-2) : [],
      autoCapture,
      busy
    };
  }

  function refreshUi() {
    if (stage === 'IDLE') return;
    hud.render(buildUiState());
  }

  function mergeComments(container) {
    if (!session || !container) return { added: 0, visibleKeys: [] };
    const meta = dom.extractPostMetadata(container);
    if (meta.caption && (!session.post.caption || meta.caption.length > session.post.caption.length)) {
      session.post.caption = meta.caption;
    }
    if (meta.reportedCommentCount !== null && session.post.reportedCommentCount === null) {
      session.post.reportedCommentCount = meta.reportedCommentCount;
      session.post.reportedCommentCountText = meta.reportedCommentCountText;
    }

    const extracted = dom.extractVisibleComments(container, session.post);
    const visibleKeys = [];
    let added = 0;
    const nowIso = new Date().toISOString();

    for (let i = 0; i < extracted.length; i++) {
      const c = extracted[i];
      if (c.isVisibleNow) {
        visibleKeys.push(c.commentKey);
      }
      if (commentIndexByKey.has(c.commentKey)) {
        const idx = commentIndexByKey.get(c.commentKey);
        const existing = session.comments[idx];
        if (existing) {
          if (c.likeCount !== null && existing.likeCount === null) {
            existing.likeCount = c.likeCount;
            existing.likeCountText = c.likeCountText;
          }
          if (c.isReply && !existing.isReply) {
            existing.isReply = true;
          }
        }
        continue;
      }

      const record = {
        commentKey: c.commentKey,
        observedOrder: session.comments.length + 1,
        authorHandle: c.authorHandle,
        isReply: c.isReply,
        text: c.text,
        likeCountText: c.likeCountText,
        likeCount: c.likeCount,
        postedAtText: c.postedAtText,
        postedAtIso: c.postedAtIso,
        captureIds: [],
        firstSeenAt: nowIso
      };
      commentIndexByKey.set(record.commentKey, session.comments.length);
      session.comments.push(record);
      added += 1;
    }

    latestPrompts = dom.detectMoreCommentPrompts(container);
    schema.recomputeCoverage(session);
    return { added, visibleKeys };
  }

  async function takeScreenshot(captureStage, note, slideIndex) {
    if (!session || busy) return null;
    busy = true;
    refreshUi();

    const isPostStage = captureStage === 'post_overview' || captureStage === 'post_slide';

    try {
      // Skip heavy comment extraction during fast post/slide captures
      const container = resolveCurrentContainer();
      const visibleInfo =
        !isPostStage && container ? mergeComments(container) : { visibleKeys: [] };

      hud.setHiddenForCapture(true);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      const res = await sendMessageSafe({ type: 'CAPTURE_TAB' });
      hud.setHiddenForCapture(false);

      if (!res || !res.ok || !res.dataUrl) {
        setFlash(`캡처 실패: ${(res && res.error) || '알 수 없는 오류'}`, 'error');
        return null;
      }

      const captureId = `cap_${session.captures.length + 1}`;
      const captureEntry = {
        captureId,
        stage: captureStage,
        capturedAt: new Date().toISOString(),
        note: note || '',
        slideIndex: typeof slideIndex === 'number' ? slideIndex : null,
        visibleCommentKeys: visibleInfo.visibleKeys,
        dataUrl: res.dataUrl
      };

      session.captures.push(captureEntry);
      lastCaptureTimestamp = Date.now();
      if (!isPostStage) {
        pendingNewCommentsSinceCapture = 0;
        accumulatedScrollPx = 0;
      }

      // Link captureId to visible comments
      for (let i = 0; i < visibleInfo.visibleKeys.length; i++) {
        const key = visibleInfo.visibleKeys[i];
        const idx = commentIndexByKey.get(key);
        if (typeof idx === 'number' && session.comments[idx]) {
          if (!session.comments[idx].captureIds.includes(captureId)) {
            session.comments[idx].captureIds.push(captureId);
          }
        }
      }

      schema.recomputeCoverage(session);
      logAction('capture', { captureId, stage: captureStage, note });
      setFlash(
        captureStage === 'post_overview'
          ? '게시물 첫 화면 캡처 완료!'
          : captureStage === 'post_slide'
            ? `슬라이드 #${(slideIndex ?? session.coverage.slidesCapturedCount - 1) + 1} 캡처 완료!`
            : `화면 캡처 완료 (${captureId})`
      );
      return captureId;
    } finally {
      hud.setHiddenForCapture(false);
      busy = false;
      refreshUi();

      if (stage === 'GUIDE_COMMENTS' && pendingScrollCapture && !waitingForCommentsPanel) {
        pendingScrollCapture = false;
        setTimeout(() => evaluateCommentCapture(), 80);
      } else if (stage === 'GUIDE_POST_MEDIA' && pendingSlideCheck) {
        pendingSlideCheck = false;
        setTimeout(() => checkForNewSlide(), 80);
      }
    }
  }

  function resolveCurrentContainer() {
    if (stage === 'GUIDE_COMMENTS') {
      const commentScope = dom.findCommentScope(activeContainer);
      if (commentScope) {
        activeContainer = commentScope;
        return commentScope;
      }
    } else if (stage === 'GUIDE_POST_MEDIA') {
      const activeDialog = dom.findActivePostContainer();
      if (activeDialog && activeDialog.closest('div[role="dialog"]')) {
        activeContainer = activeDialog;
        return activeDialog;
      }
    }

    if (activeContainer && document.body.contains(activeContainer) && dom.isElementVisible(activeContainer)) {
      return activeContainer;
    }
    const found = dom.findActivePostContainer();
    if (found) {
      activeContainer = found;
    }
    return found;
  }

  async function lockOntoPost(container) {
    if (!container) return;
    activeContainer = container;
    awaitingModalAfterClick = false;
    hud.hideHighlight();
    detachPickListeners();

    latestMeta = dom.extractPostMetadata(container);
    session = schema.createSession(latestMeta);
    seenSlideSignatures = new Set();
    commentIndexByKey = new Map();
    pendingNewCommentsSinceCapture = 0;
    accumulatedScrollPx = 0;
    pendingScrollCapture = false;
    pendingSlideCheck = false;
    waitingForCommentsPanel = false;
    lastCaptureTimestamp = 0;
    lastScrollPositions = new WeakMap();
    lastWindowScrollY = window.scrollY;

    const sig = dom.getMediaSignature(latestMeta);
    if (sig) seenSlideSignatures.add(sig);

    stage = 'GUIDE_POST_MEDIA';
    logAction('post_selected', {
      shortcode: latestMeta.shortcode,
      url: latestMeta.url,
      isCarousel: latestMeta.isCarousel
    });

    attachSessionListeners();
    refreshUi();

    await delay(250);
    await takeScreenshot('post_overview', '게시물 개요 화면', 0);
  }

  function stopCommentPanelWatcher() {
    if (commentPanelWatcherTimer) {
      clearInterval(commentPanelWatcherTimer);
      commentPanelWatcherTimer = null;
    }
  }

  async function onCommentsPanelOpened(scope) {
    if (stage !== 'GUIDE_COMMENTS' || !session || !waitingForCommentsPanel) return;
    waitingForCommentsPanel = false;
    stopCommentPanelWatcher();
    activeContainer = scope;
    accumulatedScrollPx = 0;
    pendingNewCommentsSinceCapture = 0;
    pendingScrollCapture = false;
    lastScrollPositions = new WeakMap();
    lastWindowScrollY = window.scrollY;
    refreshUi();

    await delay(220);
    if (stage !== 'GUIDE_COMMENTS' || !session) return;
    const latestScope = dom.findCommentScope(activeContainer) || activeContainer;
    if (latestScope) {
      activeContainer = latestScope;
      mergeComments(latestScope);
    }
    refreshUi();
    await takeScreenshot('comments_scroll', '댓글 수집 시작 화면');
  }

  function startCommentPanelWatcher() {
    stopCommentPanelWatcher();
    commentPanelWatcherTimer = setInterval(() => {
      if (stage !== 'GUIDE_COMMENTS' || !waitingForCommentsPanel) {
        stopCommentPanelWatcher();
        return;
      }
      const scope = dom.findCommentScope(activeContainer);
      if (scope) {
        onCommentsPanelOpened(scope);
      }
    }, 250);
  }

  async function enterCommentsStage() {
    if (!session) return;
    stage = 'GUIDE_COMMENTS';
    accumulatedScrollPx = 0;
    pendingNewCommentsSinceCapture = 0;
    pendingScrollCapture = false;
    lastScrollPositions = new WeakMap();
    lastWindowScrollY = window.scrollY;
    logAction('enter_comments_stage');

    const scope = dom.findCommentScope(activeContainer);
    if (!scope) {
      waitingForCommentsPanel = true;
      startCommentPanelWatcher();
      setFlash('댓글창을 열면 자동으로 첫 캡처를 시작합니다.');
      refreshUi();
      return;
    }

    waitingForCommentsPanel = false;
    stopCommentPanelWatcher();
    activeContainer = scope;
    mergeComments(scope);
    refreshUi();
    await takeScreenshot('comments_scroll', '댓글 수집 시작 화면');
  }

  async function finishAndSave() {
    if (!session || busy) return;
    const container = resolveCurrentContainer();
    if (container) {
      mergeComments(container);
    }

    stage = 'REVIEW_AND_SAVE';
    session.completedAt = new Date().toISOString();
    const startMs = new Date(session.capturedAt).getTime();
    session.durationMs = Math.max(0, Date.now() - startMs);
    schema.recomputeCoverage(session);
    logAction('save_requested', {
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
    const jsonText = JSON.stringify(payload, null, 2);
    const code = (session.post && session.post.shortcode) || session.sessionId;
    const filename = `offthread-ig-${code}-${Date.now()}.json`;

    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setFlash('JSON 파일 다운로드를 시작했습니다.');
  }

  // --- Event Handlers: PICK_POST ---
  function onPickMouseMove(e) {
    if (stage !== 'PICK_POST') return;
    const candidate = dom.findCandidatePostFromElement(e.target);
    hoveredCandidate = candidate;
    if (candidate && candidate.element) {
      const label =
        candidate.kind === 'link'
          ? '클릭해서 이 게시물 열기'
          : '클릭해서 이 게시물 선택';
      hud.showHighlight(candidate.element, label);
    } else {
      hud.hideHighlight();
    }
  }

  function onPickClick(e) {
    if (stage !== 'PICK_POST') return;
    if (e.target && e.target.closest && e.target.closest('#offthread-capture-host')) {
      return;
    }
    const candidate = dom.findCandidatePostFromElement(e.target);
    if (!candidate) return;

    if (candidate.kind === 'link') {
      // Let Instagram open the post modal/page naturally, then lock onto it automatically
      awaitingModalAfterClick = true;
      initialMediaSignature = '';
      hud.hideHighlight();
      setFlash('게시물이 열리면 자동으로 수집을 시작합니다...');
      return;
    }

    // Feed article or open dialog: select immediately without blocking Instagram interactions if it's already a dialog
    if (candidate.kind === 'dialog' || candidate.kind === 'article') {
      e.preventDefault();
      e.stopPropagation();
      lockOntoPost(candidate.element);
    }
  }

  function startPickWatcher() {
    if (pickWatcherTimer) clearInterval(pickWatcherTimer);
    lastUrl = window.location.href;
    pickWatcherTimer = setInterval(() => {
      if (stage !== 'PICK_POST') return;
      const currentUrl = window.location.href;
      const urlChanged = currentUrl !== lastUrl;
      lastUrl = currentUrl;

      const active = dom.findActivePostContainer();
      if (active && (awaitingModalAfterClick || urlChanged)) {
        lockOntoPost(active);
        return;
      }
      refreshUi();
    }, 350);
  }

  function attachPickListeners() {
    document.addEventListener('mousemove', onPickMouseMove, true);
    document.addEventListener('click', onPickClick, true);
    startPickWatcher();
  }

  function detachPickListeners() {
    document.removeEventListener('mousemove', onPickMouseMove, true);
    document.removeEventListener('click', onPickClick, true);
    if (pickWatcherTimer) {
      clearInterval(pickWatcherTimer);
      pickWatcherTimer = null;
    }
    hoveredCandidate = null;
    hud.hideHighlight();
  }

  // --- Event Handlers: Media & Comment Collection ---
  function clearSlideTimers() {
    if (slideDebounceTimer) {
      clearTimeout(slideDebounceTimer);
      slideDebounceTimer = null;
    }
    if (slidePollTimer) {
      clearTimeout(slidePollTimer);
      slidePollTimer = null;
    }
  }

  async function checkForNewSlide() {
    if (stage !== 'GUIDE_POST_MEDIA' || !session) return false;
    const container = resolveCurrentContainer();
    if (!container) return false;

    latestMeta = dom.extractPostMetadata(container);
    if (latestMeta.caption && latestMeta.caption.length > (session.post.caption || '').length) {
      session.post.caption = latestMeta.caption;
    }
    if (latestMeta.isCarousel) session.post.isCarousel = true;

    const sig = dom.getMediaSignature(latestMeta);
    if (sig && !seenSlideSignatures.has(sig)) {
      if (busy) {
        pendingSlideCheck = true;
        return true;
      }
      seenSlideSignatures.add(sig);
      const slideIndex = seenSlideSignatures.size - 1;
      await delay(120);
      if (stage !== 'GUIDE_POST_MEDIA' || !session) return true;
      await takeScreenshot('post_slide', `게시물 슬라이드 #${slideIndex + 1}`, slideIndex);
      return true;
    }

    refreshUi();
    return false;
  }

  function triggerFastSlideCheck() {
    if (stage !== 'GUIDE_POST_MEDIA' || !session) return;
    clearSlideTimers();
    let attempts = 0;
    const maxAttempts = 7;

    const poll = async () => {
      if (stage !== 'GUIDE_POST_MEDIA' || !session) {
        slidePollTimer = null;
        return;
      }
      attempts += 1;
      const found = await checkForNewSlide();
      if (found || attempts >= maxAttempts) {
        slidePollTimer = null;
        return;
      }
      slidePollTimer = setTimeout(poll, 90);
    };

    slidePollTimer = setTimeout(poll, 90);
  }

  function scheduleMediaCheckFromMutation() {
    if (slidePollTimer) return;
    if (slideDebounceTimer) clearTimeout(slideDebounceTimer);
    slideDebounceTimer = setTimeout(() => {
      slideDebounceTimer = null;
      checkForNewSlide();
    }, 180);
  }

  async function evaluateCommentCapture() {
    if (stage !== 'GUIDE_COMMENTS' || !session) return;

    if (waitingForCommentsPanel) {
      const opened = dom.findCommentScope(activeContainer);
      if (opened) {
        onCommentsPanelOpened(opened);
      }
      return;
    }

    const container = resolveCurrentContainer();
    if (!container) return;

    const result = mergeComments(container);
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
          if (pendingScrollCapture && stage === 'GUIDE_COMMENTS' && !waitingForCommentsPanel) {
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
    if (stage !== 'GUIDE_COMMENTS' || waitingForCommentsPanel) return;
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

  function onSessionKeydown(e) {
    if (stage === 'GUIDE_POST_MEDIA' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      logAction('slide_key', { key: e.key });
      triggerFastSlideCheck();
    }
  }

  function onSessionClick(e) {
    if (!e.target || !(e.target instanceof Element)) return;
    if (e.target.closest('#offthread-capture-host')) return;

    if (stage === 'GUIDE_POST_MEDIA') {
      const btn = e.target.closest('button, [role="button"]');
      if (btn) {
        const label = (btn.getAttribute('aria-label') || btn.textContent || '').trim();
        if (/다음|이전|next|prev|더\s*보기|more/i.test(label)) {
          logAction('media_interaction', { label: label.slice(0, 40) });
          triggerFastSlideCheck();
        }
      }
    } else if (stage === 'GUIDE_COMMENTS') {
      const btn = e.target.closest('button, [role="button"]');
      if (btn) {
        const label = (btn.textContent || btn.getAttribute('aria-label') || '').trim();
        if (/답글|더\s*보기|reply|more|댓글|comment/i.test(label)) {
          logAction('comment_expand_click', { label: label.slice(0, 40) });
          scheduleCommentCheck();
        }
      }
    }
  }

  function attachSessionListeners() {
    detachSessionListeners();
    window.addEventListener('scroll', onSessionScroll, true);
    window.addEventListener('keydown', onSessionKeydown, true);
    document.addEventListener('click', onSessionClick, true);

    domObserver = new MutationObserver(() => {
      if (stage === 'GUIDE_POST_MEDIA') {
        scheduleMediaCheckFromMutation();
      } else if (stage === 'GUIDE_COMMENTS') {
        if (waitingForCommentsPanel) {
          const opened = dom.findCommentScope(activeContainer);
          if (opened) onCommentsPanelOpened(opened);
        } else {
          scheduleCommentCheck();
        }
      }
    });

    const target = document.body || document.documentElement;
    if (target) {
      domObserver.observe(target, { childList: true, subtree: true });
    }
  }

  function detachSessionListeners() {
    window.removeEventListener('scroll', onSessionScroll, true);
    window.removeEventListener('keydown', onSessionKeydown, true);
    document.removeEventListener('click', onSessionClick, true);
    stopCommentPanelWatcher();
    if (domObserver) {
      domObserver.disconnect();
      domObserver = null;
    }
    clearSlideTimers();
    if (commentDebounceTimer) {
      clearTimeout(commentDebounceTimer);
      commentDebounceTimer = null;
    }
    if (commentCooldownTimer) {
      clearTimeout(commentCooldownTimer);
      commentCooldownTimer = null;
    }
  }

  // --- Lifecycle ---
  function startSession() {
    detachSessionListeners();
    detachPickListeners();
    session = null;
    activeContainer = null;
    latestMeta = null;
    flashText = '';
    awaitingModalAfterClick = false;
    stage = 'PICK_POST';
    attachPickListeners();
    refreshUi();
  }

  function restartPickMode() {
    startSession();
  }

  function stopAndClose() {
    detachPickListeners();
    detachSessionListeners();
    stage = 'IDLE';
    session = null;
    activeContainer = null;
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
      if (stage === 'IDLE') {
        startSession();
      } else {
        stopAndClose();
      }
      sendResponse({ ok: true, stage });
      return true;
    }
    if (message.type === 'GET_STATUS') {
      sendResponse({
        ok: true,
        stage,
        commentsCount: session ? session.comments.length : 0,
        capturesCount: session ? session.captures.length : 0,
        shortcode: session && session.post ? session.post.shortcode : null
      });
      return true;
    }
  });
})();
