"""지어낸 글과 지어낸 답으로 확인한다. 실행: python3 test_fill.py"""
import json, os, re, sqlite3, tempfile
import comparison as cm, corrected_points as cp, fill, opinion_points as op, prepared_samples as ps
from test_comparison import A, POOL, SPEC, talk
YES, NO = 'background checks save lives', 'criminals ignore every rule'


def db(d, name='블루스카이', n=200, start=0, issue='guns'):
    """셋 중 하나는 반대, 하나는 찬성, 하나는 딴소리. 열째 반대마다 해로운 말이 있다"""
    c = sqlite3.connect(os.path.join(d, '커뮤니티_%s.db' % name)); c.executescript('''create table if not exists sources(source_id,name,url,license);create table if not exists contexts(context_id,title);create table if not exists post_links(post_id,target_excerpt);create table if not exists post_issues(post_id,issue,basis);
      create table if not exists posts(id,uid,source_id,context_id,kind,grp,grp_confidence,year,lang,text);create table if not exists post_meta(post_id,bot_label,link_share,repeat_n,stance_query);insert into sources values('s','n','u','l');''')
    for i in range(start, start + n):
        t = '%s case%d zebra item%d, %s' % ([NO, YES, 'lovely weather today'][i % 3], i, i, 'HARMFUL words' if i % 30 == 0 else 'said neighbour%d' % i)
        c.execute('insert into posts values(?,?,?,?,?,?,?,?,?,?)', (i, name + str(i), 's', 1, 'post', '미상', None, 2026, 'en', t)); c.execute('insert into post_meta values(?,0,0,1,?)', (i, 'x' if i % 2 else '')); c.execute("insert into post_issues values(?,?,'글')", (i, issue))
    c.commit(); c.close()


class AI:
    def __init__(self, broken=False): self.read, self.broken = [], broken
    def __call__(self, p):
        if '- same_polls' in p: return '{"search": [["zebra"]], "axis": "stance", "same_polls": []}'
        if self.broken: raise OSError('끊김')
        rows = [json.loads(x) for x in p.splitlines() if x.startswith('{"i"')]; self.read += [r['글'] for r in rows]; n = len(re.findall(r'^- (?:stance|aggression|evidence|harm) \(', p, re.M))
        return json.dumps([[r['i'], *([-1 if NO in r['글'] else 1, -.5, -.5][:n - 1]), 1 if 'HARMFUL' in r['글'] else -1] if NO in r['글'] or YES in r['글'] else [r['i']] for r in rows])


def make(**k):
    d, s = tempfile.mkdtemp(), tempfile.mkdtemp(); db(d); pts = [dict(p, text=p['text'] + ' ' + (NO if p['scores']['stance'] < 0 else YES)) for p in POOL]; op._save(os.path.join(s, 'guns.json'), ps.prepare(dict(scored_by='시험', points=pts), SPEC))
    ai = AI(**k); S = ps.Samples(s); return s, d, ai, S, fill.Filler(S, ai, d, '가짜 AI')


def go(S, basis, comments=(), count=None, filler=None, **k): return cm.compare(S, basis, '총기 규제', A, comments, count, **dict(dict(issue='guns', rounds=300, filler=filler), **k))


def test_only_what_is_missing():
    s, d, ai, S, F = make(); a = go(S, 'us', count=90); assert a['selection']['short'] and a['needs'] and a['fill'] is None and not ai.read
    enough = go(S, 'us', count=10, filler=F); assert enough['fill'] is None and not ai.read                     # 충분하면 AI를 부르지 않는다
    b = go(S, 'us', count=90, filler=F); assert b['selection']['selected'] == 90 and not b['needs'] and {x['status'] for x in b['fill']['needs']} == {'filled'}
    asked = ' '.join(ai.read); assert asked.count(NO) > asked.count(YES) and asked.count('weather') < 10                                    # 모자란 쪽(반대)을 먼저 읽는다
    assert abs(b['selected_share'] - b['ratio']['share']) < .02


def test_ratio_and_judgement_do_not_move():
    s, d, ai, S, F = make(); before = S.all['guns']['base'], S.all['guns']['estimate']; few = talk(38) + talk(2, -1, start=50)
    x = [go(S, b, few) for b in cm.BASES]; c0 = [(c['community'], c['share']) for c in x[3]['communities']]; F.stock('guns', 60, 400); y = [go(ps.Samples(s), b, few) for b in cm.BASES]
    assert sum(p.get('found_by') == 'fill' for p in S.all['guns']['points']) > 20 and (S.all['guns']['base'], S.all['guns']['estimate']) == before
    strip = lambda r: [{k: v for k, v in g.items() if k != 'available'} for g in r['regions'] + r['unsure']]
    for a, b in zip(x, y): assert a['ratio'] == b['ratio'] and strip(a) == strip(b)
    assert [(c['community'], c['share']) for c in y[3]['communities']] == c0
    f = {'years': [2025, 2026]}; assert go(S, 'us', count=5, filters=f)['ratio'] == go(ps.Samples(s), 'us', count=5, filters=f)['ratio'] and go(S, 'us', count=5, filters=f)['ratio']['n'] == 60     # 채운 글은 세지 않는다


