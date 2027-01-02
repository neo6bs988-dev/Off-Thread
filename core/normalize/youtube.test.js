'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const schema = require('../../youtube-capture-demo/src/shared/schema');
const {normalizeYouTube, toReplay} = require('./youtube');
const replay = require('../../demo/engine');

// Fixed source and independent judgements in docs/FIRST_INTEGRATION.md order.
const texts = [
  '  찬성 🌱  ', '  찬성 🌱  ', 'Yes, let us talk at lunch.',
  'I oppose the ban because my family may need to reach me.',
  'I have no preference.', 'I welcome a break.', 'I disagree.',
  '좋겠네…', 'Keep phones available.', 'Which rule?', 'Yes.', 'I agree.'
];
const target = {id:'lunch', text:'Ban smartphone use during lunch'};
function source(anonymizeAuthors = false) {
  const data = schema.createSession({videoId:'001',reportedCommentCount:19});
  data.sessionId = '0007';
  data.capturedAt = '2026-01-01T00:00:00.000Z';
  data.comments = texts.map((text,i)=>({
    commentKey:'synthetic'+i+'::'+text.trim(), text, authorHandle:'synthetic'+i,
    observedOrder:i+1, isReply:i===7, likeCount:i ? null : 0
  }));
  data.comments[0].captureIds = ['a','b'];
  data.comments[0].firstSeenAt = '2026-01-01T00:00:01Z';
  data.captures = ['a','b'].map(captureId=>({captureId,visibleCommentKeys:[data.comments[0].commentKey]}));
  return schema.formatExportPayload(data,{anonymizeAuthors,includeScreenshots:false});
}
function labels(doc) {
  return {version:'ot-labels-1', discussionId:'youtube:0007', revision:doc.revision,
    targetId:'lunch', targetText:target.text,
    entries:['support','support','support','oppose','neutral','support','oppose',
      'unresolved','oppose','unresolved','support','support'].map((stance,i)=>({
      id:'youtube:0007:'+ (i+1), stance,
      uncertaintyReason:stance==='unresolved'?'missing context':null,
      spans:i===0?[{start:2,end:4,quote:'찬성'}]:[]
    }))};
}

test('actual synthetic formatter to preview and deterministic replay',()=>{
  const raw = source();
  const before = structuredClone(raw);
  const doc = normalizeYouTube(raw,'synthetic');
  assert.deepEqual(doc,normalizeYouTube(raw,'synthetic'));
  assert.deepEqual(doc.comments[0].captureIds,['a','b']);
  assert.equal(doc.comments[0].firstSeenAt,'2026-01-01T00:00:01Z');
  assert.deepEqual(raw,before);
  assert.equal(doc.completeness,'partial');
  assert.equal(doc.comments[7].parentStatus,'missing');
  assert.equal(doc.comments[0].likeCount,0);
  assert.equal(doc.comments[1].likeCount,null);
  assert.equal(JSON.stringify(doc).includes('synthetic0'),false);
  const annotations = labels(doc);
  annotations.entries.reverse();
  annotations.entries[0].text = 'replacement';
  const batch = toReplay(doc,target,annotations);
  assert.deepEqual(batch.comments.map(c=>c.text),texts);
  assert.deepEqual(batch.comments[0].evidence,['찬성']);
  assert.equal(new Set(batch.comments.map(c=>c.id)).size,12);
  assert.deepEqual(replay.convert(batch).items.map(c=>c.stance),[1,1,1,-1,0,1,-1,null,-1,null,1,1]);
  const trial = replay.session(batch);
  assert.equal(trial.preview.items.length,3);
  const r = trial.predict(9);
  assert.deepEqual([r.totalCount,r.classifiableCount,r.supportResolved,r.supportAll],[12,10,.6,.5]);
  assert.deepEqual(r.supportBounds,{lower:.5,upper:8/12});
  assert.deepEqual([r.originalTvd[2],r.greedyTvd[2],r.originalTvd.at(-1),r.greedyTvd.at(-1)],[.5,.25,0,0]);
});

test('reject conflicting membership, broken order, missing keys and duplicate captures',()=>{
  for(const change of [
    x=>x.schemaVersion='bad', x=>x.platform='reddit', x=>x.exportMetadata.sourceSessionId='different',
    x=>x.comments[0].text=' ', x=>delete x.comments[0].commentKey,
    x=>x.comments[1].commentKey=x.comments[0].commentKey, x=>x.comments.reverse(),
    x=>x.comments[0].observedOrder=0, x=>x.comments[0].parentId='foreign',
    x=>x.comments[0].captureIds=['missing'], x=>x.comments[0].sessionId='foreign',
    x=>x.comments[0].firstSeenAt='invalid', x=>x.comments[0].likeCount=-1,
    x=>x.captures.push(x.captures[0]), x=>x.coverage.observedCommentsCount=0
  ]) {
    const raw = source();
    change(raw);
    assert.throws(()=>normalizeYouTube(raw),TypeError);
  }
});

test('reject stale or incomplete judgements and malformed evidence',()=>{
  const doc = normalizeYouTube(source());
  for(const change of [
    x=>x.version='unknown', x=>x.targetId='other', x=>x.targetText='other',
    x=>x.discussionId='other', x=>x.entries.pop(), x=>x.entries[0].stance='unknown',
    x=>x.entries[0].targetId='foreign', x=>x.entries[0].discussionId='foreign',
    x=>x.entries[0].id=x.entries[1].id, x=>x.entries[0].id='youtube:008:1',
    x=>delete x.entries[7].uncertaintyReason, x=>x.entries[0].spans[0].quote='different',
    x=>x.entries[0].spans[0].start=-1, x=>x.entries[0].spans[0].end=100
  ]) {
    const a = labels(doc);
    change(a);
    assert.throws(()=>toReplay(doc,target,a),TypeError);
  }
  assert.throws(()=>toReplay(doc,null,labels(doc)),TypeError);
  const raw = source();
  raw.comments[1].text='changed';
  assert.throws(()=>toReplay(normalizeYouTube(raw),target,labels(doc)),/revision/);
  assert.throws(()=>toReplay(normalizeYouTube(source(true)),target,labels(doc)),/revision/);
});

test('unknown coverage stays unknown, including empty input',()=>{
  const raw = source();
  delete raw.coverage;
  delete raw.comments[0].likeCount;
  const doc = normalizeYouTube(raw);
  assert.equal(doc.completeness,'unknown');
  assert.equal(doc.comments[0].likeCount,null);
  raw.comments=[];
  raw.captures=[];
  assert.equal(normalizeYouTube(raw).comments.length,0);
});
