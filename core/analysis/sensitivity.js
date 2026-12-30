'use strict';

const categories = [1,-1,0,null];
const limit = 10000;
const witnessLimit = 16;

function validate(n,k,policy) {
  if (!Number.isSafeInteger(k) || k<1 || k>n || n>limit)
    throw new RangeError('Require 1 <= depth <= size <= 10000');
  switch (policy) {
    case 'stress': return 4;
    case 'resolved': return 3;
    case 'binary': return 2;
    default: throw new TypeError('Unknown policy');
  }
}

function prefixSet(order,n,k) {
  if (!Array.isArray(order) || order.length!==n) throw new TypeError('Invalid order');
  const flags = new Uint8Array(n);
  for (let j=0;j<n;j++) {
    const i = order[j];
    if (!Number.isSafeInteger(i) || i<0 || i>=n || flags[i]) throw new TypeError('Invalid permutation');
    flags[i] = j<k ? 1 : 2;
  }
  return flags;
}

// Residual per class = N * prefix count - k * total count.
function distance(labels,k,flags) {
  const residual = [0,0,0,0];
  const weight = i => (flags ? flags[i]===1 : i<k) ? labels.length-k : -k;
  labels.forEach((a,i)=>{ residual[a]+=weight(i); });
  return {
    numerator:residual.reduce((s,x)=>s+Math.abs(x),0),
    delta(i,a,b) {
      const w = weight(i);
      return Math.abs(residual[a]-w)-Math.abs(residual[a])
        + Math.abs(residual[b]+w)-Math.abs(residual[b]);
    }
  };
}

// Compare integer numerators, including ties and signed improvements.
function summary(base,denominator) {
  const result = {baseline:base/denominator,min:null,max:null,maxAbs:null,
    tieCount:0,truncated:false,witnesses:[]};
  let worst = -1;
  function record(d,index,from,to) {
    const value = (base+d)/denominator;
    if (result.min===null || value<result.min) result.min=value;
    if (result.max===null || value>result.max) result.max=value;
    const size = Math.abs(d);
    if (size<worst) return;
    if (size>worst) {
      worst=size;
      result.maxAbs=size/denominator;
      result.witnesses.length=0;
      result.tieCount=0;
    }
    result.truncated = ++result.tieCount>witnessLimit;
    if (!result.truncated) result.witnesses.push({index,from:categories[from],to:categories[to],delta:d/denominator});
  }
  return {result,record};
}

function analyze(y,k,policy,order) {
  return evaluate(y,k,policy,order);
}

// Internal resolved-only bridge. Columns follow support, oppose, neutral.
function transitions(y,k,metric,order) {
  return evaluate(y,k,'resolved',order,metric);
}

function evaluate(y,k,policy,order,metric) {
  if (!Array.isArray(y)) throw new TypeError('Expected stance array');
  const n = y.length, count = validate(n,k,policy);
  const labels = Array.from({length:n},(_,i)=>{
    const a = categories.indexOf(y[i]);
    if (a<0 || !Object.hasOwn(y,i)) throw new TypeError('Invalid stance');
    return a;
  });
  const original = distance(labels,k);
  const frozen = order===undefined ? null : distance(labels,k,prefixSet(order,n,k));
  const scale = 2*n*k;
  const support = summary(labels.filter(a=>a===0).length,n);
  const exposure = summary(original.numerator,scale);
  const metrics = {supportAll:support.result,original:exposure.result};
  let alternative, gain;
  if (frozen) {
    alternative = summary(frozen.numerator,scale);
    gain = summary(original.numerator-frozen.numerator,scale);
    metrics.frozen = alternative.result;
    metrics.improvement = gain.result;
  }
  if (metric!==undefined && !Object.hasOwn(metrics,metric)) throw new TypeError('Unavailable metric');
  const changes = metric===undefined ? null : new Float64Array(n*count);
  let evaluated = 0;
  labels.forEach((a,i)=>{
    if (a>=count) return;
    for (let b=0;b<count;b++) {
      if (a===b) continue;
      evaluated++;
      const d = original.delta(i,a,b);
      const change = Number(b===0)-Number(a===0);
      if (changes) {
        if (metric==='supportAll') changes[i*count+b] = change/n;
        if (metric==='original') changes[i*count+b] = d/scale;
      }
      support.record(change,i,a,b);
      exposure.record(d,i,a,b);
      if (frozen) {
        const f = frozen.delta(i,a,b);
        if (metric==='frozen') changes[i*count+b] = f/scale;
        if (metric==='improvement') changes[i*count+b] = (d-f)/scale;
        alternative.record(f,i,a,b);
        gain.record(d-f,i,a,b);
      }
    }
  });
  if (changes) return changes;
  return {simulation:true,exact:true,n,k,policy,evaluated,metrics};
}

function analyzeReplay(input,k,policy) {
  if (!Array.isArray(input?.items)) throw new TypeError('Expected replay');
  validate(input.items.length,k,policy);
  let budget = 8000000;
  function charge(s,max) {
    if (typeof s!=='string' || s.length>max || (budget-=s.length)<0)
      throw new TypeError('Invalid replay field or size');
  }
  charge(input.target,32000);
  for (const row of input.items) {
    charge(row?.id,256);
    charge(row?.text,32000);
  }
  const {greedyIds} = require('../../demo/engine').measure(input);
  const positions = new Map(input.items.map((row,i)=>[row.id,i]));
  return analyze(input.items.map(row=>row.stance),k,policy,greedyIds.map(id=>positions.get(id)));
}

module.exports = {analyze,analyzeReplay,transitions};
