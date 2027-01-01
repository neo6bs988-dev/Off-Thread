"""커뮤니티 글을 채점한 뒤, 찬반 비율을 추정한 여론에 맞춰 '인터넷 전반' 점을 고른다. 점 하나는 실제 글 하나다.

실행: find spec.json 후보.json --db 폴더  ->  opinion_points.py prompts / merge 로 채점  ->  correct 점.json spec.json 보정점.json
코드에서: run(spec, ask, db_dir)
형식과 한계는 CORRECTED.md 참고.
"""
import argparse, copy, html, json, os, random, re, sqlite3, sys
from concurrent.futures import ThreadPoolExecutor
import opinion_points as op

COMMUNITY = {'블루스카이': 'b', '해커뉴스_사회이슈': 'h', '트루스소셜': 't', '노스트르': 'n'}    # 보정식이 특성을 배운 네 곳만 쓴다
LEARNED = dict(tariffs='관세 인상', drugs='대마초 합법화', ai_rules='AI 규제 강화', healthcare='정부의 의료보험 보장', unions='노동조합', nuclear='원자력 발전 확대',
               school_choice='사립학교 바우처·학교 선택제', guns='총기 규제 강화', gaza='미국의 이스라엘 지원', death_penalty='사형', ukraine='미국의 우크라이나 군사 지원',
               gambling='스포츠 베팅·도박', abortion='임신중지', immigration='불법 체류 이민자 추방', vaccines='백신 의무화', books='공립학교의 책 제한',
               religion='공립학교에 종교 들이기', school_phones='학교 휴대폰 금지', police='경찰 개혁(면책 특권)', remote_work='재택근무', trans_rights='트랜스젠더 선수 출전 제한',
               self_driving='무인 자동차·택시')                                    # 식이 여론조사로 배운 안건
CAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'calibration', 'composition')


def check(spec):
    c = spec.get('correction') or {}
    if c.get('axis') not in [a['id'] for a in spec['axes']]: raise ValueError('correction.axis가 axes에 없어요')
    if c.get('progressive') not in ('high', 'low', 'none'): raise ValueError("correction.progressive는 high, low, none 중 하나예요")
    bad = set(c.get('same_polls') or []) - set(LEARNED)
    if bad: raise ValueError('correction.same_polls에 모르는 안건이 있어요: %s' % sorted(bad))
    return c


def same_polls(spec):
    """추정할 안건과 같은 주제라서 배우는 데서 뺄 여론조사. 모르면 섞일 수 있으니 계산하지 않고 멈춘다."""
    c, k = check(spec), spec.get('issue')
    if 'same_polls' not in c and k not in LEARNED:
        raise ValueError('correction.same_polls가 필요해요. 배운 안건 가운데 이 안건과 같은 주제를 적고, 없으면 []로 두세요')
    return sorted(set(c.get('same_polls') or []) | ({k} & set(LEARNED)))


