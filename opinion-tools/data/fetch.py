"""글 번호를 읽어 커뮤니티 글과 댓글을 내 컴퓨터에 다시 받는다. 받은 파일은 local/에 생기고 깃에는 올라가지 않는다.

    python3 opinion-tools/data/fetch.py hackernews            # 글과 댓글 전체 (pip install pyarrow 필요)
    python3 opinion-tools/data/fetch.py hackernews --months 2026-08
    python3 opinion-tools/data/fetch.py bluesky --limit 500   # 앞에서 500개만 시험 삼아
    python3 opinion-tools/data/fetch.py nostr                 # pip install websocket-client 필요
    python3 opinion-tools/data/fetch.py lemmy

중간에 멈춰도 다시 실행하면 이어서 받는다. 쓴 사람이 지운 글은 받아지지 않는다.
받은 글의 권리는 쓴 사람에게 있다. 다시 배포하지 말 것.
"""
import argparse, datetime as D, gzip, json, os, re, sqlite3, sys, threading, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
for d in ('shared', 'community'):
    sys.path.insert(0, os.path.join(HERE, '..', 'collection', d))
import issues as I
from common import clean

SCHEMA = '''
create table if not exists threads(thread_id integer primary key,source text,title text,key text unique);
create table if not exists comments(id integer primary key,key text unique,thread_id integer,parent_key text,parent_id integer,kind text,text text not null,posted_on text,likes integer);
create table if not exists comment_issues(comment_id integer,issue text,basis text,primary key(comment_id,issue));
create table if not exists done(key text primary key);'''
HIDE = {'porn', 'sexual', 'nudity', 'graphic-media', '!hide', '!warn', '!no-unauthenticated'}


def tidy(t):
    """주소, 이메일, 전화번호, 계정 이름을 지운다."""
    t = re.sub(r'(?:nostr:)?\b(?:npub|nprofile|nevent|naddr|note)1[a-z0-9]{20,}', '[name]', t or '')
    t = re.sub(r'<pre>.*?</pre>', ' [코드] ', t, flags=re.S)
    t = re.sub(r'<a [^>]*>.*?</a>', ' [link] ', t, flags=re.S)
    t = re.sub(r'!?\[([^\]]*)\]\(https?:[^)]*\)', r'\1 [link]', t)
    t = re.sub(r'\b[\w-]+(?:\.[\w-]+)+/\S*(?:\.\.\.|…)?', '[link]', t)
    t = re.sub(r'\b[\w-]+(?:\.[\w-]+)*\.bsky\.social\b', '[name]', clean(t, True))
    return re.sub(r'@[\w-]+(?:\.[\w-]+)*(?:@[\w.-]+)?', '@[name]', t)


class Store:
    def __init__(self, name):
        os.makedirs(os.path.join(HERE, 'local'), exist_ok=True)
        self.path = os.path.join(HERE, 'local', name + '.db')
        self.db = sqlite3.connect(self.path)
        self.db.executescript(SCHEMA)
        self.done = {k for k, in self.db.execute('select key from done')}
        self.threads = dict(self.db.execute('select key,thread_id from threads'))

    def add(self, source, thread, title, key, parent, kind, text, day, likes=None):
        text = tidy(text)
        if not re.sub(r'\[\w+\]|\W', '', text):
            return
        if thread not in self.threads:
            self.threads[thread] = self.db.execute('insert into threads(source,title,key) values(?,?,?)', (source, clean(title), thread)).lastrowid
        new = self.db.execute('insert or ignore into comments(key,thread_id,parent_key,kind,text,posted_on,likes) values(?,?,?,?,?,?,?)',
                              (key, self.threads[thread], parent, kind, text, day, likes))
        if new.rowcount:
            found = dict.fromkeys(I.tag(title or ''), 'thread_title') | dict.fromkeys(I.tag(text), 'text')
            self.db.executemany('insert or ignore into comment_issues values(?,?,?)', [(new.lastrowid, k, b) for k, b in found.items()])

    def finish(self, keys=()):
        self.db.executemany('insert or ignore into done values(?)', [(k,) for k in keys])
        self.db.commit()

    def close(self):
        """윗글을 잇고, 안건 단어가 없는 댓글에는 윗글의 안건을 물려준다."""
        self.db.execute('update comments set parent_id=(select id from comments p where p.key=comments.parent_key) where parent_id is null and parent_key is not null')
        while self.db.execute('''insert into comment_issues select c.id,i.issue,'parent' from comments c join comment_issues i on i.comment_id=c.parent_id
                where not exists(select 1 from comment_issues x where x.comment_id=c.id)''').rowcount > 0:
            pass
        self.db.commit()
        n, linked = self.db.execute('select count(*),count(parent_id) from comments').fetchone()
        print(f'{self.path}: 글과 댓글 {n:,}개, 윗글이 이어진 것 {linked:,}개')


def ids(name):
    with gzip.open(os.path.join(HERE, 'post-ids', name + '.txt.gz'), 'rt') as f:
        return f.read().split()


