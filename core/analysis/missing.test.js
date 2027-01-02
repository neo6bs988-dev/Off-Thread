'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {bounds}=require('./missing');
const {seats,swap}=require('./seats');
const {replay}=require('../../demo/lab/semantic');
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-12);

test('independent exhaustive interval and one-step worst width',()=>{
  function oracle(v,alt){
    const i=v.indexOf(null);
    if(i>=0) return [0,1].flatMap(x=>oracle(v.with(i,x),alt));
    const mean=v.reduce((a,b)=>a+b)/v.length;
    const gap=a=>Math.abs(a.reduce((s,j)=>s+v[j],0)/3-mean);
    return [gap([0,1,2])-gap(alt)];
  }
  for(let m=0;m<243;m++){
    const v=Array.from({length:5},(_,i)=>[0,1,null][Math.floor(m/3**i)%3]);
    for(const a of [[0,1,2],[0,3,4],[1,2,4]]){
      const r=bounds(v,a),truth=oracle(v,a);
      close(r.gain[0],Math.min(...truth));
      close(r.gain[1],Math.max(...truth));
      if(r.next!==null){
        const cost=i=>Math.max(...[0,1].map(x=>{
          const t=oracle(v.with(i,x),a);
          return Math.max(...t)-Math.min(...t);
        }));
        close(cost(r.next),Math.min(...r.unknown.map(cost)));
        close(cost(r.next),r.worst);
      }
    }
  }
});
test('unknown is not absent, caps and identity',()=>{
  const limits=replay().limits;
  assert.equal(limits['??'].decision,'defer');
  assert.equal(limits['??'].next,2);
  assert.equal(limits['01'].decision,'tie');
  assert.equal(limits['00'].decision,'alternative');
  for(const v of [[0,,1],[1,2,0],Array(13).fill(null)]) assert.throws(()=>bounds(v,[0,1,2]));
  assert.throws(()=>bounds([1,0,1],[0,0,2]));
});
test('bounded search never worsens initial priority tuple',()=>{
  for(let n=4;n<=24;n++){
    const y=Array.from({length:n},(_,i)=>[null,1,0,-1][i%4]);
    const o=y.map((_,i)=>n-1-i),tags=o.map(i=>[String(i%7)]);
    const {choice,states,approximate}=swap(y,o,tags);
    const {greedy,stanceFirst}=seats(y,o,tags);
    const cmp=(a,b)=>a.stance-b.stance||a.topic-b.topic||a.missing-b.missing||a.shared-b.shared;
    assert.ok(approximate && states<=1+9*(n-3));
    assert.ok(cmp(choice,greedy)<=0 && cmp(stanceFirst,choice)<=0);
  }
});