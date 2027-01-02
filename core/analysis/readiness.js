'use strict';
const {createHash}=require('node:crypto');
const {evaluate}=require('./downstream');

function check(ok){
  if(!ok) throw new TypeError('Invalid evaluation boundary');
}
const token=x=>typeof x==='string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(x);
const digest=x=>createHash('sha256').update(x).digest('hex');
const labels=[1,-1,0,null];

// Inventory must come from the curator, independently of the selected split.
function audit({dataset,version,items},inventory){
  check(token(dataset)&&token(version)&&Array.isArray(items)&&items.length>0&&items.length<=500);
  check(Array.isArray(inventory)&&inventory.length===items.length);
  const pending=new Set(inventory);
  const partitions=new Map();
  let duplicates=0,total=0;
  function lock(key,split){
    check(!partitions.has(key)||partitions.get(key)===split);
    partitions.set(key,split);
  }
  for(const item of items){
    const {revision,source,platform,group,split,kind,unit,rows}=item;
    check([revision,source,platform,group,item.target,item.targetRevision,item.language,
      item.context,item.rights].every(token)&&pending.delete(revision));
    check(typeof item.targetText==='string'&&item.targetText.trim()&&item.targetText.length<=1024);
    check(item.permitted==='evaluation'&&['comment','reply','article','quote'].includes(unit));
    check(kind==='synthetic' ? ['public-synthetic','dev'].includes(split) :
      kind==='real' && ['dev','holdout','train'].includes(split));
    const bucket=kind+'/'+split;
    lock('group/'+group,bucket);
    lock('source/'+platform+'/'+source,bucket);
    check(Array.isArray(rows)&&rows.length>0&&rows.length<=300);
    const ids=new Set();
    for(const row of rows){
      check(token(row.id)&&!ids.has(row.id)&&typeof row.text==='string'&&row.text.length<=4096);
      ids.add(row.id);
      total+=row.text.length;
      check(total<=2000000);
      const normal=row.text.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu,'');
      check(normal.length>0);
      const fingerprint=digest(normal);
      if(partitions.has(fingerprint)) duplicates++;
      lock(fingerprint,bucket);
    }
    check(Array.isArray(item.topicIds)&&item.topicIds.length<=rows.length&&new Set(item.topicIds).size===item.topicIds.length&&
      Array.from(item.topicIds).every(id=>ids.has(id)));
  }
  check(!pending.size);
  return {discussions:items.length,duplicates};
}

function evidence(text,span){
  check(span && Number.isInteger(span.start)&&Number.isInteger(span.end)&&
    span.start>=0&&span.end>span.start&&span.end<=text.length&&
    text.slice(span.start,span.end)===span.quote&&span.quote.isWellFormed()&&span.quote.trim());
}

function adjudicate(item,record){
  const {revision,target,targetRevision,rows}=item;
  check(record.revision===revision && record.target===target && record.targetRevision===targetRevision &&
    token(record.version)&&Array.isArray(record.rows)&&record.rows.length===rows.length);
  let pairs=0,matches=0;
  const conflicts=[];
  const result=rows.map(({id,text},i)=>{
    const {votes,decision}=record.rows[i];
    check(record.rows[i].id===id&&Array.isArray(votes)&&votes.length>=2&&votes.length<=4);
    const people=new Set();
    for(const v of votes){
      check(token(v.by)&&!people.has(v.by)&&labels.includes(v.label));
      evidence(text,v.span);
      for(const prior of votes.slice(0,people.size)){
        pairs++;
        if(prior.label===v.label) matches++;
      }
      people.add(v.by);
    }
    const conflict=votes.some(v=>v.label!==votes[0].label);
    if(conflict){
      conflicts.push(id);
      check(decision&&token(decision.by)&&!people.has(decision.by)&&
        token(decision.reason)&&labels.includes(decision.label));
      evidence(text,decision.span);
    } else check(decision===undefined);
    return {id,label:conflict?decision.label:votes[0].label};
  });
  return {reference:{revision,target,rows:result},agreement:matches/pairs,pairs,conflicts};
}

// Only trusted, cooperative adapters. Never pass topic IDs, votes or the key.
async function run(manifest,inventory,revision,record,predict,timeout=1000){
  const quality=audit(manifest,inventory);
  const snapshot=structuredClone(manifest.items.find(x=>x.revision===revision));
  const partitions=manifest.items.map(({group,revision,split})=>({group,revision,split}));
  const {dataset,version}=manifest;
  const item=snapshot;
  check(item?.kind==='synthetic'&&item.unit==='comment'&&item.rows.length>=4&&
    Number.isInteger(timeout)&&timeout>=1&&timeout<=5000);
  const {target,targetRevision,targetText}=item;
  const rows=item.rows.map(({id,text})=>({id,text}));
  const {reference,...agreement}=adjudicate(item,record);
  const annotationVersion=record.version;
  const controller=new AbortController();
  let timer,output;
  try{
    output=await Promise.race([
      new Promise((_,reject)=>{timer=setTimeout(()=>{
        controller.abort();
        reject(new Error());
      },timeout);}),
      Promise.resolve().then(()=>predict({target,targetRevision,targetText,revision,rows},controller.signal))
    ]);
  }catch{
    throw new Error('Predictor unavailable');
  }finally{clearTimeout(timer);}
  check(output?.revision===revision&&output.target===target&&output.targetRevision===targetRevision&&
    output.source==='synthetic'&&token(output.modelVersion)&&Array.isArray(output.rows)&&
    output.rows.length===item.rows.length);
  const predictions=item.rows.map(({id,text},i)=>{
    const row=output.rows[i];
    check(row.id===id);
    if(row.p===null) check(token(row.reason));
    else evidence(text,row.span);
    return {id,p:row.p};
  });
  // Predeclared reverse-order control is independent of all labels.
  const batch={target,revision,rows:predictions,source:'synthetic',k:3,budget:1,
    order:predictions.map((_,i)=>predictions.length-1-i)};
  return {quality,...agreement,dataset,version,revision,
    target,targetRevision,annotationVersion,modelVersion:output.modelVersion,
    orderPolicy:'reverse-observed',calibration:'unverified',k:batch.k,
    metrics:evaluate(partitions,batch,reference,item.topicIds)};
}
module.exports={audit,adjudicate,run};
