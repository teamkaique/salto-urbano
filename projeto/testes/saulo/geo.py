import json,base64,numpy as np
o=json.load(open('/home/claude/salto-urbano/projeto/pessoa18.json')); b=base64.b64decode(o['dados']); n=o['nv']; k=0
def pega(t,c,al=False):
    global k
    a=np.frombuffer(b,t,n*c,k).reshape(n,c).copy(); k+=a.nbytes
    if al: k+=(4-k%4)%4
    return a
P=pega('<f4',3);N=pega('i1',3,True).astype(float)/127;UV=pega('<f4',2);SI=pega('u1',4);SW=pega('u1',4).astype(float)/255;I=np.frombuffer(b,'<u2',o['ni'],k).reshape(-1,3)
os_=[x['n'] for x in o['ossos']]
if __name__=='__main__':
    print(os_); print(P.min(0),P.max(0),UV.min(0),UV.max(0))
    dom=SI[np.arange(n),SW.argmax(1)]
    g=o['grupos']; body=np.unique(I[:(g[0][1]+g[1][1])//3]); head=np.unique(I[g[2][0]//3:])
    print(len(body),len(head)); print('head y',P[head].min(0),P[head].max(0))
    for i,nm in enumerate(os_):
        m=(dom==i); mb=np.intersect1d(np.where(m)[0],body)
        if len(mb): print(nm,len(mb),'pos',P[mb].min(0).round(2),P[mb].max(0).round(2),'uv',UV[mb].min(0).round(2),UV[mb].max(0).round(2))
