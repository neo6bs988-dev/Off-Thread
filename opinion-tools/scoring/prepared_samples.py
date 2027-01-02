"""안건마다 미리 채점해 둔 대표 표본에서, 화면의 댓글 수와 보정한 찬반 비율에 맞춰 바로 골라 준다. 표본에 있는 축이면 AI도 DB도 쓰지 않는다.

코드에서:  Samples(표본 폴더).serve(topic, axes, count, issue='guns')         처음 보는 축이나 말로 적은 안건이면 ask(프롬프트) -> AI 답 도 넘긴다
한 번에:   serve 입력.json 결과.json --samples 폴더 --count 80 (또는 --comments 댓글점.json)
표본 만들기: prepare 채점전체.json 입력.json 표본.json [--extra 더채점한것.json] [--stats 통계용글수.json]
형식과 한계는 REPRESENTATIVE.md 참고. 표본에는 댓글 원문이 있으니 공개 레포에 올리지 않는다.
"""
import argparse, copy, glob, json, os, time
import corrected_points as cp, opinion_points as op, representative_comments as rc


def prepare(raw, spec, extra=(), stats=None, vector=None):
    """채점한 점을 표본으로 바꾼다. 여론 추정은 raw(중립 검색어로 모은 것)의 수로만 하고 미리 계산해 둔다.
    extra는 한쪽 의견이 모자라 찬반 표현으로 더 찾은 점이라, 고를 때만 쓰고 비율 계산에는 넣지 않는다.
    stats는 통계용 글까지 모두 센 {커뮤니티: [찬성 수, 찬반이 드러난 수]}. 주면 raw 대신 이 수로 추정한다(통계용 글은 표본에 들어가지 않는다). hide가 있는 점은 세기만 하고 내보내지 않는다.
    vector는 임베딩 축에 넣을 (찬성 글 평균 − 반대 글 평균). 안 주면 stats가 있는 배운 안건은 train.json의 값을, 나머지는 raw의 글로 구한다.
    on(주제에 대한 의견을 밝힌 글인가)은 그대로 남긴다. false인 점은 받지 않고, on이 없던 옛 점은 찬반 점수가 있을 때만 true로 적는다(찬반이 null이면 비워 둔다)."""
    ax, pts = cp.check(spec)['axis'], raw['points']; cells = cp.counts(pts, ax); seen, keep = set(), []
    if stats is not None:
        if set(stats) != set(cells) or any(not 0 <= y <= n or y < cells[c][0] or n - y < cells[c][1] - cells[c][0] for c, (y, n) in stats.items()):
            raise ValueError('stats는 raw의 글까지 포함한 커뮤니티별 [찬성 수, 찬반이 드러난 수]여야 해요')
        cells = {c: tuple(stats[c]) for c in cells}
    if vector is None: vector = cp.model.TRAIN[spec['issue']]['x'] if stats is not None and spec['issue'] in cp.LEARNED else cp.vector(pts, ax)
    if any(p.get('on') is False for p in [*pts, *extra]): raise ValueError('on이 false인 글은 빼고 넣어야 해요')
    for p in [*pts, *extra]:
        if p.get('hide') or p['id'] in seen: continue
        seen.add(p['id']); on = {'on': True} if p.get('on') or p['scores'].get(ax) is not None else {}
        keep.append(dict({k: v for k, v in p.items() if k not in ('hide', 'on', 'scores')}, **on, scores=p['scores']))
    return dict(version=op.VERSION, issue=spec['issue'], topic=spec['topic'], axes=spec['axes'], correction=spec['correction'], scored_by=raw['scored_by'],
                base=dict(cells=cells, vector=vector, neutral=sum(cp.side(p, ax) == 0 for p in pts) / len(pts)), estimate=cp.estimate(cells, spec, vector), code=rc.CODE,
                counts=dict(points=len(keep), by_group={g: sum(p['group'] == g for p in keep) for g in ('학생', '비학생', '미상')}), points=keep)


def room(sample):
    """비율을 지키면서 줄 수 있는 가장 많은 댓글 수"""
    return sum(rc.quota(sample, sample['correction']['axis'], sample['estimate']['share'], len(sample['points'])))


