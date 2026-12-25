/* Subida completa da cidade aberta numa partida só: começa parado na rua, no ponto em que o jogo começa, e vai até o topo da torre.
   1) o robô acha os comandos trecho a trecho; 2) a partida é refeita do zero com esses comandos, sem voltar, sem pular e sem reposicionar o corpo.
   uso: node mega_continua.js [dificuldade 0-2] */
const D=+(process.argv[2]??1);process.argv[3]='';const{L,Y,H,seguir,grava}=require('./mega_robo.js'),{P,W}=Y;
const pts=[{...L.inicio,t:'anda'}];const n0=L.nos[L.caminho[0]];pts.push({x:n0.x,y:n0.y??n0.h-60,z:n0.z,t:'anda'});
const viz=new Map();for(const e of L.elos){const p=(a,b,q)=>{const k=a+'-'+b;if(!viz.has(k)||e.como==='rota')viz.set(k,q);};p(e.a,e.b,e.pts);}
/* da rua até o primeiro nó: usa a rede de calçadas */
const rua=[];{let m=-1,dm=1e9;for(let i=0;i<L.nos.length;i++){const a=L.nos[i];if(a.h>.6||!a.viz||!a.viz.length)continue;const d=Math.hypot(a.x-L.inicio.x,a.z-L.inicio.z);if(d<dm){dm=d;m=i;}}
const t=Megacidade.L?null:null;const f=[[0,m]],dist=new Map([[m,0]]),vem=new Map();while(f.length){f.sort((a,b)=>a[0]-b[0]);const[d,n]=f.shift();if(n===L.caminho[0])break;if(d>dist.get(n))continue;for(const e of L.elos){if(e.a!==n)continue;const b=L.nos[e.b],a=L.nos[n],c=d+Math.hypot(a.x-b.x,a.z-b.z)+Math.abs(a.h-b.h);if(c<(dist.get(e.b)??1e9)){dist.set(e.b,c);vem.set(e.b,e);f.push([c,e.b]);}}
for(const e of L.elos){if(e.b!==n||!e.rua)continue;const b=L.nos[e.a],a=L.nos[n],c=d+Math.hypot(a.x-b.x,a.z-b.z);if(c<(dist.get(e.a)??1e9)){dist.set(e.a,c);vem.set(e.a,{a:n,b:e.a,pts:e.pts.slice().reverse()});f.push([c,e.a]);}}}
let k=L.caminho[0];while(vem.has(k)){rua.unshift(vem.get(k));k=vem.get(k).a;}if(k!==m)throw new Error('a rua não chega ao começo da rota');rua.m=m;}
const seq=[{...L.inicio,t:'anda'}];const poe=q=>{for(const p of q){const u=seq.at(-1);if(Math.hypot(u.x-p.x,u.y-p.y,u.z-p.z)>.05)seq.push(p);}};
{const a=L.nos[rua.m];poe([{x:a.x,y:a.h-60,z:a.z,t:'anda'}]);}for(const e of rua)poe(e.pts);
for(let i=1;i<L.caminho.length;i++){const a=L.caminho[i-1],b=L.caminho[i];let q=viz.get(a+'-'+b);if(!q){const r=viz.get(b+'-'+a);if(!r)throw new Error('sem elo '+a+'-'+b);q=r.slice().reverse().map((p,i,l)=>({...p,t:i&&r[r.length-i].t!=='anda'?'desce':'anda'}));}poe(q);}
W.letal=false;W.t=0;Y.reset({...L.inicio},0);const ini={...P.p};const fita=grava();for(let i=0;i<20;i++){const c={x:0,z:0};fita.push(c);Y.step(H,c);}
const r=seguir(seq,true);if(!r.ok){console.log(`FALHA: parou no ponto ${r.i} de ${seq.length} (${r.q.t}) alvo ${r.q.x.toFixed(1)},${(r.q.y+60).toFixed(1)},${r.q.z.toFixed(1)}; corpo ${r.st} ${r.p.x.toFixed(1)},${(r.p.y+60).toFixed(1)},${r.p.z.toFixed(1)}`);process.exit(1);}
const f1={...P.p};
/* de novo, do zero, só com os comandos */
for(const k of ['movers'])if(L[k])for(const m of L[k])if(m.t!=null)m.t=0;W.t=0;W.letal=true;let morte=0,dano=0;const on=W.on;W.on=(k,d)=>{if(k==='morre'||k==='morte')morte++;if(k==='dano')dano++;};
Y.reset({...L.inicio},0);let salto=0,dist=0,sobe=0,mx=-99;const est={},reg=new Set();for(const c of fita){const a={...P.p};Y.step(H,c);const d=Math.hypot(P.p.x-a.x,P.p.y-a.y,P.p.z-a.z);dist+=d;salto=Math.max(salto,d);if(P.p.y>a.y)sobe+=P.p.y-a.y;mx=Math.max(mx,P.p.y+60);est[P.st]=(est[P.st]||0)+1;}
const t=L.topo,dt=Math.hypot(P.p.x-t.x,P.p.z-t.z),ok=[],T=(n,b,c)=>{ok.push(!!b);console.log(`${b?'ok   ':'FALHA'} ${n} — ${c}`);};
T('começa parado na rua',Math.abs(ini.y+60)<.6,`altura ${(ini.y+60).toFixed(2)} m`);
T('termina no topo da torre',P.p.y+60>214&&P.g,`altura ${(P.p.y+60).toFixed(1)} m, a ${dt.toFixed(1)} m do marco`);
T('a segunda partida repete a primeira sem reposicionar',Math.hypot(P.p.x-f1.x,P.p.y-f1.y,P.p.z-f1.z)<.05,`diferença ${Math.hypot(P.p.x-f1.x,P.p.y-f1.y,P.p.z-f1.z).toFixed(3)} m`);
T('nenhum salto de posição (teleporte)',salto<.45,`maior avanço num passo de 1/120 s: ${salto.toFixed(3)} m`);
T('ninguém morre no caminho com as regras de queda ligadas',morte===0,`${morte} mortes, ${dano} danos`);
console.log(`dificuldade ${D}: ${(fita.length*H/60).toFixed(1)} min de jogo, ${dist.toFixed(0)} m andados, ${sobe.toFixed(0)} m subidos; tempo por estado: ${Object.entries(est).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(v*H).toFixed(0)+'s').join(', ')}`);process.exit(ok.every(Boolean)?0:1);
