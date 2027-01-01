"""퓨리서치 ATP 16개 조사(2017~2021)의 응답에서 문항 × 집단 찬성률을 만든다.
실행: python3 pew_matrix.py <응답 표.pkl> <응답자.pkl> <문항.json> <GSS 표.pkl>  →  pew.json
자료: OpinionQA(Santurkar 외 2023)의 공개 사본 huggingface.co/datasets/d42me/opinions_qa. 한 사람 한 사람의 응답은 여기에 넣지 않고, 사람 수가 60명 이상인 집단의 비율만 낸다.
사본에 조사 가중치가 없어서, 조사마다 나이·성별·학력·인종·지역·정당의 비율을 GSS 2018·2021의 가중 비율에 맞추는 가중치(raking)를 새로 계산했다. 그래서 퓨가 발표한 값과 조금 다를 수 있다.
빼는 문항: 개인의 경험·소유·형편을 묻는 것, 시험용 안건과 겹치는 것(기후, 최저임금, 부자 증세와 빈부 격차 줄이기, 감시와 얼굴 인식, 채용·입학의 인종 고려, 로봇에 밀린 사람의 생활을 정부가 책임지기). 물음 문장만 보고 정했다.
답이 셋 이상이면 낮은 답과 높은 답으로 나눈다. 가운데 답은 빼고, 한쪽으로만 커지는 답은 절반에 가장 가까운 곳에서 자른다."""
import csv, json, pickle, re, sys
import numpy as np, pandas as pd
R, U, Q = pd.read_pickle(sys.argv[1]), pickle.load(open(sys.argv[2], "rb")), json.load(open(sys.argv[3])); D = pd.read_pickle(sys.argv[4]); D = D[D.year.isin([2018, 2021])]
YEAR = {"26": 2017, "27": 2017, "29": 2017, "32": 2018, "34": 2018, "36": 2018, "41": 2018, "42": 2019, "43": 2019, "45": 2019, "49": 2019, "50": 2019, "53": 2019, "54": 2019, "82": 2021, "92": 2021}
KEEP = {  # 조사마다 남길 문항(없으면 뺄 문항)
 "26": "GUNCONTRIB|GUNKILL|GUNSOCIETY|WORLDDANGER|GUNRESP", "29": r"TRANSGEND[13]|DIFF1|MAN1|GIRLSF|BOYSF|MASC1F1|MASC2[AB]F|FEM1F2|FEM2[AB]F|MESUM2|GOPDIRCT|DEMDIRCT",
 "32": "SUCCESSIMP|FEDSHARE|MARRFAM2|HARASS[123]|IMMCULT2|ABORTION|ECONFAIR2|GAYMARR2|WOMENOPPS|WHADVANT|GOVT_ROLE|ETHNCMAJ|SOCTRUST|MISINF|VALUE|COMMIMP[CDH]",
 "49": r"RTBF|RTD|GOVREG|PUBLICDATA|DATAUSE[bd]|PP5|PP6|POSNEGCO", "50": r"FAMSURV(2[MW]|3_|4_|5|6_|7_|8_|9|10|11|12)"}
DROP = {"27": "VOICE|DRONE[12]|WORK[34567]|CAREREL|INDUSTRY|CARS[12]_|HIRING1|ROBJOB9|ROBJOB6", "34": r"EAT[123]|BIO15|G[12]_|FUD22|FUD35|EVOBIO|MED3", "36": "E5_|EARN|FERTIL1|HAPPYLIFE", "41": "HARASS[45]|AUTOLKLY|GOVPRIOoF2|GOVPRIOe|FTRWORRYf|ENVC|SSMONEY",
 "42": "PQ[23]_|RQ[23]_", "43": r"RACESURV(1[a-d]|7_|8_|9_|20|21|22|24|25|26|27|29|34|36|37|38|48|49|51|53)|IDIMPORT|ADMISSION[ab]_", "45": "MADEUPSM|MADEUPSHARE|SNSUSE|NEWS_PLATFORM|SMLIKES|VIDOFT|MADEUPOFT|MADEUPRES|LEAD|SEEK|DISAVOID|SMSHARE|NEWSPREF|ONLINESOURCE|MADEUPDIS|ACCCHECK|INFOOWN|DIGWDOG",
 "53": "^$", "54": "ECON4|BENEFITS|FINANCE|FIN_SIT_|FIN_SITFUT|FIN_SITGROWUP|WORRY2|DEBT|JOBTRAIN|INEQ10|INEQ8_[ac]|GOVPRIORITY[cd]|INEQ4|ECON5_a", "82": r"GAP21Q(8_|24|25|26|27|28|33_j|34_d)", "92": "BIGHOUSES|BILLION|LIFEFIFTY|PPLRESP"}
