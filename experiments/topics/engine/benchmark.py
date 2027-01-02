"""Private, read-only SQLite adapter. Writes aggregate counts only."""
import argparse
import json
from pathlib import Path
import sqlite3
from engine import analyze, catalog, AXES
from features import TARGETS

def read(path,context):
    con = sqlite3.connect(Path(path).resolve().as_uri()+'?mode=ro&immutable=1',uri=True)
    try:
        con.execute('pragma trusted_schema=off')
        con.execute('pragma query_only=on')
        rows = con.execute("""select id,position,text,lang,truncated from posts
            where context_id=? and kind='comment' order by position,id limit 2001""",(context,)).fetchall()
        if not 1<=len(rows)<=2000 or len(set(r[1] for r in rows))!=len(rows):
            raise ValueError('Invalid thread')
        parents = {}
        for i,j in con.execute("""select post_id,target_id from post_links join posts
            on posts.id=post_links.post_id where context_id=? and relation='replies_to'""",(context,)):
            if i in parents:
                raise ValueError('Ambiguous parent')
            parents[i] = str(j)
        if any(cut not in (0,1) for *_,cut in rows):
            raise ValueError('Missing cut flag')
        return [dict(id=str(i),text=t,text_cut=bool(cut),lang=l,parent_id=parents.get(i))
                for i,_,t,l,cut in rows]
    finally:
        con.close()


def audit(data,models):
    key = data['issue']
    clean = [{k:v for k,v in p.items() if k!='scores'} for p in data['points']]
    result = analyze(dict(issue=key,points=clean,stance_target=TARGETS[key][2]),models)
    out = {}
    for axis in AXES:
        pairs = [(p['scores'][axis],r['scores'][axis]) for p,r in zip(
            data['points'],result['items'],strict=True) if p.get('on') is True and p['scores'][axis] is not None]
        called = [(a,b) for a,b in pairs if b is not None]
        hits = [(a,b) for a,b in pairs if a>=.5]
        out[axis] = dict(n=len(pairs),scored=len(called),exact=sum(a==b for a,b in called),
            reference_high=len(hits),flagged_high=sum(b>=.5 for a,b in called),
            true_high=sum(b is not None and b>=.5 for a,b in hits))
    return out


def compare(manifest,audit_file=None):
    models = catalog()
    result = []
    for row in manifest:
        key = row['issue']
        points = read(row['db'],row['context'])
        x = analyze(dict(issue=key,points=points,stance_target=TARGETS[key][2]),models)
        result.append(dict(issue=key,n=len(points),queue=x['review_queue']['n'],
            groups=len(x['candidates']),**{k:v['assigned'] for k,v in x['methods'].items()},
            scored={a:x['all_comments'][a]['scored'] for a in AXES}))
    return dict(threads=result,audit=audit(json.loads(Path(audit_file).read_text(encoding='utf-8-sig')),
                                         models) if audit_file else None)


if __name__=='__main__':
    p = argparse.ArgumentParser()
    p.add_argument('manifest',type=Path)
    p.add_argument('--audit')
    args = p.parse_args()
    print(json.dumps(compare(json.loads(args.manifest.read_text()),args.audit),indent=2))
