# 안건과 관련 있는 글인지만 묻는다. '의견이 드러난 글인지'까지 물으면 찬성 글이 더 많이 남아(손으로 읽은 글에서 찬 .69, 반 .52) 비율이 틀어져서 뺐다
import json,sys,os,numpy as np
from nli import NLI;from hyp import H
k=int(sys.argv[1]);C=json.load(open('cand.json'))[k::2];of=f'sc_{k}.jsonl';d=sum(1 for _ in open(of)) if os.path.exists(of) else 0
M=NLI('m/ModernBERT-base-zeroshot-v2.0',threads=2,maxlen=160)
o=open(of,'a')
for a in range(d,len(C),400):
    b=C[a:a+400];R=M([(x[3],h) for x in b for h in(f'This text is about {H[x[2]][0]}',)],bs=16)
    o.writelines(json.dumps([*x[:3],round(float(r),4)],ensure_ascii=False)+'\n' for x,r in zip(b,R));o.flush()
