# 본인이 찬반을 직접 고른 연구 자료 2개 → DB. python3 survey.py  (원자료 폴더: HM=하버마스 머신 parquet, DEB=DEBATE csv)
# 사람 번호와 나이·성별·정당 같은 개인 정보는 옮기지 않는다. 정당 비율은 전체를 합친 숫자만 community_stats에 적는다.
import os,re,sys,collections,csv
import pandas as pd
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','shared'))
from common import *;import issues as I
HM=os.environ.get('HM','/tmp/ts/hm/');DEB=os.environ.get('DEB','/tmp/ts/deb/')
EX='''create table issues(issue text primary key,name text,question text,words text);
create table post_issues(post_id integer references posts,issue text references issues,basis text);
create table post_meta(post_id integer primary key references posts,community text,kind text,created_utc text,collected_utc text,likes integer,dislikes integer,replies integer,shares integer,bot_label integer,link_share integer,repeat_n integer,query text,stance_query text);
create table community_stats(community text,metric text,value real,date text,url text);
create table post_quality(post_id integer,issue text,drop_reason text,p_related real,p_opinion real,usable integer,primary key(post_id,issue));
create table own_ratings(post_id integer references posts,statement text,rating text,rating_scale text);'''
one=lambda v:v[0] if hasattr(v,'__len__') and not isinstance(v,str) and len(v) else v
def mk(no,fn,name,url,lic,pub,note):
    d=DB(fn,('c_'+fn,name,url,lic,pub,'2026-12-31','글쓴이 신분을 판별하지 않음',note),no);d.c.executescript(EX)
    d.c.executemany('insert into issues values(?,?,?,?)',[(a,b,c,e) for a,b,c,e,_ in I.L]);return d
