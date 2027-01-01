"""변수 하나씩의 중요도. 실행: python3 variables.py → importance.json, DB의 variables 표
칸: 안건 × 커뮤니티에서 찬반이 드러난 글이 5개 이상. y = logit((찬성+.5)/(n+1)) − logit(여론조사).
부호 있는 변수는 y와 절편 없는 상관 r = Σxy/√(Σx²Σy²), 부호 없는 변수는 |y|와의 피어슨 상관. 주제는 η²의 제곱근.
p값은 안건 단위로 변수를 섞기 10,000번(METHOD.md). 부호 있는 변수는 안건마다 y의 부호를 뒤집는 검정도 함께 적는다(문장을 어느 쪽으로 썼는지에 기대지 않는 검정).
r의 95% 범위는 안건을 5,000번 다시 뽑아 계산. q는 Benjamini–Hochberg.
결과를 본 뒤에 더한 확인 두 가지(METHOD.md에 없던 것): rest는 진보 쪽 주장인지를 커뮤니티마다 회귀로 뺀 나머지와의 상관, within은 부호 없는 변수에서 커뮤니티 평균을 뺀 상관.
'보정 안 한 커뮤니티 찬성률'과 '다른 커뮤니티와의 차이'는 y 안에 이미 들어 있어 r이 저절로 크다. 그래서 여론조사와 직접 견준 상관을 raw_vs_poll에 따로 적는다."""
import json, sqlite3
import numpy as np
db = sqlite3.connect("issue_matrix.db"); lg = lambda p: np.log(p / (1 - p)); COM = "bhn"; MIN = 5
q = lambda s: db.execute(s).fetchall()
ISS = {r[0]: dict(zip(("kind", "topic", "progressive", "restrict", "change", "government"), r[1:])) for r in q("SELECT issue, kind, topic, progressive, restrict_, change_, government FROM issues WHERE kind != 'gss'")}
S = {(i, d, g): lg(min(max(s, 1), 99) / 100) for i, d, g, s in q("SELECT issue, dim, grp, share FROM cells")}
one = {i for i, in q("SELECT issue FROM cells WHERE dim='all' AND method='찬성 값만 공개됨'")}
col = "n yes read emotion aggression length reply year emotion_diff aggression_diff length_diff likes_diff".split()
C = {(r[0], r[1]): dict(zip(col, r[2:])) for r in q(f"SELECT issue, community, {','.join(col)} FROM community")}
when = {i: int("".join(c for c in d if c.isdigit())[:4]) for i, d in q("SELECT issue, dates FROM cells WHERE dim='all' AND dates IS NOT NULL")}
def setup(min_n=MIN, drop=(), override={}):
    K = [k for k in ISS if (k, "all", "all") in S and k not in drop and any(C.get((k, c), {}).get("n", 0) >= min_n for c in COM)]
    nan = np.full((len(K), 3), np.nan); raw = nan.copy(); ok = np.zeros((len(K), 3), bool)
    for a, k in enumerate(K):
        for j, c in enumerate(COM):
            v = C.get((k, c))
            if v and v["n"]: raw[a, j] = lg((v["yes"] + .5) / (v["n"] + 1)); ok[a, j] = v["n"] >= min_n
    poll = np.array([S[k, "all", "all"] for k in K]); y = np.where(ok, raw - poll[:, None], np.nan)
    wide = lambda f: np.repeat(np.array([np.nan if (v := f(k)) is None else v for k in K], float)[:, None], 3, 1)
    per = lambda f: np.array([[np.nan if (v := C.get((k, c), {}).get(f)) is None else v for c in COM] for k in K], float)
    gap = lambda d, a, b: wide(lambda k: S[k, d, a] - S[k, d, b] if (k, d, a) in S and (k, d, b) in S else None)
    oth = np.array([[np.nanmean(np.delete(raw[a], j)) if np.isfinite(np.delete(raw[a], j)).any() else np.nan for j in range(3)] for a in range(len(K))])
    L = {}; [L.setdefault((d, g), {}).update({ax: v}) for d, g, ax, v in q("SELECT dim, grp, axis, loading FROM loadings")]
    def axis(k, ax):  # 집단 값이 있는 안건만: 축 하나는 정당 두 값, 둘째와 셋째 축은 특성이 셋 이상 있을 때
        c = [(g, S[k, *g] - S[k, "all", "all"]) for g in L if (k, *g) in S]; dims = {g[0] for g, _ in c}
        if ("party", "D") not in dict(c) or ("party", "R") not in dict(c) or ax > 1 and len(dims) < 3: return None
        A = np.array([[L[g][a] for a in (1, 2, 3)] for g, _ in c]); return float(np.linalg.solve(A.T @ A + .1 * np.eye(3), A.T @ np.array([v for _, v in c]))[ax - 1])
    tag = lambda t: wide(lambda k: override.get((k, t), ISS[k][t])); par = gap("party", "D", "R")
    X = [("진보 쪽 주장인가", 1, "예측", tag("progressive")), ("제한·금지하자는 쪽인가", 1, "예측", tag("restrict")), ("지금과 다르게 바꾸자는 쪽인가", 1, "예측", tag("change")), ("정부가 더 나서자는 쪽인가", 1, "예측", tag("government")),
         ("보정 안 한 커뮤니티 찬성률", 1, "예측", raw), ("다른 커뮤니티와의 차이", 1, "예측", raw - oth), ("감정 강도 차이(찬성 글 − 반대 글)", 1, "예측", per("emotion_diff")), ("공격성 차이", 1, "예측", per("aggression_diff")),
         ("글 길이 차이", 1, "예측", per("length_diff") / 100), ("좋아요 차이(블루스카이)", 1, "예측", per("likes_diff")),
         ("정당 차이(민주 − 공화)", 1, "설명", par), ("나이 차이(18~29 − 65+)", 1, "설명", gap("age", "18-29", "65+")), ("학력 차이(대졸 − 아님)", 1, "설명", gap("educ", "college", "noncollege")),
         ("성별 차이(여 − 남)", 1, "설명", gap("sex", "F", "M")), ("인종 차이(흑인 − 백인)", 1, "설명", gap("race", "black", "white")), ("종교 차이(없음 − 개신교)", 1, "설명", gap("relig", "none", "protestant")),
         ("소득 차이(높음 − 낮음)", 1, "설명", gap("income", "150k+", "<30k")), ("지역 차이(북동 − 남)", 1, "설명", gap("region", "northeast", "south")),
         ("축 1 점수(진보–보수)", 1, "설명", wide(lambda k: axis(k, 1))), ("축 2 점수(형편·학력)", 1, "설명", wide(lambda k: axis(k, 2))), ("축 3 점수(종교·이민)", 1, "설명", wide(lambda k: axis(k, 3))), ("미국 전체 찬성률", 1, "설명", wide(lambda k: S[k, "all", "all"])),
         ("감정 강도 평균", 0, "예측", per("emotion")), ("공격성 평균", 0, "예측", per("aggression")), ("글 길이 평균", 0, "예측", per("length")), ("답글 비율", 0, "예측", per("reply")),
         ("찬반이 드러난 글의 비율", 0, "예측", per("n") / np.where(per("read") > 0, per("read"), np.nan)), ("안건 글의 수", 0, "예측", np.log(np.where(per("n") > 0, per("n"), np.nan))), ("주제", 2, "예측", np.repeat(np.array([ISS[k]["topic"] for k in K])[:, None], 3, 1)),
         ("정당 차이의 크기", 0, "설명", abs(par)), ("글과 조사의 시기 차이(년)", 0, "설명", abs(per("year") - wide(lambda k: when.get(k))))]
    return K, y, raw, X
