'use strict';

const Replay = (() => {
  // Index order also defines the tie break.
  const labels = ['support', 'oppose', 'neutral', 'unresolved'];
  const codes = [1, -1, 0, null];
  const valid = x => typeof x === 'string' && x.trim().length > 0;

  function invalid(field, index) {
    throw new TypeError('Invalid ' + field + ' at item ' + index);
  }

  function convert(batch) {
    if (batch?.schemaVersion !== '0.1' || !valid(batch.discussionId) ||
        !valid(batch.target?.id) || !valid(batch.target.text) || !Array.isArray(batch.comments))
      throw new TypeError('Invalid labelled discussion');
    const items = batch.comments.map((row, i) => {
      const index = labels.indexOf(row?.stance);
      if (index < 0) invalid('stance', i);
      if (row.originalIndex !== i) invalid('originalIndex', i);
      if (row.targetId !== batch.target.id) invalid('targetId', i);
      if (!valid(row.text)) invalid('text', i);
      if (!Array.isArray(row.evidence) ||
          row.evidence.some(span => !valid(span) || !row.text.includes(span)))
        invalid('evidence', i);
      if (index === 3 && !valid(row.uncertaintyReason)) invalid('uncertaintyReason', i);
      return {id: row.id, text: row.text, stance: codes[index]};
    });
    return {version: 'ot-demo-1', target: batch.target.text, items};
  }

  function measure(input) {
    if (input?.version !== 'ot-demo-1' || !valid(input.target) || !Array.isArray(input.items))
      throw new TypeError('Invalid demo contract');
    const n = input.items.length;
    const ids = new Set();
    const groups = codes.map(() => []);
    const original = Array.from(input.items, (row, i) => {
      const c = codes.indexOf(row?.stance);
      if (c < 0) invalid('stance', i);
      if (!valid(row.id) || ids.has(row.id)) invalid('id', i);
      if (!valid(row.text)) invalid('text', i);
      ids.add(row.id);
      groups[c].push(row.id);
      return c;
    });
    const totals = groups.map(g => g.length);
    const counts = Object.fromEntries(labels.map((key, i) => [key, totals[i]]));
    const classifiableCount = n - counts.unresolved;
    const supportAll = n ? counts.support / n : null;
    const supportResolved = classifiableCount ? counts.support / classifiableCount : null;
    const supportBounds = {lower: supportAll, upper: n ? (counts.support + counts.unresolved) / n : null};
    const greedyIds = [], originalTvd = [], greedyTvd = [];
    const seen = [0,0,0,0], used = [0,0,0,0];
    function distance(prefix, k) {
      return totals.reduce((sum, total, i) => sum + Math.abs(n * prefix[i] - k * total), 0) / (2 * k * n);
    }
    for (let k = 1; k <= n; k++) {
      let best = -Infinity, pick = -1;
      for (let i = 0; i < 4; i++) {
        const deficit = k * totals[i] - n * used[i];
        if (used[i] < totals[i] && deficit > best) {
          best = deficit;
          pick = i;
        }
      }
      greedyIds.push(groups[pick][used[pick]++]);
      seen[original[k - 1]]++;
      originalTvd.push(distance(seen, k));
      greedyTvd.push(distance(used, k));
    }
    return {totalCount:n, counts, classifiableCount, supportAll, supportResolved,
      supportBounds, greedyIds, originalTvd, greedyTvd};
  }

  function session(batch) {
    const input = convert(batch);
    const result = measure(input);
    const n = result.totalCount;
    const preview = {target:input.target, totalCount:n,
      items:input.items.slice(0,3).map(({id,text}) => ({id,text}))};
    let submitted = false;
    return {preview, predict(value) {
      if (submitted || !n || !Number.isInteger(value) || value < 0 || value > n)
        throw new RangeError('Invalid or repeated prediction');
      submitted = true;
      return {...result, error: Math.abs(value - result.counts.support)};
    }};
  }
  return {convert, measure, session};
})();
if (typeof module !== 'undefined') module.exports = Replay;
