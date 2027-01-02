'use strict';
const {stability}=require('./stability');

function check(ok){
  if(!ok) throw new TypeError('Invalid three-seat exercise');
}

// Join provisional OT-ML-008 suggestions by issue and ID. Unknown stays unknown.
function suggestions(report,issue,ids){
  check(['learned','lexical'].includes(report?.mode) && Number.isFinite(report.threshold) &&
    report.threshold>=0 && report.threshold<=1 && typeof issue==='string' && issue.trim() &&
    Array.isArray(ids) && ids.length>0 && ids.length<=24 && new Set(ids).size===ids.length &&
    Array.isArray(report.observations) && report.observations.length===ids.length);
  const rows=new Map();
  for(const r of report.observations){
    check(r?.issue===issue && typeof r.id==='string' && r.id.trim() && !rows.has(r.id));
    const tags=r.issue_ids;
    if(r.status==='provisional_tags'){
      check(Array.isArray(tags) && tags.length>0 && tags.length<=16 &&
        new Set(tags).size===tags.length && Array.from(tags).every(t=>typeof t==='string' && t.trim()));
    } else check(tags===null);
    rows.set(r.id,tags?.slice()??null);
  }
  return Array.from(ids,id=>{
    check(rows.has(id));
    return {id,issue,mode:report.mode,threshold:report.threshold,provisional:rows.get(id)};
  });
}

function seats(y,greedy,tags){
  return solve(y,greedy,tags,false);
}
function grouped(y,greedy,tags){
  return solve(y,greedy,tags,true);
}
function swap(y,greedy,tags){
  return solve(y,greedy,tags,true,true);
}
function solve(y,greedy,tags,compact,local=false){
  check(Array.isArray(y) && y.length>=3 && y.length<=(compact?1000:24) &&
    Array.isArray(tags) && tags.length===y.length);
  const n=y.length, indices=Array.from(y,(_,i)=>i);
  stability(y,greedy,3,'resolved',0);
  const totals=new Map();
  for(const row of tags){
    check(Array.isArray(row) && row.length<=16 && new Set(row).size===row.length);
    for(const t of row){
      check(typeof t==='string' && t.trim() && t.length<=64);
      totals.set(t,(totals.get(t)||0)+1);
    }
  }
  check(totals.size && totals.size<=16);
  const classes=[1,-1,0,null];
  const counts=compact && classes.map(c=>y.filter(x=>x===c).length);
  function distance(prefix){
    if(compact){
      const residual=classes.reduce((s,c,i)=>s+Math.abs(
        n*prefix.filter(j=>y[j]===c).length-3*counts[i]),0);
      return residual/(6*n);
    }
    const order=prefix.concat(indices.filter(i=>!prefix.includes(i)));
    return stability(y,order,3,'resolved',0).frozen;
  }
  function score(prefix){
    const stance=distance(prefix);
    let shared=0;
    for(let j=1;j<3;j++) for(let i=0;i<j;i++)
      if(tags[prefix[i]].some(t=>tags[prefix[j]].includes(t))) shared++;
    const topics=Array.from(totals,([name,total])=>{
      const count=prefix.filter(i=>tags[i].includes(name)).length;
      return {name,total,count,error:Math.abs(n*count-3*total)};
    });
    const topic=topics.reduce((sum,t)=>sum+t.error,0)/(3*n*topics.length);
    const missing=topics.filter(t=>!t.count).length/topics.length;
    return {prefix,stance,topic,missing,shared,topics};
  }
  const result={original:score([0,1,2]),greedy:score(greedy.slice(0,3))};
  const priorities={topicOnly:['topic'],stanceFirst:['stance','topic','missing','shared'],
    topicFirst:['topic','stance','missing','shared'],coverage:['missing','topic','stance','shared']};
  const policies=local?[['stanceFirst',priorities.stanceFirst]]:Object.entries(priorities);
  let states=0;
  function consider(prefix){
    states++;
    const row=score(prefix);
    for(const [key,axes] of policies){
      const best=result[key];
      const axis=best && axes.find(a=>row[a]!==best[a]);
      const firstDifference=best && !axis && prefix.findIndex((v,i)=>v!==best.prefix[i]);
      if(!best || (axis ? row[axis]<best[axis] :
        firstDifference>=0 && prefix[firstDifference]<best.prefix[firstDifference])) result[key]=row;
    }
  }
  if(local){
    consider(greedy.slice(0,3).sort((a,b)=>a-b));
    for(let step=0;step<3;step++){
      const start=result.stanceFirst;
      for(let i=0;i<3;i++) for(const j of indices){
        if(start.prefix.includes(j)) continue;
        const trial=start.prefix.slice();
        trial[i]=j;
        consider(trial.sort((a,b)=>a-b));
      }
      if(start===result.stanceFirst) break;
    }
    return {approximate:true,states,choice:result.stanceFirst};
  }
  if(!compact){
    for(let i=0;i<n-2;i++) for(let j=i+1;j<n-1;j++) for(let k=j+1;k<n;k++) consider([i,j,k]);
    return result;
  }
  // All objectives are invariant within a stance + topic signature.
  // Retain the earliest three positions to reproduce the original tie break.
  const bins=new Map();
  for(const i of indices){
    const key=JSON.stringify([y[i],tags[i].slice().sort()]);
    if(!bins.has(key)) bins.set(key,[]);
    check(bins.size<=32);
    if(bins.get(key).length<3) bins.get(key).push(i);
  }
  const g=[...bins.values()];
  for(let i=0;i<g.length;i++) for(let j=i;j<g.length;j++) for(let k=j;k<g.length;k++){
    const b=g[j][Number(i===j)], c=g[k][Number(i===k)+Number(j===k)];
    if(b!==undefined && c!==undefined) consider([g[i][0],b,c].sort((a,b)=>a-b));
  }
  return {result,states,groups:g.length};
}
module.exports={seats,suggestions,grouped,swap};