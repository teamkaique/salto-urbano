/* Robô da fase 19 (Trem Fora de Controle): corre a fase inteira só com os comandos de quem joga, com armadilhas mortais e os acidentes no relógio.
   A cada décimo de segundo sorteia dezenas de jeitos de seguir pelos próximos 1,3 s, testa cada um na física de verdade e fica com o melhor.
   O mesmo núcleo roda sem tela (aqui) e dentro do jogo no navegador (trem.test.js). uso: node testes/trem-robo.js [dificuldade 0-2] [semente] */
const T = require('three'), fs = require('fs'), J = process.env.JOGO || require('path').join(__dirname, '../'); global.window = global.window || {};
for (const f of ['sorteio', 'fisica', 'desastres', 'fases', 'trem-carros', 'trem', 'trem-regras']) (0, eval)(fs.readFileSync(J + f + '.js', 'utf8'));
const M = new Proxy({}, { get: (o, k) => o[k] || (o[k] = new T.MeshBasicMaterial()) }), nada = () => {}, city = { M, box: (w, h, d) => new T.BoxGeometry(w, h, d), cyl: (r, h, s, r2) => new T.CylinderGeometry(r2 ?? r, r, h, s || 8), put: (m, g) => g.dispose(), building: nada, lamp: nada, wallLamp: nada, sign: nada, billboard: nada, acUnit: nada, waterTank: nada, sombraCanto: nada, C: c => new T.Color(c) };
const F = window.Fases(T, city), monta = D => { window.Trem.FASE.sorte = +(process.env.SORTE || 0); return F.montar(window.Trem.FASE, new T.Group(), D); };
/* núcleo: c = { Y, W, P, L, RG, sim(I), real(I), morto(), volta(), vivo() } ; sim anda um passo só na física (com as regras), real anda um passo do jogo */
async function nucleo(c, semente, o) {
  const H = 1 / 120, { Y, W, P, L, RG } = c, pts = L.pontos, E = L.trem; let sr = semente * 7919 + 1; const R = () => { sr = (sr * 1103515245 + 12345) & 0x7fffffff; return sr / 0x7fffffff; };
  const alvo = w => { const q = w.carro, m = q && q.mov && q.mov[0], d = m ? m.q - m.c0 : 0; return { x: w.x + (m && m.ax === 'x' ? d : 0), y: w.y, z: w.z + (m && m.ax === 'z' ? d : 0) }; };
  const run = (a, n, adv, f) => {
    for (let i = 0; i < n; i++) {
      const p = P.p, w = alvo(pts[adv.wi]), tt = a.t0 + i * H, s = a.seg[tt < a.d1 ? 0 : 1], dx = w.x - p.x, dz = w.z - p.z, dd = Math.hypot(dx, dz) || 1e-6, an = Math.atan2(dx, dz) + s.a, k = s.k * (dd < .5 ? .3 : 1), t0 = tt < a.d1 ? 0 : a.d1;
      const I = { x: +(Math.sin(an) * k).toFixed(4), z: +(Math.cos(an) * k).toFixed(4), jump: Math.abs(tt - s.j - t0) < H / 2, hold: s.h, slide: Math.abs(tt - s.s - t0) < H / 2, slideHold: s.s < 9 && tt - t0 >= s.s, flip: false, walk: k < .5 && k > 0 };
      f(I); if (c.morto()) { adv.morto = true; return; }
      const w2 = alvo(pts[adv.wi]), h = Math.hypot(w2.x - P.p.x, w2.z - P.p.z), ok = pts[adv.wi].fim ? h < 2.2 && Math.abs(P.p.y - w2.y) < 1 : h < 1.5 && P.p.y > w2.y - .45 && P.p.y < w2.y + 1.7 && (P.g || h < .7); if (ok) { adv.wi++; if (adv.wi >= pts.length) { adv.fim = true; return; } }
    }
  };
  const seg = () => { const r = R(); return { a: r < .55 ? 0 : (R() - .5) * (r < .85 ? 1.6 : 5), k: R() < .84 ? 1 : R() < .5 ? 0 : .4, j: R() < .55 ? Math.floor(R() * 50) * H : 99, h: R() < .8, s: R() < .2 ? Math.floor(R() * 40) * H : 99 }; };
  const custo = a => {
    if (a.fim) return -1e6; const p = P.p, w = alvo(pts[a.wi]); let v = -a.wi * 30; const h = Math.hypot(w.x - p.x, w.z - p.z), dy = w.y - p.y; v += Math.min(30, h + (dy > 0 ? dy * 1.6 : 0)); if (a.morto) return v + 5000;
    const ant = alvo(pts[Math.max(0, a.wi - 1)]), baixo = Math.min(ant.y, w.y);
    if (!P.g && !['agarra', 'sobe', 'parede', 'vault', 'escala'].includes(P.st)) { const f = Y.prever(); if (!f) v += 600; else if (f.y < baixo - 1.2) v += 300; } else if (p.y < baixo - 1.5) v += 250;
    for (const k of [E.tViga, E.tEstreito, E.tTomba, E.tObst]) if (k.z < 1e6) { const b = k.caixa(W.t, p); if (b && b[1] < p.y + P.h + 1.5 && b[4] > p.y && Math.abs((b[2] + b[5]) / 2 - p.z) < 10) v += 40; }
    for (const k in E.est) { const u = E.est[k]; if (!u || !u.obst) continue; const z = W.t * E.V - u.s, d = p.z - z; if (d > 0 && d < 70 * E.K && p.x > u.xa - .5 && p.x < u.xb + .5 && p.y + .9 > u.y0 && P.g) v += (70 * E.K - d) * 3; } /* viaduto ou pórtico vindo: quem está alto demais para passar deslizando tem de descer antes */
    v -= Math.min(4, P.hs * .15); if (P.stumbleT > 0) v += 3; return v;
  };
  let wi = 0, t = 0, prev = null, stuck = 0; const mortes = [], maxT = o.max || 520, grava = o.grava ? [] : null;
  const achaWi = () => { let k = 0; for (let i = 0; i < pts.length; i++) if (pts[i].z > P.p.z - .5) k = i + 1; return Math.min(k, pts.length - 1); };
  while (t < maxT) {
    const s = [Y.snap(), RG.foto()]; let b = null, bc = 1e9; const N = stuck > 6 ? 110 : (o.n || 46), hz = stuck > 6 ? 2.2 : 1.3; c.silencio(true);
    for (let i = 0; i < N; i++) {
      let a; if (i === 0 && prev) a = { ...prev, t0: prev.t0 + .1 }; else if (i === 1) a = { seg: [{ a: 0, k: 1, j: 99, h: 1, s: 99 }, { a: 0, k: 1, j: 99, h: 1, s: 99 }], d1: .5, t0: 0 }; else if (i === 2) a = { seg: [{ a: 0, k: 1, j: 0, h: 1, s: 99 }, { a: 0, k: 1, j: 99, h: 1, s: 99 }], d1: .6, t0: 0 }; else if (i === 3) a = { seg: [{ a: 0, k: 0, j: 99, h: 1, s: 99 }, { a: 0, k: 0, j: 99, h: 1, s: 99 }], d1: .6, t0: 0 }; else if (i === 4) a = { seg: [{ a: 0, k: 1, j: 99, h: 1, s: 0 }, { a: 0, k: 1, j: 99, h: 1, s: 0 }], d1: .6, t0: 0 }; else a = { seg: [seg(), seg()], d1: .1 + R() * .8, t0: 0 };
      const adv = { wi }; run(a, Math.round(hz / H), adv, c.sim); const v = custo(adv); if (v < bc) { bc = v; b = a; } Y.restore(s[0]); RG.volta(s[1]);
    }
    c.silencio(false); const adv = { wi }; run(b, 12, adv, I => { if (grava) grava.push([I.x, I.z, +I.jump, +I.hold, +I.slide, +I.slideHold, +I.walk]); c.real(I); }); t += .1; if (adv.wi > wi) stuck = 0; else stuck += .1; wi = adv.wi; prev = b;
    if (adv.fim || !c.vivo()) break;
    if (adv.morto || stuck > 30) { mortes.push(`${adv.morto ? c.porque() : 'preso'}@${P.p.z.toFixed(0)} x${P.p.x.toFixed(1)} t${W.t.toFixed(1)} w${wi}`); if (mortes.length > (o.maxMortes ?? 8)) break; const r = await c.volta(adv.morto); if (grava && r) grava.push(['volta', r.x, r.y, r.z]); wi = achaWi(); stuck = 0; prev = null; }
  }
  return { fim: wi >= pts.length - 1 && Math.abs(P.p.z - L.fimZ) < 4, tempo: +W.t.toFixed(1), mortes, wi, n: pts.length, z: +P.p.z.toFixed(1), grava, disparos: Object.keys(E.est).filter(k => E.est[k]) };
}
async function corre(D, semente = 1, o = {}) {
  const L = o.L || monta(D), Y = window.Fisica(), { W, P } = Y; Y.build(L.boxes, L.movers, L); W.letal = true; Y.modo('trem'); const RG = window.Trem.Regras({ L, W, P, D }); Y.reset({ x: 0, y: L.y0, z: -1.5 }, Math.PI); RG.reset(-1.5, true); const ev = {}; let on = (id, d) => { const k = id + (d && d.tipo ? ':' + d.tipo : ''); ev[k] = (ev[k] || 0) + 1; };
  const passo = I => { Y.step(1 / 120, I); RG.passo(1 / 120); };
  const r = await nucleo({ Y, W, P, L, RG, sim: passo, real: passo, morto: () => P.morto || RG.morte || P.p.y < L.killY, porque: () => RG.morte || (P.morto ? 'armadilha' : 'queda'), vivo: () => true, silencio: v => { W.on = v ? nada : on; },
    volta: () => { let c = null; for (const k of L.cps) if (k.z >= P.p.z - .5 && (!c || k.z < c.z)) c = k; const p = c ? { x: c.x, y: c.y + .05, z: c.z } : { x: 0, y: L.y0, z: -1.5 }; Y.reset(p, Math.PI); P.inv = 1; RG.reset(p.z, !c); return p; } }, semente, { ...o, grava: o.grava || !!process.env.G });
  if (process.env.G) fs.writeFileSync(process.env.G, JSON.stringify(r.grava)); r.ev = ev; return r;
}
module.exports = { corre, monta, nucleo, F, T };
if (require.main === module) (async () => { const D = +(process.argv[2] ?? 1), s = +(process.argv[3] ?? 1); const t0 = Date.now(), r = await corre(D, s); delete r.grava; delete r.ev; console.log(JSON.stringify({ ...r, seg: ((Date.now() - t0) / 1000).toFixed(0) })); })();
