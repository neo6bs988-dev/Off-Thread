"""통계용 글을 늘리기 전과 후를 비교한다. 안건을 하나씩 빼고 추정해 그 안건의 여론조사와 비교하며, 배우는 쪽의 글 수도 함께 늘린다.
트루스소셜은 전과 후 모두 뺐다. 실행: python3 compare.py -> result.json"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'composition'))
import evaluate as e
D = {w: json.load(open(os.path.join(H, 'counts_%s.json' % w))) for w in ('before', 'after')}


def one(a):
    w, i = a; e.CELL = {k: [tuple(D[w][k]['cells'][c]) for c in e.COM] for k in e.K}; r = e.one(i); return w, e.K[i], dict(raw=float(r['raw']), est=[float(x) for x in r['ratio'][:3]])


if __name__ == '__main__':
    with Pool(4) as p: R = {(w, k): r for w, k, r in p.map(one, [(w, i) for w in D for i in range(len(e.K))], 1)}
    new = [k for k in e.K if D['before'][k] != D['after'][k]]; n = lambda w, k: sum(v[1] for v in D[w][k]['cells'].values())
    rows = {k: dict(poll=round(100 * e.POLL[k], 1), **{w: dict(posts=n(w, k), raw=round(100 * R[w, k]['raw'], 1), est=[round(100 * x, 1) for x in R[w, k]['est']]) for w in D}) for k in e.K}
    out = dict(rows=rows)
    for name, ks in (('늘린 안건', new), ('전체', e.K)):
        t = np.array([e.POLL[k] for k in ks]); E = {w: 100 * abs(np.array([R[w, k]['est'][0] for k in ks]) - t) for w in D}; d = E['after'] - E['before']
        ix = np.random.default_rng(1).integers(0, len(ks), (5000, len(ks)))
        out[name] = dict(issues=len(ks), change=[round(float(x), 1) for x in (d.mean(), *np.percentile(d[ix].mean(1), [2.5, 97.5]))], **{w: dict(
            posts=sum(n(w, k) for k in ks), raw_error=round(float(np.mean([100 * abs(R[w, k]['raw'] - e.POLL[k]) for k in ks])), 1), error=round(float(E[w].mean()), 1),
            width=round(float(np.mean([100 * (R[w, k]['est'][2] - R[w, k]['est'][1]) for k in ks])), 1), covered=sum(R[w, k]['est'][1] <= e.POLL[k] <= R[w, k]['est'][2] for k in ks)) for w in D})
    json.dump(out, open(os.path.join(H, 'result.json'), 'w'), ensure_ascii=False, indent=1); print(json.dumps({k: v for k, v in out.items() if k != 'rows'}, ensure_ascii=False, indent=1))
    for k in new: print(k, rows[k])
