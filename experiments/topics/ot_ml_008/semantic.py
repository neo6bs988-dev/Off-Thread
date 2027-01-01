"""OT-ML-008: small supervised sentence embeddings and an optional local E5 encoder."""
import hashlib
import math
from pathlib import Path
import random
import re
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'ot_ml_007'))
from topics import NearestTopics, terms  # frozen baseline

DIM = 32
SEED = 807
EPOCHS = 12
THRESHOLD = 0.62


def load_examples():
    by_topic, weak = {}, {}
    for line in (HERE / 'synthetic.txt').read_text(encoding='utf-8').splitlines():
        tag, excluded, *phrases = line.split('|')
        topic, _ = tag.split('.')
        group = by_topic.setdefault(topic, {})
        if tag in group or not phrases or any(not p.strip() for p in phrases):
            raise ValueError('Invalid examples')
        if weak.setdefault(topic, set(excluded.split())) != set(excluded.split()):
            raise ValueError('Inconsistent exclusions')
        group[tag] = phrases
    return by_topic, weak


def unit(xs):
    norm = math.sqrt(math.fsum(x*x for x in xs))
    if not math.isfinite(norm):
        raise ValueError('Invalid vector')
    return [x/norm for x in xs] if norm else []


def pool(parts):
    if not parts:
        return []
    return [math.fsum(col) / len(parts) for col in zip(*parts, strict=True)]


def tokens(text, weak):
    return sorted(set(terms(text)) - weak)


def subwords(words):
    # Whole words share a feature with themselves, inflections share 4-grams.
    return sorted({'w:' + w for w in words} |
                  {'g:' + w[i:i+4] for w in words if len(w) >= 5 for i in range(len(w)-3)})


class LearnedEncoder:
    """Fit mean-pooled features toward fixed unit targets using squared error.

    Targets are random codes, one per label. Related phrases are pulled toward
    the same point. All semantic supervision comes from the supplied labels.
    """
    def __init__(self, examples, weak):
        rng = random.Random(SEED)
        rows = []
        weights = {}
        for topic, labels in examples.items():
            for phrases in labels.values():
                target = unit([rng.gauss(0, 1) for _ in range(DIM)])
                for phrase in phrases:
                    keys = subwords(tokens(phrase, weak[topic]))
                    if not keys:
                        raise ValueError('Empty training features')
                    rows.append((keys, target))
                    for key in keys:
                        weights.setdefault(key, [0.0] * DIM)
        for _ in range(EPOCHS):
            rng.shuffle(rows)
            for keys, target in rows:
                pred = pool([weights[k] for k in keys])
                # Per-example step scales with feature count to offset mean pooling.
                delta = [0.24 * (y - x) for x, y in zip(pred, target)]
                for key in keys:
                    weights[key] = [a + b for a, b in zip(weights[key], delta)]
        self.weights = weights
        self.weak = weak

    def encode(self, topic, texts):
        result = []
        for text in texts:
            words = tokens(text, self.weak[topic])
            keys = [k for k in subwords(words) if k in self.weights]
            # A single shared substring is too weak to support a topic by itself.
            if len(keys) < 2 and not any(k.startswith('w:') for k in keys):
                result.append([])
            else:
                result.append(unit(pool([self.weights[k] for k in keys])))
        return result


class LocalE5:
    """Optional OT-ML-005 model cache. Never downloads files."""
    files = {
        'model.onnx': 'ca456c06b3a9505ddfd9131408916dd79290368331e7d76bb621f1cba6bc8665',
        'tokenizer.json': '0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39',
    }

    def __init__(self, folder):
        root = Path(folder).expanduser()
        for name, expected in self.files.items():
            with (root / name).open('rb') as f:
                if hashlib.file_digest(f, 'sha256').hexdigest() != expected:
                    raise ValueError('Unexpected OT-ML-005 file: ' + name)
        import onnxruntime as ort
        from tokenizers import Tokenizer
        ort.disable_telemetry_events()
        self.tok = Tokenizer.from_file(str(root / 'tokenizer.json'))
        self.tok.enable_truncation(max_length=256)
        self.tok.enable_padding(pad_id=self.tok.token_to_id('<pad>'), pad_token='<pad>')
        self.session = ort.InferenceSession(str(root / 'model.onnx'),
                                             providers=['CPUExecutionProvider'])

    def encode(self, topic, texts):
        import numpy as np
        attrs = dict(input_ids='ids', attention_mask='attention_mask', token_type_ids='type_ids')
        out = []
        for first in range(0, len(texts), 8):
            batch = self.tok.encode_batch(['query: ' + s for s in texts[first:first+8]])
            feed = {x.name: np.array([getattr(t, attrs[x.name]) for t in batch], dtype=np.int64)
                    for x in self.session.get_inputs()}
            mask = feed['attention_mask'][:, :, None]
            vectors = self.session.run(None, feed)[0]
            if vectors.ndim != 3 or vectors.shape[:2] != mask.shape[:2]:
                raise ValueError('Expected token vectors')
            out.extend(unit(row) for row in ((vectors*mask).sum(1)/mask.sum(1)).tolist())
        return out


class Topics:
    def __init__(self, mode='learned', threshold=None, e5_dir=None):
        self.examples, self.weak = load_examples()
        if mode not in ('lexical', 'learned', 'e5'):
            raise ValueError('Unknown encoder')
        if mode == 'e5' and (not e5_dir or threshold is None):
            raise ValueError('Specify E5 directory and a separate E5 threshold')
        self.mode = mode
        self.threshold = threshold if threshold is not None else (0.32 if mode == 'lexical' else THRESHOLD)
        if not 0 < self.threshold <= 1:
            raise ValueError('Invalid threshold')
        self.index = {}
        if mode == 'lexical':
            self.encoder = None
            self.index = {t: NearestTopics(ex, self.threshold, self.weak[t])
                          for t, ex in self.examples.items()}
        else:
            self.encoder = LocalE5(e5_dir) if mode == 'e5' else LearnedEncoder(self.examples, self.weak)

    def predict(self, topic, text):
        group = self.examples[topic]
        if self.encoder is None:
            return self.index[topic].predict(text)
        if topic not in self.index:
            rows = [(label, p) for label, ps in group.items() for p in ps]
            vectors = self.encoder.encode(topic, [p for _, p in rows])
            self.index[topic] = list(zip(rows, vectors, strict=True))
        text = re.sub(r'(?m)^[ \t]*>.*$|"[^"\n]*"|“[^”\n]*”', ' ', text)
        clauses = [part.strip() for part in re.split(r'[.!?;,\n]|\b(?:and|but|also)\b', text, flags=re.I)
                   if part.strip()]
        vectors = self.encoder.encode(topic, clauses)
        best = {}
        for v in vectors:
            if not v:
                continue
            for (label, phrase), ref in self.index[topic]:
                if not ref:
                    continue
                sim = min(1., math.fsum(a*b for a, b in zip(v, ref, strict=True)))
                if sim >= self.threshold and sim > best.get(label, {}).get('similarity', 0):
                    best[label] = dict(label=label, similarity=sim, nearest_example=phrase)
        return sorted(best.values(), key=lambda h: (-h['similarity'], h['label']))
