"""모은 글을 공유 폴더용 DB와 공개용 집계로 만드는 공통 코드. 레딧과 Marginal Revolution이 함께 쓴다.

- DB에는 원문이 있으니 공개 레포에 올리지 않는다.
- 공개 폴더에는 post-ids.txt.gz(순서를 섞은 글 번호)와 글 수 표만 쓴다.
"""
import collections, csv, datetime as D, gzip, json, os, random, re, sqlite3, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'shared')]
import issues as I
from common import BAD, DB, OUT, clean

# 안건 행렬의 안건 97개(issues.json). 환경 변수로 경로를 준다. 없으면 38개만 붙인다
MX = json.load(open(os.environ['MATRIX_ISSUES'])) if os.environ.get('MATRIX_ISSUES') else {}
MRX = {k: re.compile(v['pattern'], re.I) for k, v in MX.items()}


def tidy(t):
    t = re.sub(r'!?\[([^\]]*)\]\(https?:[^)]*\)', r'\1 [link]', t or '')
    t = re.sub(r'\b[\w-]+(?:\.[\w-]+)+/\S*(?:\.\.\.|…)?', '[link]', t)
    t = re.sub(r'(?<!\w)/?u/[\w-]{3,}', '[name]', t)
    return clean(re.sub(r'@[\w-]+(?:\.[\w-]+)*(?:@[\w.-]+)?', '@[name]', t), True)


def tag(t):
    return I.tag(t), [k for k, x in MRX.items() if x.search(t)]


def finish(out, raw):
    """정리한 글 out에 본문을 넣고 안건 단어를 찾는다."""
    text = tidy(raw)
    out['text'] = (out['title'] + '. ' + text).strip() if out['title'] else text
    if not re.sub(r'\[\w+\]|\W', '', out['text']):
        return 'empty', out
    out['link'] = int('[link]' in text or out['link'])
    out['tags'] = tag(out['text'])
    out['private'] = bool(BAD.search(out['text']) or I.PRIV.search(out['text']))
    return 'ok', out


