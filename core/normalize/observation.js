'use strict';

const {createHash} = require('node:crypto');
const nonblank = value => typeof value === 'string' && value.trim().length > 0;
const count = n => Number.isSafeInteger(n) && n >= 0;
const observations = new WeakSet();
const stances = new Set(['support','oppose','neutral','unresolved']);

function check(ok, field, index) {
  if (!ok) throw new TypeError('Invalid '+field+(index === undefined ? '' : ' at index '+index));
}

function timestamp(value, field, index) {
  if (value == null) return null;
  check(identifier(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value.replace(/(T\d\d:\d\d:\d\d)Z$/, '$1.000Z'), field, index);
  return value;
}


// Parsed v1 exports only. Never accept a caller-provided canonical record.
const limits = {rows:10000, refs:100000, chars:8000000, text:32000, id:256, spans:32};
const identifier = v => typeof v === 'string' && v.length <= limits.id && nonblank(v);
const schemas = new Map([
  ['youtube','offthread-yt-capture-v1'],
  ['instagram','offthread-ig-capture-v1'],
  ['reddit','offthread-reddit-capture-v1']
]);

function budget() {
  let chars = 0, refs = 0;
  return {
    string(v,field,i,max=limits.text) {
      check(typeof v === 'string' && v.length <= max && (chars+=v.length)<=limits.chars,field,i);
    },
    list(v,field,i,max=limits.refs) {
      check(Array.isArray(v) && v.length<=max && (refs+=v.length)<=limits.refs,field,i);
    }
  };
}

function redditId(value,prefix,field,i) {
  check(identifier(value),field,i);
  const clean = value.trim().replace(prefix,'');
  check(/^[a-z0-9]+$/i.test(clean),field,i);
  return clean;
}

function redditFields(row,i,postId,hasText) {
  const key = /^t1_/i.test(row.commentKey)
    ? redditId(row.commentKey,/^t1_/i,'commentKey',i) : null;
  const sourceId = row.commentId == null || row.commentId === '' ? key
    : redditId(row.commentId,/^t1_/i,'commentId',i);
  check(!key || key===sourceId,'commentId',i);
  check(row.score == null || Number.isSafeInteger(row.score),'score',i);
  check(row.depth == null || count(row.depth),'depth',i);
  check(typeof row.isDeleted === 'boolean','isDeleted',i);
  let parentStatus = row.depth>0 ? 'missing' : 'not-indicated';
  let parentSourceId = null;
  if (row.parentId != null && row.parentId !== '') {
    check(identifier(row.parentId),'parentId',i);
    if (/^t3_/i.test(row.parentId)) {
      const root = redditId(row.parentId,/^t3_/i,'parentId',i);
      check(!postId || root===postId,'parentId',i);
      parentStatus = postId ? 'post' : 'unverified-root';
      parentSourceId = 't3_'+root;
    } else {
      check(/^t1_/i.test(row.parentId),'parentId',i);
      parentSourceId = 't1_'+redditId(row.parentId,/^t1_/i,'parentId',i);
      parentStatus = 'missing';
    }
  }
  return {sourceId,parentSourceId,parentStatus,parentId:null,depth:row.depth ?? null,
    score:row.score ?? null,isDeleted:row.isDeleted,
    unavailable:!hasText || row.text==='[deleted]' || row.text==='[removed]'};
}

function linkParents(rows) {
  const ids = new Map();
  for (const row of rows) {
    if (!row.sourceId) continue;
    check(!ids.has(row.sourceId),'commentId',row.originalIndex);
    ids.set(row.sourceId,row);
  }
  const next = new Map();
  for (const row of rows) {
    if (!row.parentSourceId?.startsWith('t1_')) continue;
    const parent = ids.get(row.parentSourceId.slice(3));
    if (!parent) continue;
    row.parentId = parent.id;
    row.parentStatus = 'linked';
    next.set(row,parent);
  }
  // Each vertex has at most one parent. Finish a path before visiting another.
  const done = new Set();
  for (const row of rows) {
    if (done.has(row)) continue;
    const path = new Set();
    for (let p=row; p && !done.has(p); p=next.get(p)) {
      check(!path.has(p),'parentId cycle',p.originalIndex);
      path.add(p);
    }
    for (const p of path) done.add(p);
  }
}

function normalize(platform,raw,sourceType='unverified-export') {
  check(['synthetic','unverified-export'].includes(sourceType),'sourceType');
  check(raw?.schemaVersion===schemas.get(platform),'schemaVersion');
  check(raw.platform===platform,'platform');
  check(identifier(raw.sessionId) && raw.exportMetadata?.sourceSessionId===raw.sessionId,'sessionId');
  check(typeof raw.exportMetadata.anonymized==='boolean','anonymized');
  check(Array.isArray(raw.comments) && raw.comments.length<=limits.rows,'comments');
  const meter = budget();
  const captures = raw.captures ?? [];
  meter.list(captures,'captures',undefined,limits.rows);
  const captureIds = new Set(), slides = [];
  for (const [i,cap] of captures.entries()) {
    check(identifier(cap?.captureId) && !captureIds.has(cap.captureId),'captureId',i);
    captureIds.add(cap.captureId);
    if (platform==='instagram') {
      check(cap.slideIndex==null || count(cap.slideIndex),'slideIndex',i);
      slides.push(Object.freeze({captureId:cap.captureId,slideIndex:cap.slideIndex ?? null}));
    }
  }
  const n = raw.comments.length;
  const coverage = raw.coverage;
  if (coverage!=null) check(coverage.observedCommentsCount===n,'observedCommentsCount');
  const reported = coverage?.reportedTotalComments ?? null;
  check(reported===null || count(reported),'reportedTotalComments');
  const discussionId = platform+':'+raw.sessionId;
  const postId = platform==='reddit' && raw.post?.postId
    ? redditId(raw.post.postId,/^t3_/i,'postId') : null;
  const keys = new Set();
  const comments = Array.from(raw.comments,(row,i)=>{
    meter.string(row?.commentKey,'commentKey',i,limits.text+limits.id+2);
    check(nonblank(row.commentKey) && !keys.has(row.commentKey),'commentKey',i);
    keys.add(row.commentKey);
    check(row.sessionId==null || row.sessionId===raw.sessionId,'sessionId',i);
    check(row.discussionId==null || row.discussionId===discussionId,'discussionId',i);
    check(row.observedOrder===i+1,'observedOrder',i);
    meter.string(row.text,'text',i);
    const hasText = nonblank(row.text);
    check(hasText || (platform==='reddit' && row.isDeleted===true),'text',i);
    check(row.parentKey==null,'parentKey',i);
    if (platform!=='reddit') {
      check(typeof row.isReply==='boolean','isReply',i);
      check(row.parentId==null,'parentId',i);
      check(row.likeCount==null || count(row.likeCount),'likeCount',i);
    }
    if (row.postedAtText!=null) meter.string(row.postedAtText,'postedAtText',i,limits.id);
    const refs = row.captureIds ?? [];
    meter.list(refs,'captureIds',i);
    check(refs.every(ref=>identifier(ref) && captureIds.has(ref)) &&
      new Set(refs).size===refs.length,'captureIds',i);
    const fields = platform==='reddit' ? redditFields(row,i,postId,hasText)
      : {parentStatus:row.isReply ? 'missing' : 'not-indicated'};
    const comment = {
      id:discussionId+':'+row.observedOrder,originalIndex:i,text:row.text,
      observedOrder:row.observedOrder,captureIds:Object.freeze([...refs]),...fields,
      firstSeenAt:timestamp(row.firstSeenAt,'firstSeenAt',i),
      postedAtText:row.postedAtText || null,likeCount:platform==='reddit' ? null : row.likeCount ?? null
    };
    if (platform!=='youtube') comment.postedAtIso=timestamp(row.postedAtIso,'postedAtIso',i);
    return comment;
  });
  if (platform==='reddit') linkParents(comments);
  comments.forEach(Object.freeze);
  const observation = {
    version:'ot-observation-1',discussionId,platform,sourceType,
    sourceSchema:raw.schemaVersion,sessionId:raw.sessionId,
    anonymized:raw.exportMetadata.anonymized,
    capturedAt:timestamp(raw.capturedAt,'capturedAt'),order:'first-observed',
    observedCount:n,reportedCount:reported,
    completeness:reported!==null && reported>n ? 'partial' : 'unknown',
    comments:Object.freeze(comments)
  };
  if (platform==='instagram') {
    const code = raw.post?.shortcode ?? null;
    check(code===null || identifier(code),'shortcode');
    observation.shortcode=code;
    observation.slides=Object.freeze(slides);
  }
  if (platform==='reddit') observation.postId=postId;
  // Stream a fixed projection. A changed source key invalidates old labels even for equal text.
  const digest = createHash('sha256');
  digest.update(JSON.stringify({...observation,comments:undefined}));
  for (const row of comments) digest.update(JSON.stringify([raw.comments[row.originalIndex].commentKey,row]));
  const doc = Object.freeze({...observation,revision:digest.digest('hex')});
  observations.add(doc);
  return doc;
}

function evidence(text, spans, index, meter) {
  meter.list(spans,'spans',index,limits.spans);
  return Array.from(spans,span=>{
    const start = span?.start, end = span?.end;
    meter.string(span?.quote,'span',index);
    check(count(start) && count(end) && start < end && end <= text.length &&
      nonblank(span.quote) && text.slice(start,end) === span.quote &&
      !/[\uD800-\uDBFF]$/.test(span.quote) && !/^[\uDC00-\uDFFF]/.test(span.quote),'span',index);
    return span.quote;
  });
}

// Accept only a trusted, in-process normalizer result and separately supplied judgements.
function toReplay(doc,target,labels) {
  check(observations.has(doc),'observation');
  const meter = budget();
  meter.string(target?.text,'target');
  check(identifier(target.id) && nonblank(target.text),'target');
  check(labels?.version === 'ot-labels-1','labelVersion');
  check(labels.discussionId === doc.discussionId,'discussionId');
  check(labels.revision === doc.revision,'revision');
  check(labels.targetId === target.id && labels.targetText === target.text,'target');
  check(Array.isArray(labels.entries) && labels.entries.length === doc.comments.length,'entries');
  const byId = new Map();
  for (const [i,label] of labels.entries.entries()) {
    check(typeof label?.id==='string' && label.id.length<=limits.id+32 && nonblank(label.id) && !byId.has(label.id),'annotation.id',i);
    check(label.discussionId == null || label.discussionId === doc.discussionId,'annotation.discussionId',i);
    check(label.targetId == null || label.targetId === target.id,'annotation.targetId',i);
    check(stances.has(label.stance),'stance',i);
    if (label.uncertaintyReason!=null) meter.string(label.uncertaintyReason,'uncertaintyReason',i);
    if (label.stance === 'unresolved') check(nonblank(label.uncertaintyReason),'uncertaintyReason',i);
    byId.set(label.id,label);
  }
  const comments = doc.comments.map(({id,text,originalIndex,unavailable})=>{
    check(!unavailable,'unavailable',originalIndex);
    const label = byId.get(id);
    check(label,'missing annotation',originalIndex);
    return {id,text,originalIndex,targetId:target.id,stance:label.stance,
      evidence:evidence(text,label.spans,originalIndex,meter),
      uncertaintyReason:label.stance === 'unresolved' ? label.uncertaintyReason : null};
  });
  return {schemaVersion:'0.1',discussionId:doc.discussionId,target:{id:target.id,text:target.text},comments};
}

module.exports = {
  normalizeYouTube:normalize.bind(null,'youtube'),
  normalizeInstagram:normalize.bind(null,'instagram'),
  normalizeReddit:normalize.bind(null,'reddit'),
  toReplay
};
