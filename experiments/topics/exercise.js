'use strict';
function load(data){
  if(!Array.isArray(data?.records))throw Error('JSON');
  const seen=new Set(), pos=new Set(), sessions=new Set();
  for(const r of data.records){
    if(!r||typeof r.text!=='string'||typeof r.comment_id!=='string'||!r.comment_id.trim()||
       seen.has(r.comment_id)||!Number.isSafeInteger(r.original_position)||r.original_position<1||
       pos.has(r.original_position)||!(r.parent_id===null||typeof r.parent_id==='string'&&r.parent_id))
      throw Error('row');
    sessions.add(r.discussion_id);
    seen.add(r.comment_id);
    pos.add(r.original_position);
  }
  const rows=data.records.filter(r=>r.parent_id===null).sort((a,b)=>a.original_position-b.original_position);
  if(rows.length<4||sessions.size!==1)throw Error('sample');
  return rows;
}

function replay(rows){
  const half=Math.ceil(rows.length/2);
  return rows.slice(0,half).flatMap((r,i)=>i+half<rows.length?[r,rows[i+half]]:[r]);
}

function stats(rows,topics){
  return topics.map(topic=>{
    const matches=r=>typeof topic==='string'?r.text.includes(topic):topic.ids.includes(r.original_position);
    return {first:rows.slice(0,3).filter(matches).length,all:rows.filter(matches).length,
      evidence:rows.filter(matches)};
  });
}
if(typeof module!=='undefined')module.exports={load,replay,stats};
