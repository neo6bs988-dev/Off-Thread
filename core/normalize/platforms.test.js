'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {normalizeYouTube,normalizeInstagram,normalizeReddit,toReplay} = require('./observation');
const replay = require('../../demo/engine');
const platforms = {youtube:normalizeYouTube,instagram:normalizeInstagram,reddit:normalizeReddit};
const target = {id:'lunch',text:'Ban smartphone use during lunch'};
const texts = ['찬성 🌱','찬성 🌱','Yes, let us talk at lunch.',
  'I oppose the ban because my family may need to reach me.',
  'No preference.','I support this.','I disagree.','좋겠네…',
  'Keep phones available.','Which rule?','Yes.','I agree.'];
const categories = ['support','oppose','neutral','unresolved'];
const labels = [0,0,0,1,2,0,1,3,1,3,0,0];
const original = texts.map((_,i)=>i);
const reordered = [0,3,1,7,2,6,4,5,10,9,8,11];

function fixture(site,anonymous=false,order=original) {
  const schema = require('../../'+site+'-capture-demo/src/shared/schema');
  const session = schema.createSession({postId:'001',shortcode:'post01',reportedCommentCount:19});
  session.sessionId='0001';
  session.capturedAt='2026-01-02T00:00:00Z';
  session.captures=[{captureId:'cap_1',slideIndex:2}];
  session.comments=order.map((i,k)=>{
    const commentId = '00'+i;
    const authorHandle = 'synthetic'+i;
    return {authorHandle,commentId,commentKey:site==='reddit'?'t1_'+commentId:authorHandle+'::'+texts[i],
      text:texts[i],observedOrder:k+1,isReply:i===7,depth:i===7?1:0,
      parentId:i===7?'t1_000':'t3_001',score:i===0?-3:null,
      likeCount:i===0?0:null,captureIds:['cap_1']};
  });
  return schema.formatExportPayload(session,{includeScreenshots:false,anonymizeAuthors:anonymous});
}

function annotate(doc,order=original) {
  return {version:'ot-labels-1',discussionId:doc.discussionId,revision:doc.revision,
    targetId:target.id,targetText:target.text,entries:order.map((logical,i)=>({
      id:doc.comments[i].id,stance:categories[labels[logical]],spans:[],
      uncertaintyReason:labels[logical]===3?'missing context':null
    })).reverse()};
}
function analyze(doc,order=original) {
  return replay.session(toReplay(doc,target,annotate(doc,order))).predict(9);
}
function verifySeries(ids,series) {
  assert.equal(series.length,12);
  const counts=[0,0,0,0];
  ids.forEach((id,i)=>{
    counts[labels[id]]++;
    const distance=counts.reduce((sum,n,c)=>sum+Math.max(0,n/(i+1)-[6,3,1,2][c]/12),0);
    assert.ok(Math.abs(distance-series[i])<1e-12);
  });
  assert.deepEqual(counts,[6,3,1,2]);
  assert.equal(series.at(-1),0);
}
for(const [site,normalize] of Object.entries(platforms)) {
  test(site+' formatter, logical order, independent prefix distances and aliasing',()=>{
    for(const anonymous of [false,true]) {
      const raw=fixture(site,anonymous);
      const doc=normalize(raw,'synthetic');
      assert.equal(doc.completeness,'partial');
      assert.deepEqual(doc.comments.map(c=>c.text),texts);
      assert.equal(new Set(doc.comments.map(c=>c.id)).size,12);
      const r=analyze(doc);
      assert.deepEqual(r.counts,{support:6,oppose:3,neutral:1,unresolved:2});
      assert.deepEqual([r.totalCount,r.classifiableCount,r.supportAll,r.supportResolved],[12,10,.5,.6]);
      assert.deepEqual(r.supportBounds,{lower:.5,upper:8/12});
      assert.deepEqual([r.originalTvd[2],r.greedyTvd[2]],[.5,.25]);
      const positions=new Map(doc.comments.map(c=>[c.id,c.originalIndex]));
      assert.deepEqual(r.greedyIds.map(id=>positions.get(id)),reordered);
      verifySeries(original,r.originalTvd);
      verifySeries(reordered,r.greedyTvd);
      const old=annotate(doc);
      raw.comments[0][site==='reddit'?'score':'likeCount']=7;
      const changed=normalize(raw,'synthetic');
      assert.throws(()=>toReplay(changed,target,old),/revision/);
      assert.deepEqual(analyze(changed),r);
    }
  });
}

