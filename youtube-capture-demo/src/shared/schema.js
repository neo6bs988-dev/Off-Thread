(function (root, factory) {
  let utils = null;
  if (typeof module !== 'undefined' && module.exports) {
    utils = require('./extractor-utils.js');
  } else if (root && root.OffThreadYtExtractorUtils) {
    utils = root.OffThreadYtExtractorUtils;
  }
  const api = factory(utils);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OffThreadYtSchema = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (utils) {
  'use strict';

  const SCHEMA_VERSION = 'offthread-yt-capture-v1';

  function generateSessionId() {
    const rand = Math.random().toString(36).slice(2, 8);
    return `yt_${Date.now()}_${rand}`;
  }

  function createSession(videoMeta) {
    const meta = videoMeta || {};
    const nowIso = new Date().toISOString();
    const reportedTotal =
      typeof meta.reportedCommentCount === 'number' ? meta.reportedCommentCount : null;

    const session = {
      sessionId: generateSessionId(),
      schemaVersion: SCHEMA_VERSION,
      platform: 'youtube',
      collectionMethod: 'user_guided_capture',
      capturedAt: nowIso,
      completedAt: null,
      durationMs: 0,
      video: {
        url: meta.url || '',
        videoId: meta.videoId || null,
        videoType: meta.videoType || 'unknown',
        title: meta.title || '',
        channelName: meta.channelName || '',
        channelUrl: meta.channelUrl || '',
        subscriberCountText: meta.subscriberCountText || '',
        viewCountText: meta.viewCountText || '',
        viewCount: typeof meta.viewCount === 'number' ? meta.viewCount : null,
        publishedDateText: meta.publishedDateText || '',
        likeCountText: meta.likeCountText || '',
        likeCount: typeof meta.likeCount === 'number' ? meta.likeCount : null,
        description: meta.description || '',
        thumbnailUrl: meta.thumbnailUrl || '',
        reportedCommentCountText: meta.reportedCommentCountText || '',
        reportedCommentCount: reportedTotal,
        commentSortOrder: meta.commentSortOrder || ''
      },
      chapters: Array.isArray(meta.chapters) ? meta.chapters : [],
      transcript: {
        available: false,
        language: '',
        source: '',
        segmentCount: 0,
        totalCharacters: 0,
        segments: []
      },
      coverage: {
        observedCommentsCount: 0,
        reportedTotalComments: reportedTotal,
        transcriptSegmentCount: 0,
        chaptersCount: 0,
        overviewScreenshotsCount: 0,
        commentScreenshotsCount: 0,
        totalScreenshotsCount: 0,
        commentsWithTimestampsCount: 0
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
    const chapters = Array.isArray(session.chapters) ? session.chapters : [];
    const video = session.video || {};
    const transcript = session.transcript || { segments: [] };
    const segments = Array.isArray(transcript.segments) ? transcript.segments : [];

    let totalCharacters = 0;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (seg && typeof seg.text === 'string') {
        totalCharacters += seg.text.length;
      }
    }
    transcript.segmentCount = segments.length;
    transcript.totalCharacters = totalCharacters;
    transcript.available = segments.length > 0;
    session.transcript = transcript;

    let overviewScreenshotsCount = 0;
    let commentScreenshotsCount = 0;
    for (let i = 0; i < captures.length; i++) {
      const cap = captures[i];
      if (!cap) continue;
      if (cap.stage === 'video_overview' || cap.stage === 'video_frame') {
        overviewScreenshotsCount += 1;
      } else if (cap.stage === 'comments_scroll' || cap.stage === 'manual') {
        commentScreenshotsCount += 1;
      }
    }

    let commentsWithTimestampsCount = 0;
    for (let i = 0; i < comments.length; i++) {
      const c = comments[i];
      if (c && Array.isArray(c.mentionedTimestamps) && c.mentionedTimestamps.length > 0) {
        commentsWithTimestampsCount += 1;
      }
    }

    const reportedTotalComments =
      typeof video.reportedCommentCount === 'number'
        ? video.reportedCommentCount
        : session.coverage && typeof session.coverage.reportedTotalComments === 'number'
          ? session.coverage.reportedTotalComments
          : null;

    session.coverage = {
      observedCommentsCount: comments.length,
      reportedTotalComments,
      transcriptSegmentCount: segments.length,
      chaptersCount: chapters.length,
      overviewScreenshotsCount,
      commentScreenshotsCount,
      totalScreenshotsCount: captures.length,
      commentsWithTimestampsCount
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
        isPinned: Boolean(comment.isPinned),
        isHeartedByCreator: Boolean(comment.isHeartedByCreator),
        text: comment.text || '',
        likeCountText: comment.likeCountText || '',
        likeCount: typeof comment.likeCount === 'number' ? comment.likeCount : null,
        postedAtText: comment.postedAtText || '',
        mentionedTimestamps: Array.isArray(comment.mentionedTimestamps)
          ? comment.mentionedTimestamps
          : [],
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
      platform: 'youtube',
      collectionMethod: safeSession.collectionMethod || 'user_guided_capture',
      capturedAt: safeSession.capturedAt,
      completedAt: safeSession.completedAt || null,
      durationMs: safeSession.durationMs || 0,
      video: safeSession.video || {},
      chapters: Array.isArray(safeSession.chapters) ? safeSession.chapters : [],
      transcript: safeSession.transcript || { available: false, segments: [] },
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
