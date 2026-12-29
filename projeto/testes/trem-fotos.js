/* fotos da fase 19 para conferir o visual. uso: node trem-fotos.js [pasta] [z,z,...] */
const nav = require('./nav.js'), fs = require('fs'), pasta = process.argv[2] || '/tmp/fotos', zs = (process.argv[3] || '-2').split(',').map(Number); fs.mkdirSync(pasta, { recursive: true });
(async () => {
  const x = await nav({ v: { width: 960, height: 540 }, save: { v: 5, modo: 'livre', unlocked: 30, dif: 'normal', best: {}, rank: {}, grana: 100, cfg: { qual: process.env.Q || 'alto' } } }), p = x.p;
  await p.waitForFunction(() => window.__dbg && __dbg.hero.lista().length > 100, null, { timeout: 120000 });
  const i = await p.evaluate(() => { const d = __dbg; d.start(18); return { n: d.L.boxes.length, nome: d.L.trem ? 'trem' : '?', modo: d.mode }; }); console.log(JSON.stringify(i));
  for (const z of zs) {
    const r = await p.evaluate(async z => { const d = __dbg, P = d.P; if (z < -2) { const q = d.L.pontos.filter(q => q.z <= z && (!q.carro || !q.carro.mov || q.carro.comp.o.solto)).sort((a, b) => b.z - a.z)[0]; d.fis.reset({ x: q.x, y: q.y + .05, z: q.z }, Math.PI); if (Trem.ativo) Trem.ativo.reset(q.z); } for (let k = 0; k < 120 * (+(window.__seg || 1.5)); k++) { d.passo({ x: 0, z: -1, hold: true }); if (k % 4 === 0) d.mostrar(1 / 30); } return { z: +P.p.z.toFixed(1), y: +P.p.y.toFixed(2), st: P.st, modo: d.mode }; }, z);
    const calls = await x.foto(`${pasta}/z${-z}.jpg`); console.log(z, JSON.stringify(r), 'calls', calls);
  }
  console.log('erros', x.erros.slice(0, 5)); await x.fim(); process.exit(0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 1500)); process.exit(1); });
