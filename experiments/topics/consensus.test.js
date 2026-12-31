const {test} = require('node:test');
const assert = require('node:assert/strict');
const {consensus} = require('./consensus');
const row=(id,text,labels)=>({id,text,labels});
const rules=[{name:'통학 시간에 관한 의견',terms:['통학','등교']}];
const rows=[row('a','통학이 길다',[1,3,0]), row('b','등교 시간',[1,3,0]),
  row('c','급식',[1,2,1]),row('d','급식',[2,2,1]),row('e','통학',[3,4,5])];

test('permutation invariant, grounded names, singleton preserved',()=>{
  const out=consensus(rows,rules);
  assert.deepEqual(out,consensus(rows.map(r=>({...r,labels:r.labels.map(x=>99-x)})),rules));
  assert.deepEqual(out.groups.map(g=>g.name),[rules[0].name,null]);
  assert.deepEqual(out.groups[0].evidence,[{id:'a',term:'통학'},{id:'b',term:'등교'}]);
  assert.deepEqual(out.unresolved,['e']);
  assert.equal(out.groups[1].minimum,2/3);
});
test('bridge cannot join endpoints with low agreement',()=>{
  const x=[row('1','',[1,1,2]),row('2','',[1,1,1]),row('3','',[2,1,1])];
  assert.deepEqual(consensus(x,[]).groups[0].ids,['1','2']);
});
test('conflicting rules and one repeated mention abstain',()=>{
  assert.equal(consensus(rows,[...rules,{name:'시간',terms:['통학','시간']}]).groups[0].name,null);
  assert.equal(consensus(rows,[{name:'시간',terms:['시간']}]).groups[0].name,null);
});
test('reject duplicate IDs, missing IDs and inconsistent runs',()=>{
  for(const bad of [rows[0],row('','',[1,2,3]),row('x','',[1]),row('x','',[null,1,2])])
    assert.throws(()=>consensus([...rows,bad],[]));
});
