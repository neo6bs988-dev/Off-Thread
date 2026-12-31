'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {evaluate,summarize,plan} = require('./challenge-v2');

test('entropy and smallest top-two margin are distinct, stable and exclude unresolved',()=>{
  const entries = [[.51,.49,0],[.5,.25,.25],[.51,.49,0]].map((p,index)=>({p,index}));
  const order = policy=>plan({y:[1,1,1,null]},{entries},1,policy,0);
  assert.deepEqual(order('entropy'),[1,0,2]);
  assert.deepEqual(order('margin'),[0,2,1]);
});

test('equal budgets, independent hand examples, complete regime accounting',()=>{
  const rows = evaluate();
  assert.equal(rows.length,12*38*3);
  const pick = (name,policy)=>rows.find(r=>r.name===name && r.policy===policy && r.budget===1);
  assert.equal(pick('cancel','uncertain').initial,0);
  assert.ok(pick('cancel','uncertain').gain<0);
  assert.equal(pick('outside','uncertain').residual,0);
  assert.ok(pick('outside','observed').residual>0);
  for (const r of rows) {
    assert.ok(r.hits>=0 && r.hits<=r.budget && r.residual>=0 && r.residual<=1);
    if (r.name==='clean') assert.equal(r.gain,0);
  }
  const summary = summarize(rows,true);
  assert.equal(summary.length,21);
  for (const r of summary) {
    assert.equal(r.regimes.length,12);
    assert.equal(r.impactWTL.split('/').reduce((s,x)=>s+Number(x),0),12);
    assert.ok(Math.abs(r.mean-r.regimes.reduce((s,x)=>s+x.residual,0)/12)<1e-12);
  }
});
