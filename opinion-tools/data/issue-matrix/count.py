"""읽은 결과(글마다 찬반·감정·공격성)를 안건 × 커뮤니티 표로 줄인다. 원문·주소·번호는 내보내지 않는다."""
import json, sys, collections, statistics as st
posts, codes, out = sys.argv[1:4]
P = json.load(open(posts)); C = json.load(open(codes))
cell = collections.defaultdict(list)
for i, p in enumerate(P):
    cell[p['issue'], p['c']].append((p, C.get(str(i))))
mean = lambda v: round(st.fmean(v), 3) if v else None
res = {}
for (issue, c), rows in cell.items():
    op = [(p, k) for p, k in rows if k]
    yes = [(p, k) for p, k in op if k[0] == '+']; no = [(p, k) for p, k in op if k[0] == '-']
    f = lambda v, g: mean([g(p, k) for p, k in v])
    d = lambda g: (lambda a, b: round(a - b, 3) if a is not None and b is not None else None)(f(yes, g), f(no, g))
    import math
    L = lambda p, k: len(p['text'])
    lk = (lambda p, k: math.log1p(p['likes'] or 0)) if c == 'b' else None
    res.setdefault(issue, {})[c] = dict(
        read=len(rows), n=len(op), yes=len(yes), emotion=f(op, lambda p, k: k[1]), aggression=f(op, lambda p, k: k[2]),
        length=f(op, L), reply=f(op, lambda p, k: float(p['kind'] == 'comment')),
        year=f(op, lambda p, k: float(p['year'] or 0)) if op else None,
        emotion_diff=d(lambda p, k: k[1]), aggression_diff=d(lambda p, k: k[2]), length_diff=d(L),
        likes=f(op, lk) if lk else None, likes_diff=d(lk) if lk else None)
json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1)
t = [sum(x[c]['n'] for x in res.values() if c in x) for c in 'bhn']
print(len(res), 'issues; opinions b/h/n', t, 'read', sum(y['read'] for x in res.values() for y in x.values()))
