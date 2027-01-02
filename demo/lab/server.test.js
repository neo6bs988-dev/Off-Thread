'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {server,reveal}=require('./server');

test('pre-reveal contract, static allowlist and failed submissions',async t=>{
  const app=server();
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  t.after(()=>app.close());
  const origin='http://127.0.0.1:'+app.address().port;
  const menu=await (await fetch(origin+'/cases')).json();
  assert.equal(menu.length,4);
  for(const item of menu){
    assert.deepEqual(Object.keys(item),['id','title']);
    const data=await (await fetch(origin+'/preview/'+item.id)).json();
    assert.deepEqual(Object.keys(data).sort(),['first','n','prompt','target']);
    assert.equal(data.first.length,3);
    assert.equal(data.target,item.title);
  }
  const preview=await (await fetch(origin+'/preview')).json();
  assert.deepEqual(Object.keys(preview).sort(),['first','n','prompt','target']);
  assert.equal(preview.first.length,3);
  for(const route of ['/server.js','/reveal','/core/bridge/fixture.js'])
    assert.equal((await fetch(origin+route)).status,404);
  const post=(body,site=origin)=>fetch(origin+'/reveal',{body,method:'POST',
    headers:{origin:site,'content-type':'application/json'}});
  assert.equal((await post('{"id":"unknown","topic":0,"support":0}')).status,400);
  assert.equal((await post('{}','http://example.invalid')).status,403);
  assert.equal((await post('x'.repeat(129))).status,413);
  for(const value of [null,-1,101,0.5,'3'])
    assert.equal((await post(JSON.stringify({topic:value,support:0}))).status,400);
  assert.equal((await post('{"topic":0,"support":100}')).status,200);
});

test('independent prefix recount for each fixed-order edit and original',()=>{
  const d=reveal(25,70);
  assert.deepEqual([d.topic.first,d.topic.all,d.y.filter(x=>x===1).length],[0,4,6]);
  assert.equal(d.changes.length,20);
  const ids=d.y.map((_,i)=>i);
  function tvd(y,order){
    const frequency=(indices,x)=>indices.filter(i=>y[i]===x).length/indices.length;
    return [1,-1,0,null].reduce((v,x)=>v+Math.abs(frequency(order.slice(0,3),x)-frequency(ids,x)),0)/2;
  }
  for(const edit of d.changes){
    const z=d.y.slice();
    assert.ok(z[edit.i]!==null && z[edit.i]!==edit.to);
    z[edit.i]=edit.to;
    assert.ok(Math.abs(edit.left-tvd(z,ids))<1e-12);
    assert.ok(Math.abs(edit.right-tvd(z,d.order))<1e-12);
  }
  assert.deepEqual([d.original,d.frozen],[.5,.25]);
  assert.ok(d.changes.some(c=>c.left<c.right));
  assert.ok(d.radius && d.review && Number.isFinite(d.single));
  assert.equal(d.radius.reverse.radius,1);
  assert.equal(d.single,d.radius.singleMin);
  assert.ok(d.review.impact>0);
});

test('fixed fixture reuses analysis without retaining answers or caller mutations',()=>{
  const a=reveal(0,100);
  a.radius.reverse.edits.length=0;
  a.changes.length=0;
  a.y.fill(null);
  const b=reveal(100,0);
  assert.deepEqual([a.topic.guess,a.support,b.topic.guess,b.support],[0,1,1,0]);
  assert.equal(b.changes.length,20);
  const [edit]=b.radius.reverse.edits;
  const witness=b.changes.find(c=>c.i===edit.index && c.to===edit.to);
  assert.ok(witness.left<witness.right);
  assert.equal(b.y[edit.index],edit.from);
  assert.equal(b.review.index,2);
});

test('fixed prefixes, signs and isolated scenario caches',()=>{
  for(const [id,sign,r] of [['lunch',1,1],['park',-1,0],['books',0,null],['bus',1,null]]){
    const d=reveal(10,90,id);
    assert.equal(Math.sign(d.original-d.frozen),sign);
    assert.equal(d.radius.reverse.radius,r);
    if(id==='books') assert.ok(d.order.slice(0,3).every(i=>i<3));
    if(id==='bus') assert.ok(d.single>0 && d.radius.loss.radius===2);
    const saved=structuredClone(d);
    d.changes.pop();
    reveal(60,30,'lunch');
    assert.deepEqual(reveal(10,90,id),saved);
  }
});

test('each displayed edit agrees with an independent four-bucket recount',()=>{
  for(const {id} of require('./cases')){
    const {y,order,changes}=reveal(50,50,id);
    assert.equal(changes.length,2*y.filter(x=>x!==null).length);
    for(const {i,to,left,right} of changes){
      const labels=y.with(i,to);
      const distance=prefix=>[1,-1,0,null].reduce((sum,v)=>{
        const count=a=>a.filter(x=>x===v).length;
        return sum+Math.abs(count(prefix)/3-count(labels)/labels.length)/2;
      },0);
      assert.ok(Math.abs(distance(labels.slice(0,3))-left)<1e-12);
      assert.ok(Math.abs(distance(order.slice(0,3).map(j=>labels[j]))-right)<1e-12);
    }
  }
});

test('synthetic assumptions are separate, cached by case and isolated from guesses',()=>{
  const a=reveal(0,100);
  assert.ok(a.scenarios[0].alternativeWins>a.scenarios[1].alternativeWins);
  a.scenarios[0].tie=9;
  for(const s of reveal(20,80,'books').scenarios) assert.ok(Math.abs(s.tie-1)<1e-10);
  assert.deepEqual(reveal(90,10).scenarios,reveal(20,80).scenarios);
  assert.ok(reveal(90,10).scenarios[0].tie<1);
});

test('reveal separates the binary example and preserves independent baseline',()=>{
  const d=reveal(20,80);
  assert.ok(d.example.independent<0 && d.example.paired>0);
  assert.equal(d.topicCount,3);
  for(const [i,s] of d.stress.entries()){
    assert.deepEqual(s.independent,d.scenarios[i]);
    assert.ok(s.low<=s.tagged.gain&&s.high>=s.tagged.gain);
  }
  d.stress[0].all.gain=50;
  assert.ok(reveal(80,20).stress[0].all.gain<=1);
});
