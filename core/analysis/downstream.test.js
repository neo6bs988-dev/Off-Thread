'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {evaluate}=require('./downstream');

const manifest=[{group:'thread',split:'public-synthetic',revision:'r1'}];
const meta={target:'vote',revision:'r1'};
const labels=[1,1,-1,-1,0,0];
const batch={...meta,source:'synthetic',k:2,budget:1,order:[0,2,1,3,4,5],
  rows:labels.map((v,i)=>({id:String(i),p:[1,-1,0].map(c=>v===c ? .8 : .1)}))};
const ref=values=>({...meta,rows:values.map((label,i)=>({id:String(i),label}))});
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-12);

test('correct labels can still have calibration error',()=>{
  const r=evaluate(manifest,batch,ref(labels));
  assert.equal(r.macroF1,1);
  assert.equal(r.gainError,0);
  close(r.brier,.06);
  close(r.ece,.2);
  assert.equal(r.disagreement,false);
  assert.ok(r.perClass.every(c=>c.precision===1 && c.recall===1));
});

test('adverse synthetic case: correcting one item increases gain error',()=>{
  const gold=ref([-1,-1,1,1,1,-1]);
  const saved=structuredClone([batch,gold]);
  const r=evaluate(manifest,batch,gold);
  assert.equal(r.macroF1,0);
  close(r.originalError,1/6);
  close(r.alternativeError,1/3);
  close(r.gainError,1/6);
  close(r.reviewResults.find(x=>x.policy==='impact').reductionPerReview,-1/3);
  assert.deepEqual([batch,gold],saved);
  assert.ok(evaluate(manifest,batch,ref([1,-1,1,-1,0,0])).disagreement);
});

test('abstention, absent labels and zero budget are explicit',()=>{
  const rows=batch.rows.map(({id})=>({id,p:null}));
  const r=evaluate(manifest,{...batch,rows,budget:0},ref(labels));
  assert.deepEqual([r.coverage,r.brier,r.ece,r.macroF1],[0,null,null,0]);
  assert.ok(r.reviewResults.every(x=>x.reductionPerReview===null));
  const u=evaluate(manifest,batch,ref(labels.map(()=>null)));
  assert.equal(u.macroF1,null);
  assert.equal(u.resolvedCoverage,null);
});

test('reject split leaks, stale keys, row drift and malformed probabilities',()=>{
  const run=(m=manifest,b=batch,g=ref(labels))=>evaluate(m,b,g);
  for(const split of ['train','holdout','unknown']){
    assert.throws(()=>run([{...manifest[0],split}]));
    assert.throws(()=>run([...manifest,{...manifest[0],revision:'r2',split}]));
  }
  assert.throws(()=>run(undefined,batch,{...ref(labels),revision:'stale'}));
  assert.throws(()=>run(undefined,batch,{...meta,rows:ref(labels).rows.reverse()}));
  for(const p of [[1,1,0],[NaN,0,1],[-1,1,1],[],[1,0,'0']]){
    const b=structuredClone(batch);
    b.rows[0].p=p;
    assert.throws(()=>run(manifest,b));
  }
});
