"""비슷한 안건 묶음을 통째로 빼고 추정해 오차와 95% 범위를 확인한다. 실행: python3 evaluate.py → result.json"""
import json, os
import numpy as np, model as m
cur = json.load(open(os.path.join(m.HERE, '../../data/issue-matrix/current.json'))); old22 = set(json.load(open(os.path.join(m.HERE, '../more-posts/counts_after.json')))); R = {}
for k in m.K:
    t = m.TRAIN[k]; a, b = (m.predict(t['cells'], x, [k]) for x in (t['x'], None)); R[k] = dict(poll=round(100 * t['poll'], 1), new=[round(100 * a[i], 1) for i in ('share', 'low', 'high')], axis_used=a['axis_used'], zero_axis=round(100 * b['share'], 1), old=[round(100 * float(q), 1) for q in cur[k]['formula'][:3]])
    f = m.predict({c: (n - y, n) for c, (y, n) in t['cells'].items()}, t['x'] and [-q for q in t['x']], [k]); assert abs(f['share'] + a['share'] - 1) < .0011
cl = np.array([m.TRAIN[k]['cluster'] for k in m.K]); rng = np.random.default_rng(0)
def part(keys):
    keys = [k for k in m.K if k in keys]; q = np.array([R[k]['poll'] for k in keys]); g = lambda n: np.array([R[k][n] for k in keys]); N, O = g('new'), g('old'); en, eo = abs(N[:, 0] - q), abs(O[:, 0] - q); c = np.array([m.TRAIN[k]['cluster'] for k in keys]); ix = [np.where(c == u)[0] for u in dict.fromkeys(c)]; d = en - eo
    b = [d[np.concatenate([ix[i] for i in rng.integers(0, len(ix), len(ix))])].mean() for _ in range(5000)]; ins = lambda A: int(((A[:, 1] <= q) & (q <= A[:, 2])).sum())
    return dict(issues=len(keys), new=round(float(en.mean()), 1), old=round(float(eo.mean()), 1), new_minus_old=[round(float(a), 1) for a in (d.mean(), *np.percentile(b, [2.5, 97.5]))], new_right_side=round(float(((N[:, 0] > 50) == (q > 50)).mean()), 2), old_right_side=round(float(((O[:, 0] > 50) == (q > 50)).mean()), 2), new_inside=ins(N), old_inside=ins(O), new_width=round(float((N[:, 2] - N[:, 1]).mean())), old_width=round(float((O[:, 2] - O[:, 1]).mean())))
if __name__ == '__main__':
    S = {'전체': part(m.K), '축 벡터가 있는 안건': part([k for k in m.K if m.TRAIN[k]['x']]), '축 벡터가 없는 안건': part([k for k in m.K if not m.TRAIN[k]['x']]), '표본이 준비된 안건 22개': part(old22), '나머지': part(set(m.K) - old22)}; L = m.learned()
    S['배운 값(모든 안건)'] = dict(글_계수=[round(float(a), 3) for a in L['coef'][:3]], 축_계수=[round(float(a), 3) for a in L['coef'][3:]], 벌점=round(L['penalty'], 1), 반폭_로짓=round(L['half'], 2))
    json.dump(dict(summary=S, issues=R), open(os.path.join(m.HERE, 'result.json'), 'w'), ensure_ascii=False, indent=1); [print(k, a) for k, a in S.items()]; [print(k, R[k]) for k in m.K if k in old22]
