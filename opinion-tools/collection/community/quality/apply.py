# 판정 점수를 DB에 적고 안건×커뮤니티 표를 만든다. usable: 1=쓸 수 있음, 0=빼는 편이 나음, 빈칸=아직 판정하지 않음
import json,re,glob,sqlite3,csv,collections,numpy as np
from sklearn.linear_model import LogisticRegression as LR
import issues as I
O='/tmp/c/out/';S=json.load(open('sample.json'));F={};L={}
for k in(0,1):F.update({int(a):b[0] for a,b in json.load(open(f't5_{k}.json')).items()})
for f in('lab1.txt','lab2.txt','lab3.txt'):L.update({int(re.match(r'\d+',x)[0]):x[-1] for x in open(f).read().split()})
lg=lambda x:np.log((np.asarray(x)+1e-3)/(1-np.asarray(x)+1e-3)).reshape(-1,1)
ix=sorted(L);m=LR().fit(lg([F[i] for i in ix]),[L[i]!='x' for i in ix]);CUT=.65
P=collections.defaultdict(list)
for f in glob.glob('done*.jsonl')+glob.glob('sc_*.jsonl'):
    for l in open(f):x=json.loads(l);P[x[0]].append((x[1],x[2],x[3]))
T=[]
for f in sorted(glob.glob(O+'커뮤니티_*.db')):
    g=f.split('커뮤니티_')[1][:-3];c=sqlite3.connect(f);c.execute('update post_quality set p_related=null,usable=null');c.execute('update post_quality set usable=0 where drop_reason is not null')
    if P[g]:
        q=m.predict_proba(lg([x[2] for x in P[g]]))[:,1]
        c.executemany('update post_quality set p_related=?,usable=? where post_id=? and issue=? and drop_reason is null',[(round(float(a),3),int(a>=CUT),x[0],x[1]) for a,x in zip(q,P[g])])
    c.executescript('''drop view if exists posts_usable_view;create view posts_usable_view as select v.*,q.p_related from posts_issue_view v join post_quality q on q.post_id=v.id and q.issue=v.issue where q.usable=1;''')
    for r in c.execute("select issue,count(*),sum(drop_reason is null),sum(p_related is not null),sum(usable=1) from post_quality group by 1"):
        k,a,b,n,u=r;u=u or 0;T.append((I.KO[k],k,g,a,b,n,u,round(b*u/n) if n else ''))
    c.commit();c.close()
w=csv.writer(open(O+'안건별_쓸수있는글수.csv','w',encoding='utf-8-sig'));w.writerow(['안건','안건코드','커뮤니티','단어로 찾은 글','규칙을 통과한 글','모델이 판정한 글','쓸 수 있는 글','전부 판정하면 예상되는 글']);w.writerows(sorted(T,key=lambda r:(r[1],r[2])))
G=collections.defaultdict(lambda:[0]*5)
for r in T:
    for i in range(5):G[r[2]][i]+=r[3+i] or 0
for g,v in G.items():print(g,v)
D=collections.defaultdict(dict)
for r in T:D[r[1]][r[2]]=r[6]
K=['블루스카이','해커뉴스_사회이슈','노스트르','트루스소셜']
for k,v in sorted(D.items(),key=lambda z:sum(z[1].get(g,0)>=100 for g in K)):print(k,[v.get(g,0) for g in K])
