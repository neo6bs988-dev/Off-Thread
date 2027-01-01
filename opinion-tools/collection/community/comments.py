# 지금 있는 DB에 댓글을 이어서 더한다. 이미 있는 글과 번호는 바꾸지 않는다. python3 comments.py bluesky|hackernews|lemmy|stackexchange|qt3|cartalk|biologos|peaceful|nostr
# 댓글은 안건 단어가 없어도, 짧아도 넣는다. 안건은 본문에서 찾고(basis='글'), 없으면 윗글의 안건을 물려받는다(basis='윗글')
import json,sys,re,os,csv,glob,shutil,sqlite3,hashlib,collections,html
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','shared'))
from common import clean,BAD,PC;import issues as I
N=sys.argv[1];SRC=os.environ.get('SRC','ship/');O=os.environ.get('DB_OUT','full/');os.makedirs(O,exist_ok=True)
FN={'bluesky':'블루스카이','lemmy':'레미','stackexchange':'스택익스체인지_최근','hackernews':'해커뉴스_사회이슈','qt3':'쿼터투스리','cartalk':'카토크','biologos':'바이오로고스','peaceful':'피스풀사이언스','nostr':'노스트르'}[N]
FS={'bluesky':['raw/bluesky.jsonl','raw/bluesky_replies.jsonl'],'hackernews':['raw/hackernews.jsonl',*sorted(glob.glob('hnold/*.jsonl')),*sorted(glob.glob('hntext/*.jsonl')),*sorted(glob.glob('hnrep/*.jsonl'))],'stackexchange':['raw/stackexchange.jsonl','raw/stackexchange_comments.jsonl'],'nostr':['raw/nostr.jsonl','raw/nostr_replies.jsonl']}.get(N,[f'raw/{N}.jsonl'])
NEW={'bluesky':FS[-1],'nostr':FS[-1]}.get(N)  # 이 두 곳은 검색에서 빠진 옛 글이 아니라 새로 받은 댓글만 더한다
p=O+f'커뮤니티_{FN}.db';u=f'원글번호_커뮤니티_{FN}.csv';shutil.copy(SRC+f'커뮤니티_{FN}.db',p);c=sqlite3.connect(p);c.execute('pragma journal_mode=off');c.execute('pragma synchronous=off')
OLD={r['url']:int(r['post_id']) for r in csv.DictReader(open(SRC+u))};n=max(OLD.values());sid=c.execute('select source_id from sources').fetchone()[0];cn=c.execute('select max(context_id) from contexts').fetchone()[0]
CX=dict(c.execute('select id,context_id from posts'));IS=collections.defaultdict(list);POS=dict(c.execute('select context_id,max(position) from posts group by 1'));TT=dict(c.execute('select context_id,title from contexts'));UI={x for x,in c.execute('select uid from posts')}
for a,b in c.execute('select post_id,issue from post_issues'):IS[a].append(b)
def cl(t):
    t=re.sub(r'(?:nostr:)?\b(?:npub|nprofile|nevent|naddr|note)1[a-z0-9]{20,}','[name]',t or '');t=re.sub(r'<pre>.*?</pre>',' [코드] ',t,flags=re.S);t=re.sub(r'<a [^>]*>.*?</a>',' [link] ',t,flags=re.S);t=re.sub(r'!?\[([^\]]*)\]\(https?:[^)]*\)',r'\1 [link]',t)
    t=re.sub(r'\b[\w-]+(?:\.[\w-]+)+/\S*(?:\.\.\.|…)?','[link]',t);t=clean(t,True);return re.sub(r'@[\w-]+(?:\.[\w-]+)*(?:@[\w.-]+)?','@[name]',re.sub(r'\b[\w-]+(?:\.[\w-]+)*\.bsky\.social\b','[name]',t))
M=dict(OLD);RC={};R=[];S=set();drop=collections.Counter();PT={}
for f in FS:
    for l in open(f):
        r=json.loads(l);k=r['id']
        if k in S:continue
        S.add(k)
        if k in OLD:
            M[r.get('num') or k]=OLD[k]
            if r.get('root'):RC.setdefault(r['root'],CX[OLD[k]])
            continue
        if NEW and f!=NEW:continue
        t=cl(r['text'])
        if not re.sub(r'\[\w+\]|\W','',t):drop['글자 없음(링크나 그림만)']+=1;continue
        if BAD.search(t) or BAD.search(r.get('title') or ''):drop['성적·비하 표현']+=1;continue
        if I.PRIV.search(t):drop['개인의 병·피해 이야기']+=1;continue
        R.append((r,t))
