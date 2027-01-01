"""여러 변수를 함께 넣어 여론조사를 맞혀 보고 지금 식과 비교한다. 실행: python3 models.py → models.json
맞힐 값은 logit(여론조사). 문장을 뒤집으면 모든 변수의 부호가 바뀌므로 절편은 없다. 조사가 있어야 아는 '설명' 변수는 넣지 않는다.
릿지·Elastic Net의 벌점과 horseshoe의 축소 정도는 시험 안건을 뺀 나머지로만 정한다(중첩 한 안건 빼기)."""
import json, warnings
from multiprocessing import Pool
import numpy as np
from sklearn.linear_model import ElasticNetCV
from sklearn.model_selection import LeaveOneOut
import variables as v
warnings.filterwarnings("ignore"); sg = lambda x: 1 / (1 + np.exp(-x)); R = json.load(open("current.json")); K = list(R); t = np.array([v.lg(R[k]["poll"]) for k in K]); g = lambda k, c, f: v.C.get((k, c), {}).get(f)
raw = np.array([[v.lg((g(k, c, "yes") + .5) / (g(k, c, "n") + 1)) if g(k, c, "n") else 0 for c in v.COM] for k in K])
mean = lambda f: np.array([np.mean(a) if (a := [x for c in v.COM if (x := g(k, c, f)) is not None]) else 0 for k in K])
emo = np.array([[np.nan if (e := g(k, c, "emotion")) is None else e for c in v.COM] for k in K], float); emo = np.nan_to_num(emo - np.nanmean(emo, 0))
tag = lambda f: np.array([v.ISS[k][f] for k in K], float)
NAMES = ["진보 쪽 주장", "블루스카이 찬성률", "해커뉴스 찬성률", "노스트르 찬성률", "제한·금지", "바꾸자", "정부가 더", "감정 강도 차이", "공격성 차이", "길이 차이", "좋아요 차이", "감정이 셀 때의 찬성률"]
X = np.column_stack([tag("progressive"), raw, tag("restrict"), tag("change"), tag("government"), mean("emotion_diff"), mean("aggression_diff"), mean("length_diff") / 100, mean("likes_diff"), (raw * emo).sum(1)])
LAM = np.logspace(-1, 4, 40)
def ridge(A, b):
    U, s, Vt = np.linalg.svd(A, full_matrices=False); best = None
    for l in LAM:
        d = s ** 2 / (s ** 2 + l); h = (U ** 2 * d).sum(1); e = ((b - U @ (d * (U.T @ b))) / (1 - h)) ** 2
        if best is None or e.mean() < best[0]: best = e.mean(), l
    return Vt.T @ (s / (s ** 2 + best[1]) * (U.T @ b))
def enet(A, b): return ElasticNetCV(l1_ratio=[.2, .5, .8, 1], alphas=30, fit_intercept=False, cv=LeaveOneOut(), max_iter=5000).fit(A, b).coef_
def horseshoe(A, b, n=3000, burn=1000, seed=0, full=False):
    """Makalic·Schmidt 2016의 깁스 추출"""
    r = np.random.default_rng(seed); N, p = A.shape; G, c = A.T @ A, A.T @ b; lam, nu, tau, xi, s2 = np.ones(p), np.ones(p), 1.0, 1.0, b.var(); ig = lambda a, q: np.clip(q / r.gamma(a, size=np.shape(q)), 1e-8, 1e8); keep = []
    for i in range(n):
        L = np.linalg.cholesky(G + np.diag(1 / (tau * lam))); be = np.linalg.solve(L.T, np.linalg.solve(L, c) + np.sqrt(s2) * r.standard_normal(p))
        s2 = ig((N + p) / 2, ((b - A @ be) ** 2).sum() / 2 + (be ** 2 / (tau * lam)).sum() / 2); lam = ig(1, 1 / nu + be ** 2 / (2 * tau * s2)); nu = ig(1, 1 + 1 / lam)
        tau = ig((p + 1) / 2, 1 / xi + (be ** 2 / lam).sum() / (2 * s2)); xi = ig(1, 1 + 1 / tau)
        if i >= burn: keep.append(be)
    return np.array(keep) if full else np.mean(keep, 0)
