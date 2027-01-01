'use strict';
const {uncertainty}=require('./uncertainty');
const {validateBatch}=require('./review');
const {stability}=require('./stability');

const codes=[1,-1,0];
function check(ok){
  if(!ok) throw new TypeError('Invalid synthetic dependence experiment');
}

// One shared uniform draw per declared block. Put the current label first,
// then the other labels in canonical order. Marginals are unchanged.
function prepare(input,batch,order,k,group,limit){
  const {y}=input;
  check(Array.isArray(y)&&y.length<=limit&&batch.source==='synthetic');
  stability(y,order,k,'resolved',0);
  const vectors=validateBatch(input,batch);
  check(Array.isArray(group)&&group.length<=y.length);
  const members=new Set();
  for(const i of group){
    check(Number.isInteger(i)&&vectors.has(i)&&!members.has(i));
    members.add(i);
  }
  return y.flatMap((v,index)=>{
    if(v===null) return [];
    const p=vectors.get(index);
    check(p);
    const a=codes.indexOf(v), [b,c]=[0,1,2].filter(j=>j!==a);
    const sum=p[a]+p[b]+p[c];
    const first=p[a]/sum, second=(p[a]+p[b])/sum;
    return [{index,shared:members.has(index),first,second,
      pick:u=>u<first?a:u<second?b:c}];
  });
}

function shared(input,batch,order,k,group){
  const rows=prepare(input,batch,order,k,group,12);
  if(group.length<2) return uncertainty(input,batch,order,k);
  const cuts=[...new Set([0,1,...rows.filter(r=>r.shared).flatMap(r=>[r.first,r.second])])].sort((a,b)=>a-b);
  const result={original:0,alternative:0,gain:0,originalWins:0,alternativeWins:0,tie:0};
  for(let j=1;j<cuts.length;j++){
    const u=cuts[j-1], weight=cuts[j]-u;
    const fixed=new Map(rows.filter(r=>r.shared).map(r=>[r.index,r.pick(u)]));
    const entries=batch.entries.map(e=>fixed.has(e.index)?
      {index:e.index,p:codes.map((_,i)=>Number(i===fixed.get(e.index)))}:e);
    const part=uncertainty(input,{...batch,entries},order,k);
    for(const key of Object.keys(result)) result[key]+=weight*part[key];
  }
  return result;
}

function compare(input,batch,order,k,topic){
  const independent=uncertainty(input,batch,order,k);
  const tagged=shared(input,batch,order,k,topic);
  const all=shared(input,batch,order,k,batch.entries.map(e=>e.index));
  const gains=[independent,tagged,all].map(s=>s.gain);
  const signs=new Set(gains.map(x=>Math.abs(x)<=1e-10?0:Math.sign(x)));
  return {independent,tagged,all,low:Math.min(...gains),high:Math.max(...gains),
    verdict:signs.size!==1?'abstain':signs.has(0)?'tie':signs.has(1)?'alternative':'original'};
}

// Fixed public diagnostic seed. Each trial draws a new group shock and
// independent uniforms for other resolved rows. No sampled labels are retained.
function sample(input,batch,order,k,group=[],seed=1501,draws=8192){
  check(Number.isSafeInteger(seed)&&seed>0&&seed<=0xffffffff&&
    Number.isInteger(draws)&&draws>=256&&draws<=8192);
  const rows=prepare(input,batch,order,k,group,300);
  let state=seed;
  function random(){
    state^=state<<13;
    state^=state>>>17;
    state^=state<<5;
    return (state>>>0)/4294967296;
  }
  const y=input.y.slice();
  let original=0,alternative=0,originalWins=0,alternativeWins=0,tie=0;
  for(let n=0;n<draws;n++){
    const shock=random();
    for(const r of rows) y[r.index]=codes[r.pick(r.shared?shock:random())];
    const s=stability(y,order,k,'resolved',0);
    original+=s.original;
    alternative+=s.frozen;
    if(s.gain>0) alternativeWins++;
    else if(s.gain<0) originalWins++;
    else tie++;
  }
  // Simultaneous Hoeffding reference widths for 6 outputs under IID draws.
  const width=Math.sqrt(Math.log(2*6/.05)/(2*draws));
  return {method:'sample',seed,draws,width,gainWidth:2*width,
    original:original/draws,alternative:alternative/draws,gain:(original-alternative)/draws,
    originalWins:originalWins/draws,alternativeWins:alternativeWins/draws,tie:tie/draws};
}
module.exports={compare,shared,sample};