def save(rows, title, drop, file, number, source, period, subs, public):
    """rows: finish()가 'ok'로 돌려준 글. title: 글타래 번호 → 제목."""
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

    db = DB(file, source, number)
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
    if os.path.exists(f'{OUT}원글번호_{file}.csv'):
        old = {r['key']: int(r['post_id']) for r in csv.DictReader(open(f'{OUT}원글번호_{file}.csv'))}
    top = max(old.values(), default=db.base)
    chosen.sort(key=lambda r: old.get(r['key'], 1e12))
    squash = lambda t: re.sub(r'\W', '', t.lower())
    same = collections.Counter(squash(r['text']) for r in chosen)
    texts = {r['key']: r['text'] for r in rows if not r['private']}
    thread, made = {}, {}
    with open(f'{OUT}원글번호_{file}.csv', 'w') as f:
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
            i = made[r['key']] = db.post(context_id=thread[r['root']], kind='comment' if r['parent'] else 'post', grp='미상', grp_basis='신분을 판별하지 않음', year=int(r['at'][:4]),
                                           text=text[:2500].rsplit(' ', 1)[0] if cut else text, truncated=int(cut), same_text_count=n)
            w.writerow([i, r['key']])
            db.c.executemany('insert into post_issues values(?,?,?)', [(i, k, b) for k, b in r['issue'].items()])
            db.c.executemany('insert into post_matrix_issues values(?,?,?)', [(i, k, b) for k, b in r['matrix'].items()])
            db.c.execute('insert into post_meta values(?,?,?,?,?,?,?,?,?,?,?,?,?,?)', (i, r['sub'], '댓글' if r['parent'] else '글', r['at'], r['day'], r['likes'], r.get('dislikes'), r['replies'], None, r['bot'], r['link'], n, None, None))
    for r in chosen:
        if r['parent']:
            up = texts.get(r['parent'])
            db.link(made[r['key']], 'replies_to', made.get(r['parent']), up[:500] if up else None, '아카이브의 윗글 번호')
    db.c.executemany('insert into community_stats values(?,?,?,?,?)', [(s, '기간 안에 남아 있는 글과 댓글', n, period, None) for s, n in everything.items()])
    db.c.executescript('''create index i_pi on post_issues(issue,post_id);create index i_pi2 on post_issues(post_id);
create index i_pm on post_matrix_issues(issue,post_id);create index i_pm2 on post_matrix_issues(post_id);
create view posts_issue_view as select p.*,c.title,m.community,m.created_utc,m.likes,m.link_share,m.bot_label,m.repeat_n,m.query,m.stance_query,i.issue,i.basis issue_basis from posts p join contexts c using(context_id) join post_meta m on m.post_id=p.id join post_issues i on i.post_id=p.id;''')
    db.close()

    os.makedirs(public, exist_ok=True)
    people = [r for r in chosen if not r['bot']]
    keys = [r['key'] for r in chosen]
    random.SystemRandom().shuffle(keys)
    with open(f'{public}/post-ids.txt.gz', 'wb') as f, gzip.GzipFile('', 'wb', 9, f, 0) as z:
        z.write(('\n'.join(keys) + '\n').encode())
    count = collections.Counter((r['sub'], s, k, b) for r in people for s, v in (('38', r['issue']), ('97', r['matrix'])) for k, b in v.items())
    with open(f'{public}/posts_by_issue.csv', 'w') as f:
        w = csv.writer(f)
        w.writerow(['community', 'issue_set', 'issue', 'issue_name', 'word_in_text', 'word_in_thread_title_only', 'posts'])
        for s in subs:
            for which, names in (('38', I.KO), ('97', {k: v['statement'] for k, v in MX.items()})):
                for k, name in names.items():
                    a, b = count[s, which, k, '글'], count[s, which, k, '제목']
                    w.writerow([s, which, k, name, a, b, a + b])
    with open(f'{public}/communities.csv', 'w') as f:
        w = csv.writer(f)
        w.writerow(['community', 'period', 'posts_in_period', 'posts_with_issue_word'])
        mine = collections.Counter(r['sub'] for r in people)
        w.writerows([s, period, everything[s], mine[s]] for s in subs)
    print('읽음', sum(drop.values()) - drop['안건 단어 없음'] - drop['성적·비하 표현이나 개인의 병·피해'], '상태', dict(drop), 'DB', len(chosen), '봇', len(chosen) - len(people))


LOCAL_SCHEMA = '''
create table threads(thread_id integer primary key,source text,title text,key text unique);
create table comments(id integer primary key,key text unique,thread_id integer,parent_key text,parent_id integer,kind text,text text not null,posted_on text,likes integer);
create table comment_issues(comment_id integer,issue text,basis text,primary key(comment_id,issue));'''


def write_local(path, rows, title):
    """data/*/fetch.py가 다시 받은 글을 내 컴퓨터용 DB로 쓴다."""
    db = sqlite3.connect(path)
    db.executescript(LOCAL_SCHEMA)
    thread = {}
    for r in rows:
        if r['root'] not in thread:
            t = title.get(r['root']) or r['slug']
            thread[r['root']] = (db.execute('insert into threads(source,title,key) values(?,?,?)', (r['sub'], t, r['root'])).lastrowid, I.tag(t))
        number, about = thread[r['root']]
        new = db.execute('insert into comments(key,thread_id,parent_key,kind,text,posted_on,likes) values(?,?,?,?,?,?,?)',
                         (r['key'], number, r['parent'], 'comment' if r['parent'] else 'post', r['text'], r['at'][:10], r['likes'])).lastrowid
        found = dict.fromkeys(about, 'thread_title') | dict.fromkeys(r['tags'][0], 'text')
        db.executemany('insert into comment_issues values(?,?,?)', [(new, k, b) for k, b in found.items()])
    db.execute('update comments set parent_id=(select id from comments p where p.key=comments.parent_key) where parent_key is not null')
    db.commit()