def find(spec, db_dir):
    """커뮤니티마다 같은 수만큼 무작위로 뽑는다. 봇, 링크만 옮긴 글, 되풀이된 글, 같은 문구를 돌려쓴 글, 찬반 표현으로 찾은 글은 뺀다."""
    op.check_spec(dict(spec, search=spec.get('search') or [['-']]))
    if spec.get('correction'): check(spec)
    o = dict(dict(per_community=50, seed=1, exclude=['트루스소셜']), **spec.get('options', {})); items, matched, seen, runs = [], 0, set(), set()
    if not spec.get('issue') and not spec.get('search'): raise ValueError('issue나 search가 필요해요')
    clean = lambda t: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>|https?://\S+', ' ', t or ''))).strip()
    for name in COMMUNITY:
        if name in o['exclude']: continue                # 트루스소셜은 약관이 자동 수집을 금지해서 기본으로 뺀다
        path = os.path.join(db_dir, '커뮤니티_%s.db' % name)
        if not os.path.exists(path): continue
        c = sqlite3.connect('file:%s?mode=ro&immutable=1' % path, uri=True)
        cols = {r[1] for r in c.execute('pragma table_info(post_meta)')}
        where = '''p.lang = 'en' and coalesce(m.bot_label, 0) = 0 and coalesce(m.link_share, 0) = 0 and coalesce(m.repeat_n, 1) < 3
          and length(p.text) between 40 and 900 ''' + ("and coalesce(m.stance_query, '') = '' " if 'stance_query' in cols else '')
        # 먼저 번호와 본문만 훑고, 뽑힌 글만 나머지를 읽는다. cross join은 작은 표부터 읽게 하는 표시다
        if spec.get('issue'):
            rows = c.execute("select p.id, p.text from (select distinct post_id from post_issues where issue = ? and basis = '글') i cross join posts p on p.id = i.post_id "
                             'cross join post_meta m on m.post_id = p.id where ' + where + 'order by p.id', (spec['issue'],)).fetchall()
        else:
            res, like, arg = [op._re(g) for g in spec['search']], '', []
            for g in spec['search']:                     # 정규식보다 빠른 LIKE로 먼저 거른다. 여러 단어로 된 말은 첫 단어만 본다
                like += 'and (' + ' or '.join('p.text like ?' for _ in g) + ') '; arg += ['%' + w.split()[0] + '%' for w in g]
            rows = [r for r in c.execute('select p.id, p.text from posts p cross join post_meta m on m.post_id = p.id where ' + where + like + 'order by p.id', arg) if all(x.search(r[1]) for x in res)]
        matched += len(rows); random.Random('%s-%s' % (o['seed'], name)).shuffle(rows); k = 0
        for pid, text in rows:
            t = clean(text)
            w = re.findall(r'\w+', t.lower()); run = {tuple(w[i:i + 8]) for i in range(len(w) - 7)}
            if len(t) < 30 or t.lower() in seen or run & runs: continue      # 여덟 단어가 이어서 똑같으면 같은 문구를 돌려쓴 글로 본다
            seen.add(t.lower()); runs |= run; k += 1
            uid, year, lang, kind, grp, conf, sn, su, sl, title, parent = c.execute('''select p.uid, p.year, p.lang, p.kind, p.grp, p.grp_confidence, s.name, s.url, s.license,
              (select title from contexts x where x.context_id = p.context_id), (select target_excerpt from post_links l where l.post_id = p.id limit 1)
              from posts p join sources s using(source_id) where p.id = ?''', (pid,)).fetchone()
            items.append(dict(id=uid, text=t, text_cut=False, context=clean(parent or (title if COMMUNITY[name] == 'h' else ''))[:200] or None, kind=kind, genre='커뮤니티',
                              group=grp, group_confidence=conf, year=year, lang=lang, source=dict(file='커뮤니티_' + name, name=sn, url=su, license=sl)))
            if k == o['per_community']: break
    if not items: raise ValueError('찾은 글이 없어요')
    random.Random(o['seed']).shuffle(items)              # 채점하는 쪽이 어느 커뮤니티인지 모르게 섞는다
    return dict(spec=dict(spec, search=spec.get('search') or [['-']]), matched=matched, items=items)


def side(p, axis):
    v = p['scores'][axis]
    return 0 if not v else (1 if v > 0 else -1)           # 0점과 null은 찬반을 셀 때 뺀다


def counts(points, axis):
    """커뮤니티별 (찬성 수, 찬반이 드러난 수)"""
    out = {}
    for f, c in COMMUNITY.items():
        s = [side(p, axis) for p in points if p['source']['file'] == '커뮤니티_' + f]
        out[c] = (s.count(1), s.count(1) + s.count(-1))
    return out


def estimate(cells, spec):
    """진보·보수 비율 식으로 축의 high 쪽 비율을 추정한다. 같은 안건의 여론조사는 배우는 데서 뺀다."""
    sys.path.insert(0, CAL)
    import numpy as np, evaluate as e
    out = same_polls(spec)
    m, sign = e.m, dict(high=1, low=-1, none=0)[spec['correction']['progressive']]
    tr = [k for k in e.K if k not in out]; rng = np.random.default_rng(0)
    pr = m.prior([e.PARTY[k][0] * e.SIGN[k] for k in tr if k in e.PARTY and e.SIGN[k]])
    lc = {k: e.PARTY[k] if k in e.PARTY else m.draws(pr, e.SIGN[k], e.POLL[k], rng) for k in tr}
    lp = m.log_prior(pr, sign); without = m.predict(lp)
    for j, c in enumerate(e.COM):
        if cells[c][1]: lp = lp + m.evidence(m.learn([(m.table(*e.CELL[k][j]), lc[k]) for k in tr], e.BETA[j]), m.table(*cells[c]))
    r = m.predict(lp)
    return dict(share=round(float(r[0]), 3), low=round(float(r[1]), 3), high=round(float(r[2]), 3), without_posts=round(float(without[0]), 3), polls_left_out=out)


