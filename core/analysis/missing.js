'use strict';

// One binary perspective at a time. Never assign a prior to the unknown bits.
function bounds(values,alternative){
  const n=values?.length;
  if(!Array.isArray(values)||n<3||n>300||!Array.isArray(alternative)||
     alternative.length!==3||new Set(alternative).size!==3||
     Array.from(alternative).some(i=>!Number.isInteger(i)||i<0||i>=n)) throw new TypeError('Invalid seats');
  const unknown=[];
  let total=0,left=0,right=0;
  for(let i=0;i<n;i++){
    const v=values[i];
    if(!Object.hasOwn(values,i)||![0,1,null].includes(v)) throw new TypeError('Invalid membership');
    if(v===null) unknown.push(i);
    else if(v){ total++; if(i<3) left++; if(alternative.includes(i)) right++; }
  }
  if(unknown.length>12) throw new RangeError('Completion budget exceeded');
  const interval=()=>[Infinity,-Infinity];
  const overall=interval(),parts=unknown.map(()=>[interval(),interval()]);
  function add(pair,d){ pair[0]=Math.min(pair[0],d); pair[1]=Math.max(pair[1],d); }
  for(let mask=0;mask<2**unknown.length;mask++){
    let t=total,a=left,b=right;
    for(let j=0;j<unknown.length;j++) if(mask&(1<<j)){
      t++;
      if(unknown[j]<3) a++;
      if(alternative.includes(unknown[j])) b++;
    }
    const delta=Math.abs(n*a-3*t)-Math.abs(n*b-3*t);
    add(overall,delta);
    for(let j=0;j<parts.length;j++) add(parts[j][(mask>>j)&1],delta);
  }
  const [lo,hi]=overall;
  const width=p=>p[1]-p[0];
  let next=null,worst=Infinity;
  for(let j=0;j<parts.length;j++){
    const w=Math.max(...parts[j].map(width));
    if(w<worst){ worst=w; next=unknown[j]; }
  }
  return {n,unknown,next,prevalence:[total/n,(total+unknown.length)/n],
    gain:[lo/(3*n),hi/(3*n)],width:(hi-lo)/(3*n),worst:next===null?0:worst/(3*n),
    decision:lo>0?'alternative':hi<0?'original':lo===0&&hi===0?'tie':'defer'};
}

function school(rows,topic,mode){
  const ids='abcdefg';
  if(rows.length!==9 || Array.from(rows).some((r,i)=>r.id!=='abcdefghi'[i]) ||
    rows[7].scope!=='excluded'||!['fixed','hybrid'].includes(mode)) throw new TypeError('Unexpected fixture');
  return rows.slice(0,ids.length).map(r=>{
    const tags=mode==='fixed'?r.fixed:r.tags;
    return tags?.length?Number(tags.includes(topic)):null;
  });
}
module.exports={bounds,school};