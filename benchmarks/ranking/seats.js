'use strict';
const {performance}=require('node:perf_hooks');
const {measure}=require('../../demo/engine');
const {seats}=require('../../core/analysis/seats');
const {stability}=require('../../core/analysis/stability');
const reasons=require('../../demo/lab/reasons');
const {reveal}=require('../../demo/lab/server');

for(const c of require('../../demo/lab/cases')){
  const {y}=reveal(0,0,c.id), tags=reasons(c);
  const batch={version:'ot-demo-1',target:c.text,items:y.map((stance,i)=>({
    stance,text:c.rows[i][1],id:String(i)
  }))};
  function run(extra){
    const order=measure(batch).greedyIds.map(Number);
    return extra?seats(y,order,tags):order;
  }
  const scores=run(true);
  console.log(c.id,'stance / mean topic error / missing / shared pairs / reversal radius (budget 1)');
  for(const [policy,r] of Object.entries(scores)){
    const order=r.prefix.concat(y.map((_,i)=>i).filter(i=>!r.prefix.includes(i)));
    const s=stability(y,order,3,'resolved',1);
    console.log(policy,...[r.stance,r.topic,r.missing].map(x=>x.toFixed(4)),r.shared,s.reverse.radius??'>1');
  }
  for(let j=0;j<40;j++) run(j%2);
  const times=[[],[]];
  for(let j=0;j<14;j++){
    const t=performance.now();
    for(let i=0;i<100;i++) run(j%2);
    times[j%2].push((performance.now()-t)*10);
  }
  console.log('median us replay / replay + all policies',times.map(x=>x.sort((a,b)=>a-b)[3].toFixed(2)));
}
console.log(process.version,'peak RSS KiB',process.resourceUsage().maxRSS);