# 글에서 안건 단어 둘레를 잘라 판정용 짧은 글로 만든다
import os,sys,re
sys.path[:0]=[os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'),'/tmp/c']
import issues as I
def snip(t,i,basis,title='',w=260):
    t=re.sub(r'\s+',' ',t).strip()
    if basis=='글' or I.RX[i].search(t):
        m=I.RX[i].search(t)
        if m and len(t)>2*w:
            a=max(0,m.start()-w);b=min(len(t),m.end()+w)
            if a:a=t.find(' ',a)+1
            if b<len(t):b=t.rfind(' ',a,b)
            t=t[a:b]
        return t[:2*w+80]
    return 'Topic: '+title[:140]+' || Comment: '+t[:2*w-100]
