import struct,zlib,numpy as np
def le(fn):
    b=open(fn,'rb').read(); assert b[:18]==b'Kaydara FBX Binary'; ver=struct.unpack('<I',b[23:27])[0]; big=ver>=7500
    def no(p):
        if big: e,n,l=struct.unpack('<QQQ',b[p:p+24]); p+=24
        else: e,n,l=struct.unpack('<III',b[p:p+12]); p+=12
        k=b[p]; nm=b[p+1:p+1+k].decode(); p+=1+k
        if e==0: return None,p
        P=[]; q=p
        for _ in range(n):
            t=chr(b[q]); q+=1
            if t in 'YCIFDL':
                f={'Y':'<h','C':'<?','I':'<i','F':'<f','D':'<d','L':'<q'}[t]; s=struct.calcsize(f); P.append(struct.unpack(f,b[q:q+s])[0]); q+=s
            elif t in 'fdlib':
                a,en,c=struct.unpack('<III',b[q:q+12]); q+=12; d=b[q:q+c]; q+=c
                if en: d=zlib.decompress(d)
                P.append(np.frombuffer(d,{'f':'<f4','d':'<f8','l':'<i8','i':'<i4','b':'u1'}[t],a))
            else:
                l2=struct.unpack('<I',b[q:q+4])[0]; q+=4; P.append(b[q:q+l2] if t=='R' else b[q:q+l2]); q+=l2
        q=p+l; C=[]
        while q<e:
            c,q=no(q)
            if c is None: break
            C.append(c)
        return (nm,P,C),e
    p=27; R=[]
    while True:
        c,p=no(p)
        if c is None: break
        R.append(c)
    return ver,R
def ac(n,k): return [c for c in n[2] if c[0]==k]
def modelo(fn):
    ver,R=le(fn); top={r[0]:r for r in R}; O=top['Objects']; con=[c[1] for c in top['Connections'][2] if c[0]=='C']
    nome={}; 
    for t in O[2]:
        if t[0] in('Model','Deformer','Geometry','Material'): nome[t[1][0]]=(t[0],t[1][1].split(b'\0')[0].decode(),t[1][2].decode(),t)
    return ver,O,con,nome
