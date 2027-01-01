# 레포에 올릴 글 번호 목록. 안건, 시각, 찬반은 함께 적지 않는다 (계정과 주제가 바로 이어지지 않게). python3 ids.py <data 폴더>
import csv,gzip,json,os,sys,random
T=sys.argv[1].rstrip('/')+'/post-ids/';os.makedirs(T,exist_ok=True);O=os.environ.get('DB_OUT','full/');rd=lambda g:[r['url'] for r in csv.DictReader(open(O+f'원글번호_커뮤니티_{g}.csv'))]
def w(n,L):
    with open(T+n+'.txt.gz','wb') as f:
        with gzip.GzipFile('',mode='wb',fileobj=f,mtime=0) as z:z.write('\n'.join(L).encode()+b'\n')
    print(n,len(L),round(os.path.getsize(T+n+'.txt.gz')/1e6,2),'MB')
w('hackernews',[str(i) for i in sorted(int(u.split('=')[1]) for u in rd('해커뉴스_사회이슈'))])
C=json.load(open('raw/bluesky_counts.json'));S=[r['url'] for r in csv.DictReader(open('ship/원글번호_커뮤니티_블루스카이.csv'))];B=[u for u in S if u in C];random.seed(3);random.shuffle(B);w('bluesky',B)  # 글만. 달린 댓글은 받는 코드가 글에서 찾아가므로 번호를 적지 않는다
w('nostr',sorted(r['url'][6:] for r in csv.DictReader(open('ship/원글번호_커뮤니티_노스트르.csv'))))
w('lemmy',sorted(json.load(open('raw/lemmy_done.json')),key=int))
