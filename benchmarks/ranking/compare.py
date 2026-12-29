"""Compare actual replay output with the integer Python reference."""
import json
import math
import subprocess
from itertools import product
from pathlib import Path

from benchmark import N, S, run

ROOT = Path(__file__).resolve().parents[2]
NODE = """
const {measure} = require('./demo/engine.js');
const cases = JSON.parse(require('node:fs').readFileSync(0,'utf8'));
const results = cases.map(counts => {
  const items = counts.flatMap((count,c) => Array.from({length:count},(_,i) =>
    ({id:c+'-'+i, text:'same', stance:[1,-1,0,null][c]})));
  const r = measure({version:'ot-demo-1', target:'synthetic', items});
  return [r.greedyIds, r.greedyTvd];
});
process.stdout.write(JSON.stringify(results));
"""


def compare():
    cases = [c for c in product(range(N + 1), repeat=4) if sum(c) == N]
    outputs = json.loads(subprocess.check_output(
        ['node', '-e', NODE], cwd=ROOT, text=True, input=json.dumps(cases)))
    maximum = 0
    pairs = 0
    for counts, (ids, distances) in zip(cases, outputs, strict=True):
        picks = []
        reference = run(counts, picks)
        if len(ids) != N or len(distances) != N or distances[-1] != 0:
            raise ValueError(f'Bad length or endpoint for {counts}')
        for k, category in enumerate(picks):
            expected = f'{category}-{picks[:k].count(category)}'
            if ids[k] != expected:
                raise ValueError(f'{counts} depth {k+1}: {ids[k]} != {expected}')
        for depth, (_, greedy, _, _) in enumerate(reference, 1):
            observed = distances[depth-1]
            delta = abs(observed - greedy / S)
            if not 0 <= observed <= 1 or delta > 1e-12:
                raise ValueError(f'{counts} depth {depth}: {observed} != {greedy / S}')
            maximum = max(maximum, delta)
            pairs += 1
    orders = math.factorial(N) // math.prod(map(math.factorial, (6,3,1,2)))
    if (len(cases), pairs, orders) != (455, 5005, 55440):
        raise ValueError('Unexpected benchmark coverage')
    print(f'{len(cases)} compositions, {pairs} depths, max error {maximum}, {orders} orders')


if __name__ == '__main__':
    compare()
