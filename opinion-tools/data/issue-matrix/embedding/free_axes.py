"""진보·보수를 미리 정하지 않고 쏠림의 축을 데이터에서 뽑는다(METHOD.md). 실행: python3 embedding/free_axes.py <벡터.npz> <모델 폴더> → embedding/free_axes.json"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), "."]
VEC, MODEL = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__))
import explore as e, variables as v
K, y, raw, cl, d = e.K, e.y, e.raw, e.cl, e.d; I = len(K); yn = np.nan_to_num(e.yn); sg = lambda a: 1 / (1 + np.exp(-a)); fro = lambda A: A / np.sqrt((A ** 2).sum(1).mean()); poll = np.array([v.S[k, "all", "all"] for k in K]); real = e.real; prog = e.prog[:, 0]
# 조사 행렬(퓨)에서 이름 없는 축과, 문항 벡터에서 그 축을 맞히는 릿지
pew = json.load(open(here + "/../wider/pew.json"))["items"]; PI = [k for k in pew if "all:all" in pew[k]["cells"]]; cnt = {}
for k in PI:
    for g in pew[k]["cells"]: cnt[g] = cnt.get(g, 0) + 1
GR = [g for g in cnt if g != "all:all" and cnt[g] >= .9 * len(PI)]; L = lambda s: v.lg(np.clip(s, 1, 99) / 100); M = np.array([[L(pew[k]["cells"][g][0]) - L(pew[k]["cells"]["all:all"][0]) if g in pew[k]["cells"] else 0 for g in GR] for k in PI]); U, S, Vt = np.linalg.svd(M, full_matrices=False)
f = VEC.replace(".npz", "_pew.npy")
if not os.path.exists(f):
    sys.argv = ["embed.py", MODEL, "", "", ""]; from embed import embed; T = lambda s: [pew[k]["text"] + " " + " or ".join(pew[k][s]) for k in PI]; np.save(f, embed(T("yes")) - embed(T("no")))
dp = np.load(f); wave = np.array([k.rsplit("_W", 1)[1] for k in PI]); SC = U[:, :5] * S[:5]; LAM = np.logspace(-2, 3, 21)
def axis_map():
    o, r = [], []
    for j in range(5):
        best = None
        for l in LAM:  # 조사 회차를 통째로 빼고 맞히기
            p = np.zeros(len(PI))
            for w in set(wave): m = wave == w; A = dp[~m]; p[m] = dp[m] @ np.linalg.solve(A.T @ A + l * np.eye(dp.shape[1]), A.T @ SC[~m, j])
            x = ((p - SC[:, j]) ** 2).mean()
            if best is None or x < best[0]: best = x, l, e.u(p, SC[:, j])
        o.append(d @ np.linalg.solve(dp.T @ dp + best[1] * np.eye(dp.shape[1]), dp.T @ SC[:, j])); r.append(round(best[2], 2))
    return np.array(o).T, r
ax, axr = axis_map(); py = np.nan_to_num(e.py)
INP = {"안건 문장": fro(d), "찬성 글 − 반대 글": fro(yn), "문장과 글을 이은 것": np.hstack([fro(d), fro(yn)]), "조사 행렬에서 배운 축 5개": ax / np.sqrt((ax ** 2).mean(0)), "조사 행렬의 축과 글의 주성분": np.hstack([ax / np.sqrt((ax ** 2).mean(0)), py / np.sqrt((py ** 2).mean(0))])}
# 결과를 본 뒤 더한 확인: 찬성 글이 블루스카이에, 반대 글이 해커뉴스에 몰리면 차이가 커뮤니티 말투일 수 있으므로 글에서 커뮤니티 평균을 먼저 뺀다
mu = {c: e.post[e.F["com"] == c].mean(0) for c in v.COM}; cp = e.post - np.array([mu[c] for c in e.F["com"]]); yc = np.zeros((I, e.post.shape[1]))
for a, k in enumerate(K):
    al = np.array([i for c in v.COM for i in e.idx.get((k, c), [])]); P_, N_ = al[e.sign[al] > 0], al[e.sign[al] < 0]
    if len(P_) >= 3 and len(N_) >= 3: yc[a] = cp[P_].mean(0) - cp[N_].mean(0)
CHECK = {"확인: 커뮤니티 말투를 뺀 찬성 글 − 반대 글": fro(yc)}
Y, OK = np.nan_to_num(y), np.isfinite(y)
def fit(X, Y, OK, r):
    """축 r개의 (방향, 커뮤니티 계수)"""
    X, Y, W, P, Q = X.copy(), Y.copy(), [], [], []
    for _ in range(r):
        A = X.T @ (Y * OK); _, _, q = np.linalg.svd(A, full_matrices=False); w = A @ q[0]; w /= np.linalg.norm(w) + 1e-12; t = X @ w; p = X.T @ t / (t @ t + 1e-12); b = (t[:, None] * Y * OK).sum(0) / ((t[:, None] ** 2 * OK).sum(0) + 1e-9); X = X - np.outer(t, p); Y = Y - np.outer(t, b); W.append(w); P.append(p); Q.append(b)
    W, P = np.array(W).T, np.array(P).T; R = W @ np.linalg.inv(P.T @ W); return [R[:, :a + 1] @ np.array(Q)[:a + 1] for a in range(r)], R
def cv(X, r=None, tr=None, mx=4):
    """묶음 빼기 예측. r이 없으면 안쪽 묶음 빼기로 축 수(0~4)를 고른다"""
    tr = np.arange(I) if tr is None else tr; out = np.zeros((mx if r is None else 1, I, 3)); pick = []
    for c in dict.fromkeys(cl[tr]):
        te, a = tr[cl[tr] == c], tr[cl[tr] != c]
        if r == "nest":
            s = cv(X, None, a); err = [(Y[a] ** 2 * OK[a]).sum()] + [((Y[a] - s[j][a]) ** 2 * OK[a]).sum() for j in range(mx)]; n = int(np.argmin(err)); pick.append(n)
            if n: out[0][te] = X[te] @ fit(X[a], Y[a], OK[a], n)[0][-1]
        else:
            B = fit(X[a], Y[a], OK[a], r or mx)[0]
            for j, b in enumerate(B if r is None else B[-1:]): out[j][te] = X[te] @ b
    return (out[0], pick) if r == "nest" else out
r2 = lambda p: 1 - ((Y - p) ** 2 * OK).sum() / (Y ** 2 * OK).sum()
def shuffled(a): X, o = a; return r2(cv(X[o], 1)[0])
def ridge_poll(A, X=None):
    """logit(조사)를 릿지로. 묶음 빼기, 벌점은 안쪽 묶음 빼기. X를 주면 축으로 예측한 쏠림을 변수로 더하되, 배우는 안건의 값도 시험 안건을 뺀 채로 구한다"""
    P = np.zeros(I)
    for c in dict.fromkeys(cl):
        te, tr = np.where(cl == c)[0], np.where(cl != c)[0]; F = A
        if X is not None: z = cv(X, 1, tr)[0]; z[te] = X[te] @ fit(X[tr], Y[tr], OK[tr], 1)[0][0]; F = np.hstack([A, z])
        B = F / np.sqrt((F[tr] ** 2).mean(0) + 1e-9); best = None
        for l in np.logspace(-1, 4, 20):
            J = np.linalg.inv(B[tr] @ B[tr].T / l + np.eye(len(tr))); al = J @ poll[tr]; r = np.zeros(len(tr))
            for g in set(cl[tr]): i = np.where(cl[tr] == g)[0]; r[i] = np.linalg.solve(J[np.ix_(i, i)], al[i])
            if best is None or (r ** 2).sum() < best[0]: best = (r ** 2).sum(), l
        P[te] = B[te] @ np.linalg.solve(B[tr].T @ B[tr] + best[1] * np.eye(B.shape[1]), B[tr].T @ poll[tr])
    return sg(P)
if __name__ == "__main__":
    rng = np.random.default_rng(3); res = dict(issues=I, clusters=len(set(cl)), pew=dict(items=len(PI), groups=len(GR), explained=[round(float(a), 3) for a in (S ** 2 / (S ** 2).sum())[:5]], text_predicts=axr)); rows, P1 = {}, {}
    with Pool(4) as pool:
        for n, X in {**INP, **CHECK}.items():
            s = cv(X); p, pick = cv(X, "nest"); P1[n] = p; a = float(r2(s[0])); z = np.array(pool.map(shuffled, [(X, o) for o in e.perms(np.ones(I, bool), 1000)], 25)); R = fit(X, Y, OK, 1); t = X @ R[1][:, 0]; b = (t[:, None] * Y * OK).sum(0) / (t[:, None] ** 2 * OK).sum(0); t = t * np.sign(b.sum()) 
            m = prog != 0; rows[n] = dict(cv_r2=[round(float(r2(x)), 3) for x in s], nested_r2=round(float(r2(p)), 3), axes_picked=round(float(np.mean(pick)), 1), p=round(float((1 + (z >= a).sum()) / 1001), 4), axis1_by_community=[round(float(x * np.sqrt((t ** 2).mean())), 2) for x in abs(b) * np.sign(b * np.sign(b.sum()))],
              axis1_vs={k: dict(n=int(np.isfinite(q).sum()), r=round(e.u(t[np.isfinite(q)], q[np.isfinite(q)]), 2)) for k, q in real.items()}, ends=[[K[i] for i in np.argsort(-t)[:8]], [K[i] for i in np.argsort(t)[:8]]])
    e.bh([rows[n] for n in INP]); res["axes"] = rows
    if not e.SET:  # 전 안건으로만 배운 축을 새 안건에 옮겨 보기
        new = np.array([v.ISS[k]["kind"] == "wider" for k in K]); res["transfer"] = {}
        for n, X in {**INP, **CHECK}.items():
            b = fit(X[~new], Y[~new], OK[~new], 1)[0][0]; res["transfer"][n] = {}
            for lab, m in (("새 안건 모두", new), ("묶음이 겹치지 않는 새 안건", new & ~np.isin(cl, cl[~new]))):
                f = lambda o: 1 - ((Y[m] - X[m][o] @ b) ** 2 * OK[m]).sum() / (Y[m] ** 2 * OK[m]).sum(); a = f(np.arange(m.sum())); z = np.array([f(o) for o in e.perms(m, 1000)]); q = X[m] @ b
                res["transfer"][n][lab] = dict(issues=int(m.sum()), r2=round(float(a), 3), r=round(e.u(q[OK[m]], Y[m][OK[m]]), 2), p=round(float((1 + (z >= a).sum()) / 1001), 4))
    Z = np.nan_to_num(raw); cur = json.load(open("current.json")); mean = lambda q: np.array([np.nanmean(np.where(OK[i], q[i], np.nan)) for i in range(I)]); pred = {"보정 안 한 글": sg(mean(raw)), "모두 50%": np.full(I, .5), "지금 식(진보 표시 씀)": np.array([cur[k]["formula"][0] for k in K]), "글만 넣은 릿지": ridge_poll(Z), "진보 표시만(참고)": ridge_poll(prog[:, None])}
    for n, X in {**INP, **CHECK}.items(): pred[f"(가) {n}"] = sg(mean(raw - P1[n])); pred[f"(나) {n}"] = ridge_poll(Z, X)
    E = {n: 100 * abs(a - sg(poll)) for n, a in pred.items()}; B = e.boots(np.ones(I, bool), 5000); ci = lambda q: [round(float(x), 1) for x in (q.mean(), *np.percentile([q[i].mean() for i in B], [2.5, 97.5]))]
    res["error"] = {n: dict(mean=round(float(a.mean()), 1), minus_raw=ci(a - E["보정 안 한 글"]), minus_current=ci(a - E["지금 식(진보 표시 씀)"])) for n, a in E.items()}; res["pew_axes"] = [[GR[i] for i in np.argsort(-Vt[j])[:3]] + ["…"] + [GR[i] for i in np.argsort(Vt[j])[:3]] for j in range(5)]
    json.dump(res, open(here + "/free_axes" + ("_mpnet" if e.post.shape[1] == 768 else "") + ("_" + e.SET if e.SET else "") + ".json", "w"), ensure_ascii=False, indent=1); print(res["pew"]); [print(a) for a in res["pew_axes"]]; [print(n, a) for n, a in {**rows, **res["error"]}.items()]