def spread(pool, n, rng):
    """커뮤니티를 돌아가며 하나씩 뽑아 n개를 채운다"""
    by = {}
    for p in rng.sample(pool, len(pool)): by.setdefault(p['source']['file'], []).append(p)
    out = []
    while len(out) < n:
        for f in sorted(by):
            if by[f] and len(out) < n: out.append(by[f].pop())
    return out


def correct(data, spec, est=None):
    """채점된 점에서 high : low 비율이 추정값과 같아지도록 고른다. 글을 만들거나 복사하지 않는다."""
    ax, pts = check(spec)['axis'], data['points']; cells = counts(pts, ax); est = est or estimate(cells, spec)
    P, N, Z = ([p for p in pts if side(p, ax) == s] for s in (1, -1, 0)); q = est['share']
    if not P or not N: raise ValueError('한쪽 의견이 0개라 비율을 맞출 수 없어요. 글을 더 모아야 해요')
    total = min(len(P) / q, len(N) / (1 - q)); a, b = min(len(P), round(total * q)), min(len(N), round(total * (1 - q)))
    z = round(len(Z) * (a + b) / (len(P) + len(N)))      # 가운데·알 수 없음은 추정할 수 없어 원래 비율대로 남긴다
    rng = random.Random(spec.get('options', {}).get('seed', 1)); keep = {p['id'] for s, n in ((P, a), (N, b), (Z, z)) for p in spread(s, n, rng)}
    out = copy.deepcopy({k: v for k, v in data.items() if k not in ('points', 'usage')}); out['points'] = [p for p in pts if p['id'] in keep]
    sel = counts(out['points'], ax)
    out['counts'].update(points=len(out['points']), null_by_axis={x['id']: sum(p['scores'][x['id']] is None for p in out['points']) for x in spec['axes']},
                         by_group={g: sum(p['group'] == g for p in out['points']) for g in out['counts']['by_group']})
    out['correction'] = dict(axis=ax, corrected_axes=[ax], uncorrected_axes=[x['id'] for x in spec['axes'] if x['id'] != ax], estimate=est, before=round(len(P) / (len(P) + len(N)), 3),
                             after=round(a / (a + b), 3), points_before=len(pts), dropped=len(pts) - len(out['points']), counts_before=cells, counts_after=sel, few=a + b < 30)
    out['note'] = '%s 축의 양쪽 비율만 추정한 미국 여론에 맞췄어요. 다른 축의 분포는 여론조사로 보정한 값이 아니에요.' % next(x.get('name', ax) for x in spec['axes'] if x['id'] == ax)
    return out


def score(spec, ask, db_dir, scored_by='AI', tries=2, workers=6, done=None):
    """찾기와 채점. 보정 전 점을 돌려준다. 답이 빠진 글만 다시 묻는다. done은 {글 id: 답}이고, 여기 있는 글은 묻지 않고 새 답을 더한다."""
    f = find(spec, db_dir); done = {} if done is None else done; ans = {i: done[x['id']] for i, x in enumerate(f['items']) if x['id'] in done}
    for _ in range(tries):
        left = [i for i in range(len(f['items'])) if i not in ans]
        if not left: break
        jobs = list(op.score_prompts(f['spec'], [f['items'][i] for i in left]))
        with ThreadPoolExecutor(workers) as ex: got = list(ex.map(lambda p: ask(p[1]), jobs))
        for (k, _), r in zip(jobs, got):
            ids = left[k:k + op.STEP]
            for i, v in op.read_answer(r[0] if isinstance(r, tuple) else r, len(ids), spec['axes'])[0].items(): ans[ids[i]] = v
    done.update({f['items'][i]['id']: v for i, v in ans.items()})
    return op.export(f, ans, scored_by)


def run(spec, ask, db_dir, scored_by='AI', tries=2):
    """찾기, 채점, 보정까지. (보정 전 점, 보정한 점)을 돌려준다."""
    raw = score(spec, ask, db_dir, scored_by, tries)
    return raw, correct(raw, spec)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd', required=True)
    a = sub.add_parser('find'); a.add_argument('spec'); a.add_argument('out'); a.add_argument('--db', required=True)
    a = sub.add_parser('correct'); a.add_argument('points'); a.add_argument('spec'); a.add_argument('out')
    o = ap.parse_args(); s = op._load(o.spec)
    if o.cmd == 'find': r = find(s, o.db); print('맞은 글 %d개 중 후보 %d개' % (r['matched'], len(r['items'])))
    else: r = correct(op._load(o.points), s); print(json.dumps(r['correction'], ensure_ascii=False))
    op._save(o.out, r)
