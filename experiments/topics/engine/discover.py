"""Local unsupervised proposals. Input indexes preserve the source order."""
from collections import Counter
import hashlib
from pathlib import Path
import re

STOP = set('like know just think people really good want make time does don said need way going thing things use using say link links http https www actually probably right new got sure'.split())


def propose(key, docs, encoder=None, similarity=None):
    if len(docs)<3:
        return []
    import numpy as np
    from sklearn.cluster import AgglomerativeClustering
    from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer
    from sklearn.preprocessing import normalize
    from threadpoolctl import threadpool_limits
    unique = {}
    for i,s in docs.items():
        clean = re.sub(r'https?://\S+|\[link\]|@\w+', ' ', s.lower())
        norm = ' '.join(re.findall(r'\b[a-z]{3,}\b',clean))
        if norm:
            unique.setdefault(norm,[]).append(i)
    texts = list(unique)
    if len(texts)<3:
        return []
    with threadpool_limits(limits=1):
        words = TfidfVectorizer(stop_words=sorted(ENGLISH_STOP_WORDS|STOP),
                                min_df=2,max_features=8000,sublinear_tf=True)
        try:
            x = words.fit_transform(texts)
            # Remove thread-wide boilerplate before comparing lexical vectors.
            import scipy.sparse as sp
            keep = (x.getnnz(axis=0) <= .70*len(texts)).astype(float)
            if keep.any():
                x = normalize(x @ sp.diags(keep)).tocsr()
                x.eliminate_zeros()
        except ValueError as e:
            if 'empty vocabulary' in str(e) or 'no terms remain' in str(e):
                return []
            raise
        indexes = np.flatnonzero(x.getnnz(axis=1)>=2)
        if len(indexes)<3:
            return []
        if encoder:
            if similarity is None or not 0<similarity<1:
                raise ValueError('Specify a separate encoder cluster threshold')
            mat = normalize(np.asarray(encoder.encode(key,[docs[unique[texts[i]][0]] for i in indexes])))
            sim = mat @ mat.T
        else:
            similarity = .24
            mat = x[indexes]
            sim = (mat @ mat.T).toarray()
        distances = np.clip(1-sim,0,2)
        np.fill_diagonal(distances,0)
        labels = AgglomerativeClustering(n_clusters=None,metric='precomputed',
            linkage='average',distance_threshold=1-similarity).fit_predict(distances)
        result = []
        names = words.get_feature_names_out()
        background = np.asarray(x.mean(axis=0)).ravel()
        for label,count in Counter(labels).items():
            if count<3:
                continue
            ids = np.flatnonzero(labels==label)
            local = sim[np.ix_(ids,ids)]
            central = (local.sum(axis=1)-1)/(count-1)
            center = int(central.argmax())
            diverse = central-.35*local[center]
            diverse[center] = -np.inf
            second = int(diverse.argmax())
            examples = [unique[texts[indexes[ids[j]]]][0] for j in dict.fromkeys([center,second])]
            delta = np.asarray(x[indexes[ids]].mean(axis=0)).ravel()-background
            keywords = [str(names[j]) for j in delta.argsort()[::-1][:5] if delta[j]>0]
            if not keywords:
                continue
            members = sorted(m for i in indexes[ids] for m in unique[texts[i]])
            result.append(dict(members=members,examples=examples,keywords=keywords,
                               cohesion=round(float(central.mean()),4),distinct=count))
        return sorted(result,key=lambda g:(-len(g['members']),g['members'][0]))


def local_model(path, digest):
    """Optional trusted, local GGUF. No URL or model download."""
    with Path(path).open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=digest:
            raise ValueError('Unexpected GGUF file')
    from llama_cpp import Llama
    llm = Llama(model_path=str(path),n_ctx=4096,seed=11,verbose=False)
    def name(words):
        prompt = ('Write one short English noun phrase about these terms. '
                  'Do not infer support or opposition.\nTerms: '+', '.join(words)+'\nTitle:')
        text = llm(prompt,max_tokens=20,temperature=0,stop=['\n'])['choices'][0]['text'].strip()
        if re.fullmatch(r"[a-zA-Z][a-zA-Z -]{2,63}",text) and set(text.lower().split())&set(words):
            return text
        return None
    return name, llm
