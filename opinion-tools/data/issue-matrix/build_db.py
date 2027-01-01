"""모은 값을 SQLite 파일 하나(issue_matrix.db)로 합친다. 실행: python3 build_db.py
칸이 비어 있으면 줄이 없다. 지어낸 값은 없고, 계산으로 만든 값은 method 열에 표시한다."""
import csv, json, os, sqlite3
L = lambda f: json.load(open(f)); N, G, C, O = L("issues.json"), L("gss.json")["items"], L("counts.json"), L("learned.json")
if os.path.exists("issue_matrix.db"): os.remove("issue_matrix.db")
db = sqlite3.connect("issue_matrix.db"); ex = db.execute
db.executescript("""
CREATE TABLE issues(issue TEXT PRIMARY KEY, kind TEXT, statement TEXT, topic TEXT, progressive INT, restrict_ INT, change_ INT, government INT, poll TEXT);
CREATE TABLE cells(issue TEXT, dim TEXT, grp TEXT, share REAL, support REAL, oppose REAL, n INT, se REAL, method TEXT, org TEXT, dates TEXT, question TEXT, url TEXT, PRIMARY KEY(issue, dim, grp));
CREATE TABLE community(issue TEXT, community TEXT, read INT, n INT, yes INT, emotion REAL, aggression REAL, length REAL, reply REAL, year REAL, likes REAL,
  emotion_diff REAL, aggression_diff REAL, length_diff REAL, likes_diff REAL, PRIMARY KEY(issue, community));
CREATE TABLE about(key TEXT PRIMARY KEY, value TEXT);
""")
GSSURL = "https://gss.norc.org (kjhealy/gssr의 공개 사본)"
# 새 안건의 물음과 GSS 문항이 같은 뜻인 것. 두 번째 값이 True면 방향을 뒤집는다
SAME = dict(military_spend=("natarms", False), foreign_aid=("nataid", True), welfare=("natfare", False), childcare=("natchld", False), tough_crime=("courts", False))
cell = lambda *v: ex("INSERT OR REPLACE INTO cells VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)", v)
for v, i in G.items():
    ex("INSERT INTO issues VALUES(?,?,?,?,?,?,?,?,?)", ("gss_" + v, "gss", i["text"], None, i["progressive"], None, None, None, "있음"))
    for k, (s, n, se) in i["cells"].items(): cell("gss_" + v, *k.split(":"), s, None, None, n, se, "원자료 가중 비율", "GSS", "·".join(map(str, i["years"])), i["text"], GSSURL)
have = set()
for r in csv.DictReader(open("polls.tsv"), delimiter="\t", quoting=csv.QUOTE_NONE):
    s, o = float(r["support"]), float(r["oppose"]) if r["oppose"] else None
    cell(r["issue"], r["dim"], r["group"], round(100 * s / (s + o), 1) if o is not None else s, s, o, None, None, "찬성÷(찬성+반대)" if o is not None else "찬성 값만 공개됨", r["org"], r["dates"], r["question"], r["url"])
    if r["dim"] == "all": have.add(r["issue"])
for k, (v, flip) in SAME.items():
    for c, (s, n, se) in G[v]["cells"].items(): cell(k, *c.split(":"), round(100 - s, 1) if flip else s, None, None, n, se, "원자료 가중 비율", "GSS", "·".join(map(str, G[v]["years"])), G[v]["text"] + ("(뒤집음)" if flip else ""), GSSURL)
    have.add(k)
for k, i in N.items(): ex("INSERT INTO issues VALUES(?,?,?,?,?,?,?,?,?)", (k, "new", i["statement"], i["topic"], i["progressive"], i["restrict"], i["change"], i["government"], "있음" if k in have else "못 찾음"))
for k, i in O.items():
    ex("INSERT INTO issues VALUES(?,?,?,?,?,?,?,?,?)", (k, "learned", i["statement"], i["topic"], i["progressive"], i["restrict"], i["change"], i["government"], "있음"))
    for d, g, s, u in (("all", "all", i["share"], i["source"]), ("party", "R", i["R"], i["party_source"]), ("party", "D", i["D"], i["party_source"])):
        if s is not None: cell(k, d, g, s, None, None, None, None, "전에 모은 값", None, None, i["statement"], u)
    for c, (y, n) in i["cells"].items():
        if n: ex("INSERT INTO community(issue, community, n, yes) VALUES(?,?,?,?)", (k, c, n, y))
F = "read n yes emotion aggression length reply year likes emotion_diff aggression_diff length_diff likes_diff".split()
for k, cs in C.items():
    for c, v in cs.items(): ex(f"INSERT INTO community(issue, community, {','.join(F)}) VALUES(?,?{',?' * len(F)})", (k, c, *[v.get(f) for f in F]))
ex("INSERT INTO about VALUES('communities', 'b 블루스카이, h 해커뉴스, n 노스트르')")
ex("INSERT INTO about VALUES('kind', 'new 이번에 늘린 안건 97개, learned 전부터 배우는 데 쓰던 22개, gss 전국 조사 문항(커뮤니티 글 없음)')")
ex("INSERT INTO about VALUES('held_out', '시험용 안건 10개와 사실상 같은 물음은 일부러 넣지 않았다')")
db.commit(); db.execute("VACUUM")
q = lambda s: ex(s).fetchall(); print(q("SELECT kind, poll, count(*) FROM issues GROUP BY 1,2"), q("SELECT count(*) FROM cells"), q("SELECT count(*), sum(n), sum(read) FROM community"), os.path.getsize("issue_matrix.db"))
print([r[0] for r in q("SELECT issue FROM issues WHERE poll='못 찾음'")])
