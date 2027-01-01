"""안건 문장과 읽어 둔 글을 벡터로 바꾼다. 실행: python3 embed.py <모델 폴더(model.onnx, tokenizer.json)> <안건행렬 폴더> <대표댓글 폴더> <출력.npz>
출력에는 글마다의 벡터가 있으므로 공개 폴더에 넣지 않는다.
이미 만들어진 공개 벡터를 먼저 찾아봤지만 우리 글과 겹치는 것이 없었다: ClickHouse 해커뉴스 벡터는 2021-10-03까지(글 번호 28,738,664까지)이고 우리 해커뉴스 글은 2025년부터, 블루스카이 벡터는 2025-07-13~08-09이고 우리 블루스카이 글은 2026년부터다. 그래서 같은 모델(all-MiniLM-L6-v2)로 만들었다."""
import glob, json, os, sys
import numpy as np, onnxruntime as ort, tokenizers
from tokenizers import Tokenizer
M, A, B, OUT = sys.argv[1:5]; tk = Tokenizer.from_file(M + "/tokenizer.json"); tk.truncation = tokenizers.Truncation(256); tk.padding = tokenizers.Padding(); tk = tk.compile(); S = ort.InferenceSession(M + "/model.onnx"); names = {i.name for i in S.get_inputs()}
def embed(T):
    o = np.argsort([len(t) for t in T]); E = [None] * len(T)
    for i in range(0, len(T), 64):
        ix = o[i:i + 64]; e = tk.encode_batch([T[j] for j in ix]); a = np.array([x.attention_mask for x in e]); f = dict(input_ids=np.array([x.ids for x in e]), attention_mask=a, token_type_ids=np.zeros_like(a)); h = S.run(None, {k: v for k, v in f.items() if k in names})[0]
        v = (h * a[..., None]).sum(1) / a.sum(1)[:, None]; v /= np.linalg.norm(v, axis=1)[:, None]
        for j, x in zip(ix, v): E[j] = x
    return np.array(E, np.float32)
if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__)); L = [l.rstrip("\n").split("\t") for l in open(here + "/sentences.tsv")]
    P = []  # (안건, 커뮤니티, 찬반, 글)
    for f, g in (("읽은글.json", "읽은결과.json"), ("읽은글_2차.json", "읽은결과_2차.json")):
        if os.path.exists(f"{A}/{g}"): c = json.load(open(f"{A}/{g}")); P += [(p["issue"], p["c"], {"+": 1, "-": -1}.get((c.get(str(i)) or "o")[0], 0), p["text"]) for i, p in enumerate(json.load(open(f"{A}/{f}")))]
    com = lambda f: "b" if "블루" in f else "h" if "해커" in f else "n" if "노스트르" in f else None; seen = set()
    for p in json.load(open(B + "/통계용/더읽은글.json"))["points"] + [p for f in sorted(glob.glob(B + "/표본/*.json")) for d in [json.load(open(f))] for p in [dict(x, issue=d["issue"]) for x in d["points"]] if not p.get("found_by")]:
        c = com(p["source"]["file"])
        if c and p["id"] not in seen: seen.add(p["id"]); s = p["sign"] if "sign" in p else p["scores"]["stance"]; P.append((p["issue"], c, int(np.sign(s or 0)), p["text"]))
    np.savez(OUT, keys=[l[0] for l in L], pos=embed([l[1] for l in L]), neg=embed([l[2] for l in L]), issue=[p[0] for p in P], com=[p[1] for p in P], sign=[p[2] for p in P], post=embed([p[3] for p in P])); print(len(L), "문장", len(P), "글")
