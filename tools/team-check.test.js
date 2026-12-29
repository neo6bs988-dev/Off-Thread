const test = require('node:test');
const assert = require('node:assert/strict');
const check = require('./team-check');
const a = {id:'OT-101',owner:'C',reviewer:'A',outcome:'normalize',paths:['core/input']};
const b = {id:'OT-203',owner:'B',reviewer:'D',outcome:'rank',paths:['core/rank']};
test('independent responsibilities',()=>check([a,b],a.id,['core/input/a.js']));
for(const change of [{id:a.id},{outcome:' Normalize '},{reviewer:'b'},
  {paths:['core']},{paths:['Core/input/a']},{paths:['../demo']},{paths:[]}])
  test(JSON.stringify(change),()=>assert.throws(()=>check([a,{...b,...change}],a.id)));
test('similar prefix is outside task',()=>assert.throws(()=>check([a],a.id,['core/input2/x'])));
test('unknown assignment',()=>assert.throws(()=>check([a],b.id)));
