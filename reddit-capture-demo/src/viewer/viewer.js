(function () {
  'use strict';

  const schema = globalThis.OffThreadRedditSchema;
  const utils = globalThis.OffThreadRedditExtractorUtils;

  const sessionListEl = document.getElementById('session-list');
  const sessionCountEl = document.getElementById('session-count');
  const mainEl = document.getElementById('main-content');
  const btnRefresh = document.getElementById('btn-refresh');

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxBtnClose = document.getElementById('lightbox-btn-close');

  let summaries = [];
  let selectedSessionId = null;
  let currentSession = null;
  let depthFilter = 'all'; // all | top | replies
  let searchQuery = '';
  let anonymizeView = false;

  const STAGE_NAMES = {
    post_overview: '게시물 개요',
    post_media: '본문/갤러리 캡처',
    comments_scroll: '댓글 스크롤',
    manual: '수동 캡처'
  };

  function sendRuntime(msg) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(msg, (res) => {
        if (chrome.runtime.lastError) resolve({ ok: false, error: chrome.runtime.lastError.message });
        else resolve(res || { ok: false, error: 'Empty response' });
      });
    });
  }

  function formatDateTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function escapeCsvCell(value) {
    const str = value === null || value === undefined ? '' : String(value);
    if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  }

  function triggerDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function openLightbox(src, title) {
    lightboxImg.src = src;
    lightboxTitle.textContent = title || '';
    lightbox.classList.remove('hidden');
  }

  function closeLightbox() {
    lightbox.classList.add('hidden');
    lightboxImg.src = '';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxBtnClose.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });

  function renderSidebar() {
    sessionCountEl.textContent = `${summaries.length}개`;
    sessionListEl.innerHTML = '';

    if (summaries.length === 0) {
      sessionListEl.innerHTML = '<div class="empty-inline">저장된 세션이 없습니다.</div>';
      return;
    }

    summaries.forEach((s) => {
      const card = document.createElement('div');
      card.className = `session-card${s.sessionId === selectedSessionId ? ' selected' : ''}`;

      const title = document.createElement('div');
      title.className = 'session-card-title';
      title.textContent = s.title || s.postId || s.sessionId;

      const sub = document.createElement('div');
      sub.className = 'session-card-sub';
      const subPrefix = s.subreddit ? `r/${s.subreddit} · ` : '';
      const denom = s.reportedTotalComments ? `/${s.reportedTotalComments}` : '';
      sub.textContent = `${subPrefix}댓글 ${s.observedCommentsCount}${denom} (Lv.${s.maxDepthObserved || 0}) · ${formatDateTime(s.capturedAt)}`;

      card.appendChild(title);
      card.appendChild(sub);
      card.addEventListener('click', () => selectSession(s.sessionId));
      sessionListEl.appendChild(card);
    });
  }

  function exportJson(includeScreenshots) {
    if (!currentSession) return;
    const payload = schema.formatExportPayload(currentSession, {
      includeScreenshots,
      anonymizeAuthors: anonymizeView
    });
    const id = (currentSession.post && currentSession.post.postId) || currentSession.sessionId;
    const suffix = includeScreenshots ? 'full' : 'light';
    const anonSuffix = anonymizeView ? '-anon' : '';
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `offthread-reddit-${id}-${suffix}${anonSuffix}.json`,
      'application/json;charset=utf-8'
    );
  }

  function exportCsv() {
    if (!currentSession) return;
    const payload = schema.formatExportPayload(currentSession, {
      includeScreenshots: false,
      anonymizeAuthors: anonymizeView
    });
    const headers = [
      'observedOrder',
      'commentId',
      'parentId',
      'depth',
      'source',
      'authorHandle',
      'isOp',
      'isModerator',
      'isStickied',
      'isDeleted',
      'controversiality',
      'score',
      'text',
      'postedAtIso',
      'postedAtText',
      'captureIds',
      'firstSeenAt'
    ];
    const lines = [headers.join(',')];
    (payload.comments || []).forEach((c) => {
      const row = [
        c.observedOrder,
        c.commentId,
        c.parentId,
        c.depth,
        c.source,
        c.authorHandle,
        c.isOp ? 'true' : 'false',
        c.isModerator ? 'true' : 'false',
        c.isStickied ? 'true' : 'false',
        c.isDeleted ? 'true' : 'false',
        c.controversiality,
        c.score === null ? '' : c.score,
        c.text,
        c.postedAtIso || '',
        c.postedAtText || '',
        (c.captureIds || []).join(' '),
        c.firstSeenAt || ''
      ].map(escapeCsvCell);
      lines.push(row.join(','));
    });

    const id = (currentSession.post && currentSession.post.postId) || currentSession.sessionId;
    const anonSuffix = anonymizeView ? '-anon' : '';
    triggerDownload(
      `\uFEFF${lines.join('\r\n')}`,
      `offthread-reddit-${id}-comments${anonSuffix}.csv`,
      'text/csv;charset=utf-8'
    );
  }

  function highlightCaptureCard(captureId) {
    const el = document.getElementById(`shot-${captureId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('highlight');
    setTimeout(() => el.classList.remove('highlight'), 2200);
  }

  function renderThreadList(container, comments, displayAuthor) {
    container.innerHTML = '';
    const q = searchQuery.trim().toLowerCase();
    const filtered = comments.filter((c) => {
      const depth = typeof c.depth === 'number' ? c.depth : 0;
      if (depthFilter === 'top' && depth > 0) return false;
      if (depthFilter === 'replies' && depth === 0) return false;
      if (!q) return true;
      const author = displayAuthor(c.authorHandle).toLowerCase();
      const rawAuthor = (c.authorHandle || '').toLowerCase();
      return (c.text || '').toLowerCase().includes(q) || author.includes(q) || (!anonymizeView && rawAuthor.includes(q));
    });

    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-inline">${comments.length === 0 ? '수집된 댓글이 없습니다.' : '조건에 맞는 댓글이 없습니다.'}</div>`;
      return;
    }

    filtered.forEach((c) => {
      const depth = typeof c.depth === 'number' && c.depth >= 0 ? c.depth : 0;
      const indentPx = depthFilter === 'replies' ? 0 : Math.min(depth, 7) * 22;

      const node = document.createElement('div');
      const depthClass = depth === 0 ? 'depth-0' : depth === 1 ? 'depth-1' : depth === 2 ? 'depth-2' : 'depth-deep';
      node.className = `comment-node ${depthClass}`;
      node.style.marginLeft = `${indentPx}px`;

      const head = document.createElement('div');
      head.className = 'comment-head';

      const orderSpan = document.createElement('span');
      orderSpan.textContent = `#${c.observedOrder}`;
      head.appendChild(orderSpan);

      const authorSpan = document.createElement('span');
      authorSpan.className = 'comment-author';
      authorSpan.textContent = displayAuthor(c.authorHandle);
      head.appendChild(authorSpan);

      if (depth > 0) {
        const lvl = document.createElement('span');
        lvl.textContent = `· Lv.${depth}`;
        head.appendChild(lvl);
      }
      if (c.isOp) {
        const b = document.createElement('span');
        b.className = 'tag op';
        b.textContent = 'OP';
        head.appendChild(b);
      }
      if (c.isModerator) {
        const b = document.createElement('span');
        b.className = 'tag mod';
        b.textContent = 'MOD';
        head.appendChild(b);
      }
      if (c.isStickied) {
        const b = document.createElement('span');
        b.className = 'tag sticky';
        b.textContent = '고정';
        head.appendChild(b);
      }
      if (c.controversiality > 0) {
        const b = document.createElement('span');
        b.className = 'tag contro';
        b.textContent = '논란';
        head.appendChild(b);
      }
      if (c.isDeleted) {
        const b = document.createElement('span');
        b.className = 'tag deleted';
        b.textContent = '삭제됨';
        head.appendChild(b);
      }

      const scoreSpan = document.createElement('span');
      scoreSpan.textContent =
        typeof c.score === 'number'
          ? `▲ ${c.score.toLocaleString('ko-KR')}`
          : c.scoreText
            ? `▲ ${c.scoreText}`
            : '';
      if (scoreSpan.textContent) head.appendChild(scoreSpan);

      if (c.postedAtText || c.postedAtIso) {
        const t = document.createElement('span');
        t.textContent = `· ${c.postedAtText || formatDateTime(c.postedAtIso)}`;
        head.appendChild(t);
      }

      const ids = Array.isArray(c.captureIds) ? c.captureIds : [];
      ids.forEach((id) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chip-btn';
        chip.textContent = id;
        chip.addEventListener('click', () => highlightCaptureCard(id));
        head.appendChild(chip);
      });

      const body = document.createElement('div');
      body.className = 'comment-body';
      body.textContent = c.text || '';

      node.appendChild(head);
      node.appendChild(body);
      container.appendChild(node);
    });
  }

  function renderSessionDetail() {
    if (!currentSession) {
      mainEl.innerHTML = `
        <div class="placeholder">
          <h2>저장된 세션을 선택하세요</h2>
          <p>왼쪽 목록에서 세션을 고르거나, 레딧 탭에서 새 수집 세션을 시작하세요.</p>
        </div>
      `;
      return;
    }

    const s = schema.recomputeCoverage(currentSession);
    const p = s.post || {};
    const cov = s.coverage || {};
    const anonymizer = utils.createAnonymizer();

    const postAuthorLabel = anonymizeView
      ? anonymizer.getAlias(p.authorHandle || 'author')
      : p.authorHandle
        ? `u/${p.authorHandle}`
        : '작성자 미감지';

    const displayAuthor = (handle) => {
      if (!handle) return '[deleted]';
      return anonymizeView ? anonymizer.getAlias(handle) : `u/${handle}`;
    };

    mainEl.innerHTML = '';

    // 1. Post Header Panel
    const headerPanel = document.createElement('section');
    headerPanel.className = 'panel';

    const top = document.createElement('div');
    top.className = 'post-header';

    const left = document.createElement('div');
    left.className = 'post-title';

    const tagRow = document.createElement('div');
    tagRow.className = 'meta-row';
    if (p.subreddit) {
      const sub = document.createElement('span');
      sub.className = 'tag';
      sub.textContent = `r/${p.subreddit}`;
      tagRow.appendChild(sub);
    }
    if (p.flair) {
      const fl = document.createElement('span');
      fl.className = 'tag flair';
      fl.textContent = p.flair;
      tagRow.appendChild(fl);
    }
    const op = document.createElement('span');
    op.textContent = `${postAuthorLabel}${p.postedAtText ? ` · ${p.postedAtText}` : p.createdUtcIso ? ` · ${formatDateTime(p.createdUtcIso)}` : ''}`;
    tagRow.appendChild(op);
    left.appendChild(tagRow);

    const h2 = document.createElement('h2');
    h2.textContent = p.title || p.postId || '제목 없음';
    left.appendChild(h2);

    if (p.permalink || p.url) {
      const link = document.createElement('a');
      link.className = 'post-link';
      link.href = p.permalink || p.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = p.permalink || p.url;
      left.appendChild(link);
    }

    if (p.externalUrl) {
      const extWrap = document.createElement('div');
      extWrap.style.marginTop = '4px';
      const ext = document.createElement('a');
      ext.className = 'post-link';
      ext.href = p.externalUrl;
      ext.target = '_blank';
      ext.rel = 'noopener noreferrer';
      ext.textContent = `외부 링크: ${p.externalUrl}`;
      extWrap.appendChild(ext);
      left.appendChild(extWrap);
    }

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn btn-danger';
    btnDel.textContent = '세션 삭제';
    btnDel.addEventListener('click', async () => {
      if (!confirm('이 수집 세션을 로컬 보관함에서 삭제할까요?')) return;
      await sendRuntime({ type: 'DELETE_SESSION', sessionId: s.sessionId });
      currentSession = null;
      selectedSessionId = null;
      await loadSummaries();
    });

    top.appendChild(left);
    top.appendChild(btnDel);
    headerPanel.appendChild(top);

    if (p.bodyText) {
      const details = document.createElement('details');
      details.className = 'desc-box';
      details.open = true;
      const summary = document.createElement('summary');
      summary.textContent = '게시물 본문';
      const pre = document.createElement('pre');
      pre.textContent = p.bodyText;
      details.appendChild(summary);
      details.appendChild(pre);
      headerPanel.appendChild(details);
    }

    if (Array.isArray(p.galleryUrls) && p.galleryUrls.length > 0) {
      const strip = document.createElement('div');
      strip.className = 'gallery-strip';
      p.galleryUrls.forEach((url, idx) => {
        const img = document.createElement('img');
        img.src = url;
        img.alt = `게시물 이미지 ${idx + 1}`;
        img.addEventListener('click', () => openLightbox(url, `게시물 이미지 #${idx + 1}`));
        strip.appendChild(img);
      });
      headerPanel.appendChild(strip);
    }

    const coverageGrid = document.createElement('div');
    coverageGrid.className = 'coverage-grid';
    const commentCov =
      cov.reportedTotalComments !== null
        ? `${cov.observedCommentsCount} / ${cov.reportedTotalComments}`
        : `${cov.observedCommentsCount}`;

    [
      { label: '관찰된 댓글 / 표시된 전체', value: commentCov },
      { label: '최상위 / 대댓글', value: `${cov.topLevelCommentsCount} / ${cov.replyCommentsCount}` },
      { label: '최대 중첩 깊이', value: `Lv.${cov.maxDepthObserved}` },
      {
        label: '추천 점수 · 비율',
        value: `${p.score !== null ? p.score.toLocaleString('ko-KR') : '-'}${typeof p.upvoteRatio === 'number' ? ` (${Math.round(p.upvoteRatio * 100)}%)` : ''}`
      },
      { label: '댓글 정렬 기준', value: p.commentSortOrder || '기본값' },
      { label: '증거 캡처', value: `${cov.totalScreenshotsCount}장` }
    ].forEach((m) => {
      const box = document.createElement('div');
      box.className = 'metric-box';
      const l = document.createElement('div');
      l.className = 'metric-label';
      l.textContent = m.label;
      const v = document.createElement('div');
      v.className = 'metric-value';
      v.textContent = m.value;
      box.appendChild(l);
      box.appendChild(v);
      coverageGrid.appendChild(box);
    });
    headerPanel.appendChild(coverageGrid);

    const exportBar = document.createElement('div');
    exportBar.className = 'export-bar';

    const btnFull = document.createElement('button');
    btnFull.type = 'button';
    btnFull.className = 'btn btn-primary';
    btnFull.textContent = '전체 JSON (캡처 포함)';
    btnFull.addEventListener('click', () => exportJson(true));

    const btnLight = document.createElement('button');
    btnLight.type = 'button';
    btnLight.className = 'btn btn-outline';
    btnLight.textContent = '분석용 경량 JSON (본문+트리)';
    btnLight.addEventListener('click', () => exportJson(false));

    const btnCsv = document.createElement('button');
    btnCsv.type = 'button';
    btnCsv.className = 'btn btn-outline';
    btnCsv.textContent = '댓글 CSV 내보내기';
    btnCsv.addEventListener('click', exportCsv);

    const anonLabel = document.createElement('label');
    anonLabel.className = 'checkbox-label';
    const anonCheck = document.createElement('input');
    anonCheck.type = 'checkbox';
    anonCheck.checked = anonymizeView;
    anonCheck.addEventListener('change', () => {
      anonymizeView = anonCheck.checked;
      renderSessionDetail();
    });
    anonLabel.appendChild(anonCheck);
    anonLabel.appendChild(document.createTextNode('작성자 익명화 보기/내보내기'));

    exportBar.appendChild(btnFull);
    exportBar.appendChild(btnLight);
    exportBar.appendChild(btnCsv);
    exportBar.appendChild(anonLabel);
    headerPanel.appendChild(exportBar);

    mainEl.appendChild(headerPanel);

    // 2. Nested Comments Panel
    const cPanel = document.createElement('section');
    cPanel.className = 'panel';
    const cHeader = document.createElement('div');
    cHeader.className = 'section-header';
    const cTitle = document.createElement('h3');
    cTitle.textContent = `댓글 스레드 (${(s.comments || []).length}개${cov.moreStubsOmitted > 0 ? ` · 미확장 스텁 약 ${cov.moreStubsOmitted}개` : ''})`;

    const filterGroup = document.createElement('div');
    filterGroup.className = 'filter-group';
    [
      { id: 'all', label: '전체' },
      { id: 'top', label: '최상위만' },
      { id: 'replies', label: '대댓글만' }
    ].forEach((f) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn-outline${depthFilter === f.id ? ' active' : ''}`;
      b.textContent = f.label;
      b.addEventListener('click', () => {
        depthFilter = f.id;
        renderSessionDetail();
      });
      filterGroup.appendChild(b);
    });

    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'search-input';
    search.placeholder = '댓글 내용 또는 작성자 검색...';
    search.value = searchQuery;

    filterGroup.appendChild(search);
    cHeader.appendChild(cTitle);
    cHeader.appendChild(filterGroup);
    cPanel.appendChild(cHeader);

    const threadWrap = document.createElement('div');
    threadWrap.className = 'thread-list';
    renderThreadList(threadWrap, s.comments || [], displayAuthor);
    search.addEventListener('input', () => {
      searchQuery = search.value;
      renderThreadList(threadWrap, s.comments || [], displayAuthor);
    });
    cPanel.appendChild(threadWrap);
    mainEl.appendChild(cPanel);

    // 3. Screenshot Gallery
    const gPanel = document.createElement('section');
    gPanel.className = 'panel';
    const gHeader = document.createElement('div');
    gHeader.className = 'section-header';
    const gTitle = document.createElement('h3');
    gTitle.textContent = `증거 캡처 갤러리 (${(s.captures || []).length}장)`;
    gHeader.appendChild(gTitle);
    gPanel.appendChild(gHeader);

    if ((s.captures || []).length === 0) {
      gPanel.innerHTML += '<div class="empty-inline">저장된 캡처가 없습니다.</div>';
    } else {
      const gallery = document.createElement('div');
      gallery.className = 'gallery';
      (s.captures || []).forEach((cap) => {
        const card = document.createElement('div');
        card.className = 'shot-card';
        card.id = `shot-${cap.captureId}`;

        const img = document.createElement('img');
        img.src = cap.dataUrl || '';
        img.alt = cap.note || cap.captureId;
        img.addEventListener('click', () => {
          openLightbox(cap.dataUrl, `${cap.captureId} · ${STAGE_NAMES[cap.stage] || cap.stage} (${cap.note || ''})`);
        });

        const meta = document.createElement('div');
        meta.className = 'shot-meta';
        const st = document.createElement('div');
        st.className = 'shot-title';
        st.textContent = `${cap.captureId} · ${STAGE_NAMES[cap.stage] || cap.stage}`;
        const note = document.createElement('div');
        note.className = 'shot-note';
        const linkedCount = Array.isArray(cap.visibleCommentKeys) ? cap.visibleCommentKeys.length : 0;
        note.textContent = `${cap.note || ''}${linkedCount > 0 ? ` · 화면 댓글 ${linkedCount}개` : ''}`;

        meta.appendChild(st);
        meta.appendChild(note);
        card.appendChild(img);
        card.appendChild(meta);
        gallery.appendChild(card);
      });
      gPanel.appendChild(gallery);
    }

    mainEl.appendChild(gPanel);
  }

  async function selectSession(sessionId) {
    selectedSessionId = sessionId;
    renderSidebar();
    const res = await sendRuntime({ type: 'GET_SESSION', sessionId });
    currentSession = res && res.ok ? res.session : null;
    depthFilter = 'all';
    searchQuery = '';
    renderSessionDetail();
  }

  async function loadSummaries() {
    const res = await sendRuntime({ type: 'LIST_SESSIONS' });
    summaries = res && res.ok && Array.isArray(res.sessions) ? res.sessions : [];
    renderSidebar();

    if (summaries.length === 0) {
      currentSession = null;
      selectedSessionId = null;
      renderSessionDetail();
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const queryId = params.get('sessionId');
    const initialId =
      selectedSessionId && summaries.some((s) => s.sessionId === selectedSessionId)
        ? selectedSessionId
        : queryId && summaries.some((s) => s.sessionId === queryId)
          ? queryId
          : summaries[0].sessionId;

    await selectSession(initialId);
  }

  btnRefresh.addEventListener('click', loadSummaries);
  loadSummaries();
})();
