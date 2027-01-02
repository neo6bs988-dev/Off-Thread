"""찬반을 나눌 수 있는 안건을 이미 있는 자료에서 뽑는다. AI를 부르지 않는다.

  python3 issue_list.py DB_폴더 안건.tsv [--min-posts 300] [--min-askers 3]

1. 토론 사이트(debate.org)의 질문과 토론 제목에서 '~해야 하는가'(should)를 묻는 것만 남긴다
2. 같은 말을 쓰는 제목을 한 안건으로 묶는다. 대표 문장은 그 묶음에서 가장 가운데 있는 제목이다
3. 그 안건의 낱말이 모두 나오는 커뮤니티 글을 세고, 글이 모자란 안건은 뺀다
"""
import argparse, collections, csv, multiprocessing, os, re, sqlite3
import pick_sides as pk

TITLES = ['의견글', '설문투표', '토론글']
STOP = set("""should would could the a an and or of to in on for be been is are was do does did you your we our they their them he she it its this that these those with without by from at as than if when who what why how which there have has had can will all any some more most than
    not no yes or must ought think believe agree support people person everyone someone government state states united america american americans country countries u.s us usa world new make made get got give given put take taken use used using allow allowed allowing let legal illegal legalize legalized legalise legalised legalization ban banned
    banning require required mandatory right rights law laws still ever really just about into out up after before over under own one two year years old time good bad better change stop resolved considered being public kind every able actually go keep other where while against between because also so but very only even like such many much lower raise raised increase increased reduce""".split())
NOT = re.compile(r"\b(i|my|me|ddo|debate\.?org|debate|this site|juggle|jesus|god exist|girlfriend|boyfriend|pokemon|anime|minecraft|vs\.?|hogwarts)\b|[가-힣]", re.I)
SAME = {'weed': 'marijuana', 'cannabis': 'marijuana', 'pot': 'marijuana', 'firearms': 'guns', 'firearm': 'guns', 'gun': 'guns', 'colleges': 'college', 'healthcare': 'health care', 'tuition': 'college', 'immigrants': 'immigration', 'cigarettes': 'smoking', 'tobacco': 'smoking', 'homosexual': 'gay', 'same-sex': 'gay'}      # 같은 안건을 부르는 다른 이름
HELD = re.compile(r"\bminimum wage|right to die|assisted (suicide|dying)|euthanasi|physician.assisted|climate|global warming|carbon tax|affirmative action|diversity|universal basic income|wealth tax|tax(es|ed)? (on )?the (rich|wealthy)|surveillance|social media|\bnsa\b|bike lane|public transport", re.I)      # 식을 시험하려고 떼어 둔 안건


def stem(w):
    for a, b in (('ies', 'y'), ('sses', 'ss'), ('ing', ''), ('ers', ''), ('er', ''), ('ed', ''), ('es', 'e'), ('s', '')):
        if w.endswith(a) and len(w) - len(a) >= 4: w = w[:-len(a)] + b; break
    return w[:-1] if w.endswith('e') and len(w) > 4 else w


def raw(t): return [x for w in re.findall(r"[a-z][a-z'-]+", t.lower().replace('’', "'")) for x in SAME.get(w, w).split()]
def words(t): return [stem(w) for w in raw(t)]


SKIP = {stem(w) for w in STOP} | STOP
def key(t): return frozenset(stem(w) for w in raw(t) if w not in STOP and len(w) > 2 and stem(w) not in SKIP)


def titles(db_dir):
    """[(제목, 글쓴이가 그 제목에 찬성한 수, 반대한 수)]. 제목은 글이 아니라 물음이라서 원문 글은 읽지 않는다"""
    n = collections.defaultdict(lambda: [0, 0])
    for f in TITLES:
        p = os.path.join(db_dir, 'ddo_%s.db' % f)
        if not os.path.exists(p): continue
        for t, side, k in sqlite3.connect('file:%s?mode=ro' % p, uri=True).execute("select x.title, p.own_stance, count(distinct p.author_no) from contexts x left join posts p on p.context_id = x.context_id group by x.context_id, p.own_stance"):
            t = pk.clean(t)
            if re.search(r'\bshould\b', t, re.I) and 4 <= len(t.split()) <= 16 and not NOT.search(t) and not HELD.search(t): n[t][0] += k * (side == 'support'); n[t][1] += k * (side == 'oppose')
    return [(t, *v) for t, v in n.items()]


def group(T, near=.6):
    """낱말이 많이 겹치는 제목끼리 묶는다. 낱말이 적은 제목부터 묶음의 중심이 된다"""
    K = collections.defaultdict(list)
    for t in T:
        k = key(t[0])
        if 1 <= len(k) <= 5: K[k].append(t)
    heads, at = [], collections.defaultdict(set)
    for k in sorted(K, key=lambda k: (-len(K[k]), len(k), sorted(k))):
        best = max(((len(k & heads[i][0]) / len(k | heads[i][0]), -i) for i in {i for w in k for i in at[w]}), default=(0, 0))
        if best[0] >= near: heads[-best[1]][1].extend(K[k])
        else:
            for w in k: at[w].add(len(heads))
            heads.append((k, list(K[k])))
    return heads


def _count(job):
    path, c, span, keys_ = job; first = collections.defaultdict(list); n = collections.Counter()
    for i, k in enumerate(keys_): first[max(k, key=lambda w: (len(w), w))].append((i, k))
    for p in pk.posts(path, c, span=span):
        W = set(words(p['text']))
        for w in W & first.keys(): n.update(i for i, k in first[w] if k <= W)
    return n


def count(db_dir, keys_):
    n = collections.Counter()
    with multiprocessing.Pool(4) as pool:
        for x in pool.imap_unordered(_count, [(*j, keys_) for j in pk.spans(db_dir)]): n += x
    return n


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('db'); ap.add_argument('out'); ap.add_argument('--min-posts', type=int, default=300); ap.add_argument('--min-askers', type=int, default=3); o = ap.parse_args()
    T = titles(o.db); G = group(T); H = [g for g in G if len(g[1]) >= o.min_askers]; n = count(o.db, [k for k, _ in H]); rows = []
    for i, (k, t) in enumerate(H):
        mid = max(t, key=lambda x: (len(key(x[0]) & k) / len(key(x[0]) | k), bool(re.match('should', x[0], re.I)), not re.search(r"\b(not|n't|no|because|why|all|every|other|be be)\b", x[0], re.I), -abs(len(x[0].split()) - 6), x[0]))[0]; rows.append((n[i], len(t), mid, ' '.join(sorted(k))))
    rows = sorted((r for r in rows if r[0] >= o.min_posts), key=lambda r: (-r[1], -r[0]))
    with open(o.out, 'w', encoding='utf-8', newline='') as f: w = csv.writer(f, delimiter='\t'); w.writerow(['question', 'titles', 'posts', 'words']); w.writerows((r[2], r[1], r[0], r[3]) for r in rows)
    print('should를 묻는 제목 %d개 → 묶음 %d개 → 제목 %d개 이상 %d개 → 커뮤니티 글 %d개 이상 %d개. AI 호출 0번' % (len(T), len(G), o.min_askers, len(H), o.min_posts, len(rows)))


if __name__ == '__main__': main()
