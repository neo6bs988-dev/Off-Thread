const test = require('node:test');
const assert = require('node:assert/strict');
const schema = require('../src/shared/schema.js');

test('createSession and recomputeCoverage calculate transcript, chapter, and comment metrics', () => {
  const session = schema.createSession({
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    videoId: 'dQw4w9WgXcQ',
    videoType: 'watch',
    title: '스마트폰 정책 토론',
    channelName: '학생 토론 채널',
    reportedCommentCount: 350,
    commentSortOrder: '인기 댓글순',
    chapters: [{ startSeconds: 0, timestampText: '0:00', title: '인트로' }]
  });

  session.transcript = {
    available: true,
    language: '한국어',
    source: 'youtube_transcript_panel',
    segmentCount: 0,
    totalCharacters: 0,
    segments: [
      { index: 0, timestampText: '0:00', startSeconds: 0, text: '안녕하세요.' },
      { index: 1, timestampText: '3:42', startSeconds: 222, text: '점심시간 제한을 논의합니다.' }
    ]
  };
  session.captures.push(
    { captureId: 'cap_1', stage: 'video_overview', capturedAt: '2026-12-28T08:00:00Z', dataUrl: 'data:image/jpeg;base64,AAA' },
    { captureId: 'cap_2', stage: 'comments_scroll', capturedAt: '2026-12-28T08:00:10Z', visibleCommentKeys: ['alice::3:42 동의합니다'], dataUrl: 'data:image/jpeg;base64,BBB' }
  );
  session.comments.push(
    {
      commentKey: 'alice::3:42 동의합니다',
      observedOrder: 1,
      authorHandle: '@alice',
      isReply: false,
      isPinned: false,
      isHeartedByCreator: true,
      text: '3:42 동의합니다',
      likeCount: 12,
      likeCountText: '12',
      postedAtText: '2시간 전',
      mentionedTimestamps: [{ label: '3:42', seconds: 222 }],
      captureIds: ['cap_2'],
      firstSeenAt: '2026-12-28T08:00:10Z'
    },
    {
      commentKey: 'bob::반대입니다',
      observedOrder: 2,
      authorHandle: '@bob',
      isReply: true,
      isPinned: false,
      isHeartedByCreator: false,
      text: '반대입니다',
      likeCount: 3,
      likeCountText: '3',
      postedAtText: '1시간 전',
      mentionedTimestamps: [],
      captureIds: ['cap_2'],
      firstSeenAt: '2026-12-28T08:00:10Z'
    }
  );

  schema.recomputeCoverage(session);
  assert.equal(session.schemaVersion, 'offthread-yt-capture-v1');
  assert.equal(session.transcript.segmentCount, 2);
  assert.equal(session.transcript.totalCharacters, '안녕하세요.'.length + '점심시간 제한을 논의합니다.'.length);
  assert.equal(session.coverage.observedCommentsCount, 2);
  assert.equal(session.coverage.reportedTotalComments, 350);
  assert.equal(session.coverage.transcriptSegmentCount, 2);
  assert.equal(session.coverage.chaptersCount, 1);
  assert.equal(session.coverage.overviewScreenshotsCount, 1);
  assert.equal(session.coverage.commentScreenshotsCount, 1);
  assert.equal(session.coverage.totalScreenshotsCount, 2);
  assert.equal(session.coverage.commentsWithTimestampsCount, 1);
});

test('formatExportPayload supports full, lightweight, and anonymized YouTube exports', () => {
  const session = schema.createSession({
    url: 'https://www.youtube.com/watch?v=AbCdEf12345',
    videoId: 'AbCdEf12345',
    videoType: 'watch',
    title: '정책 토론',
    channelName: '공공 채널'
  });
  session.transcript = {
    available: true,
    language: '한국어',
    source: 'youtube_transcript_panel',
    segments: [{ index: 0, timestampText: '1:00', startSeconds: 60, text: '발언 내용' }]
  };
  session.captures.push({
    captureId: 'cap_1',
    stage: 'comments_scroll',
    capturedAt: '2026-12-28T08:00:00Z',
    visibleCommentKeys: ['@kim::1:00 공감합니다'],
    dataUrl: 'data:image/jpeg;base64,FULL'
  });
  session.comments.push({
    commentKey: '@kim::1:00 공감합니다',
    observedOrder: 1,
    authorHandle: '@kim',
    isReply: false,
    isPinned: true,
    isHeartedByCreator: false,
    text: '1:00 공감합니다',
    likeCount: 5,
    likeCountText: '5',
    postedAtText: '5분 전',
    mentionedTimestamps: [{ label: '1:00', seconds: 60 }],
    captureIds: ['cap_1'],
    firstSeenAt: '2026-12-28T08:00:00Z'
  });

  const full = schema.formatExportPayload(session, {
    includeScreenshots: true,
    anonymizeAuthors: false
  });
  assert.equal(full.captures[0].dataUrl, 'data:image/jpeg;base64,FULL');
  assert.equal(full.comments[0].authorHandle, '@kim');

  const lightAnon = schema.formatExportPayload(session, {
    includeScreenshots: false,
    anonymizeAuthors: true
  });
  assert.equal('dataUrl' in lightAnon.captures[0], false);
  assert.equal(lightAnon.comments[0].authorHandle, 'participant_001');
  assert.deepEqual(lightAnon.captures[0].visibleCommentKeys, ['participant_001::1:00 공감합니다']);
  assert.equal(lightAnon.transcript.segments[0].text, '발언 내용');
  assert.equal(lightAnon.video.channelName, '공공 채널');
  assert.equal(session.comments[0].authorHandle, '@kim');
});
