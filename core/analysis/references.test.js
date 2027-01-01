'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {compareReferences}=require('./references');
const {stability}=require('./stability');
const {reveal}=require('../../demo/lab/server');

const context={binding:'a'.repeat(64),target:'school'};
const panels=[[2,2,0,0],[3,1,0,0]].map((counts,i)=>({...context,
  source:i?'forum-B':'forum-A',schema:'synthetic-root-all-v1',counts,n:4}));
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-12);
function overlap(labels,p){
  return 1-[1,-1,0,null].reduce((s,c,i)=>s+Math.min(
    labels.filter(v=>v===c).length/labels.length,p.counts[i]/p.n),0);
}
test('independent overlap oracle, original lab TVD, opposite tradeoffs and ties',()=>{
  for(const [id,sign] of Object.entries({lunch:1,park:-1,bus:1,books:0})){
    const {references:r,y,order,original,frozen}=reveal(0,0,id);
    const first=y.slice(0,3), alt=order.slice(0,3).map(i=>y[i]);
    const obs={n:y.length,counts:r.all};
    close(original,overlap(first,obs));
    close(frozen,overlap(alt,obs));
    assert.equal(Math.sign(original-frozen),sign);
    for(const p of r.results){
      close(p.original,overlap(first,p));
      close(p.alternative,overlap(alt,p));
      close(p.observedGap,overlap(y,p));
    }
    assert.deepEqual(r.results.map(p=>p.direction),[sign===0?0:-sign,sign]);
    assert.equal(r.decision,'defer');
    const intact=structuredClone(r);
    r.results[0].counts[0]=0;
    assert.deepEqual(reveal(100,100,id).references,intact);
  }
});
test('more reasons can accompany worse stance coverage',()=>{
  const reasons=['cost','cost','time','time'];
  const order=[0,2,1,3], y=[1,-1,1,-1];
  assert.equal(new Set(reasons.slice(0,2)).size,1);
  assert.equal(new Set(order.slice(0,2).map(i=>reasons[i])).size,2);
  const s=stability(y,order,2,'resolved',0);
  assert.equal(s.original,0);
  assert.equal(s.frozen,.5);
  assert.equal(compareReferences(context,y,order,2,[panels[0],
    {...panels[1],n:5,counts:[3,2,0,0]}]).decision,'original');
});
test('reject mismatched contexts, invalid counts and sparse or duplicate order',()=>{
  const run=(p,order=[0,1])=>compareReferences(context,[null,0],order,1,[panels[0],p]);
  for(const change of [{target:'other'},{binding:'b'.repeat(64)},{n:5},{schema:'binary'},
    {source:'forum-A'},{counts:[4,,,0]},{counts:[5,-1,0,0]}])
    assert.throws(()=>run({...panels[1],...change}),TypeError);
  for(const o of [[0,0],[,1]]) assert.throws(()=>run(panels[1],o),TypeError);
});

test('conditioning on resolved comments can reverse a prefix comparison',()=>{
  const y=[null,-1,1,null,null], order=[0,3,2,1,4];
  const s=stability(y,order,3,'resolved',0);
  close(s.original,4/15);
  close(s.frozen,1/5);
  const resolved=a=>a.filter(x=>x!==null);
  const support=a=>a.filter(x=>x===1).length/resolved(a).length;
  const gap=a=>Math.abs(support(a)-support(y));
  close(gap(y.slice(0,3)),0);
  close(gap(order.slice(0,3).map(i=>y[i])),.5);
});
