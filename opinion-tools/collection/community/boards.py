# 공개해도 되는 게시판 5곳의 글과 댓글을 레포용 파일 하나로. python3 boards.py <data 폴더>
import sqlite3,csv,sys,os,re,json
O=os.environ.get('DB_OUT','full/');f=sys.argv[1].rstrip('/')+'/board-comments.db'
if os.path.exists(f):os.remove(f)
c=sqlite3.connect(f);c.executescript('''create table threads(thread_id integer primary key,source text,title text,url text,license text);
create table comments(id integer primary key,thread_id integer references threads,parent_id integer references comments,kind text check(kind in('post','comment','question','answer')),text text not null,posted_on text,likes integer,url text);
create table comment_issues(comment_id integer references comments,issue text,basis text check(basis in('text','thread_title','parent')));''')
NC='CC BY-NC-SA 3.0';SA='CC BY-SA 4.0';BA={'글':'text','제목':'thread_title','윗글':'parent'};n=t=0
for g,k,e,L in(('스택익스체인지_최근','stackexchange','Stack Exchange',SA),('카토크','cartalk','Car Talk',NC),('바이오로고스','biologos','BioLogos',NC),('피스풀사이언스','peaceful','Peaceful Science',NC),('쿼터투스리','qt3','Quarter to Three',NC)):
    a=sqlite3.connect(O+f'커뮤니티_{g}.db');url={int(r['post_id']):r['url'] for r in csv.DictReader(open(O+f'원글번호_커뮤니티_{g}.csv'))}
    RT={};
    for q in(f'raw/{k}.jsonl',f'raw/{k}_comments.jsonl'):
        if os.path.exists(q):
            for l in open(q):r=json.loads(l);RT[r['id']]=r['root']
    R=a.execute("select p.id,p.context_id,c.title,p.kind,p.text,substr(m.created_utc,1,10),m.likes,m.community from posts p join contexts c using(context_id) join post_meta m on m.post_id=p.id order by p.context_id,m.created_utc,p.id").fetchall();ID={};TH={}
    for r in R:n+=1;ID[r[0]]=n
    PA=dict(a.execute('select post_id,target_id from post_links where target_id is not null'))
    for i,x,ti,kd,tx,dt,lk,cm in R:
        if x not in TH:
            t+=1;TH[x]=t;ro=RT[url[i]];ro=ro if ro.startswith('http') else re.sub(r'/\d+$','',url[i]);c.execute('insert into threads values(?,?,?,?,?)',(t,e if k!='stackexchange' else 'Stack Exchange: '+cm.split('/')[1],ti,ro,L))
        c.execute('insert into comments values(?,?,?,?,?,?,?,?)',(ID[i],TH[x],ID.get(PA.get(i)),kd,tx,dt,lk,url[i]))
    for i,k2,b in a.execute('select post_id,issue,basis from post_issues'):c.execute('insert into comment_issues values(?,?,?)',(ID[i],k2,BA[b]))
c.execute('create index comments_thread on comments(thread_id)');c.execute('create index comment_issues_issue on comment_issues(issue)');c.commit();c.execute('vacuum')
print(n,t,c.execute('pragma integrity_check').fetchone(),c.execute('pragma foreign_key_check').fetchall()[:3],os.path.getsize(f)/1e6,'MB',c.execute("select source,count(*),sum(kind='comment'),sum(parent_id is not null) from comments join threads using(thread_id) group by 1").fetchall())
for p in(r'\S+@\S+\.\w+',r'https?://',r'\+?\d[\d ()-]{8,}\d',r'did:plc|npub1',r'(?<!\w)@(?!\[name)\w+'):print(p,[x for x, in c.execute('select text from comments') if re.search(p,x)][:0] or sum(bool(re.search(p,x)) for x, in c.execute('select text from comments')))
