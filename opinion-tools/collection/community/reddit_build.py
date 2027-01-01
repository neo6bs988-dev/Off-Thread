"""레딧에서 남긴 한 달치를 공유 폴더용 DB와 공개용 집계로 만든다.

    DB_OUT=/tmp/out/ python3 reddit_build.py raw 2025-12 issues.json 공개폴더

- DB(커뮤니티_레딧.db)와 원본 묶음에는 원문이 있으니 공개 레포에 올리지 않는다.
- 공개폴더에는 post-ids.txt.gz(순서를 섞은 글 번호)와 글 수 표만 쓴다.
- 지워진 글은 넣지 않는다. 글쓴이 이름은 봇인지 볼 때만 쓰고 저장하지 않는다.
"""
import collections, csv, datetime as D, gzip, json, os, random, re, sys
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'shared')]
import issues as I
from common import BAD, DB, OUT, clean

SUBS = 'moderatepolitics NeutralPolitics centrist AskConservatives Conservative Libertarian college GenZ Teachers education Parenting'.split()
NUMBER, FILE = 83, '커뮤니티_레딧'
MX = json.load(open(sys.argv[3])) if os.path.basename(sys.argv[0]) == 'reddit_build.py' else {}   # 안건 행렬의 안건 97개
MRX = {k: re.compile(v['pattern'], re.I) for k, v in MX.items()}
BOT = re.compile(r'^AutoModerator$|-ModTeam$|bot$', re.I)


def tidy(t):
    t = re.sub(r'!?\[([^\]]*)\]\(https?:[^)]*\)', r'\1 [link]', t or '')
    t = re.sub(r'\b[\w-]+(?:\.[\w-]+)+/\S*(?:\.\.\.|…)?', '[link]', t)
    t = re.sub(r'(?<!\w)/?u/[\w-]{3,}', '[name]', t)
    return clean(re.sub(r'@[\w-]+(?:\.[\w-]+)*(?:@[\w.-]+)?', '@[name]', t), True)


def gone(r, text):
    m = r.get('_meta') or {}
    return bool(text in ('[removed]', '[deleted]') or m.get('removal_type') or m.get('was_deleted_later') or r.get('removed_by_category'))


def tag(t):
    return I.tag(t), [k for k, x in MRX.items() if x.search(t)]


def read(line):
    """원본 한 줄 → (상태, 글). 글에는 글쓴이 이름이 없다."""
    r = json.loads(line)
    if r.get('subreddit') not in SUBS:
        return None
    post = 'title' in r
    raw = (r.get('selftext') if post else r.get('body')) or ''
    title = tidy(r['title']) if post else ''
    at = D.datetime.fromtimestamp(int(r['created_utc']), D.timezone.utc)
    out = dict(key=('t3_' if post else 't1_') + r['id'], sub=r['subreddit'], root=('t3_' + r['id']) if post else r['link_id'],
               parent=None if post else r.get('parent_id'), at=at.strftime('%Y-%m-%dT%H:%M:%SZ'), day=D.datetime.fromtimestamp(int(r.get('retrieved_on') or r['created_utc']), D.timezone.utc).strftime('%Y-%m-%d'),
               likes=r.get('score'), replies=r.get('num_comments'), bot=int(bool(BOT.search(r.get('author') or ''))), title=title,
               slug=(r.get('permalink') or '///////').split('/')[5].replace('_', ' ') if r.get('permalink') else '')
    if gone(r, raw):
        return 'gone', out
    text = tidy(raw)
    out['text'] = (title + '. ' + text).strip() if post else text
    out['link'] = int('[link]' in text or (post and not r.get('is_self')))
    if not re.sub(r'\[\w+\]|\W', '', out['text']):
        return 'empty', out
    out['tags'] = tag(out['text'])
    out['private'] = bool(BAD.search(out['text']) or I.PRIV.search(out['text']))
    return 'ok', out