# 윗글이 먼저 오도록 시각 순서로 넣는다
R.sort(key=lambda z:z[0]['created']);CNT=collections.Counter(re.sub(r'\W','',t.lower()) for _,t in R);NM={}
for r,_ in R:n+=1;M[r['id']]=n;M[r.get('num') or r['id']]=n;NM[r['id']]=n
U=csv.writer(open(O+u,'w'));U.writerow(['post_id','url']);U.writerows((i,x) for x,i in OLD.items());ST=collections.Counter()
for r,t in R:
    i=NM[r['id']];pa=r.get('parent');pi=M.get(pa) if pa else None;rt=r.get('root');y=int(r['created'][:4])
    if r['created'][:10]>r['collected'][:10]:r['created']=r['collected'];y=int(r['created'][:4])
    if N in('bluesky','nostr'):x=CX.get(pi) or CX.get(M.get(r['root_post']))
    else:
        x=RC.get(rt)
        if not x:cn+=1;x=RC[rt]=cn;ti=clean(r['title']);TT[x]=ti;c.execute('insert into contexts values(?,?,?,?,?,?,?,?,?,?)',(x,sid,'question' if N=='stackexchange' else 'thread',ti,None,', '.join(I.KO[k] for k in I.tag(r['title'])) or None,y,None,None,None));ST['새 글타래']+=1
    CX[i]=x;POS[x]=POS.get(x,0)+1;h=hashlib.sha1(f"{sid}|{i}|{t}".encode()).hexdigest()[:16]
    while h in UI:h=hashlib.sha1((h+'+').encode()).hexdigest()[:16]
    UI.add(h);z,tr=(t,0) if len(t)<=2500 else (t[:2500].rsplit(' ',1)[0],1);rn=CNT[re.sub(r'\W','',t.lower())]
    k=dict(id=i,uid=h,position=POS[x],source_id=sid,context_id=x,kind={'질문':'question','답변':'answer','새 글':'post','인용':'quote_post'}.get(r['kind'],'comment'),grp='미상',grp_basis='신분을 판별하지 않음',year=y,lang=r.get('lang') or 'en',text=z,truncated=tr,same_text_count=rn)
    c.execute('insert into posts values('+','.join('?'*len(PC))+')',[k.get(q) for q in PC]);U.writerow([i,r['id']])
    B={q:'제목' for q in I.tag(r.get('title') or '')}
    for q in I.tag(t):B.setdefault(q,'글')
    for q in (IS[pi] if pi else IS.get(M.get(r.get('root_post')),[])):B.setdefault(q,'윗글')
    for q,b in B.items():c.execute('insert into post_issues values(?,?,?)',(i,q,b));IS[i].append(q)
    ST['안건 있음' if B else '안건 없음']+=1
    c.execute('insert into post_meta values(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(i,r['community'],r['kind'],r['created'][:19]+'Z',r['collected'],r.get('likes'),r.get('dislikes'),r.get('replies'),r.get('shares'),int(bool(r.get('bot'))),int(bool(r.get('link_title')) or '[link]' in t),rn,'달린 댓글',None))
    if pa:c.execute('insert into post_links values(?,?,?,?,?)',(i,'replies_to',pi,None,'API의 윗글 번호'));ST['윗글 연결' if pi else '윗글 없음(지워졌거나 뺀 글)']+=1
# 전에는 윗글이 없던 댓글도, 윗글이 새로 들어왔으면 이어 준다
if N!='bluesky':
    P={}
    for f in FS:
        for l in open(f):
            r=json.loads(l)
            if r['id'] in OLD and r.get('parent') in M:P[OLD[r['id']]]=M[r['parent']]
    Z=[(P[a],a) for a,in c.execute('select post_id from post_links where target_id is null') if a in P];c.execute('create temp table z(t integer,a integer primary key)');c.executemany('insert or ignore into z values(?,?)',Z);c.execute('update post_links set target_id=(select t from z where a=post_id) where target_id is null and post_id in(select a from z)');ST['옛 댓글 새로 이음']=len(Z)
c.commit();c.execute('vacuum');print(FN,'전',len(OLD),'더함',len(R),'뺌',dict(drop),dict(ST),round(os.path.getsize(p)/1e6,1),'MB',c.execute('pragma integrity_check').fetchone()[0],flush=True)
