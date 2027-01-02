'use strict';
const assert=require('node:assert/strict');
const {seats,grouped}=require('../../core/analysis/seats');
const {replay}=require('../../demo/lab/semantic');
const {reveal}=require('../../demo/lab/server');
const {performance}=require('node:perf_hooks');
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const labels=rows=>[...new Set(rows.flat())];
function metrics(gold,pred){
  const counts=labels([...gold,...pred]).map(t=>{
    const hits=a=>a.filter(r=>r.includes(t)).length;
    const tp=gold.filter((r,i)=>r.includes(t)&&pred[i].includes(t)).length;
    return [tp,hits(pred),hits(gold)];
  });
  const [tp,p,g]=[0,1,2].map(i=>counts.reduce((s,r)=>s+r[i],0));
  return {precision:p?tp/p:null,recall:tp/g,micro:2*tp/(p+g),
    macro:mean(counts.map(([a,b,c])=>2*a/(b+c)))};
}
function error(gold,prefix){
  return mean(labels(gold).map(t=>{
    const share=a=>a.filter(i=>gold[i].includes(t)).length/a.length;
    return Math.abs(share(prefix)-share(gold.map((_,i)=>i)));
  }));
}
const r=replay();
const gold={a:['school_phones.learning'],b:['school_phones.emergency'],c:[],
  d:['cost'],e:['cost'],f:['cost'],g:['school_phones.emergency']};
assert.equal(r.candidates[0].title,'keys / lockers / locks');
for(const mode of ['fixed','hybrid']){
  const ids=Object.keys(gold);
  const pred=ids.map(id=>{
    const row=r.rows.find(x=>x.id===id);
    return (mode==='fixed'?row.fixed:row.tags??[]).map(t=>t==='candidate.1'?'cost':t);
  });
  const pool=r[mode].ids;
  console.log(mode,pool.length,r.rows.length,metrics(Object.values(gold),pred),
    r[mode].held?'held':error(pool.map(id=>gold[id]),r[mode].chosen.map(id=>pool.indexOf(id))));
}
const c=require('../../demo/lab/cases').find(x=>x.id==='bus');
const tags=require('../../demo/lab/reasons')(c);
const {y,order}=reveal(0,0,'bus');
const baseline=seats(y,order,tags).stanceFirst;
function evaluate(rows){
  const {prefix,stance,missing}=seats(y,order,rows).stanceFirst;
  return {prefix,stance,missing,f1:metrics(tags,rows).micro,regret:error(tags,prefix)-baseline.topic};
}
const edits=tags.flatMap((row,i)=>labels(tags).map(t=>{
  const rows=structuredClone(tags);
  rows[i]=row.includes(t)?row.filter(x=>x!==t):[...row,t];
  return {i,t,...evaluate(rows)};
}));
const higher=edits.find(a=>edits.some(b=>a.f1>b.f1 && a.regret>b.regret+1e-12));
assert.equal(edits.filter(e=>String(e.prefix)!==String(baseline.prefix)).length,17);
assert.ok(higher);
console.log('flips',edits.length,'changed',edits.filter(e=>String(e.prefix)!==String(baseline.prefix)).length,
  'higher F1 worse error',higher,higher&&edits.find(b=>higher.f1>b.f1 && higher.regret>b.regret+1e-12));
for(const [name,map] of Object.entries({
  correlated:row=>row.filter(t=>t!==c.prompt),
  merge:row=>row.map(t=>t==='배차'?'학생 부담':t),
  split:(row,i)=>row.map(t=>t===c.prompt && i===0?'budget':t)
})) console.log(name,evaluate(tags.map(map)));

const park=require('../../demo/lab/cases').find(x=>x.id==='park');
const multi=require('../../demo/lab/reasons')(park);
const {y:py,order:po}=reveal(0,0,'park');
const clean=seats(py,po,multi).stanceFirst;
const partial=structuredClone(multi);
partial[4].pop();
const changed=seats(py,po,partial).stanceFirst;
console.log('partial',clean.prefix,changed.prefix,error(multi,changed.prefix)-clean.topic);
for(const n of [12,24,50,100,300,1000]){
  const a=Array.from({length:n},(_,i)=>y[i%9]);
  const b=a.map((_,i)=>tags[i%9]);
  const o=a.map((_,i)=>n-1-i);
  function time(fn){
    let result;
    const ms=[];
    for(let i=0;i<7;i++){
      const t=performance.now();
      result=fn(a,o,b);
      if(i>=2) ms.push(performance.now()-t);
    }
    return {result,ms:ms.sort((a,b)=>a-b)[2]};
  }
  const old=n<=24?time(seats):null;
  const {result:{result,states,groups},ms}=time(grouped);
  if(old) assert.deepEqual(result,old.result);
  const {stance,topic,missing}=result.stanceFirst;
  console.log({n,groups,states,old:old?.ms,ms,stance,topic,missing,peakKiB:process.resourceUsage().maxRSS});
}