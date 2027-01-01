# 블루스카이 글마다 달린 댓글(내용 포함)을 받는다. 글쓴이 정보는 저장하지 않음. python3 replies.py count|get|test
import json,sys,os,time,threading,urllib.parse,concurrent.futures as F
md=sys.argv[1];sys.argv=['x'];from collect import get,iso,now
A='https://api.bsky.app/xrpc/app.bsky.feed.';cf='raw/bluesky_counts.json';of='raw/bluesky_replies.jsonl';df='raw/bluesky_replies_done.txt'
SKIP={'porn','sexual','nudity','graphic-media','!hide','!warn','!no-unauthenticated'};k=threading.Lock();last=[0.]
def slow(per=9.0):  # 5분에 3,000번 제한을 넘지 않게
    with k:
        t=max(last[0]+1/per,time.time());last[0]=t
    time.sleep(max(0,t-time.time()))
def cnt(j):
    slow();d=get(A+'getPosts?'+urllib.parse.urlencode([('uris',u) for u in j]));return {} if 'posts' not in d else {p['uri']:p.get('replyCount') or 0 for p in d['posts']}
def walk(n,root,q,out):
    for c in n.get('replies') or []:
        p=c.get('post')
        if not p or 'record' not in p:continue
        r=p['record'];al=p['author'];L={x.get('val') for x in (p.get('labels') or [])+(al.get('labels') or [])}
        if not L&SKIP:
            em=r.get('embed') or {};out.append({'id':p['uri'],'community':'Bluesky','kind':'답글','text':r.get('text') or '','link_title':(em.get('external') or {}).get('title') if em.get('external') else None,'parent':((r.get('reply') or {}).get('parent') or {}).get('uri'),'root_post':root,'created':r.get('createdAt'),'lang':(r.get('langs') or [None])[0],'likes':p.get('likeCount'),'replies':p.get('replyCount'),'shares':p.get('repostCount'),'bot':'bot' in L,'q':q,'query':None,'collected':iso(now())})
        walk(c,root,q,out)
def thr(x):
    u,q=x;slow();d=get(A+'getPostThread?'+urllib.parse.urlencode({'uri':u,'depth':20,'parentHeight':0}));o=[]
    if 'thread' not in d:return u,o,str(d)[:120]
    walk(d['thread'],u,q,o);return u,o,None
R=[json.loads(l) for l in open('raw/bluesky.jsonl')]
if md=='count':
    ids=[r['id'] for r in R];C={}
    with F.ThreadPoolExecutor(8) as e:
        for x in e.map(cnt,[ids[i:i+25] for i in range(0,len(ids),25)]):C.update(x)
    json.dump(C,open(cf,'w'));print('확인',len(ids),'남아 있는 글',len(C),'댓글 있는 글',sum(v>0 for v in C.values()),'댓글 수',sum(C.values()))
else:
    C=json.load(open(cf)) if os.path.exists(cf) else {r['id']:r['replies'] or 0 for r in R};done=set(open(df).read().split()) if os.path.exists(df) else set()
    J=[(r['id'],r['q']) for r in R if C.get(r['id'],0)>0 and r['id'] not in done]
    if md=='test':J=J[:20];of=df='/tmp/c/t_replies'
    print('받을 글',len(J),flush=True);n=b=0;t=time.time()
    with F.ThreadPoolExecutor(8) as e,open(of,'a') as w,open(df if md!='test' else '/dev/null','a') as g:
        for u,o,er in e.map(thr,J):
            b+=er is not None;n+=len(o);w.writelines(json.dumps(x,ensure_ascii=False)+'\n' for x in o)
            if er is None or 'NotFound' in er:g.write(u+'\n')
            if md=='test':print(C[u],len(o),er)
            if time.time()-t>60:t=time.time();w.flush();g.flush();print(n,b,flush=True)
    print('끝 댓글',n,'못 받음',b)
