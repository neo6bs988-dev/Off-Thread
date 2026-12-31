const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,stats,replay}=require('./exercise');
const rows=['goal','goal','goal','cost','cost','?'].map((text,i)=>({comment_id:String(i),text,parent_id:null,original_position:i+1}));
const sample={records:[...rows].reverse()};
test('source order, same denominator and missed topic',()=>{
 const r=load(sample);
 const a=stats(r,['goal','cost']);
 assert.deepEqual(a.map(t=>[t.first,t.all]),[[3,3],[0,2]]);
 const s=replay(r);
 assert.deepEqual(s.map(t=>t.original_position),[1,4,2,5,3,6]);
 assert.deepEqual(stats(s,['goal','cost']).map(t=>t.all),[3,2]);
 assert.deepEqual(load(sample),r);
});
test('replies excluded, repeated words count once, overlapping tags allowed',()=>{
 const r=load({records:[...rows,{...rows[0],comment_id:'r',parent_id:'0',original_position:7}]});
 r[0]={...r[0],text:'goal goal cost'};
 assert.equal(r.length,6);
 assert.deepEqual(stats(r,['goal','cost']).map(t=>t.all),[3,3]);
});
test('reject repeated IDs, invalid order and short samples',()=>{
 for(const records of [rows.slice(0,3),[...rows,rows[0]],[...rows,{...rows[1],comment_id:'7'}]])
   assert.throws(()=>load({records}));
});

test('embedded text cannot close the script',()=>{
 const html=require('./build-exercise').render({records:[{text:'</script><img src=x>'}]});
 assert.equal(html.split('</script>').length,2);
});
