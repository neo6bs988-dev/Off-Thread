"""지어낸 댓글로 확인한다. 실행: python3 test_comparison.py"""
import json, os, tempfile
import comparison as cm, corrected_points as cp, opinion_points as op, prepared_samples as ps
A = [dict(id='stance', name='입장', low='반대', high='찬성'), dict(id='aggression', name='공격성', low='온건', high='공격적'), dict(id='evidence', name='근거 수준', low='주장만', high='근거 제시')]
SPEC = dict(issue='guns', topic='총기 규제', axes=A, correction=dict(axis='stance')); B, H = '커뮤니티_블루스카이', '커뮤니티_해커뉴스_사회이슈'


def pt(i, s, a=-.5, e=-.5, f=B, **k): return dict(dict(id='p%03d' % i, text='지어낸 글 %d ' % i * 9, context=None, year=2026 if i % 2 else 2025, source=dict(file=f), group='미상', scores=dict(stance=s, aggression=a, evidence=e)), **k)


# 블루스카이는 찬성 30 반대 10, 해커뉴스는 찬성 5 반대 15. 반대의 절반은 근거를 댄다
POOL = [pt(i, 1, [-1, .5][i % 2]) for i in range(30)] + [pt(100 + i, -1, e=[-1, 1][i % 2]) for i in range(10)] + [pt(200 + i, 1, f=H) for i in range(5)] + [pt(300 + i, -1, e=[-1, 1][i % 2], f=H) for i in range(15)] + [pt(400 + i, 0) for i in range(4)]
DIR = tempfile.mkdtemp(); op._save(os.path.join(DIR, 'guns.json'), ps.prepare(dict(scored_by='시험', points=POOL), SPEC)); S = ps.Samples(DIR)
def talk(n, s=1, e=-.5, start=0, **k): return [pt(1000 + start + i, s, [-1, .5][i % 2] if s > 0 else -.5, e, text='댓글창의 댓글 %d' % (start + i), **k) for i in range(n)]
def go(basis, comments=(), count=None, axes=A, **k): return cm.compare(S, basis, '총기 규제', axes, comments, count, **dict(dict(issue='guns', rounds=300), **k))
def sides(r): return {cp.side(p, 'stance') for p in r['points']}
def fails(f, *a, **k):
    try: f(*a, **k)
    except ValueError: return True


def test_same_shape():
    R = [go(b, talk(20)) for b in cm.BASES]; assert all(set(r) == set(R[0]) for r in R)
    assert all(not any(k[0] == '_' for k in x) for r in R for x in r['regions'] + r['unsure'])
    json.dumps(R)                                                                    # numpy 값이 섞이면 저장할 수 없다


def test_us_is_the_existing_estimate():
    a, b = go('us', count=20), S.serve('총기 규제', A, 20, issue='guns'); assert {p['id'] for p in a['points']} == {p['id'] for p in b['points']}
    assert a['is_us_estimate'] and a['ratio']['share'] == b['correction']['estimate']['share'] and a['usage']['calls'] == 0
    for f in ({'axes': {'aggression': 'low'}}, {'community': 'bluesky'}, {'years': [2026, 2026]}): r = go('us', count=10, filters=f); assert r['points'] and not r['is_us_estimate']
    assert go('us', count=10, filters={'length': [0, 999]})['is_us_estimate']         # 길이는 보여 줄 글만 가린다


def test_absent_and_lacking():
    r = go('absent', talk(30)); x = r['regions'][0]; assert x['box']['stance'] == [-1, -.5] and x['count'] == 0 and x['of'] == 30 and x['clear'] and {cp.side(p, 'stance') for p in r['points'] if p['region'] == 0} == {-1}
    assert r['selection']['requested'] == 30
    few = talk(38) + talk(2, -1, start=50); r = go('lacking', few); assert r['regions'][0]['count'] == 2 and sides(r) == {-1}
    r = go('absent', talk(20) + talk(12, -1, -1, 50)); x = r['regions'][0]; assert x['box']['stance'] == [-1, -.5] and x['box']['evidence'][0] >= 0      # 반대는 있지만 근거를 댄 반대가 없다
    assert all(p['scores']['evidence'] == 1 for p in r['points'] if p['region'] == 0)


