const test = require('node:test');
const assert = require('node:assert/strict');
const schema = require('../src/shared/schema.js');

test('createSession and recomputeCoverage calculate depth, replies, and capture counts', () => {
  const session = schema.createSession({
    url: 'https://www.reddit.com/r/korea/comments/1abc23/test/',
    postId: '1abc23',
    subreddit: 'korea',
    title: '정책 토론',
    authorHandle: 'op_user',
    reportedCommentCount: 50,
    upvoteRatio: 0.85,
    score: 210
  });

  session.captures.push(
    { captureId: 'cap_1', stage: 'post_overview', capturedAt: '2026-12-28T09:00:00Z', dataUrl: 'data:image/jpeg;base64,AAA' },
    { captureId: 'cap_2', stage: 'comments_scroll', capturedAt: '2026-12-28T09:00:05Z', visibleCommentKeys: ['t1_c1', 't1_c2'], dataUrl: 'data:image/jpeg;base64,BBB' }
  );
  session.comments.push(
    { commentId: 'c1', commentKey: 't1_c1', parentId: 't3_1abc23', depth: 0, observedOrder: 1, authorHandle: 'alice', text: '찬성', score: 10, captureIds: ['cap_2'] },
    { commentId: 'c2', commentKey: 't1_c2', parentId: 't1_c1', depth: 1, observedOrder: 2, authorHandle: 'op_user', isOp: true, text: '감사합니다', score: 4, captureIds: ['cap_2'] },
    { commentId: 'c3', commentKey: 't1_c3', parentId: 't1_c2', depth: 2, observedOrder: 3, authorHandle: 'bob', text: '저도 동의', score: 2, captureIds: [] }
  );

  schema.recomputeCoverage(session);
  assert.equal(session.schemaVersion, 'offthread-reddit-capture-v1');
  assert.equal(session.coverage.observedCommentsCount, 3);
  assert.equal(session.coverage.reportedTotalComments, 50);
  assert.equal(session.coverage.topLevelCommentsCount, 1);
  assert.equal(session.coverage.replyCommentsCount, 2);
  assert.equal(session.coverage.maxDepthObserved, 2);
  assert.equal(session.coverage.overviewScreenshotsCount, 1);
  assert.equal(session.coverage.commentScreenshotsCount, 1);
  assert.equal(session.coverage.totalScreenshotsCount, 2);
});

test('formatExportPayload supports full, lightweight, and anonymized Reddit exports', () => {
  const session = schema.createSession({
    url: 'https://www.reddit.com/r/korea/comments/1abc23/test/',
    postId: '1abc23',
    subreddit: 'korea',
    title: '테스트 글',
    authorHandle: 'op_user'
  });
  session.captures.push({
    captureId: 'cap_1',
    stage: 'comments_scroll',
    capturedAt: '2026-12-28T09:00:00Z',
    visibleCommentKeys: ['t1_c1', 'bob::의견'],
    dataUrl: 'data:image/jpeg;base64,FULL'
  });
  session.comments.push(
    { commentId: 'c1', commentKey: 't1_c1', parentId: 't3_1abc23', depth: 0, observedOrder: 1, authorHandle: 'alice', text: '첫 의견', score: 7, captureIds: ['cap_1'] },
    { commentId: '', commentKey: 'bob::의견', parentId: '', depth: 1, observedOrder: 2, authorHandle: 'bob', text: '의견', score: -2, captureIds: ['cap_1'] }
  );

  const full = schema.formatExportPayload(session, { includeScreenshots: true, anonymizeAuthors: false });
  assert.equal(full.captures[0].dataUrl, 'data:image/jpeg;base64,FULL');
  assert.equal(full.post.authorHandle, 'op_user');
  assert.equal(full.comments[0].authorHandle, 'alice');

  const lightAnon = schema.formatExportPayload(session, { includeScreenshots: false, anonymizeAuthors: true });
  assert.equal('dataUrl' in lightAnon.captures[0], false);
  assert.equal(lightAnon.post.authorHandle, 'participant_001');
  assert.equal(lightAnon.comments[0].authorHandle, 'participant_002');
  assert.equal(lightAnon.comments[1].authorHandle, 'participant_003');
  assert.deepEqual(lightAnon.captures[0].visibleCommentKeys, ['t1_c1', 'participant_003::의견']);
  assert.equal(session.post.authorHandle, 'op_user');
  assert.equal(session.comments[0].authorHandle, 'alice');
});