SETS = {"진보 표시만": [0], "글 + 진보 표시": [0, 1, 2, 3], "변수 모두": list(range(len(NAMES)))}
def one(i):
    tr = np.arange(len(K)) != i; o = {}
    for s, c in SETS.items():
        A = X[tr][:, c]; sd = np.sqrt((A ** 2).mean(0)) + 1e-9
        for m, f in (("릿지", ridge), ("Elastic Net", enet), ("horseshoe", horseshoe)):
            if s != "변수 모두" and m != "릿지": continue
            b = f(A / sd, t[tr]); o[f"{s}, {m}"] = float(sg(X[i, c] / sd @ b))
            if s == "변수 모두" and m == "Elastic Net": o["_pick"] = (abs(b) > 1e-6).tolist()
    return o
if __name__ == "__main__":
    with Pool() as p: P = p.map(one, range(len(K)), 1)
    y = sg(t); pred = {m: np.array([o[m] for o in P]) for m in P[0] if m[0] != "_"}; big = lambda k: [g(k, c, "yes") / n for c in v.COM if (n := g(k, c, "n") or 0) >= 5] or [sum(g(k, c, "yes") or 0 for c in v.COM) / sum(g(k, c, "n") or 0 for c in v.COM)]
    pred = {"보정 안 한 글": np.array([np.mean(big(k)) for k in K]), "모두 50%": np.full(len(K), .5), "지금 식": np.array([R[k]["formula"][0] for k in K]), "지금 식에서 글을 뺀 것": np.array([R[k]["prior"] for k in K]), **pred}
    E = {m: 100 * abs(a - y) for m, a in pred.items()}; ix = np.random.default_rng(1).integers(0, len(K), (5000, len(K))); b = lambda d: [round(float(x), 1) for x in (d.mean(), *np.percentile(d[ix].mean(1), [2.5, 97.5]))]
    sd = np.sqrt((X ** 2).mean(0)); H = horseshoe(X / sd, t, 12000, 2000, full=True); old = np.array([v.ISS[k]["kind"] == "learned" for k in K])
    out = dict(issues=len(K), error={m: dict(mean=round(float(e.mean()), 1), old22=round(float(e[old].mean()), 1), new=round(float(e[~old].mean()), 1), minus_current=b(e - E["지금 식"])) for m, e in E.items()},
      all_minus_base=b(E["변수 모두, 릿지"] - E["글 + 진보 표시, 릿지"]), posts_minus_sign=b(E["글 + 진보 표시, 릿지"] - E["진보 표시만, 릿지"]),
      weights={n: dict(mean=round(float(H[:, j].mean()), 3), lo=round(float(np.percentile(H[:, j], 2.5)), 3), hi=round(float(np.percentile(H[:, j], 97.5)), 3), one_sided=round(float(max((H[:, j] > 0).mean(), (H[:, j] < 0).mean())), 3), elastic_net_pick=round(float(np.mean([o["_pick"][j] for o in P])), 2)) for j, n in enumerate(NAMES)},
      two_sided_only=(lambda m: dict(issues=int(m.sum()), **{n: round(float(e[m].mean()), 1) for n, e in E.items()}))(np.array([k not in v.one for k in K])),
      covered_95=sum(R[k]["formula"][1] <= R[k]["poll"] <= R[k]["formula"][2] for k in K), worst=sorted([[k, round(100 * float(y[i]), 1), round(100 * float(pred["지금 식"][i]), 1)] for i, k in enumerate(K)], key=lambda r: -abs(r[1] - r[2]))[:12])
    json.dump(out, open("models.json", "w"), ensure_ascii=False, indent=1)
    for a, b_ in out["error"].items(): print(a, b_)
    print(out["all_minus_base"], out["posts_minus_sign"], out["covered_95"]); [print(a, b_) for a, b_ in out["weights"].items()]; print(out["worst"], out["two_sided_only"])
