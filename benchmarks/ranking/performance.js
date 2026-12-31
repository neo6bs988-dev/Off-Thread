'use strict';
const os = require('node:os');
const {convert,measure} = require('../../demo/engine');
const labels = ['support','oppose','neutral','unresolved'];
const warmups = 10, trials = 50;

function sample(fn) {
  for(let i=0;i<warmups;i++) fn();
  const times = [];
  for(let i=0;i<trials;i++) {
    const start = performance.now();
    fn();
    times.push(performance.now()-start);
  }
  times.sort((a,b)=>a-b);
  const median = (times[trials/2-1]+times[trials/2])/2;
  const p95 = times[Math.ceil(trials*0.95)-1];
  return [median,p95].map(x=>Number(x.toFixed(5)));
}

console.log({node:process.version,platform:process.platform,cpu:os.cpus()[0].model,
  warmups,trials,units:'ms [median, p95]'});
for(const size of [12,100,1000,10000]) {
  const comments = Array.from({length:size},(_,i)=>({
    id:'item-'+i, originalIndex:i, text:'점심시간 정책', targetId:'t',
    stance:labels[i%4], evidence:[], uncertaintyReason:i%4===3?'missing context':null
  }));
  const batch = {schemaVersion:'0.1',discussionId:'d',target:{id:'t',text:'T'},comments};
  const input = convert(batch);
  console.log(JSON.stringify({size,convert:sample(()=>convert(batch)),
    measure:sample(()=>measure(input)),total:sample(()=>measure(convert(batch)))}));
}
