'use strict';
const {reveal}=require('../../demo/lab/server');
const {compareReferences}=require('../../core/analysis/references');
const {stability}=require('../../core/analysis/stability');
const {performance}=require('node:perf_hooks');

const inputs=['lunch','park','books','bus'].map(id=>{
  const {references:r,y,order}=reveal(50,50,id);
  const {target,binding,k}=r;
  const panels=r.results.map(({source,n,counts})=>({
    source,n,counts,target,binding,schema:'synthetic-root-all-v1'
  }));
  return {id,r,y,order,k,panels};
});
let checksum=0;
function run(extra){
  for(const {r,y,order,k,panels} of inputs){
    checksum+=stability(y,order,k,'resolved',0).original;
    if(extra) checksum+=compareReferences(r,y,order,k,panels).results[0].observedGap;
  }
}
for(const {id,r} of inputs) console.log(id,r.results.map(p=>[p.original,p.alternative,p.observedGap]));
for(let i=0;i<500;i++) run(i%2);
const times=[[],[]];
for(let j=0;j<18;j++){
  const mode=j%2;
  const start=performance.now();
  for(let i=0;i<1000;i++) run(mode);
  times[mode].push((performance.now()-start)/4);
}
console.log({node:process.version,medianMicroseconds:times.map(t=>t.sort((a,b)=>a-b)[4]),
  referenceBytes:inputs.map(({r})=>Buffer.byteLength(JSON.stringify(r))),
  processPeakKiB:process.resourceUsage().maxRSS,checksum});
