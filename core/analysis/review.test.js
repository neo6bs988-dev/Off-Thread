'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {review} = require('./review');
const {evaluate,report} = require('./challenge');

const input = {target:'private',revision:'1',y:[1,0,-1,null,1]};
const batch = {target:'private',revision:'1',source:'synthetic',
  entries:[4,1,0,2].map(index=>({index,p:[.2,.5,.3]}))};
const opts = {k:2,budget:8,policy:'impact',metric:'original',order:[2,1,4,0,3]};
const close = (a,b)=>assert.ok(Math.abs(a-b)<1e-12);

// Direct recount. Exhaust all singleton review choices.
function measure(y) {
  function distance(prefix) {
    const share = (a,x)=>a.filter(v=>v===x).length/a.length;
    return [1,-1,0,null].reduce((s,x)=>s+Math.abs(share(y,x)-share(prefix,x)),0)/2;
  }
  const original = distance(y.slice(0,2)), frozen = distance([y[2],y[1]]);
  return {original,frozen,improvement:original-frozen,supportAll:y.filter(v=>v===1).length/y.length};
}

test('all metrics match independent one-change enumeration without mutation',()=>{
  const saved = structuredClone([input,batch,opts]);
  for (const [metric,base] of Object.entries(measure(input.y))) {
    const rows = review(input,batch,{...opts,metric});
    assert.equal(rows.length,4);
    assert.ok(!JSON.stringify(rows).includes('private'));
    rows.forEach((row,j)=>{
      const changes = [1,-1,0].map(c=>{
        const y = input.y.slice();
        y[row.index] = c;
        return measure(y)[metric]-base;
      });
      const expected = fn=>changes.reduce((s,d,i)=>s+fn(d)*[.2,.5,.3][i],0);
      close(row.impact,expected(Math.abs));
      close(row.signed,expected(x=>x));
      close(row.maximum,Math.max(...changes.map(Math.abs)));
      assert.equal(row.rank,j+1);
      if (j) assert.ok(row.impact<=rows[j-1].impact);
    });
  }
  assert.deepEqual([input,batch,opts],saved);
});

test('budgets, stable ties, deterministic shuffle and no eligible rows',()=>{
  assert.deepEqual(review(input,batch,{...opts,budget:0}),[]);
  assert.deepEqual(review({...input,y:[null,null]},{...batch,entries:[]},{...opts,order:undefined}),[]);
  const ties = review(input,batch,{...opts,k:5});
  assert.deepEqual(ties.map(r=>r.index),[0,1,2,4]);
  for (const policy of ['random','observed','sensitive','uncertain','impact']) {
    const o = {...opts,policy,seed:9};
    const all = review(input,batch,o);
    assert.deepEqual(review(input,batch,{...o,budget:2}),all.slice(0,2));
    assert.equal(new Set(all.map(r=>r.index)).size,4);
    if (policy==='uncertain') assert.deepEqual(all.map(r=>r.index),[0,4,1,2]);
  }
});

test('reject malformed, stale, duplicate, missing, excluded and foreign predictions',()=>{
  const reject = patch=>assert.throws(()=>review(input,{...batch,...patch},opts),TypeError);
  for (const p of [[1,0],[1,0,0,0],[NaN,0,1],[Infinity,0,0],[.5,.6,0],[-1,1,1],['1',0,0]])
    reject({entries:[{index:4,p},...batch.entries.slice(1)]});
  for (const index of [1,3,5,-1,.5]) reject({entries:[{index,p:[1,0,0]},...batch.entries.slice(1)]});
  for (const patch of [{target:'x'},{revision:'x'},{source:'unknown'},{entries:[]}]) reject(patch);
  for (const patch of [{budget:-1},{budget:1.5},{budget:10001},{policy:'random'},
    {policy:'constructor'},{metric:'frozen',order:undefined},{metric:'typo'}])
    assert.throws(()=>review(input,batch,{...opts,...patch}),TypeError);
});

test('locked challenge includes wins, losses and harm from partial correction',()=>{
  const rows = evaluate();
  assert.equal(rows.length,12*36*2);
  const one = name=>policy=>rows.find(r=>r.name===name && r.budget===1 && r.policy===policy).gain;
  assert.ok(one('prefix')('impact')>one('prefix')('uncertain'));
  assert.ok(one('outside')('impact')<one('outside')('uncertain'));
  assert.ok(one('cancel')('uncertain')<0);
  assert.equal(report(rows).length,10);
});
