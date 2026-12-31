'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {snapshot,reportIds} = require('./snapshot');
const fixture = require('./fixture');

test('same six roots, independent topic and stance counts, one prediction',()=>{
  const {doc,target,labels} = fixture();
  const before = structuredClone(labels);
  const view = snapshot(doc,target,labels);
  const topic = {revision:view.revision,prompt:'Bus?',version:'demo',ids:view.rows.slice(3,5).map(r=>r.id)};
  const session = view.exercise(topic);
  assert.deepEqual(session.preview,{prompt:'Bus?',first:['lunch price','lunch menu','lunch costs'],n:6});
  assert.throws(()=>session.predict(NaN));
  topic.ids.length=0;
  const result = session.predict(50);
  assert.throws(()=>session.predict(50));
  assert.equal(result.excluded,1);
  assert.equal(result.topic.first,0);
  assert.equal(result.topic.share,2/6);
  assert.equal(result.stance.counts.support,3);
  assert.equal(result.stance.original,.5);
  assert.deepEqual(result.stance.y,[1,1,1,-1,0,null]);
  assert.deepEqual(labels,before);
  assert.ok(!JSON.stringify(result).includes('youtube'));
});

test('reject stale target, annotation, topic and foreign or duplicate IDs',()=>{
  const {doc,target,labels} = fixture();
  const view = snapshot(doc,target,labels);
  const id = view.rows[0].id;
  const t = {revision:view.revision,prompt:'Bus?',version:'demo',ids:[id]};
  for (const ids of [[id,id],[doc.comments[1].id],['unknown'],[],[1]])
    assert.throws(()=>view.exercise({...t,ids}),TypeError);
  assert.throws(()=>snapshot(doc,{...target,text:'changed'},labels));
  assert.throws(()=>snapshot(doc,target,{...labels,revision:'old'}));
  labels.entries[0].stance='neutral';
  assert.throws(()=>snapshot(doc,target,labels).exercise(t));
});

test('E5 offsets cannot be interpreted as observed positions',()=>{
  const {doc,target,labels} = fixture();
  const view = snapshot(doc,target,labels);
  const report = {revision:view.revision,rows:view.rows.map(r=>({id:r.id,pos:r.position,text:r.text}))};
  assert.deepEqual(reportIds(view,report,[3,4]),[doc.comments[4].id,doc.comments[5].id]);
  for (const members of [[3,3],[-1],[6],[.5]]) assert.throws(()=>reportIds(view,report,members));
  report.rows.reverse();
  assert.throws(()=>reportIds(view,report,[0]));
});
