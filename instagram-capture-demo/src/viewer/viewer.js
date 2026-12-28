(function () {
  'use strict';

  const schema = globalThis.OffThreadSchema;
  const utils = globalThis.OffThreadExtractorUtils;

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
  let shotFilter = 'all'; // all | post | comments
  let searchQuery = '';
  let anonymizeView = false;

  const STAGE_NAMES = {
    post_overview: '게시물 개요',
    post_slide: '게시물 슬라이드',
    comments_scroll: '댓글 스크롤',
    manual: '수동 캡처'
  };

  function sendRuntime(msg) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(msg, (res) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          resolve(res || { ok: false, error: 'Empty response' });
        }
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
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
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

      const top = document.createElement('div');
      top.className = 'session-card-top';
      const title = document.createElement('div');
      title.className = 'session-card-title';
      title.textContent = s.authorHandle
        ? `@${s.authorHandle}${s.shortcode ? ` · ${s.shortcode}` : ''}`
        : s.shortcode || s.sessionId;
      top.appendChild(title);

      const sub = document.createElement('div');
      sub.className = 'session-card-sub';
      const denom = s.reportedTotalComments ? `/${s.reportedTotalComments}` : '';
      sub.textContent = `댓글 ${s.observedCommentsCount}${denom}개 · 캡처 ${s.totalScreenshotsCount}장 · ${formatDateTime(s.capturedAt)}`;

      card.appendChild(top);
      card.appendChild(sub);

      if (s.captionPreview) {
        const preview = document.createElement('div');
        preview.className = 'session-card-preview';
        preview.textContent = s.captionPreview;
        card.appendChild(preview);
      }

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
    const code = (currentSession.post && currentSession.post.shortcode) || currentSession.sessionId;
    const suffix = includeScreenshots ? 'full' : 'light';
    const anonSuffix = anonymizeView ? '-anon' : '';
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `offthread-ig-${code}-${suffix}${anonSuffix}.json`,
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
      'authorHandle',
      'isReply',
      'text',
      'likeCount',
      'likeCountText',
      'postedAtText',
      'postedAtIso',
      'captureIds',
      'firstSeenAt'
    ];
    const lines = [headers.join(',')];
    (payload.comments || []).forEach((c) => {
      const row = [
        c.observedOrder,
        c.authorHandle,
        c.isReply ? 'true' : 'false',
        c.text,
        c.likeCount === null ? '' : c.likeCount,
        c.likeCountText,
        c.postedAtText,
        c.postedAtIso || '',
        (c.captureIds || []).join(' '),
        c.firstSeenAt || ''
      ].map(escapeCsvCell);
      lines.push(row.join(','));
    });

    const code = (currentSession.post && currentSession.post.shortcode) || currentSession.sessionId;
    const anonSuffix = anonymizeView ? '-anon' : '';
    // Prepend UTF-8 BOM for clean Excel Korean rendering
    triggerDownload(
      `\uFEFF${lines.join('\r\n')}`,
      `offthread-ig-${code}-comments${anonSuffix}.csv`,
      'text/csv;charset=utf-8'
    );
  }

  function highlightCaptureCard(captureId) {
    const target = document.getElementById(`shot-${captureId}`);
    if (!target) {
      shotFilter = 'all';
      renderSessionDetail();
      setTimeout(() => highlightCaptureCard(captureId), 50);
      return;
    }
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.add('highlight');
    setTimeout(() => target.classList.remove('highlight'), 2200);
  }

  function renderSessionDetail() {
    if (!currentSession) {
      mainEl.innerHTML = `
        <div class="placeholder">
          <h2>저장된 세션을 선택하세요</h2>
          <p>왼쪽 목록에서 세션을 고르거나, 인스타그램 탭에서 새 수집 세션을 시작하세요.</p>
        </div>
      `;
      return;
    }

    const s = schema.recomputeCoverage(currentSession);
    const post = s.post || {};
    const cov = s.coverage || {};
    const anonymizer = utils.createAnonymizer();

    const displayAuthor = (handle) => {
      if (!handle) return '알 수 없음';
      return anonymizeView ? anonymizer.getAlias(handle) : `@${handle}`;
    };

    const postAuthorText = anonymizeView
      ? anonymizer.getAlias(post.authorHandle || 'author')
      : post.authorHandle
        ? `@${post.authorHandle}`
        : '작성자 미감지';

    mainEl.innerHTML = '';

    // 1. Header & Summary Panel
    const headerPanel = document.createElement('section');
    headerPanel.className = 'panel';

    const headerTop = document.createElement('div');
    headerTop.className = 'post-header';

    const leftInfo = document.createElement('div');
    const titleRow = document.createElement('div');
    titleRow.className = 'post-title';
    const h2 = document.createElement('h2');
    h2.textContent = postAuthorText;
    const typeTag = document.createElement('span');
    typeTag.className = 'tag';
    typeTag.textContent = post.postType === 'reel' ? 'REEL' : 'POST';
    titleRow.appendChild(h2);
    titleRow.appendChild(typeTag);
    if (post.isCarousel) {
      const carTag = document.createElement('span');
      carTag.className = 'tag';
      carTag.textContent = '캐러셀';
      titleRow.appendChild(carTag);
    }
    leftInfo.appendChild(titleRow);

    if (post.url) {
      const link = document.createElement('a');
      link.className = 'post-link';
      link.href = post.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = post.url;
      leftInfo.appendChild(link);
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

    headerTop.appendChild(leftInfo);
    headerTop.appendChild(btnDel);
    headerPanel.appendChild(headerTop);

    if (post.caption) {
      const cap = document.createElement('p');
      cap.className = 'caption';
      cap.textContent = post.caption;
      headerPanel.appendChild(cap);
    }

    const coverageGrid = document.createElement('div');
    coverageGrid.className = 'coverage-grid';
    const commentCoverage =
      cov.reportedTotalComments !== null
        ? `${cov.observedCommentsCount} / ${cov.reportedTotalComments}`
        : `${cov.observedCommentsCount}`;

    const metrics = [
      { label: '관찰된 댓글 / 표시된 전체', value: commentCoverage },
      { label: '총 캡처 이미지', value: `${cov.totalScreenshotsCount}장` },
      { label: '게시물 / 댓글 캡처', value: `${cov.slidesCapturedCount} / ${cov.commentScreenshotsCount}` },
      {
        label: '좋아요 표시',
        value: post.likeCount !== null ? post.likeCount.toLocaleString('ko-KR') : post.likeCountText || '-'
      },
      { label: '수집 시각', value: formatDateTime(s.capturedAt) }
    ];
    metrics.forEach((m) => {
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

    // Export toolbar
    const exportBar = document.createElement('div');
    exportBar.className = 'export-bar';

    const btnFull = document.createElement('button');
    btnFull.type = 'button';
    btnFull.className = 'btn btn-primary';
    btnFull.textContent = '전체 JSON 내보내기 (캡처 포함)';
    btnFull.addEventListener('click', () => exportJson(true));

    const btnLight = document.createElement('button');
    btnLight.type = 'button';
    btnLight.className = 'btn btn-outline';
    btnLight.textContent = '분석용 경량 JSON (텍스트/메타)';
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

    // 2. Screenshot Gallery Panel
    const galleryPanel = document.createElement('section');
    galleryPanel.className = 'panel';
    const gHeader = document.createElement('div');
    gHeader.className = 'section-header';
    const gTitle = document.createElement('h3');
    gTitle.textContent = `캡처 갤러리 (${(s.captures || []).length}장)`;

    const filterGroup = document.createElement('div');
    filterGroup.className = 'filter-group';
    [
      { id: 'all', label: '전체' },
      { id: 'post', label: '게시물' },
      { id: 'comments', label: '댓글' }
    ].forEach((f) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn-outline${shotFilter === f.id ? ' active' : ''}`;
      b.textContent = f.label;
      b.addEventListener('click', () => {
        shotFilter = f.id;
        renderSessionDetail();
      });
      filterGroup.appendChild(b);
    });

    gHeader.appendChild(gTitle);
    gHeader.appendChild(filterGroup);
    galleryPanel.appendChild(gHeader);

    const filteredCaps = (s.captures || []).filter((cap) => {
      if (shotFilter === 'post') return cap.stage === 'post_overview' || cap.stage === 'post_slide';
      if (shotFilter === 'comments') return cap.stage === 'comments_scroll' || cap.stage === 'manual';
      return true;
    });

    if (filteredCaps.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-inline';
      empty.textContent = '해당 단계의 캡처 이미지가 없습니다.';
      galleryPanel.appendChild(empty);
    } else {
      const gallery = document.createElement('div');
      gallery.className = 'gallery';
      filteredCaps.forEach((cap) => {
        const card = document.createElement('div');
        card.className = 'shot-card';
        card.id = `shot-${cap.captureId}`;

        const img = document.createElement('img');
        img.src = cap.dataUrl || '';
        img.alt = cap.note || cap.captureId;
        img.addEventListener('click', () => {
          openLightbox(
            cap.dataUrl,
            `${cap.captureId} · ${STAGE_NAMES[cap.stage] || cap.stage}${cap.note ? ` (${cap.note})` : ''}`
          );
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
      galleryPanel.appendChild(gallery);
    }

    mainEl.appendChild(galleryPanel);

    // 3. Comments Table Panel
    const commentsPanel = document.createElement('section');
    commentsPanel.className = 'panel';

    const cHeader = document.createElement('div');
    cHeader.className = 'section-header';
    const cTitle = document.createElement('h3');
    cTitle.textContent = `수집된 댓글 (${(s.comments || []).length}개)`;

    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'search-input';
    search.placeholder = '댓글 내용 또는 작성자 검색...';
    search.value = searchQuery;
    search.addEventListener('input', () => {
      searchQuery = search.value;
      renderCommentsBody(tbody, s.comments || [], displayAuthor);
    });

    cHeader.appendChild(cTitle);
    cHeader.appendChild(search);
    commentsPanel.appendChild(cHeader);

    const wrap = document.createElement('div');
    wrap.className = 'table-wrap';
    const table = document.createElement('table');
    table.innerHTML = `
      <thead>
        <tr>
          <th style="width: 56px">#</th>
          <th style="width: 150px">작성자</th>
          <th>댓글 원문</th>
          <th style="width: 80px">좋아요</th>
          <th style="width: 90px">작성 시점</th>
          <th style="width: 130px">연결된 캡처</th>
        </tr>
      </thead>
    `;
    const tbody = document.createElement('tbody');
    renderCommentsBody(tbody, s.comments || [], displayAuthor);
    table.appendChild(tbody);
    wrap.appendChild(table);
    commentsPanel.appendChild(wrap);

    mainEl.appendChild(commentsPanel);
  }

  function renderCommentsBody(tbody, comments, displayAuthor) {
    tbody.innerHTML = '';
    const q = searchQuery.trim().toLowerCase();
    const filtered = comments.filter((c) => {
      if (!q) return true;
      const author = displayAuthor(c.authorHandle).toLowerCase();
      const rawAuthor = (c.authorHandle || '').toLowerCase();
      const text = (c.text || '').toLowerCase();
      return text.includes(q) || author.includes(q) || (!anonymizeView && rawAuthor.includes(q));
    });

    if (filtered.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 6;
      td.className = 'empty-inline';
      td.textContent = comments.length === 0 ? '수집된 댓글이 없습니다.' : '검색 결과가 없습니다.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    filtered.forEach((c) => {
      const tr = document.createElement('tr');

      const tdOrder = document.createElement('td');
      tdOrder.textContent = `#${c.observedOrder}`;

      const tdAuthor = document.createElement('td');
      const authorText = document.createElement('div');
      authorText.style.fontWeight = '700';
      authorText.textContent = displayAuthor(c.authorHandle);
      tdAuthor.appendChild(authorText);
      if (c.isReply) {
        const badge = document.createElement('span');
        badge.className = 'tag reply';
        badge.textContent = '답글';
        badge.style.display = 'inline-block';
        badge.style.marginTop = '4px';
        tdAuthor.appendChild(badge);
      }

      const tdText = document.createElement('td');
      tdText.className = 'comment-text';
      tdText.textContent = c.text || '';

      const tdLikes = document.createElement('td');
      tdLikes.textContent =
        typeof c.likeCount === 'number'
          ? c.likeCount.toLocaleString('ko-KR')
          : c.likeCountText || '-';

      const tdTime = document.createElement('td');
      tdTime.textContent = c.postedAtText || '-';

      const tdCaps = document.createElement('td');
      const chips = document.createElement('div');
      chips.className = 'cap-chips';
      const ids = Array.isArray(c.captureIds) ? c.captureIds : [];
      if (ids.length === 0) {
        chips.textContent = '-';
      } else {
        ids.forEach((id) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chip-btn';
          btn.textContent = id;
          btn.addEventListener('click', () => highlightCaptureCard(id));
          chips.appendChild(btn);
        });
      }
      tdCaps.appendChild(chips);

      tr.appendChild(tdOrder);
      tr.appendChild(tdAuthor);
      tr.appendChild(tdText);
      tr.appendChild(tdLikes);
      tr.appendChild(tdTime);
      tr.appendChild(tdCaps);
      tbody.appendChild(tr);
    });
  }

  async function selectSession(sessionId) {
    selectedSessionId = sessionId;
    renderSidebar();
    const res = await sendRuntime({ type: 'GET_SESSION', sessionId });
    if (!res || !res.ok || !res.session) {
      currentSession = null;
      renderSessionDetail();
      return;
    }
    currentSession = res.session;
    shotFilter = 'all';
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
