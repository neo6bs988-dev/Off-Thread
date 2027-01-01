"""reddit_get.sh로 남긴 한 달치를 공유 폴더용 DB와 공개용 집계로 만든다.

    DB_OUT=/tmp/out/ MATRIX_ISSUES=issues.json python3 reddit_build.py raw 2025-12 공개폴더

지워진 글은 넣지 않는다. 글쓴이 이름은 봇인지 볼 때만 쓰고 저장하지 않는다.
"""
import collections, datetime as D, json, re, sys
from multiprocessing import Pool

from community_db import OUT, finish, save, tidy

SUBS = 'moderatepolitics NeutralPolitics centrist AskConservatives Conservative Libertarian college GenZ Teachers education Parenting'.split()
BOT = re.compile(r'^AutoModerator$|-ModTeam$|bot$', re.I)


def gone(r, text):
    m = r.get('_meta') or {}
    return bool(text in ('[removed]', '[deleted]') or m.get('removal_type') or m.get('was_deleted_later') or r.get('removed_by_category'))


def read(line):
    """원본 한 줄 → (상태, 글). 글에는 글쓴이 이름이 없다."""
    r = json.loads(line)
    if r.get('subreddit') not in SUBS:
        return None
    post = 'title' in r
    raw = (r.get('selftext') if post else r.get('body')) or ''
    title = tidy(r['title']) if post else ''
    at = D.datetime.fromtimestamp(int(r['created_utc']), D.timezone.utc)
    out = dict(key=('t3_' if post else 't1_') + r['id'], sub='r/' + r['subreddit'], link=int(post and not r.get('is_self')), root=('t3_' + r['id']) if post else r['link_id'],
               parent=None if post else r.get('parent_id'), at=at.strftime('%Y-%m-%dT%H:%M:%SZ'), day=D.datetime.fromtimestamp(int(r.get('retrieved_on') or r['created_utc']), D.timezone.utc).strftime('%Y-%m-%d'),
               likes=r.get('score'), replies=r.get('num_comments'), bot=int(bool(BOT.search(r.get('author') or ''))), title=title,
               slug=(r.get('permalink') or '///////').split('/')[5].replace('_', ' ') if r.get('permalink') else '')
    if gone(r, raw):
        return 'gone', out
    return finish(out, raw)


def main(RAW, MONTH, PUBLIC):
    files = [f'{RAW}/RS_{MONTH}.jsonl', f'{RAW}/RC_{MONTH}.jsonl']
    rows, title, seen, drop = [], {}, set(), collections.Counter()
    with Pool(4) as pool, open(f'{OUT}원본_레딧_{MONTH}.jsonl', 'w') as keep:
        for f in files:
            with open(f, 'rb') as src:
                for got in pool.imap(read, src, 500):
                    if not got or got[1]['key'] in seen:
                        continue
                    state, r = got
                    seen.add(r['key'])
                    if r['title'] and state == 'ok':
                        title[r['root']] = r['title']
                    drop[state] += 1
                    if state == 'ok':
                        keep.write(json.dumps({k: r[k] for k in ('key', 'sub', 'root', 'parent', 'at', 'likes', 'replies', 'bot', 'text')}, ensure_ascii=False) + '\n')
                        rows.append(r)
    save(rows, title, drop, '커뮤니티_레딧', 83, ('c_reddit', f'Reddit 서브레딧 11곳의 사회 이슈 글과 댓글 ({MONTH})', 'https://huggingface.co/datasets/Binxk/pushshift-reddit (월별 아카이브)',
         '아카이브에 글의 라이선스가 없고 레딧 약관을 지키라고 적혀 있음. 글의 저작권은 쓴 사람', '비상업 통계용으로만. 원문을 공개 레포에 올리지 말 것',
         D.date.today().isoformat(), '글쓴이 신분을 판별하지 않음',
         '글쓴이 이름·번호는 저장하지 않음. 같은 사람이 여러 글을 썼을 수 있음. 이슈는 단어로 찾음. 모은 뒤 지워졌다고 표시된 글은 뺌. 커뮤니티 이용자의 의견이며 전체 여론이 아님.'),
         MONTH, ['r/' + s for s in SUBS], PUBLIC)


if __name__ == '__main__':
    main(*sys.argv[1:4])
