/* Robô da cidade aberta: anda por cada elo da rede com a física de verdade, só com os comandos de quem joga.
   uso: node mega_robo.js [dificuldade 0-2] [filtro] ; sem acessórios e sem habilidades */
const D=+(process.argv[2]??1),filtro=process.argv[3]||'',{L,Y}=require('./mega_lib.js')(D),{P,W}=Y,H=1/120;W.letal=false;let dano=0;W.on=(k,d)=>{if(k==='dano')dano++;if(k==='tropeco')Y.trop=(Y.trop||0)+1;};
const hyp=Math.hypot,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function chegou(q,prox){const p=P.p,d=hyp(p.x-q.x,p.z-q.z),dy=p.y-q.y,ult=!prox;if(q.t==='escala'&&(P.st==='coluna'))return dy>-.12&&d<.9;if(q.t==='barra')return P.st==='barra'&&d<1.6;if(q.t==='leva')return P.g&&P.gbox&&P.gbox.type==='move'&&Math.abs(dy)<.55;if(!(P.g&&(P.st==='chao'||P.st==='desliza')))return false;const r=q.t==='cabo'?6:q.t==='espera'?1.1:q.t==='mola'?4:prox&&prox.t==='anda'?1.25:.95;return d<r&&Math.abs(dy)<.75;}
let fita=null;/* gravação opcional dos comandos, para a subida sem interrupção */
function rodar(q,prox,k){const rolo=[]; // k: {espera, pulo:'nada'|'borda'|'parede'|'tempo', v, anda}
  const s0=Y.snap(),d0=dano;let t=0,pul=false,est=0,ant=0,ub=0,tb=0;const T=k.T||(9+Math.max(0,q.y-s0.p.y)*.55+(q.t==='cabo'?hyp(q.x-s0.p.x,q.z-s0.p.z)/9:0));
  while(t<T){const p=P.p;let dx=q.x-p.x,dz=q.z-p.z,d=hyp(dx,dz)||1e-6;let ix=dx/d,iz=dz/d,m=1,jump=false,walk=false,slide=false;const st=P.st;
    if(t<k.espera){ix=iz=0;}else if(q.t==='leva'&&P.gbox&&P.gbox.type==='move'){const g=P.gbox,cx=(g.minx+g.maxx)/2,cz=(g.minz+g.maxz)/2;ix=cx-p.x;iz=cz-p.z;const l=hyp(ix,iz);if(l<.35)ix=iz=0;else{ix/=l;iz/=l;walk=true;}}
    else if(st==='agarra'){const h=P.sd;ix=iz=0;if(p.y<q.y-1||Math.abs(q.y-h.edge)<1.2)ix=0;const lat=h.ax==='x'?'z':'x',dl=(q[lat]-p[lat]);const I={x:0,z:0};if(k.lado&&Math.abs(dl)>.9&&P.stT>.3){I[lat]=Math.sign(dl);}else I[h.ax]=h.s;ix=I.x;iz=I.z;if(k.jag&&P.stT>.5&&(P.stT%.6)<H*1.5)jump=true;}
    else if(st==='coluna'){const h=P.sd,sa=Math.sin(h.a),ca=Math.cos(h.a);if(p.y<q.y-.08&&q.t==='escala'){ix=-sa;iz=-ca;}else if(P.stT>.25){jump=(P.stT%.4)<H*1.5;}}
    else if(st==='barra'){if(P.stT>(k.bar||.3))jump=(P.stT%.3)<H*1.5;}
    else if(st==='cabo'){}
    else if(st==='chao'||st==='desliza'||st==='rola'){ const hs=P.hs;if(d<1.1)m=clamp(d/1.0,.25,1);if(k.anda&&d<3)walk=true;if(!pul&&k.pulo==='borda'){const a=k.v||.25,f=Y.floor(p.x+ix*a*1,p.y+.3,p.z+iz*a*1);if(f<p.y-1&&P.g){jump=true;}}else if(!pul&&k.pulo==='tempo'&&t>k.espera+(k.v||0)){jump=true;}else if(!pul&&k.pulo==='parede'){const o=Y.look(ix,iz,(k.v||.8));if(o&&o.rel>.4&&P.g)jump=true;}if(jump){pul=true;ub=t;} }
    else if(st==='ar'||st==='queda'){const hs=hyp(P.v.x,P.v.z),h=Math.max(.01,p.y-q.y),tl=(P.v.y+Math.sqrt(Math.max(0,P.v.y*P.v.y+2*30*h)))/30;if(k.mira!==0){const vx=dx/Math.max(tl,.08),vz=dz/Math.max(tl,.08),ex=vx-P.v.x,ez=vz-P.v.z,l=hyp(ex,ez);if(P.v.y<2||q.t==='mola'){if(l>.5){ix=ex/l;iz=ez/l;m=1;}else{ix=vx/9;iz=vz/9;m=1;}}}if(k.duplo&&P.wallT>0&&P.kickCD<=0&&t-tb>.2){jump=true;tb=t;}}
    const cmd={x:ix*m,z:iz*m,jump,hold:k.hold!==0,walk,slide};rolo.push(cmd);Y.step(H,cmd);t+=H;if(t>k.espera&&chegou(q,prox))return{ok:true,t,s0,rolo};if(P.p.y<Math.min(s0.p.y,q.y)-7)break;}
  Y.restore(s0);dano=d0;return{ok:false};}
