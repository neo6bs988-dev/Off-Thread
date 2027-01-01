"""지금 식(진보·보수 비율 모형)을 이 DB의 안건에 그대로 돌려 한 안건씩 빼고 추정한다.
실행: python3 current_formula.py <claude/representative-comments 브랜치의 opinion-tools/calibration 경로> → current.json"""
import json, os, sqlite3, sys
from multiprocessing import Pool
import numpy as np
from scipy.special import logit
sys.path.insert(0, os.path.join(sys.argv[1], "composition")); sys.argv = sys.argv[:1]
import ratio_model as m
SH = json.load(open(os.path.join(os.path.dirname(m.__file__), "shares.json"))); BETA = {c: SH[k]["beta"] for c, k in (("b", "블루스카이"), ("h", "해커뉴스"), ("n", "노스트르"))}
db = sqlite3.connect("issue_matrix.db"); POLL = {i: min(max(s, 1), 99) / 100 for i, s in db.execute("SELECT issue, share FROM cells WHERE dim='all' AND issue IN (SELECT issue FROM community)")}
CELL = {}; [CELL.setdefault(i, {}).update({c: (y, n)}) for i, c, y, n in db.execute("SELECT issue, community, yes, n FROM community")]
SIGN = dict(db.execute("SELECT issue, progressive FROM issues")); K = [k for k in POLL if sum(n for y, n in CELL[k].values())]
PT = {}; [PT.setdefault(i, {}).update({g: min(max(s, 1), 99) / 100}) for i, g, s in db.execute("SELECT issue, grp, share FROM cells WHERE dim='party' AND grp IN ('R', 'D') AND issue IN (SELECT issue FROM community)")]
PARTY = {k: np.array([m.match(logit(v["D"]), logit(v["R"]), POLL[k])]) for k, v in PT.items() if len(v) == 2 and k in K}
# 정당 값이 있는 안건이 (σ, w, g)에 주는 증거는 어느 안건을 빼도 같으므로 한 번만 계산한다. 결과는 그대로이고 빨라진다
T = lambda a, c: m.table(*CELL[a].get(c, (0, 0))); BASE = {c: m.learn([], BETA[c]) for c in BETA}; part = lambda a, c, l: 0 if (t := T(a, c)) is None else m.learn([(t, l)], BETA[c]) - BASE[c]; FIX = {}
def fill(a): return {(a, c): part(a, c, PARTY[a]) for c in BETA}
def one(i):
    k = K[i]; tr = [a for a in K if a != k]; rng = np.random.default_rng(i)
    pr = m.prior([PARTY[a][0] * SIGN[a] for a in tr if a in PARTY and SIGN[a]]); lc = {a: m.draws(pr, SIGN[a], POLL[a], rng) for a in tr if a not in PARTY}
    lp = m.log_prior(pr, SIGN[k])
    out = m.predict(lp + sum(m.evidence(BASE[c] + sum(FIX[a, c] if a in PARTY else part(a, c, lc[a]) for a in tr), T(k, c)) for c in BETA))
    return k, dict(poll=POLL[k], prior=float(m.predict(lp)[0]), formula=[float(x) for x in out[:3]])
if __name__ == "__main__":
    with Pool() as p: [FIX.update(d) for d in p.map(fill, list(PARTY))]
    with Pool() as p: R = dict(p.map(one, range(len(K)), 1))
    json.dump(R, open("current.json", "w"), indent=0); e = lambda f: round(100 * float(np.mean([abs(f(v) - v["poll"]) for v in R.values()])), 1)
    print(len(R), "안건, 정당 값 있는 안건", len(PARTY), "| 지금 식", e(lambda v: v["formula"][0]), "방향만", e(lambda v: v["prior"]), "모두 50%", e(lambda v: .5), "| 95% 범위에 든 수", sum(v["formula"][1] <= v["poll"] <= v["formula"][2] for v in R.values()))
