"""답을 아는 가짜 자료로 코드 확인. 실제 글은 쓰지 않는다. 실행: python3 simulate.py"""
import numpy as np
from scipy.special import expit, logit
import ratio_model as m
rng = np.random.default_rng(3); TW, TG = [.9, .13, .65, .4], [1.5, 1., .8, 1.2]; BE = [(45, 5), (13, 87), (1, 1), (1, 1)]
err, cov, half = [], [], []
for rep in range(4):
    s = rng.choice([-1, 1], 23); lc = rng.multivariate_normal([1.1, -.4], [[.5, .1], [.1, .5]], 23) * s[:, None]
    pi = m.US * expit(lc[:, 0]) + (1 - m.US) * expit(lc[:, 1]); tabs = []
    for w, g in zip(TW, TG):
        z = expit(g * logit(w * expit(lc[:, 0]) + (1 - w) * expit(lc[:, 1])) + rng.normal(0, .4, 23)); tabs.append([m.table(y, 20) for y in rng.binomial(20, z)])
    pr = m.prior([lc[i] * s[i] for i in range(15)])
    P = [m.learn([(t[i], lc[i:i + 1] if i < 15 else m.draws(pr, s[i], pi[i], rng)) for i in range(20)], b) for t, b in zip(tabs, BE)]
    print([m.summary(p)['w'] for p in P])
    for i in range(20, 23):
        q = m.predict(m.log_prior(pr, s[i]) + sum(m.evidence(p, t[i]) for p, t in zip(P, tabs)))
        err.append(abs(q[0] - pi[i])); half.append(abs(.5 - pi[i])); cov.append(q[1] <= pi[i] <= q[2])
print('참 w', TW, '평균 오차 %p', round(100 * np.mean(err), 1), '모두 50%', round(100 * np.mean(half), 1), '범위 안', sum(cov), '/', len(cov))
