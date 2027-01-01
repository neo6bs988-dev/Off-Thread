"""배우는 자료 train.json을 만든다. 실행(data/issue-matrix 폴더에서): python3 ../../calibration/embedding-axis/build.py <벡터.npz>
글마다의 벡터는 넣지 않고 안건마다 (찬성 글 평균 − 반대 글 평균) 하나만 넣는다."""
import json, os, sys
import numpy as np
sys.path[:0] = ["embedding", "."]
import explore as e, variables as v
ask = {l.split("\t")[0]: l.split("\t")[1].strip() for l in open("embedding/sentences.tsv", encoding="utf-8")}; out = {}
for i, k in enumerate(e.K):
    x = e.yn[i]; c = {c: [int(v.C[k, c]["yes"]), int(v.C[k, c]["n"])] if (k, c) in v.C else [0, 0] for c in v.COM}
    out[k] = dict(topic=ask[k], cluster=str(e.cl[i]), poll=round(float(1 / (1 + np.exp(-v.S[k, "all", "all"]))), 4), cells=c, x=[round(float(a), 4) for a in x] if np.isfinite(x).all() else None)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "train.json"), "w", encoding="utf-8") as f: f.write("{\n" + ",\n".join(json.dumps(k) + ": " + json.dumps(a, ensure_ascii=False, separators=(",", ":")) for k, a in out.items()) + "\n}\n")
print(len(out), "안건,", sum(a["x"] is not None for a in out.values()), "개에 축 벡터")
