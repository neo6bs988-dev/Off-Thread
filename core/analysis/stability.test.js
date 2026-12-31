'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {stability} = require('./stability');
const codes = [1,-1,0,null];
function score(y,o,k) {
  const freq = (xs,c)=>xs.filter(x=>x===c).length/xs.length;
  const d = xs=>codes.reduce((s,c)=>s+Math.abs(freq(xs.slice(0,k),c)-freq(y,c)),0)/2;
  return d(y)-d(o.map(i=>y[i]));
}

test('explicit assignment oracle and replay of witnesses',()=>{
  const examples = [
    [[1],[0]], [[0,0,0],[1,0,2]], [[1,-1,1,-1],[0,2,1,3]],
    [[1,1,-1,-1],[0,2,1,3]], [[1,1,-1,0,null],[2,3,0,1,4]],
    [[1,1,1,1,-1,-1,-1,-1],[0,4,1,5,2,6,3,7]],
    [[null,0,1,0,-1,1],[1,0,4,5,2,3]]
  ];
  const seen = new Set();
  for (const [y,o] of examples) for (let k=1;k<=y.length;k++)
    for (const [policy,count] of Object.entries({binary:2,resolved:3,stress:4})) {
      const r = stability(Object.freeze(y),Object.freeze(o),k,policy);
      assert.ok(Math.abs(score(y,o,k)-r.gain)<1e-12);
      const outcomes = [[],[],[]], allowed = codes.slice(0,count);
      function visit(z,start,d) {
        outcomes[d].push(score(z,o,k));
        if (d===2) return;
        for (let i=start;i<y.length;i++) if (allowed.includes(y[i]))
          for (const b of allowed) if (b!==y[i]) {
            const next = z.slice();
            next[i] = b;
            visit(next,i+1,d+1);
          }
      }
      visit(y,0,0);
      for (const goal of ['loss','reverse']) {
        const ok = g=>goal==='loss'?g<=1e-12:g< -1e-12;
        const expected = outcomes.findIndex(row=>row.some(ok));
        const {radius,edits} = r[goal];
        assert.equal(radius,expected<0?null:expected);
        seen.add(goal+radius);
        if (radius===null) continue;
        assert.equal(new Set(edits.map(e=>e.index)).size,radius);
        const changed = y.slice();
        for (const e of edits) {
          assert.equal(y[e.index],e.from);
          assert.ok(allowed.includes(e.to) && allowed.includes(e.from) && e.from!==e.to);
          changed[e.index] = e.to;
        }
        assert.ok(ok(score(changed,o,k)));
      }
    }
  for (const goal of ['loss','reverse']) for (const n of [0,1,2,null]) assert.ok(seen.has(goal+n));
});

test('ties, budget, repeated groups, malformed input and bounded work',()=>{
  const y=[1,1,-1,-1], o=[0,2,1,3];
  const r=stability(y,o,2,'binary',1);
  assert.equal(r.loss.radius,1);
  assert.equal(r.reverse.status,'NOT_FOUND_WITHIN_BUDGET');
  assert.equal(stability(y,o,2,'binary',0).loss.radius,null);
  for (const args of [[y,o,2,'binary',3],[y,o,0,'stress'],[y,[0,0,1,2],1,'stress'],
    [[1,NaN],[0,1],1,'stress'],[y,o,2,'constructor'],[Array(10001),Array(10001),1,'stress']])
    assert.throws(()=>stability(...args),TypeError);
  const full=stability(Array(10000).fill(1),Array.from({length:10000},(_,i)=>i),10000,'stress');
  assert.deepEqual(full.evaluated,[1,3,6]);
});

test('twelve-comment replay after prediction',()=>{
  const y=[1,1,1,-1,0,1,-1,null,-1,null,1,1];
  const {greedyIds}=require('../../demo/engine').measure({version:'ot-demo-1',target:'T',
    items:y.map((stance,i)=>({id:String(i),text:'same',stance}))});
  const r=stability(y,greedyIds.map(Number),3,'resolved');
  assert.deepEqual([r.original,r.frozen,r.gain,r.singleMin,r.loss.radius,r.reverse.radius],
    [.5,.25,.25,-1/12,1,1]);
});
