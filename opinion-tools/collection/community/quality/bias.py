# 거르기가 찬성이나 반대 한쪽 글을 더 버리는지: 손으로 읽은 글에서 10겹 교차 예측으로 확인
import json,re,numpy as np
from sklearn.linear_model import LogisticRegression as LR
from sklearn.model_selection import cross_val_predict,StratifiedKFold
F={};S=json.load(open('sample.json'))
for k in(0,1):F.update({int(a):b for a,b in json.load(open(f't5_{k}.json')).items()})
L={}
for f in('lab1.txt','lab2.txt','lab3.txt'):L.update({int(re.match(r'\d+',x)[0]):x[-1] for x in open(f).read().split()})
ix=sorted(L);y=np.array([L[i] for i in ix]);lg=lambda x:np.log((x+1e-3)/(1-x+1e-3));X=np.array([[lg(F[i][0]),lg(F[i][1])] for i in ix])
CV=StratifiedKFold(10,shuffle=True,random_state=1)
R=cross_val_predict(LR(),X,y!='x',cv=CV,method='predict_proba')[:,1];O=cross_val_predict(LR(),X,np.isin(y,list('pco')),cv=CV,method='predict_proba')[:,1]
print(len(ix),{c:int((y==c).sum()) for c in 'pconx'})
for a in(0,.65,.7,.75,.8):
  for b in(0,.3,.35,.4,.45):
    if (a==0)!=(b==0) and a!=.75 :continue
    m=(R>=a)&(O>=b);print(a,b,'남김',round(m.mean(),2),'무관',round((y[m]=='x').mean(),3),'입장',round(np.isin(y[m],list('pco')).mean(),3),'남는 비율 찬',round(m[y=='p'].mean(),2),'반',round(m[y=='c'].mean(),2),'x',round(m[y=='x'].mean(),2))
print('관련 점수만 (안건 이름과의 관련만 물음)')
R=cross_val_predict(LR(),X[:,:1],y!='x',cv=CV,method='predict_proba')[:,1]
from scipy.stats import fisher_exact as fe
for a in(.6,.65,.7,.75,.8,.85):
    m=R>=a;print(a,'남김',round(m.mean(),2),'무관',round((y[m]=='x').mean(),3),'입장',round(np.isin(y[m],list('pco')).mean(),3),*[(c,round(m[y==c].mean(),2)) for c in 'pcnx'],'찬반 차이 p',round(fe([[m[y==c].sum(),(~m[y==c]).sum()] for c in 'pc'])[1],2))
q=LR().fit(X[:,:1],y!='x');print(q.coef_,q.intercept_)
