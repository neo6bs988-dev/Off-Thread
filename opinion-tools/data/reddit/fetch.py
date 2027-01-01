"""post-ids.txt.gz에 있는 레딧 글과 댓글을 공개 아카이브에서 내 컴퓨터에 다시 받는다.

    python3 opinion-tools/data/reddit/fetch.py

zstd와 ripgrep(rg)이 필요하다. 약 56GB를 내려받으며 거르고 원본은 저장하지 않는다.
결과는 opinion-tools/data/local/reddit.local.db이고 깃에는 올라가지 않는다.
받은 글의 권리는 쓴 사람에게 있다. 비상업 용도로만 쓰고 다시 배포하지 말 것.
"""
import gzip, os, subprocess, sys
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
CODE = os.path.join(HERE, '..', '..', 'collection', 'community')
sys.path.insert(0, CODE)
from community_db import write_local
from reddit_build import read

MONTH, LOCAL = '2025-12', os.path.join(HERE, '..', 'local')


def main(raw):
    with gzip.open(os.path.join(HERE, 'post-ids.txt.gz'), 'rt') as f:
        want = set(f.read().split())
    path = os.path.join(LOCAL, 'reddit.local.db')
    if os.path.exists(path):
        sys.exit(f'{path}가 이미 있습니다. 다시 받으려면 옮기거나 지우세요.')
    title, rows = {}, []
    with Pool() as pool:
        for name in ('RS', 'RC'):
            with open(f'{raw}/{name}_{MONTH}.jsonl', 'rb') as src:
                for got in pool.imap(read, src, 500):
                    if got and got[0] == 'ok':
                        r = got[1]
                        if r['title']:
                            title[r['root']] = r['title']
                        if r['key'] in want:
                            want.discard(r['key'])
                            rows.append(r)
    write_local(path, rows, title)
    print(f'{path}: 글과 댓글 {len(rows):,}개, 못 찾은 번호 {len(want):,}개')


if __name__ == '__main__':
    raw = sys.argv[1] if len(sys.argv) > 1 else os.path.join(LOCAL, 'reddit-raw')   # 이미 받아 둔 폴더가 있으면 넘긴다
    os.makedirs(raw, exist_ok=True)
    os.makedirs(LOCAL, exist_ok=True)
    if not all(os.path.exists(f'{raw}/{n}_{MONTH}.jsonl') for n in ('RS', 'RC')):
        subprocess.run(['bash', os.path.join(CODE, 'reddit_get.sh'), MONTH, raw], check=True)
    main(raw)
