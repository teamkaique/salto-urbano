// joga de verdade (física + animação, sem desenhar) e anota quais gravações o jogo escolheu sozinho; mede saltos de pose
const nav=require('./nav.js');const S={v:4,modo:'livre',unlocked:9,best:{},rank:{},hora:'dia'};(async()=>{const x=await nav({v:{width:160,height:160},save:S});await x.p.waitForFunction(()=>__dbg.hero.lista().length>100);
const r=await x.p.evaluate(()=>{const d=__dbg,P=d.P,H=d.hero,o={};H.usados.clear();let ant=null,pico=[];const roda=(e,n,f,topo)=>{d.startTreino();d.irEst(e);for(let i=0;i<n;i++){const c={x:0,z:0,jump:false,hold:true,slide:false,slideHold:false,flip:false,sprint:false};f(c,i);d.passo(c);if(i%2)H.update(1/60,P,{run:8.3,floor:d.fis.floor,perto:d.fis.perto,topo:d.fis.topo,olhar:()=>null});const h=H.hands()[0];if(!isFinite(h.x+h.y+h.z))throw'NaN '+H.cena;if(P.p.y<-3||P.p.z<-900)d.irEst(e);}};
const volta=()=>{if(P.g&&Math.abs(P.p.z-z0)>9){P.p.z=z0;}};let z0=0;
roda(2,60,()=>{});z0=P.p.z;
roda(2,60000,()=>{}); // parado: gestos
for(let k=0;k<60;k++)roda(2,150,(c,i)=>{c.jump=i===30;}); // saltos parados
for(let k=0;k<60;k++)roda(2,190,(c,i)=>{c.z=i<20?0:i>110?0:-.35;c.jump=i===70;});
for(let k=0;k<60;k++)roda(2,260,(c,i)=>{c.z=i<30||i>170?0:-1;c.jump=i===100;c.flip=k%2&&i===116;c.sprint=k%3===0;});
for(let k=0;k<40;k++)roda(11,230,(c,i)=>{c.z=i<30||i>150?0:-1;if(i===20&&k%2){P.p.y+=2+k%8*.8;P.g=false;P.v.y=0;c.z=0;}});
roda(2,9000,(c,i)=>{c.z=-1;if(P.g&&P.p.z<z0-6)P.p.z+=6;});
const extra={};for(const g of ['vitoria','derrota','levanta'])for(let i=0;i<14;i++)H.sortear(g);
for(let e=0;e<d.L.est.length;e++)for(let k=0;k<12;k++)roda(e,420,(c,i)=>{c.z=-1;c.slide=i===60+k*10;c.slideHold=i>60+k*10&&i<110+k*10;c.jump=k%2?i%90===50:false;});
const L=H.lista();return{fora:L.filter(m=>!H.usados.has(m.n)).map(m=>m.n+' '+m.t),usados:H.usados.size,total:L.length};});console.log(JSON.stringify(r,null,0));await x.fim();})();
