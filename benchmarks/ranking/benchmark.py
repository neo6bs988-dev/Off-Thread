"""Independent synthetic check. Python 3.10+. No network or product imports."""
from itertools import product
from math import comb, prod, lcm
import json
N = 12
# Use a common denominator for every prefix length.
S = 2 * N * lcm(*range(1, N + 1))

def tv(x, c):
    k = sum(x)
    return sum((abs(N * a - k * b) for a, b in zip(x, c))) * (S // (2 * N * k)) if k else 0

def step(x, i, d):
    return tuple((a + d * (i == j) for j, a in enumerate(x)))

def run(c, picks=None):
    origin = (0,) * 4
    best = [S] * (N + 1)
    total = [0] * (N + 1)
    dp = {origin: (0, None)}
    for x in product(*(range(b + 1) for b in c)):
        k = sum(x)
        v = tv(x, c)
        best[k] = min(best[k], v)
        total[k] += v * prod((comb(b, a) for a, b in zip(x, c)))
        if k:
            cost, prev = min(((dp[y][0], y) for i, a in enumerate(x) if a for y in [step(x, i, -1)]))
            dp[x] = (cost + v, prev)
    # Recover the single minimum-cost path.
    path = []
    x = c
    while x != origin:
        path.append(tv(x, c))
        x = dp[x][1]
    path.reverse()
    x = origin
    # Break ties by category index.
    greedy = []
    for k in range(1, N + 1):
        available = [i for i in range(4) if x[i] < c[i]]
        # Compare N times the deficit using integers.
        i = max(available, key=lambda j: k * c[j] - N * x[j])
        if picks is not None:
            picks.append(i)
        x = step(x, i, 1)
        greedy.append(tv(x, c))
    assert sum(path) == dp[c][0] <= sum(greedy)
    return [(total[k] / comb(N, k), greedy[k - 1], best[k], path[k - 1]) for k in range(1, N)]
if __name__ == '__main__':
    rows = [r for c in product(range(N + 1), repeat=4) if sum(c) == N for r in run(c)]
    assert len(rows) == 5005 and all((min(g, d) >= b for _, g, b, d in rows))
    names = ['random_pct', 'greedy_pct', 'depth_bound_pct', 'path_dp_pct']
    out = {name: sum(col) * 100 / S / len(rows)
           for name, col in zip(names, zip(*rows))}
    out.update(
        n=len(rows),
        greedy_matches=sum(g == b for _, g, b, d in rows),
        dp_matches=sum(d == b for _, g, b, d in rows),
        dp_worse_depths=sum(d > g for _, g, b, d in rows),
        dp_better_depths=sum(d < g for _, g, b, d in rows),
        max_greedy_gap_pp=max(g - b for _, g, b, d in rows) * 100 / S,
    )
    print(json.dumps(out, indent=2))
