const test = require('node:test');
const assert = require('node:assert/strict');
const utils = require('../src/shared/extractor-utils.js');

test('parseYouTubeUrl handles watch, shorts, live, youtu.be, and unknown URLs', () => {
  assert.deepEqual(
    utils.parseYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'),
    { videoId: 'dQw4w9WgXcQ', videoType: 'watch' }
  );
  assert.deepEqual(
    utils.parseYouTubeUrl('https://www.youtube.com/shorts/AbCdEf12345'),
    { videoId: 'AbCdEf12345', videoType: 'shorts' }
  );
  assert.deepEqual(
    utils.parseYouTubeUrl('https://www.youtube.com/live/ZzYyXx98765?feature=share'),
    { videoId: 'ZzYyXx98765', videoType: 'watch' }
  );
  assert.deepEqual(
    utils.parseYouTubeUrl('https://youtu.be/AbCdEf12345?si=test'),
    { videoId: 'AbCdEf12345', videoType: 'watch' }
  );
  assert.deepEqual(
    utils.parseYouTubeUrl('https://www.youtube.com/results?search_query=offthread'),
    { videoId: null, videoType: 'unknown' }
  );
});

test('parseTimestampToSeconds and formatSecondsToTimestamp round-trip cleanly', () => {
  assert.equal(utils.parseTimestampToSeconds('0:00'), 0);
  assert.equal(utils.parseTimestampToSeconds('3:42'), 222);
  assert.equal(utils.parseTimestampToSeconds('1:05:12'), 3912);
  assert.equal(utils.parseTimestampToSeconds('1:75'), null);
  assert.equal(utils.parseTimestampToSeconds('invalid'), null);

  assert.equal(utils.formatSecondsToTimestamp(0), '0:00');
  assert.equal(utils.formatSecondsToTimestamp(222), '3:42');
  assert.equal(utils.formatSecondsToTimestamp(3912), '1:05:12');
});

test('extractTimestampsFromText extracts deduplicated Korean and English mentions', () => {
  const mentions = utils.extractTimestampsFromText(
    '3:42 발언은 좀 지나친 것 같아요. 다시 3:42 봐도 그렇고 1:02:10 부분도 인상적이네요 (0:45).'
  );
  assert.deepEqual(mentions, [
    { label: '3:42', seconds: 222 },
    { label: '1:02:10', seconds: 3730 },
    { label: '0:45', seconds: 45 }
  ]);
  assert.deepEqual(utils.extractTimestampsFromText('타임스탬프 없는 일반 댓글입니다.'), []);
});

test('findTranscriptContext returns segments inside window or nearest preceding segment', () => {
  const segments = [
    { index: 0, startSeconds: 10, timestampText: '0:10', text: '인트로 설명입니다.' },
    { index: 1, startSeconds: 120, timestampText: '2:00', text: '핵심 정책을 제안합니다.' },
    { index: 2, startSeconds: 220, timestampText: '3:40', text: '점심시간 제한은 논란이 있습니다.' },
    { index: 3, startSeconds: 228, timestampText: '3:48', text: '학생 연락권 보장도 중요합니다.' }
  ];

  // Within ±12s of 3:42 (222s)
  const hit = utils.findTranscriptContext(segments, 222, 12);
  assert.deepEqual(hit.map((s) => s.index), [2, 3]);

  // Outside window: falls back to nearest preceding segment
  const fallback = utils.findTranscriptContext(segments, 180, 10);
  assert.deepEqual(fallback.map((s) => s.index), [1]);

  assert.deepEqual(utils.findTranscriptContext([], 10, 10), []);
});

test('parseChaptersFromDescription parses sorted deduplicated chapters', () => {
  const desc = [
    '영상 소개 문구입니다.',
    '03:42 - 핵심 쟁점 정리',
    '0:00 인트로',
    '[1:05:10] 마무리 토론',
    '03:42 중복 시간 무시'
  ].join('\n');

  assert.deepEqual(utils.parseChaptersFromDescription(desc), [
    { startSeconds: 0, timestampText: '0:00', title: '인트로' },
    { startSeconds: 222, timestampText: '3:42', title: '핵심 쟁점 정리' },
    { startSeconds: 3910, timestampText: '1:05:10', title: '마무리 토론' }
  ]);
});

