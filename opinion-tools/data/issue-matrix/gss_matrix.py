"""GSS 원자료(1972~2024 공개 파일)에서 문항 × 집단 찬성률 행렬을 만든다.
실행: python3 gss_matrix.py <2014년 이후를 담은 표.pkl>  →  gss.json
찬성률 = 찬성 가중치 합 ÷ (찬성 + 반대). 가운데 답(지금이 적당, 중간)은 모름처럼 뺀다. 2021년 이후에 물었으면 그 해들을 합치고, 아니면 가장 최근 해만 쓴다.
사람이 40명보다 적은 칸은 비워 둔다. 시험용 안건과 겹치는 문항(환경·대체 에너지 지출, 대중교통 지출, 안락사, 소수 인종 우대와 특별 지원, 소득 격차 줄이기, 감시)은 넣지 않는다."""
import json, sys
import numpy as np, pandas as pd
D = pd.read_pickle(sys.argv[1])
W = D["wtssps"].fillna(D["wtssnrps"]).fillna(0).to_numpy(float)
Y = D["year"].to_numpy()
# 이름: (변수, 찬성 답, 반대 답, 진보 쪽이면 +1 / 보수 쪽이면 -1 / 모호하면 0)
def spend(v, s, t): return (v, [1], [3], s, f"{t}에 정부가 돈을 너무 적게 쓴다")
ITEMS = [spend(*a) for a in [("natspac",0,"우주 탐사"),("natcity",1,"대도시 문제"),("natcrime",0,"범죄 대응"),("natdrug",0,"약물 중독 대응"),("nateduc",1,"교육"),
  ("natrace",1,"흑인의 생활 여건"),("natarms",-1,"국방"),("nataid",1,"외국 원조"),("natfare",1,"복지"),("natroad",0,"도로와 다리"),("natsoc",1,"사회보장 연금"),
  ("natpark",1,"공원"),("natchld",1,"보육"),("natsci",1,"과학 연구"),("natheal",1,"국민 건강")]]
ITEMS += [(v, [1], [2], s, t) for v, s, t in [("spkath",1,"종교 반대 연설을 허용"),("spkrac",0,"인종 차별 연설을 허용"),("spkcom",1,"공산주의자 연설을 허용"),
  ("spkmil",0,"군사 독재 지지 연설을 허용"),("spkhomo",1,"동성애자 연설을 허용"),("spkmslm",0,"반미 이슬람 성직자 연설을 허용"),
  ("grass",1,"마리화나 합법화"),("cappun",-1,"살인범 사형"),("gunlaw",1,"총을 살 때 경찰 허가"),("prayer",1,"학교 기도 강제 금지 판결에 찬성"),
  ("fepol",-1,"여자는 정치에 덜 맞는다"),("abany",1,"낙태: 어떤 이유든"),("abdefect",1,"낙태: 태아의 심한 장애"),("abnomore",1,"낙태: 아이를 더 원하지 않음"),
  ("abhlth",1,"낙태: 산모 건강"),("abpoor",1,"낙태: 가난"),("abrape",1,"낙태: 성폭행"),("absingle",1,"낙태: 미혼"),("sexeduc",1,"학교 성교육"),
  ("divlaw",1,"이혼을 더 쉽게"),("racdif1",1,"흑백 격차는 차별 때문"),("racdif2",-1,"흑백 격차는 타고난 능력 때문"),("racdif3",1,"흑백 격차는 교육 기회 때문"),
  ("racdif4",-1,"흑백 격차는 의지 부족 때문"),("trust",0,"사람은 대체로 믿을 만하다"),("helpful",0,"사람은 대체로 도우려 한다"),("owngun",-1,"집에 총이 있다"),
  ("uswary",0,"10년 안에 큰 전쟁이 난다"),("racopen",-1,"집주인이 인종으로 팔 상대를 고를 수 있다"),("postlife",-1,"죽은 뒤의 삶을 믿는다"),
  ("polhitok",-1,"경찰이 시민을 때려도 되는 경우가 있다"),("polabuse",-1,"욕하는 시민을 경찰이 때려도 된다"),("polescap",-1,"달아나는 사람을 경찰이 때려도 된다"),("polattak",-1,"공격하는 사람을 경찰이 때려도 된다")]]
