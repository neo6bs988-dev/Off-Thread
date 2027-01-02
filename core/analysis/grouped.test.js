'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {grouped,seats}=require('./seats');
const {replay}=require('../../demo/lab/semantic');
const report=require('../../demo/lab/review-output.json');

test('same exact winners including repeated groups, permutations and ties',()=>{
  for(const n of [3,4,5,8,12,24]){
    for(const period of [1,3,7]){
      const y=Array.from({length:n},(_,i)=>[1,-1,null,0][i%period%4]);
      const tags=y.map((_,i)=>i%3===0?['x','y']:i%3===1?['y','x']:[]);
      const order=y.map((_,i)=>n-1-i);
      assert.deepEqual(grouped(y,order,tags).result,seats(y,order,tags));
    }
  }
});
test('independent resource caps and no silent downsampling',()=>{
  const run=n=>grouped(Array(n).fill(1),Array.from({length:n},(_,i)=>i),
    Array.from({length:n},(_,i)=>[...('1'+i.toString(2))].map((v,j)=>v+j)));
  assert.throws(()=>run(33));
  assert.throws(()=>run(1001));
  assert.throws(()=>seats(Array(25).fill(1),Array.from({length:25},(_,i)=>i),Array(25).fill(['a'])));
});
test('pinned replay, held vs empty, correction and provenance',()=>{
  const r=replay();
  assert.equal(r.fixed.held,true);
  assert.equal(r.contract.targetRevision,r.revision);
  assert.equal(r.contract.adjudication,null);
  assert.deepEqual(r.hybrid.chosen,['a','d','e']);
  assert.deepEqual(r.reply.chosen,['a','d','g']);
  assert.deepEqual(r.empty.chosen,['a','b','d']);
  assert.equal(r.rows[6].tags,null);
  assert.equal(r.rows[6].stance,null);
  assert.throws(()=>replay({...report,revision:'stale'}));
  assert.throws(()=>replay({...report,rows:report.rows.slice().reverse()}));
  assert.deepEqual(replay(),r);
});