'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {analyze, analyzeReplay} = require('./sensitivity');
const replay = require('../../demo/engine');

const policies = {binary:[1,-1], resolved:[1,-1,0], stress:[1,-1,0,null]};
const close = (x,y) => assert.ok(Number.isFinite(x) && Math.abs(x-y)<1e-12);

// Rebuild both distributions from scratch, including the frozen permutation.
function metrics(y,k,order) {
  const share = (a,c) => a.filter(x=>x===c).length/a.length;
  const tvd = a => policies.stress.reduce((s,c)=>
    s+Math.abs(share(a.slice(0,k),c)-share(y,c)),0)/2;
  const original = tvd(y), frozen = tvd(order.map(i=>y[i]));
  return {supportAll:share(y,1),original,frozen,improvement:original-frozen};
}

test('binary hand calculation excludes baseline and retains ties',()=>{
  const y = [1,1,-1,-1];
  const {original:m} = analyze(y,2,'binary').metrics;
  assert.deepEqual([m.baseline,m.min,m.max,m.maxAbs,m.tieCount],[.5,.25,.25,.25,4]);
  assert.deepEqual(m.witnesses.map(w=>w.index),[0,1,2,3]);
  assert.equal(analyze(y,2,'stress').metrics.original.max,.5);
});

test('independent recount across policies, depths and frozen orders',()=>{
  for (const y of [[1],[null],[0,0,0],[null,null],[1,1,-1,-1],[0,null,1,-1,1],[null,0,-1,0,1,null]]) {
    const order = y.map((_,i)=>y.length-1-i);
    for (let k=1;k<=y.length;k++) for (const [policy,cats] of Object.entries(policies)) {
      const base = metrics(y,k,order), cases = [];
      y.forEach((a,i)=>{
        if (cats.includes(a)) for (const b of cats) if (a!==b) {
          const z = y.slice();
          z[i] = b;
          cases.push({i,b,...metrics(z,k,order)});
        }
      });
      const r = analyze(Object.freeze(y),k,policy,Object.freeze(order));
      assert.equal(r.evaluated,cases.length);
      for (const [key,x] of Object.entries(base)) {
        const m = r.metrics[key];
        close(m.baseline,x);
        if (!cases.length) {
          assert.deepEqual([m.min,m.max,m.maxAbs,m.tieCount],[null,null,null,0]);
          continue;
        }
        const values = cases.map(c=>c[key]);
        close(m.min,Math.min(...values));
        close(m.max,Math.max(...values));
        const worst = Math.max(...values.map(v=>Math.abs(v-x)));
        close(m.maxAbs,worst);
        const ties = cases.filter(c=>Math.abs(Math.abs(c[key]-x)-worst)<1e-12);
        assert.equal(m.tieCount,ties.length);
        assert.deepEqual(m.witnesses.map(w=>[w.index,w.to]),ties.slice(0,16).map(c=>[c.i,c.b]));
        m.witnesses.forEach((w,i)=>close(w.delta,ties[i][key]-x));
      }
      assert.ok(r.metrics.supportAll.maxAbs<=1/y.length);
      if (k===y.length) assert.equal(r.metrics.original.maxAbs ?? 0,0);
    }
  }
});

test('validated replay, repeated text, ID renaming, category symmetry and purity',()=>{
  const y = [0,1,null,-1,1];
  const input = {version:'ot-demo-1',target:'private',items:y.map((stance,i)=>({id:String(i),text:'private',stance}))};
  const saved = structuredClone(input);
  const r = analyzeReplay(input,2,'stress');
  assert.deepEqual(input,saved);
  assert.equal(JSON.stringify(r).includes('private'),false);
  assert.equal(r.metrics.frozen.baseline,replay.measure(input).greedyTvd[1]);
  input.items.forEach(row=>row.id='new'+row.id);
  assert.deepEqual(analyzeReplay(input,2,'stress'),r);
  const swapped = y.map(x=>x ? -x : x);
  const m = analyze(swapped,2,'stress').metrics.original;
  for (const key of ['baseline','min','max','maxAbs']) assert.equal(m[key],r.metrics.original[key]);
  input.items[1].id=input.items[0].id;
  assert.throws(()=>analyzeReplay(input,2,'stress'),TypeError);
});

test('reject malformed and over-budget data, cap equal witnesses',()=>{
  for (const args of [[[],1],[[1],0],[[1],2],[[1],.5],[[1],NaN],[[NaN],1],[['1'],1],
    [Array(2),1],[Array(10001),1]]) assert.throws(()=>analyze(...args,'stress'));
  assert.throws(()=>analyze([1],1,'constructor'));
  for (const p of [[0],[0,0],[0,2],[0,.5],null]) assert.throws(()=>analyze([1,0],1,'stress',p));
  const m = analyze(Array(10).fill(1),10,'stress').metrics.original;
  assert.deepEqual([m.tieCount,m.truncated,m.witnesses.length],[30,true,16]);
});

test('convert one labelled discussion and reject foreign targets upstream',()=>{
  const batch = {schemaVersion:'0.1',discussionId:'d',target:{id:'t',text:'proposal'},
    comments:[{id:'01',targetId:'t',originalIndex:0,text:'yes',stance:'support',evidence:['yes']}]};
  assert.deepEqual(analyzeReplay(replay.convert(batch),1,'stress'),analyze([1],1,'stress',[0]));
  batch.comments[0].targetId='other';
  assert.throws(()=>replay.convert(batch),TypeError);
});