def match_prompt(topic, axes, samples):
    line = lambda a: '%s (%s): low = %s / high = %s' % (a['id'], a.get('name', a['id']), a['low'], a['high'])
    return ('입력한 안건이 미리 준비한 안건 가운데 어느 것과 같은지, 축이 어느 축과 같은지 고른다.\n\n입력한 안건: %s\n입력한 축:\n%s\n\n준비한 안건:\n%s\n\n'
            '- issue: 찬성과 반대가 갈리는 물음이 같은 안건의 id. 주제만 비슷하고 물음이 다르면 null.\n'
            '- axes: 입력한 축마다 [준비한 축의 id, 방향]. 방향은 high끼리 같은 뜻이면 1, 거꾸로면 -1. 같은 뜻의 축이 없으면 null.\n'
            'JSON 객체만 답한다. 예: {"issue": "guns", "axes": {"support": ["stance", -1], "tone": null}}') % (
                topic, '\n'.join('- ' + line(a) for a in axes), '\n'.join('- %s = %s\n%s' % (k, s['topic'], '\n'.join('    ' + line(a) for a in s['axes'])) for k, s in samples.items()))


def read_match(text, axes, samples):
    try: r = json.loads(text[text.find('{'):text.rfind('}') + 1])
    except ValueError: raise ValueError('AI의 안건 답이 JSON이 아니에요')
    k = r.get('issue')
    if k is None: return None, {}
    if k not in samples: raise ValueError('준비하지 않은 안건이에요: %r' % (k,))
    have, got = {a['id'] for a in samples[k]['axes']}, r.get('axes') or {}; out = {}
    for a in axes:
        v = got.get(a['id'])
        if v is None: continue
        if not (isinstance(v, list) and len(v) == 2 and v[0] in have and v[1] in (1, -1)): raise ValueError('축을 잘못 이었어요: %r' % (v,))
        out[a['id']] = tuple(v)
    return k, out