def test_kept_and_not_read_twice():
    s, d, ai, S, F = make(); go(S, 'us', count=90, filler=F); first = list(ai.read); assert len(first) == len(set(first))
    T = ps.Samples(s); G = fill.Filler(T, ai, d, '가짜 AI'); r = go(T, 'us', count=90, filler=G); assert r['fill'] is None and len(r['points']) == 90 and ai.read == first       # 저장한 것만으로 충분하다
    G.stock('guns', 90, 400); assert len(ai.read) == len(set(ai.read)) > len(first)
    kept = T.filled('guns'); assert not any('HARMFUL' in p['text'] or 'weather' in p['text'] for p in kept['points']) and {'off', 'harm'} <= set(kept['read'].values())
    assert all(p['scored_by'] == '가짜 AI' and 'harm' not in p['scores'] and p['on'] for p in kept['points'])


def test_stock_target():
    s, d, ai, S, F = make(); m = fill.stock_needs(S.all['guns']); assert [n['need'] for n in m] == [65, 75]       # 기본 목표는 찬성 100, 반대 100
    r = F.stock('guns', 50); assert not fill.stock_needs(S.all['guns'], 50) and [x['found'] >= x['need'] for x in r['needs']] == [True, True]


def test_says_when_it_cannot_fill():
    s, d, ai, S, F = make(); r = go(S, 'us', count=400, filler=F); assert r['selection']['short'] and '자료 부족' in r['note'] and F.fill('guns', r['needs'])['read'] <= 100
    r = F.stock('guns', 500, 5000); assert {x['status'] for x in r['needs']} == {'not_in_db'} and len({p['id'] for p in S.all['guns']['points']}) == len(S.all['guns']['points'])
    s, d, ai, S, F = make(); F.max_read = 10; r = go(S, 'us', count=90, filler=F); assert r['fill']['read'] == 10 == len(ai.read) and 'read_limit' in {x['status'] for x in r['fill']['needs']}
    s, d, ai, S, F = make(broken=True); r = go(S, 'us', count=90, filler=F); assert r['fill']['needs'][0]['status'] == 'ai_error' and r['points'] and not S.filled('guns')['read']
    s, d, ai, S, F = make(); F.ask = None; r = go(S, 'us', count=90, filler=F); assert {x['status'] for x in r['fill']['needs']} == {'no_ai'} and r['points']


def test_regions_and_filters():
    s, d, ai, S, F = make(); r = go(S, 'absent', talk(60), filler=F); assert r['regions'] and len([p for p in r['points'] if p['scores']['stance'] < 0]) > 25 and r['fill']['added']
    s, d, ai, S, F = make(); r = go(S, 'us', talk(20), count=20, filters={'side': 'opposite', 'axes': {'aggression': 'low', 'evidence': 'low'}, 'length': [0, 200]}, filler=F); assert len(r['points']) == 20 and all(p['scores']['stance'] < 0 and p['scores']['evidence'] < 0 for p in r['points'])
    db(d, '레딧', 60, 1000); F._found.clear(); r = go(S, 'community', count=10, filters={'community': 'reddit'}, filler=F); assert len(r['points']) == 10 and {p['source']['file'] for p in r['points']} == {'커뮤니티_레딧'} and r['communities'][0]['share'] is None
    r = go(S, 'us', count=10, filters={'community': 'reddit'}); assert len(r['points']) == 10 and '비율을 낼 수 없어요' in r['note']
    assert go(S, 'us', count=10, filters={'tags': '비상 연락'}, filler=F)['fill']['needs'][0]['status'] == 'needs_tags'


def test_reversed_axis():
    s, d, ai, S, F = make(); ax = [dict(id='view', low='규제하자', high='풀자')]; ask = lambda p: '{"issue": "guns", "axes": {"view": ["stance", -1]}}'
    r = cm.compare(S, 'us', '총기 규제', ax, count=30, filters={'axes': {'view': 'high'}}, issue='guns', ask=ask, filler=F); assert len(r['points']) == 30 and {p['scores']['view'] > 0 for p in r['points']} == {True} and sum(p.get('found_by') == 'fill' for p in r['points']) >= 5


def test_new_issue():
    s, d, ai, S, F = make(); db(d, '노스트르', 90, 2000, None); new = F.start('얼룩말 규제', A); assert new['issue'] in S.all and all('HARMFUL' not in p['text'] for p in new['points'])
    T = ps.Samples(s); r = cm.compare(T, 'us', '얼룩말 규제', A, count=30, filler=fill.Filler(T, ai, d, '가짜 AI')); assert len(r['points']) == 30 and r['issue'] == new['issue']
    assert r['ratio']['share'] == new['estimate']['share']


def test_rank():
    t = ['the weather is nice', 'criminals ignore the law anyway', 'phones in class', 'criminals ignore rules and laws']; assert set(fill.rank(t, ['criminals ignore every law', 'rules do not stop criminals'])[:2]) == {1, 3} and fill.rank(t, []) == [0, 1, 2, 3]


if __name__ == '__main__':
    for k, f in list(globals().items()):
        if k.startswith('test_'): f(); print('ok', k)
