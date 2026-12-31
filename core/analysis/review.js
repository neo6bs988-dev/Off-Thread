'use strict';
const {transitions} = require('./sensitivity');

function requireValid(ok) {
  if (!ok) throw new TypeError('Invalid review configuration or prediction batch');
}

function validateBatch({target,revision,y},batch) {
  for (const key of [target,revision])
    requireValid(typeof key==='string' && key.length<=128 && key.trim().length>0);
  requireValid(batch?.target===target && batch.revision===revision &&
    ['synthetic','model','human'].includes(batch.source) &&
    Array.isArray(batch.entries) && batch.entries.length<=y.length);
  const vectors = new Map();
  for (const entry of batch.entries) {
    const i = entry?.index, p = entry?.p;
    requireValid(Number.isSafeInteger(i) && i>=0 && i<y.length && y[i]!==null &&
      !vectors.has(i) && Array.isArray(p) && p.length===3);
    let sum = 0;
    for (const value of p) {
      requireValid(Number.isFinite(value) && value>=0 && value<=1);
      sum += value;
    }
    requireValid(Math.abs(sum-1)<=1e-9);
    vectors.set(i,p);
  }
  return vectors;
}

// Seeded Fisher-Yates for reproducible comparisons only.
function shuffle(rows,seed) {
  requireValid(Number.isSafeInteger(seed) && seed>=0 && seed<=0xffffffff);
  let state = seed;
  for (let i=rows.length-1;i>0;i--) {
    state = (Math.imul(1664525,state)+1013904223)>>>0;
    const j = Math.floor((i+1)*state/4294967296);
    [rows[i],rows[j]] = [rows[j],rows[i]];
  }
}

function review(input,batch,options) {
  const y = input?.y;
  requireValid(Array.isArray(y) && y.length<=10000 && options);
  const {k,budget,policy,metric,order,seed} = options;
  requireValid(Number.isSafeInteger(budget) && budget>=0 && budget<=10000 &&
    ['observed','random','uncertain','sensitive','impact'].includes(policy) &&
    ['supportAll','original','frozen','improvement'].includes(metric));
  const delta = transitions(y,k,metric,order);
  const vectors = validateBatch(input,batch);
  const rows = [];
  for (let index=0;index<y.length;index++) {
    const label = y[index];
    if (label===null) continue;
    const p = vectors.get(index);
    requireValid(p);
    const current = p[[1,-1,0].indexOf(label)];
    let signed=0, impact=0, maximum=0;
    for (let b=0;b<3;b++) {
      const d = delta[3*index+b];
      signed += p[b]*d;
      impact += p[b]*Math.abs(d);
      maximum = Math.max(maximum,Math.abs(d));
    }
    rows.push({index,label,current,maximum,signed,impact});
  }
  if (policy==='random') shuffle(rows,seed);
  if (policy==='uncertain') rows.sort((a,b)=>a.current-b.current || a.index-b.index);
  if (policy==='sensitive') rows.sort((a,b)=>b.maximum-a.maximum || a.index-b.index);
  if (policy==='impact') rows.sort((a,b)=>b.impact-a.impact || a.index-b.index);
  return rows.slice(0,budget).map((row,i)=>({...row,rank:i+1}));
}

module.exports = {review,validateBatch};
