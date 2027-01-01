"""여론조사 값 표(polls.tsv)에 줄을 더한다. 숫자는 출처 문서에서 읽은 그대로 적고, 계산은 하지 않는다.
입력: 첫 줄 '@안건|기관|조사 시기|주소|물음', 다음 줄부터 '집단종류:집단 찬성 반대'(반대를 못 찾으면 -).
찬성은 issues.json의 문장 기준이다. 물음이 반대 방향이면 여기서 뒤집고 물음 칸에 (뒤집음)이라고 적는다."""
import json, sys
ids = {x["id"] for x in json.load(open("issues.json"))} if isinstance(json.load(open("issues.json")), list) else set(json.load(open("issues.json")).get("issues", json.load(open("issues.json"))))
try: old = open("polls.tsv").read().splitlines()[1:]
except FileNotFoundError: old = []
rows, head = {tuple(l.split("\t")[:3]): l for l in old}, None
for line in sys.stdin:
    line = line.strip()
    if not line: continue
    if line[0] == "@":
        head = line[1:].split("|"); assert len(head) == 5 and head[0] in ids, line; continue
    g, s, o = line.rsplit(" ", 2); dim, grp = g.split(":")
    s = float(s); o = None if o == "-" else float(o); assert 0 <= s <= 100 and (o is None or s + o <= 101.5), line
    r = [head[0], dim, grp, f"{s:g}", "" if o is None else f"{o:g}"] + head[1:]
    rows[tuple(r[:3])] = "\t".join(r)
open("polls.tsv", "w").write("\n".join(["issue\tdim\tgroup\tsupport\toppose\torg\tdates\turl\tquestion"] + sorted(rows.values())) + "\n")
print(len({k[0] for k in rows}), "안건", len(rows), "칸")
