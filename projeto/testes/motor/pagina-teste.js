/* Monta a pasta teste-luz/ do site: o mesmo jogo que está no ar, com a luz nova da fase 1 ligada, para medir num celular de verdade.
   Usa os arquivos do próprio site (jogo/); só visual.js, jogo.js e luz.js são da pasta de teste. Não muda nada no endereço normal.
   uso: node pagina-teste.js <pasta do site montada a partir deste código> <pasta do site que está no ar> <saída teste-luz>
   A página não grava nada no aparelho: o progresso de verdade é só lido, e o que acontece no teste some ao fechar. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), [, , NOVO, AR, S] = process.argv, MEUS = ['visual.js', 'jogo.js'];
const h10 = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 10), h64 = b => 'sha256-' + crypto.createHash('sha256').update(b).digest('base64');
let h = fs.readFileSync(path.join(NOVO, 'index.html'), 'utf8'); const troca = (a, b) => { const n = typeof a === 'string' ? h.split(a).length - 1 : (h.match(a) || []).length; if (n !== 1) throw new Error('não encaixou (' + n + '): ' + a); h = h.replace(a, () => b); };
/* tudo o que não é do teste tem de ser igual ao que está no ar */
for (const f of fs.readdirSync(path.join(NOVO, 'jogo'), { recursive: true })) { const a = path.join(NOVO, 'jogo', f); if (fs.statSync(a).isDirectory() || MEUS.includes(f) || f === 'sw.js') continue; if (!fs.readFileSync(a).equals(fs.readFileSync(path.join(AR, 'jogo', f)))) throw new Error('diferente do que está no ar: ' + f); }
fs.rmSync(S, { recursive: true, force: true }); fs.mkdirSync(S, { recursive: true });
for (const f of MEUS) { const b = fs.readFileSync(path.join(NOVO, 'jogo', f)); fs.writeFileSync(path.join(S, f), b); troca(`src="jogo/${f}?v=${h10(b)}"`, `src="teste-luz/${f}?v=${h10(b)}"`); }
const luz = fs.readFileSync(path.join(__dirname, 'luz.js')); fs.writeFileSync(path.join(S, 'luz.js'), luz);
troca('<meta charset="utf-8">', `<meta charset="utf-8">
<base href="../">
<meta name="robots" content="noindex">
<script>
/* teste: nada é gravado no aparelho nem enviado para a internet */
(function () {
  var q = new URLSearchParams(location.search), S = Storage.prototype, G = S.getItem, L = null, m = {}, fora = {}; window.LUZ = q.get('luz') !== '0'; try { L = localStorage; } catch (e) {}
  S.getItem = function (k) {
    if (this !== L) return G.call(this, k); if (k in m) return m[k]; if (fora[k] || k === 'saltoUrbano_nuvem') return null; var v = G.call(this, k);
    if (k === 'saltoUrbano' || k === 'saltoUrbano_copia') try { var s = JSON.parse(v); if (s) { (s.cfg = s.cfg || {}).fps = true; v = JSON.stringify(s); } } catch (e) {} return v; };
  var P = S.setItem, R = S.removeItem; S.setItem = function (k, v) { if (this !== L) return P.call(this, k, v); m[k] = String(v); delete fora[k]; }; S.removeItem = function (k) { if (this !== L) return R.call(this, k); delete m[k]; fora[k] = 1; };
  var F = window.fetch; window.fetch = function (u) { return /supabase/.test(String(u && u.url || u)) ? Promise.reject(new Error('desligado no teste')) : F.apply(this, arguments); };
  /* medida da corrida inteira: tira os 2 primeiros segundos e as pausas */
  var H = new Uint32Array(400), n = 0, soma = 0, t = 0, trava = 0, fase = -1, jogando = false, ult = 0;
  function conta() { if (n < 60) return ''; var k = Math.max(1, n / 100 | 0), r = k, s = 0; for (var i = 399; i >= 0 && r > 0; i--) { var a = Math.min(r, H[i]); s += a * (i + .5) / 2; r -= a; } return 'média ' + (1000 / (soma / n)).toFixed(0) + ' · pior 1% ' + (1000 / (s / k)).toFixed(0) + ' · ' + (t / 1000).toFixed(0) + ' s' + (trava ? ' · travou ' + trava + 'x' : ''); }
  window.MedeLuz = function (ms, modo, f, escondido) {
    var j = modo === 'play'; if (j && !jogando && (modo0 !== 'pause' || f !== fase)) { H.fill(0); n = soma = t = trava = 0; fase = f; } if (j !== jogando) { jogando = j; mostra(); } modo0 = modo; if (!j || escondido) return; t += ms; if (t < 2000) return;
    if (ms > 200) { trava++; return; } H[Math.min(399, ms * 2 | 0)]++; n++; soma += ms; if (t - ult > 500 || t < ult) { ult = t; mostra(); } }; var modo0 = '';
  function mostra() { var e = document.getElementById('luzT'); if (!e) return; document.getElementById('luzM').textContent = conta(); document.getElementById('luzB').style.display = jogando ? 'none' : ''; /* correndo: embaixo do quadro de moedas, sem tapar o tempo. No menu: no meio, em cima do chão */ var pe = innerHeight > innerWidth; e.style.left = jogando || pe ? 'max(6px,env(safe-area-inset-left))' : '50%'; e.style.top = jogando ? '74px' : ''; e.style.bottom = jogando ? '' : pe ? '38.5%' : '64px'; e.style.transform = jogando || pe ? '' : 'translateX(-50%)'; }
  addEventListener('DOMContentLoaded', function () {
    var d = document.createElement('div'); d.id = 'luzT'; d.style.cssText = 'position:fixed;z-index:99999;font:600 12px/1.35 system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.62);padding:2px 9px;border-radius:9px;text-align:center;pointer-events:none;white-space:nowrap';
    d.innerHTML = '<b style="color:#ffc629">TESTE ' + (LUZ ? 'B: luz nova' : 'A: luz de hoje') + '</b> <span id="luzM"></span> <a id="luzB" style="pointer-events:auto;display:inline-block;color:#7fd4ff;text-decoration:underline;padding:6px 4px" href="teste-luz/?luz=' + (LUZ ? 0 : 1) + '">trocar para ' + (LUZ ? 'A' : 'B') + '</a>'; document.body.appendChild(d); mostra(); addEventListener('resize', mostra); });
})();
</script>`);
h = h.replace(/<link rel="manifest"[^\n]*\n/, '').replace(/<title>[^<]*<\/title>/, '<title>Salto Urbano, teste da luz nova</title>'); if (/serviceWorker\.register/.test(h)) throw new Error('a página de teste não pode guardar nada no aparelho');
{ const m = /<script src="jogo\/lib\/three\.min\.js[^\n]*<\/script>/.exec(h); if (!m) throw new Error('não achei o motor'); troca(m[0], m[0] + `\n<script>if (LUZ) document.write('<script src="teste-luz/luz.js?v=${h10(luz)}" integrity="${h64(luz)}"><\\/script>');</script>`); }
fs.writeFileSync(path.join(S, 'index.html'), h); console.log('teste-luz:', fs.readdirSync(S).map(f => f + ' ' + (fs.statSync(path.join(S, f)).size / 1024 | 0) + ' KB').join(', '));
