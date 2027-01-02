"""Offline English review engine. Raw inputs are never sent over the network."""
import argparse
from collections import Counter
import json
from pathlib import Path
import statistics

from features import AXES, LEVELS, TARGETS, catalog, prepare, scope, score
from discover import propose, local_model
from context import contextual

def validate(group, models):
    if not isinstance(group,dict) or not isinstance(group.get('issue'),str) or group['issue'] not in models:
        raise ValueError('Unknown issue')
    points = group.get('points')
    if not isinstance(points,list) or len(points)>2000:
        raise ValueError('Expected up to 2000 observations')
    index = {}
    for p in points:
        if not isinstance(p,dict):
            raise ValueError('Expected comment object')
        pid = p.get('id')
        if not isinstance(pid,str) or not pid.strip() or len(pid)>256 or pid in index:
            raise ValueError('Missing or duplicate ID')
        if not isinstance(p.get('text'),str) or len(p['text'])>20000 or type(p.get('text_cut')) is not bool:
            raise ValueError('Invalid text fields')
        if p.get('on') is not None and type(p['on']) is not bool:
            raise ValueError('Invalid eligibility')
        if p.get('parent_id') is not None and (not isinstance(p['parent_id'],str) or p['parent_id']==pid):
            raise ValueError('Invalid parent')
        values = p.get('scores',{})
        if not isinstance(values,dict) or set(values)-set(AXES) or any(
                v is not None and (type(v) not in (int,float) or v not in LEVELS) for v in values.values()):
            raise ValueError('Invalid reference scores')
        index[pid] = p
    return index


def summary(rows):
    out = {'n':len(rows)}
    for axis in AXES:
        valid = [r['scores'][axis] for r in rows if r['scores'][axis] is not None]
        out[axis] = dict(scored=len(valid),held=len(rows)-len(valid),
                         counts={str(v):valid.count(v) for v in LEVELS},
                         mean=round(statistics.mean(valid),4) if valid else None)
    return out


