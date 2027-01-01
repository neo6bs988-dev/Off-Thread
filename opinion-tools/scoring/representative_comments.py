"""안건과 축을 넣으면, 보정한 찬반 비율에 맞춰 대표 댓글을 골라 내용과 함께 돌려준다. 개수는 화면에 나온 댓글 수와 같게 한다.

코드에서:  run(topic, axes, count, ask, db_dir) ask(프롬프트) -> AI 답 문자열
한 번에:   run 입력.json 결과.json --db 폴더 --count 80 (또는 --comments 댓글점.json)        입력.json에는 topic과 axes만 있으면 된다
손으로:    setup 입력.json > 프롬프트 -> 답을 입력.json에 옮김 -> corrected_points.py find ... -> pick 보정전.json 입력.json 결과.json --count 80
형식과 한계는 REPRESENTATIVE.md 참고.
"""
import argparse, copy, json, math
import numpy as np
import corrected_points as cp, opinion_points as op


def setup_prompt(spec):
    ax = '\n'.join('- %s (%s): low = %s / high = %s' % (a['id'], a.get('name', a['id']), a['low'], a['high']) for a in spec['axes'])
    return ('아래 안건과 축을 보고 네 가지를 정한다. 자료는 미국 커뮤니티의 영어 글이다.\n\n안건: %s\n축:\n%s\n\n'
            '- search: 글을 찾을 검색어. 뜻이 다른 개념마다 묶음 하나(1~3개), 묶음 안에는 같은 뜻의 영어 단어. 모든 묶음에서 하나 이상 나와야 찾은 것으로 친다. 찬성이나 반대 쪽에서만 쓰는 표현은 넣지 않는다.\n'
            '- axis: 안건에 대한 찬성과 반대를 나누는 축의 id. 그런 축이 없으면 null.\n'
            '- progressive: 미국에서 그 축의 어느 끝이 진보 쪽 주장인지. "high", "low", 정당에 따라 뚜렷하게 갈리지 않으면 "none".\n'
            '- same_polls: 아래 목록에서 이 안건과 같은 질문이거나, 그 여론조사를 알면 이 안건의 답을 거의 알 수 있는 것의 id를 모두. 없으면 [].\n%s\n'
            'JSON 객체만 답한다. 예: {"search": [["phone", "cellphone"], ["school", "classroom"]], "axis": "stance", "progressive": "none", "same_polls": ["school_phones"]}') % (
                spec['topic'], ax, '\n'.join('  %s = %s' % x for x in cp.LEARNED.items()))


def setup(spec, answer):
    """AI의 답을 입력에 더한다. 사람이 이미 적은 것은 바꾸지 않는다."""
    a, b = answer.find('{'), answer.rfind('}')
    try: r = json.loads(answer[a:b + 1])
    except ValueError: raise ValueError('AI의 준비 답이 JSON이 아니에요')
    out = dict(spec)
    if not out.get('issue'): out.setdefault('search', r.get('search'))
    if 'correction' not in out: out['correction'] = dict(axis=r['axis'], progressive=r.get('progressive')) if r.get('axis') else None
    if out['correction'] and 'same_polls' not in out['correction']:
        if not isinstance(r.get('same_polls'), list): raise ValueError('AI의 준비 답에 same_polls가 없어요')
        out['correction'] = dict(out['correction'], same_polls=r['same_polls'])
    op.check_spec(dict(out, search=out.get('search') or ([['-']] if out.get('issue') else None)))
    if out['correction']: cp.check(out)
    return out


def _cost(p):
    """같은 조건이면 읽기 쉬운 댓글을 고르려는 아주 작은 벌점. 분포를 맞추는 것보다 앞서지 않는다."""
    n = len(p['text'])
    return max(0, 80 - n) / 80 + max(0, n - 350) / 350 + (.3 if p.get('context') else 0)


def match(pool, n, ids):
    """pool의 점수 분포(축마다, 그리고 축을 겹친 조합)와 커뮤니티 비율을 가장 비슷하게 닮은 댓글 n개를 하나씩 고른다"""
    pool = sorted(pool, key=lambda p: p['id'])
    if n >= len(pool): return pool
    keys = [[(a, p['scores'][a]) for a in ids] + [('조합', tuple(p['scores'][a] for a in ids)), ('곳', p['source']['file'])] for p in pool]
    at = {k: i for i, k in enumerate(dict.fromkeys(k for ks in keys for k in ks))}; X = np.zeros((len(pool), len(at)))
    for i, ks in enumerate(keys): X[i, [at[k] for k in ks]] = 1
    goal, have, left, cost, out = X.mean(0), np.zeros(len(at)), np.ones(len(pool), bool), np.array([_cost(p) for p in pool]), []
    for t in range(1, n + 1):
        d = ((have + X - t * goal) ** 2).sum(1) + 1e-3 * cost; d[~left] = np.inf
        i = int(d.argmin()); left[i] = False; have += X[i]; out.append(pool[i])
    return out


