"""Marginal Revolution AI Archive(사이트가 연구·AI용으로 공개한 묶음)를 공유 폴더용 DB와 공개용 집계로 만든다.

    DB_OUT=/tmp/out/ MATRIX_ISSUES=issues.json python3 marginal_revolution.py 받은폴더 2020 2026 공개폴더

받은폴더에는 기본 묶음을 푼 b/와 매주 갱신 묶음을 푼 u/가 있어야 한다. 같은 번호면 갱신 쪽이 이긴다.
"""
import collections, datetime as D, json, re, sys
from multiprocessing import Pool

from community_db import finish, save, tidy

NAME = 'Marginal Revolution'


def read(line):
    """원본 한 줄 → (상태, 글). 글에는 글쓴이 이름이 없다."""
    r = json.loads(line)
    post = r['record_type'] == 'post'
    root = 'p' + (r['id'] if post else r['post_id'])
    out = dict(key=('p' if post else 'c') + r['id'], sub=NAME, root=root, parent=None if post else ('c' + r['parent_id'] if r['parent_id'] != '0' else root),
               at=r['published_at'], day=D.date.today().isoformat(), likes=r.get('like_count'), dislikes=r.get('dislike_count'), replies=None,
               bot=0, title=tidy(r['title']) if post else '', slug='')
    out['link'] = int('<a ' in r['content'])
    return finish(out, re.sub(r'</?[a-zA-Z][^>]*>', ' ', re.sub(r'\S{400,}', lambda m: m[0] if '<' in m[0] else '[link]', r['content'])))   # 아주 긴 주소는 뒤의 정리를 느리게 한다


def lines(folder, first, last, updated):
    """기간 안의 줄만 낸다. 글은 제목이 필요하니 모두 낸다. 갱신 묶음에 있는 번호는 기본 묶음에서 건너뛴다."""
    for part in 'ub':
        for name in ('posts', 'comments'):
            with open(f'{folder}/{part}/{name}.jsonl', encoding='utf-8') as f:
                for line in f:
                    r = json.loads(line)
                    k = r['record_type'], r['id']
                    if part == 'u':
                        updated.add(k)
                    elif k in updated:
                        continue
                    if name == 'posts' and not first <= (r['published_at'] or '')[:4] <= last:
                        yield json.dumps(r | {'content': ''})   # 댓글이 달린 옛 글은 제목만 쓴다
                    elif first <= (r['published_at'] or '')[:4] <= last:
                        yield line


def main(folder, first, last, public):
    rows, title, drop = [], {}, collections.Counter()
    with Pool() as pool:
        for state, r in pool.imap(read, lines(folder, first, last, set()), 500):
            if r['title']:
                title[r['root']] = r['title']
            if not first <= (r['at'] or '')[:4] <= last:
                continue
            drop[state] += 1
            if state == 'ok':
                rows.append(r)
    old = last < '2020'
    save(rows, title, drop, '커뮤니티_마지널레볼루션' + ('_2019년까지' if old else ''), 85 if old else 84,
         ('c_marginalrevolution' + ('_old' if old else ''), f'Marginal Revolution(경제학 블로그)의 사회 이슈 글과 댓글 ({first}~{last})', 'https://marginalrevolution.com/ai-archive/',
          '사이트가 AI와 연구용으로 공개한 묶음. 다시 배포해도 된다는 라이선스는 적혀 있지 않음', '원문을 공개 레포에 올리지 말 것',
          D.date.today().isoformat(), '글쓴이 신분을 판별하지 않음',
          '글쓴이 이름은 저장하지 않음. 같은 사람이 여러 글을 썼을 수 있음. 이슈는 단어로 찾음. kind가 post면 운영자(경제학 교수)의 글. 블로그 독자의 의견이며 전체 여론이 아님.'),
         f'{first}~{last}', [NAME], public)


if __name__ == '__main__':
    main(*sys.argv[1:5])
