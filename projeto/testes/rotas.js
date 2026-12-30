// uso: node robo.js fase [rota|main|all]
const T=require('three'); global.window={}; const J=process.env.JOGO||require('path').join(__dirname,'../');
eval(require('fs').readFileSync(J+'fisica.js','utf8')); eval(require('fs').readFileSync(J+'desastres.js','utf8')); eval(require('fs').readFileSync(J+'fases.js','utf8')); if(require('fs').existsSync(J+'telhados.js'))eval(require('fs').readFileSync(J+'telhados.js','utf8')); if(require('fs').existsSync(J+'ascensao.js'))eval(require('fs').readFileSync(J+'ascensao.js','utf8'));
const mat={}; const M=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.MeshBasicMaterial())});
if(require('fs').existsSync(J+'colapso.js'))eval(require('fs').readFileSync(J+'colapso.js','utf8')); if(require('fs').existsSync(J+'metro.js'))eval(require('fs').readFileSync(J+'metro.js','utf8')); if(require('fs').existsSync(J+'submundo.js'))eval(require('fs').readFileSync(J+'submundo.js','utf8')); const nada=()=>{}; const g1=new T.BufferGeometry();
const city={M,box:(w,h,d)=>new T.BoxGeometry(w,h,d),cyl:()=>g1,put:nada,building:nada,lamp:nada,wallLamp:nada,sign:nada,billboard:nada,acUnit:nada,waterTank:nada,sombraCanto:nada,C:c=>new T.Color(c)};
for(const f of ['inferno.js','inferno-mapa.js','inferno-escola.js'])if(require('fs').existsSync(J+f))eval(require('fs').readFileSync(J+f,'utf8')); const F=window.Fases(T,city); if(window.Hotel)F.LEVELS[11]=window.Hotel.FASE; if(window.Ascensao)F.LEVELS[12]=window.Ascensao.FASE; if(window.Colapso)F.LEVELS[13]=window.Colapso.FASE; if(window.Metro)F.LEVELS[14]=window.Metro.FASE; if(window.Submundo)F.LEVELS[15]=window.Submundo.FASE; const H=1/120, DI=+(process.env.D??1);
let gravar=null; let sr=1; const R=()=>{sr=(sr*1103515245+12345)&0x7fffffff;return sr/0x7fffffff;};
function robo(fi,ri,seed,maxT=fi>=11?900:200){
  sr=seed*7919+1; if(process.env.G)gravar=[]; const L=F.montar(fi<0?F.TREINO:F.LEVELS[fi],new T.Group(),DI), Y=window.Fisica(),{W,P}=Y; W.log={}; for(const m of L.movers)m.w*=[.75,1,1.25][DI]; Y.build(L.boxes,L.movers,L); W.letal=true; if(process.env.HAB)W.hab={folego:.06,duplo:1,maos:.5,pouso:2,colete:0};
  let pts=L.pontos.map(p=>({...p})); let tok=null; const EST=process.env.EST; if(EST!==undefined){const e=L.est[+EST],q=L.est[+EST+1];pts=pts.filter(p=>p.z<e.z+1&&(!q||p.z>q.z+3));}
  if(ri>=0){const r=L.rotas[ri]; const rz=Math.min(...r.pts.map(p=>p.z)); const pre=pts.slice(0,r.de), pos=pts.slice(r.de).filter(p=>p.z<rz-2); tok=L.fichas[r.ficha]; const k=r.pts.findIndex(p=>Math.abs(p.z-tok.z)<.1&&Math.abs(p.x-tok.x)<1); 
    const rp=r.pts.map((p,i)=>i===(k<0?r.pts.length-1:k)?{...p,tok:1}:p); pts=[...pre,...rp,...pos];}
  {const e=EST!==undefined&&L.est[+EST];Y.reset(e?{x:e.x,y:e.y,z:e.z}:{x:0,y:L.y0||0,z:-1.5},0);} let DE=+(process.env.DE||0); if(process.env.PERTO&&ri>=0){DE=Math.max(0,L.rotas[ri].de-3);const k=L.rotas[ri].de+L.rotas[ri].pts.length+3;pts=pts.slice(0,k);} if(DE){const q=pts[DE];Y.reset({x:q.x,y:q.y+.05,z:q.z},0);} const ev={}; const on=(id,d)=>{const k=id+(d.k?':'+d.k:'');ev[k]=(ev[k]||0)+1;};
  let wi=DE?DE+1:0,t=0,deaths=0,gotTok=false,best0=null,lastP=0; const log=[];
  const run=(a,n,adv)=>{ for(let i=0;i<n;i++){ const p=P.p,w=pts[adv.wi],tt=a.t0+i*H, s=a.seg[tt<a.d1?0:1]; let wx=w.move&&w.move.ax!=='y'?(w.move.ax==='z'?w.x:w.move.q):w.x, wz=w.move&&w.move.ax==='z'?w.move.q:w.z; const dx=wx-p.x,dz=wz-p.z,dd=Math.hypot(dx,dz)||1; const an=Math.atan2(dx,dz)+s.a, k=s.k*(dd<.5&&!w.ar?.3:1);
      const I={x:Math.sin(an)*k,z:Math.cos(an)*k,jump:Math.abs(tt-s.j-(tt<a.d1?0:a.d1))<H/2,hold:s.h,slide:Math.abs(tt-s.s-(tt<a.d1?0:a.d1))<H/2,slideHold:s.s<9,flip:false,walk:k<.5};
      if(gravar&&!W.mute)gravar.push([+I.x.toFixed(4),+I.z.toFixed(4),+I.jump,+I.hold,+I.slide,+I.slideHold,+I.walk]); if(gravar&&!W.mute){I.x=+I.x.toFixed(4);I.z=+I.z.toFixed(4);}
      Y.step(H,I); if(process.env.PP&&!W.mute)(global.PPs=global.PPs||[]).push([p.x,p.y,p.z,P.st,L.movers.some(m=>Math.abs(m.b.minz-p.z)<8)?1:0]);
      if(tok&&!adv.tok&&Math.hypot(tok.x-p.x,tok.z-p.z)<.95&&p.y<tok.y+.6&&p.y+P.h>tok.y-.6)adv.tok=true;
      { const w=pts[adv.wi]; const wy=w.move?(w.move.ax==='y'?w.move.q:w.y):w.y, wzz=w.move&&w.move.ax==='z'?w.move.q:w.z; const h=Math.hypot(w.x-p.x,wzz-p.z); const ok=w.tok?adv.tok:w.ar?h<1.6&&p.y>w.y-1.4:(h<(w.largo?1.9:1.5)&&p.y>wy-.4&&p.y<wy+(w.move?1.6:3.2)&&(P.g||h<.8||w.largo));
        if(ok){adv.wi++; if(adv.wi>=pts.length){adv.fim=true;return;}} }
      if(P.morto||p.y<(L.quedaEm?L.quedaEm(p.z):L.killY)||p.y<adv.min-9){adv.morto=true;return;} } };
  const seg=()=>{const r=R(); return {a:r<.55?0:(R()-.5)*(r<.85?1.6:5),k:R()<.88?1:R()<.5?0:.4,j:R()<.55?Math.floor(R()*50)*H:99,h:R()<.75,s:R()<.16?Math.floor(R()*30)*H:99};};
  const custo=a=>{ if(a.fim)return -1e6; const p=P.p,w=pts[a.wi]; const wy=w.move&&w.move.ax==='y'?w.move.q:w.y; const wzz=w.move&&w.move.ax==='z'?w.move.q:w.z; let c=-(a.wi)*30; const h=Math.hypot(w.x-p.x,wzz-p.z),dy=wy-p.y; c+=Math.min(28,h+(dy>0?dy*1.6:0)); if(a.morto)c+=5000; else if(!P.g&&P.st!=='agarra'&&P.st!=='cabo'&&P.st!=='barra'&&P.st!=='escala'&&P.st!=='vault'){const f=Y.prever(); if(P.st!=='sobe'&&P.st!=='parede'&&!f)c+=600; else if(f&&f.y<Math.min(...pts.slice(Math.max(0,a.wi-1),a.wi+1).map(q=>q.y))-2.2)c+=250;} else if(p.y<Math.min(pts[Math.max(0,a.wi-1)].y,wy)-2.4)c+=250; c-=Math.min(4,P.hs*.15); if(P.stumbleT>0)c+=3; return c; };
  let prev=null; let stuck=0;
  while(t<maxT){
    const s=Y.snap(); W.mute=true; let b=null,bc=1e9; const N=stuck>10?150:44,hz=stuck>10?2:1.25;
    for(let i=0;i<N;i++){ let a; if(i===0&&prev)a={...prev,t0:prev.t0+.1}; else if(i===1)a={seg:[{a:0,k:1,j:99,h:1,s:99},{a:0,k:1,j:99,h:1,s:99}],d1:.5,t0:0}; else if(i===2)a={seg:[{a:0,k:1,j:0,h:1,s:99},{a:0,k:1,j:99,h:1,s:99}],d1:.6,t0:0}; else if(i===3)a={seg:[{a:0,k:0,j:99,h:1,s:99},{a:0,k:0,j:99,h:1,s:99}],d1:.6,t0:0}; else a={seg:[seg(),seg()],d1:.1+R()*.8,t0:0};
      const adv={wi,tok:gotTok,min:Math.min(P.p.y,pts[wi].y)}; run(a,Math.round(hz/H),adv); const c=custo(adv); if(c<bc){bc=c;b=a;} Y.restore(s); }
    W.mute=false; W.on=on; const adv={wi,tok:gotTok,min:Math.min(P.p.y,pts[wi].y)}; run(b,12,adv); t+=.1; if(adv.wi>wi)stuck=0; else stuck+=.1; wi=adv.wi; gotTok=adv.tok; prev=b; 
    if(adv.fim&&process.env.PP)require('fs').writeFileSync(process.env.PP,JSON.stringify({via:L.pontos.map(p=>({x:p.x,y:p.y,z:p.z})),p:global.PPs}));if(adv.fim&&gravar)require('fs').writeFileSync(process.env.G,JSON.stringify(gravar)); if(adv.fim)return{ok:true,t:t.toFixed(1),tok:gotTok,ev,erros:W.log}; if(adv.morto)return{ok:false,morto:true,wi,n:pts.length,pt:pts[wi],p:P.p,t:t.toFixed(1),st:P.st}; if(stuck>25)return{ok:false,preso:true,wi,n:pts.length,pt:{...pts[wi],move:!!pts[wi].move},p:P.p,st:P.st,t:t.toFixed(1)};
  } return{ok:false,tempo:true,wi};
}
module.exports={robo,F,T,city};
if(require.main===module){ const [,,fi,q]=process.argv; const nSem=+(process.env.SEM||4); const L=F.montar(+fi<0?F.TREINO:F.LEVELS[fi],new T.Group(),DI); const list=q==='main'?[-1]:q!==undefined&&q!=='all'?[+q]:[-1,...L.rotas.map((_,i)=>i)];
  for(const r of list){ let o; for(let s=1;s<=nSem;s++){ o=robo(+fi,r,s); if(o.ok&&(r<0||o.tok)){o.sem=s;break;} else if(process.env.V)console.log('   ',s,JSON.stringify(o)); } console.log(+fi+1,r<0?'principal':L.rotas[r].nome+(L.rotas[r].seg?' *':''),JSON.stringify(o)); } }