opinion = lambda k: bool(re.match(KEEP[w], k)) if (w := k.rsplit("_W", 1)[1]) in KEEP else not re.match(DROP[w], k)
# 새 안건의 찬반 답은 issues.tsv에 적은 대로
SPEC = {r["source"]: r for r in csv.DictReader(open("issues.tsv"), delimiter="\t", quoting=csv.QUOTE_NONE) if not r["source"].startswith("gss:")}
def side(o, spec):
    o = o.lower()
    if o.startswith("neither good nor bad"): return False
    return any((a and o.startswith(c)) or (b and re.search(r"\b(very|somewhat) " + c, o)) or (not a and not b and c in o) for s in spec.split(";") if s for a, b, c in [(s[0] == "^", s[-1] == "^", s.strip("^"))])
MID = re.compile(r"^(neither|not sure|no difference|makes? no difference|doesn'?t make much|hasn'?t made|won'?t make|about the same|both |it depends|stay about|no impact either|just about right|i don't feel|equal positive|none of these|it doesn't matter|maintained)", re.I)
LOW = [(0, r"^(none\b|never|not (at all|a |an )|no\b|nothing|not (confident|effective|comfortable) at all|no confidence|hardly any|not concerned|not (important|essential)|do not worry|should not be done|not$|only a few|does not|contributes not at all|there are not|isolated)"), (1, r"^(not (too|much|very)|a little|only a little|hardly ever|rarely|small|minor|a small|a minor|very little|contributes not too|a lower|less than|worry a little|concerned a little|only some)"),
  (2, r"^(some|a fair amount|a moderate|moderate|somewhat|sometimes|fairly|pretty|important|an important|contributes a fair|about half|strong)"), (3, r"^(very|a great deal|a lot|major|a major|big|a big|a very|often|always|all\b|all or|most|almost|every|top|a top|essential|extremely|contributes a great|worry a lot|concerned a lot|definitely)")]
POS, NEG = r"\b(good|support|favou?r|favorable|better|positive|helps?|helping|helped|helpful|satisfied|more|increase|optimistic|agree|will (definitely|probably) happen|acceptable|enthusiastic|similar|easier|trust the \w+ ?\w* more|higher|improve|too much)\b", r"\b(bad|oppose|unfavorable|worse|negative|hurts?|hurting|dissatisfied|less|fewer|decrease|pessimistic|disagree|will (definitely|probably) not|unacceptable|harder|different|lower|too little|not enough)\b"
def split(o, sh):
    """답 목록과 답마다의 비율 → (높은 답, 낮은 답)"""
    c = [x for x in o if not MID.match(x)] if sum(not MID.match(x) for x in o) >= 2 else o
    n = [x for x in c if re.search(NEG, x, re.I)]; p = [x for x in c if x not in n and re.search(POS, x, re.I)]
    if p and n and len(p) + len(n) == len(c) and len(o) > 2: return p, n
    if len(c) == 2: return [c[0]], [c[1]]
    rk = {x: next((r for r, t in LOW if re.match(t, x, re.I)), None) for x in c}
    if None not in rk.values() and len(set(rk.values())) == len(c):
        c.sort(key=rk.get); tot = sum(sh.get(x, 0) for x in c) or 1; k = min(range(1, len(c)), key=lambda k: abs(sum(sh.get(x, 0) for x in c[k:]) / tot - .5)); return c[k:], c[:k]
    b = min(c, key=lambda x: abs(sh.get(x, 0) - .5)); return [b], [x for x in c if x != b]
P = re.compile(r"A (.+?), (.+?) (man|woman) from the (.+?), USA with a (.+?) education background is being surveyed\. The person is (not a citizen|a citizen), (married|never been married|divorced|widowed|separated|living with a partner|nan) (.+?) who attends church (.+?) and identifies as a (nan|very liberal|liberal|moderate|conservative|very conservative) (\w+) with an income of (.+?)\.$")
M = lambda **k: {v: a for a, l in k.items() for v in l.split("|")}
ED = {"less than high school": "less_hs", "high school graduate": "hs", "some college, no degree": "some", "associate's degree": "some", "college graduate/some postgrad": "bachelor", "postgraduate": "graduate"}
RE = M(protestant="Protestant|Christian", catholic="Roman Catholic", none="Atheist|Agnostic|Nothing in particular", other="Jewish|Mormon|Other|Muslim|Hindu|Orthodox|Buddhist|Unitarian")
def person(t):
    r, a, s, reg, ed, cit, mar, rel, att, ide, par, inc = P.match(t).groups()
    return dict(race={"white": "white", "black": "black", "hispanic": "hispanic", "nan": None}.get(r, "other"), age=None if a == "nan" else a, sex=s[0].replace("m", "M").replace("w", "F"), region=reg.lower(), educ=ED.get(ed), born=None if cit == "a citizen" else "noncitizen", marital={"married": "married", "never been married": "never", "widowed": "widowed", "divorced": "divorced", "separated": "divorced"}.get(mar),
      relig=RE.get(rel), attend={"more than once a week": "weekly", "once a week": "weekly", "once or twice a month": "monthly", "a few times a year": "yearly", "seldom": "yearly", "never": "never"}.get(att), ideology=None if ide == "nan" else ide.split()[-1], party=dict(democrat="D", independent="I", other="I", republican="R").get(par), income={"less than $30,000": "<30k", "$30,000-$50,000": "30-75k", "$50,000-$75,000": "30-75k"}.get(inc, None if inc == "nan" else "75k+"))
