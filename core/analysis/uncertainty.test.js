'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {uncertainty}=require('./uncertainty');
const {reveal}=require('../../demo/lab/server');
const codes=[1,-1,0];
const meta={target:'fixture',revision:'r1'};
function setup(y,order,k=3){
  const entries=y.flatMap((v,index)=>v===null?[]:[{index,p:codes.map(c=>c===v ? .8 : .1)}]);
  return [{...meta,y},{...meta,source:'synthetic',entries},order,k];
}

// Independent exhaustive oracle. Integer cross products avoid floating ties.
function oracle({y},{entries},order,k){
  const z=y.slice(),n=y.length;
  const out={original:0,alternative:0,gain:0,originalWins:0,alternativeWins:0,tie:0};
  function visit(i,mass){
    if(i<entries.length){
      const {index,p}=entries[i];
      for(let j=0;j<3;j++){
        z[index]=codes[j];
        visit(i+1,mass*p[j]);
      }
      return;
    }
    const count=(xs,v)=>xs.filter(x=>x===v).length;
    const distance=xs=>[...codes,null].reduce((s,v)=>
      s+Math.abs(n*count(xs,v)-k*count(z,v)),0);
    const a=distance(z.slice(0,k)),b=distance(order.slice(0,k).map(j=>z[j]));
    out.original+=mass*a/(2*n*k);
    out.alternative+=mass*b/(2*n*k);
    out.gain+=mass*(a-b)/(2*n*k);
    out[a===b?'tie':a<b?'originalWins':'alternativeWins']+=mass;
  }
  visit(0,1);
  return out;
}
function compare(args){
  const expected=oracle(...args), actual=uncertainty(...args);
  for(const key of Object.keys(expected)) assert.ok(Math.abs(expected[key]-actual[key])<1e-10,key);
  assert.ok(Math.abs(actual.tie+actual.originalWins+actual.alternativeWins-1)<1e-10);
}
test('joint exposure agrees with exhaustive labels on every lab discussion',()=>{
  for(const {id} of require('../../demo/lab/cases')){
    const {y,order}=reveal(50,50,id);
    const args=setup(y,order);
    compare(args);
    for(const e of args[1].entries) e.p=codes.map(c=>c===y[e.index] ? .6 : .2);
    compare(args);
  }
});
test('unequal probabilities, fixed unknowns and every prefix',()=>{
  for(let k=1;k<=5;k++){
    const args=setup([null,0,1,-1,null],[3,0,4,2,1],k);
    args[1].entries[1].p=[.33,.22,.45];
    compare(args);
    compare(setup([null,null,null],[2,1,0],Math.min(3,k)));
  }
});
test('reject stale, missing, oversized or non-synthetic inputs',()=>{
  const args=setup([1,0,-1,null],[1,2,0,3]);
  for(const patch of [{revision:'old'},{entries:[]},{source:'model'}])
    assert.throws(()=>uncertainty(args[0],{...args[1],...patch},args[2],3));
  assert.throws(()=>uncertainty(...setup(Array(13).fill(1),Array.from({length:13},(_,i)=>i))));
});
if(process.argv.includes('--time')){
  const {y,order}=reveal(50,50);
  const args=setup(y,order);
  console.log(uncertainty(...args));
  for(const fn of [uncertainty,oracle]){
    fn(...args);
    const times=Array.from({length:11},()=>{
      const t=performance.now();
      fn(...args);
      return performance.now()-t;
    }).sort((a,b)=>a-b);
    console.log(fn.name,times[5],times[10]);
  }
}
