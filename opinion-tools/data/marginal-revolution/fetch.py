"""post-ids.txt.gz에 있는 Marginal Revolution 글과 댓글을 사이트의 공개 묶음에서 내 컴퓨터에 다시 받는다.

    python3 opinion-tools/data/marginal-revolution/fetch.py

약 380MB를 내려받고 1.3GB로 푼다. 결과는 opinion-tools/data/local/marginal-revolution.local.db이고 깃에는 올라가지 않는다.
받은 글을 다시 배포하지 말 것.
"""
import gzip, hashlib, json, os, shutil, sys, urllib.request, zipfile
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'collection', 'community'))
from community_db import write_local
from marginal_revolution import lines, read

LOCAL = os.path.join(HERE, '..', 'local')
AGENT = {'User-Agent': 'research-collector/1.0'}


def open_url(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60)


def download(raw):
    with open_url('https://marginalrevolution.com/ai-archive/manifest.json') as r:
        m = json.load(r)
    for part, item in (('b', m['baseline']), ('u', m['updates'][-1])):
        path = f'{raw}/{part}.zip'
        with open_url(item['url']) as r, open(path, 'wb') as f:
            shutil.copyfileobj(r, f)
        with open(path, 'rb') as f:
            if hashlib.file_digest(f, 'sha256').hexdigest() != item['sha256']:
                sys.exit(f'받은 파일이 깨졌습니다: {path}')
        os.makedirs(f'{raw}/{part}', exist_ok=True)
        with zipfile.ZipFile(path) as z:
            for name in ('posts.jsonl', 'comments.jsonl'):
                z.extract(name, f'{raw}/{part}')
        os.remove(path)


def main(raw):
    with gzip.open(os.path.join(HERE, 'post-ids.txt.gz'), 'rt') as f:
        want = set(f.read().split())
    path = os.path.join(LOCAL, 'marginal-revolution.local.db')
    if os.path.exists(path):
        sys.exit(f'{path}가 이미 있습니다. 다시 받으려면 옮기거나 지우세요.')

    def wanted():
        for line in lines(raw, '2020', '2026', set()):
            r = json.loads(line)
            if r['record_type'] == 'post' or 'c' + r['id'] in want:
                yield line

    title, rows = {}, []
    with Pool() as pool:
        for state, r in pool.imap(read, wanted(), 200):
            if r['title']:
                title[r['root']] = r['title']
            if state == 'ok' and r['key'] in want:
                want.discard(r['key'])
                rows.append(r)
    write_local(path, rows, title)
    print(f'{path}: 글과 댓글 {len(rows):,}개, 못 찾은 번호 {len(want):,}개')


if __name__ == '__main__':
    raw = sys.argv[1] if len(sys.argv) > 1 else os.path.join(LOCAL, 'marginal-revolution-raw')   # 이미 푼 폴더가 있으면 넘긴다
    os.makedirs(raw, exist_ok=True)
    os.makedirs(LOCAL, exist_ok=True)
    if not all(os.path.exists(f'{raw}/{p}/comments.jsonl') for p in 'bu'):
        download(raw)
    main(raw)
