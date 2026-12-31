'use strict';

// Small samples only. Components can chain through intermediate comments.
// Return one group number per input position. Singletons are unresolved.
function group(rows, k, threshold) {
  if (!Number.isSafeInteger(k) || k < 1 || !Number.isFinite(threshold) ||
      threshold < -1 || threshold > 1) throw new RangeError('Invalid graph settings');
  const ids = new Set();
  const unit = rows.map(({ id, vector }) => {
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) throw new Error('Invalid ID');
    ids.add(id);
    if (!Array.isArray(vector) || vector.length !== rows[0].vector.length ||
        !vector.every(Number.isFinite)) throw new Error('Invalid vector');
    const norm = Math.hypot(...vector);
    if (!norm || !Number.isFinite(norm)) throw new Error('Invalid norm');
    return vector.map(v => v / norm);
  });
  const neighbors = unit.map((a, i) => {
    const scores = unit.map((b, j) => ({
      j, score: a.reduce((s, x, t) => s + x * b[t], 0)
    }));
    return new Set(scores.filter(x => x.j !== i && x.score >= threshold)
      .sort((x,y) => y.score - x.score || x.j - y.j)
      .slice(0,k).map(x => x.j));
  });
  const labels = rows.map(() => null);
  const seen = new Set();
  let next = 0;
  for (let i = 0; i < rows.length; i++) {
    if (seen.has(i)) continue;
    const component = [i];
    seen.add(i);
    for (const u of component) {
      for (const v of neighbors[u]) {
        if (seen.has(v) || !neighbors[v].has(u)) continue;
        seen.add(v);
        component.push(v);
      }
    }
    if (component.length > 1) {
      for (const j of component) labels[j] = next;
      next++;
    }
  }
  return labels;
}

module.exports = { group };
