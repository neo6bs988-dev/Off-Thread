'use strict';

// Only synthetic, fully counted comment populations. No binary poll conversion.
const classes=[1,-1,0,null];
function check(ok){
  if(!ok) throw new TypeError('Incompatible synthetic reference');
}
function compareReferences(context,y,order,k,panels){
  const {target,binding}=context;
  check(typeof target==='string' && target.trim() && typeof binding==='string' &&
    /^[a-f0-9]{64}$/.test(binding) && Array.isArray(y) && y.length<=300 &&
    Number.isInteger(k) && k>=1 && k<=y.length && Array.isArray(order) &&
    order.length===y.length && new Set(order).size===y.length &&
    Array.isArray(panels) && panels.length>=2 && panels.length<=8);
  const all=[0,0,0,0], first=[...all], alternative=[...all];
  for(let i=0;i<y.length;i++){
    const c=classes.indexOf(y[i]);
    check(Object.hasOwn(y,i) && c>=0 && Object.hasOwn(order,i) &&
      Number.isInteger(order[i]) && order[i]>=0 && order[i]<y.length);
    all[c]++;
    if(i<k){
      first[c]++;
      alternative[classes.indexOf(y[order[i]])]++;
    }
  }
  const seen=new Set();
  const results=Array.from(panels,p=>{
    check(p?.target===target && p.binding===binding && p.schema==='synthetic-root-all-v1' &&
      typeof p.source==='string' && /^forum-[A-Z]$/.test(p.source) && !seen.has(p.source) &&
      Number.isInteger(p.n) && p.n>0 && p.n<=1000000 &&
      Array.isArray(p.counts) && p.counts.length===4);
    seen.add(p.source);
    const counts=Array.from(p.counts);
    check(counts.every(x=>Number.isInteger(x)&&x>=0) && counts.reduce((a,b)=>a+b)===p.n);
    // Same denominator for both prefixes. Compare integer residuals before division.
    const residual=(v,n)=>counts.reduce((s,x,i)=>s+Math.abs(v[i]*p.n-x*n),0);
    const a=residual(first,k), b=residual(alternative,k);
    return {source:p.source,n:p.n,counts,observedGap:residual(all,y.length)/(2*y.length*p.n),
      original:a/(2*k*p.n),alternative:b/(2*k*p.n),direction:Math.sign(a-b)};
  });
  const direction=results[0].direction;
  return {target,binding,k,all,first,alternative,results,
    decision:direction && results.every(r=>r.direction===direction) ?
      (direction>0?'alternative':'original'):'defer'};
}
module.exports={compareReferences};