ITEMS += [(v, [4], [5], s, t) for v, s, t in [("colath",1,"종교 반대자가 대학에서 가르치게"),("colrac",0,"인종 차별주의자가 대학에서 가르치게"),
  ("colmil",0,"군사 독재 지지자가 대학에서 가르치게"),("colhomo",1,"동성애자가 대학에서 가르치게"),("colmslm",0,"반미 이슬람 성직자가 대학에서 가르치게")]]
ITEMS += [("colcom", [5], [4], 1, "공산주의자가 대학에서 가르치게"), ("courts", [2], [1], -1, "법원이 범죄자에게 너무 너그럽다"), ("fair", [2], [1], 0, "사람은 대체로 공정하다"), ("getahead", [1], [3], -1, "성공은 노력으로 된다"),
  ("homosex", [4], [1, 2, 3], 1, "동성 관계는 잘못이 아니다"), ("premarsx", [4], [1, 2, 3], 1, "혼전 관계는 잘못이 아니다"), ("xmarsex", [3, 4], [1, 2], 1, "혼외 관계는 늘 잘못은 아니다"),
  ("teensex", [3, 4], [1, 2], 1, "10대의 관계는 늘 잘못은 아니다"), ("pornlaw", [1], [2, 3], -1, "음란물을 모두에게 금지"), ("spanking", [1, 2], [3, 4], -1, "아이를 때려 훈육할 필요가 있다"),
  ("bible", [1], [2, 3], -1, "성경은 글자 그대로 하느님 말씀"), ("reliten", [1], [2, 3, 4], -1, "종교를 강하게 믿는다")]
ITEMS += [(v, [1, 2], [4, 5], s, t) for v, s, t in [("helppoor",1,"정부가 가난한 사람의 생활을 올려야"),("helpnot",1,"정부가 더 많은 일을 해야"),("helpsick",1,"정부가 병원비를 도와야"),
  ("letin1",1,"이민을 늘려야(옛 문항)"),("letin1a",1,"이민을 늘려야"),("immjobs",-1,"이민자가 일자리를 빼앗는다"),
  ("immcrime",-1,"이민자가 범죄를 늘린다"),("immameco",1,"이민자가 경제에 좋다"),("parsol",0,"부모 때보다 살림이 낫다"),("marsame1",1,"동성 결혼 권리")]]
ITEMS += [(v, [1, 2], [3, 4], s, t) for v, s, t in [("fefam",-1,"남자가 벌고 여자가 집을 보는 것이 낫다"),("fechld",1,"일하는 엄마도 아이와 가까울 수 있다"),("fepresch",-1,"엄마가 일하면 어린아이가 힘들다"),
  ("nextgen",0,"과학이 다음 세대에 기회를 준다"),("advfront",1,"정부가 기초 과학을 지원해야")]]
ITEMS += [(v, [1], [3], s, f"{t}을(를) 크게 믿는다") for v, s, t in [("conarmy",-1,"군대"),("conbus",-1,"대기업"),("conclerg",-1,"종교 단체"),("coneduc",1,"교육 기관"),("confed",0,"행정부"),
  ("confinan",0,"은행"),("conjudge",0,"연방 대법원"),("conlabor",1,"노조"),("conlegis",0,"의회"),("conmedic",1,"의료계"),("conpress",1,"언론"),("consci",1,"과학계"),("contv",1,"TV")]]
