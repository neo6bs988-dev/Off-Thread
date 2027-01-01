"""여론조사와 다시 비교한다. 한 안건씩 빼고 배운다. 실행: python3 evaluate.py -> result.json"""
import json, os
import numpy as np
import model as m

H = os.path.dirname(os.path.abspath(__file__))
load = lambda f: json.load(open(os.path.join(H, '..', f)))
SIGN12 = dict(tariffs=-1, drugs=1, ai_rules=1, healthcare=1, unions=1, nuclear=-1, school_choice=-1, guns=1, gaza=-1,
              death_penalty=-1, ukraine=1, gambling=0)
CON = {'Death Penalty', 'Torture', 'Capitalism', 'Electoral College', 'Border Fence', 'War in Afghanistan'}


def shrink(raw, poll):
    """지금 방식: 50% 쪽으로 당기기"""
    x, t, o = raw - 50, poll - 50, []
    for i in range(len(x)):
        k = np.arange(len(x)) != i
        o.append(50 + np.clip(x[k] @ t[k] / (x[k] @ x[k]), 0, 1) * x[i])
    return np.array(o)


def run(cells, sign, poll, raw):
    """cells[안건][커뮤니티] = (찬성, 전체)"""
    K, J = len(poll), len(cells[0]); p = poll / 100; out = {}
    for name, s in (('새 방법', sign), ('새 방법, 방향 정보 없이', np.zeros(K, int))):
        q = []
        for i in range(K):
            k = [a for a in range(K) if a != i]
            ev = [m.evidence(m.learn([(*cells[a][j], s[a], p[a]) for a in k]), *cells[i][j], s[i]) for j in range(J)]
            q.append(m.predict(ev, m.tau_of(p[k])))
        out[name] = 100 * np.array(q)
    q, fits = [], []
    for i in range(K):
        e = []
        for j in range(J):
            b, lam, miss = m.paper_fit([(*cells[a][j], sign[a], p[a]) for a in range(K) if a != i]); fits.append((b, lam, miss))
            if cells[i][j][1]: e.append(m.paper_apply(*cells[i][j], sign[i], b, lam))
        q.append(100 * np.mean(e))
    out['논문에 더 가까운 판'] = np.array(q)
    est = {'보정 전': raw, '지금 방식': shrink(raw, poll), '모두 50%': np.full(K, 50.), **{k: v[:, 0] if v.ndim > 1 else v for k, v in out.items()}}
    err = {k: abs(v - poll) for k, v in est.items()}
    ix = np.random.default_rng(1).integers(0, K, (5000, K))
    ci = lambda a, b: [round(float(v), 1) for v in (np.mean(err[a] - err[b]), *np.percentile((err[a] - err[b])[ix].mean(1), [2.5, 97.5]))]
    iv = out['새 방법']
    return dict(mean_error={k: round(float(v.mean()), 1) for k, v in err.items()},
                new_minus={b: ci('새 방법', b) for b in ('보정 전', '지금 방식', '모두 50%')},
                closer_than_raw=int((err['새 방법'] < err['보정 전']).sum()), closer_than_current=int((err['새 방법'] < err['지금 방식']).sum()),
                covered=int(((iv[:, 1] <= poll) & (poll <= iv[:, 2])).sum()), issues=K, interval_width=round(float((iv[:, 2] - iv[:, 1]).mean()), 1),
                learned=[m.summary(m.learn([(*cells[a][j], sign[a], p[a]) for a in range(K)])) for j in range(J)],
                paper_fit_range=dict(b=[round(min(f[0] for f in fits), 2), round(max(f[0] for f in fits), 2)], lam=[round(min(f[1] for f in fits), 2), round(max(f[1] for f in fits), 2)], worst_miss=round(max(f[2] for f in fits), 3)),
                rows=[dict(poll=round(float(poll[i]), 1), **{k: round(float(v[i]), 1) for k, v in est.items() if k != '모두 50%'}, low=round(float(iv[i, 1]), 1), high=round(float(iv[i, 2]), 1)) for i in range(K)])


if __name__ == '__main__':
    C, R = load('random-12-issues/counts.json'), load('random-12-issues/result.json'); K = list(R); res = {}
    res['무작위 12개'] = run([[(C[k][c][0], sum(C[k][c])) for c in 'bh'] for k in K], np.array([SIGN12[k] for k in K]),
                        np.array([R[k]['poll'] for k in K]), np.array([R[k]['before'] for k in K])); names = {'무작위 12개': K}
    D = load('debate-org/result.json')['topics']; sg = np.array([-1 if k in CON else 1 for k in D]); pl = np.array([v['poll'] for v in D.values()])
    for t, f in (('debate.org, MRP 값', '5b 회귀 후 층화, 네 가지'), ('debate.org, 전체 회원', '1 보정 전(전체 회원)')):
        x = np.array([v[f] for v in D.values()]); res[t] = run([[(round(4 * a), 400)] for a in x], sg, pl, x); names[t] = list(D)
    for t in res: res[t]['rows'] = dict(zip(names[t], res[t]['rows']))
    json.dump(res, open(os.path.join(H, 'result.json'), 'w'), ensure_ascii=False, indent=1)
    for t, r in res.items():
        print('##', t); [print(' ', k, v) for k, v in r.items() if k != 'rows']
        for k, v in r['rows'].items(): print('   ', k, v)
