(function (root, factory) {
  let utils = null;
  if (typeof module !== 'undefined' && module.exports) {
    utils = require('./extractor-utils.js');
  } else if (root && root.OffThreadRedditExtractorUtils) {
    utils = root.OffThreadRedditExtractorUtils;
  }
  const api = factory(utils);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadRedditSchema = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (utils) {
  'use strict';

  const SCHEMA_VERSION = 'offthread-reddit-capture-v1';

  function generateSessionId() {
    const rand = Math.random().toString(36).slice(2, 8);
    return `rd_${Date.now()}_${rand}`;
  }

  function createSession(postMeta) {
    const meta = postMeta || {};
    const nowIso = new Date().toISOString();
    const reportedTotal =
      typeof meta.reportedCommentCount === 'number' ? meta.reportedCommentCount : null;

    const session = {
      sessionId: generateSessionId(),
      schemaVersion: SCHEMA_VERSION,
      platform: 'reddit',
      collectionMethod: 'user_guided_capture',
      capturedAt: nowIso,
      completedAt: null,
      durationMs: 0,
      post: {
        url: meta.url || '',
        permalink: meta.permalink || meta.url || '',
        postId: meta.postId || null,
        subreddit: meta.subreddit || '',
        title: meta.title || '',
        authorHandle: meta.authorHandle || '',
        flair: meta.flair || '',
        postType: meta.postType || 'unknown',
        bodyText: meta.bodyText || '',
        externalUrl: meta.externalUrl || '',
        domain: meta.domain || '',
        score: typeof meta.score === 'number' ? meta.score : null,
        scoreText: meta.scoreText || '',
        upvoteRatio: typeof meta.upvoteRatio === 'number' ? meta.upvoteRatio : null,
        createdUtcIso: meta.createdUtcIso || null,
        postedAtText: meta.postedAtText || '',
        reportedCommentCount: reportedTotal,
        commentSortOrder: meta.commentSortOrder || '',
        galleryUrls: Array.isArray(meta.galleryUrls) ? meta.galleryUrls : []
      },
      coverage: {
        observedCommentsCount: 0,
        reportedTotalComments: reportedTotal,
        topLevelCommentsCount: 0,
        replyCommentsCount: 0,
        maxDepthObserved: 0,
        overviewScreenshotsCount: 0,
        commentScreenshotsCount: 0,
        totalScreenshotsCount: 0,
        moreStubsOmitted: 0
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
    const prevCov = session.coverage || {};

    let topLevelCommentsCount = 0;
    let replyCommentsCount = 0;
    let maxDepthObserved = 0;

    for (let i = 0; i < comments.length; i++) {
      const c = comments[i];
      if (!c) continue;
      const depth = typeof c.depth === 'number' && c.depth >= 0 ? c.depth : 0;
      if (depth === 0) topLevelCommentsCount += 1;
      else replyCommentsCount += 1;
      if (depth > maxDepthObserved) maxDepthObserved = depth;
    }

    let overviewScreenshotsCount = 0;
    let commentScreenshotsCount = 0;
    for (let i = 0; i < captures.length; i++) {
      const cap = captures[i];
      if (!cap) continue;
      if (cap.stage === 'post_overview' || cap.stage === 'post_media') {
        overviewScreenshotsCount += 1;
      } else if (cap.stage === 'comments_scroll' || cap.stage === 'manual') {
        commentScreenshotsCount += 1;
      }
    }

    const reportedTotalComments =
      typeof post.reportedCommentCount === 'number'
        ? post.reportedCommentCount
        : typeof prevCov.reportedTotalComments === 'number'
          ? prevCov.reportedTotalComments
          : null;

    session.coverage = {
      observedCommentsCount: comments.length,
      reportedTotalComments,
      topLevelCommentsCount,
      replyCommentsCount,
      maxDepthObserved,
      overviewScreenshotsCount,
      commentScreenshotsCount,
      totalScreenshotsCount: captures.length,
      moreStubsOmitted: typeof prevCov.moreStubsOmitted === 'number' ? prevCov.moreStubsOmitted : 0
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

    // Anonymize post author first so alias numbering matches viewer order
    const post = Object.assign({}, safeSession.post || {});
    if (anonymizeAuthors && post.authorHandle) {
      post.authorHandle = mapHandle(post.authorHandle);
    }

    const captures = (safeSession.captures || []).map((cap) => {
      const entry = {
        captureId: cap.captureId,
        stage: cap.stage,
        capturedAt: cap.capturedAt,
        note: cap.note || '',
        visibleCommentKeys: Array.isArray(cap.visibleCommentKeys) ? cap.visibleCommentKeys : []
      };
      if (includeScreenshots && cap.dataUrl) {
        entry.dataUrl = cap.dataUrl;
      }
      return entry;
    });

    const keyToAliasKey = new Map();
    const comments = (safeSession.comments || []).map((comment) => {
      const originalAuthor = comment.authorHandle || '';
      const exportAuthor = mapHandle(originalAuthor);
      const originalKey = comment.commentKey || '';
      const isIdKey = /^t1_/i.test(originalKey);
      const exportKey =
        anonymizeAuthors && !isIdKey
          ? `${exportAuthor}::${utils ? utils.normalizeText(comment.text) : comment.text || ''}`
          : originalKey;

      if (originalKey) {
        keyToAliasKey.set(originalKey, exportKey);
      }

      return {
        commentId: comment.commentId || '',
        commentKey: exportKey,
        parentId: comment.parentId || '',
        depth: typeof comment.depth === 'number' ? comment.depth : 0,
        observedOrder: comment.observedOrder,
        source: comment.source || 'dom',
        authorHandle: exportAuthor,
        isOp: Boolean(comment.isOp),
        isModerator: Boolean(comment.isModerator),
        isStickied: Boolean(comment.isStickied),
        isDeleted: Boolean(comment.isDeleted),
        controversiality: typeof comment.controversiality === 'number' ? comment.controversiality : 0,
        text: comment.text || '',
        score: typeof comment.score === 'number' ? comment.score : null,
        scoreText: comment.scoreText || '',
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
      platform: 'reddit',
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
