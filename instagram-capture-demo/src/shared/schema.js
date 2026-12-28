(function (root, factory) {
  let utils = null;
  if (typeof module !== 'undefined' && module.exports) {
    utils = require('./extractor-utils.js');
  } else if (root && root.OffThreadExtractorUtils) {
    utils = root.OffThreadExtractorUtils;
  }
  const api = factory(utils);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadSchema = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (utils) {
  'use strict';

  const SCHEMA_VERSION = 'offthread-ig-capture-v1';

  function generateSessionId() {
    const rand = Math.random().toString(36).slice(2, 8);
    return `sess_${Date.now()}_${rand}`;
  }

  function createSession(postMeta) {
    const meta = postMeta || {};
    const nowIso = new Date().toISOString();
    const reportedTotal =
      typeof meta.reportedCommentCount === 'number' ? meta.reportedCommentCount : null;

    const session = {
      sessionId: generateSessionId(),
      schemaVersion: SCHEMA_VERSION,
      platform: 'instagram',
      collectionMethod: 'user_guided_capture',
      capturedAt: nowIso,
      completedAt: null,
      durationMs: 0,
      post: {
        url: meta.url || '',
        shortcode: meta.shortcode || null,
        postType: meta.postType || 'unknown',
        authorHandle: meta.authorHandle || '',
        caption: meta.caption || '',
        postedAtIso: meta.postedAtIso || null,
        postedAtText: meta.postedAtText || '',
        likeCountText: meta.likeCountText || '',
        likeCount: typeof meta.likeCount === 'number' ? meta.likeCount : null,
        reportedCommentCountText: meta.reportedCommentCountText || '',
        reportedCommentCount: reportedTotal,
        isCarousel: Boolean(meta.isCarousel),
        visibleMedia: Array.isArray(meta.visibleMedia) ? meta.visibleMedia : []
      },
      coverage: {
        observedCommentsCount: 0,
        reportedTotalComments: reportedTotal,
        slidesCapturedCount: 0,
        commentScreenshotsCount: 0,
        totalScreenshotsCount: 0
      },
      captures: [],
      comments: [],
      userActionsLog: []
    };

    return recomputeCoverage(session);
  }

  function recomputeCoverage(session) {
    if (!session || typeof session !== 'object') {
      return session;
    }
    const comments = Array.isArray(session.comments) ? session.comments : [];
    const captures = Array.isArray(session.captures) ? session.captures : [];
    const post = session.post || {};

    let slidesCapturedCount = 0;
    let commentScreenshotsCount = 0;

    for (let i = 0; i < captures.length; i++) {
      const cap = captures[i];
      if (!cap) continue;
      if (cap.stage === 'post_slide' || cap.stage === 'post_overview') {
        slidesCapturedCount += 1;
      } else if (cap.stage === 'comments_scroll' || cap.stage === 'manual') {
        commentScreenshotsCount += 1;
      }
    }

    const reportedTotalComments =
      typeof post.reportedCommentCount === 'number'
        ? post.reportedCommentCount
        : session.coverage && typeof session.coverage.reportedTotalComments === 'number'
          ? session.coverage.reportedTotalComments
          : null;

    session.coverage = {
      observedCommentsCount: comments.length,
      reportedTotalComments,
      slidesCapturedCount,
      commentScreenshotsCount,
      totalScreenshotsCount: captures.length
    };

    return session;
  }

  function formatExportPayload(session, options) {
    const opts = options || {};
    const includeScreenshots = opts.includeScreenshots !== false;
    const anonymizeAuthors = Boolean(opts.anonymizeAuthors);

    const safeSession = recomputeCoverage(JSON.parse(JSON.stringify(session || {})));
    const anonymizer = utils ? utils.createAnonymizer() : null;

    const mapHandle = (handle) => {
      if (!anonymizeAuthors || !anonymizer) return handle || '';
      return anonymizer.getAlias(handle || 'unknown');
    };

    const captures = (safeSession.captures || []).map((cap) => {
      const entry = {
        captureId: cap.captureId,
        stage: cap.stage,
        capturedAt: cap.capturedAt,
        note: cap.note || '',
        slideIndex: typeof cap.slideIndex === 'number' ? cap.slideIndex : null,
        visibleCommentKeys: Array.isArray(cap.visibleCommentKeys) ? cap.visibleCommentKeys : []
      };
      if (includeScreenshots && cap.dataUrl) {
        entry.dataUrl = cap.dataUrl;
      }
      return entry;
    });

    const post = Object.assign({}, safeSession.post || {});
    if (anonymizeAuthors && post.authorHandle) {
      post.authorHandle = mapHandle(post.authorHandle);
    }

    const keyToAliasKey = new Map();
    const comments = (safeSession.comments || []).map((comment) => {
      const originalAuthor = comment.authorHandle || '';
      const exportAuthor = mapHandle(originalAuthor);
      const originalKey = comment.commentKey || '';
      const exportKey = anonymizeAuthors
        ? `${exportAuthor}::${utils ? utils.normalizeText(comment.text) : comment.text || ''}`
        : originalKey;

      if (originalKey) {
        keyToAliasKey.set(originalKey, exportKey);
      }

      return {
        commentKey: exportKey,
        observedOrder: comment.observedOrder,
        authorHandle: exportAuthor,
        isReply: Boolean(comment.isReply),
        text: comment.text || '',
        likeCountText: comment.likeCountText || '',
        likeCount: typeof comment.likeCount === 'number' ? comment.likeCount : null,
        postedAtText: comment.postedAtText || '',
        postedAtIso: comment.postedAtIso || null,
        captureIds: Array.isArray(comment.captureIds) ? comment.captureIds : [],
        firstSeenAt: comment.firstSeenAt || null
      };
    });

    if (anonymizeAuthors) {
      for (let i = 0; i < captures.length; i++) {
        captures[i].visibleCommentKeys = captures[i].visibleCommentKeys.map(
          (k) => keyToAliasKey.get(k) || k
        );
      }
    }

    return {
      schemaVersion: safeSession.schemaVersion || SCHEMA_VERSION,
      exportMetadata: {
        exportedAt: new Date().toISOString(),
        includeScreenshots,
        anonymized: anonymizeAuthors,
        sourceSessionId: safeSession.sessionId
      },
      sessionId: safeSession.sessionId,
      platform: safeSession.platform || 'instagram',
      collectionMethod: safeSession.collectionMethod || 'user_guided_capture',
      capturedAt: safeSession.capturedAt,
      completedAt: safeSession.completedAt || null,
      durationMs: safeSession.durationMs || 0,
      post,
      coverage: safeSession.coverage,
      captures,
      comments,
      userActionsLog: Array.isArray(safeSession.userActionsLog) ? safeSession.userActionsLog : []
    };
  }

  return {
    SCHEMA_VERSION,
    generateSessionId,
    createSession,
    recomputeCoverage,
    formatExportPayload
  };
});