LOCK, NEXT = threading.Lock(), [0.0]


def get(url, per_second=9):
    """한 주소의 JSON을 받는다. 서비스가 정한 속도를 넘지 않게 기다린다. 없는 글이면 None."""
    for attempt in range(4):
        with LOCK:
            at = max(NEXT[0] + 1 / per_second, time.time())
            NEXT[0] = at
        time.sleep(max(0, at - time.time()))
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'research-collector/1.0'}), timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (400, 403, 404, 410):
                return None
            time.sleep(20 if e.code == 429 else 3 * (attempt + 1))
        except OSError:
            time.sleep(3 * (attempt + 1))
    raise SystemExit('연결이 계속 실패합니다. 잠시 뒤 다시 실행하면 이어서 받습니다.')


def batches(items, n):
    return [items[i:i + n] for i in range(0, len(items), n)]


def bluesky(s, a):
    api = 'https://api.bsky.app/xrpc/app.bsky.feed.'
    todo = [u for u in ids('bluesky') if u not in s.done]
    todo = todo[:a.limit] if a.limit else todo

    def save(p):
        r, labels = p['record'], {x.get('val') for x in (p.get('labels') or []) + (p['author'].get('labels') or [])}
        if labels & HIDE:
            return
        up = r.get('reply') or {}
        s.add('Bluesky', (up.get('root') or {}).get('uri') or p['uri'], '', p['uri'], (up.get('parent') or {}).get('uri'),
              'comment' if up else 'post', r.get('text'), r.get('createdAt', '')[:10], p.get('likeCount'))

    def walk(node):
        for child in node.get('replies') or []:
            if 'record' in (child.get('post') or {}):
                save(child['post'])
            walk(child)

    def posts(uris):
        return uris, (get(api + 'getPosts?' + urllib.parse.urlencode([('uris', u) for u in uris])) or {}).get('posts', [])

    def thread(uri):
        return (get(api + 'getPostThread?' + urllib.parse.urlencode({'uri': uri, 'depth': 20, 'parentHeight': 0})) or {}).get('thread') or {}

    with ThreadPoolExecutor(8) as pool:
        for group in batches(batches(todo, 25), 40):   # 1,000개씩 받아 저장
            talked, seen = [], []
            for uris, found in pool.map(posts, group):
                seen += uris
                for p in found:
                    save(p)
                    if p.get('replyCount') and not a.no_replies:
                        talked.append(p['uri'])
            for node in pool.map(thread, talked):
                walk(node)
            s.finish(seen)
            print(f'{len(s.done) + len(seen):,}', end=' ', flush=True)
            s.done |= set(seen)


def hackernews(s, a):
    import subprocess
    import pyarrow.parquet as pq
    want, title = {int(x) for x in ids('hackernews')}, {}
    last = D.date(2026, 8, 1)
    months = a.months or [f'{y}-{m:02}' for y in (2025, 2026) for m in range(1, 13) if D.date(y, m, 1) <= last]
    for m in months:
        if m in s.done:
            continue
        path = os.path.join(HERE, 'local', m + '.parquet')
        subprocess.run(['curl', '-sfL', '--retry', '4', '-o', path, f'https://huggingface.co/datasets/open-index/hacker-news/resolve/main/data/{m[:4]}/{m}.parquet'], check=True)
        for b in pq.ParquetFile(path).iter_batches(50000, columns=['id', 'deleted', 'type', 'time', 'text', 'dead', 'parent', 'title']):
            for i, gone, kind, t, text, dead, up, name in zip(*[c.to_pylist() for c in b.columns]):
                if kind == 1:
                    title[i] = (i, name or '')
                elif up in title:
                    root = title[i] = title[up]
                    if i in want and text and not gone and not dead:
                        s.add('Hacker News', str(root[0]), root[1], str(i), None if up == root[0] else str(up), 'comment', text, str(t)[:10])
        os.remove(path)
        s.finish([m])
        print(m, flush=True)
    if a.months:
        return
    # 공개 사본이 없는 달의 댓글은 공식 API로 하나씩 받는다
    have = {int(k) for k, in s.db.execute('select key from comments')} | {int(k) for k in s.done if k.isdigit()}
    item = lambda i: get(f'https://hacker-news.firebaseio.com/v0/item/{i}.json', 50)
    with ThreadPoolExecutor(16) as pool:
        rest = sorted(i for i in want - have if i > LAST_COPIED)
        for i, x in zip(rest, pool.map(item, rest)):
            chain = x
            while chain and chain.get('parent'):
                chain = title.get(chain['parent']) or item(chain['parent'])
                if isinstance(chain, tuple):
                    break
                if chain and chain.get('type') == 'story':
                    title[chain['id']] = (chain['id'], chain.get('title', ''))
            if x and x.get('text') and not x.get('dead') and chain:
                root = chain if isinstance(chain, tuple) else (chain['id'], chain.get('title', ''))
                title[i] = root
                s.add('Hacker News', str(root[0]), root[1], str(i), None if x['parent'] == root[0] else str(x['parent']), 'comment', x['text'], D.datetime.fromtimestamp(x['time'], D.timezone.utc).strftime('%Y-%m-%d'))
    s.finish(map(str, rest))