test('parseCountText handles Korean and English YouTube counters', () => {
  assert.equal(utils.parseCountText('댓글 1,240개'), 1240);
  assert.equal(utils.parseCountText('조회수 3.4만회'), 34000);
  assert.equal(utils.parseCountText('1.2천'), 1200);
  assert.equal(utils.parseCountText('12K'), 12000);
  assert.equal(utils.parseCountText('1.5M'), 1500000);
  assert.equal(utils.parseCountText('표시 없음'), null);
});

test('buildCommentKey, createAnonymizer, and scroll capture trigger work reliably', () => {
  assert.equal(utils.buildCommentKey('@MinSu', '  좋은  영상! '), 'minsu::좋은 영상!');

  const anon = utils.createAnonymizer();
  assert.equal(anon.getAlias('@alice'), 'participant_001');
  assert.equal(anon.getAlias('alice'), 'participant_001');
  assert.equal(anon.getAlias('@bob'), 'participant_002');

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
  assert.deepEqual(
    utils.shouldTriggerScrollCapture({
      accumulatedScrollPx: 30,
      viewportHeight: 500,
      pendingNewComments: 4,
      minComments: 4
    }),
    { trigger: true, reason: 'comments', threshold: 275 }
  );
});

test('decodeHtmlEntities decodes named and numeric entities', () => {
  assert.equal(
    utils.decodeHtmlEntities('A &amp; B &lt;3 &#39;hi&#39; &quot;ok&quot; &#xAC00; &#45208;'),
    'A & B <3 \'hi\' "ok" 가 나'
  );
});

test('selectPreferredCaptionTrack prioritizes Korean manual > Korean ASR > English manual > English ASR', () => {
  const enAsr = { languageCode: 'en', kind: 'asr', baseUrl: 'https://yt/en-asr' };
  const enMan = { languageCode: 'en', baseUrl: 'https://yt/en-man' };
  const koAsr = { languageCode: 'ko', kind: 'asr', baseUrl: 'https://yt/ko-asr' };
  const koMan = { languageCode: 'ko', baseUrl: 'https://yt/ko-man' };
  const jaMan = { languageCode: 'ja', baseUrl: 'https://yt/ja-man' };

  assert.equal(utils.selectPreferredCaptionTrack([jaMan, enAsr, enMan, koAsr, koMan]), koMan);
  assert.equal(utils.selectPreferredCaptionTrack([jaMan, enAsr, enMan, koAsr]), koAsr);
  assert.equal(utils.selectPreferredCaptionTrack([jaMan, enAsr, enMan]), enMan);
  assert.equal(utils.selectPreferredCaptionTrack([jaMan, enAsr]), enAsr);
  assert.equal(utils.selectPreferredCaptionTrack([jaMan]), jaMan);
  assert.equal(utils.selectPreferredCaptionTrack([]), null);
});

test('parseTimedTextJson3 parses cue events and skips empty newline events', () => {
  const json3 = {
    events: [
      { tStartMs: 0, segs: [{ utf8: '\n' }] },
      { tStartMs: 12000, segs: [{ utf8: '안녕하세요 ' }, { utf8: '반갑습니다.' }] },
      { tStartMs: 222500, segs: [{ utf8: '핵심 &amp; 쟁점 정리' }] }
    ]
  };
  assert.deepEqual(utils.parseTimedTextJson3(json3), [
    { index: 0, startSeconds: 12, timestampText: '0:12', text: '안녕하세요 반갑습니다.' },
    { index: 1, startSeconds: 222, timestampText: '3:42', text: '핵심 & 쟁점 정리' }
  ]);
});

