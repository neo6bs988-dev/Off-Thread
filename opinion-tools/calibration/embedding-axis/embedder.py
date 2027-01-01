"""문장을 벡터로 바꾸는 모델(all-MiniLM-L6-v2, Apache 2.0)을 부른다. 처음 한 번 python3 embedder.py 로 모델(90MB)을 받는다.
모델 자리는 이 폴더의 minilm/ 이고, 환경 변수 OFF_THREAD_MODEL로 바꿀 수 있다. onnxruntime과 tokenizers가 필요하다."""
import os, sys, urllib.request
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); URL = 'https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/main/'
FILES = {'model.onnx': 'onnx/model.onnx', 'tokenizer.json': 'tokenizer.json'}
folder = lambda: os.environ.get('OFF_THREAD_MODEL') or os.path.join(HERE, 'minilm')


class Embedder:
    def __init__(self, path):
        import onnxruntime as ort, tokenizers as tk
        t = tk.Tokenizer.from_file(os.path.join(path, 'tokenizer.json'))
        if hasattr(t, 'compile'): t.truncation = tk.Truncation(256); t.padding = tk.Padding(); t = t.compile()      # tokenizers 1.0부터
        else: t.enable_truncation(256); t.enable_padding()
        self.tk, self.net, self.seen = t, ort.InferenceSession(os.path.join(path, 'model.onnx')), {}; self.names = {i.name for i in self.net.get_inputs()}

    def __call__(self, texts):
        new = sorted({t for t in texts if t not in self.seen}, key=len)          # 이미 바꾼 글은 다시 계산하지 않는다
        for i in range(0, len(new), 64):
            e = self.tk.encode_batch(new[i:i + 64]); a = np.array([x.attention_mask for x in e]); f = dict(input_ids=np.array([x.ids for x in e]), attention_mask=a, token_type_ids=np.zeros_like(a))
            h = self.net.run(None, {k: v for k, v in f.items() if k in self.names})[0]; v = (h * a[..., None]).sum(1) / a.sum(1)[:, None]; v /= np.linalg.norm(v, axis=1)[:, None]
            self.seen.update(zip(new[i:i + 64], v))
        return np.array([self.seen[t] for t in texts])


def load():
    """모델이나 라이브러리가 없으면 None. 그때 추정은 글 찬성률만 쓴다."""
    try: return Embedder(folder()) if all(os.path.exists(os.path.join(folder(), f)) for f in FILES) else None
    except ImportError: return None


if __name__ == '__main__':
    os.makedirs(folder(), exist_ok=True)
    for f, u in FILES.items():
        p = os.path.join(folder(), f)
        if not os.path.exists(p): urllib.request.urlretrieve(URL + u, p + '.part'); os.replace(p + '.part', p)
    print(folder(), load()(['ok']).shape if load() else 'onnxruntime과 tokenizers를 설치해야 해요')
