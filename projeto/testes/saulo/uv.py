from monta import *; from ras import *
S=carrega('Professions/Sports_Male_01/Export/Sports_Male_01.fbx'); A=carrega('Adults/Male_Adult_12/Export/Male_Adult_12.fbx')
VS,NS,WS=conv(S)
g0=G18['grupos']; T=T18[:(g0[0][1]+g0[1][1])//3]; dom=I18[np.arange(len(I18)),W18.argmax(1)]; LEG=[OS.index(x) for x in OS if any(k in x for k in('Thigh','Calf','Foot','Toe','Knee'))]
c=U18[T].mean(1); leg=np.isin(dom[T],LEG).any(1); keep=leg|((dom[T]==0).any(1)&(c[:,1]>.6)&((c[:,0]<.3)|(c[:,0]>.7))); Tl=T[keep]
ts=np.where(S['M']==0)[0]; dS=np.array(WS).argmax(1); y=VS[S['I'][ts]][:,:,1]; bs=~np.isin(dS[S['I'][ts]],LEG).any(1)&(y.max(1)>.955); Ts=ts[bs]
if __name__=='__main__':
    a=mascara(U18[Tl]); b=mascara(S['UV'][Ts]); print('sobrepoe',(a&b).sum(),a.sum(),b.sum())
    im=np.zeros((1024,1024,3),'u1'); im[a,0]=255; im[b,1]=255
    hs=np.where(S['M']==1)[0]; h=hs[VS[S['I'][hs]][:,:,1].max(1)<1.565]; ch=mascara(S['UV'][h]); at=np.asarray(Image.open('/tmp/v/Ah1.png')).copy(); at[ch]=at[ch]//2+[0,120,0]
    Image.fromarray(np.concatenate([im,at.astype('u1')],1)).save('/tmp/v/uv.jpg'); print(len(Ts),len(Tl),len(h))
