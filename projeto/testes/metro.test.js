/* Último Metrô (fase 15), sem tela: a fase termina nas três dificuldades sem um tropeço, no tempo de sempre, e o que cai nunca nasce em cima de quem corre. uso: node metro.test.js */
const { busca } = require('./linhas.js'), { F, T } = require('./rotas.js'); let n = 0, ruim = 0; const ok = (t, c, d = '') => { n++; if (!c) ruim++; console.log((c ? 'ok   ' : 'FALHA') + ' ' + t + (d !== '' ? ' — ' + d : '')); }, DIF = ['fácil', 'normal', 'difícil'], TEMPO = [115.4, 103.0, 94.1];
const caixas = D => JSON.stringify(F.montar(F.LEVELS[14], new T.Group(), D).boxes.map(b => [b.minx, b.miny, b.minz, b.maxx, b.maxy, b.maxz].map(v => +v.toFixed(3))));
for (const D of [0, 1, 2]) {
  const r = busca(D), L = r.L; ok(`Dá para terminar sem tropeçar, ${DIF[D]}`, r.ok, r.ok ? r.t.toFixed(1) + ' s' : JSON.stringify({ z: r.z, linhas: r.lanes }));
  ok(`O tempo do percurso não mudou, ${DIF[D]}`, r.ok && Math.abs(r.t - TEMPO[D]) < 1, r.ok ? `${r.t.toFixed(1)} s; antes ${TEMPO[D]}` : '');
  ok(`Mesmo tamanho, moedas e trens de frente, ${DIF[D]}`, Math.round(-L.fimZ) === 1172 && L.coins.length === 219 && L.linhas.vindos.length === 20, [Math.round(-L.fimZ), L.coins.length, L.linhas.vindos.length].join());
  { const a = caixas(D), m = Math.random; Math.random = () => .5; const b = caixas(D); Math.random = m; ok(`O mapa é o mesmo em todo aparelho, ${DIF[D]}`, a === b); }
  /* cada cena termina antes de alguém chegar: do disparo até a parte que muda há tempo, mesmo com o relógio dela no ritmo mais rápido (1,9 vez) */
  const ruins = L.cenas.filter(c => (c.gat - c.zA) / L.linhas.v(c.zA) < c.T / 1.85).map(c => c.nome); ok(`O que desaba termina antes de se chegar lá, ${DIF[D]}`, L.cenas.length > 0 && !ruins.length, ruins.join() || L.cenas.length + ' cenas');
}
console.log(`\n${n - ruim} de ${n} conferências passaram`); process.exit(ruim ? 1 : 0);