def stat(x, y, kind):
    """x, y: [..., 안건, 3]. 여러 번 섞은 것을 한꺼번에"""
    m = np.isfinite(x) & np.isfinite(y); x, y = np.where(m, x, 0), np.where(m, y, 0); s = lambda a: a.sum((-1, -2)); n = s(m)
    if not kind: x, y = np.where(m, x - (s(x) / n)[..., None, None], 0), np.where(m, y - (s(y) / n)[..., None, None], 0)
    with np.errstate(all="ignore"): return s(x * y) / np.sqrt(s(x * x) * s(y * y))
def rest(y, prog):
    """커뮤니티마다 y = b·(진보 표시)를 빼고 남은 값"""
    out = y.copy()
    for j in range(3): m = np.isfinite(y[:, j]); out[m, j] -= prog[m, j] * (prog[m, j] @ y[m, j]) / max((prog[m, j] ** 2).sum(), 1e-9)
    return out
def extra(K, y, raw, X, B=10000):
    rng = np.random.default_rng(5); R = rest(y, X[0][3]); o = {}
    for name, kind, use, x in X[1:]:
        if kind == 2 or "커뮤니티" in name: continue
        if kind == 1: a, b, k = x, R, 1
        else: m = np.isfinite(x) & np.isfinite(y); c = lambda v: np.where(m, v, np.nan) - np.nanmean(np.where(m, v, np.nan), 0); a, b, k = c(x), c(abs(y)), 1
        keep = (np.isfinite(a) & np.isfinite(b)).any(1); a, b = a[keep], b[keep]; I = len(a)
        if I < 10: continue
        r = stat(a, b, k); z = np.concatenate([stat(a[p], b[None], k) for p in np.array_split(np.argsort(rng.random((B, I)), 1), 20)]); o[name] = dict(type="rest" if kind else "within", issues=I, r=round(float(r), 3), p=round(float((1 + (abs(z) >= abs(r)).sum()) / (B + 1)), 4))
    t = sorted(o.values(), key=lambda d: -d["p"]); last = 1.0
    for i, d in enumerate(t): last = min(last, d["p"] * len(t) / (len(t) - i)); d["q"] = round(last, 4)
    poll = raw - y; f = lambda a, b: round(float(stat(a, b, 1)), 3); V = {"전체": [0, 1, 2], "블루스카이": [0], "해커뉴스": [1], "노스트르": [2]}; P = {}
    for n, j in V.items():
        a, b = np.where(np.isfinite(y), raw, np.nan)[:, j], poll[:, j]; k = np.isfinite(b).any(1); a, b = a[k], b[k]; z = np.array([stat(a * g, b, 1) for g in rng.choice([-1, 1], (B, len(a), 1))]); P[n] = dict(issues=len(a), r=f(a, b), p_flip=round(float((1 + (abs(z) >= abs(f(a, b))).sum()) / (B + 1)), 4))
    return o, P
