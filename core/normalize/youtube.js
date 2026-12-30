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
  check(nonblank(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value.replace(/(T\d\d:\d\d:\d\d)Z$/, '$1.000Z'), field, index);
  return value;
}

// Identity is relative to this session and snapshot. Never expose author-derived keys.
function normalizeYouTube(raw, sourceType = 'unverified-export') {
  check(['synthetic','unverified-export'].includes(sourceType),'sourceType');
  check(raw?.schemaVersion === 'offthread-yt-capture-v1','schemaVersion');
  check(raw.platform === 'youtube','platform');
  check(nonblank(raw.sessionId) && raw.exportMetadata?.sourceSessionId === raw.sessionId,'sessionId');
  check(typeof raw.exportMetadata.anonymized === 'boolean','anonymized');
  check(Array.isArray(raw.comments),'comments');
  const captures = raw.captures ?? [];
  check(Array.isArray(captures),'captures');
  const captureIds = new Set();
  for (const [i,cap] of captures.entries()) {
    check(nonblank(cap?.captureId) && !captureIds.has(cap.captureId),'captureId',i);
    captureIds.add(cap.captureId);
  }
  const n = raw.comments.length;
  const coverage = raw.coverage;
  if (coverage != null) check(coverage.observedCommentsCount === n,'observedCommentsCount');
  const reported = coverage?.reportedTotalComments ?? null;
  check(reported === null || count(reported),'reportedTotalComments');
  const discussionId = 'youtube:'+raw.sessionId;
  const keys = new Set();
  const comments = Array.from(raw.comments,(row,i)=>{
    check(nonblank(row?.commentKey) && !keys.has(row.commentKey),'commentKey',i);
    keys.add(row.commentKey);
    check(row.sessionId == null || row.sessionId === raw.sessionId,'sessionId',i);
    check(row.discussionId == null || row.discussionId === discussionId,'discussionId',i);
    check(row.observedOrder === i+1,'observedOrder',i);
    check(nonblank(row.text),'text',i);
    check(typeof row.isReply === 'boolean','isReply',i);
    check(row.parentId == null && row.parentKey == null,'parentId',i);
    check(row.likeCount == null || count(row.likeCount),'likeCount',i);
    check(row.postedAtText == null || typeof row.postedAtText === 'string','postedAtText',i);
    const refs = row.captureIds ?? [];
    check(Array.isArray(refs) && new Set(refs).size === refs.length &&
      refs.every(ref=>captureIds.has(ref)),'captureIds',i);
    return Object.freeze({
      id:discussionId+':'+row.observedOrder, originalIndex:i, text:row.text,
      observedOrder:row.observedOrder, captureIds:Object.freeze([...refs]),
      parentStatus:row.isReply ? 'missing' : 'not-indicated',
      firstSeenAt:timestamp(row.firstSeenAt,'firstSeenAt',i),
      postedAtText:row.postedAtText || null, likeCount:row.likeCount ?? null
    });
  });
  const observation = {
    version:'ot-observation-1', discussionId, platform:raw.platform, sourceType,
    sourceSchema:raw.schemaVersion, sessionId:raw.sessionId,
    anonymized:raw.exportMetadata.anonymized,
    capturedAt:timestamp(raw.capturedAt,'capturedAt'), order:'first-observed',
    observedCount:n, reportedCount:reported,
    completeness:reported !== null && reported > n ? 'partial' : 'unknown',
    comments:Object.freeze(comments)
  };
  // Stream a fixed projection. A changed source key invalidates old labels even for equal text.
  const digest = createHash('sha256');
  digest.update(JSON.stringify({...observation,comments:undefined}));
  for (const row of comments) digest.update(JSON.stringify([raw.comments[row.originalIndex].commentKey,row]));
  const doc = Object.freeze({...observation,revision:digest.digest('hex')});
  observations.add(doc);
  return doc;
}

function evidence(text, spans, index) {
  check(Array.isArray(spans),'spans',index);
  return Array.from(spans,span=>{
    const start = span?.start, end = span?.end;
    check(count(start) && count(end) && start < end && end <= text.length &&
      nonblank(span.quote) && text.slice(start,end) === span.quote &&
      !/[\uD800-\uDBFF]$/.test(span.quote) && !/^[\uDC00-\uDFFF]/.test(span.quote),'span',index);
    return span.quote;
  });
}

// Accept only a trusted, in-process normalizer result and separately supplied judgements.
function toReplay(doc,target,labels) {
  check(observations.has(doc),'observation');
  check(nonblank(target?.id) && nonblank(target.text),'target');
  check(labels?.version === 'ot-labels-1','labelVersion');
  check(labels.discussionId === doc.discussionId,'discussionId');
  check(labels.revision === doc.revision,'revision');
  check(labels.targetId === target.id && labels.targetText === target.text,'target');
  check(Array.isArray(labels.entries) && labels.entries.length === doc.comments.length,'entries');
  const byId = new Map();
  for (const [i,label] of labels.entries.entries()) {
    check(nonblank(label?.id) && !byId.has(label.id),'annotation.id',i);
    check(label.discussionId == null || label.discussionId === doc.discussionId,'annotation.discussionId',i);
    check(label.targetId == null || label.targetId === target.id,'annotation.targetId',i);
    check(stances.has(label.stance),'stance',i);
    if (label.stance === 'unresolved') check(nonblank(label.uncertaintyReason),'uncertaintyReason',i);
    byId.set(label.id,label);
  }
  const comments = doc.comments.map(({id,text,originalIndex})=>{
    const label = byId.get(id);
    check(label,'missing annotation',originalIndex);
    return {id,text,originalIndex,targetId:target.id,stance:label.stance,
      evidence:evidence(text,label.spans,originalIndex),
      uncertaintyReason:label.stance === 'unresolved' ? label.uncertaintyReason : null};
  });
  return {schemaVersion:'0.1',discussionId:doc.discussionId,target:{id:target.id,text:target.text},comments};
}

module.exports = {normalizeYouTube,toReplay};
