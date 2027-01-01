# 판정할 글 고르기: 본문에 안건 단어가 있는 글에서 복사 글, 링크 모음, 구인 광고를 규칙으로 먼저 빼고, 안건×커뮤니티마다 무작위로 CAP개까지
import os,sqlite3,glob,re,random,json,collections,sys
from snip import snip
CAP=int(sys.argv[1]) if len(sys.argv)>1 else 300;random.seed(7);O=os.environ.get('DB_OUT','/tmp/c/out/')
AD=re.compile(r"\b(?:now hiring|we(?:'re| are) hiring|apply (?:here|now)|job offer|per hour|usd/hr|/hr\b|full[- ]time role|employees needed)\b",re.I)
def key(t):
    w=re.sub(r'\[\w+\]|[^a-z ]',' ',t.lower()).split()
    return ' '.join(w if t.lstrip()[:1] in '>"“*' else w[:12])  # 남의 글을 따온 말로 시작하면 앞부분이 같아도 다른 글이라 전체를 견줌
out=[];stat=collections.Counter()
for f in sorted(glob.glob(O+'커뮤니티_*.db')):
    g=f.split('커뮤니티_')[1][:-3];c=sqlite3.connect(f);c.executescript('drop table if exists post_quality;create table post_quality(post_id integer,issue text,drop_reason text,p_related real,usable integer,primary key(post_id,issue));')
    first={};rows=c.execute("select i.post_id,i.issue,i.basis,p.text,c.title,m.stance_query from post_issues i join posts p on p.id=i.post_id join contexts c using(context_id) join post_meta m on m.post_id=i.post_id order by i.post_id").fetchall();B=collections.defaultdict(list);Q=[]
    for i,k,b,t,ti,sq in rows:
        kk=key(t);r=None
        if len(kk)>=30 and first.setdefault(kk,i)!=i:r='복사 글'
        elif t.count('[link]')>=4 and t.count('[link]')*25>len(t.split()):r='링크 모음'
        elif AD.search(t) and k in('remote_work','min_wage','ai_school','kids_social','self_driving'):r='광고'
        elif len(re.sub(r'\[\w+\]|#\w+|https?\S+','',t).split())<5:r='너무 짧음'
        elif b=='제목':r='본문에 안건 단어 없음'
        elif sq is not None:r='찬반 검색어로 받음'
        stat[g,r or '판정 대상']+=1;Q.append((i,k,r))
        if not r:B[k].append((g,i,k,snip(t,k,b,ti)))
    c.executemany('insert into post_quality(post_id,issue,drop_reason) values(?,?,?)',Q);c.commit();c.close()
    for k,l in B.items():out+=random.sample(l,CAP) if len(l)>CAP else l
DONE={(x[0],x[1],x[2]) for f in glob.glob('done*.jsonl') for x in map(json.loads,open(f))}
out=[x for x in out if (x[0],x[1],x[2]) not in DONE]
random.shuffle(out);json.dump(out,open('cand.json','w'),ensure_ascii=False);print(len(out))
for k,v in sorted(stat.items(),key=str):print(*k,v)
