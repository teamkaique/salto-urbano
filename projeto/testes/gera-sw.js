// refaz sw.js com a lista de arquivos e uma versão nova a cada mudança. Uso: node gera-sw.js <pasta do jogo>
const fs=require('fs'),path=require('path'),cr=require('crypto'),J=path.resolve(process.argv[2]||'.');const L=[];const anda=d=>{for(const f of fs.readdirSync(path.join(J,d)).sort()){const r=d?d+'/'+f:f,s=fs.statSync(path.join(J,r));if(s.isDirectory()){if(!/^(testes|backup|node_modules)/.test(f))anda(r);}else if(!/\.bin$|^sw\.js$|LEIA-ME|\.md$/.test(r))L.push(r);}};anda('');const h=cr.createHash('sha1');for(const f of L)h.update(f).update(fs.readFileSync(path.join(J,f)));
fs.writeFileSync(path.join(J,'sw.js'),`/* Guarda o jogo no aparelho para abrir sem internet. Gerado por testes/gera-sw.js: rode de novo depois de mudar qualquer arquivo. */
const VERSAO = 'salto-${h.digest('hex').slice(0,10)}', ARQUIVOS = ${JSON.stringify(['./',...L])};
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('salto-') && n !== VERSAO).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; e.respondWith(caches.open(VERSAO).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
`);console.log(L.length,'arquivos');
