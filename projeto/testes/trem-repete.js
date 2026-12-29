/* repete no jogo de verdade (navegador) os comandos gravados pelo robô e confere se a fase termina igual. uso: node trem-repete.js arquivo.json [dificuldade] [pasta de fotos] */
const nav = require('./nav.js'), fs = require('fs'), cmd = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), D = +(process.argv[3] ?? 1), pasta = process.argv[4];
(async () => {
  const x = await nav({ v: { width: 960, height: 540 }, save: { v: 5, modo: 'livre', unlocked: 30, dif: ['facil', 'normal', 'dificil'][D], best: {}, rank: {}, grana: 100, cfg: { qual: process.env.Q || 'medio' } } }), p = x.p;
  await p.waitForFunction(() => window.__dbg && __dbg.hero.lista().length > 100, null, { timeout: 120000 });
  await p.evaluate(() => { __dbg.start(18); window.__k = 0; window.__marcas = []; });
  const N = cmd.length, passo = 3000; let fotos = 0;
  for (let i = 0; i < N; i += passo) {
    const r = await p.evaluate(([fatia, i0, foto]) => { const d = __dbg, P = d.P; for (let j = 0; j < fatia.length; j++) { const c = fatia[j]; if (c[0] === 'volta') { const k = d.L.cps.find(q => Math.abs(q.z - c[3]) < .1); d.fis.reset({ x: c[1], y: c[2], z: c[3] }, Math.PI); P.inv = 1; if (Trem.ativo) Trem.ativo.reset(c[3]); window.__marcas.push('volta ' + c[3]); continue; } if (d.mode !== 'play') { window.__marcas.push('modo ' + d.mode + ' em ' + (i0 + j) + ' z' + P.p.z.toFixed(0)); return { fim: true, modo: d.mode, z: P.p.z }; } d.passo({ x: c[0], z: c[1], jump: !!c[2], hold: !!c[3], slide: !!c[4], slideHold: !!c[5], walk: !!c[6] }); if (j % 6 === 0) d.mostrar(1 / 20); } return { fim: false, modo: d.mode, z: +P.p.z.toFixed(1), y: +P.p.y.toFixed(2), t: +d.W.t.toFixed(1) }; }, [cmd.slice(i, i + passo), i, 0]);
    console.log(i, JSON.stringify(r)); if (pasta) { fs.mkdirSync(pasta, { recursive: true }); await x.foto(`${pasta}/r${String(fotos++).padStart(2, '0')}.jpg`); } if (r.fim) break;
  }
  const f = await p.evaluate(() => ({ modo: __dbg.mode, z: +__dbg.P.p.z.toFixed(1), marcas: window.__marcas, titulo: (document.getElementById('endTitle') || {}).textContent, moedas: __dbg.got }));
  console.log(JSON.stringify(f)); console.log('erros', x.erros.slice(0, 5)); await x.fim(); process.exit(0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 1500)); process.exit(1); });
