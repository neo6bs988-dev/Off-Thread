"""비슷한 안건의 여론조사를 참고하는 방식을 지금 식과 비교한다(METHOD.md의 A~E). 실행: python3 embedding/compare.py <벡터.npz> → embedding/compare.json
비슷한 안건끼리 서로 정답을 알려 주지 않게 안건 묶음을 통째로 빼고 맞힌다. 벌점은 뺀 나머지 안에서 다시 묶음 빼기로 정한다."""
import json, os, sys
import numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), "."]
import explore as e, models as m, variables as v
from clusters import C
F, key = e.F, e.key; K, t = m.K, m.t; N = len(K); cl = np.array([C[k] for k in K]); sg = m.sg; at = {k: i for i, k in enumerate(e.K)}
std = lambda A: A / (np.sqrt((A ** 2).mean(0)) + 1e-9); d = np.array([F["pos"][key[k]] - F["neg"][key[k]] for k in K]); ap = np.array([F["pos"][key[k]] for k in K]); s = np.array([F["pos"][key[k]] + F["neg"][key[k]] for k in K]) / 2; s -= s.mean(0)
base = std(m.X[:, :4]); p = m.X[:, 0]; GI = e.GI; gt = np.array([v.S[k, "all", "all"] for k in GI]); nrm = lambda G: G / np.trace(G) * len(G)
emb = np.zeros((N, 11))  # 부호 있는 임베딩 변수 11개. 커뮤니티 평균을 쓰고 없는 값은 0
for i, k in enumerate(K):
    if k in at: emb[i] = [np.nan_to_num(np.nanmean(x[at[k]])) if np.isfinite(x[at[k]]).any() else 0 for _, sgn, x in e.VAR if sgn]
H = np.eye(N) - 1 / N; KER = {"A 안건 문장이 비슷한 안건": d @ d.T, "B 주제가 비슷하고 진보 방향이 같은 안건": np.outer(p, p) * (s @ s.T), "C 찬성 문장만 비슷한 안건": H @ ap @ ap.T @ H, "D 임베딩 변수 11개": std(emb) @ std(emb).T}
LB, LK = np.logspace(0, 3, 10), np.r_[0, np.logspace(-3, 1, 13)]  # 기본 항의 벌점, 유사도 항의 크기(0이면 쓰지 않음)
def blocks(G, b, g, l0):
    """잡음 1인 가우스 과정의 묶음 빼기 오차(닫힌 식)"""
    J = np.linalg.inv(G + np.eye(len(b)) * l0); a = J @ b; r = np.zeros(len(b))
    for f in set(g): i = np.where(g == f)[0]; r[i] = np.linalg.solve(J[np.ix_(i, i)], a[i])
    return r
def nested(Kb, Kx, tt, g, out):
    """out: 맞힐 안건 수(앞쪽). 나머지는 늘 배우는 쪽(GSS)"""
    P = np.zeros(out); pick = []
    for f in dict.fromkeys(g[:out]):
        te = np.where(g[:out] == f)[0]; tr = np.setdiff1d(np.arange(len(tt)), te); best = None; own = tr < out
        for l in LB:
            for w in (LK if Kx is not None else [0]):
                G = (Kb / l + (w * Kx if w else 0))[np.ix_(tr, tr)]; r = (blocks(G, tt[tr], g[tr], 1.) ** 2)[own].mean()
                if best is None or r < best[0]: best = r, l, w
        _, l, w = best; G = Kb / l + (w * Kx if w else 0); P[te] = G[np.ix_(te, tr)] @ np.linalg.solve(G[np.ix_(tr, tr)] + np.eye(len(tr)), tt[tr]); pick.append(w)
    return sg(P), float(np.mean(np.array(pick) > 0))
if __name__ == "__main__":
    Kb = base @ base.T; pred = {"지금 식": np.array([m.R[k]["formula"][0] for k in K])}; used = {}; pred["글 + 진보 표시"], _ = nested(Kb, None, t, cl, N)
    for n, G in KER.items(): pred[n], used[n] = nested(Kb, nrm(G), t, cl, N)
    D = np.vstack([d, e.Dg]); Z = np.zeros((N + len(GI),) * 2); Z[:N, :N] = Kb; pred["E A에 종합사회조사 98문항을 더함"], used["E A에 종합사회조사 98문항을 더함"] = nested(Z, nrm(D @ D.T), np.r_[t, gt], np.r_[cl, np.array(["gss " + f for f in e.fam])], N)
    y = sg(t); E = {n: 100 * abs(a - y) for n, a in pred.items()}; r = np.random.default_rng(1); U = [np.where(cl == c)[0] for c in set(cl)]; B = [np.concatenate([U[a] for a in r.integers(0, len(U), len(U))]) for _ in range(5000)]
    ci = lambda q: dict(mean=round(float(q.mean()), 1), **{f"ci{c}": [round(float(x), 1) for x in np.percentile([q[i].mean() for i in B], [(100 - c) / 2, (100 + c) / 2])] for c in (95, 99)})
    o = dict(issues=N, clusters=len(U), error={n: dict(mean=round(float(a.mean()), 1), minus_current=ci(a - E["지금 식"]), minus_base=ci(a - E["글 + 진보 표시"]), similarity_used=used.get(n)) for n, a in E.items()})
    json.dump(o, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "compare.json"), "w"), ensure_ascii=False, indent=1); [print(n, a) for n, a in o["error"].items()]
