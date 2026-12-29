const test = require('node:test');
const assert = require('node:assert/strict');
const {measure, session, convert} = require('./engine');
const input = values => ({version:'ot-demo-1', target:'T',
  items:values.map((stance,i) => ({id:String(i+1), text:'same', stance}))});
const batch = () => ({schemaVersion:'0.1',discussionId:'d',target:{id:'t',text:'T'},
  comments:[{id:'01',targetId:'t',originalIndex:0,text:'yes',stance:'support',evidence:['yes']}]});

test('frozen lunch case, stable replay and no mutation', () => {
  const data = input([1,1,1,-1,0,1,-1,null,-1,null,1,1]);
  const before = structuredClone(data);
  const r = measure(data);
  assert.deepEqual(r.greedyIds.map(Number), [1,4,2,8,3,7,5,6,11,10,9,12]);
  assert.deepEqual([r.supportAll,r.supportResolved,r.supportBounds.upper], [.5,.6,8/12]);
  assert.deepEqual([r.originalTvd[2],r.greedyTvd[2]], [.5,.25]);
  assert.deepEqual(data,before);
});
test('empty, singleton, all unresolved', () => {
  assert.equal(measure(input([])).supportAll,null);
  assert.equal(measure(input([null])).supportResolved,null);
  assert.deepEqual(measure(input([null,null])).originalTvd,[0,0]);
});
test('reject invalid values, duplicate IDs and missing fields', () => {
  for (const x of [false,true,'1',undefined,2,NaN]) assert.throws(() => measure(input([x])));
  const d = input([1,0]);
  d.items[1].id = '1';
  assert.throws(() => measure(d));
  for (const change of [{text:' '},{evidence:['no']},{targetId:'x'},{originalIndex:1},{stance:'unresolved'}]) {
    const b = batch();
    Object.assign(b.comments[0],change);
    assert.throws(() => session(b));
  }
});
test('restricted preview, one prediction, fresh session', () => {
  const s = session(batch());
  assert.deepEqual(s.preview,{target:'T',totalCount:1,items:[{id:'01',text:'yes'}]});
  for (const x of [-1,.5,'0',null,2]) assert.throws(() => s.predict(x));
  assert.equal(s.predict(0).error,1);
  assert.throws(() => s.predict(1));
  assert.equal(session(batch()).predict(1).error,0);
  assert.equal(convert(batch()).items[0].id,'01');
});
test('all 455 twelve-item compositions preserve queues, totals and endpoints', () => {
  let cases = 0;
  for(let a=0;a<=12;a++) for(let b=0;b<=12-a;b++) for(let c=0;c<=12-a-b;c++) {
    const values = [a,b,c,12-a-b-c].flatMap((n,i)=>Array(n).fill([1,-1,0,null][i]));
    const d = input(values), r = measure(d);
    assert.deepEqual(r,measure(d));
    assert.equal(r.originalTvd.at(-1),0);
    assert.equal(r.greedyTvd.at(-1),0);
    for(const v of [1,-1,0,null]) {
      assert.deepEqual(r.greedyIds.filter(id=>values[id-1]===v),d.items.filter(x=>x.stance===v).map(x=>x.id));
    }
    cases++;
  }
  assert.equal(cases,455);
});
test('original order can win', () => {
  const r = measure(input([1,0,null,0,null,-1,0,null]));
  assert.ok(r.originalTvd[4] < r.greedyTvd[4]);
});

test('conversion preserves source text, leading zeros and unresolved labels', () => {
  const b = batch();
  b.comments = ['support','oppose','neutral','unresolved'].map((stance,i) => ({
    ...b.comments[0], originalIndex:i, text:'  yes  ', id:'0'+i, stance,
    uncertaintyReason:i === 3 ? 'missing context' : null
  }));
  const before = structuredClone(b);
  const input = convert(b);
  assert.deepEqual(input.items.map(row=>row.stance), [1,-1,0,null]);
  assert.deepEqual(input.items.map(row=>row.id), ['00','01','02','03']);
  assert.ok(input.items.every(row=>row.text === '  yes  '));
  assert.deepEqual(measure(input).greedyIds, ['00','01','02','03']);
  assert.deepEqual(b,before);
  const preview = session(b).preview;
  assert.equal(preview.items.length,3);
  for (const item of preview.items) assert.deepEqual(Object.keys(item),['id','text']);
});