def eta(t, y):
    m = np.isfinite(y); v, g = y[m], t[m]; return np.sqrt(sum((g == a).sum() * (v[g == a].mean() - v.mean()) ** 2 for a in set(g)) / ((v - v.mean()) ** 2).sum())
def test(K, y, X, B=10000, seed=0):
    rng = np.random.default_rng(seed); out = []
    for name, kind, use, x in X:
        yy = y if kind == 1 else abs(y)
        if kind == 2:
            r = eta(x, yy); z = np.array([eta(x[rng.permutation(len(K))], yy) for _ in range(B)]); out.append(dict(name=name, kind=kind, use=use, issues=len(K), cells=int(np.isfinite(yy).sum()), r=r, p=(1 + (z >= r - 1e-12).sum()) / (B + 1))); continue
        keep = (np.isfinite(x) & np.isfinite(yy)).any(1); xx, yk = x[keep], yy[keep]; I = keep.sum(); d = dict(name=name, kind=kind, use=use, issues=int(I), cells=int((np.isfinite(xx) & np.isfinite(yk)).sum()))
        if I >= 10:
            r = stat(xx, yk, kind); perm = np.argsort(rng.random((B, I)), 1); z = np.concatenate([stat(xx[p], yk[None], kind) for p in np.array_split(perm, 20)]); bt = rng.integers(0, I, (5000, I)); b = np.concatenate([stat(xx[p], yk[p], kind) for p in np.array_split(bt, 10)])
            d.update(r=float(r), lo=float(np.nanpercentile(b, 2.5)), hi=float(np.nanpercentile(b, 97.5)), p=float((1 + (abs(z) >= abs(r) - 1e-12).sum()) / (B + 1)), by={c: round(float(stat(xx[:, [j]], yk[:, [j]], kind)), 2) if (np.isfinite(xx[:, j]) & np.isfinite(yk[:, j])).sum() >= 10 and np.isfinite(stat(xx[:, [j]], yk[:, [j]], kind)) else None for j, c in enumerate(COM)})
            if kind: f = rng.choice([-1, 1], (B, I, 1)); z = np.concatenate([stat(xx[None], yk * g, 1) for g in np.array_split(f, 20)]); d["p_flip"] = float((1 + (abs(z) >= abs(r) - 1e-12).sum()) / (B + 1))
        out.append(d)
    for key in ("p", "p_flip"):
        t = sorted([d for d in out if key in d], key=lambda d: -d[key]); m, last = len(t), 1.0
        for i, d in enumerate(t): last = min(last, d[key] * m / (m - i)); d["q" if key == "p" else "q_flip"] = last
    return [{k: round(v, 4) if isinstance(v, float) else v for k, v in d.items()} for d in out]
