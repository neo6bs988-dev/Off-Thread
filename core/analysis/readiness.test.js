'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {run,audit}=require('./readiness');
const key={revision:'r1',target:'park',targetRevision:'v1'};
const rows=['yes','no','neutral','uncertain'].map((text,i)=>({id:'c'+i,text}));
const item={...key,source:'thread',targetText:'Allow concerts?',platform:'forum',group:'g',kind:'synthetic',
  language:'en',context:'observed',rights:'authored',permitted:'evaluation',
  unit:'comment',topicIds:['c1'],split:'public-synthetic',rows};
const manifest={dataset:'lab',version:'1',items:[item]};
const span=quote=>({start:0,end:quote.length,quote});
const record={...key,version:'a1',rows:rows.map(({id,text},i)=>({
  id,votes:['a','b'].map(by=>({by,label:[1,-1,0,null][i],span:span(text)}))
}))};
function predict(input){
  assert.deepEqual(Object.keys(input).sort(),['revision','rows','target','targetRevision','targetText']);
  return {...input,source:'synthetic',modelVersion:'constant-v1',
    rows:input.rows.map(({id,text})=>({id,p:[.5,.3,.2],span:span(text)}))};
}
const score=(r=record,f=predict)=>run(manifest,['r1'],'r1',r,f,50);

test('fixed synthetic predictor is blind and leaves inputs unchanged',async()=>{
  const before=structuredClone([manifest,record]);
  const out=await score();
  assert.equal(out.agreement,1);
  assert.equal(out.metrics.scored,3);
  assert.equal(out.metrics.macroF1,1/6);
  assert.deepEqual([manifest,record],before);
});
test('disagreement requires independent resolution, including abstention',async()=>{
  const copy=structuredClone(record);
  copy.rows[0].votes[1].label=null;
  await assert.rejects(score(copy));
  copy.rows[0].decision={by:'c',label:null,reason:'ambiguous',span:span('yes')};
  const out=await score(copy);
  assert.equal(out.agreement,.75);
  assert.deepEqual(out.conflicts,['c0']);
  assert.equal(out.metrics.scored,2);
});
test('reject missing inventory, source and normalized duplicate leakage',()=>{
  assert.throws(()=>audit(manifest,['r1','r2']));
  const other={...item,revision:'r2',group:'g2',split:'dev',unit:'article',
    rows:[{id:'c1',text:'article'}]};
  const check=()=>audit({...manifest,items:[item,other]},['r1','r2']);
  assert.throws(check);
  other.source='other';
  assert.equal(check().discussions,2);
  other.rows[0].text=' YＥS! ';
  assert.throws(check);
});
test('reject stale target, invalid evidence, invalid probabilities and timeout',async()=>{
  for(const patch of [{targetRevision:'v0'},{source:'model'}])
    await assert.rejects(score(record,x=>({...predict(x),...patch})));
  for(const patch of [{p:[1,1,0]},{span:span('wrong')},{p:null}])
    await assert.rejects(score(record,x=>{
      const out=predict(x);
      Object.assign(out.rows[0],patch);
      return out;
    }));
  await assert.rejects(score(record,()=>new Promise(()=>{})),/unavailable/);
});

test('missing topic slots cannot bypass membership validation',()=>{
  assert.throws(()=>audit({...manifest,items:[{...item,topicIds:Array(1)}]},['r1']));
});

test('changing gold cannot change dependence outputs',async()=>{
  const copy=structuredClone(record);
  for(const vote of copy.rows[0].votes) vote.label=-1;
  const a=await score(), b=await score(copy);
  assert.equal(a.metrics.dependence.method,'exact');
  assert.notEqual(a.metrics.macroF1,b.metrics.macroF1);
  assert.deepEqual(a.metrics.dependence,b.metrics.dependence);
});
