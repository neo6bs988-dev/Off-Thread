"""진보·보수 비율(w)과 부풀림(g)으로 커뮤니티 글에서 여론을 추정한다. 식과 설정은 METHOD.md."""
import os, sys
import numpy as np
from scipy.special import expit, logit, logsumexp
from scipy.optimize import brentq
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shift-stretch'))
import model as old                             # 표 만들기(_table)와 보간(_lookup)을 그대로 쓴다

US = 0.522
W = (np.arange(30) + .5) / 30                   # 커뮤니티의 진보 비율
G = np.exp(np.linspace(-1.5, 1.5, 25))
IS = np.arange(0, 25, 2); S = old.S[IS]
X = np.linspace(-5, 5, 41)                      # logit L, logit C 의 격자
LL, CC = [v.ravel() for v in np.meshgrid(X, X, indexing='ij')]
PI = US * expit(LL) + (1 - US) * expit(CC)


def match(l, c, poll):
    """전체 조사 값에 맞도록 두 로짓을 같은 만큼 옮긴다"""
    d = brentq(lambda d: US * expit(l + d) + (1 - US) * expit(c + d) - poll, -15, 15)
    return l + d, c + d


def prior(pairs):
    """진보 방향으로 돌린 (logit L, logit C) 들의 평균과 공분산"""
    a = np.array(pairs); return a.mean(0), np.cov(a.T)


def log_prior(pr, s):
    """격자 위의 로그 확률. s = 0이면 두 방향을 반씩"""
    mu, P = pr[0], np.linalg.inv(pr[1])
    f = lambda t: -.5 * np.einsum('ni,ij,nj->n', (d := np.c_[LL, CC] * t - mu), P, d)
    v = f(s) if s else np.logaddexp(f(1), f(-1))
    return v - logsumexp(v)


def draws(pr, s, poll, rng, n=24):
    """정당별 값이 없는 배우는 안건: 전체 조사 값에 맞는 (logit L, logit C) 후보"""
    z = rng.multivariate_normal(*pr, n) * (s if s else rng.choice([-1, 1], n)[:, None])
    return np.array([match(*v, poll) for v in z])


def table(y, n): return old._table(y, n)[IS] if n else None


def learn(data, beta, stretch=True):
    """data: [(표, 후보들 [d, 2])]. 한 커뮤니티의 (σ, w, g) 사후분포"""
    g = G if stretch else np.ones(1)
    lp = -S[:, None, None] ** 2 / 2 + ((beta[0] - 1) * np.log(W) + (beta[1] - 1) * np.log(1 - W))[:, None] - np.log(g) ** 2 / (2 * .5 ** 2)
    for tab, lc in data:
        if tab is None: continue
        m = logit(W[:, None] * expit(lc[:, 0]) + (1 - W[:, None]) * expit(lc[:, 1]))
        lp = lp + logsumexp(old._lookup(tab, g[None, :, None] * m[:, None, :]), axis=3) - np.log(len(lc))
    return lp - logsumexp(lp)


def evidence(post, tab, stretch=True):
    """새 안건의 글이 (L, C) 격자에 주는 증거(로그)"""
    if tab is None: return np.zeros(len(LL))
    g = G if stretch else np.ones(1); out = np.full(len(LL), -np.inf)
    for i, w in enumerate(W):
        m = logit(w * expit(LL) + (1 - w) * expit(CC))
        out = np.logaddexp(out, logsumexp(post[:, i, :, None] + old._lookup(tab, g[:, None] * m), axis=(0, 1)))
    return out


def predict(lp):
    """미국 전체로 합친 찬성률의 중앙값과 95% 범위, 그리고 진보·보수의 평균 찬성률"""
    p = np.exp(lp - logsumexp(lp)); o = np.argsort(PI); c = np.cumsum(p[o]) - p[o] / 2
    return [*np.interp([.5, .025, .975], c, PI[o]), p @ expit(LL), p @ expit(CC)]


def summary(post):
    p = np.exp(post); o = {}
    for k, v, ax in (('w', W, (0, 2)), ('g', G if p.shape[2] > 1 else np.ones(1), (0, 1)), ('sigma', S, (1, 2))):
        q = p.sum(ax); o[k] = [round(float(x), 2) for x in (q @ v, *np.interp([.025, .975], np.cumsum(q) - q / 2, v))]
    return o
