(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadYtStorage = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DB_NAME = 'offthread_yt_capture_db';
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
      request.onsuccess = (event) => resolve(event.target.result);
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
      const req = tx.objectStore(STORE_NAME).put(session);
      req.onsuccess = () => resolve(session.sessionId);
      req.onerror = () => reject(req.error || new Error('Failed to save session'));
    });
  }

  async function getSession(sessionId) {
    if (!sessionId) return null;
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(sessionId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('Failed to load session'));
    });
  }

  function toSummary(session) {
    const video = session.video || {};
    const coverage = session.coverage || {};
    const transcript = session.transcript || {};
    const captures = Array.isArray(session.captures) ? session.captures : [];
    const comments = Array.isArray(session.comments) ? session.comments : [];

    return {
      sessionId: session.sessionId,
      schemaVersion: session.schemaVersion,
      capturedAt: session.capturedAt,
      completedAt: session.completedAt,
      durationMs: session.durationMs || 0,
      videoUrl: video.url || '',
      videoId: video.videoId || '',
      videoType: video.videoType || 'unknown',
      title: video.title || '',
      channelName: video.channelName || '',
      thumbnailUrl: video.thumbnailUrl || '',
      transcriptSegmentCount:
        typeof coverage.transcriptSegmentCount === 'number'
          ? coverage.transcriptSegmentCount
          : Array.isArray(transcript.segments)
            ? transcript.segments.length
            : 0,
      chaptersCount: coverage.chaptersCount || 0,
      observedCommentsCount:
        typeof coverage.observedCommentsCount === 'number'
          ? coverage.observedCommentsCount
          : comments.length,
      reportedTotalComments:
        typeof coverage.reportedTotalComments === 'number'
          ? coverage.reportedTotalComments
          : null,
      totalScreenshotsCount:
        typeof coverage.totalScreenshotsCount === 'number'
          ? coverage.totalScreenshotsCount
          : captures.length
    };
  }

  async function listSessionSummaries() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? req.result : [];
        const summaries = list.map(toSummary);
        summaries.sort((a, b) => new Date(b.capturedAt || 0) - new Date(a.capturedAt || 0));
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
      const req = tx.objectStore(STORE_NAME).delete(sessionId);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error || new Error('Failed to delete session'));
    });
  }

  async function clearAllSessions() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).clear();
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