def test_too_few_comments_are_not_called_missing():
    r = go('absent', talk(2)); assert not r['regions'] and not r['points'] and r['unsure'] and '우연' in r['note']
    even = talk(10) + talk(5, -1, -1, 50) + talk(5, -1, 1, 70); assert not go('absent', even)['regions'] and not go('lacking', even)['regions']


def test_own_thread_is_not_outside():
    mine = [dict(p) for p in POOL if p['scores']['stance'] == 1][:10]; r = go('us', mine, 50); assert not {p['id'] for p in r['points']} & {p['id'] for p in mine} and r['left']['pool'] == len(POOL) - 10
    copied = [dict(p, id='x') for p in mine]; assert go('us', copied, 50)['left']['pool'] == len(POOL) - 10


def test_filters_stack():
    r = go('us', talk(20), filters={'side': 'opposite', 'axes': {'evidence': 'high'}, 'community': ['hackernews']}); assert sides(r) == {-1} and {p['source']['file'] for p in r['points']} == {H} and {p['scores']['evidence'] for p in r['points']} == {1}
    n = [x['left'] for x in r['left']['steps']]; assert n == sorted(n, reverse=True) and n[-1] == r['left']['after'] == len(r['points'])
    assert sides(go('us', talk(20), filters={'side': 'same'})) == {1} and sides(go('us', count=9, filters={'axes': {'stance': 'middle'}})) == {0}
    assert all(p['year'] == 2026 for p in go('us', count=9, filters={'years': [2026, 2026]})['points']) and {p['source']['file'] for p in go('us', count=9, filters={'not_community': 'bluesky'})['points']} == {H}
    assert not go('us', count=9, filters={'length': [0, 3]})['points'] and '필터' in go('us', count=9, filters={'community': 'reddit'})['note']


def test_filter_limits_the_regions():
    f = {'axes': {'evidence': 'high'}}; r = go('absent', talk(30), filters=f); x = r['regions'][0]; assert x['judged_on'] == 'region' and x['available'] == 12 and {p['scores']['evidence'] for p in r['points']} == {1} and sides(r) == {-1}
    small = go('absent', talk(10), filters=f); assert small['regions'] and small['points']                  # 반대 전체가 없으면, 수가 적은 '근거 있는 반대'도 없다고 말할 수 있다
    r = go('lacking', talk(38) + talk(2, -1, 1, 50), filters=f); x = r['regions'][0]; assert x['judged_on'] == 'region_and_filters' and x['box']['evidence'] == [.5, 1] and x['count'] == 2 and not any('근거' in w for w in x['words'])
    r = go('absent', talk(30), filters={'community': 'hackernews'}); assert r['ratio'] == dict(source='community_posts', share=.25, low=None, high=None, n=20) and {p['source']['file'] for p in r['points']} == {H}
    assert '자료 부족' in go('absent', talk(30), filters={'community': 'hackernews', 'years': [2026, 2026]})['note']


def test_unknown_values_are_counted_not_guessed():
    r = go('us', count=9, filters={'tags': ['비상 연락']}); assert not r['points'] and r['left']['steps'][0]['unknown'] == len(POOL)
    r = go('us', count=9, filters={'group': ['학생']}); assert not r['points'] and r['left']['steps'][0]['unknown'] == len(POOL)
    t = ps.Samples(DIR); [p.update(tags=['비상 연락'] if p['scores']['stance'] == -1 else []) for p in t.all['guns']['points']]
    f = dict(issue='guns', rounds=300, filters={'tags': '비상 연락'}); both = talk(20) + talk(10, -1, -1, 50) + talk(10, -1, 1, 70)      # 반대는 있다. 그 이유를 말한 반대가 있는지만 다르다
    r = cm.compare(t, 'absent', '총기 규제', A, [dict(c, tags=[]) for c in both], **f); assert r['regions'][0]['judged_on'] == 'region_and_filters' and sides(r) == {-1}
    assert not cm.compare(t, 'absent', '총기 규제', A, both, **f)['regions']                 # 댓글창에 태그가 없으면 '없다'고 말하지 않는다


