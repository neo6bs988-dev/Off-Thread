'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const schema = require('../../youtube-capture-demo/src/shared/schema');
const {normalizeYouTube} = require('../../core/normalize/observation');
const {snapshot} = require('../../core/bridge/snapshot');
const {stability} = require('../../core/analysis/stability');
const {analyze,transitions} = require('../../core/analysis/sensitivity');
const {review} = require('../../core/analysis/review');

// Synthetic, manually authored. Topic tags are independent of stance.
const rows = [
  ['support','찬성해요. 점심만큼은 서로 얼굴 보고 얘기해요.'],
  ['support','저도 찬성이요! 폰 없이 먹으니 밥맛도 좋아요.'],
  ['support','금지에 한 표. 같이 온 친구한테 집중하고 싶어요.'],
  ['oppose','반대예요. 가족이 급하게 연락할 수도 있잖아요.',true],
  ['neutral','가족 연락만 가능하면 어느 쪽이든 괜찮아요.',true],
  ['support','화면에서 잠깐 쉬고 싶어서 찬성이에요.'],
  ['oppose','반대합니다. 혼자 전자책 읽는 게 제 낙이에요.'],
  ['unresolved','규칙이 하나 더 생기겠네요.',false, '반어인지 동의인지 불분명합니다.'],
  ['oppose','부모님 연락을 놓칠까 봐 반대해요.',true],
  ['unresolved','가족에게 연락할 때도 적용되나요?',true,'질문만으로 입장을 알 수 없습니다.'],
  ['support','저는 찬성! 점심에는 운동장에 나갈래요.'],
  ['support','금지하면 좋겠어요. 짧게라도 눈을 쉬게 해요.']
];
function prepare() {
  const s = schema.createSession({videoId:'demo',reportedCommentCount:rows.length});
  s.sessionId='lab';
  s.capturedAt='2026-01-01T00:00:00Z';
  s.comments=rows.map(([,text],i)=>({text,observedOrder:i+1,isReply:false,commentKey:'lab'+i,likeCount:null}));
  const doc=normalizeYouTube(schema.formatExportPayload(s,{anonymizeAuthors:true,includeScreenshots:false}),'synthetic');
  const target={id:'lunch',text:'점심시간에 휴대폰 사용을 금지하자.'};
  const entries=doc.comments.map(({id,text},i)=>({id,stance:rows[i][0],
    uncertaintyReason:rows[i][3]??null,spans:[{quote:text,start:0,end:text.length}]}));
  const view=snapshot(doc,target,{version:'ot-labels-1',discussionId:doc.discussionId,
    revision:doc.revision,targetId:target.id,targetText:target.text,entries});
  const ids=view.rows.filter((_,i)=>rows[i][2]).map(r=>r.id);
  const start=()=>view.exercise({revision:view.revision,ids,version:'manual-1',prompt:'가족 연락'});
  return {start,preview:{...start().preview,target:target.text}};
}
const {start,preview}=prepare();
// Only one fixed synthetic case. Never cache a participant's guesses.
let cache;
function analysis({binding,stance}) {
  if (cache?.binding===binding) return structuredClone(cache.value);
  const {y,order,original,frozen}=stance;
  const radius=stability(y,order,3,'resolved');
  const single=analyze(y,3,'resolved',order).metrics.improvement.min;
  const input={target:'lunch',revision:binding,y};
  const entries=y.flatMap((v,index)=>v===null?[]:[{index,p:[1,-1,0].map(c=>c===v ? 0.8 : 0.1)}]);
  const priority=review(input,{target:input.target,revision:binding,source:'synthetic',entries},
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
  if (!priority || single!==radius.singleMin || original!==radius.original || frozen!==radius.frozen)
    throw new Error('Inconsistent lab analysis');
  cache={binding,value:{changes,radius,single,review:priority}};
  return structuredClone(cache.value);
}

function reveal(topic,support) {
  if (![topic,support].every(x=>Number.isInteger(x)&&x>=0&&x<=100)) throw new RangeError();
  const result=start().predict(topic);
  const {y,order,original,frozen}=result.stance;
  return {topic:result.topic,support:support/100,y,order,original,frozen,
    comments:rows.map(([,text,tag,reason])=>({text,tag:!!tag,reason})),...analysis(result)};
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
      if(req.method==='GET' && req.url==='/preview') return send(200,preview);
      if(req.method!=='POST'||req.url!=='/reveal') return send(404,null);
      if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json') return send(403,null);
      let body='';
      for await(const chunk of req){body+=chunk;if(body.length>128)return send(413,null);}
      const {topic,support}=JSON.parse(body);
      if (![topic,support].every(x=>Number.isInteger(x)&&x>=0&&x<=100)) return send(400,null);
      try { send(200,reveal(topic,support)); }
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
