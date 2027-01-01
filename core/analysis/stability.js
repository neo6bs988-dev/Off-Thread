'use strict';
const codes = [1,-1,0,null];

function stability(y,order,k,policy,budget=2) {
  const n = y?.length;
  const allowed = {binary:2,resolved:3,stress:4};
  if (!Array.isArray(y) || n>10000 || !Array.isArray(order) || order.length!==n ||
      !Number.isSafeInteger(k) || k<1 || k>n || ![0,1,2].includes(budget) ||
      typeof policy!=='string' || !Object.hasOwn(allowed,policy))
    throw new TypeError('Invalid stability configuration');
  const flags = new Uint8Array(n);
  const labels = new Uint8Array(n);
  for (let i=0;i<n;i++) {
    const j = order[i], a = codes.indexOf(y[i]);
    if (!Object.hasOwn(order,i) || !Number.isSafeInteger(j) || j<0 || j>=n || flags[j] ||
        !Object.hasOwn(y,i) || a<0) throw new TypeError('Invalid permutation or category');
    flags[j] = i<k ? 1 : 2;
    labels[i] = a;
  }
  const groups = new Map(), original = [0,0,0,0], frozen = [0,0,0,0];
  for (let i=0;i<n;i++) {
    const a = labels[i], left = Number(i<k), right = Number(flags[i]===1);
    const u = n*left-k, v = n*right-k;
    original[a]+=u;
    frozen[a]+=v;
    if (a>=allowed[policy]) continue;
    const key = 4*a+2*left+right;
    if (!groups.has(key)) groups.set(key,{a,u,v,indices:[]});
    const group = groups.get(key);
    if (group.indices.length<2) group.indices.push(i);
  }
  const norm = r=>r.reduce((s,x)=>s+Math.abs(x),0);
  const scale = 2*n*k, d0 = norm(original), d1 = norm(frozen);
  const result = {version:'fixed-v1',simulation:true,n,k,policy,budget,
    original:d0/scale,frozen:d1/scale,gain:(d0-d1)/scale,
    evaluated:[1,0,0],singleMin:null};
  for (const goal of ['loss','reverse']) {
    const met = goal==='loss' ? d0<=d1 : d0<d1;
    result[goal] = met ? {status:d0<d1?'ALREADY_WORSE':'ALREADY_NOT_BETTER',radius:0,edits:[]}
      : {status:'NOT_FOUND_WITHIN_BUDGET',radius:null};
  }
  if (!budget || d0<d1) return result;

  // Each group has identical residual increments. Two representatives suffice.
  const moves = [];
  for (const g of groups.values()) for (let b=0;b<allowed[policy];b++)
    if (b!==g.a) moves.push({g,b});

  function check(first,second) {
    const x = original.slice(), z = frozen.slice(), edits = [];
    for (const {g,b} of second?[first,second]:[first]) {
      const index = g.indices[edits.length && g===first.g ? 1 : 0];
      x[g.a]-=g.u; x[b]+=g.u;
      z[g.a]-=g.v; z[b]+=g.v;
      edits.push({index,from:codes[g.a],to:codes[b]});
    }
    result.evaluated[edits.length]++;
    const gap = norm(x)-norm(z);
    if (!second) result.singleMin = Math.min(result.singleMin??Infinity,gap/scale);
    for (const goal of ['loss','reverse']) {
      if (result[goal].radius!==null || gap>0 || (goal==='reverse' && gap===0)) continue;
      if (recount(labels,order,k,edits)!==gap) throw new Error('Witness mismatch');
      result[goal] = {status:'FOUND_EXACT',radius:edits.length,edits,gain:gap/scale};
    }
  }
  for (const m of moves) check(m);
  if (budget===2 && result.reverse.radius===null) {
    for (let i=0;i<moves.length;i++) for (let j=i;j<moves.length;j++) {
      const a = moves[i], b = moves[j];
      if (a.g===b.g && a.g.indices.length<2) continue;
      check(a,b);
      if (result.reverse.radius!==null) return result;
    }
  }
  return result;
}

// Independent witness check on explicit indices and reconstructed counts.
function recount(labels,order,k,edits) {
  const y = labels.slice(), counts = [0,0,0,0];
  for (const e of edits) y[e.index] = codes.indexOf(e.to);
  for (const a of y) counts[a]++;
  function distance(alternative) {
    const prefix = [0,0,0,0];
    for (let j=0;j<k;j++) prefix[y[alternative?order[j]:j]]++;
    return counts.reduce((s,t,a)=>s+Math.abs(y.length*prefix[a]-k*t),0);
  }
  return distance(false)-distance(true);
}

module.exports = {stability};
