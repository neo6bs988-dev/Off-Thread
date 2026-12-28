(function () {
  'use strict';

  const statusBadge = document.getElementById('status-badge');
  const contextDesc = document.getElementById('context-desc');
  const btnPrimary = document.getElementById('btn-primary');
  const liveStatus = document.getElementById('live-status');
  const errorBox = document.getElementById('error-box');
  const sessionList = document.getElementById('session-list');
  const btnOpenViewer = document.getElementById('btn-open-viewer');

  const STAGE_LABELS = {
    IDLE: '대기',
    PICK_POST: '게시물 선택 중',
    GUIDE_POST_MEDIA: '게시물 수집 중',
    GUIDE_COMMENTS: '댓글 수집 중',
    REVIEW_AND_SAVE: '저장 중',
    SAVED: '저장 완료'
  };

  let activeTab = null;
  let isInstagramTab = false;

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${mm}.${dd} ${hh}:${min}`;
  }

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

  function sendTab(tabId, msg) {
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, msg, (res) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          resolve(res || { ok: false, error: 'Empty response' });
        }
      });
    });
  }

  async function initTabContext() {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    activeTab = tabs && tabs[0] ? tabs[0] : null;
    const url = activeTab && activeTab.url ? activeTab.url : '';
    isInstagramTab = /^https:\/\/(www\.)?instagram\.com\//i.test(url);

    if (!isInstagramTab) {
      statusBadge.textContent = '외부 탭';
      statusBadge.className = 'badge';
      contextDesc.textContent =
        '인스타그램 탭에서 실행하면 화면 위에 안내 가이드가 열리고 게시물과 댓글을 수집할 수 있어요.';
      btnPrimary.textContent = '인스타그램 열기';
      return;
    }

    contextDesc.textContent =
      '아래 버튼을 누르면 인스타그램 화면에 수집 가이드가 열립니다. 게시물을 선택하고 안내에 따라 넘겨 보세요.';
    btnPrimary.textContent = '인스타 게시물 수집 시작';

    const status = await sendTab(activeTab.id, { type: 'GET_STATUS' });
    if (status && status.ok && status.stage && status.stage !== 'IDLE') {
      const label = STAGE_LABELS[status.stage] || status.stage;
      statusBadge.textContent = label;
      statusBadge.className =
        status.stage === 'GUIDE_POST_MEDIA' || status.stage === 'GUIDE_COMMENTS'
          ? 'badge recording'
          : 'badge active';
      liveStatus.textContent = `진행 중: ${label} · 댓글 ${status.commentsCount || 0}개 · 캡처 ${status.capturesCount || 0}장`;
      liveStatus.classList.remove('hidden');
      btnPrimary.textContent = '새 게시물 수집 다시 시작';
    } else {
      statusBadge.textContent = '인스타 연결됨';
      statusBadge.className = 'badge active';
    }
  }

  async function loadSessions() {
    const res = await sendRuntime({ type: 'LIST_SESSIONS' });
    if (!res || !res.ok) {
      sessionList.innerHTML = '<div class="empty">저장 목록을 불러오지 못했습니다.</div>';
      return;
    }
    const items = Array.isArray(res.sessions) ? res.sessions : [];
    if (items.length === 0) {
      sessionList.innerHTML =
        '<div class="empty">아직 저장된 세션이 없습니다.<br>게시물 하나를 수집해 보세요!</div>';
      return;
    }

    sessionList.innerHTML = '';
    items.slice(0, 6).forEach((s) => {
      const card = document.createElement('div');
      card.className = 'session-item';

      const top = document.createElement('div');
      top.className = 'session-top';
      const title = document.createElement('div');
      title.className = 'session-title';
      title.textContent = s.authorHandle
        ? `@${s.authorHandle}${s.shortcode ? ` · ${s.shortcode}` : ''}`
        : s.shortcode || s.sessionId;
      const date = document.createElement('span');
      date.className = 'session-meta';
      date.textContent = formatDate(s.capturedAt);
      top.appendChild(title);
      top.appendChild(date);

      const meta = document.createElement('div');
      meta.className = 'session-meta';
      const totalLabel = s.reportedTotalComments ? `/${s.reportedTotalComments}` : '';
      meta.textContent = `댓글 ${s.observedCommentsCount}${totalLabel}개 · 캡처 ${s.totalScreenshotsCount}장`;

      const actions = document.createElement('div');
      actions.className = 'session-actions';

      const btnView = document.createElement('button');
      btnView.type = 'button';
      btnView.className = 'btn-small';
      btnView.textContent = '보기';
      btnView.addEventListener('click', () => {
        sendRuntime({ type: 'OPEN_VIEWER', sessionId: s.sessionId });
        window.close();
      });

      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'btn-small delete';
      btnDel.textContent = '삭제';
      btnDel.addEventListener('click', async () => {
        await sendRuntime({ type: 'DELETE_SESSION', sessionId: s.sessionId });
        loadSessions();
      });

      actions.appendChild(btnView);
      actions.appendChild(btnDel);

      card.appendChild(top);
      card.appendChild(meta);
      card.appendChild(actions);
      sessionList.appendChild(card);
    });
  }

  btnPrimary.addEventListener('click', async () => {
    clearError();
    if (!isInstagramTab) {
      await chrome.tabs.create({ url: 'https://www.instagram.com/' });
      window.close();
      return;
    }

    const res = await sendTab(activeTab.id, { type: 'START_SESSION' });
    if (!res || !res.ok) {
      showError(
        '인스타그램 페이지에 가이드를 띄우지 못했어요. 확장 설치 직후라면 인스타 탭을 새로고침(F5)한 뒤 다시 눌러 주세요.'
      );
      return;
    }
    window.close();
  });

  btnOpenViewer.addEventListener('click', () => {
    sendRuntime({ type: 'OPEN_VIEWER' });
    window.close();
  });

  initTabContext();
  loadSessions();
})();
