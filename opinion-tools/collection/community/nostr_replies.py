# 노스트르: 이미 모은 글에 달린 댓글을 공개 서버에서 받는다. 글쓴이 공개키는 저장하지 않음. python3 nostr_replies.py [묶음 수]
import json,sys,os,time,csv,datetime as D,websocket
from urllib.parse import urlparse
p=urlparse(os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or '')
def con1():return websocket.create_connection('wss://relay.damus.io',timeout=30,http_proxy_host=p.hostname,http_proxy_port=p.port,proxy_type='http' if p.hostname else None,http_proxy_auth=(p.username,p.password) if p.username else None,sslopt={'ca_certs':os.path.expanduser('~/.ccr/ca-bundle.crt')} if p.hostname else {})
def con():  # 서버가 바쁘면 503을 주므로 잠깐씩 쉬며 다시 건다
    for a in range(60):
        try:return con1()
        except Exception as e:time.sleep(min(60,5+5*a));er=e
    raise er
def ask(ws,f):
    ws.send(json.dumps(['REQ','x',f]));o=[]
    while 1:
        m=json.loads(ws.recv())
        if m[0]=='EVENT':o.append(m[2])
        elif m[0]=='EOSE':ws.send(json.dumps(['CLOSE','x']));return o
        elif m[0]=='CLOSED':raise RuntimeError(str(m))
IDS=[r['url'][6:] for r in csv.DictReader(open('ship/원글번호_커뮤니티_노스트르.csv'))];B=50;of='raw/nostr_replies.jsonl';df='raw/nostr_replies_done.json';st=json.load(open(df)) if os.path.exists(df) else 0
seen=set(IDS);n=0;front=[IDS[i:i+B] for i in range(0,len(IDS),B)];mx=int(sys.argv[1]) if len(sys.argv)>1 else 10**9;ws=con();bad=0
if os.path.exists(of):seen|={json.loads(l)['num'] for l in open(of)}
with open(of,'a') as w:
    for j,g in enumerate(front):
        if j<st:continue
        if j>=st+mx:break
        lv=g;S=set(g)
        for depth in range(6):  # 댓글의 댓글까지
            if not lv:break
            nx=[]
            for q in range(0,len(lv),B):
                for a in range(4):
                    try:E=ask(ws,{'kinds':[1],'#e':lv[q:q+B],'limit':500});break
                    except Exception as e:
                        bad+=1;print(repr(e)[:120],flush=True);time.sleep(5*(a+1))
                        try:ws=con()
                        except Exception:pass
                else:E=[]
                for e in E:
                    if e['id'] in seen:continue
                    T=[t for t in e['tags'] if len(t)>1 and t[0]=='e' and t[3:4]!=['mention']];up=next((t[1] for t in T if 'reply' in t[3:4]),T[-1][1] if T else None)
                    if not up:continue
                    seen.add(e['id']);nx.append(e['id']);n+=1;rt=next((t[1] for t in T if t[1] in S),up)
                    w.write(json.dumps(dict(id='nostr:'+e['id'],num=e['id'],community='Nostr',kind='댓글',text=e['content'][:6000],title='',root=None,root_post='nostr:'+rt,parent=up,created=D.datetime.fromtimestamp(e['created_at'],D.timezone.utc).isoformat(),lang='',bot=False,q=None,query=None,collected='2027-01-01T12:00:00Z'),ensure_ascii=False)+'\n')
                time.sleep(.3)
            lv=nx
        if j%20==0:w.flush();json.dump(j,open(df,'w'));print(j,len(front),n,bad,flush=True)
    w.flush();json.dump(min(j+1,len(front)),open(df,'w'))
print('끝',n)
