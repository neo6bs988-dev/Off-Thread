const test = require('node:test');
const assert = require('node:assert/strict');
const { summarize } = require('./candidates');
const sample = ['급식 가격','급식 메뉴','급식 비용','통학 버스','통학 시간','기타'].map((text,i) => ({
  id: String(i), text, vector: [Number(i<3),Number(i>=3 && i<5),Number(i===5)]
}));

test('first three miss a topic, isolated row stays in both full counts and IDs', () => {
  const before = structuredClone(sample);
  const r = summarize(sample);
  assert.deepEqual(r.topics.map(t=>[t.name,t.count,t.first,t.representative]),
    [['급식',3,3,'0'],['통학',2,0,'3']]);
  assert.deepEqual(r.unresolved.ids,['5']);
  assert.equal(r.n,6);
  assert.equal(r.depth,3);
  assert.equal(r.topics[0].gap,0.5);
  assert.equal(r.topics[0].margin,1);
  assert.deepEqual(sample,before);
});

test('depth changes only the prefix, not membership', () => {
  const r = summarize(sample,100);
  assert.equal(r.depth,6);
  assert.ok([...r.topics,r.unresolved].every(t=>t.gap===0));
  assert.deepEqual(r.topics.map(t=>t.ids),summarize(sample).topics.map(t=>t.ids));
});

test('singletons and empty inputs are accounted for', () => {
  assert.equal(summarize([]).n,0);
  assert.equal(summarize(sample.slice(-1)).unresolved.count,1);
  assert.equal(summarize(sample.slice(0,3)).topics.length,1);
});

test('ambiguous or invalid inputs fail closed', () => {
  for (const vector of [[0,0,0],[1],[NaN,1,2]]) {
    assert.throws(()=>summarize([...sample,{id:'bad',text:'x',vector}]));
  }
  assert.throws(()=>summarize([...sample,sample[0]]));
  assert.throws(()=>summarize(sample,-1));
});

test('flag a dominant candidate rather than reporting a reliable split', () => {
  const r = summarize([...sample.slice(0,3),sample[5]]);
  assert.equal(r.dominant,true);
  assert.equal(summarize(sample).dominant,false);
});

test('prefer a balanced cut over a single outlier split when available', () => {
  const rows=[[1,0],[1,0],[1,0.1],[1,0.1],[-1,0]].map((vector,i)=>({id:String(i),text:'',vector}));
  const r=summarize(rows);
  assert.equal(r.topics.length,2);
  assert.equal(r.unresolved.count,1);
  assert.equal(r.topics[0].name,null);
});
