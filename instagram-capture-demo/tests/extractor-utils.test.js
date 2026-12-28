const test = require('node:test');
const assert = require('node:assert/strict');
const utils = require('../src/shared/extractor-utils.js');

test('parseInstagramUrl parses post, reel, reels, and unknown URLs', () => {
  assert.deepEqual(utils.parseInstagramUrl('https://www.instagram.com/p/C9abc123_-/'), {
    shortcode: 'C9abc123_-',
    postType: 'post'
  });
  assert.deepEqual(utils.parseInstagramUrl('https://www.instagram.com/reel/D1xyz/'), {
    shortcode: 'D1xyz',
    postType: 'reel'
  });
  assert.deepEqual(utils.parseInstagramUrl('https://www.instagram.com/someuser/reels/D2qrs/'), {
    shortcode: 'D2qrs',
    postType: 'reel'
  });
  assert.deepEqual(utils.parseInstagramUrl('https://www.instagram.com/explore/'), {
    shortcode: null,
    postType: 'unknown'
  });
});

test('normalizeText trims, collapses whitespace, and removes zero-width chars', () => {
  assert.equal(utils.normalizeText('  안녕\u200B   하세요\r\n반갑습니다\t'), '안녕 하세요 반갑습니다');
  assert.equal(utils.normalizeText(null), '');
});

test('parseCountText parses Korean and English counts', () => {
  assert.equal(utils.parseCountText('좋아요 12개'), 12);
  assert.equal(utils.parseCountText('1,234 likes'), 1234);
  assert.equal(utils.parseCountText('1.2천'), 1200);
  assert.equal(utils.parseCountText('3.4만'), 34000);
  assert.equal(utils.parseCountText('2.5K'), 2500);
  assert.equal(utils.parseCountText('1.1M'), 1100000);
  assert.equal(utils.parseCountText('좋아요 없음'), null);
});

test('isProfileHref returns handle for valid profiles and null for reserved routes', () => {
  assert.equal(utils.isProfileHref('/offthread.app/'), 'offthread.app');
  assert.equal(utils.isProfileHref('https://www.instagram.com/kim_minsu_2026/'), 'kim_minsu_2026');
  assert.equal(utils.isProfileHref('/p/'), null);
  assert.equal(utils.isProfileHref('/reel/'), null);
  assert.equal(utils.isProfileHref('/explore/'), null);
  assert.equal(utils.isProfileHref('/accounts/login/'), null);
  assert.equal(utils.isProfileHref('https://example.com/user/'), null);
});

test('isUiNoiseText filters Korean/English chrome and timestamps while keeping comments', () => {
  const noiseSamples = [
    '좋아요',
    '답글 달기',
    '답글 3개 모두 보기',
    '번역 보기',
    '수정됨',
    '작성자',
    '좋아요 42개',
    '2시간',
    '3일',
    '1주',
    '45분',
    '30초',
    '2h',
    '3d',
    '1w',
    '5m',
    '10s',
    'Reply',
    'See translation',
    'View all 12 replies',
    '1,200 likes',
    '방금 전',
    '•••'
  ];
  for (const s of noiseSamples) {
    assert.equal(utils.isUiNoiseText(s), true, `Expected noise: ${s}`);
  }

  const realComments = [
    '점심시간 금지에는 찬성하지만 가족 연락은 가능해야 한다고 봐요.',
    '좋아요 눌러달라는 글인 줄 알았는데 토론 주제네요!',
    'I strongly disagree with banning phones during lunch.'
  ];
  for (const c of realComments) {
    assert.equal(utils.isUiNoiseText(c), false, `Expected real comment: ${c}`);
  }
});

test('buildCommentKey normalizes author and text deterministically', () => {
  const k1 = utils.buildCommentKey('@UserOne', '  찬성  합니다! ');
  const k2 = utils.buildCommentKey('userone', '찬성 합니다!');
  assert.equal(k1, k2);
  assert.equal(k1, 'userone::찬성 합니다!');
});

test('isCaptionDuplicate detects exact and truncated captions by same author', () => {
  const caption = '학생회에서 점심시간 스마트폰 사용 제한 정책을 논의 중입니다. 여러분의 의견을 댓글로 남겨 주세요.';
  assert.equal(utils.isCaptionDuplicate('council', caption, 'council', caption), true);
  assert.equal(
    utils.isCaptionDuplicate(
      'council',
      '학생회에서 점심시간 스마트폰 사용 제한 정책을... 더 보기',
      'council',
      caption
    ),
    true
  );
  assert.equal(utils.isCaptionDuplicate('other_user', caption, 'council', caption), false);
  assert.equal(utils.isCaptionDuplicate('council', '추가 안내 댓글입니다.', 'council', caption), false);
});

test('createAnonymizer produces consistent per-handle aliases', () => {
  const anon = utils.createAnonymizer();
  assert.equal(anon.getAlias('alice'), 'participant_001');
  assert.equal(anon.getAlias('bob'), 'participant_002');
  assert.equal(anon.getAlias('@ALICE'), 'participant_001');
  assert.equal(anon.size(), 2);
});

test('computeScrollCaptureThreshold clamps viewport-scaled thresholds', () => {
  assert.equal(utils.computeScrollCaptureThreshold(200), 180);
  assert.equal(utils.computeScrollCaptureThreshold(500), 275);
  assert.equal(utils.computeScrollCaptureThreshold(1000), 340);
  assert.equal(utils.computeScrollCaptureThreshold(0), 330);
});

test('shouldTriggerScrollCapture triggers on accumulated scroll or new comments', () => {
  // Small tick does not trigger
  assert.deepEqual(
    utils.shouldTriggerScrollCapture({
      accumulatedScrollPx: 120,
      viewportHeight: 500,
      pendingNewComments: 1,
      minComments: 4
    }),
    { trigger: false, reason: null, threshold: 275 }
  );

  // Accumulated scroll triggers even when 0 DOM comments were extracted
  assert.deepEqual(
    utils.shouldTriggerScrollCapture({
      accumulatedScrollPx: 280,
      viewportHeight: 500,
      pendingNewComments: 0,
      minComments: 4
    }),
    { trigger: true, reason: 'scroll', threshold: 275 }
  );

  // Comment count triggers even without scroll delta
  assert.deepEqual(
    utils.shouldTriggerScrollCapture({
      accumulatedScrollPx: 40,
      viewportHeight: 500,
      pendingNewComments: 4,
      minComments: 4
    }),
    { trigger: true, reason: 'comments', threshold: 275 }
  );
});