LAST_COPIED = 49395218  # 공개 사본에 들어 있는 마지막 댓글 번호


def nostr(s, a):
    """검색 서버는 번호로 글을 주지 않는다. 모을 때 쓴 검색어로 다시 찾아 목록에 있는 글만 남긴다."""
    import websocket

    def connect(url):
        for attempt in range(12):   # 공개 서버는 바쁠 때 503을 준다
            try:
                return websocket.create_connection(url, timeout=30)
            except Exception as e:
                error = e
                time.sleep(4 + 2 * attempt)
        raise SystemExit(f'{url}에 연결하지 못했습니다: {error}')

    def ask(ws, f):
        ws.send(json.dumps(['REQ', 'x', f]))
        out = []
        while True:
            m = json.loads(ws.recv())
            if m[0] == 'EVENT':
                out.append(m[2])
            elif m[0] in ('EOSE', 'CLOSED'):
                if m[0] == 'EOSE':
                    ws.send(json.dumps(['CLOSE', 'x']))
                return out

    def save(e):
        tags = [t for t in e['tags'] if len(t) > 1 and t[0] == 'e' and t[3:4] != ['mention']]
        up = next((t[1] for t in tags if 'reply' in t[3:4]), tags[-1][1] if tags else None)
        root = next((t[1] for t in tags if 'root' in t[3:4]), tags[0][1] if tags else e['id'])
        day = D.datetime.fromtimestamp(e['created_at'], D.timezone.utc).strftime('%Y-%m-%d')
        s.add('Nostr', root, '', e['id'], up, 'comment' if up else 'post', e['content'][:6000], day)

    want, quarter = set(ids('nostr')), 365 * 86400 // 4
    end = int(D.datetime(2026, 12, 31, 12, tzinfo=D.timezone.utc).timestamp())
    jobs = [(q, end - (i + 1) * quarter, end - i * quarter) for q in dict.fromkeys(q.replace('"', '') for v in I.QS.values() for q in v) for i in range(8)]
    jobs = [j for j in jobs if str(j) not in s.done]
    ws = connect('wss://search.nos.today')
    for n, job in enumerate(jobs[:a.limit] if a.limit else jobs):
        q, since, until = job
        try:
            found = ask(ws, {'kinds': [1], 'search': q, 'since': since, 'until': until, 'limit': 500})
        except Exception:
            ws = connect('wss://search.nos.today')
            continue   # 다시 실행하면 이 검색을 다시 한다
        for e in found:
            if e['id'] in want:
                save(e)
        s.finish([str(job)])
        time.sleep(.4)
        if n % 50 == 0:
            print(f'{n}/{len(jobs)}', end=' ', flush=True)
    if a.no_replies:
        return
    # 달린 댓글은 다른 공개 서버에서 받는다. 이 서버는 오래된 글을 지우므로 최근 몇 달 것만 나온다
    ws = connect(a.relay)
    level = [k for k, in s.db.execute("select key from comments where posted_on>='2026-06-01'")]
    for group in batches(level, 50):
        try:
            for e in ask(ws, {'kinds': [1], '#e': group, 'limit': 500}):
                save(e)
        except Exception:
            ws = connect(a.relay)
        s.finish()
        time.sleep(.3)


def lemmy(s, a):
    # lemmy.world의 robots.txt가 정한 60초 간격을 지킨다. 글타래 하나에 2분쯤 걸린다
    todo = [i for i in ids('lemmy') if i not in s.done]
    for i in todo[:a.limit] if a.limit else todo:
        post = get(f'https://lemmy.world/api/v3/post?id={i}', 1 / 60)
        page = get(f'https://lemmy.world/api/v3/comment/list?post_id={i}&type_=All&sort=New&max_depth=8&limit=300', 1 / 60)
        if post:
            name = post['post_view']['post']['name']
            for x in (page or {}).get('comments', []):
                m = x['comment']
                up = m['path'].split('.')[-2]
                if not m.get('deleted') and not m.get('removed'):
                    s.add('Lemmy', i, name, str(m['id']), None if up == '0' else up, 'comment', m['content'], m['published'][:10], x['counts']['upvotes'])
        s.finish([i])


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('source', choices=['bluesky', 'hackernews', 'nostr', 'lemmy'])
    p.add_argument('--limit', type=int, help='앞에서 몇 개만 (블루스카이, 노스트르, 레미)')
    p.add_argument('--months', nargs='+', help='해커뉴스에서 받을 달. 예: 2026-08')
    p.add_argument('--no-replies', action='store_true', help='글에 새로 달린 댓글은 받지 않음 (블루스카이, 노스트르)')
    p.add_argument('--relay', default='wss://relay.damus.io', help='노스트르 공개 서버')
    args = p.parse_args()
    store = Store(args.source)
    globals()[args.source](store, args)
    store.close()
