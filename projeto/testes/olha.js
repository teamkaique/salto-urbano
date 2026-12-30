/* fotos de qualquer fase na tela de um celular deitado, para julgar o visual e comparar versões.
   uso: node olha.js <fase, a partir de 0> z:<posição>[:<segundos correndo>][,...]   ou   node olha.js <fase> tudo:<passo em metros>
   JOGO=<pasta com o jogo> fotografa outra versão; PASTA=saída; TELA=pc|pe; HORA=dia|tarde|noite; Q=perfil; D=dificuldade; DPR=1 sai mais depressa; LOG=1 escreve em base64 no registro (GitHub) */
const nav = require('./nav.js'), fs = require('fs'), f = +(process.argv[2] || 0), pasta = process.env.PASTA || '/tmp/olha', LOG = !!process.env.LOG; let quais = (process.argv[3] || 'z:-1.5:1').split(','); if (!LOG) fs.mkdirSync(pasta, { recursive: true });
const manda = (n, b64) => { if (!LOG) return fs.writeFileSync(`${pasta}/${n}.jpg`, Buffer.from(b64, 'base64')); for (let i = 0, k = 0; i < b64.length; i += 6000, k++) console.log(`@@${n}@${k}@${b64.slice(i, i + 6000)}`); console.log(`@@${n}@fim@`); };
(async () => {
  const tela = process.env.TELA === 'pc' ? { v: { width: 1280, height: 720 } } : process.env.TELA === 'pe' ? { v: { width: 390, height: 844 }, d: 2, t: true } : { v: { width: 844, height: 390 }, d: +(process.env.DPR || 2), t: true };
  const x = await nav({ ...tela, save: { v: 5, hotel: 1, modo: 'livre', unlocked: 12, dif: process.env.D || 'normal', ...(process.env.HORA ? { hora: process.env.HORA } : {}), best: {}, rank: {}, grana: 100, pessoa: process.env.PESSOA || '10', cfg: { qual: process.env.Q || 'auto', fantasma: false } } }), p = x.p;
  await p.waitForFunction(() => window.__dbg && __dbg.hero.lista().length > 100, null, { timeout: 120000 }); await p.evaluate(([f, s]) => { window.__sorte = s; __dbg.start(f); }, [f, +(process.env.SORTE || 0)]); await p.waitForTimeout(1500);
  if (quais[0].startsWith('tudo')) { const fim = await p.evaluate(() => __dbg.L.fimZ), passo = +(quais[0].split(':')[1] || 30); quais = []; for (let z = -1.5; z > fim + 12; z -= passo) quais.push(`z:${z.toFixed(0)}:1.2`); }
  for (const q of quais) {
    const [, z, s = '1', yaw = '', pit = '', dist = ''] = q.split(':');
    const r = await p.evaluate(async ({ z, s, yaw, pit, dist }) => {
      const d = __dbg, P = d.P, pt = d.L.pontos.filter(w => !w.ar); let i = pt.findIndex(w => w.z <= z); if (i < 0) i = pt.length - 1; const a = z > pt[0].z ? { x: 0, y: d.L.y0 || 0, z: -1.5 } : pt[i];
      d.fis.reset({ x: a.x, y: a.y + .05, z: a.z }, Math.PI); d.cam.yaw = 0; d.cam.pitch = .2; d.cam.atualizar(0, true); P.inv = 1e9; d.W.letal = false; const fr0 = d.fx.render; d.fx.render = () => {}; let t = 0, wi = i + 1, k = 0; const T = d.L.pontos; wi = T.indexOf(a) + 1;
      while (t < s) { while (wi < T.length - 1 && T[wi].z > P.p.z - .8) wi++; const w = T[wi], dx = w.x - P.p.x, dz = w.z - P.p.z, l = Math.hypot(dx, dz) || 1, o = d.fis.look(P.v.x / (P.hs || 1), P.v.z / (P.hs || 1), 1.6), fl = P.g && d.fis.floor(P.p.x, P.p.y + .3, P.p.z - .7) < P.p.y - 1; d.passo({ x: dx / l, z: dz / l, hold: true, sprint: true, jump: fl || !!o && o.vao < .5 && k % 30 === 0, slide: !!o && o.vao > .5, slideHold: !!o && o.vao > .5 }); P.inv = 1e9; if (++k % 4 === 0) d.mostrar(1 / 30); t += 1 / 120; if (P.p.y < a.y - 12) break; }
      P.inv = 0; d.fx.render = fr0; if (yaw !== '') { d.cam.yaw = +yaw; } if (pit !== '') d.cam.pitch = +pit; if (dist !== '') d.cam.dist = +dist; if (yaw !== '' || dist !== '') { d.cam.last = 1e9; for (let i = 0; i < 30; i++) { d.cam.atualizar(1 / 30); } } d.mostrar(1 / 60); d.desenha(); const t0 = performance.now(), g = d.desenha(); return [document.querySelector('canvas').toDataURL('image/jpeg', .88).split(',')[1], { x: +P.p.x.toFixed(1), y: +P.p.y.toFixed(1), z: +P.p.z.toFixed(1), st: P.st, chamadas: g.calls, tri: g.triangles, prog: g.prog, ms: Math.round(performance.now() - t0) }];
    }, { z: +z, s: +s, yaw, pit, dist });
    const n = `f${f + 1}_${String(Math.abs(Math.round(+z))).padStart(4, '0')}_${s}${yaw !== '' ? '_' + yaw : ''}`; console.log(n, JSON.stringify(r[1])); manda(n, r[0]);
  }
  console.log('erros', JSON.stringify(x.erros.slice(0, 5))); await x.fim(); process.exit(0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 1500)); process.exit(1); });
