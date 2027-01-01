'use strict';
const {review} = require('./review');
const {stability} = require('./stability');

const classes = [1,-1,0];
const ratio = (x,n)=>n ? x/n : null;
const valid = ok=>{ if (!ok) throw new TypeError('Invalid downstream evaluation'); };
const key = x=>typeof x==='string' && x.length<=128 && x.trim().length>0;

function partition(manifest) {
  valid(Array.isArray(manifest) && manifest.length>0 && manifest.length<=10000);
  const groups = new Map(), revisions = new Map();
  for (const {group,revision,split} of manifest) {
    valid(key(group) && key(revision) && !revisions.has(revision) &&
      ['train','dev','public-synthetic','holdout'].includes(split) &&
      (!groups.has(group) || groups.get(group)===split));
    groups.set(group,split);
    revisions.set(revision,split);
  }
  return revisions;
}

// One ordered thread. Freeze every policy before consulting reference labels.
function evaluate(manifest,batch,reference,topicIds) {
  const {target,revision,source,rows,order,k,budget} = batch;
  const split = partition(manifest).get(revision);
  valid(['synthetic','model'].includes(source));
  valid(['dev','public-synthetic','holdout'].includes(split) &&
    (split!=='public-synthetic' || source==='synthetic') &&
    (split!=='holdout' || source==='model') &&
    key(target) && Array.isArray(rows) && rows.length>=4 && rows.length<=300 &&
    Number.isInteger(budget) && budget>=0 && budget<=rows.length);
  const entries=[], ids=new Set();
  const y=Array.from(rows,({id,p},index)=>{
    valid(key(id) && !ids.has(id));
    ids.add(id);
    if (p===null) return null;
    valid(Array.isArray(p) && p.length===3 && Array.from(p).every(Number.isFinite));
    entries.push({index,p});
    return classes[p.indexOf(Math.max(...p))];
  });
  const measure = labels=>stability(labels,order,k,'resolved',0);
  const before=measure(y);
  const plans=['observed','uncertain','impact'].map(policy=>({
    policy, selected:review({target,revision,y},{target,revision,source,entries},
      {policy,order,k,budget,metric:'improvement'})
  }));
  let dependence;
  if(topicIds!==undefined){
    valid(source==='synthetic'&&Array.isArray(topicIds)&&topicIds.length<=rows.length);
    const tagged=new Set(topicIds);
    valid(tagged.size===topicIds.length&&Array.from(tagged).every(id=>ids.has(id)));
    const group=entries.filter(e=>tagged.has(rows[e.index].id)).map(e=>e.index);
    const {compare,sample}=require('./dependence');
    const args=[{target,revision,y},{target,revision,source,entries},order,k];
    dependence=y.length<=12 ? {method:'exact',...compare(...args,group)} :
      {method:'sample',independent:sample(...args),tagged:sample(...args,group)};
  }
  valid(reference.target===target && reference.revision===revision &&
    Array.isArray(reference.rows) && reference.rows.length===rows.length);
  const gold=Array.from(reference.rows,({id,label},i)=>{
    valid(id===rows[i].id && (label===null || classes.includes(label)));
    return label;
  });
  const truth=measure(gold);
  const bins=Array.from({length:10},()=>({n:0,correct:0,confidence:0}));
  let brier=0, scored=0;
  for (const {index:i,p} of entries) {
    if (gold[i]===null) continue;
    scored++;
    const confidence=Math.max(...p);
    const bin=bins[Math.min(9,Math.floor(confidence*10))];
    bin.n++;
    bin.correct+=Number(y[i]===gold[i]);
    bin.confidence+=confidence;
    classes.forEach((c,j)=>{ brier+=(p[j]-Number(gold[i]===c))**2; });
  }
  const perClass=classes.map(label=>{
    const actual=gold.filter(x=>x===label).length;
    const predicted=y.filter((x,i)=>x===label && gold[i]!==null).length;
    const tp=y.filter((x,i)=>x===label && gold[i]===label).length;
    return {label,actual,predicted,tp,precision:ratio(tp,predicted),
      recall:ratio(tp,actual),f1:ratio(2*tp,actual+predicted)};
  });
  const active=perClass.filter(c=>c.f1!==null);
  const error = m=>Math.abs(m.gain-truth.gain);
  const reviewResults=plans.map(({policy,selected})=>{
    const fixed=y.slice();
    for (const {index} of selected) fixed[index]=gold[index];
    const residual=error(measure(fixed));
    return {policy,used:selected.length,residual,
      reductionPerReview:ratio(error(before)-residual,selected.length)};
  });
  return {...(dependence ? {dependence} : {}),source,split,n:y.length,scored,coverage:entries.length/y.length,
    resolvedCoverage:ratio(scored,gold.filter(x=>x!==null).length),
    perClass,macroF1:ratio(active.reduce((s,c)=>s+c.f1,0),active.length),
    brier:ratio(brier,scored),
    ece:ratio(bins.reduce((s,b)=>s+Math.abs(b.correct-b.confidence),0),scored),
    originalError:Math.abs(before.original-truth.original),
    alternativeError:Math.abs(before.frozen-truth.frozen),gainError:error(before),
    disagreement:Math.sign(before.gain)!==Math.sign(truth.gain),reviewResults};
}

module.exports={evaluate};
