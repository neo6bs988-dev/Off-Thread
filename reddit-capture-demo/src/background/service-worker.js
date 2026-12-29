importScripts(
  '../shared/extractor-utils.js',
  '../shared/schema.js',
  '../shared/storage.js'
);

const MIN_CAPTURE_GAP_MS = 520;
let lastCaptureAt = 0;
let captureQueue = Promise.resolve();

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function captureForSender(tab) {
  if (!Number.isInteger(tab.id) || tab.id < 0 ||
      !Number.isInteger(tab.windowId) || tab.windowId < 0) {
    throw new Error('Missing capture context');
  }
  async function verifyActiveTab() {
    const [current] = await chrome.tabs.query({active: true, windowId: tab.windowId});
    if (!current || current.id !== tab.id || current.url !== tab.url || current.pendingUrl) {
      throw new Error('Capture context changed. Please retry.');
    }
  }
  await verifyActiveTab();
  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
    format: 'jpeg',
    quality: 80
  });
  lastCaptureAt = Date.now();
  await verifyActiveTab();
  return dataUrl;
}

function enqueueCapture(tab) {
  const run = async () => {
    const now = Date.now();
    const waitMs = Math.max(0, MIN_CAPTURE_GAP_MS - (now - lastCaptureAt));
    if (waitMs > 0) {
      await delay(waitMs);
    }
    try {
      return await captureForSender(tab);
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      if (/MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND/i.test(msg)) {
        await delay(550);
        return captureForSender(tab);
      }
      throw err;
    }
  };

  const resultPromise = captureQueue.then(run, run);
  captureQueue = resultPromise.catch(() => {});
  return resultPromise;
}

async function handleMessage(message, sender) {
  if (!message || typeof message.type !== 'string') {
    return { ok: false, error: 'Invalid message' };
  }

  switch (message.type) {
    case 'CAPTURE_TAB': {
      const senderUrl = sender && sender.tab ? sender.tab.url || '' : '';
      if (!/^https:\/\/(www\.|old\.|new\.)?reddit\.com\//i.test(senderUrl)) {
        return { ok: false, error: '레딧 탭에서만 캡처할 수 있습니다.' };
      }
      const dataUrl = await enqueueCapture(sender.tab);
      return { ok: true, dataUrl };
    }

    case 'SAVE_SESSION': {
      if (!message.session) {
        return { ok: false, error: 'Missing session payload' };
      }
      const normalized = globalThis.OffThreadRedditSchema.recomputeCoverage(message.session);
      const sessionId = await globalThis.OffThreadRedditStorage.saveSession(normalized);
      return { ok: true, sessionId, coverage: normalized.coverage };
    }

    case 'LIST_SESSIONS': {
      const summaries = await globalThis.OffThreadRedditStorage.listSessionSummaries();
      return { ok: true, sessions: summaries };
    }

    case 'GET_SESSION': {
      const session = await globalThis.OffThreadRedditStorage.getSession(message.sessionId);
      if (!session) {
        return { ok: false, error: 'Session not found' };
      }
      return { ok: true, session };
    }

    case 'DELETE_SESSION': {
      await globalThis.OffThreadRedditStorage.deleteSession(message.sessionId);
      return { ok: true };
    }

    case 'CLEAR_SESSIONS': {
      await globalThis.OffThreadRedditStorage.clearAllSessions();
      return { ok: true };
    }

    case 'OPEN_VIEWER': {
      const query = message.sessionId
        ? `?sessionId=${encodeURIComponent(message.sessionId)}`
        : '';
      const url = chrome.runtime.getURL(`src/viewer/viewer.html${query}`);
      await chrome.tabs.create({ url });
      return { ok: true, url };
    }

    case 'DOWNLOAD_JSON': {
      const jsonText = message.jsonText || '';
      const filename = message.filename || `offthread-reddit-capture-${Date.now()}.json`;
      if (jsonText.length > 2 * 1024 * 1024) {
        return { ok: false, error: 'Payload too large for data URL download; use Blob URL' };
      }
      const dataUrl = `data:application/json;charset=utf-8,${encodeURIComponent(jsonText)}`;
      const downloadId = await chrome.downloads.download({
        url: dataUrl,
        filename,
        saveAs: Boolean(message.saveAs)
      });
      return { ok: true, downloadId };
    }

    default:
      return { ok: false, error: `Unknown message type: ${message.type}` };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender)
    .then((result) => sendResponse(result))
    .catch((err) => {
      console.error('[Off-Thread Reddit SW]', err);
      sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
    });
  return true;
});
