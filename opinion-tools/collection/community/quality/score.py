import json,sys,os,numpy as np
from nli import NLI;from hyp import H
k=int(sys.argv[1]);C=json.load(open('cand.json'))[k::2];of=f'sc_{k}.jsonl';d=sum(1 for _ in open(of)) if os.path.exists(of) else 0
M=NLI('m/ModernBERT-base-zeroshot-v2.0',threads=2,maxlen=160)
o=open(of,'a')
for a in range(d,len(C),400):
    b=C[a:a+400];R=M([(x[3],h) for x in b for h in(f'This text is about {H[x[2]][0]}',f'The author expresses a personal opinion about {H[x[2]][0]}')],bs=16).reshape(-1,2)
    o.writelines(json.dumps([*x[:3],round(float(r[0]),4),round(float(r[1]),4)],ensure_ascii=False)+'\n' for x,r in zip(b,R));o.flush()
