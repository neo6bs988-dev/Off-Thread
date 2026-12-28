(function () {
  'use strict';

  if (globalThis.__OFFTHREAD_REDDIT_CAPTURE_INITIALIZED__) {
    return;
  }
  globalThis.__OFFTHREAD_REDDIT_CAPTURE_INITIALIZED__ = true;

  const dom = globalThis.OffThreadRedditDom;
  const schema = globalThis.OffThreadRedditSchema;
  const hudApi = globalThis.OffThreadRedditHud;
  const utils = globalThis.OffThreadRedditExtractorUtils;

  const AUTO_CAPTURE_COOLDOWN_MS = 650;
  const MIN_COMMENTS_CAPTURE_THRESHOLD = 4;

  let stage = 'IDLE'; // IDLE | PICK_POST | GUIDE_POST | GUIDE_COMMENTS | REVIEW_AND_SAVE | SAVED
  let session = null;
  let autoCapture = true;
  let busy = false;
  let loadingJson = false;
  let jsonEnriched = false;
  let cachedJsonResult = null;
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
  let latestPrompts = { hasMoreReplies: false, moreButtonsCount: 0 };

  let waitingForCommentsView = false;
  let pendingScrollCapture = false;

  let domObserver = null;
  let watcherTimer = null;
  let commentDebounceTimer = null;
  let commentCooldownTimer = null;
  let pickPollTimer = null;

  const hud = hudApi.createHud({
    onClose: stopAndClose,
    onReset: startSession,
    onConfirmPost: confirmCurrentPost,
    onGoToComments: enterCommentsStage,
    onBackToPost: () => {
      if (!session) return;
      stage = 'GUIDE_POST';
      waitingForCommentsView = false;
      logAction('back_to_post_stage');
      refreshUi();
    },
    onManualCapture: () => {
      const capStage = stage === 'GUIDE_POST' ? 'post_media' : 'manual';
      takeScreenshot(capStage, '사용자 수동 캡처');
    },
    onImportJsonTree: importFullJsonCommentTree,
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
    const cur = dom.detectCurrentPost();
    const post = session ? session.post : latestMeta || {};
    const cov = session ? session.coverage : {};

    let guideTitle = '';
    let guideDesc = '';
    let tip = '';

    if (stage === 'PICK_POST') {
      if (cur.isPostPage) {
        guideTitle = '열려 있는 레딧 게시물을 감지했어요';
        guideDesc = '아래 버튼을 누르면 대표 화면 캡처와 .json 메타 보강을 시작합니다.';
      } else {
        guideTitle = '분석할 레딧 게시물을 열어 주세요';
        guideDesc = '피드나 서브레딧에서 게시물을 클릭해 상세 페이지로 이동하면 자동으로 감지합니다.';
      }
    } else if (stage === 'GUIDE_POST') {
      guideTitle = jsonEnriched
        ? '게시물 메타데이터와 본문을 확보했어요'
        : '게시물 개요 화면을 저장했어요';
      guideDesc = post.postType === 'gallery'
        ? '갤러리 게시물입니다. 필요하면 다음 이미지를 넘긴 뒤 "현재 화면 캡처"를 누르고 댓글 단계로 이동하세요.'
        : '준비가 되면 "댓글 수집으로 이동 →" 버튼을 눌러 스레드 수집을 시작하세요.';

      if (post.upvoteRatio !== null && typeof post.upvoteRatio === 'number') {
        tip = `추천 비율 ${Math.round(post.upvoteRatio * 100)}% · 표시된 전체 댓글 ${post.reportedCommentCount ?? '?'}개`;
      }
    } else if (stage === 'GUIDE_COMMENTS') {
      if (waitingForCommentsView) {
        guideTitle = '아래로 스크롤해 댓글 스레드를 띄워 주세요';
        guideDesc = '댓글이 화면에 보이면 자동으로 첫 증거 캡처와 수집을 시작합니다. 또는 아래 .json 버튼으로 중첩 트리를 바로 불러올 수 있습니다.';
      } else {
        guideTitle = '댓글창을 천천히 아래로 스크롤하세요';
        guideDesc = '노출 순서·중첩 깊이(depth)·점수·OP/MOD 여부를 수집하며 스크롤마다 증거 캡처를 남깁니다.';

        if (latestPrompts.hasMoreReplies) {
          tip = `💡 "more replies / 더 보기" 버튼이 ${latestPrompts.moreButtonsCount}개 보입니다. 펼치거나 ".json 불러오기"를 눌러 보세요.`;
        }
      }
    } else if (stage === 'REVIEW_AND_SAVE') {
      guideTitle = '수집 데이터를 저장하고 있어요';
      guideDesc = '로컬 IndexedDB에 안전하게 기록 중입니다.';
    } else if (stage === 'SAVED') {
      guideTitle = '로컬 저장이 완료됐어요!';
      guideDesc = '뷰어에서 들여쓰기된 댓글 스레드와 증거 캡처를 확인하고 JSON/CSV로 내보낼 수 있습니다.';
    }

    return {
      stage,
      hasPost: Boolean(cur.isPostPage),
      subreddit: post.subreddit || cur.subreddit || '',
      postTitle: post.title || (latestMeta && latestMeta.title) || '',
      jsonEnriched,
      loadingJson,
      guideTitle,
      guideDesc,
      tip,
      flash: flashText,
      flashType,
      commentsCount: session ? session.comments.length : 0,
      reportedComments: (post && post.reportedCommentCount) || null,
      maxDepth: cov.maxDepthObserved || 0,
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

  function mergeCommentsList(list, fromJson) {
    if (!session || !Array.isArray(list)) return { added: 0, updated: 0, visibleKeys: [] };
    const visibleKeys = [];
    let added = 0;
    let updated = 0;
    const nowIso = new Date().toISOString();

    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c) continue;
      if (c.isVisibleNow) visibleKeys.push(c.commentKey);

      if (commentIndexByKey.has(c.commentKey)) {
        const existing = session.comments[commentIndexByKey.get(c.commentKey)];
        if (existing) {
          let changed = false;
          if (!existing.commentId && c.commentId) { existing.commentId = c.commentId; changed = true; }
          if (!existing.parentId && c.parentId) { existing.parentId = c.parentId; changed = true; }
          if (typeof c.depth === 'number' && c.depth > existing.depth) { existing.depth = c.depth; changed = true; }
          if (typeof c.score === 'number' && (existing.score === null || fromJson)) {
            existing.score = c.score;
            existing.scoreText = c.scoreText || String(c.score);
            changed = true;
          }
          if (c.controversiality && !existing.controversiality) {
            existing.controversiality = c.controversiality;
            changed = true;
          }
          if (c.isOp && !existing.isOp) { existing.isOp = true; changed = true; }
          if (c.isModerator && !existing.isModerator) { existing.isModerator = true; changed = true; }
          if (c.isStickied && !existing.isStickied) { existing.isStickied = true; changed = true; }
          if (c.postedAtIso && !existing.postedAtIso) { existing.postedAtIso = c.postedAtIso; changed = true; }
          if (fromJson && c.text && c.text.length > (existing.text || '').length) {
            existing.text = c.text;
            changed = true;
          }
          if (changed) updated += 1;
        }
        continue;
      }

      const record = {
        commentId: c.commentId || '',
        commentKey: c.commentKey,
        parentId: c.parentId || '',
        depth: typeof c.depth === 'number' ? c.depth : 0,
        observedOrder: session.comments.length + 1,
        source: fromJson ? 'reddit_json' : (c.source || 'dom'),
        authorHandle: c.authorHandle || '[deleted]',
        isOp: Boolean(c.isOp),
        isModerator: Boolean(c.isModerator),
        isStickied: Boolean(c.isStickied),
        isDeleted: Boolean(c.isDeleted),
        controversiality: typeof c.controversiality === 'number' ? c.controversiality : 0,
        text: c.text || '',
        score: typeof c.score === 'number' ? c.score : null,
        scoreText: c.scoreText || '',
        postedAtText: c.postedAtText || '',
        postedAtIso: c.postedAtIso || null,
        captureIds: [],
        firstSeenAt: nowIso
      };
      commentIndexByKey.set(record.commentKey, session.comments.length);
      session.comments.push(record);
      added += 1;
    }

    schema.recomputeCoverage(session);
    return { added, updated, visibleKeys };
  }

  function mergeDomComments() {
    if (!session) return { added: 0, visibleKeys: [] };
    const sort = dom.detectCommentSortOrder();
    if (sort) session.post.commentSortOrder = sort;

    const extracted = dom.extractVisibleComments(session.post.authorHandle);
    const res = mergeCommentsList(extracted, false);
    latestPrompts = dom.detectCommentPrompts();
    return res;
  }

  async function enrichPostFromJson() {
    if (!session) return;
    const res = await dom.fetchPostAndCommentsJson(session.post.url, session.post.commentSortOrder);
    if (!session || !res || !res.ok) return;

    cachedJsonResult = res;
    if (res.post) {
      const p = res.post;
      if (p.title) session.post.title = p.title;
      if (p.subreddit) session.post.subreddit = p.subreddit;
      if (p.authorHandle) session.post.authorHandle = p.authorHandle;
      if (p.flair) session.post.flair = p.flair;
      if (p.postType) session.post.postType = p.postType;
      if (p.bodyText && p.bodyText.length >= (session.post.bodyText || '').length) {
        session.post.bodyText = p.bodyText;
      }
      if (p.externalUrl) session.post.externalUrl = p.externalUrl;
      if (p.domain) session.post.domain = p.domain;
      if (typeof p.score === 'number') {
        session.post.score = p.score;
        session.post.scoreText = String(p.score);
      }
      if (typeof p.upvoteRatio === 'number') session.post.upvoteRatio = p.upvoteRatio;
      if (p.createdUtcIso) session.post.createdUtcIso = p.createdUtcIso;
      if (typeof p.reportedCommentCount === 'number') {
        session.post.reportedCommentCount = p.reportedCommentCount;
      }
      if (Array.isArray(p.galleryUrls) && p.galleryUrls.length > (session.post.galleryUrls || []).length) {
        session.post.galleryUrls = p.galleryUrls;
      }
      if (p.permalink) session.post.permalink = p.permalink;
    }

    if (typeof res.moreStubsCount === 'number') {
      session.coverage.moreStubsOmitted = res.moreStubsCount;
    }

    jsonEnriched = true;
    schema.recomputeCoverage(session);
    logAction('post_json_enriched', {
      availableCommentsInJson: res.comments.length,
      moreStubsCount: res.moreStubsCount
    });
    refreshUi();
  }

  async function importFullJsonCommentTree() {
    if (!session || loadingJson) return;
    loadingJson = true;
    refreshUi();

    try {
      const sort = dom.detectCommentSortOrder() || session.post.commentSortOrder;
      const result =
        cachedJsonResult && cachedJsonResult.ok && Array.isArray(cachedJsonResult.comments)
          ? cachedJsonResult
          : await dom.fetchPostAndCommentsJson(session.post.url, sort);

      if (!result || !result.ok) {
        setFlash(`스레드 JSON 불러오기 실패: ${(result && result.error) || '알 수 없음'}`, 'error');
        return;
      }

      cachedJsonResult = result;
      jsonEnriched = true;
      if (typeof result.moreStubsCount === 'number') {
        session.coverage.moreStubsOmitted = result.moreStubsCount;
      }

      const merged = mergeCommentsList(result.comments, true);
      logAction('json_comments_merged', {
        added: merged.added,
        updated: merged.updated,
        totalJson: result.comments.length
      });
      setFlash(`스레드 트리 병합 완료! (+${merged.added}개 추가, ${merged.updated}개 보강)`);
    } finally {
      loadingJson = false;
      refreshUi();
    }
  }

  async function takeScreenshot(captureStage, note) {
    if (!session || busy) return null;
    busy = true;
    refreshUi();

    const isOverview = captureStage === 'post_overview' || captureStage === 'post_media';
    try {
      const visibleInfo = !isOverview ? mergeDomComments() : { visibleKeys: [] };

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
        captureStage === 'post_overview'
          ? '게시물 첫 화면 캡처 완료!'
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

  async function confirmCurrentPost() {
    const cur = dom.detectCurrentPost();
    if (!cur.isPostPage) {
      setFlash('레딧 게시물 상세 페이지(/r/.../comments/...)에서 실행해 주세요.', 'error');
      return;
    }

    latestMeta = dom.extractPostMetadata();
    session = schema.createSession(latestMeta);
    commentIndexByKey = new Map();
    pendingNewCommentsSinceCapture = 0;
    accumulatedScrollPx = 0;
    pendingScrollCapture = false;
    waitingForCommentsView = false;
    jsonEnriched = false;
    cachedJsonResult = null;
    lastCaptureTimestamp = 0;
    lastScrollPositions = new WeakMap();
    lastWindowScrollY = window.scrollY;

    stage = 'GUIDE_POST';
    logAction('post_selected', { subreddit: latestMeta.subreddit, postId: latestMeta.postId });

    attachSessionListeners();
    refreshUi();

    const jsonPromise = enrichPostFromJson();
    await delay(180);
    await takeScreenshot('post_overview', '게시물 개요 화면');
    await jsonPromise;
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
    mergeDomComments();
    refreshUi();
    await takeScreenshot('comments_scroll', '댓글 수집 시작 화면');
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

    if (!dom.isCommentsSectionInView()) {
      waitingForCommentsView = true;
      setFlash('댓글창이 화면에 보이면 자동으로 첫 캡처를 시작합니다.');
      refreshUi();
      return;
    }

    waitingForCommentsView = false;
    mergeDomComments();
    refreshUi();
    await takeScreenshot('comments_scroll', '댓글 수집 시작 화면');
  }

  async function evaluateCommentCapture() {
    if (stage !== 'GUIDE_COMMENTS' || !session) return;

    if (waitingForCommentsView) {
      if (dom.isCommentsSectionInView()) onCommentsEnteredView();
      return;
    }

    const result = mergeDomComments();
    if (result.added > 0) pendingNewCommentsSinceCapture += result.added;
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
      if (dom.isCommentsSectionInView()) onCommentsEnteredView();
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

  function attachSessionListeners() {
    detachSessionListeners();
    window.addEventListener('scroll', onSessionScroll, true);

    domObserver = new MutationObserver(() => {
      if (stage === 'GUIDE_COMMENTS') {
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
      if (stage === 'GUIDE_COMMENTS' && waitingForCommentsView) {
        if (dom.isCommentsSectionInView()) onCommentsEnteredView();
      }
    }, 350);
  }

  function detachSessionListeners() {
    window.removeEventListener('scroll', onSessionScroll, true);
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
    mergeDomComments();

    stage = 'REVIEW_AND_SAVE';
    session.completedAt = new Date().toISOString();
    session.durationMs = Math.max(0, Date.now() - new Date(session.capturedAt).getTime());
    schema.recomputeCoverage(session);
    logAction('save_requested', {
      commentsCount: session.comments.length,
      capturesCount: session.captures.length,
      maxDepth: session.coverage.maxDepthObserved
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
    const id = (session.post && session.post.postId) || session.sessionId;
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `offthread-reddit-${id}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setFlash('JSON 파일 다운로드를 시작했습니다.');
  }

  function stopPickWatcher() {
    if (pickPollTimer) {
      clearInterval(pickPollTimer);
      pickPollTimer = null;
    }
    window.removeEventListener('popstate', onPopState);
  }

  function onPopState() {
    if (stage === 'PICK_POST') {
      latestMeta = dom.detectCurrentPost().isPostPage ? dom.extractPostMetadata() : null;
      refreshUi();
    }
  }

  function startSession() {
    detachSessionListeners();
    stopPickWatcher();
    session = null;
    jsonEnriched = false;
    cachedJsonResult = null;
    latestMeta = dom.detectCurrentPost().isPostPage ? dom.extractPostMetadata() : null;
    flashText = '';
    stage = 'PICK_POST';

    window.addEventListener('popstate', onPopState);
    pickPollTimer = setInterval(() => {
      if (stage !== 'PICK_POST') {
        stopPickWatcher();
        return;
      }
      latestMeta = dom.detectCurrentPost().isPostPage ? dom.extractPostMetadata() : null;
      refreshUi();
    }, 450);

    refreshUi();
  }

  function stopAndClose() {
    detachSessionListeners();
    stopPickWatcher();
    stage = 'IDLE';
    session = null;
    latestMeta = null;
    cachedJsonResult = null;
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
        commentsCount: session ? session.comments.length : 0,
        capturesCount: session ? session.captures.length : 0,
        postId: session && session.post ? session.post.postId : null
      });
      return true;
    }
  });
})();
