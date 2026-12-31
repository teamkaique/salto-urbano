import sys; sys.path.insert(0,'/tmp')
from uv import *; from PIL import ImageFont,ImageFilter; import math
J='/home/claude/salto-urbano/projeto/'
VA,NA,WA=conv(A); rng=np.random.default_rng(7); sst=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def raio(tri,o,d): # distancia mais longe do raio aos triangulos (n,3,3)
    e1=tri[:,1]-tri[:,0];e2=tri[:,2]-tri[:,0];p=np.cross(d,e2);det=(e1*p).sum(1);ok=abs(det)>1e-12;inv=np.where(ok,1/np.where(ok,det,1),0);t0=o-tri[:,0];u=(t0*p).sum(1)*inv;q=np.cross(t0,e1);v=(q@d)*inv;t=(e2*q).sum(1)*inv
    m=ok&(u>=-1e-4)&(v>=-1e-4)&(u+v<=1.0002)&(t>0); return t[m].max() if m.any() else None
# ---------- geometria ----------
triA=VA[A['I'][A['M']==1]]; triT=VS[S['I'][Ts]]; triT=triT[abs(triT[:,:,0]).max(1)<.25]
VS2=VS.copy(); zc=-.005
hs=np.where(S['M']==1)[0]; Th=hs[VS[S['I'][hs]][:,:,1].max(1)<1.572]
for v in np.unique(S['I'][Th]):
    x,y,z=VS[v]
    if y>1.50:
        r=math.hypot(x,z-zc); d=np.array([x,0,z-zc])/r; h=raio(triA,np.array([0,max(y,1.512),zc]),d)
        if h is not None: k=sst(1.50,1.53,y); r2=r+(h+.0012-r)*k; r2=r2 if y<1.555 else h-.004; VS2[v]=[d[0]*r2,y,zc+d[2]*r2]
for v in np.unique(S['I'][Ts]): # o tronco entra um pouco na calça
    x,y,z=VS[v]
    if y<.985 and abs(x)<.25: k=.955; VS2[v]=[x*k,y,z*k+.0005]
S2=dict(S); S2['V']=np.c_[VS2[:,0],-VS2[:,2],VS2[:,1]]*100
Vt,Nt,Ut,Wt=cantos(S2,Ts)
up=(Ut[:,1].reshape(-1,3).min(1)>.895); up=np.repeat(up,3); L_=up&(Ut[:,0]<.5); R_=up&(Ut[:,0]>=.5)
def move(U,m,x0,y0): # leva o retalho da cintura (pixels de 1024) para a área livre no alto do meio
    a=U[m]*[1024,-1024]+[0,1024]; b=a.min(0); a=a-b+[x0,y0]; U[m]=(a-[0,1024])/[1024,-1024]; return b
