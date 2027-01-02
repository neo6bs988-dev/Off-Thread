"""지어낸 제목과 글로 확인한다. 실행: python3 test_issue_list.py"""
import os, sqlite3, subprocess, sys, tempfile
import issue_list as il
from test_pick_sides import community, debates


def test_group():
    T = [(t, 0, 0) for t in ('Should weed be legal?', 'Should marijuana be legalized?', 'Marijuana should be illegal', 'Should zoos be banned?', 'Zoos should be legal')]
    G = {tuple(sorted(k)): len(t) for k, t in il.group(T)}; assert G[('marijuana',)] == 3 and sum(v for k, v in G.items() if 'zoo' in k or 'zoos' in k) == 2, G


def test_from_titles_to_list():
    d = tempfile.mkdtemp(); debates(d, [('Should zoos be banned?', 'support', 'text one'), ('We should ban zoos', 'oppose', 'text two'), ('Should zoos be legal?', 'support', 'x'), ('Is pizza good?', 'support', 'x'), ('Should the minimum wage rise?', 'support', 'x')])
    community(d, ['zoos are cruel places, story %d of many' % i for i in range(5)] + ['nothing about that here at all today %d' % i for i in range(5)])
    assert len(il.titles(d)) == 3                     # should를 묻지 않는 제목과 시험용으로 떼어 둔 안건은 뺀다
    out = os.path.join(d, 'x.tsv'); subprocess.run([sys.executable, 'issue_list.py', d, out, '--min-posts', '5'], check=True, capture_output=True); rows = open(out, encoding='utf-8').read().splitlines()
    assert len(rows) == 2 and rows[1].split('\t')[1:3] == ['3', '5'] and rows[1].startswith('Should'), rows


if __name__ == '__main__':
    for k, f in list(globals().items()):
        if k.startswith('test_'): f(); print('ok', k)
