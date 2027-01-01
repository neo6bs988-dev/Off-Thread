"""지어낸 댓글로 확인한다. 실행: python3 test_representative_comments.py"""
import json, os, sqlite3, tempfile, time
import corrected_points as cp, opinion_points as op, representative_comments as rc
A = [dict(id='stance', name='입장', low='반대', high='찬성'), dict(id='aggression', name='공격성', low='온건', high='공격적')]
F = '커뮤니티_블루스카이'


def pt(i, s, a, t='지어낸 댓글 ' * 15, c=None): return dict(id='%03d' % i, text=t, context=c, source=dict(file=F), group='미상', scores=dict(stance=s, aggression=a))


def data(pts): return dict(version=op.VERSION, topic='t', axes=A, points=pts, note='', counts=dict(points=len(pts), by_group={'미상': len(pts)}))


S, E = dict(axes=A, correction=dict(axis='stance', progressive='high')), dict(share=.4, low=.3, high=.5)


def test_count_and_ratio():
    d = data([pt(i, 1, -1 if i % 4 else 1) for i in range(60)] + [pt(100 + i, -1, 0) for i in range(60)] + [pt(200 + i, 0, 0) for i in range(30)])
    for n in (5, 20, 80):
        r = rc.pick(d, S, n, E); p = r['points']; s = [cp.side(x, 'stance') for x in p]
        assert len(p) == n == len({x['id'] for x in p}) and not r['selection']['short'] and abs(s.count(0) / n - .2) <= .5 / n
        assert abs(s.count(1) - .4 * (n - s.count(0))) <= .5
        a = [x['scores']['aggression'] for x in p if x['scores']['stance'] > 0]; assert abs(a.count(1) / len(a) - .25) <= .5 / len(a) + .01   # 공격성 분포는 그대로
    assert len(d['points']) == 150


def test_short():
    r = rc.pick(data([pt(i, 1, 0) for i in range(4)] + [pt(100 + i, -1, 0) for i in range(60)]), S, 80, E)
    s = [cp.side(x, 'stance') for x in r['points']]; assert r['selection']['short'] and s.count(1) == 4 and s.count(-1) in (5, 6, 7)


def test_readable():
    d = data([pt(1, 1, 0, '짧음'), pt(2, 1, 0), pt(3, 1, 0, '가' * 2000), pt(4, 1, 0, c='앞 댓글')]); assert [p['id'] for p in rc.match(d['points'], 1, ['stance', 'aggression'])] == ['002']


def test_no_stance_axis():
    r = rc.pick(data([pt(1, 1, None), pt(2, -1, 0)]), dict(axes=A, correction=None), 1); assert '맞추지 않았어요' in r['note'] and 'correction' not in r and len(r['points']) == 1


def test_setup():
    s = rc.setup(dict(version=op.VERSION, topic='t', axes=A), '답: {"search": [["phone"]], "axis": "stance", "progressive": "none", "same_polls": []}')
    assert s['correction'] == dict(axis='stance', progressive='none', same_polls=[]) and s['search'] == [['phone']]
    for bad in ('모르겠어요', '{"search": [["a"]], "axis": "없는축", "progressive": "high", "same_polls": []}', '{"search": [["a"]], "axis": "stance", "progressive": "high"}',
                '{"search": [["a"]], "axis": "stance", "progressive": "high", "same_polls": ["없는안건"]}', '{"search": [], "axis": null}'):
        try: rc.setup(dict(version=op.VERSION, topic='t', axes=A), bad)
        except ValueError: continue
        assert False, bad


def test_own_poll_is_left_out():
    """같은 안건의 여론조사를 바꿔도 추정값이 그대로여야 한다"""
    import sys; sys.path.insert(0, cp.CAL)
    import evaluate as e
    assert set(e.K) == set(cp.LEARNED)
    cells, c = dict(b=(20, 28), h=(13, 21), t=(0, 0), n=(5, 30)), dict(axis='stance', progressive='high')
    by_issue, by_search = dict(axes=A, issue='guns', correction=c), dict(axes=A, search=[['gun']], correction=dict(c, same_polls=['guns']))
    one = cp.estimate(cells, by_issue); assert one == cp.estimate(cells, by_search)
    keep = e.POLL['guns'], e.PARTY['guns']; cp.learned.cache_clear(); e.POLL['guns'], e.PARTY['guns'] = .05, keep[1] - 4
    try: assert cp.estimate(cells, by_search) == one and cp.estimate(cells, dict(by_search, correction=dict(c, same_polls=[]))) != one
    finally: e.POLL['guns'], e.PARTY['guns'] = keep; cp.learned.cache_clear()
    try: cp.estimate(cells, dict(axes=A, search=[['gun']], correction=c))
    except ValueError: return
    assert False