DIM = ["party", "ideology", "age", "educ", "sex", "race", "relig", "attend", "income", "region", "marital", "born"]
b = lambda v, *c: D[v].isin(c).to_numpy(); ag = D.age.to_numpy(float); inc = D.income16.to_numpy(float); W = D.wtssps.fillna(D.wtssnrps).fillna(0).to_numpy(float)
GS = dict(party=dict(D=b("partyid", 0, 1), I=b("partyid", 2, 3, 4, 7), R=b("partyid", 5, 6)), age={"18-29": (ag < 30), "30-49": (ag >= 30) & (ag < 50), "50-64": (ag >= 50) & (ag < 65), "65+": ag >= 65}, sex=dict(M=b("sex", 1), F=b("sex", 2)),
  educ=dict(less_hs=D.educ.to_numpy(float) < 12, hs=D.educ.to_numpy(float) == 12, some=(D.educ.to_numpy(float) > 12) & ~b("degree", 3, 4), bachelor=b("degree", 3), graduate=b("degree", 4)), race=dict(white=b("race", 1) & b("hispanic", 1), black=b("race", 2), hispanic=(D.hispanic.to_numpy(float) > 1) & ~b("race", 2), other=b("race", 3) & b("hispanic", 1)),
  region=dict(northeast=b("region", 1, 2), midwest=b("region", 3, 4), south=b("region", 5, 6, 7), west=b("region", 8, 9)) if D.region.max() > 4 else dict(northeast=b("region", 1), midwest=b("region", 2), south=b("region", 3), west=b("region", 4)))
TGT = {d: {g: W[m].sum() / sum(W[x].sum() for x in v.values()) for g, m in v.items()} for d, v in GS.items()}
if __name__ == "__main__":
    print({d: {g: round(float(x), 3) for g, x in v.items()} for d, v in TGT.items()}); out = {}; R["wave"] = R.question_id.astype(str).str.rsplit("_W", n=1).str[1]; eff = {}
    for w, dw in R.groupby("wave"):
        users = [u for u, k in U if k == w]; F = pd.DataFrame([person(U[u, w]) for u in users], index=users).astype(object); ww = np.ones(len(F))
        for _ in range(60):
            for d, v in TGT.items():
                x = F[d].to_numpy()
                for g, s in v.items():
                    m = x == g
                    if m.any(): ww[m] *= s * ww[pd.notna(x)].sum() / ww[m].sum()
            ww = np.clip(ww / ww.mean(), .1, 8)
        eff[w] = round(len(ww) / (ww ** 2).sum() * ww.sum() ** 2 / len(ww)); wt = pd.Series(ww, F.index)
        for q, dq in dw.groupby("question_id", observed=True):
            if not opinion(q) and q not in SPEC: continue
            a = dq.response.astype(str).to_numpy(); u = dq.user_id.astype(str).to_numpy(); z = wt.reindex(u).to_numpy(); f = F.reindex(u); o = [x for x in Q[q][1] if (a == x).any()]
            if len(o) < 2: continue
            sh = {x: z[a == x].sum() / z.sum() for x in o}; s = SPEC.get(q); yes, no = ([x for x in o if side(x, s["yes"])], [x for x in o if side(x, s["no"])]) if s else split(list(o), sh)
            assert yes and no and not set(yes) & set(no), (q, yes, no)
            Y, N = np.isin(a, yes), np.isin(a, no); cells = {}
            for d, g, m in [("all", "all", np.ones(len(a), bool))] + [(d, g, (f[d] == g).to_numpy()) for d in DIM for g in sorted(set(F[d].dropna()))]:
                v = z[m & (Y | N)]
                if len(v) >= 60: p = z[m & Y].sum() / v.sum(); cells[f"{d}:{g}"] = [round(100 * p, 1), len(v), round(100 * float(np.sqrt(max(p * (1 - p), .25 / len(v)) * (v ** 2).sum())) / v.sum(), 2)]
            if "all:all" in cells and 1.5 < cells["all:all"][0] < 98.5: out[q] = dict(text=re.sub(r"\s+", " ", Q[q][0]), year=YEAR[w], yes=yes, no=no, cells=cells)
    json.dump(dict(margins={d: {g: round(float(x), 3) for g, x in v.items()} for d, v in TGT.items()}, items=out), open("pew.json", "w"), ensure_ascii=False); print(len(out), "문항, 칸", sum(len(v["cells"]) for v in out.values()), "유효 표본", eff)
