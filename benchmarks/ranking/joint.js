'use strict';
const assert=require('node:assert/strict');
const {joint,target}=require('../../core/analysis/joint');
const {bounds}=require('../../core/analysis/missing');
const {seats,swap}=require('../../core/analysis/seats');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const draw=rng(20);
function shuffled(){
  const pool=Array.from({length:9},(_,i)=>i);
  return Array.from({length:9},()=>pool.splice(Math.floor(draw()*pool.length),1)[0]);
}
const tasks=Array.from({length:120},()=>{
  const key=Array.from({length:9},()=>Number(draw()<.4));
  const ids=shuffled(),v=key.slice();
  for(const i of ids.slice(0,5)) v[i]=null;
  v[ids[5]]^=1;
  return {key,v,alt:shuffled().slice(0,3)};
});
for(const [a,b] of [[0,0],[1,0],[1,1]]){
  const random=rng(19);
  const policies={
    first:v=>v.indexOf(null),
    random:v=>{
      const u=v.flatMap((x,i)=>x===null?[i]:[]);
      return u[Math.floor(random()*u.length)];
    },
    width:(v,alt)=>bounds(v,alt).next,
    target:(v,alt,h)=>target(v,alt,h,a,b)
  };
  for(const [name,pick] of Object.entries(policies)){
    const scores=Array.from({length:3},()=>({wrong:0,defer:0,width:0}));
    for(const {key,v,alt} of tasks){
      const truth=bounds(key,alt).decision;
      const x=v.slice(),h=[];
      for(const s of scores){
        const r=joint(x,alt,h,a,b);
        if(r.decision==='defer') s.defer++;
        else if(r.decision!==truth) s.wrong++;
        s.width+=r.width/tasks.length;
        if(h.length===2) break;
        const i=pick(x,alt,h);
        assert.equal(x[i],null);
        x[i]=key[i]^Number(!h.length);
        h.push(i);
      }
    }
    if(a&&b) assert.ok(scores.every(s=>!s.wrong));
    console.log(a,b,name,scores.map(s=>[s.wrong,s.defer,+s.width.toFixed(4)]));
  }
}
const rand=rng(21);
let losses=0,stanceGap=0,topicGap=0;
for(let t=0;t<30;t++){
  const y=Array.from({length:12},()=>[0,1,-1][Math.floor(rand()*3)]);
  const tags=y.map(()=>['a','b','c','d'].filter(()=>rand()<.5));
  const args=[y,y.map((_,i)=>i),tags];
  const x=seats(...args).stanceFirst,z=swap(...args).choice;
  const k=['stance','topic','missing','shared'].find(f=>x[f]!==z[f]);
  if(k){
    assert.ok(z[k]>x[k]);
    losses++;
    console.log('loss',t,k,z[k]-x[k]);
  }
  stanceGap=Math.max(stanceGap,z.stance-x.stance);
  if(z.stance===x.stance) topicGap=Math.max(topicGap,z.topic-x.topic);
}
console.log({losses,stanceGap,topicGap});
for(const n of [12,100,1000]) for(const frac of [.5,1]){
  const v=Array.from({length:n},(_,i)=>i<n*frac?null:i%2);
  for(const f of [bounds,joint]){
    if(f===bounds&&n>12) continue;
    for(const a of f===bounds?[0]:[0,1]){
      const run=()=>f(v,[3,4,5],[],a,0);
      const r=run();
      const ms=Array.from({length:5},()=>{
        const t=performance.now();run();return performance.now()-t;
      }).sort((x,y)=>x-y)[2];
      console.log(n,frac,f.name,a,r.states??2**r.unknown.length,ms.toFixed(4),process.resourceUsage().maxRSS);
    }
  }
}
