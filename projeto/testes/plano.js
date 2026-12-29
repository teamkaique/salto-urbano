/* Escolhe os testes que o GitHub vai rodar. Sem nada na mensagem do commit, roda todos.
   [so: inicio,equipar] roda só esses; [sem testes] não roda nenhum. Nome errado derruba o plano, para não passar batido. uso: MSG="..." node plano.js */
const js = (n, a = '') => ({ n, c: `node ${n}.test.js${a ? ' ' + a : ''}` }), T = [
  { n: 'fisica', c: 'node fisica.test.js && node acessorios.test.js && node asc_solido.js' }, { n: 'joelho', c: 'node joelho.test.js 0,9,10 x' }, js('fechar', '.. rapido'), js('abas'), js('ranking'), js('nuvem'), js('entrada'), js('manobras-moto'),
  ...['navegador', 'offline', 'site', 'inicio', 'modos', 'queda', 'desastres', 'habilidades', 'lados', 'chao', 'equipar', 'ascensao', 'missoes', 'submundo', 'hotel', 'serra', 'bicicleta', 'manobras', 'rivais', 'cross', 'gestos', 'queda-alta', 'botoes', 'turbo'].map(n => js(n)),
  ...['boa', 'ruim', 'falhas', 'fases', 'sala', 'turma', 'gasto', 'passagem', 'bici', 'moto'].map(q => ({ n: 'amigo-' + q, c: `node amigo.test.js ${q} || (echo "--- segunda vez: estes testes medem tempo de rede, e a máquina do GitHub oscila" && node amigo.test.js ${q})` })), ...[9, 13, 14, 15, 16, 17].map(f => ({ n: 'amigo-fase' + (f + 1), c: `FASE=${f} node amigo.test.js novas` }))];
const m = process.env.MSG || '', so = /\[so:\s*([^\]]+)\]/.exec(m); let l = T;
if (/\[sem testes\]/.test(m)) l = []; else if (so) { const q = so[1].split(',').map(x => x.trim()).filter(Boolean); l = T.filter(t => q.includes(t.n) || q.includes(t.n.split('-')[0])); const f = q.filter(x => !T.some(t => t.n === x || t.n.split('-')[0] === x)); if (f.length) { console.error('Teste desconhecido: ' + f.join(', ') + '. Existem: ' + T.map(t => t.n).join(', ')); process.exit(1); } }
console.log('lista=' + JSON.stringify(l));
