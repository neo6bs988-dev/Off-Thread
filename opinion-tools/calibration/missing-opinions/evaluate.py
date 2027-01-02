"""비교 기준 lacking과 absent가 빈 곳을 제대로 알리는지 확인한다. 실행: python3 evaluate.py 표본_폴더 > result.json

안건마다 채점한 댓글 전체를 '참 분포'로 두고, 거기서 바깥 글(표본과 같은 수)과 가짜 댓글창을 따로 뽑는다.
  none  참 분포 그대로 뽑은 댓글창. 여기서 뚜렷하다고 하면 잘못 알린 것
  gone  찬성과 반대 가운데 한쪽을 모두 뺀 댓글창. absent가 그쪽을 뚜렷하다고 해야 맞다
  few   한쪽을 넷 중 하나만 남긴 댓글창. absent나 lacking이 그쪽을 알려야 맞다
점수만으로 하는 시험이라, 채점이 틀리거나 추정한 찬반 비율이 틀려서 생기는 잘못은 재지 못한다.
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'scoring'))
import comparison as cm, corrected_points as cp, prepared_samples as ps

SIZES, TRIES, ROUNDS = (10, 20, 40, 80), 12, 400


def one(job):
    name, s = job; ax, z, rate = s['correction']['axis'], s['base']['neutral'], s['estimate']; P = [{k: v for k, v in p.items() if k != 'found_by'} for p in s['points']]; r = np.array([cp.side(p, ax) for p in P])
    if min((r == 1).sum(), (r == -1).sum()) < cm.MIN_SIDE: return name, None
    w, rng, rows = cm.weights(P, ax, rate['share'], z), np.random.default_rng(sum(name.encode())), []
    for t in range(TRIES):
        out = [P[i] for k in (1, -1, 0) if (r == k).any() for i in rng.choice(np.flatnonzero(r == k), (r == k).sum())]; lose = 1 if t % 2 else -1; part = list(cm.PARTS['high' if lose == 1 else 'low'])
        for kind, keep in (('none', 1), ('gone', 0), ('few', .25)):
            v = w * np.where(r == lose, keep, 1)
            for n in SIZES:
                talk = [P[i] for i in rng.choice(len(P), n, p=v / v.sum())]
                got = {b: [x for x in cm.scan(out, talk, s['axes'], ax, rate, z, b, rounds=ROUNDS, seed=t) if x['clear']] for b in ('absent', 'lacking')}
                hit = {b: any(x['box'][ax] == part for x in got[b]) for b in got}              # 입장 칸이 뺀 쪽과 같은 구역을 찾았나
                rows.append((kind, n, bool(got['absent']), bool(got['lacking']), hit['absent'], hit['absent'] or hit['lacking']))
    return name, rows


def main(folder):
    with ProcessPoolExecutor() as ex: done = list(ex.map(one, sorted(ps.Samples(folder).all.items())))
    R = [x for _, rows in done if rows for x in rows]; rate = lambda k, n, i: round(float(np.mean([x[i] for x in R if x[:2] == (k, n)])), 3)
    return dict(issues=[n for n, rows in done if rows], threads_per_cell=sum(x[:2] == ('none', 10) for x in R), rounds=ROUNDS,
                sizes=[dict(comments=n, false_absent=rate('none', n, 2), false_lacking=rate('none', n, 3), found_when_one_side_is_gone=rate('gone', n, 4), found_when_one_side_is_cut_to_a_quarter=rate('few', n, 5)) for n in SIZES])


if __name__ == '__main__': print(json.dumps(main(sys.argv[1]), ensure_ascii=False, indent=1))
