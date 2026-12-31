# 짧은 글과 문장(가설)이 맞는지 점수(0~1)를 매기는 공개 모델(MIT) 실행
import numpy as np,onnxruntime as ort,time,sys
from tokenizers import Tokenizer
class NLI:
    def __init__(s,d,threads=4,maxlen=192):
        o=ort.SessionOptions();o.intra_op_num_threads=threads
        s.m=ort.InferenceSession(d+'/model.onnx',o,providers=['CPUExecutionProvider']);s.t=Tokenizer.from_file(d+'/tokenizer.json');s.t.enable_truncation(maxlen,strategy='only_first');s.t.enable_padding(pad_id=s.t.token_to_id('[PAD]'),pad_token='[PAD]');s.n=[i.name for i in s.m.get_inputs()]
    def __call__(s,pairs,bs=32):
        L=sorted(range(len(pairs)),key=lambda i:len(pairs[i][0]));R=np.zeros(len(pairs),np.float32)
        for a in range(0,len(L),bs):
            ix=L[a:a+bs];e=s.t.encode_batch([pairs[i] for i in ix]);f={'input_ids':np.array([x.ids for x in e]),'attention_mask':np.array([x.attention_mask for x in e]),'token_type_ids':np.array([x.type_ids for x in e])}
            z=s.m.run(None,{k:f[k].astype(np.int64) for k in s.n})[0];z=np.exp(z-z.max(1,keepdims=True));R[ix]=z[:,0]/z.sum(1)
        return R
