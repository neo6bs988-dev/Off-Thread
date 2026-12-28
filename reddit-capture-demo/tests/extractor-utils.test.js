const test = require('node:test');
const assert = require('node:assert/strict');
const utils = require('../src/shared/extractor-utils.js');

test('parseRedditUrl handles www, old, redd.it, sort query, and subreddit feeds', () => {
  assert.deepEqual(
    utils.parseRedditUrl('https://www.reddit.com/r/korea/comments/1abc23/sample_post/?sort=controversial'),
    { subreddit: 'korea', postId: '1abc23', sortParam: 'controversial', isPostPage: true }
  );
  assert.deepEqual(
    utils.parseRedditUrl('https://old.reddit.com/r/AskReddit/comments/9xyz88/question/'),
    { subreddit: 'AskReddit', postId: '9xyz88', sortParam: null, isPostPage: true }
  );
  assert.deepEqual(
    utils.parseRedditUrl('https://redd.it/1abc23'),
    { subreddit: null, postId: '1abc23', sortParam: null, isPostPage: true }
  );
  assert.deepEqual(
    utils.parseRedditUrl('https://www.reddit.com/r/technology/'),
    { subreddit: 'technology', postId: null, sortParam: null, isPostPage: false }
  );
});

test('buildRedditJsonUrl creates same-origin .json URL with raw_json and sort', () => {
  assert.equal(
    utils.buildRedditJsonUrl('https://old.reddit.com/r/korea/comments/1abc23/title/'),
    'https://old.reddit.com/r/korea/comments/1abc23/.json?raw_json=1&limit=200'
  );
  assert.equal(
    utils.buildRedditJsonUrl('https://www.reddit.com/r/korea/comments/1abc23/title/', 'top'),
    'https://www.reddit.com/r/korea/comments/1abc23/.json?raw_json=1&limit=200&sort=top'
  );
  assert.equal(utils.buildRedditJsonUrl('https://www.reddit.com/r/korea/'), null);
});

test('parseCountText handles signed and abbreviated Reddit scores', () => {
  assert.equal(utils.parseCountText('-12'), -12);
  assert.equal(utils.parseCountText('42 points'), 42);
  assert.equal(utils.parseCountText('1.2k'), 1200);
  assert.equal(utils.parseCountText('-1.5K'), -1500);
  assert.equal(utils.parseCountText('1,230 comments'), 1230);
  assert.equal(utils.parseCountText('3.4만'), 34000);
  assert.equal(utils.parseCountText('Vote'), null);
});

test('parseRedditListingJson parses post, gallery, nested comments, and more stubs', () => {
  const sampleListing = [
    {
      data: {
        children: [
          {
            kind: 't3',
            data: {
              id: '1abc23',
              subreddit: 'korea',
              title: '주 4일제 도입 어떻게 생각하시나요?',
              author: 'op_user',
              link_flair_text: '토론',
              is_self: false,
              is_gallery: true,
              selftext: '본문 설명입니다.',
              domain: 'reddit.com',
              score: 420,
              upvote_ratio: 0.87,
              created_utc: 1700000000,
              num_comments: 35,
              permalink: '/r/korea/comments/1abc23/four_day_week/',
              gallery_data: { items: [{ media_id: 'm1' }, { media_id: 'm2' }] },
              media_metadata: {
                m1: { s: { u: 'https://preview.redd.it/a.jpg?auto=webp&amp;s=123' } },
                m2: { s: { u: 'https://preview.redd.it/b.jpg' } }
              }
            }
          }
        ]
      }
    },
    {
      data: {
        children: [
          {
            kind: 't1',
            data: {
              id: 'c1',
              parent_id: 't3_1abc23',
              depth: 0,
              author: 'alice',
              body: '생산성 면에서 찬성합니다.',
              score: 88,
              created_utc: 1700000500,
              is_submitter: false,
              distinguished: null,
              stickied: false,
              controversiality: 1,
              replies: {
                data: {
                  children: [
                    {
                      kind: 't1',
                      data: {
                        id: 'c2',
                        parent_id: 't1_c1',
                        depth: 1,
                        author: 'op_user',
                        body: '좋은 근거 감사합니다!',
                        score: 15,
                        created_utc: 1700000800,
                        is_submitter: true,
                        distinguished: null,
                        stickied: false,
                        controversiality: 0,
                        replies: ''
                      }
                    },
                    {
                      kind: 'more',
                      data: { count: 4 }
                    }
                  ]
                }
              }
            }
          },
          {
            kind: 't1',
            data: {
              id: 'c3',
              parent_id: 't3_1abc23',
              depth: 0,
              author: 'mod_user',
              body: '토론 규칙을 지켜 주세요.',
              score: 1,
              created_utc: 1700000100,
              is_submitter: false,
              distinguished: 'moderator',
              stickied: true,
              controversiality: 0,
              replies: ''
            }
          },
          {
            kind: 'more',
            data: { count: 12 }
          }
        ]
      }
    }
  ];

  const parsed = utils.parseRedditListingJson(sampleListing);
  assert.equal(parsed.post.subreddit, 'korea');
  assert.equal(parsed.post.flair, '토론');
  assert.equal(parsed.post.upvoteRatio, 0.87);
  assert.equal(parsed.post.postType, 'gallery');
  assert.deepEqual(parsed.post.galleryUrls, [
    'https://preview.redd.it/a.jpg?auto=webp&s=123',
    'https://preview.redd.it/b.jpg'
  ]);
  assert.equal(parsed.comments.length, 3);
  assert.equal(parsed.comments[0].commentKey, 't1_c1');
  assert.equal(parsed.comments[0].depth, 0);
  assert.equal(parsed.comments[0].controversiality, 1);
  assert.equal(parsed.comments[1].parentId, 't1_c1');
  assert.equal(parsed.comments[1].depth, 1);
  assert.equal(parsed.comments[1].isOp, true);
  assert.equal(parsed.comments[2].isModerator, true);
  assert.equal(parsed.comments[2].isStickied, true);
  assert.equal(parsed.moreStubsCount, 16);
});

test('buildCommentKey, createAnonymizer, and scroll capture trigger work reliably', () => {
  assert.equal(utils.buildCommentKey('alice', 'text', 't1_abc'), 't1_abc');
  assert.equal(utils.buildCommentKey('alice', 'text', 'abc'), 't1_abc');
  assert.equal(utils.buildCommentKey('u/Alice', '  hello  world '), 'alice::hello world');

  const anon = utils.createAnonymizer();
  assert.equal(anon.getAlias('u/alice'), 'participant_001');
  assert.equal(anon.getAlias('alice'), 'participant_001');
  assert.equal(anon.getAlias('bob'), 'participant_002');

  assert.equal(utils.computeScrollCaptureThreshold(500), 275);
  assert.deepEqual(
    utils.shouldTriggerScrollCapture({
      accumulatedScrollPx: 290,
      viewportHeight: 500,
      pendingNewComments: 0,
      minComments: 4
    }),
    { trigger: true, reason: 'scroll', threshold: 275 }
  );
});
