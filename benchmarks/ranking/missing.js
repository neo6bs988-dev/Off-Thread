'use strict';
const assert=require('node:assert/strict');
const {bounds,school}=require('../../core/analysis/missing');
const {seats,grouped,swap}=require('../../core/analysis/seats');
const {rows}=require('../../demo/lab/semantic').replay();
const {performance}=require('node:perf_hooks');
const gold={'school_phones.learning':[0],'school_phones.emergency':[1,6],'candidate.1':[3,4,5]};
function choose(r,policy,random){
  if(policy==='first') return r.unknown[0];
  if(policy==='random') return r.unknown[Math.floor(random()*r.unknown.length)];
  return r.next;
}
for(const mode of ['fixed','hybrid']){
  let tp=0,fp=0,fn=0,macro=0;
  for(const [topic,key] of Object.entries(gold)){
    const v=school(rows,topic,mode);
    const hit=v.filter((x,i)=>x===1&&key.includes(i)).length;
    const extra=v.filter((x,i)=>x===1&&!key.includes(i)).length;
    tp+=hit; fp+=extra; fn+=key.length-hit;
    macro+=2*hit/(hit+extra+key.length);
  }
  const known=school(rows,'candidate.1',mode).filter(x=>x!==null).length;
  console.log(mode,{known,coverage:known/7,precision:tp/(tp+fp),recall:tp/(tp+fn),
    micro:2*tp/(2*tp+fp+fn),macro:macro/3});
}
for(const mode of ['fixed','hybrid']) for(const policy of ['first','random','minimax']){
  let seed=19;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const scores=Array.from({length:3},()=>({width:0,defer:0,wrong:0,rateError:0}));
  let count=0;
  for(const [topic,key] of Object.entries(gold)){
    const base=school(rows,topic,mode);
    for(let i=0;i<5;i++) for(let j=i+1;j<6;j++) for(let k=j+1;k<7;k++){
      count++;
      const alt=[i,j,k],v=base.slice();
      const truth=bounds(v.map((_,index)=>Number(key.includes(index))),alt);
      for(const s of scores){
        const r=bounds(v,alt);
        s.width+=r.width;
        s.defer+=Number(r.decision==='defer');
        s.wrong+=Number(r.decision!=='defer'&&r.decision!==truth.decision);
        s.rateError+=Math.abs((r.prevalence[0]+r.prevalence[1])/2-key.length/7);
        const next=choose(r,policy,random);
        if(next!==undefined&&next!==null) v[next]=Number(key.includes(next));
      }
    }
  }
  console.log(mode,policy,count,scores.map(s=>[+(s.width/count).toFixed(5),s.defer,s.wrong,+(s.rateError/count).toFixed(5)]));
}
for(const n of [24,64,300,1000]){
  const ids=Array.from({length:n},(_,i)=>i);
  const y=ids.map(i=>i%5===0?null:[1,-1,0][i%3]);
  const tags=ids.map(i=>['common',...Array.from({length:Math.ceil(Math.log2(n))},(_,b)=>b).filter(b=>i&(1<<b)).map(String)]);
  const order=ids.slice().reverse();
  function measure(fn){
    const t=[];
    let r;
    for(let i=0;i<6;i++){
      const start=performance.now();
      r=fn(y,order,tags);
      if(i) t.push(performance.now()-start);
    }
    console.log(fn.name,n,t.sort((a,b)=>a-b)[2].toFixed(3),r.states,r.choice?.prefix,process.resourceUsage().maxRSS);
    return r;
  }
  const local=measure(swap);
  if(n===24){
    const exact=measure(seats);
    assert.deepEqual(measure(grouped).result,exact);
    console.log('exact',exact.stanceFirst.prefix,exact.stanceFirst.stance,exact.stanceFirst.topic);
  } else assert.throws(()=>grouped(y,order,tags));
  console.log('approx',local.choice.stance,local.choice.topic,local.choice.missing);
}