"""지어낸 글로 확인한다. 실행: python3 test_corrected_points.py"""
import json, os, tempfile, sqlite3
import corrected_points as cp, opinion_points as op
S = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'spec_guns.json')))
F = ['커뮤니티_' + x for x in cp.COMMUNITY]


def made(p, n, z):
    pts = [dict(id='%d' % i, text='글', group='미상', source=dict(file=F[i % 4]), scores=dict(stance=v, aggression=None, evidence=0)) for i, v in enumerate([.5] * p + [-1] * n + [0, None] * (z // 2))]
    return dict(version=op.VERSION, topic='t', axes=S['axes'], scored_by='시험', note='', counts=dict(points=len(pts), by_group={'미상': len(pts)}), points=pts)


def test_ratio():
    for p, n, q in ((40, 60, .6), (70, 20, .4), (30, 30, .5)):
        d = made(p, n, 20); r = cp.correct(d, S, dict(share=q, low=.3, high=.7)); s = [cp.side(x, 'stance') for x in r['points']]
        assert abs(s.count(1) / (s.count(1) + s.count(-1)) - q) < .02 and (s.count(1) == p or s.count(-1) == n)
        assert {x['id'] for x in r['points']} <= {x['id'] for x in d['points']} and len({x['id'] for x in r['points']}) == len(r['points'])
        assert r['correction']['uncorrected_axes'] == ['aggression', 'evidence'] and len(d['points']) == p + n + 20
        assert r == cp.correct(d, S, dict(share=q, low=.3, high=.7))


def test_one_side():
    try: cp.correct(made(10, 0, 0), S, dict(share=.5, low=.3, high=.7))
    except ValueError: return
    assert False


def test_estimate():
    a, b = (cp.estimate(dict(b=(y, 20), h=(y, 20), t=(y, 20), n=(y, 20)), S) for y in (18, 4))
    assert 0 < b['low'] < b['share'] < b['high'] < 1 and a['share'] > b['share'] and not a['axis_used']


def test_axis():
    """임베딩 축을 쓰는 때와 못 쓰는 때, 찬반을 뒤집었을 때"""
    def embed(ts): return [[1. if 'yes' in t else 0.] + [0.] * 383 for t in ts]
    pt = lambda s, f=F[0]: dict(text='yes' if s > 0 else 'no', source=dict(file=f), scores=dict(stance=s))
    few, ok = [pt(1)] * 9 + [pt(-1)] * 2, [pt(1)] * 9 + [pt(-1)] * 3
    assert cp.vector(few, 'stance', embed) is None and cp.vector(few + [pt(-1, F[2])] * 5, 'stance', embed) is None      # 트루스소셜은 넣지 않는다
    x = cp.vector(ok, 'stance', embed); assert x[0] == 1 and sum(map(abs, x)) == 1
    g = cp.model.TRAIN['guns']; a = cp.estimate(g['cells'], S, g['x']); n = cp.estimate(g['cells'], S)
    turned = cp.estimate({c: (m - y, m) for c, (y, m) in g['cells'].items()}, S, [-v for v in g['x']])
    assert a['axis_used'] and not n['axis_used'] and a['share'] != n['share'] and abs(a['share'] + turned['share'] - 1) < .0011
    assert abs(cp.estimate(dict(b=(0, 0), h=(0, 0), n=(0, 0)), S)['share'] - .5) < 1e-9


def test_run():
    with tempfile.TemporaryDirectory() as d:
        for f in F[:2]:
            c = sqlite3.connect(os.path.join(d, f + '.db'))
            c.executescript('''create table sources(source_id,name,url,license);create table contexts(context_id,title);create table post_links(post_id,target_excerpt);
              create table posts(id,uid,source_id,context_id,kind,grp,grp_confidence,year,lang,text);create table post_issues(post_id,issue,basis);
              create table post_meta(post_id,bot_label,link_share,repeat_n,stance_query);insert into sources values('s','n','u','l');''')
            for i in range(30):
                c.execute('insert into posts values(?,?,?,?,?,?,?,?,?,?)', (i, f + str(i), 's', 1, 'post', '미상', None, 2026, 'en', '%d made up post in %s about %d gun laws' % (i, f, i) if i < 28 else 'the very same campaign slogan about gun laws once more %d %s' % (i, f)))
                c.execute('insert into post_meta values(?,?,0,1,?)', (i, int(i == 0), 'x' if i == 1 else '')); c.execute("insert into post_issues values(?,'guns','글')", (i,))
            c.commit(); c.close()

        def ask(p):
            assert '커뮤니티_' not in p.split('축:')[0]
            n = p.count('"제목"'); return json.dumps([dict(i=i, on=True, s=dict(stance=1 if i % 3 else -1, aggression=0, evidence=None)) for i in range(n)])
        raw, new = cp.run(S, ask, d)
        assert len(raw['points']) == 53 and not any(x['id'].endswith(('스카이0', '스카이1')) for x in raw['points']) and new['correction']['after'] != new['correction']['before']


for k, f in list(globals().items()):
    if k.startswith('test_'): f(); print('ok', k)
