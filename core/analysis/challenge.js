'use strict';
// Frozen synthetic protocol v1. No scoring parameters learned from these rows.
// + support, - oppose, ? insufficient evidence. Each digit = flip probability / 0.1.
const cases = [
  ['uniform','++----','-+----',1,'333333'],
  ['aligned','++----','++-+--',1,'111911'],
  ['misleading','++----','-+----',1,'191111'],
  ['prefix','++----','-+----',1,'351111'],
  ['outside','++----','++--+-',1,'311151'],
  ['redundant','++----','++++--',2,'119811'],
  ['cancel','++----','+--+--',1,'191811'],
  ['imbalanced','+++++++-','-++++++-',1,'25111111'],
  ['equal','++--','+---',2,'1511'],
  ['unresolved','++?---','-+?---',1,'350111'],
  ['clean','++----','++----',1,'111111'],
  ['mixed','+-++--','--+++-',2,'351141']
];
const {review} = require('./review');
const decode = s=>Array.from(s,c=>({'+':1,'-':-1,'?':null})[c]);
function tvd(y,k) {
  const share = (a,c)=>a.filter(x=>x===c).length/a.length;
  return [1,-1,0,null].reduce((t,c)=>t+Math.abs(share(y,c)-share(y.slice(0,k),c)),0)/2;
}

function evaluate() {
  const rows = [];
  for (const [name,start,key,k,digits] of cases) {
    const y = decode(start);
    const entries = y.flatMap((x,index)=>{
      const q = Number(digits[index])/10;
      return x===null ? [] : [{index,p:x===1?[1-q,q,0]:[q,1-q,0]}];
    });
    const input = {target:'t',revision:'v1',y};
    const predictions = {target:'t',revision:'v1',source:'synthetic',entries};
    const plans = [];
    for (const policy of ['observed','random','uncertain','sensitive','impact']) {
      const runs = policy==='random'?32:1;
      for (let seed=1;seed<=runs;seed++) {
        const selected = review(input,predictions,{policy,k,budget:2,metric:'original',seed});
        plans.push({policy,selected,runs});
      }
    }
    // Only the evaluator reads the answer key. All rankings already fixed.
    const truth = decode(key), goal = tvd(truth,k);
    const initial = Math.abs(tvd(y,k)-goal);
    for (const {policy,selected,runs} of plans) {
      const corrected = y.slice();
      let hits = 0;
      selected.forEach(({index},j)=>{
        hits += Number(y[index]!==truth[index]);
        corrected[index] = truth[index];
        const residual = Math.abs(tvd(corrected,k)-goal);
        rows.push({name,policy,budget:j+1,runs,initial,residual,hits,gain:initial-residual});
      });
    }
  }
  return rows;
}

function report(rows) {
  const result = [];
  for (const budget of [1,2]) {
    const group = rows.filter(r=>r.budget===budget);
    for (const policy of new Set(group.map(r=>r.policy))) {
      const subset = group.filter(r=>r.policy===policy);
      const mean = field=>subset.reduce((s,r)=>s+r[field]/r.runs,0)/cases.length;
      const counts = [0,0,0];
      for (const [name] of cases) {
        const ours = group.find(r=>r.name===name && r.policy==='impact').gain;
        const other = subset.filter(r=>r.name===name).reduce((s,r)=>s+r.gain/r.runs,0);
        counts[Math.abs(ours-other)<1e-12?1:ours>other?0:2]++;
      }
      result.push({budget,policy,initial:mean('initial'),gain:mean('gain'),residual:mean('residual'),
        worst:Math.max(...subset.map(r=>r.residual)),yield:mean('hits')/budget,impactWTL:counts.join('/')});
    }
  }
  return result;
}
if (require.main===module) console.table(report(evaluate()).map(row=>
  Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(5):v]))));
module.exports = {evaluate,report};
