'use strict';
const {createHash} = require('node:crypto');
const {toReplay} = require('../normalize/observation');
const replay = require('../../demo/engine');

function check(ok) {
  if (!ok) throw new TypeError('Invalid topic snapshot or membership');
}

function snapshot(doc,target,labels) {
  const batch = toReplay(doc,target,labels);
  const roots = doc.comments.filter(c=>doc.platform==='reddit'
    ? c.parentStatus==='post' && !c.depth : c.parentStatus==='not-indicated');
  check(roots.length>=4 && roots.length<=300);
  const rows = roots.map(c=>Object.freeze({id:c.id,text:c.text,position:c.observedOrder}));
  const comments = roots.map((c,i)=>({...batch.comments[c.originalIndex],originalIndex:i}));
  const input = replay.convert({...batch,comments});
  const ids = new Map(rows.map((r,i)=>[r.id,i]));
  const revision = createHash('sha256').update(JSON.stringify(
    ['bridge-v1',doc.revision,batch,rows.map(r=>r.id)])).digest('hex');

  function exercise(topic) {
    check(topic?.revision===revision && typeof topic.version==='string' &&
      typeof topic.prompt==='string' && topic.prompt.length<=160 && topic.prompt.trim() && topic.version.length<=80 && topic.version.trim() && Array.isArray(topic.ids) &&
      topic.ids.length>0 && topic.ids.length<=rows.length);
    const selected = new Set();
    for (const id of topic.ids) {
      check(ids.has(id) && !selected.has(id));
      selected.add(id);
    }
    const binding = createHash('sha256').update(JSON.stringify(
      [revision,topic.version,topic.prompt,rows.map(r=>selected.has(r.id))])).digest('hex');
    let submitted = false;
    return {
      preview:{prompt:topic.prompt,first:rows.slice(0,3).map(r=>r.text),n:rows.length},
      predict(percent) {
        check(!submitted && Number.isFinite(percent) && percent>=0 && percent<=100);
        submitted = true;
        const result = replay.measure(input);
        const order = result.greedyIds.map(id=>ids.get(id));
        const first = rows.slice(0,3).filter(r=>selected.has(r.id)).length;
        const share = selected.size/rows.length;
        return {
          binding, n:rows.length, excluded:doc.comments.length-rows.length,
          topic:{first,all:selected.size,share,guess:percent/100,error:Math.abs(percent/100-share)},
          stance:{counts:result.counts,original:result.originalTvd[2],frozen:result.greedyTvd[2],
            y:input.items.map(x=>x.stance),order}
        };
      }
    };
  }
  return {revision,rows:Object.freeze(rows),exercise};
}

// E5 members refer to zero-based offsets into the exact report row list.
function reportIds(view,report,members) {
  check(report?.revision===view.revision && Array.isArray(report.rows) &&
    report.rows.length===view.rows.length && Array.isArray(members) &&
    members.length>0 && members.length<=view.rows.length);
  for (const [i,r] of view.rows.entries()) {
    const item = report.rows[i];
    check(item?.id===r.id && item.pos===r.position && item.text===r.text);
  }
  const seen = new Set();
  return Array.from(members,i=>{
    check(Number.isSafeInteger(i) && i>=0 && i<view.rows.length && !seen.has(i));
    seen.add(i);
    return view.rows[i].id;
  });
}

module.exports = {snapshot,reportIds};
