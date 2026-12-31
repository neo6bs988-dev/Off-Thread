'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {measure, session} = require('./engine');
const categories = [1,-1,0,null];

function fixture(values) {
  return {version:'ot-demo-1', target:'점심시간', items:values.map((stance,i) =>
    ({id:'댓글-'+(1001+17*i), text:'같은 글 🌱', stance}))};
}

// Recount each prefix independently. TVD is the largest event probability gap.
function verify(values) {
  const input = fixture(values);
  const before = structuredClone(input);
  const r = measure(input);
  assert.deepEqual(measure(input),r);
  assert.deepEqual(input,before);
  const n = values.length;
  const queues = categories.map(c=>input.items.filter(row=>row.stance===c));
  const totals = queues.map(q=>q.length);
  const sorted = [];
  const used = [0,0,0,0];
  for(let k=1;k<=n;k++) {
    const priority = categories.map((_,i)=>i).filter(i=>queues[i].length);
    const deficit = i=>totals[i]*k-used[i]*n;
    priority.sort((a,b)=>deficit(b)-deficit(a)||a-b);
    const pick = priority[0];
    used[pick]++;
    sorted.push(queues[pick].shift());
  }
  assert.deepEqual(r.greedyIds,sorted.map(x=>x.id));
  assert.deepEqual(Object.values(r.counts),totals);
  for(const [rows,series] of [[sorted,r.greedyTvd],[input.items,r.originalTvd]]) {
    assert.equal(series.length,n);
    for(let k=1;k<=n;k++) {
      const prefix = rows.slice(0,k);
      let gap = 0;
      for(let i=0;i<4;i++) {
        const count = prefix.filter(x=>x.stance===categories[i]).length;
        gap += Math.max(0,count/k-totals[i]/n);
      }
      assert.ok(series[k-1]>=0 && series[k-1]<=1);
      assert.ok(Math.abs(gap-series[k-1])<=1e-12,
        JSON.stringify({values,k,expected:gap,observed:series[k-1]}));
    }
    if(n) assert.equal(series.at(-1),0);
  }
}

test('all ordered stance sequences through length five',()=>{
  for(let n=0;n<=5;n++) for(let i=0;i<4**n;i++)
    verify(Array.from({length:n},(_,j)=>categories[Math.floor(i/4**j)%4]));
});

test('seeded shuffles, missing categories, imbalance and unresolved input',()=>{
  let seed = 20261229;
  for(const n of [12,31,100,257]) {
    const rows = Array.from({length:n},(_,i)=>categories[i%4]);
    verify(rows);
    for(let i=n-1;i>0;i--) {
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      const j = seed%(i+1);
      [rows[i],rows[j]] = [rows[j],rows[i]];
    }
    verify(rows);
    verify([...Array(n-1).fill(1),null]);
    verify(Array(n).fill(null));
  }
});

test('errors locate fields without repeating source content',()=>{
  const data = fixture([1,0]);
  data.items[1].id = data.items[0].id;
  assert.throws(()=>measure(data),{message:'Invalid id at item 1'});
  const row = {id:'a',originalIndex:0,targetId:'other',stance:'unresolved',text:'private',evidence:[]};
  const batch = {schemaVersion:'0.1',discussionId:'d',target:{id:'t',text:'T'},comments:[row]};
  assert.throws(()=>session(batch),{message:'Invalid targetId at item 0'});
  row.targetId='t';
  assert.throws(()=>session(batch),{message:'Invalid uncertaintyReason at item 0'});
  row.uncertaintyReason='missing parent';
  row.evidence=['absent'];
  assert.throws(()=>session(batch),{message:'Invalid evidence at item 0'});
});
