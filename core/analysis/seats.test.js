'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {seats,suggestions}=require('./seats');
const {reveal}=require('../../demo/lab/server');
const reasons=require('../../demo/lab/reasons');

test('bus greedy hides everything except tax despite perfect stance',()=>{
  const {slide,comments}=reveal(0,0,'bus');
  assert.equal(slide.greedy.stance,0);
  assert.equal(comments.filter(c=>c.tag).length,3);
  assert.ok(slide.greedy.prefix.every(i=>comments[i].tag));
  assert.equal(slide.greedy.missing,.75);
  assert.equal(slide.stanceFirst.stance,0);
  assert.ok(slide.stanceFirst.topic<slide.greedy.topic);
});

test('independent ordered triples, overlap and lexicographic optima',()=>{
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
  for(const c of require('../../demo/lab/cases')){
    const {slide,y}=reveal(0,0,c.id);
    const tags=reasons(c), names=[...new Set(tags.flat())], ids=y.map((_,i)=>i);
    function oracle(p){
      const share=(a,f)=>a.filter(f).length/a.length;
      const fields=names.map(t=>i=>tags[i].includes(t));
      const stance=1-[1,-1,0,null].reduce((s,label)=>{
        const f=i=>y[i]===label;
        return s+Math.min(share(ids,f),share(p,f));
      },0);
      const topic=fields.reduce((s,f)=>s+Math.abs(share(ids,f)-share(p,f)),0)/fields.length;
      const missing=share(fields,f=>!p.some(f));
      const shared=[[0,1],[0,2],[1,2]].filter(([a,b])=>fields.some(f=>f(p[a])&&f(p[b]))).length;
      return {stance,topic,missing,shared};
    }
    const all=[];
    for(const i of ids) for(const j of ids) for(const k of ids)
      if(i!==j && j!==k && k!==i) all.push(oracle([i,j,k]));
    for(const r of Object.values(slide)){
      const ref=oracle(r.prefix);
      for(const key of Object.keys(ref)) close(ref[key],r[key]);
    }
    for(const [name,axes] of Object.entries({stanceFirst:['stance','topic','missing','shared'],
      topicFirst:['topic','stance','missing','shared'],coverage:['missing','topic','stance','shared'],
      topicOnly:['topic']})){
      let pool=all;
      for(const a of axes){
        const best=Math.min(...pool.map(x=>x[a]));
        close(slide[name][a],best);
        pool=pool.filter(x=>Math.abs(x[a]-best)<1e-12);
      }
    }
  }
});
test('overlapping labels, unknowns and malformed inputs',()=>{
  const run=t=>seats([1,null,0],[0,1,2],t);
  assert.equal(run([['a','b'],['a','b'],['b']]).original.topic,0);
  for(const t of [[null,[],[]],[['a','a'],[],[]],[[],[],[]],[,[],[]]]) assert.throws(()=>run(t));
});
test('OT-ML-008 synthetic suggestions join by ID, preserving abstention',()=>{
  const code=`
import json
from suggest import suggest, Topics
points=[dict(id=str(i),text=t,on=True,text_cut=False,lang="en") for i,t in enumerate([
"Notifications ruin lessons, but I still need to call my parents in a crisis.",
"Storage lockers break too often."])]
print(json.dumps(suggest([dict(issue="school_phones",points=points)], Topics())))`;
  const report=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-B','-c',code],
    {cwd:require('node:path').resolve(__dirname,'../../experiments/topics/ot_ml_008'),timeout:15000}));
  const join=()=>suggestions(report,'school_phones',['1','0']);
  const [unknown,both]=join();
  assert.equal(unknown.provisional,null);
  assert.equal(both.provisional.length,2);
  report.observations[0].issue='other';
  assert.throws(join);
});
test('separate five-row witness for incompatible minima',()=>{
  const {stanceFirst:a,topicFirst:b}=seats([1,1,1,-1,-1],[0,1,2,3,4],
    [[],[],[],['cost'],['time']]);
  assert.ok(a.stance<b.stance && a.topic>b.topic);
  assert.equal(a.missing,.5);
  assert.equal(b.missing,0);
});