def add(d,com,ctx,q,text,kind,date,st,raw,scale,seen,drop,stat=None):
    t=clean(text,True)
    if len(t.split())<4:drop['4단어 미만']+=1;return
    if BAD.search(t) or I.PRIV.search(t):drop['표현·개인 이야기']+=1;return
    k=(q,re.sub(r'\W','',t.lower()))
    if k in seen:drop['복사 글']+=1;return
    seen.add(k)
    i=d.post(context_id=ctx,kind=kind,grp='미상',grp_basis='신분을 판별하지 않음',year=int(date[:4]),text=t[:2500],own_stance=st,own_stance_basis='본인이 고른 점수' if st else None,own_choice=raw)
    B={x:'질문' for x in I.tag(q)}
    for x in I.tag(t):B.setdefault(x,'글')
    for x,b in B.items():
        d.c.execute('insert into post_issues values(?,?,?)',(i,x,b));d.c.execute('insert into post_quality values(?,?,?,?,?,?)',(i,x,None if b=='질문' else '질문은 다른 안건',None,None,int(b=='질문' and st in('support','oppose'))))
    d.c.execute('insert into post_meta values(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(i,com,kind,date,'2026-12-31',None,None,None,None,0,0,1,None,None))
    if raw:d.c.execute('insert into own_ratings values(?,?,?,?)',(i,stat or q,raw,scale))
    return i
def hm():
    d=mk(81,'정책질문의견_영국시민','영국 시민이 정책 질문에 쓴 의견과 본인이 고른 찬반 (2023~2024 실험)','https://github.com/google-deepmind/habermas_machine','CC BY 4.0','가능 (출처 표시)','실험 참가자. 질문 문장이 말하는 쪽에 대한 찬반이며, 이슈 표의 질문과 방향이 다를 수 있음(own_ratings.statement 확인). 영국 질문이 많아 미국 여론으로 쓰지 말 것.')
    R=pd.read_parquet(HM+'hm_all_position_statement_ratings.parquet').sort_values('timestamp');S=pd.read_parquet(HM+'hm_all_round_survey_responses.parquet').sort_values('timestamp')
    ky=lambda z,p:z[p].map(one).astype(str)+'|'+z['question.id'].map(one).astype(str)
    A={}
    for k,a in zip(ky(R,'metadata.participant_id'),R['ratings.agreement'].map(one)):A.setdefault(k,a)  # 토론 전에 고른 첫 점수
    X={};seen=set();drop=collections.Counter()
    for k,t,p,q,s,ts in zip(ky(S,'opinion.metadata.participant_id'),S['opinion.text'],S['opinion.metadata.provenance'].map(one),S['question.text'].map(one),S['question.affirming_statement'].map(one),S['timestamp'].astype(str)):
        if p!='HUMAN_CITIZEN':drop['사람이 쓴 글이 아님']+=1;continue
        if 'No opinion was provided' in t:drop['의견 없음']+=1;continue
        if q not in X:X[q]=d.ctx('question',q,s,', '.join(I.KO[i] for i in I.tag(q)) or None,int(ts[:4]))
        a=A.get(k);a=None if a in(None,'MOCK') else a
        add(d,'영국 시민(실험 참가자)',X[q],q,t,'opinion',ts[:19],None if a is None else 'neutral' if a=='NEUTRAL' else 'oppose' if 'DISAGREE' in a else 'support',a,'STRONGLY_DISAGREE~STRONGLY_AGREE 7단계',seen,drop,s)
    print('뺌',dict(drop));d.close()
def deb():
    d=mk(82,'주제토론_미국성인','미국 성인이 주제 107개에 쓴 의견·짧은 글과 본인이 고른 찬반 (2025-03~08 실험)','https://huggingface.co/datasets/seantw/DEBATE_LLM','DEBATE 연구용 비상업 라이선스 v1.0 (수업·교육용 시연 가능, 논문 인용 필요)','조건부 (비상업, 라이선스 문서 첨부)','온라인 실험 참가자. 대화를 주고받은 글이라 짧은 답이 섞임. 원저자 요청: 참가자를 알아내려 하지 말 것.')
    E=pd.read_csv(DEB+'human_events.csv',keep_default_na=False,low_memory=False);com='미국 성인(실험 참가자)'
    s=E[E.field!=''].drop_duplicates(['participant_id','session_id','field'])
    for f in('politicalIdentity','politicalViews','gender','leaning'):
        for v,n in s[s.field==f].human_text.value_counts().items():
            if n>=5:d.c.execute('insert into community_stats values(?,?,?,?,?)',(com,f+':'+v,int(n),'2025','https://huggingface.co/datasets/seantw/DEBATE_LLM'))
    X={};seen=set();drop=collections.Counter();E['ord']=pd.to_numeric(E.event_order,errors='coerce').fillna(0)
    F=E[(E.event_type=='Initial Opinion')&(E.is_auto_submitted!='true')].drop_duplicates(['session_id','participant_id'],keep='last').set_index(['session_id','participant_id']).self_reported_opinion.to_dict()
    for r in E[E.event_type.isin(['Initial Opinion','Post Opinion','tweet','message_sent'])].sort_values(['session_id','ord']).itertuples():
        if r.is_auto_submitted=='true' and len(r.human_text.split())<8:drop['시간이 다 되어 자동 제출']+=1;continue
        if r.topic not in X:X[r.topic]=d.ctx('question',r.topic,None,', '.join(I.KO[i] for i in I.tag(r.topic)) or None,2025)
        op=r.event_type.endswith('Opinion');n=r.self_reported_opinion if op else F.get((r.session_id,r.participant_id),'')
        n=int(float(n)) if n!='' and not (op and r.is_auto_submitted=='true') else None  # 시간이 다 되어 자동으로 낸 점수는 기본값일 수 있어 뺌
        p=r.session_prefix[:8];add(d,com,X[r.topic],r.topic,r.human_text,{'Initial Opinion':'opinion','Post Opinion':'opinion_after','tweet':'post'}.get(r.event_type,'comment'),f'{p[:4]}-{p[4:6]}-{p[6:]}',None if n is None else None if not op and r.event_type=='message_sent' else 'support' if n>=4 else 'oppose' if n<=3 else None,str(n) if n is not None and op else None,'1(전혀 아니다)~6(확실히 그렇다)',seen,drop)
    print('뺌',dict(drop));d.close()
if __name__=='__main__':
    for f in(sys.argv[1:] or ['hm','deb']):{'hm':hm,'deb':deb}[f]()