class Samples:
    def __init__(self, folder, cache=None):
        self.all = {s['issue']: s for s in (op._load(p) for p in sorted(glob.glob(os.path.join(folder, '*.json')))) if 'base' in s}; self.store = cp.Store(cache); self.folder = folder
        for p in sorted(glob.glob(os.path.join(folder, 'filled', '*.json'))):      # fill.py가 채워 둔 댓글. 비율을 계산하는 base는 바뀌지 않는다
            f = op._load(p)
            if 'base' in f: self.all.setdefault(f['issue'], f)
        for k, s in self.all.items(): s['points'] = s['points'] + self.filled(k)['points']

    def filled_path(self, issue): return os.path.join(self.folder, 'filled', issue + '.more.json')

    def filled(self, issue):
        p = self.filled_path(issue); return op._load(p) if os.path.exists(p) else dict(issue=issue, points=[], read={})

    def _which(self, topic, axes, issue, ask, by):
        s = self.all.get(issue) or next((s for s in self.all.values() if s['topic'] == topic), None); key = lambda a: (a['id'], a['low'], a['high'])
        if s and {key(a) for a in axes} <= {key(a) for a in s['axes']}: return s['issue'], {a['id']: (a['id'], 1) for a in axes}     # 똑같이 적힌 축은 묻지 않는다
        if issue and not s: return None, {}
        if not ask: raise ValueError('표본에 똑같이 적힌 안건과 축이 없어서 AI(ask)가 필요해요')
        pool = {s['issue']: s} if s else self.all; p = match_prompt(topic, axes, pool); k = self.store.key('match', by, p); r = self.store.get(k)
        if r is None: r = ask(p); r = r[0] if isinstance(r, tuple) else r
        out = read_match(r, axes, pool); self.store.put(k, r); return out

    def scored(self, topic, axes, ask=None, issue=None, scored_by='AI'):
        """입력한 축의 점수를 붙인 표본 댓글 전부. 찬반 점수는 열쇠 ''에도 넣는다. 준비하지 않은 안건이면 None
        돌려주는 값: 표본, 점 목록, {입력한 축: (표본의 축, 방향)}, 쓴 양"""
        op.check_spec(dict(version=op.VERSION, topic=topic, axes=axes, search=[['-']])); k, same = self._which(topic, axes, issue, ask, scored_by)
        if not k: return None
        s, use = self.all[k], dict(reused=0, asked=0, calls=0, errors=0); main, new = s['correction']['axis'], [a for a in axes if a['id'] not in same]
        ans = {}
        if new:
            if not ask: raise ValueError('표본에 없는 축이에요. AI(ask)가 필요해요: %s' % [a['id'] for a in new])
            ans, use = cp.score_items(dict(version=op.VERSION, topic=topic, axes=new), s['points'], ask, scored_by, store=self.store)
        pts = []
        for i, p in enumerate(s['points']):
            v = ans.get(i, (False, None))[1] or {}; sc = {'': p['scores'][main]}
            for a in axes:
                x = p['scores'][same[a['id']][0]] if a['id'] in same else v.get(a['id'])
                sc[a['id']] = x if a['id'] not in same or not x else x * same[a['id']][1]
            pts.append(dict(p, scores=sc))
        return s, pts, same, use

    def serve(self, topic, axes, count, ask=None, issue=None, scored_by='AI', db_dir=None, **more):
        """axes의 점수를 붙인 대표 댓글 count개. 찬반 비율은 입력에 찬반 축이 없어도 표본의 찬반 점수로 맞춘다.
        준비하지 않은 안건이면 ask와 db_dir로 그 자리에서 찾아 채점한다(representative_comments.run)."""
        t0 = time.time(); got = self.scored(topic, axes, ask, issue, scored_by)
        if not got:
            if not (ask and db_dir): raise ValueError('준비하지 않은 안건이에요. ask와 db_dir을 주면 그 자리에서 찾아 채점해요')
            return rc.run(topic, axes, count, ask, db_dir, scored_by, **dict(more, **({'issue': issue} if issue else {})))
        s, pts, same, use = got; k, main, new = s['issue'], s['correction']['axis'], [a for a in axes if a['id'] not in same]
        raw = dict(version=op.VERSION, topic=topic, axes=[dict(id='', low='', high=''), *axes], scored_by=s['scored_by'], counts=copy.deepcopy(s['counts']), base=s['base'], points=pts)
        spec = dict(issue=k, axes=raw['axes'], correction=dict(s['correction'], axis='')); r = rc.pick(raw, spec, count, s['estimate'] if s['code'] == rc.CODE else None, self.store)
        for p in r['points']: p['scores'] = {a['id']: p['scores'][a['id']] for a in axes}
        like = [a for a, v in same.items() if v[0] == main]
        r.update(axes=axes, issue=k); r['counts']['null_by_axis'].pop('')
        r['correction'].update(axis=main, statement=next(a['high'] for a in s['axes'] if a['id'] == main), corrected_axes=like, uncorrected_axes=[a['id'] for a in axes if a['id'] not in like])
        r['selection']['most'] = room(s); r['usage'] = dict(use, seconds=round(time.time() - t0, 3))
        if new: r['scored_by'] = dict({a['id']: s['scored_by'] for a in axes if a['id'] in same}, **{a['id']: scored_by for a in new})
        return r


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd', required=True)
    a = sub.add_parser('prepare'); a.add_argument('points'); a.add_argument('spec'); a.add_argument('out'); a.add_argument('--extra'); a.add_argument('--stats')
    a = sub.add_parser('serve'); a.add_argument('spec'); a.add_argument('out'); a.add_argument('--samples', required=True); a.add_argument('--cache'); a.add_argument('--db')
    a.add_argument('--ask', default=op.ASK); a.add_argument('--by', default='claude -p (sonnet)')
    g = a.add_mutually_exclusive_group(required=True); g.add_argument('--count', type=int); g.add_argument('--comments')
    o = ap.parse_args(); s = op._load(o.spec)
    if o.cmd == 'prepare':
        r = prepare(op._load(o.points), s, op._load(o.extra)['points'] if o.extra else (), op._load(o.stats)[s['issue']]['cells'] if o.stats else None); print('댓글 %d개, 비율을 지키며 줄 수 있는 수 %d개' % (len(r['points']), room(r)))
    else:
        r = Samples(o.samples, o.cache).serve(s['topic'], s['axes'], o.count or len(op._load(o.comments)['points']), op.command_ask(o.ask), s.get('issue'), o.by, o.db)
        print(json.dumps(dict(correction=r['correction'], selection=r['selection'], usage=r['usage']), ensure_ascii=False))
    op._save(o.out, r)
