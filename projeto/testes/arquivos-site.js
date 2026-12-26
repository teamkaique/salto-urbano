/* Monta a versão do site em vários arquivos: um index.html pequeno e a pasta jogo/ com o resto. uso: node arquivos-site.js [pasta do jogo] [pasta de saída]
   Cada endereço leva a marca do conteúdo (?v=…): numa atualização o aparelho baixa só o que mudou, e nunca junta arquivo novo com antigo.
   manifest.webmanifest, sw.js e os ícones da raiz do site não são tocados. Para voltar atrás, basta subir o index.html de um arquivo só. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),J=path.resolve(process.argv[2]||path.join(__dirname,'..')),S=path.resolve(process.argv[3]||'site'),PASTA='jogo/';
const le=f=>fs.readFileSync(path.join(J,f)),marca=b=>crypto.createHash('sha256').update(b).digest('hex').slice(0,10),sri=b=>'sha256-'+crypto.createHash('sha256').update(b).digest('base64');
let h=le('index.html').toString();const usados=new Set(['index.html','sw.js','manifest.webmanifest']);fs.rmSync(path.join(S,PASTA),{recursive:true,force:true});fs.mkdirSync(path.join(S,PASTA,'lib'),{recursive:true});
const poe=f=>{const b=le(f);usados.add(f);fs.writeFileSync(path.join(S,PASTA,f),b);return b;};
h=h.replace(/url\((lib\/[\w.-]+\.woff2)\)/g,(m,f)=>`url(${PASTA}${f}?v=${marca(poe(f))})`);
h=h.replace(/<script>if \('serviceWorker'[^\n]*<\/script>\n?/,'');
const dados=fs.readdirSync(J).filter(f=>/\.(json|jpg|png|webp|mp3|wav)$/.test(f)&&!/^icone/.test(f)),V={};for(const f of dados)V[f]=marca(poe(f));for(const f of ['creditos.txt',...fs.readdirSync(path.join(J,'lib')).filter(f=>/LICENSE/.test(f)).map(f=>'lib/'+f)])poe(f);
const ponte=`<script>
/* entrega cada arquivo pelo endereço com a marca do conteúdo e tenta de novo quando o sinal falha */
(function () {
  var V = ${JSON.stringify(V)}, rede = window.fetch.bind(window), espera = function (t) { return new Promise(function (r) { setTimeout(r, t); }); };
  window.arquivo = function (n) { return V[n] ? '${PASTA}' + n + '?v=' + V[n] : n; };
  window.fetch = function (n, o) {
    if (typeof n !== 'string' || !V[n]) return rede(n, o);
    var k = 0, vai = function () { return rede(arquivo(n), o).then(function (r) { if (!r.ok && k < 3) throw 0; return r; }).catch(function (e) { if (k++ < 3) return espera(700 * k).then(vai); throw e; }); }; return vai();
  };
  /* arquivo do jogo que não chegou, ou que é de outra versão: recarrega a página uma vez; se continuar, avisa */
  window.faltou = function () {
    if (window.faltou.ja) return; window.faltou.ja = true; var n = 0; try { n = +sessionStorage.getItem('salto_faltou') || 0; sessionStorage.setItem('salto_faltou', n + 1); } catch (e) { n = 1; }
    if (n > 1) return; /* depois de duas tentativas fica o aviso do próprio jogo, com o botão de recarregar */
    var l = document.getElementById('loading'); if (l) l.textContent = 'O sinal falhou. Baixando de novo…';
    setTimeout(function () { var u = new URL(location.href); u.searchParams.set('r', Date.now().toString(36)); location.replace(u); }, 900 * (n + 1));
  };
})();
</script>
`;
h=h.replace(/<script src="([^"]+)"><\/script>/g,(m,f)=>{const b=poe(f),t=f.includes('three.min');return(t?ponte:'')+`<script src="${PASTA}${f}?v=${marca(b)}" integrity="${sri(b)}" onerror="faltou()"></script>`+(t?`\n<script>THREE.DefaultLoadingManager.setURLModifier(function (u) { return arquivo(u); }); (function (P) { var L = P.load; P.load = function (u, ok, pr, er) { var s = this, k = 0, vai = function () { return L.call(s, u, ok, pr, function (e) { if (k++ < 3) setTimeout(vai, 700 * k); else if (er) er(e); }); }; return vai(); }; })(THREE.ImageLoader.prototype);</script>`:'');});
h=h.replace('</body>',`<script>if (!faltou.ja) try { sessionStorage.removeItem('salto_faltou'); if (/[?&]r=/.test(location.search)) { var u = new URL(location.href); u.searchParams.delete('r'); history.replaceState(null, '', u); } } catch (e) {}</script>\n</body>`);
fs.writeFileSync(path.join(S,'index.html'),h);const todos=[];(function anda(d){for(const f of fs.readdirSync(path.join(J,d)))fs.statSync(path.join(J,d,f)).isDirectory()?['testes','backup-versao-4'].includes(f)||anda(path.join(d,f)):todos.push(path.join(d,f));})('');
const falta=todos.filter(f=>!usados.has(f)&&!/RELATORIO|LEIA-ME|^icone/.test(f));if(falta.length)throw new Error('ficou de fora: '+falta.join(', '));
console.log(S,`index.html ${(h.length/1e3).toFixed(0)} KB e ${usados.size-3} arquivos em ${PASTA}`);
