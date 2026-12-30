/* fotos da fase 19 na tela de um celular deitado, para julgar o visual. Cada momento sai em quadros seguidos.
   uso: node trem-olha.js momento[,momento...]   (LOG=1 escreve as fotos em base64 no registro, para buscar pelo GitHub; senão grava em PASTA)
   momento: nome de MOMENTOS ou z:<posição>:<segundos> */
const nav = require('./nav.js'), fs = require('fs'), quais = (process.argv[2] || 'largada').split(','), pasta = process.env.PASTA || '/tmp/olha', LOG = !!process.env.LOG; if (!LOG) fs.mkdirSync(pasta, { recursive: true });
const MOMENTOS = { largada: { z: 0, t: [.9, 2.2] }, corre: { z: 0, t: [3.4, 3.5, 5] }, tetos: { z: -45, t: [.6, 1.6] }, trocas: { z: -200, t: [.7, 1.8] }, plano: { z: -330, t: [.7, 1.8] }, tanques: { z: -420, t: [.7, 1.8] }, descarrila: { z: -546, t: [3, 4.5, 6, 7.5] }, salao: { z: -712, t: [2, 3.5, 5] }, tunel: { z: -820, t: [2, 4, 7] }, tunel2: { z: -800, t: [6, 8] }, ponte: { z: -1045, t: [10, 12] }, batida: { z: -1170, t: [4, 6.2, 7.4] }, perto: { z: 0, t: [2.6], perto: 1 } };
const manda = (n, b64) => { if (!LOG) return fs.writeFileSync(`${pasta}/${n}.jpg`, Buffer.from(b64, 'base64')); for (let i = 0, k = 0; i < b64.length; i += 6000, k++) console.log(`@@${n}@${k}@${b64.slice(i, i + 6000)}`); console.log(`@@${n}@fim@`); };
(async () => {
  const tela = process.env.TELA === 'pc' ? { v: { width: 1280, height: 720 } } : { v: { width: 844, height: 390 }, d: 2, t: true };
  const x = await nav({ ...tela, save: { v: 5, modo: 'livre', unlocked: 1, dif: 'normal', best: {}, rank: {}, grana: 100, cfg: { qual: process.env.Q || 'auto' } } }), p = x.p;
  await p.waitForFunction(() => window.__dbg && __dbg.hero.lista().length > 100, null, { timeout: 120000 }); await p.evaluate(() => __dbg.start(18)); await p.waitForTimeout(4000);
  for (const q of quais) {
    const m = MOMENTOS[q] || { z: +q.split(':')[1], t: q.split(':')[2].split('/').map(Number) };
    const r = await p.evaluate(async ({ m, q }) => { const d = __dbg, P = d.P, out = [];
      if (m.z < -2) { const w = d.L.pontos.filter(w => w.z <= m.z && (!w.carro || !w.carro.mov || w.carro.comp.o.solto)).sort((a, b) => b.z - a.z)[0]; d.fis.reset({ x: w.x, y: w.y + .05, z: w.z }, Math.PI); } else d.fis.reset({ x: 0, y: d.L.y0 + .05, z: -1.5 }, Math.PI); Trem.ativo.reset(P.p.z); d.cam.atualizar(0, true); P.inv = 1e9; d.W.letal = false;
      /* desenhar cada quadro no processador leva segundos: só os últimos, perto da foto, são desenhados de verdade */ const fr0 = d.fx.render, pula = v => { d.fx.render = v ? () => {} : fr0; }; let t = 0; const pt = d.L.pontos; let wi = Math.max(0, pt.reduce((m, w, i) => Math.abs(w.z - P.p.z) + Math.abs(w.x - P.p.x) < Math.abs(pt[m].z - P.p.z) + Math.abs(pt[m].x - P.p.x) ? i : m, 0)); for (const alvo of m.t) { let k = 0; while (t < alvo) { while (wi < pt.length - 1 && pt[wi].z > P.p.z - .7) wi++; const w = pt[wi], dx = w.x - P.p.x, dz = w.z - P.p.z, l = Math.hypot(dx, dz) || 1, muro = P.g && P.hs < 3 && t > .5; d.passo({ x: dx / l, z: dz / l, hold: true, sprint: true, jump: muro && k % 40 === 0 || Math.abs(dx) > 2 && P.g && k % 30 === 0 }); P.inv = 1e9; if (++k % 4 === 0) { pula(alvo - t > .1); d.mostrar(1 / 30); } t += 1 / 120; if (P.p.y < .6) break; } if (m.perto) { d.cam.dist = 2; for (let i = 0; i < 30; i++) { pula(i < 28); d.mostrar(1 / 60); } }
        pula(false); d.mostrar(1 / 60); const t0 = performance.now(), i = d.desenha(); out.push([`${q}-${alvo}`, document.querySelector('canvas').toDataURL('image/jpeg', .86).split(',')[1], { z: +P.p.z.toFixed(1), y: +P.p.y.toFixed(2), x: +P.p.x.toFixed(1), modo: d.mode, chamadas: i.calls, tri: i.triangles, ms: Math.round(performance.now() - t0), morte: Trem.ativo.regras.morte }]); } return out; }, { m, q });
    for (const [n, b, i] of r) { console.log(n, JSON.stringify(i)); manda(n, b); }
  }
  console.log('erros', JSON.stringify(x.erros.slice(0, 5))); await x.fim(); process.exit(0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 1500)); process.exit(1); });