test('Instagram slide context is separate and nested data cannot be replaced',()=>{
  const doc=normalizeInstagram(fixture('instagram'));
  assert.equal(doc.shortcode,'post01');
  assert.equal(doc.slides[0].slideIndex,2);
  assert.equal(doc.comments[7].parentStatus,'missing');
  assert.equal(doc.comments[0].likeCount,0);
  assert.equal(doc.comments[1].likeCount,null);
  assert.throws(()=>{doc.slides[0].slideIndex=3;},TypeError);
  assert.throws(()=>doc.comments[0].captureIds.push('x'),TypeError);
  assert.throws(()=>toReplay(Object.freeze(structuredClone(doc)),target,annotate(doc)),/observation/);
  const a=annotate(doc);
  a.entries.pop();
  assert.throws(()=>toReplay(doc,target,a),/entries/);
  const order=[3,1,2,0,...original.slice(4)];
  const moved=normalizeInstagram(fixture('instagram',false,order));
  const r=analyze(moved,order);
  assert.deepEqual(r.counts,analyze(doc).counts);
  assert.equal(r.originalTvd[2],.25);
});

test('Reddit roots, forward references, signed scores and unavailable rows',()=>{
  const raw=fixture('reddit');
  raw.comments[0].commentId='t1_000';
  const doc=normalizeReddit(raw);
  assert.equal(doc.comments[0].sourceId,'000');
  assert.equal(doc.comments[0].parentStatus,'post');
  assert.equal(doc.comments[7].parentId,doc.comments[0].id);
  assert.equal(doc.comments[7].depth,1);
  assert.equal(doc.comments[0].score,-3);
  assert.equal(doc.comments[1].score,null);
  raw.comments[7].parentId='t1_0011';
  assert.equal(normalizeReddit(raw).comments[7].parentId,doc.comments[11].id);
  raw.comments[7].parentId='t1_absent';
  assert.equal(normalizeReddit(raw).comments[7].parentStatus,'missing');
  raw.comments[0].isDeleted=true;
  raw.comments[0].text='[removed]';
  const unavailable=normalizeReddit(raw);
  assert.equal(unavailable.comments[0].isDeleted,true);
  assert.throws(()=>analyze(unavailable),/unavailable/);
});

test('reject foreign roots, duplicate IDs, malformed parents and cycles',()=>{
  for (const change of [
    c=>c[1].parentId='t3_foreign',c=>c[0].parentId='t1_000',
    c=>c[0].parentId='t1_007',c=>c[1].parentId='000',
    c=>c[2].commentId='000',c=>c[0].discussionId='another'
  ]) {
    const raw=fixture('reddit');
    change(raw.comments);
    assert.throws(()=>normalizeReddit(raw),TypeError);
  }
});

test('bounded input, Unicode offsets and private diagnostics',()=>{
  const raw=fixture('instagram');
  const doc=normalizeInstagram(raw);
  const a=annotate(doc);
  const entry=a.entries.at(-1);
  entry.spans=[{start:3,end:5,quote:'🌱'}];
  assert.deepEqual(toReplay(doc,target,a).comments[0].evidence,['🌱']);
  entry.spans=[{start:3,end:4,quote:'🌱'[0]}];
  assert.throws(()=>toReplay(doc,target,a),/span/);
  entry.spans=Array(33).fill({start:0,end:2,quote:'찬성'});
  assert.throws(()=>toReplay(doc,target,a),/spans/);
  raw.comments[0].text='private'.repeat(5000);
  assert.throws(()=>normalizeInstagram(raw),{message:'Invalid text at index 0'});
  raw.comments=new Array(10001);
  assert.throws(()=>normalizeInstagram(raw),/comments/);
});
