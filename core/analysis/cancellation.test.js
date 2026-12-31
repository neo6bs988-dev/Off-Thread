'use strict';
// Public stress test, not a holdout. Reuse the adverse six-row fixture.
// Budget one. Equal weight over all 64 binary keys. Lower mean absolute
// fixed-order gain error wins. First index breaks exact risk ties.
const test=require('node:test');
const assert=require('node:assert/strict');
const {review}=require('./review');
const {stability}=require('./stability');
const y=[1,1,-1,-1,0,0], order=[0,2,1,3,4,5], k=2;
const classes=[1,-1,0];
const input={target:'vote',revision:'r1',y};
const entries=y.map((v,index)=>({index,p:classes.map(c=>c===v ? .8 : .1)}));
const batch={target:'vote',revision:'r1',source:'synthetic',entries};
const impact=()=>review(input,batch,{policy:'impact',metric:'improvement',budget:1,k,order})[0].index;

// Research only. Enumerate 3^6 possible worlds assuming independent errors.
// Integer weights use the fixture's tenths. Gains lie on the 1/24 grid.
const ticks=v=>Math.round(stability(v,order,k,'resolved',0).gain*24);
function minimumRisk(){
  const risk=y.map(()=>0);
  const gains=y.map((_,i)=>classes.map(c=>ticks(y.with(i,c))));
  for(let w=0;w<729;w++){
    const digits=y.map((_,i)=>Math.floor(w/3**i)%3);
    const weight=digits.reduce((s,d,i)=>s*Math.round(10*entries[i].p[d]),1);
    const truth=ticks(digits.map(d=>classes[d]));
    digits.forEach((d,i)=>{risk[i]+=weight*Math.abs(gains[i][d]-truth);});
  }
  return risk.indexOf(Math.min(...risk));
}

// Independent scorer using direct proportions, with no access from selectors.
function score(v){
  function distance(prefix){
    const share=(a,c)=>a.filter(x=>x===c).length/a.length;
    return classes.reduce((s,c)=>s+Math.abs(share(prefix,c)-share(v,c)),0)/2;
  }
  const gain=distance(v.slice(0,k))-distance(order.slice(0,k).map(i=>v[i]));
  assert.ok(Math.abs(ticks(v)/24-gain)<1e-12);
  return gain;
}

test('compare frozen review plans on every binary key including mask 28',()=>{
  const selected=[0,impact(),minimumRisk()];
  const sums=[0,0,0];
  const outcomes=[0,0,0];
  for(let mask=0;mask<64;mask++){
    const gold=y.map((_,i)=>mask>>i&1 ? 1 : -1);
    const truth=score(gold);
    const errors=selected.map(i=>Math.abs(score(y.with(i,gold[i]))-truth));
    errors.forEach((e,i)=>{sums[i]+=e;});
    outcomes[1+Math.sign(Math.round(24*(errors[2]-errors[1])))]++;
    if(mask===28) assert.ok(Math.abs(errors[1]-.5)<1e-12);
  }
  assert.equal(outcomes.reduce((a,b)=>a+b),64);
  console.log({selected,mean:sums.map(s=>s/64),outcomes});
});

if(require.main===module && process.argv.includes('--time')){
  for(const select of [impact,minimumRisk]){
    for(let i=0;i<10;i++) select();
    const ms=Array.from({length:51},()=>{
      const t=performance.now();
      select();
      return performance.now()-t;
    }).sort((a,b)=>a-b);
    console.log(select.name,{median:ms[25],p95:ms[48]});
  }
}
