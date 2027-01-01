"""큰 파일을 64MB씩 나눠 받아 표준 출력으로 흘린다. 디스크에 남기지 않고, 끊기면 그 조각만 다시 받는다.

    python3 stream.py <주소> [앞에서 받을 바이트] | zstd -dc --long=31 | rg ...
"""
import collections, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

URL, STEP, AHEAD = sys.argv[1], 64 << 20, 8


def size():
    head = subprocess.run(['curl', '-sSLI', URL], capture_output=True, text=True, check=True).stdout.lower()
    return [int(l.split(':')[1]) for l in head.splitlines() if l.startswith('content-length')][-1]


def part(start, end):
    for wait in (0, 2, 5, 15, 30, 60, 120, 240):
        time.sleep(wait)
        r = subprocess.run(['curl', '-sSfL', '-m', '600', '-r', f'{start}-{end - 1}', URL], capture_output=True)
        if r.returncode == 0 and len(r.stdout) == end - start:
            return r.stdout
        print('다시 받기', start, r.stderr[-200:], file=sys.stderr, flush=True)
    raise SystemExit(f'받지 못한 조각: {start}')


total = size()
stop = min(total, int(sys.argv[2])) if len(sys.argv) > 2 else total
begin, queue = time.time(), collections.deque()
with ThreadPoolExecutor(AHEAD) as pool:
    starts = iter(range(0, stop, STEP))
    for s in starts:
        queue.append((s, pool.submit(part, s, min(s + STEP, stop))))
        if len(queue) < AHEAD:
            continue
        s, f = queue.popleft()
        sys.stdout.buffer.write(f.result())
        if s % (STEP * 16) == 0:
            print(f'{s / 1e9:.1f}/{stop / 1e9:.1f} GB, {time.time() - begin:.0f}초', file=sys.stderr, flush=True)
    for s, f in queue:
        sys.stdout.buffer.write(f.result())
print(f'다 받음 {stop / 1e9:.1f} GB, {time.time() - begin:.0f}초', file=sys.stderr)