ITEMS += [("scibnfts", [1], [3], 1, "과학은 해로움보다 이로움이 크다"), ("satfin", [1], [3], 0, "살림에 만족한다"), ("happy", [1], [3], 0, "아주 행복하다"), ("life", [1], [3], 0, "삶이 신난다")]
g = lambda v: D[v].to_numpy(float)
def b(v, *c): return np.isin(g(v), c)
age, inc = g("age"), g("income16")
GROUPS = {("all", "all"): np.ones(len(D), bool)}
def add(dim, **k): GROUPS.update({(dim, n): m for n, m in k.items()})
add("party", D=b("partyid", 0, 1, 2), I=b("partyid", 3), R=b("partyid", 4, 5, 6), D_strong=b("partyid", 0), D_weak=b("partyid", 1), D_lean=b("partyid", 2), R_lean=b("partyid", 4), R_weak=b("partyid", 5), R_strong=b("partyid", 6))
add("ideology", liberal=b("polviews", 1, 2, 3), moderate=b("polviews", 4), conservative=b("polviews", 5, 6, 7), very_liberal=b("polviews", 1, 2), very_conservative=b("polviews", 6, 7))
add("vote2020", biden=b("pres20", 1), trump=b("pres20", 2))
add("age", **{"18-29": (age >= 18) & (age < 30), "30-44": (age >= 30) & (age < 45), "45-64": (age >= 45) & (age < 65), "65+": age >= 65})
add("educ", noncollege=b("degree", 0, 1, 2), college=b("degree", 3, 4), less_hs=b("degree", 0), hs=b("degree", 1), junior=b("degree", 2), bachelor=b("degree", 3), graduate=b("degree", 4))
add("sex", M=b("sex", 1), F=b("sex", 2))
add("race", white=b("race", 1) & b("hispanic", 1), black=b("race", 2), hispanic=g("hispanic") > 1, other=b("race", 3) & b("hispanic", 1))
add("relig", protestant=b("relig", 1), catholic=b("relig", 2), none=b("relig", 4), other=np.isin(g("relig"), [3, 5, 6, 7, 8, 9, 10, 11, 12, 13]), jewish=b("relig", 3))
add("fund", fundamentalist=b("fund", 1), moderate=b("fund", 2), liberal=b("fund", 3))
add("attend", weekly=b("attend", 6, 7, 8), monthly=b("attend", 3, 4, 5), yearly=b("attend", 1, 2), never=b("attend", 0))
add("income", **{"<30k": inc <= 15, "30-75k": (inc >= 16) & (inc <= 20), "75-150k": (inc >= 21) & (inc <= 24), "150k+": inc >= 25})
add("region", northeast=b("region", 1), midwest=b("region", 2), south=b("region", 3), west=b("region", 4))
add("place", big_city=b("srcbelt", 1, 2), suburb=b("srcbelt", 3, 4), other_urban=b("srcbelt", 5), rural=b("srcbelt", 6))
add("grewup", country=b("res16", 1, 2), town=b("res16", 3, 4), city=b("res16", 5, 6))
add("marital", married=b("marital", 1), widowed=b("marital", 2), divorced=b("marital", 3, 4), never=b("marital", 5))
add("children", none=b("childs", 0), one_two=b("childs", 1, 2), three_plus=g("childs") >= 3)
add("work", fulltime=b("wrkstat", 1), parttime=b("wrkstat", 2), unemployed=b("wrkstat", 4), retired=b("wrkstat", 5), student=b("wrkstat", 6), home=b("wrkstat", 7))
add("class", lower=b("class", 1), working=b("class", 2), middle=b("class", 3), upper=b("class", 4))
add("born", us=b("born", 1), abroad=b("born", 2))
add("union", member=b("union1", 1, 2, 3), none=b("union1", 4))
add("orient", lgb=b("sexornt", 1, 2), straight=b("sexornt", 3))
add("news", daily=b("news", 1), weekly=b("news", 2, 3), rarely=b("news", 4, 5))
out = {"뜻": "칸 = [찬성률 %, 사람 수, 표준오차 %p]. 표준오차는 가중치로 줄어든 유효 사람 수로 계산(표본 설계 효과는 빠짐)", "items": {}}
for v, yes, no, sgn, text in ITEMS:
    x, yr = g(v), Y; ok = np.isin(x, yes + no) & (W > 0); asked = ~np.isnan(x)
    years = sorted({int(t) for t in Y[asked]}); use = [t for t in years if t >= 2021] or years[-1:]
    ok &= np.isin(Y, use); cells = {}
    for (d, n), m in GROUPS.items():
        k = ok & m
        if k.sum() < 40: continue
        w, p = W[k], np.isin(x[k], yes); s = (w * p).sum() / w.sum(); ne = w.sum() ** 2 / (w ** 2).sum()
        cells[f"{d}:{n}"] = [round(100 * s, 1), int(k.sum()), round(100 * np.sqrt(max(s * (1 - s), .25 / ne) / ne), 1)]
    out["items"][v] = dict(text=text, progressive=sgn, years=use, cells=cells)
json.dump(out, open("gss.json", "w"), ensure_ascii=False, indent=0)
c = [len(i["cells"]) for i in out["items"].values()]; print(len(ITEMS), "문항", len(GROUPS), "집단", sum(c), "칸, 채워진 비율", round(sum(c) / len(ITEMS) / len(GROUPS), 3))
