"""커뮤니티별 글 찬성률과 임베딩 축으로 여론을 추정한다. 진보·보수는 쓰지 않는다. 식은 METHOD.md.

코드에서: predict(cells, x, leave_out) -> {share, low, high, axis_used, polls_left_out}
  cells = {'b': (찬성 수, 찬반이 드러난 수), 'h': ..., 'n': ...}   블루스카이, 해커뉴스, 노스트르
  x     = direction(글, 부호, embed)   찬성 글과 반대 글이 3개씩 안 되면 None이고, 그때는 글 찬성률만 쓴다
"""
import functools, json, math, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); COM = 'bhn'; LAM = np.logspace(-1, 4, 20); DIM = 384; MIN_CELL, MIN_SIDE = 5, 3
TRAIN = json.load(open(os.path.join(HERE, 'train.json'), encoding='utf-8')); K = list(TRAIN)
logit = lambda p: np.log(p / (1 - p)); sigmoid = lambda a: 1 / (1 + np.exp(-a))


def row(cells): return np.array([logit((cells[c][0] + .5) / (cells[c][1] + 1)) if cells.get(c, (0, 0))[1] else 0. for c in COM])


def arrays(keys):
    T = [TRAIN[k] for k in keys]; Z = np.array([row(t['cells']) for t in T]); poll = logit(np.array([t['poll'] for t in T]))
    return Z, np.array([t['x'] or [0.] * DIM for t in T]), poll, np.array([[t['cells'][c][1] >= MIN_CELL for c in COM] for t in T]), np.array([t['cluster'] for t in T])


def fit_axis(X, Y, OK):
    """XᵀY의 첫 특이벡터. (w, v): 쏠림 ≈ (x·w)v"""
    Y = Y * OK; w = X.T @ Y @ np.linalg.svd(X.T @ Y, full_matrices=False)[2][0]; w /= np.linalg.norm(w) + 1e-12; t = X @ w
    return w, t @ Y / (t ** 2 @ OK + 1e-9)


def fold(c, J, a):
    """묶음을 뺀 릿지의 오차(조사 − 추정)"""
    r = np.zeros(len(a))
    for g in dict.fromkeys(c): i = np.where(c == g)[0]; r[i] = np.linalg.solve(J[np.ix_(i, i)], a[i])
    return r


@functools.lru_cache(maxsize=64)
def learned(out=()):
    """out의 묶음을 빼고 배운 것: 축, 계수, 95% 범위의 반폭"""
    keep = [k for k in K if TRAIN[k]['cluster'] not in out]; Z, X, poll, OK, c = arrays(keep); rms = np.sqrt((X ** 2).sum(1).mean()); X = X / rms; Y = Z - poll[:, None]; S = np.zeros_like(Z)
    for g in dict.fromkeys(c): te = c == g; w, v = fit_axis(X[~te], Y[~te], OK[~te]); S[te] = np.outer(X[te] @ w, v)
    F = np.hstack([Z, S]); scale = np.sqrt((F ** 2).mean(0) + 1e-9); B = F / scale; best = None
    for l in LAM:
        J = np.linalg.inv(B @ B.T / l + np.eye(len(B))); r = fold(c, J, J @ poll)
        if best is None or r @ r < best[0]: best = r @ r, l, r
    l, r = best[1:]; n = len(r); w, v = fit_axis(X, Y, OK)
    return dict(w=w / rms, v=v, coef=np.linalg.solve(B.T @ B + l * np.eye(6), B.T @ poll) / scale, half=float(np.sort(abs(r))[min(n, math.ceil(.95 * (n + 1))) - 1]), issues=n, penalty=float(l))


def clusters(issues): return tuple(sorted({TRAIN[k]['cluster'] for k in issues}))


def predict(cells, x=None, leave_out=()):
    """leave_out은 배운 안건의 id. 그 안건이 든 묶음 전체를 배우는 데서 뺀다."""
    out = clusters(leave_out); m = learned(out); z = row(cells); s = np.zeros(3) if x is None else (np.asarray(x, float) @ m['w']) * m['v']; a = float(m['coef'] @ np.concatenate([z, s]))
    return dict(share=round(float(sigmoid(a)), 3), low=round(float(sigmoid(a - m['half'])), 3), high=round(float(sigmoid(a + m['half'])), 3), axis_used=x is not None, polls_left_out=[k for k in K if TRAIN[k]['cluster'] in out])


def direction(texts, signs, embed):
    """찬성 글 평균 벡터 − 반대 글 평균 벡터. 한쪽이 3개 미만이면 None"""
    use = [(t, s) for t, s in zip(texts, signs) if s]; s = np.array([a for _, a in use])
    if (s > 0).sum() < MIN_SIDE or (s < 0).sum() < MIN_SIDE: return None
    E = np.asarray(embed([t for t, _ in use])); return [round(float(a), 4) for a in E[s > 0].mean(0) - E[s < 0].mean(0)]
