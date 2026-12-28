(function () {
  'use strict';

  const schema = globalThis.OffThreadYtSchema;
  const utils = globalThis.OffThreadYtExtractorUtils;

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
  let transcriptQuery = '';
  let commentQuery = '';
  let anonymizeView = false;

  const STAGE_NAMES = {
    video_overview: '영상 대표 화면',
    video_frame: '영상 추가 캡처',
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

      const title = document.createElement('div');
      title.className = 'session-card-title';
      title.textContent = s.title || s.videoId || s.sessionId;

      const sub = document.createElement('div');
      sub.className = 'session-card-sub';
      const denom = s.reportedTotalComments ? `/${s.reportedTotalComments}` : '';
      sub.textContent = `자막 ${s.transcriptSegmentCount} · 댓글 ${s.observedCommentsCount}${denom} · ${formatDateTime(s.capturedAt)}`;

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
    const id = (currentSession.video && currentSession.video.videoId) || currentSession.sessionId;
    const suffix = includeScreenshots ? 'full' : 'light';
    const anonSuffix = anonymizeView ? '-anon' : '';
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `offthread-yt-${id}-${suffix}${anonSuffix}.json`,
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
      'isPinned',
      'isHeartedByCreator',
      'text',
      'likeCount',
      'postedAtText',
      'mentionedTimestamps',
      'captureIds',
      'firstSeenAt'
    ];
    const lines = [headers.join(',')];
    (payload.comments || []).forEach((c) => {
      const tsLabels = (c.mentionedTimestamps || []).map((t) => t.label).join(' ');
      const row = [
        c.observedOrder,
        c.authorHandle,
        c.isReply ? 'true' : 'false',
        c.isPinned ? 'true' : 'false',
        c.isHeartedByCreator ? 'true' : 'false',
        c.text,
        c.likeCount === null ? '' : c.likeCount,
        c.postedAtText,
        tsLabels,
        (c.captureIds || []).join(' '),
        c.firstSeenAt || ''
      ].map(escapeCsvCell);
      lines.push(row.join(','));
    });

    const id = (currentSession.video && currentSession.video.videoId) || currentSession.sessionId;
    const anonSuffix = anonymizeView ? '-anon' : '';
    triggerDownload(
      `\uFEFF${lines.join('\r\n')}`,
      `offthread-yt-${id}-comments${anonSuffix}.csv`,
      'text/csv;charset=utf-8'
    );
  }

  function exportTranscriptTxt() {
    if (!currentSession || !currentSession.transcript) return;
    const segs = currentSession.transcript.segments || [];
    const lines = [
      `# ${currentSession.video.title || ''}`,
      `# ${currentSession.video.channelName || ''} · ${currentSession.video.url || ''}`,
      `# 자막 언어: ${currentSession.transcript.language || '미확인'} · 구간 수: ${segs.length}`,
      ''
    ];
    segs.forEach((seg) => {
      lines.push(`[${seg.timestampText}] ${seg.text}`);
    });
    const id = (currentSession.video && currentSession.video.videoId) || currentSession.sessionId;
    triggerDownload(
      `\uFEFF${lines.join('\r\n')}`,
      `offthread-yt-${id}-transcript.txt`,
      'text/plain;charset=utf-8'
    );
  }

  function jumpToTranscriptTime(seconds) {
    if (!currentSession || !currentSession.transcript) return;
    const segments = currentSession.transcript.segments || [];
    if (segments.length === 0) return;

    const matches = utils.findTranscriptContext(segments, seconds, 10);
    if (matches.length === 0) return;

    // Clear search if the target segment is filtered out
    if (transcriptQuery.trim()) {
      transcriptQuery = '';
      const searchInput = document.getElementById('transcript-search');
      if (searchInput) searchInput.value = '';
      const listEl = document.getElementById('transcript-list');
      if (listEl) renderTranscriptRows(listEl, segments);
    }

    document.querySelectorAll('.seg-row.highlight').forEach((el) => el.classList.remove('highlight'));
    const firstId = `seg-${matches[0].index}`;
    const targetEl = document.getElementById(firstId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    matches.forEach((m) => {
      const el = document.getElementById(`seg-${m.index}`);
      if (el) el.classList.add('highlight');
    });
  }

  function highlightCaptureCard(captureId) {
    const el = document.getElementById(`shot-${captureId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('highlight');
    setTimeout(() => el.classList.remove('highlight'), 2200);
  }

  function renderTranscriptRows(container, segments) {
    container.innerHTML = '';
    const q = transcriptQuery.trim().toLowerCase();
    const filtered = segments.filter((seg) => {
      if (!q) return true;
      return (seg.text || '').toLowerCase().includes(q) || (seg.timestampText || '').includes(q);
    });

    if (filtered.length === 0) {
      container.innerHTML = '<div class="empty-inline">일치하는 자막 구간이 없습니다.</div>';
      return;
    }

    filtered.forEach((seg) => {
      const row = document.createElement('div');
      row.className = 'seg-row';
      row.id = `seg-${seg.index}`;

      const ts = document.createElement('span');
      ts.className = 'seg-ts';
      ts.textContent = seg.timestampText;

      const txt = document.createElement('span');
      txt.textContent = seg.text;

      row.appendChild(ts);
      row.appendChild(txt);
      container.appendChild(row);
    });
  }

  function renderCommentsBody(tbody, comments, segments, displayAuthor) {
    tbody.innerHTML = '';
    const q = commentQuery.trim().toLowerCase();
    const filtered = comments.filter((c) => {
      if (!q) return true;
      const author = displayAuthor(c.authorHandle).toLowerCase();
      const rawAuthor = (c.authorHandle || '').toLowerCase();
      return (c.text || '').toLowerCase().includes(q) || author.includes(q) || (!anonymizeView && rawAuthor.includes(q));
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
      const authorEl = document.createElement('div');
      authorEl.style.fontWeight = '700';
      authorEl.textContent = displayAuthor(c.authorHandle);
      tdAuthor.appendChild(authorEl);

      const badges = document.createElement('div');
      badges.className = 'chips';
      if (c.isReply) {
        const b = document.createElement('span');
        b.className = 'tag reply';
        b.textContent = '답글';
        badges.appendChild(b);
      }
      if (c.isPinned) {
        const b = document.createElement('span');
        b.className = 'tag pinned';
        b.textContent = '고정';
        badges.appendChild(b);
      }
      if (c.isHeartedByCreator) {
        const b = document.createElement('span');
        b.className = 'tag heart';
        b.textContent = '♥';
        badges.appendChild(b);
      }
      if (badges.children.length > 0) tdAuthor.appendChild(badges);

      const tdText = document.createElement('td');
      tdText.className = 'comment-text';
      tdText.textContent = c.text || '';

      const timestamps = Array.isArray(c.mentionedTimestamps) ? c.mentionedTimestamps : [];
      if (timestamps.length > 0) {
        const tsChips = document.createElement('div');
        tsChips.className = 'chips';
        const snippetWrap = document.createElement('div');

        timestamps.forEach((t) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chip-btn ts';
          btn.textContent = `⏱ ${t.label}`;
          btn.addEventListener('click', () => {
            jumpToTranscriptTime(t.seconds);
            if (segments.length > 0) {
              const ctx = utils.findTranscriptContext(segments, t.seconds, 10);
              snippetWrap.innerHTML = '';
              if (ctx.length > 0) {
                const snip = document.createElement('div');
                snip.className = 'context-snippet';
                snip.textContent = ctx.map((seg) => `[${seg.timestampText}] ${seg.text}`).join(' / ');
                snippetWrap.appendChild(snip);
              }
            }
          });
          tsChips.appendChild(btn);
        });

        tdText.appendChild(tsChips);
        tdText.appendChild(snippetWrap);
      }

      const tdLikes = document.createElement('td');
      tdLikes.textContent =
        typeof c.likeCount === 'number' ? c.likeCount.toLocaleString('ko-KR') : c.likeCountText || '-';

      const tdTime = document.createElement('td');
      tdTime.textContent = c.postedAtText || '-';

      const tdCaps = document.createElement('td');
      const capChips = document.createElement('div');
      capChips.className = 'chips';
      const ids = Array.isArray(c.captureIds) ? c.captureIds : [];
      if (ids.length === 0) {
        capChips.textContent = '-';
      } else {
        ids.forEach((id) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chip-btn';
          btn.textContent = id;
          btn.addEventListener('click', () => highlightCaptureCard(id));
          capChips.appendChild(btn);
        });
      }
      tdCaps.appendChild(capChips);

      tr.appendChild(tdOrder);
      tr.appendChild(tdAuthor);
      tr.appendChild(tdText);
      tr.appendChild(tdLikes);
      tr.appendChild(tdTime);
      tr.appendChild(tdCaps);
      tbody.appendChild(tr);
    });
  }

  function renderSessionDetail() {
    if (!currentSession) {
      mainEl.innerHTML = `
        <div class="placeholder">
          <h2>저장된 세션을 선택하세요</h2>
          <p>왼쪽 목록에서 세션을 고르거나, 유튜브 탭에서 새 수집 세션을 시작하세요.</p>
        </div>
      `;
      return;
    }

    const s = schema.recomputeCoverage(currentSession);
    const v = s.video || {};
    const cov = s.coverage || {};
    const chapters = Array.isArray(s.chapters) ? s.chapters : [];
    const transcript = s.transcript || { segments: [] };
    const segments = Array.isArray(transcript.segments) ? transcript.segments : [];
    const anonymizer = utils.createAnonymizer();

    const displayAuthor = (handle) => {
      if (!handle) return '알 수 없음';
      return anonymizeView ? anonymizer.getAlias(handle) : handle;
    };

    mainEl.innerHTML = '';

    // 1. Video Metadata Header
    const headerPanel = document.createElement('section');
    headerPanel.className = 'panel';

    const vh = document.createElement('div');
    vh.className = 'video-header';

    const thumb = document.createElement('img');
    thumb.className = 'thumb';
    thumb.src = v.thumbnailUrl || '';
    thumb.alt = v.title || 'thumbnail';

    const info = document.createElement('div');
    info.className = 'video-title';
    const h2 = document.createElement('h2');
    h2.textContent = v.title || v.videoId || '제목 없음';
    info.appendChild(h2);

    const metaRow = document.createElement('div');
    metaRow.className = 'meta-row';
    const typeTag = document.createElement('span');
    typeTag.className = 'tag';
    typeTag.textContent = v.videoType === 'shorts' ? 'SHORTS' : 'WATCH';
    metaRow.appendChild(typeTag);
    if (v.channelName) {
      const ch = document.createElement('span');
      ch.textContent = `${v.channelName}${v.subscriberCountText ? ` (${v.subscriberCountText})` : ''}`;
      metaRow.appendChild(ch);
    }
    if (v.viewCountText) {
      const vw = document.createElement('span');
      vw.textContent = `· ${v.viewCountText}`;
      metaRow.appendChild(vw);
    }
    if (v.publishedDateText) {
      const pd = document.createElement('span');
      pd.textContent = `· ${v.publishedDateText}`;
      metaRow.appendChild(pd);
    }
    info.appendChild(metaRow);

    if (v.url) {
      const link = document.createElement('a');
      link.className = 'post-link';
      link.href = v.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = v.url;
      info.appendChild(link);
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

    vh.appendChild(thumb);
    vh.appendChild(info);
    vh.appendChild(btnDel);
    headerPanel.appendChild(vh);

    if (chapters.length > 0) {
      const chWrap = document.createElement('div');
      chWrap.className = 'chapter-pills';
      chapters.forEach((ch) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn';
        b.textContent = `${ch.timestampText} ${ch.title}`;
        b.addEventListener('click', () => jumpToTranscriptTime(ch.startSeconds));
        chWrap.appendChild(b);
      });
      headerPanel.appendChild(chWrap);
    }

    if (v.description) {
      const details = document.createElement('details');
      details.className = 'desc-box';
      const summary = document.createElement('summary');
      summary.textContent = '영상 설명란 펼치기';
      const pre = document.createElement('pre');
      pre.textContent = v.description;
      details.appendChild(summary);
      details.appendChild(pre);
      headerPanel.appendChild(details);
    }

    const coverageGrid = document.createElement('div');
    coverageGrid.className = 'coverage-grid';
    const commentCov =
      cov.reportedTotalComments !== null
        ? `${cov.observedCommentsCount} / ${cov.reportedTotalComments}`
        : `${cov.observedCommentsCount}`;

    [
      { label: '관찰된 댓글 / 전체 표시', value: commentCov },
      { label: '자막 구간 수', value: `${cov.transcriptSegmentCount}개` },
      { label: '타임스탬프 언급 댓글', value: `${cov.commentsWithTimestampsCount}개` },
      { label: '댓글 정렬 기준', value: v.commentSortOrder || '기본값' },
      { label: '증거 캡처', value: `${cov.totalScreenshotsCount}장` }
    ].forEach((m) => {
      const box = document.createElement('div');
      box.className = 'metric-box';
      const l = document.createElement('div');
      l.className = 'metric-label';
      l.textContent = m.label;
      const val = document.createElement('div');
      val.className = 'metric-value';
      val.textContent = m.value;
      box.appendChild(l);
      box.appendChild(val);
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
    btnLight.textContent = '분석용 경량 JSON (자막+댓글)';
    btnLight.addEventListener('click', () => exportJson(false));

    const btnCsv = document.createElement('button');
    btnCsv.type = 'button';
    btnCsv.className = 'btn btn-outline';
    btnCsv.textContent = '댓글 CSV 내보내기';
    btnCsv.addEventListener('click', exportCsv);

    const btnTxt = document.createElement('button');
    btnTxt.type = 'button';
    btnTxt.className = 'btn btn-outline';
    btnTxt.textContent = '자막 TXT 내보내기';
    btnTxt.disabled = segments.length === 0;
    btnTxt.addEventListener('click', exportTranscriptTxt);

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
    exportBar.appendChild(btnTxt);
    exportBar.appendChild(anonLabel);
    headerPanel.appendChild(exportBar);

    mainEl.appendChild(headerPanel);

    // 2. Transcript Panel
    const trPanel = document.createElement('section');
    trPanel.className = 'panel';
    const trHeader = document.createElement('div');
    trHeader.className = 'section-header';
    const trTitle = document.createElement('h3');
    trTitle.textContent = `타임스탬프 자막 (${segments.length}구간${transcript.language ? ` · ${transcript.language}` : ''})`;

    const trSearch = document.createElement('input');
    trSearch.type = 'search';
    trSearch.id = 'transcript-search';
    trSearch.className = 'search-input';
    trSearch.placeholder = '자막 키워드 또는 시간(3:42) 검색...';
    trSearch.value = transcriptQuery;

    trHeader.appendChild(trTitle);
    trHeader.appendChild(trSearch);
    trPanel.appendChild(trHeader);

    const trList = document.createElement('div');
    trList.className = 'transcript-list';
    trList.id = 'transcript-list';
    if (segments.length === 0) {
      trList.innerHTML = '<div class="empty-inline">수집된 자막이 없습니다. 영상의 "스크립트 표시" 패널을 열어 수집해 보세요.</div>';
    } else {
      renderTranscriptRows(trList, segments);
      trSearch.addEventListener('input', () => {
        transcriptQuery = trSearch.value;
        renderTranscriptRows(trList, segments);
      });
    }
    trPanel.appendChild(trList);
    mainEl.appendChild(trPanel);

    // 3. Comments Table
    const cPanel = document.createElement('section');
    cPanel.className = 'panel';
    const cHeader = document.createElement('div');
    cHeader.className = 'section-header';
    const cTitle = document.createElement('h3');
    cTitle.textContent = `수집된 댓글 (${(s.comments || []).length}개)`;

    const cSearch = document.createElement('input');
    cSearch.type = 'search';
    cSearch.className = 'search-input';
    cSearch.placeholder = '댓글 내용 또는 작성자 검색...';
    cSearch.value = commentQuery;

    cHeader.appendChild(cTitle);
    cHeader.appendChild(cSearch);
    cPanel.appendChild(cHeader);

    const wrap = document.createElement('div');
    wrap.className = 'table-wrap';
    const table = document.createElement('table');
    table.innerHTML = `
      <thead>
        <tr>
          <th style="width: 52px">#</th>
          <th style="width: 155px">작성자</th>
          <th>댓글 원문 (타임스탬프 클릭 → 자막 이동)</th>
          <th style="width: 76px">좋아요</th>
          <th style="width: 90px">작성 시점</th>
          <th style="width: 115px">연결 캡처</th>
        </tr>
      </thead>
    `;
    const tbody = document.createElement('tbody');
    renderCommentsBody(tbody, s.comments || [], segments, displayAuthor);
    cSearch.addEventListener('input', () => {
      commentQuery = cSearch.value;
      renderCommentsBody(tbody, s.comments || [], segments, displayAuthor);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    cPanel.appendChild(wrap);
    mainEl.appendChild(cPanel);

    // 4. Screenshot Gallery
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
    transcriptQuery = '';
    commentQuery = '';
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
