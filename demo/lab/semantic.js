'use strict';
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const {measure}=require('../engine');
const {seats}=require('../../core/analysis/seats');
const {stability}=require('../../core/analysis/stability');
const {bounds,school}=require('../../core/analysis/missing');
const report=require('./review-output.json');
const raw=fs.readFileSync(require.resolve('../../experiments/topics/engine/example.json'),'utf8').replaceAll('\r\n','\n');
const fixture=JSON.parse(raw);

function replay(output=report){
  if(output.revision!==createHash('sha256').update(raw).digest('hex') ||
    output.issue!==fixture.issue || output.version!=='comment-review-1.0' ||
    output.backend!=='learned' || output.discovery!=='tfidf' ||
    output.rows.length!==fixture.points.length) throw new Error('Review snapshot mismatch');
  const rows=output.rows.map((r,i)=>{
    const p=fixture.points[i];
    if(p.id!==r.id || ![1,-1,0,null].includes(r.stance) ||
      !Array.isArray(r.fixed) || r.fixed.some(t=>!t.startsWith('school_phones.')) ||
      (r.dynamic!==null && !output.candidates.some(c=>c.label===r.dynamic)))
      throw new Error('Invalid review row');
    const tags=[...r.fixed,...(r.dynamic?[r.dynamic]:[])];
    return {...r,text:p.text,parent:p.parent_id??null,tags:tags.length?tags:null};
  });
  function select(mode){
    const pool=rows.map(r=>{
      if(mode==='fixed') return {...r,tags:r.fixed.length?r.fixed:null};
      if(mode==='reply' && r.id==='g') return {...r,tags:['school_phones.emergency']};
      if(mode==='empty' && r.id==='c') return {...r,tags:[]};
      return r;
    }).filter(r=>r.tags!==null);
    const ids=pool.map(r=>r.id);
    if(ids.length<3) return {ids,held:true};
    const y=pool.map(r=>r.stance);
    const batch={version:'ot-demo-1',target:fixture.stance_target,items:pool};
    const order=measure(batch).greedyIds.map(id=>ids.indexOf(id));
    const policies=seats(y,order,pool.map(r=>r.tags));
    const {prefix,stance,topic,missing}=policies.stanceFirst;
    const frozen=prefix.concat(order.filter(i=>!prefix.includes(i)));
    const s=stability(y,frozen,3,'resolved',1);
    return {ids,chosen:prefix.map(i=>ids[i]),stance,topic,missing,
      original:s.original,reverse:s.reverse.radius};
  }
  const base=school(rows,'school_phones.emergency','hybrid');
  const {joint}=require('../../core/analysis/joint');
  const limits={},stress={};
  for(const c of ['?',0,1]) for(const g of ['?',0,1]){
    const v=base.slice();
    if(c!=='?') v[2]=c;
    if(g!=='?') v[6]=g;
    const human=[2,6].filter(i=>v[i]!==null);
    for(const ai of [0,1]) for(const reviewer of [0,1]){
      stress[String(c)+g+ai+reviewer]=joint(v,[0,3,6],human,ai,reviewer);
    }
    limits[String(c)+g]=bounds(v,[0,3,6]);
  }
  return {limits,stress,rows,candidates:output.candidates,revision:output.revision,target:fixture.stance_target,
    contract:{version:'lab-review-1',source:'engine/example.json',platform:'synthetic',
      population:'assigned comments and replies',denominator:'ids per mode',time:null,
      order:'fixture',targetRevision:output.revision,issue:output.issue,
      producer:output.version,backend:output.backend,discovery:output.discovery,
      sentiment:null,embedding:null,calibration:null,adjudication:null},
    fixed:select('fixed'),hybrid:select('hybrid'),reply:select('reply'),empty:select('empty')};
}
module.exports={replay};