if __name__ == "__main__":
    K, y, raw, X = setup(); main = test(K, y, X); show = lambda R: {d["name"]: [d.get("r"), d.get("q")] for d in R}
    res = dict(issues=len(K), cells=int(np.isfinite(y).sum()), mean_abs_y={c: round(float(np.nanmean(abs(y[:, j]))), 2) for j, c in enumerate(COM)}, variables=main, check={}); res["extra"], res["raw_vs_poll"] = extra(K, y, raw, X)
    for n, kw in {"글 3개 이상인 칸까지": dict(min_n=3), "글 10개 이상인 칸만": dict(min_n=10), "찬성 값만 공개된 안건 빼기": dict(drop=one), "새로 늘린 안건만": dict(drop=[k for k in ISS if ISS[k]["kind"] == "learned"]), "SNAP 표시를 고치기 전": dict(override={("snap_work", "progressive"): 1})}.items():
        a, b, _, e = setup(**kw); res["check"][n] = dict(issues=len(a), cells=int(np.isfinite(b).sum()), r_q=show(test(a, b, e, 2000)))
    json.dump(res, open("importance.json", "w"), ensure_ascii=False, indent=1)
    db.executescript("DROP TABLE IF EXISTS variables; CREATE TABLE variables(name TEXT, signed INT, use TEXT, issues INT, cells INT, r REAL, lo REAL, hi REAL, p REAL, q REAL, p_flip REAL, q_flip REAL)")
    db.executemany("INSERT INTO variables VALUES(?,?,?,?,?,?,?,?,?,?,?,?)", [[d["name"], d["kind"] == 1, d["use"], d["issues"], d["cells"], *[d.get(k) for k in ("r", "lo", "hi", "p", "q", "p_flip", "q_flip")]] for d in main]); db.commit()
    print(res["issues"], res["cells"], res["mean_abs_y"]); [print(d["name"], d["use"], d["issues"], *[d.get(k) for k in ("r", "lo", "hi", "p", "q", "p_flip", "q_flip", "by")], sep=" | ") for d in main]
    for n, v in res["extra"].items(): print(n, v)
    print(res["raw_vs_poll"])
    for n, v in res["check"].items(): print(n, v["issues"], v["cells"], {k: a for k, a in v["r_q"].items() if a[1] is not None and a[1] < .1})
