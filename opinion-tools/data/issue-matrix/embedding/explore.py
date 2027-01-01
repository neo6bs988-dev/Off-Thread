"""임베딩에서 보정에 쓸 변수 찾기(METHOD.md). 실행: python3 embedding/explore.py <벡터.npz>  (issue-matrix 폴더에서) → embedding/explore.json"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), "."]
import variables as v
from clusters import C
F = np.load(sys.argv[1]); key = {k: i for i, k in enumerate(F["keys"])}; B = 10000; rng = np.random.default_rng(7)
SET = os.environ.get("SET", "")  # 빈칸: 전체, old: 전 안건만, new: 새 안건만
K, y, raw, X0 = v.setup(drop=[k for k in v.ISS if SET and (v.ISS[k]["kind"] == "wider") == (SET == "old")]); prog = X0[0][3]; I = len(K); cl = np.array([C[k] for k in K]); d = np.array([F["pos"][key[k]] - F["neg"][key[k]] for k in K]); ap = np.array([F["pos"][key[k]] for k in K]); s = np.array([(F["pos"][key[k]] + F["neg"][key[k]]) / 2 for k in K])
idx = {}; [idx.setdefault((a, c), []).append(i) for i, (a, c) in enumerate(zip(F["issue"], F["com"]))]; post, sign = F["post"], F["sign"]; D_ = post.shape[1]; unit = lambda x: x / (np.linalg.norm(x, axis=-1, keepdims=True) + 1e-12)
# 안건 × 커뮤니티 글 평균, 안건 평균, 찬성 − 반대, 퍼짐
mc = np.full((I, 3, D_), np.nan); spread = np.full((I, 3), np.nan); var = np.full((I, D_), np.nan); mi = np.full((I, D_), np.nan); yn = np.full((I, D_), np.nan); sep = np.full(I, np.nan)
for a, k in enumerate(K):
    al = [i for c in v.COM for i in idx.get((k, c), [])]; var[a] = post[al].var(0); mi[a] = post[al].mean(0); p, n = [i for i in al if sign[i] > 0], [i for i in al if sign[i] < 0]
    if len(p) >= 3 and len(n) >= 3: yn[a] = post[p].mean(0) - post[n].mean(0); sep[a] = 1 - unit(post[p].mean(0)) @ unit(post[n].mean(0))
    for j, c in enumerate(v.COM):
        t = idx.get((k, c), [])
        if len(t) >= 5: mc[a, j] = post[t].mean(0); spread[a, j] = 1 - (post[t] @ unit(mc[a, j])).mean()
mu = np.nanmean(mc, 0); wide = lambda x: np.repeat(np.asarray(x, float)[:, None], 3, 1); cen = lambda x: x - np.nanmean(x, 0)
def pcs(x, n=3, center=True):
    ok = np.isfinite(x).all(1); z = x[ok] - (x[ok].mean(0) if center else 0); U, S, _ = np.linalg.svd(z, full_matrices=False); o = np.full((len(x), n), np.nan); o[ok] = U[:, :n] * S[:n]; return o, (S ** 2 / (S ** 2).sum())[:n]
# GSS 문항의 문장에서 행렬의 축과 찬성률을 배운다
GI = [k for k in key if k.startswith("gss_")]; AX = {(i, a): x for i, a, x in v.q("SELECT issue, axis, score FROM axes")}; Dg = np.array([F["pos"][key[k]] - F["neg"][key[k]] for k in GI]); LAM = np.logspace(-2, 2, 25)
TG = np.array([[AX[k, 1], AX[k, 2], AX[k, 3], v.S[k, "all", "all"]] for k in GI]); NAM = ["축 1(진보–보수)", "축 2(형편·학력)", "축 3(종교·이민)", "찬성률"]
fam = np.array([next((f for p, f in (("gss_ab", "낙태"), ("gss_spk", "연설"), ("gss_col", "연설"), ("gss_nat", "지출"), ("gss_con", "신뢰"), ("gss_pol", "경찰"), ("gss_racd", "인종"), ("gss_imm", "이민"), ("gss_let", "이민"), ("gss_fe", "가족")) if k.startswith(p)), f"기타{i % 5}") for i, k in enumerate(GI)])
def kridge(A, b, l, T): return T @ A.T @ np.linalg.solve(A @ A.T + l * np.eye(len(A)), b)
def loo(A, b, g):
    """묶음 빼기 예측과 고른 벌점"""
    best = None
    for l in LAM:
        p = np.zeros(len(b))
        for f in set(g): m = g == f; p[m] = kridge(A[~m], b[~m], l, A[m])
        e = ((p - b) ** 2).mean()
        if best is None or e < best[0]: best = e, l, p
    return best
u = lambda a, b: float((a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum()))
learn, overlap = np.zeros((I, 4)), {}
for j in range(4):
    t = TG[:, j]; e1 = loo(Dg, t, np.arange(len(t)).astype(str)); p2 = np.zeros(len(t))
    for f in set(fam): m = fam == f; p2[m] = kridge(Dg[~m], t[~m], loo(Dg[~m], t[~m], fam[~m])[1], Dg[m])
    learn[:, j] = kridge(Dg, t, loo(Dg, t, fam)[1], d); overlap[NAM[j]] = dict(gss_one_out=round(u(e1[2], t), 2), gss_family_out=round(u(p2, t), 2))
real = {"축 1(진보–보수)": X0[18][3][:, 0], "축 2(형편·학력)": X0[19][3][:, 0], "축 3(종교·이민)": X0[20][3][:, 0], "찬성률": np.array([v.S[k, "all", "all"] for k in K]), "진보 표시": prog[:, 0]}
# 변수 20개
pd_, pdv = pcs(d, center=False); py, _ = pcs(yn, center=False); ps, _ = pcs(s); pm, _ = pcs(mi); proj = np.einsum("icd,id->ic", mc - mu, unit(d)); oth = np.array([[np.nan if not np.isfinite(mc[a, j, 0]) or not np.isfinite(np.delete(mc[a], j, 0)).all(1).any() else 1 - unit(mc[a, j]) @ unit(np.nanmean(np.delete(mc[a], j, 0), 0)) for j in range(3)] for a in range(I)])
VAR = [("글의 찬반 투영", 1, proj)] + [(f"안건 문장(찬성 − 반대)의 주성분 {i + 1}", 1, wide(pd_[:, i])) for i in range(3)] + [(f"찬성 글 − 반대 글의 주성분 {i + 1}", 1, wide(py[:, i])) for i in range(3)] + [(f"조사 문항에서 배운 {NAM[i]}", 1, wide(learn[:, i])) for i in range(4)] \
  + [(f"안건 내용의 주성분 {i + 1}", 0, wide(ps[:, i])) for i in range(3)] + [(f"안건별 글 평균의 주성분 {i + 1}", 0, wide(pm[:, i])) for i in range(3)] + [("커뮤니티 사이 거리", 0, oth), ("글의 퍼짐", 0, spread), ("찬성 글과 반대 글 사이의 거리", 0, wide(sep))]
def perms(keep, n):
    """묶음을 통째로 섞은 순서"""
    g = cl[keep]; U = list(dict.fromkeys(g)); ix = [np.where(g == a)[0] for a in U]; src = np.concatenate(ix); o = np.empty((n, len(g)), int)
    for b in range(n): o[b][src] = np.concatenate([rng.permutation(ix[a]) for a in rng.permutation(len(U))])
    return o
def boots(keep, n):
    g = cl[keep]; ix = [np.where(g == a)[0] for a in set(g)]; return [np.concatenate([ix[a] for a in rng.integers(0, len(ix), len(ix))]) for _ in range(n)]
def bh(D, key="p", to="q"):
    t = sorted([a for a in D if key in a], key=lambda a: -a[key]); last = 1.0
    for i, a in enumerate(t): last = min(last, a[key] * len(t) / (len(t) - i)); a[to] = round(last, 4)
E0 = v.rest(y, prog)
def one_var(x, yy, kind):
    keep = (np.isfinite(x) & np.isfinite(yy)).any(1); a, b = x[keep], yy[keep]
    if keep.sum() < 10: return None
    r = float(v.stat(a, b, kind)); z = np.concatenate([v.stat(a[p], b[None], kind) for p in np.array_split(perms(keep, B), 20)]); w = [float(v.stat(a[i], b[i], kind)) for i in boots(keep, 2000)]
    return dict(issues=int(keep.sum()), r=round(r, 3), lo=round(float(np.nanpercentile(w, 2.5)), 3), hi=round(float(np.nanpercentile(w, 97.5)), 3), p=round(float((1 + (abs(z) >= abs(r) - 1e-12).sum()) / (B + 1)), 4))
def variables():
    R1, R2 = [], []
    for n, k, x in VAR:
        o = one_var(x, y if k else abs(y), k); m = np.isfinite(x) & np.isfinite(y); c = lambda z: np.where(m, z, np.nan) - np.nanmean(np.where(m, z, np.nan), 0)
        o2 = one_var(v.rest(np.where(np.isfinite(y), x, np.nan), prog) if k else c(x), E0 if k else c(abs(y)), 1); R1.append(dict(name=n, signed=k, **o)); R2.append(o2)
    bh(R1); bh(R2)
    for a, b in zip(R1, R2): a["rest"] = {k: b[k] for k in ("r", "p", "q")}
    return R1
# 남은 몫
def leftover():
    o = {}; ok = np.isfinite(y); se = np.array([[1 / (c["yes"] + .5) + 1 / (c["n"] - c["yes"] + .5) if (c := v.C.get((k, m))) and c["n"] else np.nan for m in v.COM] for k in K]); eb = np.nanmean(np.where(ok, E0, np.nan), 1); cnt = ok.sum(1)
    tot, e2, n2 = np.nanmean(y[ok] ** 2), np.mean(E0[ok] ** 2), np.mean(se[ok]); two = cnt >= 2; cross = np.mean([E0[a, i] * E0[a, j] for a in np.where(two)[0] for i in range(3) for j in range(i) if ok[a, i] and ok[a, j]])
    return dict(total=round(float(tot), 2), after_sign=round(float(e2), 2), sampling=round(float(n2), 2), left_share=round(float(1 - n2 / e2), 2), shared_between_communities=round(float(cross / e2), 2))
eb = np.nanmean(E0, 1)
# HSIC
def gram(x, odd, kern):
    if kern == "선형": G = x @ x.T
    else:
        q = ((x[:, None] - x[None]) ** 2).sum(-1); h = np.median(q[np.triu_indices(len(x), 1)]); G = np.exp(-q / h)
        if odd: G = G - np.exp(-((x[:, None] + x[None]) ** 2).sum(-1) / h)
    if not odd: H = np.eye(len(x)) - 1 / len(x); G = H @ G @ H
    return G
bh_ = mc[:, 0] - mc[:, 1]
VEC = dict([("찬성 문장", (ap, 0)), ("안건 내용", (s, 0)), ("찬성 문장 − 반대 문장", (d, 1)), ("글 평균", (mi, 0)), ("찬성 글 − 반대 글", (yn, 1)), ("블루스카이 − 해커뉴스", (bh_, 0)), ("글 벡터의 분산", (var, 0))])
def hsic_p(G, e, P, odd):
    e = e - (0 if odd else e.mean()); t = e @ G @ e; z = e[P]; return float((1 + ((z @ G) * z).sum(1).__ge__(t - 1e-12).sum()) / (len(P) + 1)), float(t)
def hsic():
    o = []
    for n, (x, odd) in VEC.items():
        k = np.isfinite(x).all(1) & np.isfinite(eb); P = perms(k, B)
        for kern in ("선형", "RBF"): o.append(dict(vector=n, kernel=kern, issues=int(k.sum()), p=round(hsic_p(gram(x[k], odd, kern), eb[k], P, odd)[0], 4)))
    bh(o); return o
def pls(x, e, g, odd, gate, r, forced=0):
    """유의할 때만 축을 하나씩 더한다. 축 방향들(원래 좌표)과 계수를 돌려준다"""
    X, E = x.copy(), e.copy(); W, Pl, q = [], [], []
    while len(W) < (forced or 5):
        if gate:
            U = list(dict.fromkeys(g)); ix = [np.where(g == a)[0] for a in U]; src = np.concatenate(ix); Pm = np.empty((500, len(g)), int)
            for b in range(500): Pm[b][src] = np.concatenate([r.permutation(ix[a]) for a in r.permutation(len(U))])
            if hsic_p(X @ X.T, E, Pm, 1)[0] >= .05: break
        w = X.T @ E; w /= np.linalg.norm(w) + 1e-12; t = X @ w; c = t @ t + 1e-12; p = X.T @ t / c; b = t @ E / c; X = X - np.outer(t, p); E = E - b * t; W.append(w); Pl.append(p); q.append(b)
    if not W: return np.zeros(x.shape[1]), 0
    W, Pl = np.array(W).T, np.array(Pl).T; return W @ np.linalg.solve(Pl.T @ W, np.array(q)), len(q)
def cv(args):
    n, gate, forced = args; x, odd = VEC[n]; k = np.isfinite(x).all(1) & np.isfinite(eb); x, e, g = x[k], eb[k], cl[k]; out = np.zeros(len(e)); base = np.zeros(len(e)); nc = []
    for f in dict.fromkeys(g):
        m = g == f; mx, me = (0, 0) if odd else (x[~m].mean(0), e[~m].mean()); b, c = pls(x[~m] - mx, e[~m] - me, g[~m], odd, gate, np.random.default_rng(1), forced); out[m] = (x[m] - mx) @ b + me; base[m] = me; nc.append(c)
    return dict(vector=n, rule="유의할 때만" if gate else f"무조건 {forced}개", r2=round(float(1 - ((e - out) ** 2).sum() / ((e - base) ** 2).sum()), 3), axes_used=round(float(np.mean(nc)), 2))
if __name__ == "__main__":
    with Pool(4) as p: R2 = p.map(cv, [(n, g, f) for n in VEC for g, f in ((1, 0), (0, 1), (0, 2))], 1)
    res = dict(issues=I, clusters=len(set(cl)), posts=int(sum(len(idx.get((k, c), [])) for k in K for c in v.COM)), leftover=leftover(), variables=variables(), hsic=hsic(), pls=R2, d_explained=[round(float(x), 3) for x in pdv])
    for j, n in enumerate(NAM):
        t = real[n]; m = np.isfinite(t); overlap[n]["our_issues"] = dict(n=int(m.sum()), r=round(u(learn[m, j], t[m]), 2))
    m = real["진보 표시"] != 0; overlap["축 1(진보–보수)"]["our_progressive_sign_match"] = [int((np.sign(learn[m, 0]) == real["진보 표시"][m]).sum()), int(m.sum())]
    overlap["d의 주성분과 진보 표시"] = [round(u(pd_[:, i], prog[:, 0]), 2) for i in range(3)]; ok = np.isfinite(proj) & np.isfinite(raw) & np.isfinite(y); overlap["글의 찬반 투영과 읽은 찬성률"] = {c: round(float(np.corrcoef(proj[ok[:, j], j], raw[ok[:, j], j])[0, 1]), 2) for j, c in enumerate(v.COM)}
    res["overlap"] = overlap; json.dump(res, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "explore.json"), "w"), ensure_ascii=False, indent=1)
    for k, x in res.items(): print("##", k); [print(a) for a in x] if isinstance(x, list) else print(x)
