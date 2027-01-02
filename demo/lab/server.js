'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const schema = require('../../youtube-capture-demo/src/shared/schema');
const {normalizeYouTube} = require('../../core/normalize/observation');
const {snapshot} = require('../../core/bridge/snapshot');
const {stability} = require('../../core/analysis/stability');
const {analyze,transitions} = require('../../core/analysis/sensitivity');
const {compare}=require('../../core/analysis/dependence');
const {review} = require('../../core/analysis/review');

const {compareReferences}=require('../../core/analysis/references');
const {seats}=require('../../core/analysis/seats');
const reasons=require('./reasons');
const {replay}=require('./semantic');
const cases = new Map(require('./cases').map(item=>[item.id,prepare(item)]));
function prepare({id,text,prompt,rows,reverseOrder}) {
  const s = schema.createSession({videoId:'demo',reportedCommentCount:rows.length});
  s.sessionId='lab';
  s.capturedAt='2026-01-01T00:00:00Z';
  s.comments=rows.map(([,text],i)=>({text,observedOrder:i+1,isReply:false,commentKey:'lab'+i,likeCount:null}));
  const doc=normalizeYouTube(schema.formatExportPayload(s,{anonymizeAuthors:true,includeScreenshots:false}),'synthetic');
  const target={id,text};
  const entries=doc.comments.map(({id,text},i)=>({id,stance:rows[i][0],
    uncertaintyReason:rows[i][3]??null,spans:[{quote:text,start:0,end:text.length}]}));
  const view=snapshot(doc,target,{version:'ot-labels-1',discussionId:doc.discussionId,
    revision:doc.revision,targetId:target.id,targetText:target.text,entries});
  const ids=view.rows.filter((_,i)=>rows[i][2]).map(r=>r.id);
  const start=()=>view.exercise({revision:view.revision,ids,version:'manual-1',prompt});
  return {tags:reasons({id,rows,prompt}),start,rows,reverseOrder,preview:{...start().preview,target:target.text}};
}
// One cache slot per server-owned fixture. Never retain guesses.
function analysis({binding,stance},target,fixture,greedy) {
  const cache=fixture.cache;
  if (cache?.binding===binding) return structuredClone(cache.value);
  const {y,order,original,frozen}=stance;
  const radius=stability(y,order,3,'resolved');
  const single=analyze(y,3,'resolved',order).metrics.improvement.min;
  const input={target,revision:binding,y};
  const vectors=(confidence,other)=>y.flatMap((v,index)=>v===null?[]:[{index,p:[1,-1,0].map(c=>c===v ? confidence : other)}]);
  const batch={target,revision:binding,source:'synthetic',entries:vectors(.8,.1)};
  const topic=batch.entries.filter(e=>fixture.rows[e.index][2]).map(e=>e.index);
  const stress=[batch,{...batch,entries:vectors(.6,.2)}].map(b=>compare(input,b,order,3,topic));
  const scenarios=stress.map(s=>s.independent);
  const priority=review(input,batch,
    {policy:'impact',metric:'improvement',order,k:3,budget:1})[0];

  // Return to the integer TVD grid so that mathematically equal values tie in the UI.
  const scale=2*3*y.length;
  const left=transitions(y,3,'original');
  const right=transitions(y,3,'frozen',order);
  const changes=y.flatMap((from,i)=>from===null?[]:[1,-1,0].flatMap((to,b)=>{
    if (to===from) return [];
    const j=3*i+b;
    return [{i,to,left:Math.round((original+left[j])*scale)/scale,
      right:Math.round((frozen+right[j])*scale)/scale}];
  }));
  if (!priority || (radius.gain>=0 && single!==radius.singleMin) || original!==radius.original || frozen!==radius.frozen)
    throw new Error('Inconsistent lab analysis');
  const context={target,binding};
  const panels=[[90,5,3,2],[40,35,20,5]].map((counts,i)=>({
    ...context,schema:'synthetic-root-all-v1',source:i?'forum-B':'forum-A',n:100,counts
  }));
  const references=compareReferences(context,y,order,3,panels);
  const slide=seats(y,greedy,fixture.tags);
  fixture.cache={binding,value:{semantic:target==='lunch'?replay():null,slide,references,example:example(),changes,radius,single,review:priority,scenarios,stress,topicCount:topic.length}};
  return structuredClone(fixture.cache.value);
}

// Separate binary teaching example, unrelated to the selected discussion.
function example(){
  const meta={target:'binary',revision:'shared-v1'};
  const entries=[.8,.6,.6].map((p,index)=>({index,p:[p,1-p,0]}));
  const r=compare({...meta,y:[1,1,1]},{...meta,source:'synthetic',entries},[1,0,2],1,[1,2]);
  return {independent:r.independent.gain,paired:r.tagged.gain};
}

function reveal(topic,support,id='lunch') {
  const fixture=cases.get(id);
  if (!fixture) throw new RangeError();
  const {start,rows,reverseOrder}=fixture;
  if (![topic,support].every(x=>Number.isInteger(x)&&x>=0&&x<=100)) throw new RangeError();
  const result=start().predict(topic);
  const greedy=result.stance.order;
  if (reverseOrder) {
    const {y}=result.stance;
    const order=y.map((_,i)=>y.length-1-i);
    result.stance={y,order,...stability(y,order,3,'resolved',0)};
  }
  const {y,order,original,frozen}=result.stance;
  return {prompt:fixture.preview.prompt,reverseOrder:!!reverseOrder,topic:result.topic,support:support/100,y,order,original,frozen,
    comments:rows.map(([,text,tag,reason])=>({text,tag:!!tag,reason})),...analysis(result,id,fixture,greedy)};
}

function server() {
  const files=new Map([['/',['index.html','text/html']],['/lab.css',['lab.css','text/css']],['/lab.js',['lab.js','text/javascript']]]);
  return http.createServer(async(req,res)=>{
    const host='127.0.0.1:'+req.socket.localPort;
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader('X-Content-Type-Options','nosniff');
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
    try {
      if(req.headers.host!==host) return send(403,null);
      if(req.method==='GET' && files.has(req.url)){
        const [name,type]=files.get(req.url);
        const data=fs.readFileSync(path.join(__dirname,name));
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});
        return res.end(data);
      }
      if(req.method==='GET' && req.url==='/cases')
        return send(200,Array.from(cases,([id,c])=>({id,title:c.preview.target})));
      if(req.method==='GET' && req.url==='/preview') return send(200,cases.get('lunch').preview);
      if(req.method==='GET' && req.url.startsWith('/preview/')){
        const fixture=cases.get(req.url.slice(9));
        return fixture ? send(200,fixture.preview) : send(404,null);
      }
      if(req.method!=='POST'||req.url!=='/reveal') return send(404,null);
      if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json') return send(403,null);
      let body='';
      for await(const chunk of req){body+=chunk;if(body.length>128)return send(413,null);}
      const {topic,support,id='lunch'}=JSON.parse(body);
      if (!cases.has(id)) return send(400,null);
      if (![topic,support].every(x=>Number.isInteger(x)&&x>=0&&x<=100)) return send(400,null);
      try { send(200,reveal(topic,support,id)); }
      catch { send(500,{error:'Analysis unavailable'}); }
    } catch {send(400,null);}
  });
}
if(require.main===module) {
  const port=Number(process.env.LAB_PORT??4173);
  if (!Number.isInteger(port)||port<1024||port>65535) throw new RangeError('Invalid LAB_PORT');
  server().listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
}
module.exports={server,reveal};