def main(RAW, MONTH, _, PUBLIC):
    files = [f'{RAW}/RS_{MONTH}.jsonl', f'{RAW}/RC_{MONTH}.jsonl']
    rows, title, seen, drop = [], {}, set(), collections.Counter()
    with Pool(4) as pool, open(f'{OUT}원본_레딧_{MONTH}.jsonl', 'w') as keep:
        for f in files:
            with open(f, 'rb') as src:
                for got in pool.imap(read, src, 500):
                    if not got or got[1]['key'] in seen:
                        continue
                    state, r = got
                    seen.add(r['key'])
                    if r['title'] and state == 'ok':
                        title[r['root']] = r['title']
                    drop[state] += 1
                    if state == 'ok':
                        keep.write(json.dumps({k: r[k] for k in ('key', 'sub', 'root', 'parent', 'at', 'likes', 'replies', 'bot', 'text')}, ensure_ascii=False) + '\n')
                        rows.append(r)
    everything = collections.Counter(r['sub'] for r in rows)

    # 제목을 못 받은 글타래(지난달에 시작했거나 글이 지워짐)는 주소에 들어 있는 제목 낱말을 쓴다
    memo = {}
    def about(r):
        if r['root'] not in memo:
            t = title.get(r['root']) or r['slug']
            memo[r['root']] = (t, *tag(t))
        return memo[r['root']]

    chosen = []
    for r in rows:
        t, a, b = about(r)
        r['issue'] = dict.fromkeys(a, '제목') | dict.fromkeys(r['tags'][0], '글')
        r['matrix'] = dict.fromkeys(b, '제목') | dict.fromkeys(r['tags'][1], '글')
        if not (r['issue'] or r['matrix']):
            drop['안건 단어 없음'] += 1
        elif r['private']:
            drop['성적·비하 표현이나 개인의 병·피해'] += 1
        else:
            chosen.append(r)
    chosen.sort(key=lambda r: (r['at'], r['key']))

    db = DB(FILE, ('c_reddit', f'Reddit 서브레딧 11곳의 사회 이슈 글과 댓글 ({MONTH})', 'https://huggingface.co/datasets/Binxk/pushshift-reddit (월별 아카이브)',
                   '아카이브에 글의 라이선스가 없고 레딧 약관을 지키라고 적혀 있음. 글의 저작권은 쓴 사람', '비상업 통계용으로만. 원문을 공개 레포에 올리지 말 것',
                   D.date.today().isoformat(), '글쓴이 신분을 판별하지 않음',
                   '글쓴이 이름·번호는 저장하지 않음. 같은 사람이 여러 글을 썼을 수 있음. 이슈는 단어로 찾음. 모은 뒤 지워졌다고 표시된 글은 뺌. 커뮤니티 이용자의 의견이며 전체 여론이 아님.'), NUMBER)
    db.c.executescript('''create table issues(issue text primary key,name text,question text,words text);
create table post_issues(post_id integer references posts,issue text references issues,basis text);
create table matrix_issues(issue text primary key,statement text,topic text,words text);
create table post_matrix_issues(post_id integer references posts,issue text references matrix_issues,basis text);
create table post_meta(post_id integer primary key references posts,community text,kind text,created_utc text,collected_utc text,likes integer,dislikes integer,replies integer,shares integer,bot_label integer,link_share integer,repeat_n integer,query text,stance_query text);
create table stance_queries(issue text,side text,query text);
create table searches(community text,issue text,query text,sort text,since text,until text,hits integer,got integer,new integer,at text,error text);
create table community_stats(community text,metric text,value real,date text,url text);''')
    db.c.executemany('insert into issues values(?,?,?,?)', [(a, b, c, e) for a, b, c, e, _ in I.L])
    db.c.executemany('insert into matrix_issues values(?,?,?,?)', [(k, v['statement'], v['topic'], v['pattern']) for k, v in MX.items()])
    old = {}   # 이미 준 글 번호는 다시 만들어도 그대로 쓰고, 새 글은 그 뒤 번호를 준다
    if os.path.exists(f'{OUT}원글번호_{FILE}.csv'):
        old = {r['key']: int(r['post_id']) for r in csv.DictReader(open(f'{OUT}원글번호_{FILE}.csv'))}
    top = max(old.values(), default=db.base)
    chosen.sort(key=lambda r: old.get(r['key'], 1e12))
    squash = lambda t: re.sub(r'\W', '', t.lower())
    same = collections.Counter(squash(r['text']) for r in chosen)
    texts = {r['key']: r['text'] for r in rows if not r['private']}
    thread, number = {}, {}
    with open(f'{OUT}원글번호_{FILE}.csv', 'w') as f:
        w = csv.writer(f)
        w.writerow(['post_id', 'key'])
        for r in chosen:
            if r['root'] not in thread:
                t, a, _ = about(r)
                thread[r['root']] = db.ctx('thread', t, None, ', '.join(I.KO[k] for k in a) or None, int(r['at'][:4]))
            text, n = r['text'], same[squash(r['text'])]
            cut = len(text) > 2500
            db.n = old.get(r['key'], top + 1) - 1
            top = max(top, db.n + 1)
            i = number[r['key']] = db.post(context_id=thread[r['root']], kind='comment' if r['parent'] else 'post', grp='미상', grp_basis='신분을 판별하지 않음', year=int(r['at'][:4]),
                                           text=text[:2500].rsplit(' ', 1)[0] if cut else text, truncated=int(cut), same_text_count=n)
            w.writerow([i, r['key']])
            db.c.executemany('insert into post_issues values(?,?,?)', [(i, k, b) for k, b in r['issue'].items()])
            db.c.executemany('insert into post_matrix_issues values(?,?,?)', [(i, k, b) for k, b in r['matrix'].items()])
            db.c.execute('insert into post_meta values(?,?,?,?,?,?,?,?,?,?,?,?,?,?)', (i, 'r/' + r['sub'], '댓글' if r['parent'] else '글', r['at'], r['day'], r['likes'], None, r['replies'], None, r['bot'], r['link'], n, None, None))
    for r in chosen:
        if r['parent']:
            up = texts.get(r['parent'])
            db.link(number[r['key']], 'replies_to', number.get(r['parent']), up[:500] if up else None, '아카이브의 윗글 번호')
    db.c.executemany('insert into community_stats values(?,?,?,?,?)', [('r/' + s, '한 달 동안 남아 있는 글과 댓글', n, MONTH, None) for s, n in everything.items()])
    db.c.executescript('''create index i_pi on post_issues(issue,post_id);create index i_pi2 on post_issues(post_id);
create index i_pm on post_matrix_issues(issue,post_id);create index i_pm2 on post_matrix_issues(post_id);
create view posts_issue_view as select p.*,c.title,m.community,m.created_utc,m.likes,m.link_share,m.bot_label,m.repeat_n,m.query,m.stance_query,i.issue,i.basis issue_basis from posts p join contexts c using(context_id) join post_meta m on m.post_id=p.id join post_issues i on i.post_id=p.id;''')
    db.close()

    os.makedirs(PUBLIC, exist_ok=True)
    people = [r for r in chosen if not r['bot']]
    keys = [r['key'] for r in chosen]
    random.SystemRandom().shuffle(keys)
    with open(f'{PUBLIC}/post-ids.txt.gz', 'wb') as f, gzip.GzipFile('', 'wb', 9, f, 0) as z:
        z.write(('\n'.join(keys) + '\n').encode())
    count = collections.Counter((r['sub'], s, k, b) for r in people for s, v in (('38', r['issue']), ('97', r['matrix'])) for k, b in v.items())
    with open(f'{PUBLIC}/posts_by_issue.csv', 'w') as f:
        w = csv.writer(f)
        w.writerow(['community', 'issue_set', 'issue', 'issue_name', 'word_in_text', 'word_in_thread_title_only', 'posts'])
        for s in SUBS:
            for which, names in (('38', I.KO), ('97', {k: v['statement'] for k, v in MX.items()})):
                for k, name in names.items():
                    a, b = count[s, which, k, '글'], count[s, which, k, '제목']
                    w.writerow(['r/' + s, which, k, name, a, b, a + b])
    with open(f'{PUBLIC}/communities.csv', 'w') as f:
        w = csv.writer(f)
        w.writerow(['community', 'month', 'posts_in_month', 'posts_with_issue_word'])
        mine = collections.Counter(r['sub'] for r in people)
        w.writerows(['r/' + s, MONTH, everything[s], mine[s]] for s in SUBS)
    print('읽음', len(seen), '상태', dict(drop), 'DB', len(chosen), '봇', len(chosen) - len(people))


if __name__ == '__main__':
    main(*sys.argv[1:5])
