"""통계용 글을 지금 비율 그대로 3배, 10배로 늘리면 추정 범위가 얼마나 좁아지는지 계산한다. 실행: python3 gain.py [counts.json]
counts.json: {안건: {진보 쪽 방향, 커뮤니티별 [찬성 수, 찬반이 드러난 수]}}. 글 내용은 없다."""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', '..', 'scoring'))
import corrected_points as cp


def est(issue, cells, progressive):
    return cp.estimate(cells, dict(issue=issue, axes=[dict(id='stance')], correction=dict(axis='stance', progressive=progressive)))


if __name__ == '__main__':
    D, W = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, 'counts_before.json'))), {}
    for k, v in D.items():
        row = []
        for f in (0, 1, 3, 10):
            e = est(k, {c: (a * f, n * f) for c, (a, n) in v['cells'].items()}, v['progressive']); w = 100 * (e['high'] - e['low']); W.setdefault(f, []).append(w)
            row.append('%d배 %.0f%%(폭 %.0f)' % (f, 100 * e['share'], w))
        print(k, '찬반 글', sum(n for _, n in v['cells'].values()), '|', ' | '.join(row))
    print('평균 폭', {'%d배' % f: round(sum(v) / len(v), 1) for f, v in W.items()})
