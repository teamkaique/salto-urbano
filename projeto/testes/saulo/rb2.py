import sys; sys.path.insert(0,'/tmp'); from fbx import *
B='/home/claude/microsoft/microsoft-rocketbox/Assets/Avatars/'
def carrega(f):
    ver,O,con,nome=modelo(B+f); g=[v[3] for v in nome.values() if v[0]=='Geometry'][0]; d={c[0]:c for c in g[2]}
    V=d['Vertices'][1][0].reshape(-1,3).copy(); I=d['PolygonVertexIndex'][1][0].copy(); assert (I[2::3]<0).all(); I[2::3]=~I[2::3]; I=I.reshape(-1,3)
    n={c[0]:c[1][0] for c in d['LayerElementNormal'][2]}['Normals'].reshape(-1,3,3); u={c[0]:c[1][0] for c in d['LayerElementUV'][2]}; UV=u['UV'].reshape(-1,2)[u['UVIndex']].reshape(-1,3,2)
    M={c[0]:c[1][0] for c in d['LayerElementMaterial'][2]}['Materials']
    pai={}; 
    for c in con: c[0]==b'OO' and pai.setdefault(c[2],[]).append(c[1])
    mats=[nome[i][1] for i in [c[1] for c in con] if i in nome and nome[i][0]=='Material']
    W=np.zeros((len(V),0)); bones=[]; col=[]; TL=[]; TR=[]
    for i,(t,nm,s,node) in nome.items():
        if t=='Deformer' and s=='Cluster':
            c={x[0]:x[1][0] for x in node[2] if x[1]}; bn=[nome[k][1] for k in pai.get(i,[]) if k in nome and nome[k][0]=='Model'][0]
            w=np.zeros(len(V)); 
            if 'Indexes' in c: w[c['Indexes']]=c['Weights']
            bones.append(bn.replace('Bip01 ','')); col.append(w); TL.append(c['TransformLink'].reshape(4,4).T); TR.append(c['Transform'].reshape(4,4).T)
    return dict(V=V,I=I,N=n,UV=UV,M=M,mats=mats,bones=bones,W=np.array(col).T,TL=np.array(TL),TR=np.array(TR))
if __name__=='__main__':
    from geo import o
    import numpy as np
    X=np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1.]])
    def q2m(q):
        x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    J={b['n']:(np.array(b['x']),q2m(b['q'])) for b in o['ossos']}
    np.set_printoptions(precision=3,suppress=True)
    for f in ['Professions/Sports_Male_01/Export/Sports_Male_01.fbx','Adults/Male_Adult_12/Export/Male_Adult_12.fbx']:
        A=carrega(f); print(f,A['mats'],A['V'].min(0),A['V'].max(0),np.bincount(A['M'])); print([b for b in A['bones'] if b not in J])
        for b in ['Pelvis','Spine2','Head','L UpperArm','L Hand']:
            i=A['bones'].index(b); m=A['TL'][i]; print(b,'fbx',m[:3,3],'json',J[b][0]); print(np.c_[(X@m)[:3,:3]/np.linalg.norm(m[:3,0]),J[b][1]], np.linalg.norm(m[:3,0]))
