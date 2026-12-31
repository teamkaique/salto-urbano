/* Monta uma pasta completa do jogo com uma das versões do teste já no lugar, para passar nos testes de sempre (site, sem internet, WebKit). Só para teste: nada daqui é publicado.
   uso: node monta.js <a|b|c> <pasta de saída>     depois: node ../arquivos-site.js <pasta> <site>, node ../gera-sw.js <pasta>, JOGO=<pasta>/ node ../webkit.test.js 0 */
const fs = require('fs'), path = require('path'), J = path.join(__dirname, '..', '..'), [, , m = 'c', S = '/tmp/motor/jogo-' + m] = process.argv;
fs.rmSync(S, { recursive: true, force: true }); fs.cpSync(J, S, { recursive: true, filter: f => !/[\\/](testes|backup-versao-4)([\\/]|$)/.test(f.slice(J.length)) });
let h = fs.readFileSync(path.join(S, 'index.html'), 'utf8'); const alvo = '<script src="lib/three.min.js"></script>'; if (!h.includes(alvo)) throw new Error('não achei o motor no index.html');
if (m === 'c' || m === 'd') fs.copyFileSync(path.join(__dirname, 'three-novo.min.js'), path.join(S, 'lib/three.min.js')); /* mesmo nome: o montador do site e o sw.js não percebem a troca */
if (m === 'b' || m === 'c') { fs.copyFileSync(path.join(__dirname, 'luz.js'), path.join(S, 'luz.js')); h = h.replace(alvo, alvo + '\n<script src="luz.js"></script>'); fs.writeFileSync(path.join(S, 'index.html'), h); } console.log(m, '→', S);
