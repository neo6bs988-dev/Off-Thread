'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {compare,sample,shared}=require('./dependence');
const {uncertainty}=require('./uncertainty');
const meta={target:'vote',revision:'r1'};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
const input={...meta,y:[1,1,1]};
const batch={...meta,source:'synthetic',entries:[.8,.6,.6].map((p,index)=>({index,p:[p,1-p,0]}))};
const args=[input,batch,[1,0,2],1];

test('equal marginals reverse expected gain under dependence',()=>{
  const r=compare(...args,[1,2]);
  // At depth one the gain is (match(1,2)-match(0,2))/3.
  near(r.independent.gain,(.52-.56)/3);
  near(r.tagged.gain,(1-.56)/3);
  near(r.all.gain,(1-.8)/3);
  near(shared(...args,[0,2]).gain,(.52-.8)/3);
  assert.equal(r.verdict,'abstain');
  for(const s of [r.independent,r.tagged,r.all]) near(s.originalWins+s.alternativeWins+s.tie,1);
});

test('fixed abstentions, uncertain groups and seeded estimates',()=>{
  const y=[1,0,-1,null,1,0,-1,1,-1,null,0,1];
  const entries=y.flatMap((v,index)=>v===null?[]:[{index,p:[1,-1,0].map(c=>v===c ? .8 : .1)}]);
  const a=[{...meta,y},{...batch,entries},y.map((_,i)=>11-i),3];
  const saved=structuredClone(a);
  for(const g of [[],[0,1,2],entries.map(e=>e.index)]){
    const exact=shared(...a,g), estimate=sample(...a,g);
    assert.deepEqual(estimate,sample(...a,g));
    for(const field of ['original','alternative','tie','originalWins','alternativeWins','gain'])
      assert.ok(Math.abs(exact[field]-estimate[field])<=(field==='gain'?estimate.gainWidth:estimate.width));
  }
  assert.deepEqual(saved,a);
  near(uncertainty(...a).gain,shared(...a,[]).gain);
  near(shared(...a.slice(0,3),12,[0,1]).tie,1);
});

test('budgets, sparse groups, revision and abstention membership fail closed',()=>{
  for(const g of [[0,0],Array(1),[3]]) assert.throws(()=>sample(...args,g));
  assert.throws(()=>sample(...args,[],1,8193));
  assert.throws(()=>sample(input,{...batch,revision:'stale'},[1,0,2],1));
  assert.throws(()=>sample({...input,y:Array(301).fill(null)},batch,[],1));
  assert.throws(()=>shared({...input,y:[1,1,null]},{...batch,entries:batch.entries.slice(0,2)},[0,1,2],1,[2]));
});

test('larger discussions agree with independent two-world direct counts',()=>{
  for(const n of [12,25,50,100,300]){
    const y=Array.from({length:n},(_,i)=>i%2?1:-1);
    const entries=y.map((v,index)=>({index,p:index===0?[.25,.75,0]:v===1?[1,0,0]:[0,1,0]}));
    const order=y.map((_,i)=>n-1-i);
    const s=sample({...meta,y},{...batch,entries},order,3);
    function delta(first){
      const labels=y.with(0,first);
      const share=a=>a.filter(x=>x===1).length/a.length;
      const distance=a=>Math.abs(share(a)-share(labels));
      return distance(labels.slice(0,3))-distance(labels.slice(-3));
    }
    assert.ok(Math.abs(s.gain-(.25*delta(1)+.75*delta(-1)))<=s.gainWidth);
  }
});
