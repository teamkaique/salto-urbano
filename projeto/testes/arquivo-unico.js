/* Junta o jogo inteiro num index.html só, para hospedar com um arquivo. uso: node arquivo-unico.js [pasta do jogo] [saída] */
const fs=require('fs'),path=require('path'),J=path.resolve(process.argv[2]||path.join(__dirname,'..')),S=process.argv[3]||path.join(J,'index-unico.html'),le=f=>fs.readFileSync(path.join(J,f)),b64=f=>le(f).toString('base64');
let h=le('index.html').toString();const js=f=>le(f).toString().replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--'),usados=new Set(['index.html','sw.js','manifest.webmanifest']);
h=h.replace(/url\((lib\/[\w.-]+\.woff2)\)/g,(m,f)=>{usados.add(f);return`url(data:font/woff2;base64,${b64(f)})`;});
/* a ligação com o manifesto fica: sem ela o Android não oferece a instalação. manifest.webmanifest, icone-192.png e icone-512.png vão ao lado do index.html */
h=h.replace(/(<link rel="(?:icon|apple-touch-icon)" href=")([\w.-]+)"/g,(m,a,f)=>{usados.add(f);return`${a}data:image/png;base64,${b64(f)}"`;});
h=h.replace(/<script>if \('serviceWorker'[^\n]*<\/script>\n?/,'');
const TIPO={'.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav'},dados=fs.readdirSync(J).filter(f=>TIPO[path.extname(f)]&&!/^icone/.test(f));
let bloco='';for(const f of dados){usados.add(f);const j=f.endsWith('.json');bloco+=`<script type="text/plain" class="arq" data-n="${f}" data-t="${TIPO[path.extname(f)]}"${j?'':' data-b="1"'}>${j?le(f).toString().replace(/<\//g,'<\\/'):b64(f)}</script>\n`;}
/* os arquivos embutidos são entregues no lugar da rede, na primeira vez que o jogo pede cada um */
const ponte=`<script>
(function () {
  var guarda = {}, url = {}, rede = window.fetch.bind(window);
  document.querySelectorAll('script.arq').forEach(function (e) { guarda[e.dataset.n] = e; });
  function dado(n) { var e = guarda[n]; if (!e.dataset.b) return e.textContent; var s = atob(e.textContent), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  window.arquivo = function (n) { var e = guarda[n]; return !e ? n : url[n] = url[n] || URL.createObjectURL(new Blob([dado(n)], { type: e.dataset.t })); };
  window.fetch = function (n, o) { return typeof n === 'string' && guarda[n] ? Promise.resolve().then(function () { return new Response(dado(n), { headers: { 'content-type': guarda[n].dataset.t } }); }) : rede(n, o); };
})();
</script>
`;
h=h.replace(/<script src="([^"]+)"><\/script>/g,(m,f)=>{usados.add(f);let t=js(f);if(f==='corredor.js'){const a='.src = `p${p.id}_masc.png`';if(t.split(a).length!==2)throw new Error('imagem de máscara');t=t.replace(a,()=>'.src = arquivo(`p${p.id}_masc.png`)');}return(f.includes('three.min')?bloco+ponte:'')+`<script>\n${t}\n</script>`+(f.includes('three.min')?'\n<script>THREE.DefaultLoadingManager.setURLModifier(function (u) { return arquivo(u); });</script>':'');});
const lic=['creditos.txt','lib/three-LICENSE.txt','lib/fontes-LICENSE.txt','lib/supabase-LICENSE.txt'];h=h.replace('</body>',()=>`<script type="text/plain" id="licencas">\n${lic.map(f=>{usados.add(f);return le(f).toString();}).join('\n\n----------\n\n').replace(/<\//g,'<\\/')}\n</script>\n</body>`);
const todos=[];(function anda(d){for(const f of fs.readdirSync(path.join(J,d)))fs.statSync(path.join(J,d,f)).isDirectory()?['testes','backup-versao-4'].includes(f)||anda(path.join(d,f)):todos.push(path.join(d,f));})('');
fs.writeFileSync(S,h);console.log(S,(fs.statSync(S).size/1e6).toFixed(1)+' MB; de fora:',todos.filter(f=>!usados.has(f)&&!/RELATORIO|LEIA-ME/.test(f)).join(', ')||'nada');
