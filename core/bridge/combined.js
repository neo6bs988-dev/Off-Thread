'use strict';
// Opt-in only on the combined research tree. No model or network access.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {group} = require('../../experiments/topics/graph');
const {summarize} = require('../../experiments/topics/candidates');
const {consensus} = require('../../experiments/topics/consensus');
const {load,stats} = require('../../experiments/topics/exercise');
const {stability} = require('../analysis/stability');
const {snapshot,reportIds} = require('./snapshot');
const {doc,target,labels} = require('./fixture')();
const view = snapshot(doc,target,labels);
const rows = view.rows.map((r,i)=>({...r,vector:[+(i<3),+(i===3 || i===4),+(i===5)]}));
const runs = [0.6,0.8].map(t=>group(rows,2,t));
const candidates = summarize(rows,3);
const agreed = consensus(rows.map((r,i)=>({...r,
  // Give each abstention a unique singleton, never pool unknowns.
  labels:runs.map(run=>run[i]??rows.length+i)
})),[{name:'bus',terms:['bus']}]);
const ids = agreed.groups.find(g=>g.name==='bus').ids;
assert.deepEqual(ids,candidates.topics.find(t=>t.count===2).ids);
const records = doc.comments.map(c=>({comment_id:c.id,discussion_id:doc.discussionId,
  original_position:c.observedOrder,text:c.text,parent_id:c.originalIndex===1?doc.comments[0].id:null}));
const roots = load({records});
const positions = rows.filter(r=>ids.includes(r.id)).map(r=>r.position);
const [topic] = stats(roots,[{ids:positions}]);
const outcome = view.exercise({revision:view.revision,prompt:'Bus?',version:'consensus-v1',ids}).predict(50);
assert.deepEqual([topic.first,topic.all],[0,2]);
assert.deepEqual([outcome.topic.first,outcome.topic.all],[topic.first,topic.all]);
assert.equal(outcome.n,roots.length);

const report = JSON.parse(execFileSync('python',['-B','-c',`
import sys,json
from experiments.topics.report import roots,analyze
data=json.load(sys.stdin)
rows=roots(data)
groups=analyze(rows,encoder=lambda texts:data['vectors'])
print(json.dumps(dict(revision=data['revision'],rows=[dict(id=r['comment_id'],pos=r['original_position'],text=r['text']) for r in rows],
                      groups=groups)))
`],{input:JSON.stringify({records,revision:view.revision,vectors:rows.map(r=>r.vector)}),timeout:60000,env:{...process.env,OMP_NUM_THREADS:'1',OPENBLAS_NUM_THREADS:'1'}}));
assert.equal(report.groups.length,1); // round(6/6) means one KMeans cluster.
const members = report.groups[0].members;
const mapped = reportIds(view,report,members);
assert.deepEqual(new Set(mapped),new Set(rows.map(r=>r.id)));
const wrong = stats(roots,[{ids:members}])[0];
assert.equal(wrong.all,4); // offsets 0..5 intersect positions 1,3,4,5,6,7 at four.
const s = outcome.stance;
const r = stability(s.y,s.order,3,'resolved');
assert.deepEqual([r.original,r.frozen],[s.original,s.frozen]);
console.log(JSON.stringify({topic:outcome.topic,naive:wrong.all,mapped:mapped.length,stability:r}));
