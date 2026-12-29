/* Robô da fase 19 (Trem Fora de Controle): corre a fase inteira sem tela, só com os comandos de quem joga, com armadilhas mortais e os acidentes no relógio.
   A cada décimo de segundo sorteia dezenas de jeitos de seguir pelos próximos 1,3 s, testa cada um na física de verdade e fica com o melhor.
   uso: node testes/trem-robo.js [dificuldade 0-2] [semente] ; G=arquivo grava os comandos (para repetir no navegador) */
const T = require('three'), fs = require('fs'), J = process.env.JOGO || require('path').join(__dirname, '../'); global.window = global.window || {};
for (const f of ['fisica', 'desastres', 'fases', 'trem-carros', 'trem', 'trem-regras']) (0, eval)(fs.readFileSync(J + f + '.js', 'utf8'));
const M = new Proxy({}, { get: (o, k) => o[k] || (o[k] = new T.MeshBasicMaterial()) }), nada = () => {}, city = { M, box: (w, h, d) => new T.BoxGeometry(w, h, d), cyl: (r, h, s, r2) => new T.CylinderGeometry(r2 ?? r, r, h, s || 8), put: (m, g) => g.dispose(), building: nada, lamp: nada, wallLamp: nada, sign: nada, billboard: nada, acUnit: nada, waterTank: nada, sombraCanto: nada, C: c => new T.Color(c) };
const F = window.Fases(T, city), H = 1 / 120, monta = D => F.montar(window.Trem.FASE, new T.Group(), D);
function corre(D, semente = 1, o = {}) {
  let sr = semente * 7919 + 1; const R = () => { sr = (sr * 1103515245 + 12345) & 0x7fffffff; return sr / 0x7fffffff; };
  const L = o.L || monta(D), Y = window.Fisica(), { W, P } = Y; Y.build(L.boxes, L.movers, L); W.letal = true; const RG = window.Trem.Regras({ L, W, P, D }), pts = L.pontos, E = L.trem;
  const ev = {}, mortes = [], grava = process.env.G || o.grava ? [] : null; let resp = { x: 0, y: L.y0, z: -1.5 }; Y.reset(resp, Math.PI); RG.reset(resp.z, true);
  W.on = (id, d) => { const k = id + (d && d.tipo ? ':' + d.tipo : ''); ev[k] = (ev[k] || 0) + 1; };
  const alvo = w => { const c = w.carro, m = c && c.mov && c.mov[0], q = m ? m.q - m.c0 : 0; return { x: w.x + (m && m.ax === 'x' ? q : 0), y: w.y, z: w.z + (m && m.ax === 'z' ? q : 0) }; };
  const morreu = () => P.morto || RG.morte || P.p.y < L.killY;
  const run = (a, n, adv) => {
    for (let i = 0; i < n; i++) {
      const p = P.p, w = alvo(pts[adv.wi]), tt = a.t0 + i * H, s = a.seg[tt < a.d1 ? 0 : 1], dx = w.x - p.x, dz = w.z - p.z, dd = Math.hypot(dx, dz) || 1e-6, an = Math.atan2(dx, dz) + s.a, k = s.k * (dd < .5 ? .3 : 1), t0 = tt < a.d1 ? 0 : a.d1;
      const I = { x: Math.sin(an) * k, z: Math.cos(an) * k, jump: Math.abs(tt - s.j - t0) < H / 2, hold: s.h, slide: Math.abs(tt - s.s - t0) < H / 2, slideHold: s.s < 9 && tt - t0 >= s.s, flip: false, walk: k < .5 && k > 0 };
      if (adv.grava) adv.grava.push([+I.x.toFixed(4), +I.z.toFixed(4), +I.jump, +I.hold, +I.slide, +I.slideHold, +I.walk]); if (adv.grava) { I.x = +I.x.toFixed(4); I.z = +I.z.toFixed(4); }
      Y.step(H, I); RG.passo(H);
      { const w2 = alvo(pts[adv.wi]), h = Math.hypot(w2.x - P.p.x, w2.z - P.p.z), ok = pts[adv.wi].fim ? h < 2.2 && Math.abs(P.p.y - w2.y) < 1 : h < 1.5 && P.p.y > w2.y - .45 && P.p.y < w2.y + 1.7 && (P.g || h < .7); if (ok) { adv.wi++; if (adv.wi >= pts.length) { adv.fim = true; return; } } }
      if (morreu()) { adv.morto = true; return; }
    }
  };
  const seg = () => { const r = R(); return { a: r < .55 ? 0 : (R() - .5) * (r < .85 ? 1.6 : 5), k: R() < .84 ? 1 : R() < .5 ? 0 : .4, j: R() < .55 ? Math.floor(R() * 50) * H : 99, h: R() < .8, s: R() < .2 ? Math.floor(R() * 40) * H : 99 }; };
  const custo = a => {
    if (a.fim) return -1e6; const p = P.p, w = alvo(pts[a.wi]); let c = -a.wi * 30; const h = Math.hypot(w.x - p.x, w.z - p.z), dy = w.y - p.y; c += Math.min(30, h + (dy > 0 ? dy * 1.6 : 0)); if (a.morto) return c + 5000;
    const ant = alvo(pts[Math.max(0, a.wi - 1)]), baixo = Math.min(ant.y, w.y);
    if (!P.g && !['agarra', 'sobe', 'parede', 'vault', 'escala'].includes(P.st)) { const f = Y.prever(); if (!f) c += 600; else if (f.y < baixo - 1.2) c += 300; } else if (p.y < baixo - 1.5) c += 250;
    for (const k of [E.tViga, E.tEstreito, E.tTomba]) if (k.z < 1e6) { const b = k.caixa(W.t, p); if (b && b[1] < p.y + P.h + 1.5 && b[4] > p.y && Math.abs((b[2] + b[5]) / 2 - p.z) < 10) c += 40; }
    c -= Math.min(4, P.hs * .15); if (P.stumbleT > 0) c += 3; return c;
  };
  let wi = 0, t = 0, prev = null, stuck = 0, maxT = o.max || 520;
  const snap = () => [Y.snap(), RG.foto()], solta = s => { Y.restore(s[0]); RG.volta(s[1]); };
  while (t < maxT) {
    const s = snap(); W.mute = true; const won = W.on; W.on = nada; let b = null, bc = 1e9; const N = stuck > 6 ? 110 : 46, hz = stuck > 6 ? 2.2 : 1.3;
    for (let i = 0; i < N; i++) {
      let a; if (i === 0 && prev) a = { ...prev, t0: prev.t0 + .1 }; else if (i === 1) a = { seg: [{ a: 0, k: 1, j: 99, h: 1, s: 99 }, { a: 0, k: 1, j: 99, h: 1, s: 99 }], d1: .5, t0: 0 }; else if (i === 2) a = { seg: [{ a: 0, k: 1, j: 0, h: 1, s: 99 }, { a: 0, k: 1, j: 99, h: 1, s: 99 }], d1: .6, t0: 0 }; else if (i === 3) a = { seg: [{ a: 0, k: 0, j: 99, h: 1, s: 99 }, { a: 0, k: 0, j: 99, h: 1, s: 99 }], d1: .6, t0: 0 }; else if (i === 4) a = { seg: [{ a: 0, k: 1, j: 99, h: 1, s: 0 }, { a: 0, k: 1, j: 99, h: 1, s: 0 }], d1: .6, t0: 0 }; else a = { seg: [seg(), seg()], d1: .1 + R() * .8, t0: 0 };
      const adv = { wi }; run(a, Math.round(hz / H), adv); const c = custo(adv); if (c < bc) { bc = c; b = a; } solta(s);
    }
    W.mute = false; W.on = won; const adv = { wi, grava }; run(b, 12, adv); t += .1; if (adv.wi > wi) stuck = 0; else stuck += .1; wi = adv.wi; prev = b;
    if (adv.fim) break;
    if (adv.morto || stuck > 30) { const por = adv.morto ? RG.morte || (P.morto ? 'armadilha' : 'queda') : 'preso'; mortes.push(`${por}@${P.p.z.toFixed(0)} x${P.p.x.toFixed(1)} t${W.t.toFixed(1)} w${wi}`); if (mortes.length > (o.maxMortes ?? 8)) break; let c = null; for (const k of L.cps) if (k.z >= P.p.z - .5 && (!c || k.z < c.z)) c = k; resp = c ? { x: c.x, y: c.y + .05, z: c.z } : { x: 0, y: L.y0, z: -1.5 }; Y.reset(resp, Math.PI); P.inv = 1; RG.reset(resp.z, !c); wi = 0; for (let i = 0; i < pts.length; i++) if (pts[i].z > resp.z - .5) wi = i + 1; wi = Math.min(wi, pts.length - 1); stuck = 0; prev = null; if (grava) grava.push(['volta', resp.x, resp.y, resp.z]); }
  }
  const fim = wi >= pts.length - 1 && Math.abs(P.p.z - L.fimZ) < 4;
  if (grava && process.env.G) fs.writeFileSync(process.env.G, JSON.stringify(grava));
  return { fim, tempo: +W.t.toFixed(1), mortes, wi, n: pts.length, z: +P.p.z.toFixed(1), ev, grava, disparos: Object.keys(E.est).filter(k => E.est[k]) };
}
module.exports = { corre, monta, F, T };
if (require.main === module) { const D = +(process.argv[2] ?? 1), s = +(process.argv[3] ?? 1); const t0 = Date.now(), r = corre(D, s); delete r.grava; console.log(JSON.stringify({ ...r, ev: undefined, seg: ((Date.now() - t0) / 1000).toFixed(0) })); }
