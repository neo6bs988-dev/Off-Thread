#!/bin/bash
# 새 글 더하기: bash update.sh 7   (지난 7일). 원본_커뮤니티모으기.tar.gz를 풀어 raw/와 hnold/가 있는 폴더에서 실행. 필요한 것: python3
set -e; N=${1:-7}; export DB_OUT=${DB_OUT:-./out/}; mkdir -p $DB_OUT
python3 collect.py bsky --days $N & python3 collect.py se --days $N & python3 collect.py hn & python3 collect.py lemmy --sort TopWeek --minutes ${LEMMY_MIN:-30} & wait
python3 prune.py; python3 parents.py; python3 stats.py
for n in bluesky lemmy stackexchange hackernews; do python3 build.py $n; done
# 새 글이 안건과 관련 있는지 판정 (quality/README.md, 모델 파일이 있을 때만)
if [ -f quality/m/ModernBERT-base-zeroshot-v2.0/model.onnx ]; then DB_OUT=$(realpath $DB_OUT)/; export DB_OUT; cd quality; [ -f sc_0.jsonl ] && cat sc_*.jsonl >> done_all.jsonl && rm sc_*.jsonl; python3 cand.py; (python3 score.py 0 & python3 score.py 1 & wait); python3 apply.py; fi
