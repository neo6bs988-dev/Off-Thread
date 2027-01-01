"""안건과 커뮤니티마다 글을 무작위로 뽑는다. 읽는 사람이 어느 커뮤니티 글인지 모르게 안건 안에서 섞는다.
실행: python3 sample.py learn|test DB폴더 출력.json   (DB폴더에 b.db h.db t.db n.db. 글 원문이 나오므로 출력은 레포에 넣지 않는다)"""
import html, json, random, re, sqlite3, sys

OLD = 'tariffs drugs ai_rules healthcare unions nuclear school_choice guns gaza death_penalty ukraine gambling'.split()
NEW = 'abortion immigration vaccines books religion school_phones police remote_work trans_rights self_driving'.split()
TEST = 'ai_school assisted_dying cars_transit climate dei kids_social min_wage surveillance ubi wealth_tax'.split()
MIN, N, PER_THREAD = 20, 25, 5          # 글이 20개 미만이면 그 커뮤니티는 빼고, 최대 25개를 읽는다. 블루스카이와 노스트르는 글타래로 묶이지 않는다
Q = """select p.id, p.text, p.context_id, p.year, (select title from contexts x where x.context_id = p.context_id),
  (select target_excerpt from post_links l where l.post_id = p.id limit 1)
  from posts p join post_issues i on i.post_id = p.id join post_meta m on m.post_id = p.id
  where i.issue = ? and i.basis = '글' and p.lang = 'en' and coalesce(m.bot_label, 0) = 0 and coalesce(m.link_share, 0) = 0
  and coalesce(m.repeat_n, 1) < 3 and length(p.text) between 40 and 400 {} order by p.id"""


def main(part, folder, out):
    cells = [(i, c) for i in NEW for c in 'bhtn'] + [(i, c) for i in OLD for c in 'tn'] if part == 'learn' else [(i, c) for i in TEST for c in 'bhtn']
    r, db, rows, seen = random.Random(20270102), {c: sqlite3.connect(f'{folder}/{c}.db') for c in 'bhtn'}, [], set()
    clean = lambda t: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>|https?://\S+', ' ', t or ''))).strip()
    for i, c in cells:
        stance = any(x[1] == 'stance_query' for x in db[c].execute('pragma table_info(post_meta)'))
        got = db[c].execute(Q.format("and coalesce(m.stance_query, '') = ''" if stance else ''), (i,)).fetchall()
        if len(got) < MIN: continue
        r.shuffle(got); per, k = {}, 0
        for id_, text, ctx, year, title, parent in got:
            t = clean(text)
            if len(t) < 30 or t in seen or (ctx is not None and c not in 'bn' and per.get(ctx, 0) >= PER_THREAD): continue
            per[ctx] = per.get(ctx, 0) + 1; seen.add(t); k += 1
            rows.append(dict(issue=i, c=c, id=id_, year=year, text=t, about=clean(parent or (title if c == 'h' else ''))[:90]))
            if k == N: break
    order = list(dict.fromkeys(x['issue'] for x in rows)); r.shuffle(rows); rows.sort(key=lambda x: order.index(x['issue']))
    for n, x in enumerate(rows): x['n'] = n
    json.dump(rows, open(out, 'w'), ensure_ascii=False)
    for i in order: print(i, {c: sum(x['issue'] == i and x['c'] == c for x in rows) for c in 'bhtn'})
    print(len(rows), sum(len(x['text']) for x in rows))


if __name__ == '__main__': main(*sys.argv[1:])
