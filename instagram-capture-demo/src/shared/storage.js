(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadStorage = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DB_NAME = 'offthread_ig_capture_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'sessions';

  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'sessionId' });
          store.createIndex('capturedAt', 'capturedAt', { unique: false });
        }
      };
      request.onsuccess = (event) => {
        resolve(event.target.result);
      };
      request.onerror = (event) => {
        dbPromise = null;
        reject(event.target.error || new Error('Failed to open IndexedDB'));
      };
    });
    return dbPromise;
  }

  async function saveSession(session) {
    if (!session || !session.sessionId) {
      throw new Error('Invalid session: missing sessionId');
    }
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(session);
      req.onsuccess = () => resolve(session.sessionId);
      req.onerror = () => reject(req.error || new Error('Failed to save session'));
    });
  }

  async function getSession(sessionId) {
    if (!sessionId) return null;
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(sessionId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('Failed to load session'));
    });
  }

  function toSummary(session) {
    const post = session.post || {};
    const coverage = session.coverage || {};
    const captures = Array.isArray(session.captures) ? session.captures : [];
    const comments = Array.isArray(session.comments) ? session.comments : [];
    const thumbCapture = captures.find((c) => c && c.dataUrl);

    return {
      sessionId: session.sessionId,
      schemaVersion: session.schemaVersion,
      capturedAt: session.capturedAt,
      completedAt: session.completedAt,
      durationMs: session.durationMs || 0,
      postUrl: post.url || '',
      shortcode: post.shortcode || '',
      postType: post.postType || 'unknown',
      authorHandle: post.authorHandle || '',
      captionPreview: (post.caption || '').slice(0, 120),
      observedCommentsCount:
        typeof coverage.observedCommentsCount === 'number'
          ? coverage.observedCommentsCount
          : comments.length,
      reportedTotalComments:
        typeof coverage.reportedTotalComments === 'number'
          ? coverage.reportedTotalComments
          : null,
      slidesCapturedCount: coverage.slidesCapturedCount || 0,
      commentScreenshotsCount: coverage.commentScreenshotsCount || 0,
      totalScreenshotsCount:
        typeof coverage.totalScreenshotsCount === 'number'
          ? coverage.totalScreenshotsCount
          : captures.length,
      hasThumbnail: Boolean(thumbCapture)
    };
  }

  async function listSessionSummaries() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? req.result : [];
        const summaries = list.map(toSummary);
        summaries.sort((a, b) => {
          const ta = new Date(a.capturedAt || 0).getTime();
          const tb = new Date(b.capturedAt || 0).getTime();
          return tb - ta;
        });
        resolve(summaries);
      };
      req.onerror = () => reject(req.error || new Error('Failed to list sessions'));
    });
  }

  async function deleteSession(sessionId) {
    if (!sessionId) return false;
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(sessionId);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error || new Error('Failed to delete session'));
    });
  }

  async function clearAllSessions() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error || new Error('Failed to clear sessions'));
    });
  }

  return {
    DB_NAME,
    STORE_NAME,
    openDb,
    saveSession,
    getSession,
    listSessionSummaries,
    deleteSession,
    clearAllSessions
  };
});
