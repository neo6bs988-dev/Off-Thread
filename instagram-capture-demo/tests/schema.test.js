const test = require('node:test');
const assert = require('node:assert/strict');
const schema = require('../src/shared/schema.js');

test('createSession and recomputeCoverage track post and comment metrics accurately', () => {
  const session = schema.createSession({
    url: 'https://www.instagram.com/p/ABC123/',
    shortcode: 'ABC123',
    postType: 'post',
    authorHandle: 'school_council',
    caption: '스마트폰 정책 토론',
    reportedCommentCount: 120,
    isCarousel: true
  });

  assert.equal(session.schemaVersion, schema.SCHEMA_VERSION);
  assert.equal(session.platform, 'instagram');
  assert.equal(session.collectionMethod, 'user_guided_capture');
  assert.equal(session.coverage.observedCommentsCount, 0);
  assert.equal(session.coverage.reportedTotalComments, 120);

  session.captures.push(
    {
      captureId: 'cap_1',
      stage: 'post_overview',
      capturedAt: '2026-12-28T07:00:00.000Z',
      note: '개요',
      visibleCommentKeys: [],
      dataUrl: 'data:image/jpeg;base64,AAA'
    },
    {
      captureId: 'cap_2',
      stage: 'post_slide',
      capturedAt: '2026-12-28T07:00:02.000Z',
      note: '슬라이드 2',
      slideIndex: 1,
      visibleCommentKeys: [],
      dataUrl: 'data:image/jpeg;base64,BBB'
    },
    {
      captureId: 'cap_3',
      stage: 'comments_scroll',
      capturedAt: '2026-12-28T07:00:05.000Z',
      note: '댓글 1',
      visibleCommentKeys: ['alice::찬성합니다', 'bob::반대합니다'],
      dataUrl: 'data:image/jpeg;base64,CCC'
    }
  );
  session.comments.push(
    {
      commentKey: 'alice::찬성합니다',
      observedOrder: 1,
      authorHandle: 'alice',
      isReply: false,
      text: '찬성합니다',
      likeCount: 5,
      likeCountText: '좋아요 5개',
      postedAtText: '2시간',
      postedAtIso: null,
      captureIds: ['cap_3'],
      firstSeenAt: '2026-12-28T07:00:05.000Z'
    },
    {
      commentKey: 'bob::반대합니다',
      observedOrder: 2,
      authorHandle: 'bob',
      isReply: false,
      text: '반대합니다',
      likeCount: 2,
      likeCountText: '좋아요 2개',
      postedAtText: '1시간',
      postedAtIso: null,
      captureIds: ['cap_3'],
      firstSeenAt: '2026-12-28T07:00:05.000Z'
    }
  );

  schema.recomputeCoverage(session);
  assert.equal(session.coverage.observedCommentsCount, 2);
  assert.equal(session.coverage.slidesCapturedCount, 2);
  assert.equal(session.coverage.commentScreenshotsCount, 1);
  assert.equal(session.coverage.totalScreenshotsCount, 3);
});

test('formatExportPayload supports full, lightweight, and anonymized exports', () => {
  const session = schema.createSession({
    url: 'https://www.instagram.com/p/XYZ789/',
    shortcode: 'XYZ789',
    postType: 'post',
    authorHandle: 'host_account',
    caption: '토론 주제',
    reportedCommentCount: 10
  });
  session.captures.push({
    captureId: 'cap_1',
    stage: 'comments_scroll',
    capturedAt: '2026-12-28T07:00:00.000Z',
    note: '댓글 캡처',
    visibleCommentKeys: ['alice::의견1', 'bob::의견2'],
    dataUrl: 'data:image/jpeg;base64,FULLIMAGE'
  });
  session.comments.push(
    {
      commentKey: 'alice::의견1',
      observedOrder: 1,
      authorHandle: 'alice',
      isReply: false,
      text: '의견1',
      likeCount: 3,
      likeCountText: '좋아요 3개',
      postedAtText: '10분',
      postedAtIso: null,
      captureIds: ['cap_1'],
      firstSeenAt: '2026-12-28T07:00:00.000Z'
    },
    {
      commentKey: 'bob::의견2',
      observedOrder: 2,
      authorHandle: 'bob',
      isReply: true,
      text: '의견2',
      likeCount: 1,
      likeCountText: '좋아요 1개',
      postedAtText: '5분',
      postedAtIso: null,
      captureIds: ['cap_1'],
      firstSeenAt: '2026-12-28T07:00:00.000Z'
    }
  );

  // Full export preserves screenshot dataUrl and real handles
  const full = schema.formatExportPayload(session, {
    includeScreenshots: true,
    anonymizeAuthors: false
  });
  assert.equal(full.exportMetadata.includeScreenshots, true);
  assert.equal(full.exportMetadata.anonymized, false);
  assert.equal(full.captures[0].dataUrl, 'data:image/jpeg;base64,FULLIMAGE');
  assert.equal(full.comments[0].authorHandle, 'alice');

  // Lightweight anonymized export strips dataUrl and replaces handles consistently
  const lightAnon = schema.formatExportPayload(session, {
    includeScreenshots: false,
    anonymizeAuthors: true
  });
  assert.equal(lightAnon.exportMetadata.includeScreenshots, false);
  assert.equal(lightAnon.exportMetadata.anonymized, true);
  assert.equal('dataUrl' in lightAnon.captures[0], false);
  assert.equal(lightAnon.post.authorHandle, 'participant_001');
  assert.equal(lightAnon.comments[0].authorHandle, 'participant_002');
  assert.equal(lightAnon.comments[1].authorHandle, 'participant_003');
  assert.deepEqual(lightAnon.captures[0].visibleCommentKeys, [
    'participant_002::의견1',
    'participant_003::의견2'
  ]);
  // Original session remains untouched
  assert.equal(session.comments[0].authorHandle, 'alice');
});
