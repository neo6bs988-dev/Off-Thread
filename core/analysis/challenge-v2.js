'use strict';
const {review} = require('./review');

// Public frozen v2. No answer key is used to construct probabilities.
// Digits select current-label probability and a cyclic split of remaining mass.
const fixtures = [
  ['aligned','++--00',2,'818888','+0--00'],
  ['outside','++--00',1,'588818','++--+0'],
  ['overconfident','++-0-0++',2,'99999999','-+-0-0++'],
  ['underconfident','0+-0+-',3,'333333','0+-0+0'],
  ['misleading','+-00++--',1,'91888888','0-00++--'],
  ['cancel','++---0',1,'818188','+--+-0'],
  ['correlated','++00--++',2,'44779999','--00--++'],
  ['shift','000-++--++',3,'9991117777','+++--+--++'],
  ['unresolved','?0++-?-0',3,'04188088','?-0+-?-0'],
  ['imbalanced','+++++++-00',4,'8877111199','+++++++000'],
  ['clean','0-+?0-',2,'314018','0-+?0-'],
  ['tail','00--++?0+-',4,'8888840111','00--++?--0']
];
const decode = s=>Array.from(s,c=>({'+':1,'-':-1,'0':0,'?':null})[c]);
const strategies = ['observed','random','uncertain','entropy','margin','sensitive','impact'];
const seeds = Array.from({length:32},(_,i)=>Math.imul(i+1,2654435761)>>>0);

function predict(y,digits) {
  return y.flatMap((label,index)=>{
    if (label===null) return [];
    const current = [1,-1,0].indexOf(label);
    const q = Number(digits[index])/10;
    const p = [0,0,0], split = [.2,.5,.8][index%3];
    p[current]=q;
    p[(current+1)%3]=(1-q)*split;
    p[(current+2)%3]=(1-q)*(1-split);
    return [{index,p}];
  });
}

function plan(input,batch,k,policy,seed) {
  if (policy!=='entropy' && policy!=='margin')
    return review(input,batch,{metric:'original',policy,k,budget:3,seed}).map(r=>r.index);
  return batch.entries.map(({index,p})=>{
    const [a,b] = p.slice().sort((x,y)=>y-x);
    const entropy = -p.reduce((s,x)=>x?s+x*Math.log2(x):s,0);
    return {index,score:policy==='margin'?b-a:entropy};
  }).sort((a,b)=>b.score-a.score || a.index-b.index).slice(0,3).map(r=>r.index);
}

function tvd(y,k) {
  const fraction = (xs,c)=>xs.filter(x=>x===c).length/xs.length;
  return [1,-1,0,null].reduce((s,c)=>s+Math.abs(fraction(y,c)-fraction(y.slice(0,k),c)),0)/2;
}

function evaluate() {
  const rows = [];
  for (const [name,start,k,digits,key] of fixtures) {
    const y = decode(start);
    const input = {target:'synthetic',revision:name,y};
    const batch = {target:input.target,revision:name,source:'synthetic',entries:predict(y,digits)};
    const plans = strategies.flatMap(policy=>(policy==='random'?seeds:[0]).map(seed=>
      ({policy,seed,indices:plan(input,batch,k,policy,seed)})));
    const truth = decode(key), goal = tvd(truth,k);
    const initial = Math.abs(tvd(y,k)-goal);
    for (const {policy,seed,indices} of plans) {
      const z = y.slice();
      let hits = 0;
      indices.forEach((i,j)=>{
        hits+=Number(z[i]!==truth[i]);
        z[i]=truth[i];
        const residual = Math.abs(tvd(z,k)-goal);
        rows.push({name,policy,seed,budget:j+1,initial,residual,gain:initial-residual,hits});
      });
    }
  }
  return rows;
}

const mean = xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
function summarize(rows,detail=false) {
  const output = [];
  for (const budget of [1,2,3]) {
    const cases = fixtures.map(([name])=>{
      const group = rows.filter(r=>r.name===name && r.budget===budget);
      return Object.fromEntries(strategies.map(p=>[p,group.filter(r=>r.policy===p)]));
    });
    for (const policy of strategies) {
      const sample = cases.flatMap(c=>c[policy]);
      const errors = sample.map(r=>r.residual).sort((a,b)=>a-b);
      const mid = errors.length/2, counts = [0,0,0];
      for (const c of cases) {
        const diff = mean(c[policy].map(r=>r.residual))-c.impact[0].residual;
        counts[Math.abs(diff)<1e-12?1:diff>0?0:2]++;
      }
      output.push({budget,policy,mean:mean(errors),median:(errors[mid-1]+errors[mid])/2,
        worst:errors.at(-1),gain:mean(sample.map(r=>r.gain)),
        harm:mean(sample.map(r=>Number(r.gain< -1e-12))),yield:mean(sample.map(r=>r.hits/budget)),
        impactWTL:counts.join('/'),...(detail?{regimes:cases.map(c=>({
          name:c[policy][0].name,residual:mean(c[policy].map(r=>r.residual))}))}:{})});
    }
  }
  return output;
}
if (require.main===module) console.log(JSON.stringify(summarize(evaluate(),true),null,2));
module.exports = {evaluate,summarize,plan};