def quota(raw, axis, share, count):
    """(high 쪽, low 쪽, 가운데) 댓글 수. 가운데는 보정할 수 없어 모은 비율대로 둔다. 모자라면 비율을 지키며 전체를 줄인다."""
    s = [cp.side(p, axis) for p in raw['points']]; have = (s.count(1), s.count(-1), s.count(0)); z = have[2] / len(s)
    for n in range(count, 0, -1):
        c = int(n * z + .5); a = int((n - c) * share + .5); need = (a, n - c - a, c)
        if all(x <= y for x, y in zip(need, have)): return need
    return 0, 0, 0


def pick(raw, spec, count, est=None):
    """채점한 댓글에서 count개를 고른다. 찬반 비율은 보정한 여론, 나머지 축은 모은 댓글의 분포 그대로를 따른다.
    실제 댓글이 모자라면 복사하지 않고 적게 돌려주며 selection.short에 적는다."""
    ids, c = [a['id'] for a in raw['axes']], spec.get('correction'); out = {x: copy.deepcopy(v) for x, v in raw.items() if x not in ('points', 'usage')}
    if c:
        ax = c['axis']; cells = cp.counts(raw['points'], ax); est = est or cp.estimate(cells, spec); need = quota(raw, ax, est['share'], count)
        pts = [p for s, n in zip((1, -1, 0), need) if n for p in match([q for q in raw['points'] if cp.side(q, ax) == s], n, ids)]
        v = [cp.side(p, ax) for p in raw['points']]
        out['correction'] = dict(axis=ax, corrected_axes=[ax], uncorrected_axes=[x for x in ids if x != ax], estimate=est, before=round(v.count(1) / max(1, v.count(1) + v.count(-1)), 3),
                                 after=round(need[0] / max(1, need[0] + need[1]), 3), counts_before=cells, counts_after=cp.counts(pts, ax))
        out['note'] = '찬반 비율만 추정한 미국 여론에 맞췄어요. 다른 축은 모은 커뮤니티 댓글의 점수 그대로예요.'
    else:
        pts = match(raw['points'], count, ids); out['note'] = '찬반을 나누는 축이 없어서 여론에 맞추지 않았어요. 모은 커뮤니티 댓글의 분포 그대로예요.'
    out['points'] = pts; out['selection'] = dict(requested=count, selected=len(pts), short=len(pts) < count, pool=len(raw['points']))
    out['counts'].update(points=len(pts), null_by_axis={a: sum(p['scores'][a] is None for p in pts) for a in ids}, by_group={g: sum(p['group'] == g for p in pts) for g in out['counts']['by_group']})
    return out


def run(topic, axes, count, ask, db_dir, scored_by='AI', max_read=600, **more):
    """안건, 축, 화면에 나온 댓글 수만으로 끝까지. 고를 댓글이 모자라면 더 읽는다. more에는 post, issue, search, correction, options를 넣을 수 있다."""
    spec = dict(version=op.VERSION, topic=topic, axes=axes, **more); done, seen = {}, -1
    c = spec.get('correction')
    if 'correction' not in spec or not (spec.get('issue') or spec.get('search')) or (c and 'same_polls' not in c and spec.get('issue') not in cp.LEARNED):
        r = ask(setup_prompt(spec)); spec = setup(spec, r[0] if isinstance(r, tuple) else r)
    per = spec.get('options', {}).get('per_community', max(50, math.ceil(count * .7)))
    while True:
        spec['options'] = dict(spec.get('options', {}), per_community=per); out = pick(cp.score(spec, ask, db_dir, scored_by, done=done), spec, count)
        if not out['selection']['short'] or len(done) == seen or len(done) >= max_read: return out
        seen = len(done); per = math.ceil(per * 1.6)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd', required=True)
    a = sub.add_parser('setup'); a.add_argument('spec')
    a = sub.add_parser('pick'); a.add_argument('points'); a.add_argument('spec'); a.add_argument('out'); q = [a]
    a = sub.add_parser('run'); a.add_argument('spec'); a.add_argument('out'); a.add_argument('--db', required=True); q.append(a)
    a.add_argument('--ask', default=op.ASK); a.add_argument('--by', default='claude -p (sonnet)')
    for a in q:
        g = a.add_mutually_exclusive_group(required=True); g.add_argument('--count', type=int, help='화면에 나온 댓글 수'); g.add_argument('--comments', help='댓글 점 파일. 그 안의 점 수만큼 고른다')
    o = ap.parse_args(); s = op._load(o.spec)
    if o.cmd == 'setup': print(setup_prompt(s)); raise SystemExit
    n = o.count or len(op._load(o.comments)['points'])
    if o.cmd == 'pick': r = pick(op._load(o.points), s, n)
    else: r = run(s.pop('topic'), s.pop('axes'), n, op.command_ask(o.ask), o.db, o.by, **{x: v for x, v in s.items() if x != 'version'})
    op._save(o.out, r); print(json.dumps(dict(correction=r.get('correction'), selection=r['selection']), ensure_ascii=False))
