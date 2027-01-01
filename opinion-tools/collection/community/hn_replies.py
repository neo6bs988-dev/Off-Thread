# 해커뉴스: 이미 모은 댓글에 달린 댓글(아래로 이어지는 것 전부)을 공개 사본에서 더한다. python3 hn_replies.py 2026-08
import sys,json,os,csv,subprocess;import pyarrow.parquet as pq
m=sys.argv[1];f=f'r{m}.pq';U='https://news.ycombinator.com/item?id=%d'
if subprocess.run(['curl','-sfL','-o',f,'--retry','4',f'https://huggingface.co/datasets/open-index/hacker-news/resolve/main/data/{m[:4]}/{m}.parquet']).returncode:sys.exit(m+' 못 받음')
H={int(r['url'].split('=')[1]) for r in csv.DictReader(open('ship/원글번호_커뮤니티_해커뉴스_사회이슈.csv'))};T={};K={};n=0;os.makedirs('hnrep',exist_ok=True)
with open(f'hnrep/{m}.jsonl','w') as w:
    for b in pq.ParquetFile(f).iter_batches(50000,columns=['id','deleted','type','time','text','dead','parent','title']):
        for i,d,y,t,x,dd,p,ti in zip(*[c.to_pylist() for c in b.columns]):
            if y==1:T[i]=(i,ti or '')
            elif y==2 and p in T:
                z=T[i]=T[p]
                if i in H:K[i]=1
                elif p in K:
                    K[i]=1
                    if d or dd or not x:continue
                    n+=1;w.write(json.dumps({'id':U%i,'community':'HackerNews','kind':'답글','text':x,'title':z[1],'root':U%z[0],'parent':U%p,'created':str(t)[:19].replace(' ','T')+'Z','lang':'en','likes':None,'replies':None,'bot':False,'q':None,'query':'댓글의 댓글','collected':'2027-01-01T04:40:00Z'},ensure_ascii=False)+'\n')
os.remove(f);print(m,'이미 있는 댓글',sum(i in H for i in K),'더한 댓글',n,flush=True)