def analyze(group, models, cluster_threshold=None, namer=None, reader=None):
    index = validate(group,models)
    key = group['issue']
    model = models[key]
    parent = lambda p: index.get(p.get('parent_id'))
    prepared = {pid:prepare(p,parent(p)) for pid,p in index.items()}
    rows = []
    candidates = {}
    enabled = key in TARGETS and group.get('stance_target')==TARGETS[key][2]
    for i,(pid,p) in enumerate(index.items()):
        text,status = prepared[pid]
        pt = prepared.get(p.get('parent_id'),('',None))[0]
        if parent(p) and parent(p).get('on') is False:
            pt = ''
        region = scope(key,text,p.get('on'),pt)
        context_state = 'off'
        context_scores = None
        if reader and enabled and text and p.get('on') is not False:
            answer = contextual(reader,TARGETS[key][2],text,pt)
            context_state = 'invalid_or_long' if answer is None else 'read'
            if answer is not None:
                relevant,context_scores = answer
                if p.get('on') is None:
                    region = {True:'local_candidate',False:'local_other',None:'held'}[relevant]
        eligible = region in ('provided','direct','mention','reply','local_candidate')
        if eligible:
            candidates[i] = text
        if len(text)>0 and len(text.split())>180 and model.mode=='e5':
            status = 'encoder_window_review'
        fixed = model.predict(key,text) if eligible else []
        proposed = score(key,text,enabled and eligible and region!='reply')
        supplied = p.get('scores',{})
        if context_scores is not None:
            proposed = context_scores
        elif context_state=='invalid_or_long':
            proposed = dict.fromkeys(AXES)
        scores = {a:supplied.get(a,proposed[a]) for a in AXES}
        if not eligible:
            scores['stance'] = None
        holds = []
        if not eligible:
            holds.append('outside_queue')
        if not enabled:
            holds.append('no_matching_target')
        if context_state=='invalid_or_long':
            holds.append(context_state)
        if not text:
            holds.append(status)
        if scores['stance'] is None and not holds:
            holds.append('upstream_null' if 'stance' in supplied else 'uncertain_or_indirect')
        rows.append(dict(id=pid,status=status,scope=region,context=context_state,
                         stance_hold=holds if scores['stance'] is None else [],
                         fixed_similarity={h['label']:round(h['similarity'],5) for h in fixed},
                         fixed=[h['label'] for h in fixed],dynamic=None,
                         scores=scores,source={a:('supplied' if a in supplied else ('local' if context_scores is not None else 'cue'))
                         if scores[a] is not None else 'held' for a in AXES}))
    encoder = model.encoder if model.mode=='e5' else None
    groups = propose(key,candidates,encoder,cluster_threshold)
    dynamic = []
    for n,g in enumerate(groups,1):
        tag = f'candidate.{n}'
        for i in g['members']:
            rows[i]['dynamic'] = tag
        words = g['keywords']
        title = namer(words) if namer else None
        dynamic.append(dict(label=tag,title=title or ' / '.join(words[:3]),
            naming='gguf' if title else 'keywords',keywords=words,
            n=len(g['members']),distinct=g['distinct'],cohesion=g['cohesion'],
            representative_ids=[rows[i]['id'] for i in g['examples']]))
    for row in rows:
        row['hybrid'] = row['fixed'] or ([row['dynamic']] if row['dynamic'] else [])
    # Centrality in the fixed encoder space, with a redundancy penalty.
    representatives = {}
    for label in sorted({tag for r in rows for tag in r['fixed']}):
        ids = [i for i,r in enumerate(rows) if label in r['fixed']]
        vectors = model.encoder.encode(key,[candidates[i] for i in ids])
        valid = [(i,v) for i,v in zip(ids,vectors,strict=True) if len(v)]
        if not valid:
            continue
        mean = [sum(column)/len(valid) for column in zip(*(v for _,v in valid))]
        def dot(a,b):
            return sum(x*y for x,y in zip(a,b,strict=True))
        chosen = []
        seen = set()
        for _ in range(2):
            pool = [(i,v) for i,v in valid if candidates[i].casefold() not in seen]
            if not pool:
                break
            best = max(pool,key=lambda pair: dot(pair[1],mean)-.25*max(
                (dot(pair[1],v) for _,v in chosen),default=0))
            chosen.append(best)
            seen.add(candidates[best[0]].casefold())
        representatives[label] = [rows[i]['id'] for i,_ in chosen]
    distribution = {}
    for method in ('fixed','dynamic','hybrid'):
        found = [r for r in rows if r[method]]
        tags = Counter(t for r in found for t in ([r[method]] if method=='dynamic' else r[method]))
        distribution[method] = dict(assigned=len(found),held=len(rows)-len(found),counts=dict(tags))
    first = {t for r in rows[:3] for t in r['hybrid']}
    return dict(version='comment-review-1.0',issue=key,backend=model.mode,
        discovery='e5' if encoder else 'tfidf',stance_cues_enabled=enabled,
        scope_counts=dict(Counter(r['scope'] for r in rows)),methods=distribution,
        all_comments=summary(rows),review_queue=summary([rows[i] for i in candidates]),
        first_three=summary(rows[:3]),later_only=sorted(set(distribution['hybrid']['counts'])-first),
        fixed_representatives=representatives,candidates=dynamic,items=rows)


def batch(data,**options):
    groups = data if isinstance(data,list) else [data]
    if not 1<=len(groups)<=25:
        raise ValueError('Expected one to 25 groups')
    models = catalog(options.get('e5'),options.get('fixed_threshold'))
    if options.get('e5') and not (0<(options.get('cluster_threshold') or 0)<1):
        raise ValueError('Set E5 clustering threshold')
    if options.get('contextual') and not options.get('gguf'):
        raise ValueError('Context reader requires a local model')
    namer,llm = local_model(options['gguf'],options.get('sha256')) if options.get('gguf') else (None,None)
    keys = set()
    result = []
    for g in groups:
        ids = validate(g,models)
        for pid in ids:
            if (g['issue'],pid) in keys:
                raise ValueError('Repeated issue and ID')
            keys.add((g['issue'],pid))
    for g in groups:
        result.append(analyze(g,models,options.get('cluster_threshold'),namer,llm if options.get('contextual') else None))
    return result


if __name__=='__main__':
    p = argparse.ArgumentParser()
    p.add_argument('input',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('--e5',type=Path)
    p.add_argument('--fixed-threshold',type=float)
    p.add_argument('--cluster-threshold',type=float)
    p.add_argument('--gguf',type=Path)
    p.add_argument('--sha256')
    p.add_argument('--contextual',action='store_true')
    args = p.parse_args()
    if args.input.stat().st_size>32*1024*1024:
        p.error('Input exceeds 32 MiB')
    data = json.loads(args.input.read_text(encoding='utf-8-sig'))
    reports = batch(data,**vars(args))
    with args.output.open('x',encoding='utf-8') as f:
        json.dump(reports,f,indent=2,ensure_ascii=False,allow_nan=False)
