"""새 안건마다 커뮤니티 글을 무작위로 뽑는다. 읽는 사람이 어느 커뮤니티 글인지 모르게 안건 안에서 섞는다.
실행: python3 sample.py DB폴더 출력.json   (출력에는 글 원문이 있으니 레포에 넣지 않는다)"""
import collections, html, json, os, random, re, sqlite3, sys

DB = dict(b='커뮤니티_블루스카이', h='커뮤니티_해커뉴스_사회이슈', n='커뮤니티_노스트르')     # 트루스소셜은 약관 때문에 뺀다
N, PER_THREAD, LOW, HIGH = 15, 4, 40, 400
here = os.path.dirname(os.path.abspath(__file__))
clean = lambda t: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>|https?://\S+', ' ', t or ''))).strip()


def posts(db):
    found = 'stance_query' in [x[1] for x in db.execute('pragma table_info(post_meta)')]
    for r in db.execute("""select p.uid, p.text, p.context_id, p.year, p.kind, m.created_utc, m.likes, m.replies, (select title from contexts c where c.context_id = p.context_id),
          (select target_excerpt from post_links l where l.post_id = p.id limit 1)
        from posts p join post_meta m on m.post_id = p.id where p.lang = 'en' and coalesce(m.bot_label, 0) = 0 and coalesce(m.link_share, 0) = 0
        and coalesce(m.repeat_n, 1) < 3 and length(p.text) between 40 and 1200 %s order by p.uid""" % ("and coalesce(m.stance_query, '') = ''" if found else '')):
        t = clean(r[1])
        if LOW <= len(t) <= HIGH: yield (*r[:1], t, *r[2:])


def main(folder, out):
    import csv; issues = {r['key']: r for r in csv.DictReader(open(os.path.join(here, 'issues.tsv')), delimiter='\t', quoting=csv.QUOTE_NONE)}; rx = {k: re.compile(v['pattern'], re.I) for k, v in issues.items()}
    any_ = re.compile('|'.join(v['pattern'] for v in issues.values()), re.I); rows, count = [], {k: {} for k in issues}
    for c, f in DB.items():
        pool = collections.defaultdict(list)
        for p in posts(sqlite3.connect('%s/%s.db' % (folder, f))):
            if any_.search(p[1]):
                for k, r in rx.items():
                    if r.search(p[1]): pool[k].append(p)
        for k in issues:
            r = random.Random('20270101' + k + c); got = pool[k]; r.shuffle(got); per, seen, n = collections.Counter(), set(), 0; count[k][c] = len(got)
            for uid, t, ctx, year, kind, at, likes, replies, title, parent in got:
                key = re.sub(r'\W+', '', t.lower())[:80]
                if key in seen or (c == 'h' and per[ctx] >= PER_THREAD): continue
                seen.add(key); per[ctx] += 1; n += 1
                rows.append(dict(issue=k, c=c, uid=uid, text=t, about=clean(parent or (title if c == 'h' else ''))[:80], year=year, kind=kind, at=at, likes=likes, replies=replies))
                if n == N: break
    order = list(issues); r = random.Random(7); r.shuffle(rows); rows.sort(key=lambda x: order.index(x['issue']))
    json.dump(rows, open(out, 'w'), ensure_ascii=False); json.dump(count, open(os.path.join(here, 'found.json'), 'w'), indent=0)
    print(len(issues), len(rows), sum(len(x['text']) for x in rows))


if __name__ == '__main__': main(*sys.argv[1:])
