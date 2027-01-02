'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {joint,target}=require('./joint');
const {bounds}=require('./missing');

test('joint endpoints vs all 256 worlds including overlap and exterior errors',()=>{
  for(let s=0;s<100;s++){
    const v=Array.from({length:8},(_,i)=>[null,0,1][(s+i*i+Math.floor(s/(i+1)))%3]);
    const h=v.flatMap((x,i)=>x!==null&&i%2?[i]:[]);
    const alt=[s%4,4,5];
    for(const a of [0,1]) for(const b of [0,1]){
      const r=joint(v,alt,h,a,b);
      if(!a&&!b) assert.deepEqual(r.gain,bounds(v,alt).gain);
      const gains=[],rates=[];
      for(let m=0;m<256;m++){
        const x=v.map((_,i)=>(m>>i)&1);
        const errors=x.flatMap((y,i)=>v[i]!==null&&v[i]!==y?[i]:[]);
        const human=errors.filter(i=>h.includes(i)).length;
        if(human>b||errors.length-human>a) continue;
        const p=x.reduce((u,w)=>u+w)/8;
        const dist=ids=>Math.abs(ids.reduce((u,i)=>u+x[i],0)/3-p);
        rates.push(p);
        gains.push(dist([0,1,2])-dist(alt));
      }
      for(const [values,pair] of [[rates,r.prevalence],[gains,r.gain]]){
        assert.ok(Math.abs(Math.min(...values)-pair[0])<1e-12);
        assert.ok(Math.abs(Math.max(...values)-pair[1])<1e-12);
      }
    }
  }
});
test('limits and invalid provenance',()=>{
  const alt=[3,4,5],v=Array(1000).fill(null);
  assert.equal(joint(v,alt).states,64);
  assert.throws(()=>target(v,alt,[],0,0));
  assert.throws(()=>joint(v,alt,[3]));
  assert.throws(()=>joint(Array(9),alt));
  assert.throws(()=>joint(v,alt,[],2));
});

test('school emergency tie can move either way with one mistake',()=>{
  const data=require('../../demo/lab/semantic').replay();
  const bits=require('./missing').school(data.rows,'school_phones.emergency','hybrid').with(2,0).with(6,1);
  const alt=[0,3,6];
  assert.equal(bounds(bits,alt).decision,'tie');
  assert.equal(bounds(bits.with(3,1),alt).decision,'original');
  assert.equal(bounds(bits.with(2,1),alt).decision,'alternative');
  assert.deepEqual(data.stress['0111'].gain,[-5/21,7/21]);
});