function politicas(q,ant,prox){const l=[];const E=(o)=>l.push({espera:0,hold:1,...o});const a=q.t,mv=q.m||(ant&&ant.m);
  if(a==='anda'||a==='espera'){E({pulo:'nada'});E({pulo:'parede',v:.7});E({pulo:'parede',v:1.2});E({pulo:'nada',anda:1});for(const v of[.25,.5])E({pulo:'borda',v});for(const v of[.1,.3,.6,1])E({pulo:'tempo',v});}
  else if(a==='leva'){const per=2*Math.PI/q.m.w;for(let e=0;e<per+.3;e+=Math.max(.25,per/60))for(const p of['nada','borda'])E({pulo:p,v:.3,espera:e,T:e+per+3});}
  else if(ant&&ant.t==='leva'){const per=2*Math.PI/ant.m.w;for(let e=0;e<per+.3;e+=Math.max(.2,per/60))for(const p of[['nada',0],['borda',.3]])E({pulo:p[0],v:p[1],espera:e,T:e+4,segue:1});}
  else{for(const v of[.25,.12,.45,.7,1])for(const h of[1,0])E({pulo:'borda',v,hold:h});for(const v of[.8,.5,1.2,1.7])E({pulo:'parede',v});for(const v of[0,.15,.3,.5,.7,.9])E({pulo:'tempo',v});E({pulo:'nada'});for(const v of[.25,.6])E({pulo:'borda',v,mira:0});for(const v of[.25,.6])E({pulo:'borda',v,lado:1});for(const v of[.8,1.2])E({pulo:'parede',v,jag:1});for(const v of[0,.3,.6])E({pulo:'tempo',v,lado:1,jag:1});for(const e of[.4,.8,1.2,1.8,2.4])for(const v of[.25,.6])E({pulo:'borda',v,espera:e,T:9+e});for(const b of[.45,.6,.8,1])E({pulo:'borda',v:.25,bar:b});}
  if(D||1)if(a!=='leva'&&!(ant&&ant.t==='leva'))for(const e of[.5,1,1.6,2.2])E({pulo:a==='anda'?'nada':'borda',v:.3,espera:e,T:9+e});return l;}
function seguir(pts,rot){const p0=pts[0];if(!rot){Y.reset({x:p0.x,y:p0.y+.02,z:p0.z},0);for(let i=0;i<20;i++)Y.step(H,{x:0,z:0});}const pilha=[];let tot=0;
  for(let i=1;i<pts.length;i++){const q=pts[i],an=pts[i-1],pr=pts[i+1];let ok=null;const d1=dano;const l=politicas(q,an,pr);let melhor=null;for(const k of l){const r=rodar(q,pr,k);if(r.ok){if(dano===d1){ok=r;break;}if(!melhor){melhor={k};}Y.restore(r.s0);dano=d1;}}if(!ok&&melhor){ok=rodar(q,pr,melhor.k);}
    if(!ok){return{ok:false,i,q,an,st:P.st,p:{...P.p}};}if(fita)for(const c of ok.rolo)fita.push(c);tot+=ok.t;}
  return{ok:true,t:tot};}
if(require.main!==module){module.exports={L,Y,H,seguir,grava:()=>fita=[],danos:()=>dano};}else{
let bom=0,ruim=[],n=0,dtot=0,tempo=0;const cam=new Set();for(let i=1;i<L.caminho.length;i++)cam.add(L.caminho[i-1]+'-'+L.caminho[i]);
const jafoi=new Set();for(const e of L.elos){if(e.rua)continue;const id=e.a+'-'+e.b;const princ=cam.has(id)||cam.has(e.b+'-'+e.a);if(filtro==='rota'&&!princ)continue;if(filtro&&filtro!=='rota'&&e.como!==filtro)continue;n++;let pts=e.pts;if(princ&&cam.has(e.b+'-'+e.a)&&!cam.has(id)){pts=e.pts.slice().reverse().map((q,i,l)=>({...q,t:i&&l[i-1]&&(e.pts[e.pts.length-i].t!=='anda')?'desce':'anda'}));}
  const d0=dano;const r=seguir(pts);dtot+=dano-d0;if(r.ok){bom++;tempo+=r.t;}else{const a=L.nos[e.a],b=L.nos[e.b],nm=x=>x.teto&&x.teto.q?`${x.teto.q.i},${x.teto.q.k}:${x.teto.j}`:`(${x.x.toFixed(0)},${x.h.toFixed(0)},${x.z.toFixed(0)})`;ruim.push(`${princ?'ROTA ':''}${e.como||'anda'} ${nm(a)} h${a.h.toFixed(1)} → ${nm(b)} h${b.h.toFixed(1)}: parou no ponto ${r.i} (${r.q.t}) alvo ${r.q.x.toFixed(1)},${(r.q.y+60).toFixed(1)},${r.q.z.toFixed(1)}; corpo ${r.st} ${r.p.x.toFixed(1)},${(r.p.y+60).toFixed(1)},${r.p.z.toFixed(1)}`);}}
console.log(ruim.join('\n'));console.log(`dificuldade ${D}: ${bom} de ${n} elos feitos; ${dtot} danos; ${tempo.toFixed(0)} s somando todos`);process.exit(ruim.length?1:0);}
