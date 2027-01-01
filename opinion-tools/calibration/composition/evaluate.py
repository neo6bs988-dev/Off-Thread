"""배우는 안건 22개에서 한 안건씩 빼고 비교한다. 실행: python3 evaluate.py -> result.json"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from scipy.special import logit
import ratio_model as m
old = m.old
H = os.path.dirname(os.path.abspath(__file__)); load = lambda f: json.load(open(os.path.join(H, f)))
POLL = {k: v['share'] / 100 for k, v in load('../evidence/polls.json')['polls'].items() if v.get('share') is not None}
SIGN = dict(tariffs=-1, drugs=1, ai_rules=1, healthcare=1, unions=1, nuclear=-1, school_choice=-1, guns=1, gaza=-1, death_penalty=-1, ukraine=1, gambling=0,
            abortion=1, immigration=-1, vaccines=1, books=-1, religion=-1, school_phones=0, police=1, remote_work=1, trans_rights=-1, self_driving=0)
OLD, NEW = load('../random-12-issues/counts.json'), load('../new-issues/counts.json'); COM = 'bhtn'
SH = load('shares.json'); BETA = [SH[k]['beta'] for k in ('블루스카이', '해커뉴스', '트루스소셜', '노스트르')]
K = [k for k in SIGN if k in POLL]


def cell(k, c):
    v = NEW.get(k, {}).get(c) or OLD.get(k, {}).get(c) or [0, 0]
    return v[0], v[0] + v[1]


CELL = {k: [cell(k, c) for c in COM] for k in K}
frac = lambda v: v[0] / (v[0] + v[1]) if len(v) > 1 else v[0] / 100
PARTY = {k: np.array([m.match(logit(frac(v['진보'])), logit(frac(v['보수'])), POLL[k])]) for k, v in load('party.json')['값'].items()}


def raw(k):
    big = [y / n for y, n in CELL[k] if n >= 5]
    return np.mean(big) if big else sum(y for y, n in CELL[k]) / max(1, sum(n for y, n in CELL[k]))


def one(i):
    k = K[i]; tr = [a for a in K if a != k]; rng = np.random.default_rng(i); out = {'raw': raw(k), 'half': .5}
    pr = m.prior([PARTY[a][0] * SIGN[a] for a in tr if a in PARTY and SIGN[a]])
    lc = {a: PARTY[a] if a in PARTY else m.draws(pr, SIGN[a], POLL[a], rng) for a in tr}
    T = {a: [m.table(*c) for c in CELL[a]] for a in K}; lp = m.log_prior(pr, SIGN[k])
    out['prior'] = m.predict(lp)
    for name, st in (('ratio', True), ('ratio_g1', False)):
        out[name] = m.predict(lp + sum(m.evidence(m.learn([(T[a][j], lc[a]) for a in tr], BETA[j], st), T[k][j], st) for j in range(4)))
    ev = [old.evidence(old.learn([(*CELL[a][j], SIGN[a], POLL[a]) for a in tr]), *CELL[k][j], SIGN[k]) for j in range(4)]
    out['shift'] = list(old.predict(ev, old.tau_of(np.array([POLL[a] for a in tr]))))
    return out


if __name__ == '__main__':
    with Pool(4) as p: R = p.map(one, range(len(K)), 1)
    t = np.array([POLL[k] for k in K]); f = lambda n: np.array([np.atleast_1d(r[n])[0] for r in R])
    E = {n: 100 * abs(f(n) - t) for n in R[0]}; ix = np.random.default_rng(1).integers(0, len(K), (5000, len(K)))
    ci = lambda a, b: [round(float(v), 1) for v in ((E[a] - E[b]).mean(), *np.percentile((E[a] - E[b])[ix].mean(1), [2.5, 97.5]))]
    cov = {n: [int(sum(r[n][1] <= x <= r[n][2] for r, x in zip(R, t))), round(100 * float(np.mean([r[n][2] - r[n][1] for r in R])), 1)] for n in ('ratio', 'ratio_g1', 'shift', 'prior')}
    pr = m.prior([PARTY[a][0] * SIGN[a] for a in K if a in PARTY and SIGN[a]]); rng = np.random.default_rng(0)
    lc = {a: PARTY[a] if a in PARTY else m.draws(pr, SIGN[a], POLL[a], rng) for a in K}
    learned = {c: m.summary(m.learn([(m.table(*CELL[a][j]), lc[a]) for a in K], BETA[j])) for j, c in enumerate(COM)}
    res = dict(issues=len(K), mean_error={n: round(float(v.mean()), 1) for n, v in E.items()}, covered_width=cov,
               ratio_minus={b: ci('ratio', b) for b in ('raw', 'half', 'shift', 'ratio_g1', 'prior')}, learned=learned,
               rows={k: dict(poll=round(100 * POLL[k], 1), **{n: [round(100 * float(x), 1) for x in np.atleast_1d(v)] for n, v in r.items()}) for k, r in zip(K, R)})
    json.dump(res, open(os.path.join(H, 'result.json'), 'w'), ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in res.items() if k != 'rows'}, ensure_ascii=False)); [print(k, v) for k, v in res['rows'].items()]