def test_community():
    r = go('community', count=40); c = {x['community']: x for x in r['communities']}; assert c['bluesky']['share'] == .75 and c['hackernews']['share'] == .25 and r['ratio'] is None
    for f, want in ((B, .75), (H, .25)):
        s = [cp.side(p, 'stance') for p in r['points'] if p['source']['file'] == f]; assert abs(s.count(1) / (s.count(1) + s.count(-1)) - want) < .06
    assert len(go('community', count=10, filters={'community': 'nostr'})['points']) == 0


def test_side_and_preset():
    assert '같은 수' in go('us', talk(5) + talk(5, -1, start=50), filters={'side': 'opposite'})['note']
    m = go('us', talk(3) + talk(2, -1, start=50), filters={'side': 'opposite'})['majority']; assert m == dict(side=1, high=3, low=2, clear=False)
    r = go('us', talk(20), preset='calm_opposite'); assert sides(r) == {-1} and all(p['scores']['evidence'] >= 0 and p['scores']['aggression'] <= -.5 for p in r['points'])
    r = go('us', talk(20), preset='calm_opposite', filters={'side': 'same', 'axes': {'evidence': 'low'}}); assert sides(r) == {1} and r['filters']['axes'] == {'aggression': [-1, -.5], 'evidence': [-1, -.5]}


def test_reversed_axis():
    ax = [dict(id='view', low='규제하자', high='풀자')]; ask = lambda p: '{"issue": "guns", "axes": {"view": ["stance", -1]}}'; c = [dict(p, scores=dict(view=-1)) for p in talk(30)]
    r = go('absent', c, axes=ax, ask=ask); assert r['regions'][0]['box'] == {'view': [.5, 1]} and {p['scores']['view'] for p in r['points']} == {1}
    assert abs(r['ratio']['share'] + go('us', count=5)['ratio']['share'] - 1) < 1e-9 and r['ratio']['low'] < r['ratio']['share'] < r['ratio']['high']
    c = {x['community']: x['share'] for x in go('community', count=10, axes=ax, ask=ask)['communities']}; assert c == dict(bluesky=.25, hackernews=.75)


def test_scores_missing_comments():
    c = talk(18) + [dict(id='new%d' % i, text='새 댓글 %d' % i) for i in range(4)] + [dict(id='off', text='딴소리', on=False)]; seen = []
    def ask(p): seen.append(p); return '[[0,-1,-1,1],[1],[2,1,null,null]]' if len(seen) == 1 else '[]'      # 네 개 가운데 하나는 다시 물어도 답이 없다
    r = go('absent', c, ask=ask); assert r['counts'] == dict(comments=23, opinions=20, failed=1) and '딴소리' not in ''.join(seen)
    assert fails(go, 'absent', c)


def test_bad_input():
    assert all(fails(go, 'us', talk(3), filters=f) for f in ({'모름': 1}, {'axes': {'없는축': 'low'}}, {'axes': {'stance': 'up'}}, {'axes': {'stance': [1, -1]}}, {'side': 'left'}, {'community': 'x'}, {'years': 'low'}))
    assert fails(go, '모름', talk(3)) and fails(go, 'absent') and fails(go, 'us', filters={'side': 'same'}) and fails(go, 'us', preset='모름') and fails(go, 'us', axes=A[1:], count=3) and fails(cm.compare, S, 'us', '다른 안건', A, count=3, issue='없는안건')


if __name__ == '__main__':
    for k, f in list(globals().items()):
        if k.startswith('test_'): f(); print('ok', k)
