#!/bin/bash
# 레딧 월별 아카이브에서 정한 서브레딧의 글과 댓글만 남긴다. 원본은 저장하지 않는다.
#   bash reddit_get.sh 2025-12 raw
set -euo pipefail
M=$1; OUT=$2; HERE=$(cd "$(dirname "$0")" && pwd)
B=https://huggingface.co/datasets/Binxk/pushshift-reddit/resolve/main/original_dump
SUBS='moderatepolitics|NeutralPolitics|centrist|AskConservatives|Conservative|Libertarian|college|GenZ|Teachers|education|Parenting'
get() {
  python3 "$HERE/stream.py" "$B/$1" | zstd -dc --long=31 | rg -a "\"subreddit\":\"($SUBS)\"" > "$OUT/$2.part"
  mv "$OUT/$2.part" "$OUT/$2"
}
get "comments/RC_$M.zst" "RC_$M.jsonl" & C=$!
get "submissions/RS_$M.zst" "RS_$M.jsonl" & S=$!
wait $C; wait $S
