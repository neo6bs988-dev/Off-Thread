'use strict';
// Run one size and method per process to isolate high-water RSS.
const {sample}=require('../../core/analysis/dependence');
const {uncertainty}=require('../../core/analysis/uncertainty');
const n=Number(process.argv[2]);
const method=process.argv[3];
if(![12,25,50,100,300].includes(n)||!['sample','exact'].includes(method)) throw Error('Invalid benchmark');
const y=Array.from({length:n},(_,i)=>[1,0,-1,null][i%4]);
const entries=y.flatMap((v,index)=>v===null?[]:[{index,p:[1,-1,0].map(c=>v===c ? .8 : .1)}]);
const meta={target:'bench',revision:'r'+n};
const args=[{...meta,y},{...meta,entries,source:'synthetic'},y.map((_,i)=>n-1-i),3];
const fn=method==='exact'?uncertainty:sample;
const result=fn(...args);
const ms=Array.from({length:5},()=>{
  const t=performance.now();
  fn(...args);
  return performance.now()-t;
}).sort((a,b)=>a-b);
console.log({n,method,median:ms[2],maxRSSKiB:process.resourceUsage().maxRSS,
  gain:result.gain,peak:result.peak,alternativeWins:result.alternativeWins});