def test_run():
    with tempfile.TemporaryDirectory() as d:
        for f in (F, '커뮤니티_트루스소셜'):
            c = sqlite3.connect(os.path.join(d, f + '.db'))
            c.executescript('''create table sources(source_id,name,url,license);create table contexts(context_id,title);create table post_links(post_id,target_excerpt);
              create table posts(id,uid,source_id,context_id,kind,grp,grp_confidence,year,lang,text);create table post_meta(post_id,bot_label,link_share,repeat_n);insert into sources values('s','n','u','l');''')
            for i in range(200):
                c.execute('insert into posts values(?,?,?,?,?,?,?,?,?,?)', (i, f + str(i), 's', 1, 'post', '미상', None, 2026, 'en', '%d made up words on zebra rules number %d' % (i, i))); c.execute('insert into post_meta values(?,0,0,1)', (i,))
            c.commit(); c.close()

        asked = []

        def ask(p):
            if 'progressive' in p: return '{"search": [["zebra"]], "axis": "stance", "progressive": "high", "same_polls": ["guns"]}'
            n = p.count('"제목"'); asked.append(n); return json.dumps([dict(i=i, on=True, s=dict(stance=1 if i % 10 == 0 else -.5, aggression=(i % 5) / 2 - 1)) for i in range(n)])
        r = rc.run('얼룩말', A, 30, ask, d)
        assert len(r['points']) == 30 and all(p['source']['file'] == F and p['text'] for p in r['points'])
        assert r['correction']['estimate']['polls_left_out'] == ['guns']
        assert sum(asked) > 50 and sum(asked) <= 200                                 # 모자라면 더 읽고, 읽은 글은 다시 묻지 않는다
        store, seen = os.path.join(d, '기록'), []
        turn = []
        def slow(p): turn.append(1); time.sleep(.1 * len(turn)); return ask(p)
        a = rc.run('얼룩말', A, 30, slow, d, cache=store, on_update=seen.append); assert a['points'] and a['usage']['asked'] == sum(asked) - sum(asked) // 2
        assert seen and all(x['selection']['partial'] and x['points'] for x in seen) and not a['selection']['partial']
        def no(p): raise AssertionError('다시 물었다')
        b = rc.run('얼룩말', A, 30, no, d, cache=store); assert a['points'] == b['points'] and a['correction'] == b['correction'] and b['usage']['calls'] == 0
        short = rc.run('얼룩말', A, 12, no, d, cache=store); assert len(short['points']) == 12            # 댓글 수만 바뀌어도 다시 묻지 않는다
        assert b'made up words' not in open(store, 'rb').read()
        try: rc.run('얼룩말', A, 30, no, d, cache=store, scored_by='다른 AI')
        except AssertionError: pass
        else: assert False
        for f in (F,):                                                                # 새 글이 들어와도 저장된 점수를 대부분 다시 쓴다
            c = sqlite3.connect(os.path.join(d, f + '.db'))
            for i in range(200, 220): c.execute('insert into posts values(?,?,?,?,?,?,?,?,?,?)', (i, f + str(i), 's', 1, 'post', '미상', None, 2026, 'en', '%d made up words on zebra rules number %d' % (i, i))); c.execute('insert into post_meta values(?,0,0,1)', (i,))
            c.commit(); c.close()
        y = rc.run('얼룩말', A, 12, ask, d, cache=store); assert y['usage']['asked'] <= 15 and y['usage']['reused'] >= 35, y['usage']
        bad = []
        def flaky(p):
            if 'progressive' not in p and not bad: bad.append(1); raise OSError('끊김')
            return ask(p)
        x = rc.run('얼룩말', A, 30, flaky, d); assert x['usage']['errors'] == 1 and len(x['points']) == 30


for k, f in list(globals().items()):
    if k.startswith('test_'): f(); print('ok', k)
