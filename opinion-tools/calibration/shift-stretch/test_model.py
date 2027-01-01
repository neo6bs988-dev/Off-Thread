"""답을 아는 가짜 자료로 확인한다. 실제 결과는 쓰지 않는다. 실행: python3 test_model.py"""
import numpy as np
from scipy.special import expit, logit
import model as m

r = np.random.default_rng(0)


def fake(k, n, b, g, sd):
    s = r.choice([-1, 1], k); t = r.normal(0, .7, k)
    y = r.binomial(n, expit(s * b + g * t + r.normal(0, sd, k)))
    return [(int(a), n, int(c), float(expit(x))) for a, c, x in zip(y, s, t)]


# 1. 자료가 많으면 정답을 되찾는다
q = m.summary(m.learn(fake(60, 200, .8, 1.6, .4)))
print('정답 b .8 g 1.6 σ .4 ->', {k: [round(x, 2) for x in v] for k, v in q.items()})
assert q['b'][1] < .8 < q['b'][2] and q['g'][1] < 1.6 < q['g'][2] and q['sigma'][1] < .4 < q['sigma'][2]
# 2. 글이 없으면 사전분포 그대로(중앙 50%)
p = m.predict([m.evidence(m.learn([]), 0, 0, 1)], .7); assert abs(p[0] - .5) < .01
# 3. 찬성·반대를 뒤집으면 답도 뒤집힌다
d = fake(12, 30, .8, 1.6, .4); L = m.learn(d); L2 = m.learn([(n - y, n, -s, 1 - x) for y, n, s, x in d])
a = m.predict([m.evidence(L, 20, 30, 1)], .7); b = m.predict([m.evidence(L2, 10, 30, -1)], .7)
assert abs(a[0] + b[0] - 1) < .01
# 4. 진보 쪽 커뮤니티의 50 대 50은 진보 쪽 안건에서 50%보다 낮게 읽힌다
L = m.learn(fake(100, 100, .8, 1.2, .3)); assert m.predict([m.evidence(L, 15, 30, 1)], .7)[0] < .45
# 5. 안건 11개로 배워도 95% 범위가 제대로 맞는다
hit = 0
for _ in range(150):
    d = fake(12, 25, r.normal(0, .7), np.exp(r.normal(0, .3)), .5); y, n, s, x = d[-1]
    q = m.predict([m.evidence(m.learn(d[:-1]), y, n, s)], .7); hit += q[1] <= x <= q[2]
print('95% 범위 적중', hit, '/ 150'); assert hit >= 134
# 6. 논문 식이 잡음 없는 자료에서 정답을 되찾는다
t = np.linspace(-1, 1, 40); d = [(expit(.5 + .7 * x) * 1e6, 1e6, 1, float(expit(x))) for x in t]
b, lam, _ = m.paper_fit(d); print('논문 식 b .5 λ .3 ->', round(b, 3), round(lam, 3)); assert abs(b - .5) < .02 and abs(lam - .3) < .02
print('모두 통과')
