"""OT-ML-007. Offline multi-label topic candidates for English text, Python 3.10+.

Fit on synthetic or separately approved labeled phrases. A low score means
abstention. Similarities are not probabilities. No stance or identity inference.
"""
import re
from collections import Counter
from math import fsum, log, sqrt

STOP = frozenset("""a an the is are was were be have has had to for from by as can could
i my me we our they their them it he she you your should must would not no with at
than if so do does did of in out an that and but or between this those these which
who on when during what why about more against under how own will all just new""".split())


def terms(text):
    """Light plural normalization. Not a general English lemmatizer."""
    for word in re.findall(r"[a-z]+", text.lower()):
        if len(word) < 3 or word in STOP:
            continue
        if word.endswith("ies") and len(word) > 4:
            word = word[:-3] + "y"
        elif word.endswith("s") and not word.endswith(("us", "ss", "is")):
            word = word[:-1]
        yield word


def features(text):
    words = list(terms(text))
    return set(words) | {a + " " + b for a, b in zip(words, words[1:])}


class NearestTopics:
    """Binary TF-IDF / cosine nearest example, independently per label.

    Pass a mapping from label to a nonempty list of English examples. The
    threshold is a starting heuristic. Only in-vocabulary features contribute
    to the norm, so isolated words can dominate. Specify weak_terms for words
    that cannot support a prediction on their own. Inspect evidence before use.
    """

    def __init__(self, examples, threshold=0.32, weak_terms=()):
        if not examples or not 0 < threshold <= 1:
            raise ValueError("Empty training set or invalid threshold")
        self.threshold = threshold
        self.weak_terms = frozenset(weak_terms)
        rows = []
        df = Counter()
        for label, sentences in examples.items():
            if not isinstance(sentences, (list, tuple)) or not sentences:
                raise ValueError("Need examples for each label")
            for sentence in sentences:
                keys = features(sentence)
                if not keys:
                    raise ValueError("Empty training example")
                df.update(keys)
                rows.append((label, keys))
        self.idf = {k: 1 + log((1 + len(rows)) / (1 + n)) for k, n in df.items()}
        self.rows = [(label, self.vector(keys)) for label, keys in rows]

    def vector(self, keys):
        v = {k: self.idf[k] for k in sorted(keys) if k in self.idf}
        norm = sqrt(fsum(w * w for w in v.values()))
        return {k: w / norm for k, w in v.items()}

    def predict(self, text):
        # Skip explicit quotes. Indirect quotations still need review.
        text = re.sub(r'(?m)^[ \t]*>.*$|"[^"\n]*"|“[^”\n]*”', ' ', text)
        best = {}
        for clause in re.split(r'[.!?;,\n]|\b(?:and|but|also)\b', text, flags=re.I):
            query = self.vector(features(clause))
            if not query:
                continue
            for label, ref in self.rows:
                shared = query.keys() & ref.keys()
                if not shared.difference(self.weak_terms):
                    continue
                sim = min(1.0, fsum(query[k] * ref[k] for k in sorted(shared)))
                if sim >= self.threshold and sim > best.get(label, {}).get("similarity", 0):
                    best[label] = dict(label=label, similarity=sim,
                                       features=sorted(k for k in shared if " " not in k))
        return sorted(best.values(), key=lambda a: (-a["similarity"], a["label"]))
