'use strict';

// Human indices replace unknowns. Never charge the same bit to both budgets.
function joint(v,alt,human=[],ai=0,review=0){
  const n=v?.length;
  const indices=a=>Array.isArray(a)&&a.length<=n&&new Set(a).size===a.length&&
    Array.from(a).every(i=>Number.isInteger(i)&&i>=0&&i<n);
  if(!Array.isArray(v)||n<3||n>1000||!indices(alt)||alt.length!==3||
    !indices(human)||![ai,review].every(x=>x===0||x===1)) throw TypeError('Invalid joint request');
  const seen=new Set(human), seats=[...new Set([0,1,2,...alt])];
  const outside=[[0,0],[0,0]];
  const unknown=[];
  let free=0;
  for(let i=0;i<n;i++){
    if(!Object.hasOwn(v,i)||![null,0,1].includes(v[i])||(seen.has(i)&&v[i]===null))
      throw TypeError('Invalid topic bit');
    if(v[i]===null) unknown.push(i);
    if(seats.includes(i)) continue;
    if(v[i]===null) free++;
    else outside[Number(seen.has(i))][v[i]]++;
  }
  let lo=Infinity,hi=-Infinity,min=n,max=0,states=0;
  for(let mask=0;mask<2**seats.length;mask++){
    const left=[ai,review];
    let a=0,b=0,total=0;
    seats.forEach((i,j)=>{
      const bit=(mask>>j)&1;
      if(v[i]!==null&&v[i]!==bit) left[Number(seen.has(i))]--;
      total+=bit;
      if(i<3) a+=bit;
      if(alt.includes(i)) b+=bit;
    });
    if(left.some(x=>x<0)) continue;
    states++;
    let low=total,high=total+free;
    outside.forEach(([zeros,ones],j)=>{
      low+=ones-Math.min(ones,left[j]);
      high+=ones+Math.min(zeros,left[j]);
    });
    min=Math.min(min,low);
    max=Math.max(max,high);
    // Difference of distances to two fixed points is monotone in total.
    for(const t of [low,high]){
      const gain=Math.abs(n*a-3*t)-Math.abs(n*b-3*t);
      lo=Math.min(lo,gain);
      hi=Math.max(hi,gain);
    }
  }
  return {states,unknown,prevalence:[min/n,max/n],gain:[lo/(3*n),hi/(3*n)],
    width:(hi-lo)/(3*n),decision:lo>0?'alternative':hi<0?'original':lo===0&&hi===0?'tie':'defer'};
}

function target(v,alt,human,ai,review){
  const {unknown}=joint(v,alt,human,ai,review);
  if(unknown.length>12) throw RangeError('Review budget exceeded');
  let best=null,count=-1,worst=Infinity;
  for(const i of unknown){
    const branches=[0,1].map(x=>joint(v.with(i,x),alt,[...human,i],ai,review));
    const definite=branches.filter(r=>r.decision!=='defer').length;
    const width=Math.max(...branches.map(r=>r.width));
    if(definite>count||(definite===count&&width<worst)){
      count=definite;
      worst=width;
      best=i;
    }
  }
  return best;
}
module.exports={joint,target};
