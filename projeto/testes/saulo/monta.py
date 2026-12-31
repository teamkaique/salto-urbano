import sys; sys.path.insert(0,'/tmp')
import numpy as np, json, base64
from geo import o as G18,P as P18,N as N18,UV as U18,SI as I18,SW as W18,I as T18
from rb2 import carrega
from PIL import Image
OS=[b['n'] for b in G18['ossos']]
def conv(A):
    V=np.c_[A['V'][:,0],A['V'][:,2],-A['V'][:,1]]*.01; n=A['N']; N=np.stack([n[...,0],n[...,2],-n[...,1]],-1)
    W=np.zeros((len(V),len(OS)))
    for j,b in enumerate(A['bones']): W[:,OS.index(b) if b in OS else OS.index('Head')]+=A['W'][:,j]
    return V,N,W
def cantos(A,sel):
    V,N,W=conv(A); t=A['I'][sel]; return V[t].reshape(-1,3),N[sel].reshape(-1,3),A['UV'][sel].reshape(-1,2),W[t].reshape(-1,len(OS))
def junta(V,N,U,W):
    k=np.round(np.c_[V*2e4,N*60,U*1e4]).astype(np.int64); _,a,b=np.unique(k,axis=0,return_index=True,return_inverse=True); return V[a],N[a],U[a],W[a],b.reshape(-1)
def grava(fn,partes): # partes: [(nome,V,N,U,W,idx)]
    Vs=[];Ns=[];Us=[];Ws=[];Is=[];g=[];b=0;c=0
    for nome,V,N,U,W,I in partes: Vs.append(V);Ns.append(N);Us.append(U);Ws.append(W);Is.append(I+b);g.append([c,len(I),nome,1 if nome=='head' else 0]);b+=len(V);c+=len(I)
    V=np.concatenate(Vs).astype('<f4');N=np.concatenate(Ns);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;U=np.concatenate(Us).astype('<f4');W=np.concatenate(Ws);I=np.concatenate(Is).astype('<u2'); assert b<65536
    si=np.argsort(-W,1)[:,:4]; sw=np.take_along_axis(W,si,1); sw/=sw.sum(1,keepdims=True); q=np.round(sw*255).astype(int); q[:,0]+=255-q.sum(1)
    n8=np.round(N*127).astype('i1').tobytes(); n8+=b'\0'*((4-len(n8)%4)%4)
    d=V.tobytes()+n8+U.tobytes()+si.astype('u1').tobytes()+q.astype('u1').tobytes()+I.tobytes()
    o=dict(G18); o.update(nv=b,ni=c,grupos=g,dados=base64.b64encode(d).decode()); json.dump(o,open(fn,'w'),separators=(',',':')); print(fn,b,c//3,len(o['dados']))
R='/home/claude/microsoft/microsoft-rocketbox/Assets/Avatars/'
if __name__=='__main__':
    S=carrega('Professions/Sports_Male_01/Export/Sports_Male_01.fbx'); A=carrega('Adults/Male_Adult_12/Export/Male_Adult_12.fbx')
    for nm,X in(('S',S),('A',A)):
        p=[]
        for k,q in((0,'body'),(1,'head')): c=junta(*cantos(X,X['M']==k)); p.append((q,)+c)
        grava(f'/tmp/v/{nm}.json',p)
    # so a cabeca do A com o corpo do S
    grava('/tmp/v/SA.json',[('body',)+junta(*cantos(S,S['M']==0)),('head',)+junta(*cantos(A,A['M']==1))])
    for a,b in((R+'Professions/Sports_Male_01/Textures/m021_body_color.tga','Sb'),(R+'Professions/Sports_Male_01/Textures/m021_body_normal.tga','Sn'),(R+'Adults/Male_Adult_12/Textures/m007_head_color.tga','Ah'),(R+'Adults/Male_Adult_12/Textures/m007_head_normal.tga','Ahn'),(R+'Professions/Sports_Male_01/Textures/m021_body_specular.tga','Ss'),(R+'Adults/Male_Adult_12/Textures/m007_head_specular.tga','Ahs')): Image.open(a).convert('RGB').save(f'/tmp/v/{b}.png')
