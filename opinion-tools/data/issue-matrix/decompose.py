"""GSS 98문항 × 집단 행렬을 로짓으로 바꾸고 문항마다 전체 찬성률을 뺀 뒤 SVD로 분해한다. 실행: python3 decompose.py → axes.json, DB의 traits·axes·loadings 표
축 수: 평행 분석. 열마다 문항을 섞은 행렬 1,000개의 특잇값 95% 지점보다 큰 축만 남긴다."""
import json, sqlite3
import numpy as np
db = sqlite3.connect("issue_matrix.db"); rng = np.random.default_rng(0)
logit = lambda p: np.log(p / (1 - p))
DIM = {  # 서로 겹치지 않는 집단만. 특성마다 무게가 같도록 나눈다
 "party": "D I R", "ideology": "liberal moderate conservative", "age": "18-29 30-44 45-64 65+", "educ": "less_hs hs junior bachelor graduate", "sex": "M F", "race": "white black hispanic other",
 "relig": "protestant catholic none other", "fund": "fundamentalist moderate liberal", "attend": "weekly monthly yearly never", "income": "<30k 30-75k 75-150k 150k+", "region": "northeast midwest south west",
 "place": "big_city suburb other_urban rural", "grewup": "country town city", "marital": "married widowed divorced never", "children": "none one_two three_plus", "work": "fulltime parttime unemployed retired student home",
 "class": "lower working middle upper", "born": "us abroad", "union": "member none", "orient": "lgb straight", "news": "daily weekly rarely"}
NAME = dict(party="정당", ideology="이념", age="나이", educ="학력", sex="성별", race="인종", relig="종교", fund="종교의 보수성", attend="예배 참석", income="소득", region="지역", place="사는 곳(도시·시골)", grewup="자란 곳",
            marital="결혼 상태", children="자녀 수", work="일하는 상태", **{"class": "계층(스스로 생각하는)"}, born="태어난 나라", union="노조원", orient="성적 지향", news="신문을 읽는 정도")
cols = [(d, g) for d in DIM for g in DIM[d].split()]; V = {}
for i, d, g, s, n, se in db.execute("SELECT issue, dim, grp, share, n, se FROM cells WHERE issue LIKE 'gss_%'"):
    p = min(max(s / 100, .5 / n), 1 - .5 / n); V[i, d, g] = logit(p), se / 100 / (p * (1 - p))
items = sorted({k[0] for k in V}); get = lambda i, c, j: V.get((i, *c), (np.nan, np.nan))[j]
A = np.array([[get(i, c, 0) - get(i, ("all", "all"), 0) for c in cols] for i in items]); S = np.array([[get(i, c, 1) for c in cols] for i in items])
w = np.array([1 / np.sqrt(len(DIM[d].split())) for d, g in cols]); miss = np.isnan(A)
Z = np.where(miss, 0, A)
for _ in range(200):  # 빈칸은 앞의 네 축으로 채운다(전체의 약 1%)
    U, s, Vt = np.linalg.svd(Z * w, full_matrices=False); R = (U[:, :4] * s[:4]) @ Vt[:4] / w; Z = np.where(miss, R, A)
U, s, Vt = np.linalg.svd(Z * w, full_matrices=False)
null = np.array([np.linalg.svd(np.column_stack([rng.permutation(Z[:, j]) for j in range(Z.shape[1])]) * w, compute_uv=False) for _ in range(1000)])
cut = np.percentile(null, 95, axis=0); K = int(np.argmax(s <= cut)); noise = np.nansum((S * w) ** 2); tot = (s ** 2).sum()
ax = [np.sign(Vt[k, cols.index(("party", "D"))] or 1) if k == 0 else np.sign(Vt[k][np.argmax(abs(Vt[k]))]) for k in range(K)]
score, load = (U[:, :K] * s[:K]) * ax, Vt[:K].T * ax / w[:, None]
# 특성별: 표본 오차를 뺀 집단 차이의 크기(로짓), 그중 정당만으로 설명되지 않는 몫
P = Z[:, [cols.index(("party", g)) for g in "DIR"]]; traits = {}
for d in DIM:
    j = [k for k, c in enumerate(cols) if c[0] == d]; X, E = Z[:, j], np.nan_to_num(S[:, j]) ** 2
    sd = np.sqrt(max((X ** 2).mean() - E.mean(), 0)); B = np.linalg.lstsq(P, X, rcond=None)[0]; r2 = 1 - ((X - P @ B) ** 2).sum() / (X ** 2).sum()
    rel = E.mean() / (X ** 2).mean(); left = max(1 - r2 - rel, 0) / (1 - rel)
    gap = [abs(V[i, d, a][0] - V[i, d, b][0]) for i in items for a, b in [(DIM[d].split()[0], DIM[d].split()[-1])] if (i, d, a) in V and (i, d, b) in V]
    boot = [np.sqrt(max((X[q] ** 2).mean() - E[q].mean(), 0)) for q in rng.integers(0, len(items), (2000, len(items)))]
    traits[d] = dict(name=NAME[d], size=round(float(sd), 3), lo=round(float(np.percentile(boot, 2.5)), 3), hi=round(float(np.percentile(boot, 97.5)), 3), not_party=round(float(left), 2), noise=round(float(rel), 2))
text = dict(db.execute("SELECT issue, statement FROM issues")); out = dict(items=len(items), groups=len(cols), missing=round(float(miss.mean()), 3), axes=K, noise_share=round(float(noise / tot), 3),
    explained=[round(float(x), 3) for x in s[:8] ** 2 / tot], singular=[round(float(x), 2) for x in s[:8]], cut=[round(float(x), 2) for x in cut[:8]], axis=[], traits=dict(sorted(traits.items(), key=lambda t: -t[1]["size"])))
for k in range(K):
    o, q = np.argsort(load[:, k]), np.argsort(score[:, k]); nm = lambda l: [f"{cols[x][0]}:{cols[x][1]} {load[x, k]:+.2f}" for x in l]; it = lambda l: [f"{text[items[x]]} {score[x, k]:+.1f}" for x in l]
    out["axis"].append(dict(groups_high=nm(o[::-1][:8]), groups_low=nm(o[:8]), items_high=it(q[::-1][:7]), items_low=it(q[:7])))
json.dump(out, open("axes.json", "w"), ensure_ascii=False, indent=1)
db.executescript("DROP TABLE IF EXISTS traits; DROP TABLE IF EXISTS axes; DROP TABLE IF EXISTS loadings; CREATE TABLE traits(trait TEXT, name TEXT, size REAL, lo REAL, hi REAL, not_party REAL, noise REAL); CREATE TABLE axes(issue TEXT, axis INT, score REAL); CREATE TABLE loadings(dim TEXT, grp TEXT, axis INT, loading REAL);")
db.executemany("INSERT INTO traits VALUES(?,?,?,?,?,?,?)", [(d, *t.values()) for d, t in out["traits"].items()])
db.executemany("INSERT INTO axes VALUES(?,?,?)", [(i, k + 1, round(float(score[x, k]), 3)) for x, i in enumerate(items) for k in range(K)])
db.executemany("INSERT INTO loadings VALUES(?,?,?,?)", [(*c, k + 1, round(float(load[x, k]), 3)) for x, c in enumerate(cols) for k in range(K)]); db.commit()
