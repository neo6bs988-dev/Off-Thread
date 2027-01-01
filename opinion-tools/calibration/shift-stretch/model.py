"""커뮤니티의 치우침(b)과 늘어남(g)을 다른 안건에서 배워 새 안건의 여론을 추정한다. 식과 설정은 METHOD.md."""
import numpy as np
from scipy.special import expit, logit, gammaln, logsumexp
from scipy.optimize import least_squares

B = np.linspace(-3, 3, 49)
G = np.exp(np.linspace(-1.5, 1.5, 41))
S = np.linspace(0.05, 3, 25)
Z, ZW = np.polynomial.hermite_e.hermegauss(25)
ZW = np.log(ZW / ZW.sum())
T = np.linspace(-5, 5, 201)                     # 새 안건 logit π의 격자
M = np.linspace(-12, 12, 481)                   # e를 더하기 전 평균의 격자


def _table(y, n):
    """log P(y | 평균 m, σ). e를 적분해 둔 표 [σ, m]"""
    eta = M[None, :, None] + S[:, None, None] * Z
    ll = y * -np.logaddexp(0, -eta) + (n - y) * -np.logaddexp(0, eta)
    ll += gammaln(n + 1) - gammaln(y + 1) - gammaln(n - y + 1)
    return logsumexp(ll + ZW, axis=2)


def _lookup(tab, m):
    """표를 직선 보간. m의 모양 [...] -> [σ, ...]"""
    x = (np.clip(m, M[0], M[-1]) - M[0]) / (M[1] - M[0])
    i = np.minimum(x.astype(int), len(M) - 2)
    f = x - i
    return tab[:, i] * (1 - f) + tab[:, i + 1] * f


def learn(data):
    """data: [(y, n, s, 여론조사 비율 0~1)]. b, g, σ의 사후분포 [σ, b, g]"""
    lp = (-B[:, None] ** 2 / 2 - np.log(G)[None, :] ** 2 / (2 * .5 ** 2))[None] - S[:, None, None] ** 2 / 2
    for y, n, s, p in data:
        if n > 0:
            lp = lp + _lookup(_table(y, n), s * B[:, None] + G[None, :] * logit(np.clip(p, .005, .995)))
    return lp - logsumexp(lp)


def evidence(post, y, n, s):
    """새 안건의 글이 logit π = T에 주는 증거(로그)"""
    if n == 0:
        return np.zeros(len(T))
    tab = _table(y, n)
    return np.array([logsumexp(post + _lookup(tab, s * B[:, None] + G[None, :] * t)) for t in T])


def predict(evs, tau):
    """커뮤니티들의 증거를 합쳐 중앙값과 95% 범위(0~1)를 낸다"""
    lp = -T ** 2 / (2 * tau ** 2) + sum(evs)
    w = np.exp(lp - logsumexp(lp))
    c = np.cumsum(w) - w / 2
    return expit(np.interp([.5, .025, .975], c, T))


def tau_of(polls):
    return float(np.sqrt(np.mean(logit(np.clip(polls, .005, .995)) ** 2)))


def summary(post):
    """b, g, σ의 평균과 95% 범위"""
    p, out = np.exp(post), {}
    for name, grid, ax in (('b', B, (0, 2)), ('g', G, (0, 1)), ('sigma', S, (1, 2))):
        w = p.sum(ax)
        out[name] = [float(w @ grid), *map(float, np.interp([.025, .975], np.cumsum(w) - w / 2, grid))]
    return out


def paper_fit(data):
    """논문의 두 조건: 진보 쪽 비율로 맞춘 뒤, 오차를 조사 값에 회귀한 직선·제곱 계수가 0이 되는 (b, λ)"""
    d = [((y + .5) / (n + 1), p) if s > 0 else (1 - (y + .5) / (n + 1), 1 - p) for y, n, s, p in data if s and n]
    th, pi = np.array(d).T
    X = np.c_[np.ones(len(pi)), pi - pi.mean(), (pi - pi.mean()) ** 2]
    f = lambda q: np.linalg.lstsq(X, expit((logit(th) - q[0]) / (1 - q[1])) - pi, rcond=None)[0][1:]
    r = least_squares(f, [0, 0], bounds=([-4, -5], [4, .95]))
    return float(r.x[0]), float(r.x[1]), float(np.abs(r.fun).max())


def paper_apply(y, n, s, b, lam):
    return float(expit((logit((y + .5) / (n + 1)) - s * b) / (1 - lam)))
