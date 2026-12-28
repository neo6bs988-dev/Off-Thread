(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadYtHud = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const HOST_ID = 'offthread-yt-capture-host';

  const CSS = `
    :host {
      all: initial;
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", Roboto, sans-serif;
      color: #f1f5f9;
      pointer-events: auto;
    }

    * {
      box-sizing: border-box;
    }

    .panel {
      width: 350px;
      background: rgba(15, 23, 42, 0.95);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(148, 163, 184, 0.25);
      border-radius: 16px;
      box-shadow: 0 20px 50px rgba(2, 6, 23, 0.68);
      overflow: hidden;
    }

    .panel.minimized {
      width: auto;
      min-width: 220px;
    }

    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 11px 14px;
      background: linear-gradient(135deg, rgba(30, 41, 59, 0.98), rgba(15, 23, 42, 0.98));
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      cursor: grab;
      user-select: none;
    }

    .header:active {
      cursor: grabbing;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: 13px;
      color: #f8fafc;
    }

    .dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #fb7185;
      box-shadow: 0 0 0 3px rgba(244, 63, 94, 0.25);
    }

    .dot.active {
      background: #fb923c;
      box-shadow: 0 0 0 3px rgba(251, 146, 60, 0.3);
      animation: pulse 1.5s infinite;
    }

    .dot.done {
      background: #34d399;
      box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.25);
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.45; }
    }

    .header-actions {
      display: flex;
      gap: 4px;
    }

    .icon-btn {
      width: 26px;
      height: 26px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: #cbd5e1;
      font-size: 14px;
      cursor: pointer;
    }

    .icon-btn:hover {
      background: rgba(148, 163, 184, 0.16);
      color: #fff;
    }

    .body {
      padding: 12px 14px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .panel.minimized .body {
      display: none;
    }

    .steps {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 4px;
    }

    .step {
      text-align: center;
      font-size: 10px;
      font-weight: 600;
      padding: 5px 2px;
      border-radius: 6px;
      background: rgba(30, 41, 59, 0.75);
      color: #64748b;
      border: 1px solid rgba(148, 163, 184, 0.1);
    }

    .step.active {
      background: rgba(244, 63, 94, 0.2);
      color: #fda4af;
      border-color: rgba(244, 63, 94, 0.45);
    }

    .step.done {
      background: rgba(16, 185, 129, 0.15);
      color: #6ee7b7;
      border-color: rgba(16, 185, 129, 0.35);
    }

    .video-badge {
      padding: 7px 10px;
      border-radius: 8px;
      background: rgba(2, 6, 23, 0.42);
      border: 1px solid rgba(148, 163, 184, 0.14);
      font-size: 11px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .video-badge strong {
      color: #f8fafc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .video-badge span {
      color: #fda4af;
      font-size: 10.5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .guide-box {
      padding: 10px 12px;
      border-radius: 10px;
      background: rgba(30, 41, 59, 0.85);
      border-left: 3px solid #f43f5e;
    }

    .guide-box.ok {
      border-left-color: #34d399;
    }

    .guide-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #f8fafc;
      margin-bottom: 4px;
    }

    .guide-desc {
      font-size: 11.5px;
      line-height: 1.5;
      color: #cbd5e1;
      white-space: pre-line;
    }

    .tip {
      font-size: 11px;
      line-height: 1.45;
      padding: 7px 10px;
      border-radius: 8px;
      background: rgba(251, 146, 60, 0.12);
      border: 1px solid rgba(251, 146, 60, 0.32);
      color: #fed7aa;
    }

    .flash {
      font-size: 11px;
      padding: 6px 10px;
      border-radius: 8px;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.35);
      color: #a7f3d0;
      text-align: center;
    }

    .flash.error {
      background: rgba(239, 68, 68, 0.16);
      border-color: rgba(239, 68, 68, 0.4);
      color: #fecaca;
    }

    .stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
    }

    .stat {
      background: rgba(2, 6, 23, 0.42);
      border: 1px solid rgba(148, 163, 184, 0.14);
      border-radius: 9px;
      padding: 8px 6px;
      text-align: center;
    }

    .stat-value {
      font-size: 15px;
      font-weight: 800;
      color: #f8fafc;
    }

    .stat-label {
      font-size: 10px;
      color: #94a3b8;
      margin-top: 2px;
    }

    .preview-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .preview-title {
      font-size: 10px;
      font-weight: 600;
      color: #94a3b8;
    }

    .preview-item {
      font-size: 11px;
      line-height: 1.4;
      padding: 6px 8px;
      border-radius: 7px;
      background: rgba(2, 6, 23, 0.38);
      border: 1px solid rgba(148, 163, 184, 0.12);
      color: #e2e8f0;
      overflow: hidden;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }

    .preview-author {
      color: #fda4af;
      font-weight: 600;
      margin-right: 4px;
    }

    .toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11.5px;
      color: #cbd5e1;
      padding: 2px;
      cursor: pointer;
    }

    .toggle-row input {
      accent-color: #f43f5e;
      width: 15px;
      height: 15px;
      cursor: pointer;
    }

    .actions {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .row-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
    }

    .btn {
      width: 100%;
      padding: 9px 12px;
      border: 1px solid transparent;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.15s ease;
    }

    .btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .btn-primary {
      background: #f43f5e;
      color: #fff;
    }

    .btn-primary:hover:not(:disabled) {
      background: #fb7185;
    }

    .btn-secondary {
      background: rgba(51, 65, 85, 0.9);
      color: #f1f5f9;
      border-color: rgba(148, 163, 184, 0.25);
    }

    .btn-secondary:hover:not(:disabled) {
      background: rgba(71, 85, 105, 0.95);
    }

    .btn-danger {
      background: rgba(239, 68, 68, 0.15);
      color: #fca5a5;
      border-color: rgba(239, 68, 68, 0.3);
    }
  `;

  function createHud(callbacks) {
    const cb = callbacks || {};
    let host = null;
    let shadow = null;
    let minimized = false;
    let mounted = false;
    let dragState = null;

    function mount() {
      if (mounted && host && document.documentElement.contains(host)) return;
      host = document.getElementById(HOST_ID);
      if (host) host.remove();

      host = document.createElement('div');
      host.id = HOST_ID;
      shadow = host.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = CSS;
      shadow.appendChild(styleEl);

      const panel = document.createElement('div');
      panel.className = 'panel';
      panel.id = 'panel';
      panel.innerHTML = `
        <div class="header" id="drag-handle">
          <div class="brand">
            <span class="dot" id="status-dot"></span>
            <span>Off-Thread 유튜브 가이드</span>
          </div>
          <div class="header-actions">
            <button class="icon-btn" id="btn-minimize" title="최소화/펼치기">—</button>
            <button class="icon-btn" id="btn-close" title="가이드 닫기">×</button>
          </div>
        </div>
        <div class="body">
          <div class="steps" id="steps"></div>
          <div id="video-badge-slot"></div>
          <div class="guide-box" id="guide-box">
            <div class="guide-title" id="guide-title"></div>
            <div class="guide-desc" id="guide-desc"></div>
          </div>
          <div id="tip-slot"></div>
          <div id="flash-slot"></div>
          <div class="stats" id="stats"></div>
          <div id="preview-slot"></div>
          <div id="toggle-slot"></div>
          <div class="actions" id="actions"></div>
        </div>
      `;
      shadow.appendChild(panel);
      document.documentElement.appendChild(host);

      const handle = shadow.getElementById('drag-handle');
      handle.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        const rect = host.getBoundingClientRect();
        dragState = { offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top };
        handle.setPointerCapture(e.pointerId);
      });
      handle.addEventListener('pointermove', (e) => {
        if (!dragState) return;
        const left = Math.max(8, Math.min(window.innerWidth - host.offsetWidth - 8, e.clientX - dragState.offsetX));
        const top = Math.max(8, Math.min(window.innerHeight - host.offsetHeight - 8, e.clientY - dragState.offsetY));
        host.style.left = `${left}px`;
        host.style.top = `${top}px`;
        host.style.right = 'auto';
        host.style.bottom = 'auto';
      });
      handle.addEventListener('pointerup', () => {
        dragState = null;
      });

      shadow.getElementById('btn-minimize').addEventListener('click', () => {
        minimized = !minimized;
        panel.classList.toggle('minimized', minimized);
        shadow.getElementById('btn-minimize').textContent = minimized ? '▢' : '—';
      });
      shadow.getElementById('btn-close').addEventListener('click', () => {
        if (typeof cb.onClose === 'function') cb.onClose();
      });

      mounted = true;
    }

    function unmount() {
      if (host) {
        host.remove();
        host = null;
        shadow = null;
      }
      mounted = false;
      minimized = false;
    }

    function setHiddenForCapture(hidden) {
      if (host) host.style.visibility = hidden ? 'hidden' : 'visible';
    }

    function renderButton(label, className, onClick, disabled) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${className}`;
      btn.textContent = label;
      btn.disabled = Boolean(disabled);
      if (onClick) btn.addEventListener('click', onClick);
      return btn;
    }

    function render(state) {
      mount();
      const s = state || {};
      const stage = s.stage || 'PICK_VIDEO';

      const dot = shadow.getElementById('status-dot');
      dot.className = 'dot';
      if (stage === 'GUIDE_TRANSCRIPT' || stage === 'GUIDE_COMMENTS') {
        dot.classList.add('active');
      } else if (stage === 'SAVED') {
        dot.classList.add('done');
      }

      const stepLabels = ['1. 영상', '2. 자막', '3. 댓글', '4. 저장'];
      const activeIdx =
        stage === 'PICK_VIDEO'
          ? 0
          : stage === 'GUIDE_TRANSCRIPT'
            ? 1
            : stage === 'GUIDE_COMMENTS'
              ? 2
              : 3;

      const stepsEl = shadow.getElementById('steps');
      stepsEl.innerHTML = '';
      stepLabels.forEach((lbl, idx) => {
        const div = document.createElement('div');
        div.className = 'step';
        if (idx < activeIdx || stage === 'SAVED') div.classList.add('done');
        else if (idx === activeIdx) div.classList.add('active');
        div.textContent = lbl;
        stepsEl.appendChild(div);
      });

      const badgeSlot = shadow.getElementById('video-badge-slot');
      badgeSlot.innerHTML = '';
      if (s.videoTitle || s.channelName) {
        const badge = document.createElement('div');
        badge.className = 'video-badge';
        const t = document.createElement('strong');
        t.textContent = s.videoTitle || '유튜브 영상';
        const ch = document.createElement('span');
        ch.textContent = `${s.channelName || ''}${s.videoType === 'shorts' ? ' · Shorts' : ''}`;
        badge.appendChild(t);
        badge.appendChild(ch);
        badgeSlot.appendChild(badge);
      }

      const guideBox = shadow.getElementById('guide-box');
      guideBox.classList.toggle('ok', stage === 'GUIDE_TRANSCRIPT' && s.transcriptCount > 0);
      shadow.getElementById('guide-title').textContent = s.guideTitle || '';
      shadow.getElementById('guide-desc').textContent = s.guideDesc || '';

      const tipSlot = shadow.getElementById('tip-slot');
      tipSlot.innerHTML = '';
      if (s.tip) {
        const tip = document.createElement('div');
        tip.className = 'tip';
        tip.textContent = s.tip;
        tipSlot.appendChild(tip);
      }

      const flashSlot = shadow.getElementById('flash-slot');
      flashSlot.innerHTML = '';
      if (s.flash) {
        const flash = document.createElement('div');
        flash.className = `flash${s.flashType === 'error' ? ' error' : ''}`;
        flash.textContent = s.flash;
        flashSlot.appendChild(flash);
      }

      const statsEl = shadow.getElementById('stats');
      statsEl.innerHTML = '';
      const metrics = [
        { value: s.transcriptCount || 0, label: '자막 구간' },
        {
          value: s.reportedComments
            ? `${s.commentsCount || 0}/${s.reportedComments}`
            : String(s.commentsCount || 0),
          label: '수집 댓글'
        },
        { value: s.capturesCount || 0, label: '캡처 장수' }
      ];
      metrics.forEach((m) => {
        const box = document.createElement('div');
        box.className = 'stat';
        const v = document.createElement('div');
        v.className = 'stat-value';
        v.textContent = String(m.value);
        const l = document.createElement('div');
        l.className = 'stat-label';
        l.textContent = m.label;
        box.appendChild(v);
        box.appendChild(l);
        statsEl.appendChild(box);
      });

      const previewSlot = shadow.getElementById('preview-slot');
      previewSlot.innerHTML = '';
      if (Array.isArray(s.recentComments) && s.recentComments.length > 0 && stage === 'GUIDE_COMMENTS') {
        const wrap = document.createElement('div');
        wrap.className = 'preview-list';
        const title = document.createElement('div');
        title.className = 'preview-title';
        title.textContent = '최근 감지된 댓글';
        wrap.appendChild(title);
        s.recentComments.slice(-2).forEach((c) => {
          const item = document.createElement('div');
          item.className = 'preview-item';
          const author = document.createElement('span');
          author.className = 'preview-author';
          author.textContent = c.authorHandle || 'user';
          item.appendChild(author);
          item.appendChild(document.createTextNode(c.text || ''));
          wrap.appendChild(item);
        });
        previewSlot.appendChild(wrap);
      }

      const toggleSlot = shadow.getElementById('toggle-slot');
      toggleSlot.innerHTML = '';
      if (stage === 'GUIDE_COMMENTS') {
        const label = document.createElement('label');
        label.className = 'toggle-row';
        const span = document.createElement('span');
        span.textContent = '스크롤 시 자동 증거 캡처';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = Boolean(s.autoCapture);
        input.addEventListener('change', () => {
          if (typeof cb.onToggleAutoCapture === 'function') cb.onToggleAutoCapture(input.checked);
        });
        label.appendChild(span);
        label.appendChild(input);
        toggleSlot.appendChild(label);
      }

      const actions = shadow.getElementById('actions');
      actions.innerHTML = '';

      if (stage === 'PICK_VIDEO') {
        if (s.hasVideo) {
          actions.appendChild(renderButton('이 영상 수집 시작', 'btn-primary', cb.onConfirmVideo));
        }
        actions.appendChild(renderButton('닫기', 'btn-secondary', cb.onClose));
      } else if (stage === 'GUIDE_TRANSCRIPT') {
        const nextLabel =
          s.transcriptCount > 0 ? '댓글 수집으로 이동 →' : '자막 없이 댓글 단계로 →';
        actions.appendChild(renderButton(nextLabel, 'btn-primary', cb.onGoToComments, s.busy));
        const row = document.createElement('div');
        row.className = 'row-actions';
        row.appendChild(renderButton('현재 화면 캡처', 'btn-secondary', cb.onManualCapture, s.busy));
        row.appendChild(renderButton('자막 다시 읽기', 'btn-secondary', cb.onRescanTranscript));
        actions.appendChild(row);
      } else if (stage === 'GUIDE_COMMENTS') {
        actions.appendChild(renderButton('수집 완료 및 저장', 'btn-primary', cb.onFinishAndSave, s.busy));
        const row = document.createElement('div');
        row.className = 'row-actions';
        row.appendChild(renderButton('지금 화면 캡처', 'btn-secondary', cb.onManualCapture, s.busy));
        row.appendChild(renderButton('자막 단계로', 'btn-secondary', cb.onBackToTranscript));
        actions.appendChild(row);
      } else if (stage === 'REVIEW_AND_SAVE') {
        actions.appendChild(renderButton('로컬에 저장 중...', 'btn-primary', null, true));
      } else if (stage === 'SAVED') {
        actions.appendChild(renderButton('저장된 결과 보기 (뷰어)', 'btn-primary', cb.onOpenViewer));
        const row = document.createElement('div');
        row.className = 'row-actions';
        row.appendChild(renderButton('JSON 다운로드', 'btn-secondary', cb.onDownloadJson));
        row.appendChild(renderButton('새 영상 수집', 'btn-secondary', cb.onReset));
        actions.appendChild(row);
      }
    }

    return {
      mount,
      unmount,
      render,
      setHiddenForCapture,
      isMounted: () => mounted
    };
  }

  return { createHud };
});