orig=[]; orig.append(move(Ut,L_,372,3)); orig.append(move(Ut,R_,372,66)); szL=62
Vh,Nh,Uh,Wh=cantos(S2,Th); Va,Na,Ua,Wa=cantos(A,np.where(A['M']==1)[0])
# pernas
Pl=P18[Tl].reshape(-1,3);Nl=N18[Tl].reshape(-1,3);Ul=U18[Tl].reshape(-1,2).astype(float); W18f=np.zeros((len(P18),len(OS))); np.put_along_axis(W18f,I18.astype(int),W18,1)
for r,c in ((np.arange(len(P18)),0),): pass
W18f=np.zeros((len(P18),len(OS)))
for k in range(4): W18f[np.arange(len(P18)),I18[:,k]]+=W18[:,k]
Wl=W18f[Tl].reshape(-1,len(OS)); q=(Ul[:,0]>.33)&(Ul[:,0]<.40)&(Ul[:,1]>.22)&(Ul[:,1]<.30); meia=np.repeat(q.reshape(-1,3).all(1),3); print('meia',meia.sum()//3); bm=move(Ul,meia,590,4)
# cós: faixa elástica entre a calça e a pele
topo=np.unique(np.round(pts_:=P18[np.unique(T18[:0])] if False else P18,5),axis=0) if False else None
an=np.linspace(0,2*np.pi,49); triP=P18[Tl]; fx=[]
for a in an:
    d=np.array([math.sin(a),0,math.cos(a)]); o=np.array([0,0,.012]); L=[]
    rp=max([raio(triP,o+[0,yy,0],d) or 0 for yy in(.945,.955)]); L.append((.945,rp+.0075)); L.append((.958,rp+.0095))
    for yy in(.99,1.014): h=raio(triT,o+[0,yy,0],d); L.append((yy,h+.0042))
    h=raio(triT,o+[0,1.014,0],d); L.append((1.0145,h-.002)); fx.append([[d[0]*r,yy,.012+d[2]*r] for yy,r in L])
fx=np.array(fx); fx[-1]=fx[0]; n,m=fx.shape[:2]; Vb=fx.reshape(-1,3); Ub=np.array([[ (282+ (i%4)/3*50)/1024, 1-(60-j*12)/1024] for i in range(n) for j in range(m)]); Ib=[]
for i in range(n-1):
    for j in range(m-1): a,b,c_,d_=i*m+j,(i+1)*m+j,i*m+j+1,(i+1)*m+j+1; Ib+=[a,b,c_,b,d_,c_]
Ib=np.array(Ib); Nb=np.zeros_like(Vb); f=np.cross(Vb[Ib[1::3]]-Vb[Ib[0::3]],Vb[Ib[2::3]]-Vb[Ib[0::3]])
for k in range(3): np.add.at(Nb,Ib[k::3],f)
for j in range(m): Nb[j]=Nb[(n-1)*m+j]=Nb[j]+Nb[(n-1)*m+j]
if (Nb*(Vb-[0,0,.012]))[:,[0,2]].sum()<0: Nb=-Nb; Ib=Ib.reshape(-1,3)[:,::-1].reshape(-1)
from_all=np.concatenate([VS2[np.unique(S['I'][Ts])]]); wa=WS[np.unique(S['I'][Ts])]; Wb=np.array([(lambda D:(wa[np.argsort(D)[:4]]*(1/(np.sort(D)[:4,None]+1e-3))).sum(0))(np.linalg.norm(from_all-v,axis=1)) for v in Vb]); Wb/=Wb.sum(1,keepdims=True)
Ub[:,0]=np.where(True,Ub[:,0],0)
body=junta(np.r_[Vt,Pl],np.r_[Nt,Nl],np.r_[Ut,Ul],np.r_[Wt,Wl])
body2=(np.r_[body[0],Vb],np.r_[body[1],Nb],np.r_[body[2],Ub],np.r_[body[3],Wb],np.r_[body[4],Ib+len(body[0])])
# normais do pescoço: suaviza na junção
head=junta(np.r_[Va,Vh],np.r_[Na,Nh],np.r_[Ua,Uh],np.r_[Wa,Wh])
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/v/'
grava(OUT+'pessoaSL.json',[('body',)+body2,('head',)+head])
# ---------- corrente: pontos na pele, do pescoço ao peito ----------
todos=np.concatenate([VS2[S['I'][Ts]],VS2[S['I'][Th]],triA]); C=[]
PASSO=.0245
for i in range(400): # um colar em volta da base do pescoço: raio de dentro para fora até a pele
    t=2*np.pi*i/400; f=max(0,math.cos(t)); b_=max(0,-math.cos(t)); X=.112*math.sin(t); Q_=np.array([X,1.535-.20*f**1.35-.03*b_,-.02+.14*f**.8-.07*b_]); o=np.array([X*.45,1.40,-.01]); d=Q_-o; d/=np.linalg.norm(d); C.append([*(o+d*(raio(todos,o,d)+.0075)),*d])
C=np.array(C); P0=C[:,:3].copy()
for _ in range(400): C[:,:3]=C[:,:3]*.5+.25*(np.roll(C[:,:3],1,0)+np.roll(C[:,:3],-1,0))
ar=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[C[:,:3],C[:1,:3]],axis=0),axis=1))]; N_=int(round(ar[-1]/PASSO/2))*2; print('colar',ar[-1].round(3),N_, 'recuo max',np.abs(P0-C[:,:3]).max().round(4)); g_=np.r_[C,C[:1]]; C=np.stack([np.interp(np.arange(N_)*ar[-1]/N_,ar,g_[:,k]) for k in range(6)],1); print(C[::4,:3].round(3).tolist())
bi=OS.index('Spine2'); b=G18['ossos'][bi]
def q2m(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
M=q2m(b['q']); json.dump({'p':np.round((C[:,:3]-b['x'])@M,4).tolist(),'n':np.round(C[:,3:]@M,3).tolist(),'y':np.round(C[:,1],3).tolist(),'m':np.round(M,4).tolist()},open('/tmp/v/corrente.json','w'))
# ---------- texturas ----------
Z=2048
def abre(f): return np.asarray(Image.open(f).convert('RGB').resize((Z,Z),Image.LANCZOS)).astype(float)
RB='/home/claude/microsoft/microsoft-rocketbox/Assets/Avatars/Professions/Sports_Male_01/Textures/'
Sb,Sh,Ah=abre('/tmp/v/Sb.png'),abre(RB+'m021_head_color.tga'),abre('/tmp/v/Ah.png'); lum=lambda a:(a@[.3,.59,.11])[...,None]
fa=np.s_[1080:1150,300:1750]; alvo=Ah[fa].mean((0,1)); base=lum(Sh)[fa].mean(); alvo=np.minimum(alvo*1.3,235); lh_=lum(Ah); lh_=lh_ if lh_.ndim==3 else lh_[...,None]; Ah=Ah*(1+.3*sst(24,60,lh_)); print('tom',alvo.round())
def pele(a):
    L=lum(a)/base; sat=(a[...,:1]-a[...,2:])/np.maximum(lum(a),1); s0=((Sh[fa][...,0]-Sh[fa][...,2]).mean()/base); r=alvo*.90*np.clip(L,.2,1.5)**1.25; r=r*(1+np.clip(sat-s0,-.3,.5)*np.array([.10,-.12,-.18])); return r
def borra(m,r): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
F=4; K=1024*F # tatuagens, desenhadas em 4096
ti=Image.new('L',(K,K),0)
class D:
    """caneta com origem, giro e escala próprios (unidades de 1/1024 da folha)"""
    def __init__(s,cx,cy,rot=0,k=1,flip=1): s.c=(cx,cy);s.r=math.radians(rot);s.k=k;s.f=flip;s.d=ImageDraw.Draw(ti)
    def p(s,x,y): x*=s.k*s.f;y*=s.k;c,q=math.cos(s.r),math.sin(s.r); return ((s.c[0]+x*c-y*q)*F,(s.c[1]+x*q+y*c)*F)
    def lin(s,P,w=1,t=255): P=[s.p(*a) for a in P]; W=max(1,int(w*s.k*F)); s.d.line(P,fill=t,width=W,joint='curve'); [s.d.ellipse([a[0]-W/2,a[1]-W/2,a[0]+W/2,a[1]+W/2],fill=t) for a in(P[0],P[-1])]
    def pol(s,P,t=255): s.d.polygon([s.p(*a) for a in P],fill=t)
    def cir(s,x,y,r,t=255,w=None): a=s.p(x,y);R=r*s.k*F; s.d.ellipse([a[0]-R,a[1]-R,a[0]+R,a[1]+R],fill=t if w is None else None,outline=t if w else None,width=max(1,int((w or 1)*s.k*F)))
    def curva(s,P,n=24):
        P=np.array(P,float);o=[]
        for i in range(len(P)-1):
            a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
            for t in np.linspace(0,1,n,endpoint=False): o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
        return [tuple(x) for x in o]+[tuple(P[-1])]
    def folha(s,x,y,a,l,t=255):
        c,q=math.cos(a),math.sin(a); L=lambda u,v:(x+u*c-v*q,y+u*q+v*c); up=[L(l*u,l*.26*math.sin(math.pi*u**.8)) for u in np.linspace(0,1,10)]; dn=[L(l*u,-l*.26*math.sin(math.pi*u**.8)) for u in np.linspace(1,0,10)]; s.pol(up+dn,t); s.lin([L(.08*l,0),L(l*.82,0)],.7,40)
    def flor(s,x,y,r):
        for k,(R,n) in enumerate([(r,7),(r*.68,6),(r*.38,5)]):
            for i in range(n):
                a=2*math.pi*i/n+k*.5; s.pol([(x+R*math.cos(a+u)*(.55+.45*math.cos(u*2.6)),y+R*math.sin(a+u)*(.55+.45*math.cos(u*2.6))) for u in np.linspace(-.55,.55,9)]+[(x,y)],255 if k%2==0 else 150); s.lin([(x+R*.25*math.cos(a),y+R*.25*math.sin(a)),(x+R*.85*math.cos(a),y+R*.85*math.sin(a))],.8,30)
        s.cir(x,y,r*.14,30)
    def mandala(s,x,y,r):
        for R,w in((1,1.6),(.92,.8),(.6,1.2),(.3,1)): s.cir(x,y,r*R,w=w)
        for i in range(16): a=i*math.pi/8; s.folha(x+r*.62*math.cos(a),y+r*.62*math.sin(a),a,r*.29)
        for i in range(12): a=i*math.pi/6; s.folha(x+r*.31*math.cos(a),y+r*.31*math.sin(a),a,r*.27,200)
        for i in range(32): a=i*math.pi/16; s.cir(x+r*.96*math.cos(a),y+r*.96*math.sin(a),r*.02)
        for i in range(8): a=i*math.pi/4; s.folha(x+r*.05*math.cos(a),y+r*.05*math.sin(a),a,r*.24)
        for i in range(16): a=(i+.5)*math.pi/8; s.pol([(x+r*1.02*math.cos(a-.1),y+r*1.02*math.sin(a-.1)),(x+r*1.2*math.cos(a),y+r*1.2*math.sin(a)),(x+r*1.02*math.cos(a+.1),y+r*1.02*math.sin(a+.1))])
    def ave(s,x,y,k,a=0):
        c,q=math.cos(a)*k,math.sin(a)*k; f=lambda P:[(x+u*c-v*q,y+u*q+v*c) for u,v in P]; s.pol(f([(-2,0),(6,-3),(14,-14),(26,-20),(20,-8),(12,2),(16,8),(26,14),(14,12),(6,8),(-4,14),(-14,24),(-10,12),(-16,18),(-9,6)])); s.cir(*f([(8,2)])[0],k*3); s.lin(f([(2,2),(12,-8)]),.8*k,40)
    def texto(s,t,x,y,h,fonte,arco=0,larg=None):
        f=ImageFont.truetype(fonte,int(h*F*s.k*2)); w=sum(f.getlength(c) for c in t); u=x*F*s.k*2-w/2
        for c in t:
            g=f.getlength(c); im=Image.new('L',(int(g*1.8)+8,int(h*F*s.k*4)),0); ImageDraw.Draw(im).text((g*.4,h*F*s.k*.8),c,font=f,fill=255); m=(u+g/2)/(F*s.k*2); yy=y+arco*(m-x)**2; an=math.atan(2*arco*(m-x)); im=im.resize((im.width//2,im.height//2),Image.LANCZOS).rotate(-math.degrees(an+s.r),expand=True,resample=Image.BICUBIC); a=s.p(m,yy); ti.paste(255,(int(a[0]-im.width/2),int(a[1]-im.height/2)),im); u+=g
SI='/usr/share/fonts/truetype/freefont/FreeSerifBoldItalic.ttf'; SB='/usr/share/fonts/truetype/freefont/FreeSerifBold.ttf'
# costas (de cabeça para baixo na folha): nome, mandala com asas de folha, morro com casinhas
c=D(500,300,180); c.texto('SAULO',0,-94,42,SB,.0014); c.lin(c.curva([(-104,-60),(-50,-68),(0,-71),(50,-68),(104,-60)]),1.8); c.mandala(0,6,54)
for f in(1,-1):
    d=D(500,300,180,1,f); d.flor(98,-8,25); [d.folha(98+22*math.cos(a),-8+22*math.sin(a),a,24) for a in(-1.9,-1.1,.2,1.2,2.0)]; V=d.curva([(98,20),(84,42),(104,62),(88,86)]); d.lin(V,1.8); [d.folha(*V[i],(.4 if i//9%2 else 2.6),22) for i in range(5,len(V)-2,9)]
for i,(x,h) in enumerate(zip(range(-128,129,13),[14,22,30,24,36,44,38,52,46,60,50,42,54,40,46,32,38,26,30,18])): c.pol([(x,150),(x,150-h),(x+12,150-h),(x+12,150)],255 if i%3 else 190); [c.pol([(x+2+j*5,154-h+k*9),(x+5+j*5,154-h+k*9),(x+5+j*5,158-h+k*9),(x+2+j*5,158-h+k*9)],20) for j in range(2) for k in range(max(1,h//11))]
# peito e barriga
p=D(500,0); p.mandala(78,618,42); p.flor(-72,616,32); [p.folha(-72+30*math.cos(a),616+30*math.sin(a),a,28) for a in(-2.6,-.4,.3,1.2,2.0,2.8)]
p.texto('FAMÍLIA',0,692,30,SI,-.0009); p.lin(p.curva([(-70,712),(-30,718),(0,716),(30,718),(70,712)]),1.2); p.ave(-30,585,.55,-.2); p.ave(28,588,.5,-2.4)
for f in(1,-1):
    d=D(500,0,0,1,f); V=d.curva([(122,762),(104,735),(120,708),(108,684),(126,660)]); d.lin(V,1.6); [d.folha(*V[i],(-.3 if i//8%2 else -2.7),21) for i in range(6,len(V)-4,8)]
# braços: esquerdo da folha = braço direito dele
def faixa(d,y,w0,t):
    n=int(w0*2/14)
    if t==0: [d.pol([(-w0+i*14,y+7),(-w0+7+i*14,y-7),(-w0+14+i*14,y+7)],255 if i%2 else 170) for i in range(n+1)]
    if t==1: [d.cir(-w0+7+i*14,y,4.2,w=1.6) or d.cir(-w0+7+i*14,y,1.8) for i in range(n+1)]
    if t==2: [d.lin(d.curva([(-w0+i*14,y+5),(-w0+4+i*14,y-5),(-w0+10+i*14,y-2),(-w0+7+i*14,y+2)]),1.8) for i in range(n+1)]
    if t==3: [d.pol([(-w0+i*14,y),(-w0+7+i*14,y-8),(-w0+14+i*14,y),(-w0+7+i*14,y+8)],255 if i%2 else 0) or d.cir(-w0+7+i*14,y,2,0 if i%2 else 255) for i in range(n+1)]
    for e in(-11,11): d.lin([(-w0-6,y+e),(w0+6,y+e)],1.8)
b=D(144,0); b.mandala(0,560,44)
for i,y in enumerate(range(632,850,27)): faixa(b,y,120-(y-632)*.22,[0,3,2,1][i%4])
b=D(856,0); V=b.curva([(-70,850),(-20,800),(-60,745),(10,705),(-40,655),(30,610),(-20,560),(40,525)]); b.lin(V,2.6); V2=b.curva([(60,850),(20,800),(62,750),(14,700),(70,650),(50,600)]); b.lin(V2,2.2)
for V_ in(V,V2):
    for i in range(5,len(V_)-3,7): a=math.atan2(V_[i+1][1]-V_[i][1],V_[i+1][0]-V_[i][0]); b.folha(*V_[i],a+(1.0 if i//7%2 else -1.0),30)
for x,y,r in((-58,600,30),(48,690,27),(-52,700,25),(10,770,26),(66,565,22),(-78,800,20),(52,810,20)): b.cir(x,y,r*1.02,0); b.flor(x,y,r)
faixa(b,866,64,0)
tinta=np.asarray(ti.resize((Z,Z),Image.LANCZOS)).astype(float)/255; tinta=borra(tinta,.8)*.86
if OUT=='/tmp/v/': ti.resize((1024,1024)).save('/tmp/v/tinta.png')
mapa=lambda f,n=1024: mascara(f,n)
# corpo
pl=pele(Sb)
# palma da mão mais clara
mao=[OS.index(x) for x in OS if 'Finger' in x or 'Hand' in x]; tm=Ts[np.isin(dS[S['I'][Ts]],mao).all(1)]; palma=np.zeros((Z,Z))
for lado,s_ in(('L',1),('R',-1)):
    H=G18['ossos'][OS.index(lado+' Hand')]; Mh=q2m(H['q']); im=Image.new('L',(Z,Z),0); dd=ImageDraw.Draw(im); t=tm[(VS[S['I'][tm]][:,:,0].mean(1)*s_)>0]; nn=np.stack([S['N'][t][...,0],S['N'][t][...,2],-S['N'][t][...,1]],-1).mean(1); ref=np.array([-s_*.72,-.45,.05]) ; g=nn@(ref/np.linalg.norm(ref))
    for a,k in zip(t,g): dd.polygon([(u*Z,(1-v)*Z) for u,v in S['UV'][a]],fill=int(np.clip((k-.15)/.5,0,1)*255))
    palma=np.maximum(palma,np.asarray(im)/255.)
pm=borra(palma,5)[...,None]*.62; pl=pl*(1-pm)+(np.array([176,122,98])*(np.clip(lum(Sb)/base,.4,1.4)))*pm
pl=pl*(1-tinta[...,None]*.93)+np.array([13,15,20])*tinta[...,None]*.93
# retalhos da cintura
nz=Z//1024; Bz=pl.copy()
def cola(dst,src,b,x0,y0,w,h): x,y=int(round(b[0]*nz)),int(round(b[1]*nz)); dst[(y0-2)*nz:(y0+h)*nz,(x0-3)*nz:(x0+w+3)*nz]=src[y-2*nz:y+h*nz,x-3*nz:x+(w+3)*nz]
pele0=pele(Sb)
Bz[:134*nz,360*nz:640*nz]=alvo; cola(Bz,pele0,orig[0],372,3,206,60); cola(Bz,pele0,orig[1],372,66,206,60)
# pernas: calça clara, meia e tênis do original
Lg=abre(J+'p18_body.webp'); ml=mapa(U18[Tl][~q.reshape(-1,3).all(1)]); ml=borra(np.asarray(Image.fromarray(ml).resize((Z,Z))).astype(float),0)>.5
gr=np.asarray(Image.fromarray(ml).filter(ImageFilter.MaxFilter(15))); msc=np.asarray(Image.open(J+'p18_masc.png').convert('RGB').resize((Z,Z)))[...,1]>110
Lc=lum(Lg)/255/G18['m1']; cal=np.array([196,190,178])*np.clip(.36+.56*Lc,.2,1.35); Lt=Lg.copy(); vd=np.asarray(Image.fromarray(msc).filter(ImageFilter.MaxFilter(9)))[...,None]; Lt=np.where(vd,cal,Lt)
sap=(~vd[...,0]); g=lum(Lg); ten=np.clip(28+g*1.75,0,246)*np.array([1,.985,.96]); ver=((Lg[...,1]-Lg[...,2])>16)[...,None]; ten=np.where(ver,np.clip(20+g*1.1,0,255)*np.array([1.0,.97,.92]),ten); Lt=np.where(sap[...,None],ten,Lt)
lat=np.zeros((Z,Z),bool)
Bz=np.where(gr[...,None],Lt,Bz)
cola(Bz,abre(J+'p18_body.webp'),bm,590,4,38,44)
# cós
Bz[0:66*nz,276*nz:340*nz]=[28,30,36]; Bz[8*nz:20*nz,276*nz:340*nz]=[214,168,58]; 
Image.fromarray(np.clip(Bz,0,255).astype('u1')).save(OUT+'pSL_body.webp',quality=82,method=6); Image.fromarray(np.clip(Bz,0,255).astype('u1')).resize((1024,1024),Image.LANCZOS).save(OUT+'pSL_body_1k.webp',quality=84,method=6)
# relevo
Q=1024; Nn=np.asarray(Image.open('/tmp/v/Sn.png').convert('RGB').resize((Q,Q),Image.LANCZOS)).astype(float); Np=np.asarray(Image.open(J+'p18_body_n.jpg').convert('RGB')).astype(float); gq=np.asarray(Image.fromarray(gr).resize((Q,Q)))[...,None]; No=Nn.copy(); No[:134,360:640]=[128,128,255]; o0=nz; nz=1; cola(No,Nn,orig[0],372,3,206,60); cola(No,Nn,orig[1],372,66,206,60); No=np.where(gq,Np,No); No[0:66,276:340]=[128,128,255]; No[2:50,588:630]=[128,128,255]
Image.fromarray(No.astype('u1')).save(OUT+'pSL_body_n.jpg',quality=88)
# brilho e máscara
sp=np.asarray(Image.open(J+'p18_body_s.webp').convert('RGB'))[...,0].astype(float); ss=np.asarray(Image.open('/tmp/v/Ss.png').convert('RGB').resize((Q,Q)))[...,0].astype(float); so=np.clip(26+ss*1.6,0,90); so=np.where(gq[...,0],sp,so); so[0:66,276:340]=20; Image.fromarray(so.astype('u1')).convert('RGB').save(OUT+'pSL_body_s.webp',quality=80)
mk=np.zeros((256,256,3),'u1'); m0=np.asarray(Image.open(J+'p18_masc.png').convert('RGB')); mk[...,1]=m0[...,1]; mk[0:17,68:86,1]=255; Image.fromarray(mk).save(OUT+'pSL_masc.png',optimize=True); nz=o0
# cabeça: o peito do nadador entra embaixo do pescoço
ch=mapa(S['UV'][Th]); ch=np.asarray(Image.fromarray(ch).resize((Z,Z)).filter(ImageFilter.MaxFilter(25))); yy=np.arange(Z)[:,None]/2; w=sst(1050,1150,yy*2/2*2 if False else np.arange(Z)[:,None].astype(float)); w=(w*ch)[...,None]; w=np.where(borra(ch.astype(float),1)[...,None]>0,w,0); hh=Ah*(1-w)+pele(Sh)*w
Image.fromarray(np.clip(hh,0,255).astype('u1')).save(OUT+'pSL_head.webp',quality=82,method=6); Image.fromarray(np.clip(hh,0,255).astype('u1')).resize((1024,1024),Image.LANCZOS).save(OUT+'pSL_head_1k.webp',quality=84,method=6)
g1=lambda f:np.asarray(Image.open(f).convert('RGB').resize((Q,Q),Image.LANCZOS)).astype(float); wq=np.asarray(Image.fromarray((w[...,0]*255).astype('u1')).resize((Q,Q)))[...,None]/255.
Image.fromarray((g1('/tmp/v/Ahn.png')*(1-wq)+g1(RB+'m021_head_normal.tga')*wq).astype('u1')).save(OUT+'pSL_head_n.jpg',quality=88)
hs_=g1('/tmp/v/Ahs.png')[...,0]*.9*(1-wq[...,0])+34*wq[...,0]; Image.fromarray(np.clip(hs_,0,255).astype('u1')).convert('RGB').save(OUT+'pSL_head_s.webp',quality=80)
