'use strict';

const mean = xs => xs.reduce((a,b)=>a+b,0)/xs.length;
const stop = new Set('진짜 정말 너무 그냥 이거 그건 이게 하는 이런 요즘 아니 아니라 아직 지금 사람 있는 없는 하면 것도 같은 저는 그게 이런 그럼 근데 합니다 제일 이해 절대 정말 너무 진짜'.split(' '));

function terms(text) {
  const words = text.toLowerCase().normalize('NFC').replace(/https?:\/\/\S+|@\S+/g,' ')
    .match(/[가-힣a-z0-9]{2,}/g) || [];
  return new Set(words.map(w=>w.replace(/^([가-힣]{2,}?)(에서는|라고|으로|에서|에게|은|는|이|가|을|를|도|만|에|와|과|의|야)$/,'$1'))
    .filter(w=>!stop.has(w)));
}

function frequencies(sets) {
  const counts = new Map();
  for (const words of sets) for (const word of words) counts.set(word,(counts.get(word)||0)+1);
  return counts;
}

// Average linkage. Recompute distances from the same fixed cosine matrix.
// Input order breaks ties; identical clusters merge even after reaching k=2.
function partition(dist) {
  const n = dist.length;
  const active = dist.map((_,i)=>[i]);
  const maxK = Math.min(n,Math.ceil(2*Math.sqrt(n)));
  const distance = (i,g) => mean(g.map(j=>dist[i][j]));
  let best = null;
  while (active.length>1) {
    let low=Infinity, left, right;
    for (let a=0;a<active.length;a++) {
      for (let b=a+1;b<active.length;b++) {
        const d=mean(active[a].map(i=>distance(i,active[b])));
        if (d<low) { low=d; left=a; right=b; }
      }
    }
    if (active.length<=maxK && low>1e-10) {
      const margins = Array(n).fill(null);
      for (const g of active) {
        if (g.length===1) continue;
        for (const i of g) {
          const a=distance(i,g.filter(j=>j!==i));
          const b=Math.min(...active.filter(h=>h!==g).map(h=>distance(i,h)));
          margins[i]=(b-a)/(Math.max(a,b)||1);
        }
      }
      const score=mean(margins.map(x=>x??0));
      const dominant=active.some(g=>g.length>n/2);
      if (!best || (best.dominant && !dominant) ||
          (best.dominant===dominant && score>=best.score))
        best={groups:active.slice(),margins,score,dominant};
    }
    active[left]=active[left].concat(active[right]).sort((a,b)=>a-b);
    active.splice(right,1);
  }
  return best || {groups:active,margins:Array(n).fill(null),score:null};
}

function summarize(rows, k=3) {
  if (!Array.isArray(rows) || rows.length>300 || !Number.isSafeInteger(k) || k<1)
    throw new RangeError('Use up to 300 ordered rows and a positive depth');
  const n=rows.length, depth=Math.min(k,n);
  const seen=new Set();
  const vectors=rows.map(({id,text,vector})=>{
    if (typeof id!=='string'||!id.trim()||seen.has(id)||typeof text!=='string'||
        !Array.isArray(vector)||vector.length!==rows[0].vector.length||
        !vector.every(Number.isFinite)) throw new Error('Invalid row');
    seen.add(id);
    const norm=Math.hypot(...vector);
    if (!norm||!Number.isFinite(norm)) throw new Error('Invalid vector');
    return vector.map(x=>x/norm);
  });
  const dist=vectors.map((v,i)=>vectors.map((w,j)=>i===j?0:
    Math.max(0,1-v.reduce((s,x,t)=>s+x*w[t],0))));
  const {groups,margins,score}=partition(dist);
  const words=rows.map(r=>terms(r.text)), df=frequencies(words);
  function counts(group) {
    const first=group.filter(i=>i<depth).length;
    return {ids:group.map(i=>rows[i].id),count:group.length,first,
      gap:n?first/depth-group.length/n:null};
  }
  const topics=[], unknown=[];
  for (const g of groups) {
    if (g.length===1) { unknown.push(g[0]); continue; }
    const cost=i=>mean(g.map(j=>dist[i][j]));
    const medoid=g.reduce((a,b)=>cost(b)<cost(a)?b:a);
    const ranked=[...frequencies(g.map(i=>words[i]))].filter(([,c])=>c>=2)
      .map(([w,c])=>[w,c*(1+Math.log((n+1)/(df.get(w)+1)))])
      .sort((a,b)=>b[1]-a[1]);
    const name=ranked.slice(0,2).map(([w])=>w).join(' · ')||null;
    topics.push({...counts(g),name,representative:rows[medoid].id,
      margin:score===null?null:mean(g.map(i=>margins[i]))});
  }
  return {n,depth,score,dominant:topics.some(t=>t.count>n/2),topics,unresolved:counts(unknown.sort((a,b)=>a-b))};
}
module.exports={summarize};

if (require.main === module) {
  try {
    const input = JSON.parse(require('node:fs').readFileSync(0,'utf8'));
    process.stdout.write(JSON.stringify(summarize(input.rows,input.depth),null,2)+'\n');
  } catch {
    console.error('Check input rows, IDs, vectors and depth.');
    process.exitCode=1;
  }
}
