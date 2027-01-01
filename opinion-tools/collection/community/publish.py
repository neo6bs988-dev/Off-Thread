# 공개용 묶음 만들기: python3 publish.py <opinion-db 폴더>
# 원문은 조건이 허락하는 '영국 시민 의견'만 넣고, 나머지 커뮤니티는 글 수만 낸다. 글, 원글 주소, 계정 번호, 검색으로 되찾을 수 있는 글 번호는 넣지 않는다
import sqlite3,csv,sys,os,glob,shutil
import issues as I
O=os.environ.get('DB_OUT','./out/');T=sys.argv[1].rstrip('/')+'/';S=T+'community-stats/';os.makedirs(S,exist_ok=True)
EN=dict(abortion='Abortion',guns='Gun control',immigration='Immigration and deportation',climate='Climate policy',nuclear='Nuclear power',death_penalty='Death penalty',healthcare='Health insurance',trans_rights='Transgender rights',same_sex_marriage='Same-sex marriage',drugs='Marijuana and drug policy',min_wage='Minimum wage',wealth_tax='Taxing the rich',ubi='Basic income',unions='Labor unions',housing='Housing and rent',tariffs='Tariffs',student_debt='Student debt and tuition',dei='Diversity policy and affirmative action',school_phones='Phones in schools',kids_social='Kids on social media',ai_school='AI in schools',ai_rules='AI regulation',surveillance='Surveillance and privacy',police='Police reform',vaccines='Vaccine mandates',voting='Election rules',gaza='Israel and Palestinians',ukraine='Aid to Ukraine',self_driving='Self-driving cars',cars_transit='Cars and public transit',books='Book bans',school_choice='School choice',free_speech='Free speech',religion='Religion and government',assisted_dying='Assisted dying',meat='Animal welfare and meat',gambling='Sports betting',remote_work='Remote work')
NM={'블루스카이':'Bluesky','해커뉴스_사회이슈':'Hacker News','노스트르':'Nostr','트루스소셜':'Truth Social','레미':'Lemmy','스택익스체인지_최근':'Stack Exchange','쿼터투스리':'Quarter to Three','카토크':'Car Talk','바이오로고스':'BioLogos','피스풀사이언스':'Peaceful Science'}
assert set(EN)==set(I.KO)
def w(n,h,R):
    with open(S+n,'w',newline='') as f:x=csv.writer(f,lineterminator='\n');x.writerow(h);x.writerows(R)
A=[];M=[];C=[]
for g,e in NM.items():
    c=sqlite3.connect(O+f'커뮤니티_{g}.db')
    D={(k,b):n for k,b,n in c.execute("select issue,basis,count(*) from post_issues group by 1,2")}
    y0=c.execute("select min(substr(created_utc,1,4)),max(substr(created_utc,1,4)) from post_meta").fetchone();C.append((e,c.execute('select count(*) from posts').fetchone()[0],*y0))
    for k in EN:
        a,b=D.get((k,'글'),0),D.get((k,'제목'),0);x=sum(D.get((k,q),0) for q in('검색어','찬반 검색어'));A.append((e,k,EN[k],a,b,x,a+b+x))
    M+=[(e,m,n) for m,n in c.execute("select substr(created_utc,1,7),count(*) from post_meta group by 1 order by 1")]
w('posts_by_issue.csv',['community','issue','issue_name','word_in_text','word_in_thread_title_only','search_hit_only','posts'],A)
w('posts_by_month.csv',['community','month','posts'],M)
w('communities.csv',['community','posts','first_year','last_year'],C)
f=T+'uk-policy-questions.db';open(f,'w').close()
# 필요한 표와 칸만 작은 파일로 옮긴다 (레포 용량을 아끼려고)
os.remove(f);c=sqlite3.connect(f);c.execute('attach ? as a',(O+'정책질문의견_영국시민.db',))
c.executescript('''create table source(name text,url text,license text,note text);
create table questions(question_id integer primary key,question text,statement text);
create table opinions(id integer primary key,question_id integer references questions,text text not null,own_choice text,own_stance text check(own_stance in('support','oppose','neutral') or own_stance is null));
insert into source values('Opinions by UK adults on policy questions, with the agreement each person chose','https://github.com/google-deepmind/habermas_machine','CC BY 4.0','own_choice and own_stance are agreement with questions.statement. Participants of a paid study in the UK, 2023.');
insert into questions select context_id-810000000,title,body from a.contexts;
insert into opinions select id-810000000,context_id-810000000,text,own_choice,own_stance from a.posts order by id;
create index opinions_question on opinions(question_id);''')
c.commit();c.execute('detach a');c.execute('vacuum');
N={r[0]:r[1] for r in C};US=sqlite3.connect(O+'주제토론_미국성인.db').execute('select count(*) from posts').fetchone()[0]
W=[('Bluesky','https://bsky.app','쓴 사람이 글을 지우면 우리도 지워야 한다. 레포 기록에 남으면 지킬 수 없다'),('Hacker News','https://news.ycombinator.com','댓글의 저작권은 쓴 사람에게 있다'),('Nostr','https://nostr.com','글의 저작권은 쓴 사람에게 있고, 다시 배포해도 된다는 표시가 없다'),('Truth Social','https://zenodo.org/records/22664795','연구자가 CC BY 4.0으로 공개한 자료지만, 플랫폼 약관이 수집을 제한해 글은 내지 않는다'),('Lemmy','https://lemmy.world','글의 저작권은 쓴 사람에게 있고, 다시 배포해도 된다는 표시가 없다'),('Stack Exchange','https://stackexchange.com','CC BY-SA 4.0. 글마다 원글 주소와 글쓴이를 적어야 하는데, 우리는 글쓴이를 저장하지 않는다')]+[(a,u,'CC BY-NC-SA 3.0. 출처 표시가 필요한데 글쓴이를 저장하지 않아 원문을 뺐다') for a,u in(('Car Talk','https://community.cartalk.com'),('BioLogos','https://discourse.biologos.org'),('Peaceful Science','https://discourse.peacefulscience.org'),('Quarter to Three','https://forum.quartertothree.com'))]
assert {a for a,_,_ in W}==set(N)
c.commit();MB=os.path.getsize(f)/1e6
open(T+'README.md','w').write(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'README_data.tpl')).read().replace('@ROWS@','\n'.join(f'| [{a}]({u}) | {N[a]:,} | 글 수만 | {r} |' for a,u,r in W)).replace('@NC@',str(len(W))).replace('@US@',f'{US:,}').replace('@MB@',f'{MB:.1f}'))
print([r[0] for r in c.execute("select name from sqlite_master where type='table'")],c.execute('pragma integrity_check').fetchone(),os.path.getsize(f)/1e6,'MB')
