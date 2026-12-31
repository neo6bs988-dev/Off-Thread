const test = require('node:test');
const assert = require('node:assert/strict');
const { group } = require('./graph.js');
const row = (id, ...vector) => ({ id, vector });

test('two synthetic pairs and a one-way neighbor preserve the input order', () => {
  const rows = [row('a',2,0), row('b',0,1), row('c',1,0), row('d',0,4), row('e',1,1)];
  const before = structuredClone(rows);
  assert.deepEqual(group(rows, 1, 0.5), [0,1,0,1,null]);
  assert.deepEqual(rows, before);
});
test('equal similarities favor earlier input positions', () => {
  assert.deepEqual(group([row('z',1),row('y',1),row('x',1)],1,1),[0,0,null]);
});
test('no evidence stays unresolved', () => {
  assert.deepEqual(group([row('a',1,0),row('b',0,1)],2,0.1),[null,null]);
  assert.deepEqual(group([],1,0),[]);
});
test('reject ambiguous identifiers and malformed embeddings', () => {
  for (const bad of [row('a',1),row('b',0),row('b',NaN),row('b',1,0)]) {
    assert.throws(()=>group([row('a',1),bad],2,0));
  }
});
