/* monta a cidade aberta sem navegador: só colisões e rede de caminhos */
const fs=require('fs'),path=require('path'),J=process.env.JOGO||path.join(__dirname,'../');global.window=global;global.matchMedia=()=>({matches:false});const T=require('three');global.THREE=T;
for(const f of ['fisica','megacidade'])(0,eval)(fs.readFileSync(J+f+'.js','utf8'));
module.exports=(D=1)=>{const nada=()=>{},mat=()=>new T.MeshBasicMaterial(),M=new Proxy({},{get:(o,k)=>o[k]||=mat()});const city={M,leve:process.env.LEVE!=='0',C:h=>new T.Color(h),box:(w,h,d)=>new T.BoxGeometry(w,h,d),cyl:(r,h,s=12,r2=r)=>new T.CylinderGeometry(r2,r,h,s),put:nada,building:nada,abrir:nada,blocao:f=>f(),transito:nada,palmeira:nada,guardaSol:nada,crane:nada,lamp:nada,acUnit:nada,waterTank:nada,sign:nada,billboard:nada};
const mc=Megacidade(T,city),L=mc.montar(new T.Group(),D);const Y=Fisica();Y.modo('livre');Y.build(L.boxes,L.movers,L);return{mc,L,Y};};
