'use strict';

// Ordered comments, one aligned label per run. Cluster numbers can vary across runs.
function consensus(rows, rules, threshold = 0.6) {
  if (!Array.isArray(rows) || rows.length > 300 || !Number.isFinite(threshold) ||
      threshold <= 0 || threshold > 1) throw Error('Invalid sample or threshold');
  const runs = rows[0]?.labels?.length ?? 0;
  const ids = new Set();
  for (const {id,text,labels} of rows) {
    if (typeof id !== 'string' || !id.trim() || ids.has(id) || typeof text !== 'string' ||
        !Array.isArray(labels) || labels.length !== runs || runs < 2 ||
        !labels.every(x => Number.isSafeInteger(x) && x >= 0)) throw Error('Invalid input row');
    ids.add(id);
  }
  if (!Array.isArray(rules) || rules.some(r => typeof r.name !== 'string' || !r.name.trim() ||
      !Array.isArray(r.terms) || !r.terms.length ||
      r.terms.some(t => typeof t !== 'string' || !t.trim()))) throw Error('Invalid rule');

  const edges = [];
  const matrix = rows.map((r,i) => rows.map((s,j) => {
    const agreement = r.labels.filter((v,k) => v === s.labels[k]).length / runs;
    if (i < j && agreement >= threshold) edges.push({i,j,agreement});
    return agreement;
  }));
  const sets = rows.map((_,i) => [i]);
  // Greedy complete-link constraint, equal scores prefer original order.
  edges.sort((a,b) => b.agreement-a.agreement || a.i-b.i || a.j-b.j);
  for (const {i,j} of edges) {
    const a = sets[i], b = sets[j];
    if (a === b || a.some(x => b.some(y => matrix[x][y] < threshold))) continue;
    const merged = a.concat(b).sort((x,y) => x-y);
    for (const x of merged) sets[x] = merged;
  }
  const groups = [], unresolved = [];
  for (const members of new Set(sets)) {
    if (members.length === 1) {
      unresolved.push(rows[members[0]].id);
      continue;
    }
    const matches = [];
    for (const rule of rules) {
      const evidence = [];
      for (const i of members) {
        const term = rule.terms.find(t => rows[i].text.includes(t));
        if (term) evidence.push({id:rows[i].id,term});
      }
      if (evidence.length >= 2 && evidence.length * 3 >= members.length * 2)
        matches.push({name:rule.name,evidence});
    }
    const chosen = matches.length === 1 ? matches[0] : {name:null,evidence:[]};
    const minimum = Math.min(...members.map(i => Math.min(...members.map(j => matrix[i][j]))));
    groups.push({ids:members.map(i => rows[i].id),minimum,...chosen});
  }
  return {runs,threshold,total:rows.length,groups,unresolved};
}
module.exports = {consensus};

if (require.main === module) {
  try {
    const {rows,rules,threshold} = JSON.parse(require('node:fs').readFileSync(0,'utf8'));
    console.log(JSON.stringify(consensus(rows,rules,threshold)));
  } catch {
    console.error('Invalid topic input');
    process.exitCode = 1;
  }
}
