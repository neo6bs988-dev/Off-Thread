"""Pair retrieval on handwritten development fixtures. Never treats two holds as agreement."""
from itertools import combinations
from pathlib import Path
from collections import defaultdict
from engine import catalog, analyze

def evaluate():
    models = catalog()
    groups = defaultdict(list)
    for line in Path(__file__).with_name('pairs.txt').read_text(encoding='utf8').splitlines():
        issue,label,text = line.split('|')
        groups[issue].append((label,text))
    totals = {k:[0,0,0,0] for k in ('fixed','dynamic','hybrid')}
    for issue,rows in groups.items():
        points = [dict(id=str(n),text=t,on=True,text_cut=False) for n,(_,t) in enumerate(rows)]
        report = analyze(dict(issue=issue,points=points),models)
        for method,counts in totals.items():
            tags = [set([r[method]] if method=='dynamic' and r[method] else r[method] or [])
                    for r in report['items']]
            counts[3] += sum(bool(t) for t in tags)
            for i,j in combinations(range(len(rows)),2):
                same = rows[i][0]==rows[j][0]
                hit = bool(tags[i]&tags[j])
                if same or hit:
                    counts[0 if same and hit else 1 if hit else 2]+=1
    return totals

if __name__=='__main__':
    print('method TP FP FN assigned pair_F1')
    for m,(tp,fp,fn,n) in evaluate().items():
        print(m,tp,fp,fn,n,round(2*tp/(2*tp+fp+fn),3))
