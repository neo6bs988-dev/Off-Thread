"""식의 각 부분이 필요한지 본다. 여론조사 값을 이미 본 12개 안건이라 참고용. 실행: python3 check_terms.py"""
import json, os, sys
import numpy as np
from scipy.special import expit, logit
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'shift-stretch'))
import model as m
from evaluate import SIGN12, load
C, R = load('random-12-issues/counts.json'), load('random-12-issues/result.json'); K = list(R); P = np.array([R[k]['poll'] for k in K]) / 100; G = m.G


def score(cell=lambda y, n: (y, n), sign=1, stretch=True):
    m.G = G if stretch else np.array([1.])
    D = [[(*cell(C[k][c][0], sum(C[k][c])), sign * SIGN12[k]) for k in K] for c in 'bh']; q = []
    for i in range(len(K)):
        o = [a for a in range(len(K)) if a != i]
        q.append(m.predict([m.evidence(m.learn([(*d[a], P[a]) for a in o]), *d[i]) for d in D], m.tau_of(P[o])))
    m.G = G; q = 100 * np.array(q)
    return dict(error=round(float(abs(q[:, 0] - 100 * P).mean()), 1), covered=int(((q[:, 1] <= 100 * P) & (100 * P <= q[:, 2])).sum()), width=round(float((q[:, 2] - q[:, 1]).mean()), 1)), q


def flip(se, sp):
    """AI가 찬성을 se, 반대를 sp 확률로 맞힌다고 할 때, 새 식이 그 오차를 흡수하는지 보는 모의실험"""
    r = np.random.default_rng(3); out = []
    for _ in range(20):
        pi = expit(r.normal(0, .8, 13)); s = r.choice([-1, 1], 13); z = expit(s * 1. + 1.3 * logit(pi) + r.normal(0, .4, 13))
        y = r.binomial(60, se * z + (1 - sp) * (1 - z)); d = [(y[i], 60, s[i], pi[i]) for i in range(13)]
        out.append(abs(m.predict([m.evidence(m.learn(d[1:]), *d[0][:3])], .8)[0] - pi[0]))
    return round(100 * float(np.mean(out)), 1)


if __name__ == '__main__':
    res = {}; full = None
    for name, a in {'전체 식': {}, '늘어남(g) 빼기': dict(stretch=False), '기울기(b) 빼기': dict(sign=0), '둘 다 빼기': dict(sign=0, stretch=False),
                    '글 수를 절반으로 보기': dict(cell=lambda y, n: (y / 2, n / 2)), '글 수를 4분의 1로 보기': dict(cell=lambda y, n: (y / 4, n / 4))}.items():
        res[name], q = score(**a); full = q if full is None else full
    i = K.index('guns'); o = [a for a in range(12) if a != i]
    ex = {c: dict(posts=C['guns'][c], **{k: round(v[0], 2) for k, v in m.summary(m.learn([(C[K[a]][c][0], sum(C[K[a]][c]), SIGN12[K[a]], P[a]) for a in o])).items()}) for c in 'bh'}
    for e in ex.values(): z = e['posts'][0] / sum(e['posts']); e['by_hand'] = round(100 * float(expit((logit(z) - e['b']) / e['g'])), 1)
    res = dict(terms=res, example_guns=dict(poll=round(100 * float(P[i]), 1), full=[round(float(v), 1) for v in full[i]], **ex), label_error={f'{a}/{b}': flip(a, b) for a, b in ((1, 1), (.9, .9), (.95, .8))})
    json.dump(res, open(os.path.join(H, 'check_terms.json'), 'w'), ensure_ascii=False, indent=1); print(json.dumps(res, ensure_ascii=False, indent=1))