test('parseTimedTextXml parses classic <text> and srv3 <p> formats', () => {
  const classicXml =
    '<?xml version="1.0"?><transcript><text start="5.2" dur="3.1">첫 번째 &amp; 문장</text><text start="65.9" dur="2.0">두 번째 &#39;발언&#39;</text></transcript>';
  assert.deepEqual(utils.parseTimedTextXml(classicXml), [
    { index: 0, startSeconds: 5, timestampText: '0:05', text: '첫 번째 & 문장' },
    { index: 1, startSeconds: 65, timestampText: '1:05', text: "두 번째 '발언'" }
  ]);

  const srv3Xml =
    '<timedtext><body><p t="3000" d="1500"><s>자동</s> <s>자막</s></p><p t="125000" d="1000">테스트 문장</p></body></timedtext>';
  assert.deepEqual(utils.parseTimedTextXml(srv3Xml), [
    { index: 0, startSeconds: 3, timestampText: '0:03', text: '자동 자막' },
    { index: 1, startSeconds: 125, timestampText: '2:05', text: '테스트 문장' }
  ]);
});

test('parseInnertubeTranscript extracts transcriptSegmentRenderer entries', () => {
  const payload = {
    actions: [
      {
        updateEngagementPanelAction: {
          content: {
            transcriptRenderer: {
              content: {
                transcriptSearchPanelRenderer: {
                  body: {
                    transcriptSegmentListRenderer: {
                      initialSegments: [
                        {
                          transcriptSegmentRenderer: {
                            startMs: '1000',
                            snippet: { runs: [{ text: '인트로 ' }, { text: '시작' }] }
                          }
                        },
                        {
                          transcriptSegmentRenderer: {
                            startMs: '222000',
                            snippet: { runs: [{ text: '쟁점 설명' }] }
                          }
                        }
                      ]
                    }
                  }
                }
              }
            }
          }
        }
      }
    ]
  };
  assert.deepEqual(utils.parseInnertubeTranscript(payload), [
    { index: 0, startSeconds: 1, timestampText: '0:01', text: '인트로 시작' },
    { index: 1, startSeconds: 222, timestampText: '3:42', text: '쟁점 설명' }
  ]);
});

test('parseTimedTextVtt parses WebVTT cues and strips inline tags and duplicates', () => {
  const vtt = [
    'WEBVTT',
    '',
    '00:00:36.120 --> 00:00:39.000',
    '<c>아이씨</c> <00:00:36.500>돌아보니까 안 비싼 게 없어 가지고',
    '',
    '00:00:39.000 --> 00:00:41.000',
    '아이씨 돌아보니까 안 비싼 게 없어 가지고',
    '',
    '01:02.500 --> 01:05.000',
    '유럽 &amp; 물가 이야기'
  ].join('\n');

  assert.deepEqual(utils.parseTimedTextVtt(vtt), [
    { index: 0, startSeconds: 36, timestampText: '0:36', text: '아이씨 돌아보니까 안 비싼 게 없어 가지고' },
    { index: 1, startSeconds: 62, timestampText: '1:02', text: '유럽 & 물가 이야기' }
  ]);
});

test('parseTimedTextAuto dispatches json3, xml, and vtt payloads accurately', () => {
  const fromJson3 = utils.parseTimedTextAuto(
    JSON.stringify({ events: [{ tStartMs: 5000, segs: [{ utf8: '테스트 JSON3' }] }] })
  );
  assert.deepEqual(fromJson3, [
    { index: 0, startSeconds: 5, timestampText: '0:05', text: '테스트 JSON3' }
  ]);

  const fromXml = utils.parseTimedTextAuto('<transcript><text start="10.0">테스트 XML</text></transcript>');
  assert.deepEqual(fromXml, [
    { index: 0, startSeconds: 10, timestampText: '0:10', text: '테스트 XML' }
  ]);

  const fromVtt = utils.parseTimedTextAuto('WEBVTT\n\n00:00:15.000 --> 00:00:18.000\n테스트 VTT');
  assert.deepEqual(fromVtt, [
    { index: 0, startSeconds: 15, timestampText: '0:15', text: '테스트 VTT' }
  ]);
});

test('parseInnertubeTranscript supports modern transcriptSegmentViewModel entries', () => {
  const payload = {
    initialSegments: [
      {
        transcriptSegmentViewModel: {
          timestampText: { content: '0:36' },
          transcriptText: { content: '돌아보니까 안 비싼 게 없어 가지고' }
        }
      }
    ]
  };
  assert.deepEqual(utils.parseInnertubeTranscript(payload), [
    { index: 0, startSeconds: 36, timestampText: '0:36', text: '돌아보니까 안 비싼 게 없어 가지고' }
  ]);
});
