'use strict';
const {stability}=require('./stability');
const {validateBatch}=require('./review');

// Exact state aggregation for small synthetic discussions, independent draws.
// Each state stores integer residuals N*prefix - k*total for support and
// opposition in both orders. Neutral follows by zero sum, abstentions stay fixed.
function uncertainty(input,batch,order,k) {
  const y=input.y, n=y?.length;
  if (!n || n>12 || batch.source!=='synthetic') throw new RangeError('Unsupported experiment');
  stability(y,order,k,'resolved',0); // validate permutation and labels
  const vectors=validateBatch(input,batch);
  const prefix=new Set(order.slice(0,k));
  const bound=n*k, base=2*bound+1;
  const pack=(a,b,c,d)=>((a*base+b)*base+c)*base+d;
  let states=new Map([[pack(bound,bound,bound,bound),1]]);
  let leftUnknown=0,rightUnknown=0,peak=1;
  for(let i=0;i<n;i++){
    const left=n*Number(i<k)-k, right=n*Number(prefix.has(i))-k;
    if(y[i]===null){
      leftUnknown+=left;
      rightUnknown+=right;
      continue;
    }
    const p=vectors.get(i);
    if(!p) throw new TypeError('Missing synthetic probabilities');
    const sum=p[0]+p[1]+p[2];
    const shifts=[pack(left,0,right,0),pack(0,left,0,right),0];
    const next=new Map();
    for(const [key,mass] of states) for(let j=0;j<3;j++){
      if(!p[j]) continue;
      const dest=key+shifts[j];
      next.set(dest,(next.get(dest)??0)+mass*p[j]/sum);
    }
    states=next;
    peak=Math.max(peak,states.size);
  }
  const norm=(a,b,u)=>Math.abs(a)+Math.abs(b)+Math.abs(u)+Math.abs(a+b+u);
  let original=0,alternative=0,originalWins=0,alternativeWins=0,tie=0;
  for(const [key,mass] of states){
    const digit=j=>Math.floor(key/base**j)%base-bound;
    const a=norm(digit(3),digit(2),leftUnknown);
    const b=norm(digit(1),digit(0),rightUnknown);
    original+=mass*a/(2*bound);
    alternative+=mass*b/(2*bound);
    if(a<b) originalWins+=mass;
    else if(a>b) alternativeWins+=mass;
    else tie+=mass;
  }
  const total=originalWins+alternativeWins+tie;
  if(Math.abs(total-1)>1e-10) throw new Error('Invalid joint mass');
  return {original:original/total,alternative:alternative/total,gain:(original-alternative)/total,
    originalWins:originalWins/total,alternativeWins:alternativeWins/total,tie:tie/total,peak};
}
module.exports={uncertainty};
