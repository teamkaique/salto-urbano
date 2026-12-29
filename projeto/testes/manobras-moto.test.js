/* Manobras da moto na Cratera GP: toques seguidos no MORTAL escolhem a manobra (1 nac-nac, 2 super-homem, 3 can-can, 4 mortal para trás),
   a barra do especial enche com manobra e aro, e cheia o primeiro toque solta o especial, que não derruba nem no pouso. Fora da Cratera nada muda.
   No navegador: a pose de cada manobra (pé que cruza para o outro lado, ponta-cabeça no guidão), a barra na tela e o nome do botão. uso: node manobras-moto.test.js */
const { monta } = require('./cross-robo.js'), nav = require('./nav.js'); let n = 0, ruim = 0; const ok = (t, c, d = '') => { n++; if (!c) ruim++; console.log((c ? 'ok   ' : 'FALHA') + ' ' + t + (d !== '' ? ' — ' + d : '')); };
const H = 1 / 120, L0 = monta(1);
/* corre a pista inteira e, em cada salto, toca 'toques' vezes a partir de 'ini' segundos de voo. so: só nos super pulos. esp: barra cheia no começo de cada super pulo. cross: false tira a marca da Cratera */
function corre({ toques = 0, ini = .1, gap = .12, so = true, esp = false, cross = true }) {
  const L = L0, SE = L.cross, Y = window.Fisica(), { W, P } = Y; Y.modo('desce'); Y.build(L.boxes, L.movers, L); W.terr = SE.terr; W.terr.cross = cross; W.letal = false; W.terr.folga = 0; W.eq = { ...W.eq, bici: 18.2 * window.Cross.MOTOR, biciP: 1, moto: 1 }; SE.volta(1e9); SE.frente.volta();
  const ev = {}, R = { ev, tombos: 0, toques: 0, tt6: 0, fim: false }; let arT = 0, feitos = 0, prox = 0, sup = false; W.on = (id, d) => { const k = id + (id === 'truque' ? ':' + d.k : id === 'mortal' ? ':' + d.gira : id === 'aterrissa' ? ':' + d.q : ''); ev[k] = (ev[k] || 0) + 1; if (id === 'tombo') R.tombos++; };
  Y.reset({ x: 0, y: L.y0, z: -1.5 }, 0);
  for (let i = 0; i < 120 * 300; i++) { const p = P.p, hs = Math.hypot(P.v.x, P.v.z), la = Math.max(7, hs * .55), tz = p.z - la, dx = SE.R0.x(tz) - p.x, d = Math.hypot(dx, la); SE.anda(W.t, p);
    if (P.g) { arT = 0; feitos = 0; prox = ini; sup = false; } else { arT += H; if (P.leve < 1) sup = true; } if (esp && sup && arT > .03 && arT < .03 + H * 1.5) P.esp = 1;
    let flip = false; if (!P.g && (!so || sup) && feitos < toques && arT >= prox) { flip = true; feitos++; prox = arT + gap; R.toques++; }
    Y.step(H, { x: dx / d, z: -la / d, jump: false, hold: true, slide: false, slideHold: false, flip, flipHold: flip, walk: false, bici: !P.bici && P.g && P.st === 'chao' }); if (P.bici && P.bici.tq === 6) R.tt6 = Math.max(R.tt6, P.bici.tt);
    if (SE.frente.passo(H, p, P.st === 'rola')) break; if (p.y < L.quedaEm(p.z, p.x)) break; if (p.z < SE.FIM) { R.fim = true; break; } }
  return R;
}
(async () => {
  /* nos sete super pulos sobra voo para qualquer uma, e ninguém cai */
  for (const [t, nome, k] of [[1, 'nac-nac', 'truque:4'], [2, 'super-homem', 'truque:1'], [3, 'can-can', 'truque:5'], [4, 'mortal para trás', 'mortal:tras']]) { const r = corre({ toques: t }); ok(`${t} toque${t > 1 ? 's' : ''}: ${nome} em todo super pulo, sem cair`, r.fim && r.ev[k] === 7 && !r.tombos, JSON.stringify(r.ev)); }
  /* intervalo: toques durante a manobra, ou logo depois dela, não trocam nem emendam outra */
  { const r = corre({ toques: 3, gap: .3 }); ok('Toque no meio da manobra não troca de manobra: uma de cada vez', r.ev['truque:4'] === 7 && !r.ev['truque:1'] && !r.ev['truque:5'] && !r.tombos, JSON.stringify(r.ev)); }
  /* a quantidade de toques decide: mais toques, manobra mais longa. Tarde demais no voo, o super-homem não termina e derruba */
  { const r = corre({ toques: 2, ini: 2.3 }); ok('Pousar no meio da manobra derruba e não dá ponto', r.tombos >= 3 && (r.ev['truque:1'] || 0) + r.tombos <= 7, JSON.stringify({ tombos: r.tombos, ev: r.ev['truque:1'] || 0 })); }
  /* especial: barra cheia, um toque basta; não derruba mesmo começando em cima da hora */
  { const r = corre({ toques: 1, esp: true }); ok('Barra cheia: um toque solta o especial, e ele termina inteiro', r.fim && r.ev.especial === 7 && r.ev['truque:6'] === 7 && !r.ev['truque:4'] && !r.tombos && r.tt6 > .99, JSON.stringify(r.ev)); }
  { const r = corre({ toques: 1, esp: true, ini: 2.25 }); ok('Especial começado em cima do pouso não derruba: completa no chão', r.ev.especial === 7 && r.ev['truque:6'] === 7 && !r.tombos, JSON.stringify({ ev: r.ev, tombos: r.tombos })); }
  /* fora da Cratera o MORTAL continua girando como antes */
  { const r = corre({ toques: 1, cross: false }); ok('Sem a marca da Cratera, o toque ainda é o mortal de sempre', (r.ev['mortal:frente'] || 0) + (r.ev['mortal:costas'] || 0) >= 5 && !r.ev['truque:4'] && !r.ev.especial, JSON.stringify(r.ev)); }

  /* ---------- no navegador ---------- */
  const x = await nav({ v: { width: 480, height: 300 }, save: { v: 5, modo: 'livre', unlocked: 1, dif: 'normal', best: {}, rank: {}, grana: 100, cfg: { qual: 'baixo' } } }), p = x.p; await p.waitForFunction(() => window.__dbg && __dbg.hero.lista().length > 100, null, { timeout: 120000 });
  await p.evaluate(async () => {
    const d = __dbg; await Serra.preparar(); d.start(17); const P = d.P, SE = d.L.serra, nada = { x: 0, z: 0 }; window.__mm = { ev: [] };
    for (let k = 0; k < 120 * 30 && d.mode === 'play'; k++) { const tz = P.p.z - Math.max(7, P.hs * .55), dx = SE.R0.x(tz) - P.p.x, l = Math.hypot(dx, tz - P.p.z), pr = d.motos.preso; if (!P.bici && P.g && P.st === 'chao') d.fis.montar(); if (pr) { P.v.x = P.v.z = 0; } d.passo(pr ? nada : { x: dx / l, z: (tz - P.p.z) / l, hold: true }); if (k % 6 === 0) d.mostrar(1 / 20); if (!P.g && P.leve < 1 && P.airT > .45) break; }
  });
  const ar = await p.evaluate(() => { const P = __dbg.P; return { ar: !P.g, sup: P.leve < 1, moto: !!(P.bici && P.bici.moto) }; }); ok('No navegador: de moto, no ar do primeiro super pulo', ar.ar && ar.sup && ar.moto, JSON.stringify(ar));
  /* segura cada pose no meio do voo e mede onde ficam os pés, as mãos e a cabeça, em relação à moto (x para a esquerda, z para a frente) */
  const pose = async (tq, nome) => { const r = await p.evaluate(tq => { const d = __dbg, P = d.P, b = P.bici; b.tq = tq; b.au = 99; b.tt = 1; b.tot = .3; P.flip = -1; for (let i = 0; i < 45; i++) { b.tt = 1; d.mostrar(1 / 60); } const j = d.hero.juntasMundo(), c = Math.cos(P.face), s = Math.sin(P.face), l = o => ({ x: +((o.x - P.p.x) * c - (o.z - P.p.z) * s).toFixed(2), y: +(o.y - P.p.y).toFixed(2), z: +((o.x - P.p.x) * s + (o.z - P.p.z) * c).toFixed(2) }); d.desenha(); return { pL: l(j.footL), pR: l(j.footR), mL: l(j.handL), mR: l(j.handR), cab: l(j.head), qd: l(j.hips) }; }, tq); if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}-${nome}.png` }); return r; };
  { const r = await pose(4, 'nacnac'); ok('Nac-nac: o pé direito passa para a esquerda, atrás do banco; o esquerdo fica na pedaleira', r.pR.x > .05 && r.pR.z < r.qd.z - .25 && r.pL.x > .1 && r.pR.y > .5, JSON.stringify(r)); }
  { const r = await pose(5, 'cancan'); ok('Can-can: o pé direito cruza por cima, para a esquerda e à frente', r.pR.x > .15 && r.pR.z > r.qd.z && r.pL.x > .1, JSON.stringify(r)); }
  { const r = await pose(1, 'superhomem'); ok('Super-homem: os dois pés soltos, esticados atrás', r.pL.z < r.qd.z - .3 && r.pR.z < r.qd.z - .3, JSON.stringify(r)); }
  { const r = await pose(6, 'especial'); ok('Especial: de ponta-cabeça sobre o guidão, pés para cima e mãos embaixo', r.pL.y > r.cab.y + .7 && r.pR.y > r.cab.y + .7 && r.mL.y < r.cab.y && r.mR.y < r.cab.y && r.qd.y > r.cab.y, JSON.stringify(r)); }
  /*TEMP*/ for (const [nome, toques] of [['nac', 1], ['can', 3], ['esp', 9]]) { const fr = await p.evaluate(([toques]) => { const d = __dbg, P = d.P, b = P.bici, y0 = d.yaw, out = []; b.tq = b.tt = b.tot = b.au = 0; if (b.mx) { b.mx.r = 0; b.mx.n = 0; } P.flip = -1; P.v.y = 9; P.p.y += 2; if (toques === 9) P.esp = 1;
      for (let i = 0; i < 150; i++) { const t = toques === 9 ? i === 0 : i < toques * 10 && i % 10 === 0; d.passo({ x: 0, z: -1, hold: true, flip: t, flipHold: t }); d.mostrar(1 / 120); if (i % 8 === 4) { { const j = d.hero.juntasMundo(), c = Math.cos(P.face), sn = Math.sin(P.face), l = o => [+((o.x - P.p.x) * c - (o.z - P.p.z) * sn).toFixed(2), +(o.y - P.p.y).toFixed(2), +((o.x - P.p.x) * sn + (o.z - P.p.z) * c).toFixed(2)]; out.push('J ' + i + ' tq' + b.tq + ' tt' + b.tt.toFixed(2) + ' pR' + l(j.footR) + ' pL' + l(j.footL) + ' qd' + l(j.hips)); } for (const lado of [1, -1]) { const c = d.camera, f = P.face; c.position.set(P.p.x + Math.cos(f) * 3.4 * lado + Math.sin(f) * .6, P.p.y + 1.3, P.p.z - Math.sin(f) * 3.4 * lado + Math.cos(f) * .6); c.lookAt(P.p.x, P.p.y + 1, P.p.z); c.updateMatrixWorld(); d.desenha(); out.push(document.querySelector('canvas').toDataURL('image/jpeg', .6).slice(23)); } } } return out; }, [toques]); fr.filter(u => u.startsWith('J ')).forEach(u => console.log(nome + ' ' + u)); fr.filter(u => !u.startsWith('J ')).forEach((u, i) => console.log('FOTO ' + nome + i + ' ' + u)); }
  const h = await p.evaluate(() => { const d = __dbg, P = d.P, b = P.bici; b.tq = b.tt = b.tot = b.au = 0; P.esp = 1; d.passo({ x: 0, z: -1 }); d.mostrar(1 / 30); const e = document.getElementById('espX'); return { vis: !!e && getComputedStyle(e).display !== 'none', txt: e ? e.textContent : '' }; });
  ok('A barra do especial aparece embaixo do turbo e avisa quando está cheia', h.vis && /ESPECIAL PRONTO/.test(h.txt), JSON.stringify(h));
  const f = await p.evaluate(() => { const d = __dbg, P = d.P, W = d.W, on = W.on; let fl = false, e = 0, esp = 1; W.on = (id, q) => { if (id === 'especial') { e++; esp = P.esp; } on(id, q); }; for (let i = 0; i < 400 && !P.g; i++) { d.passo({ x: 0, z: -1, flip: !fl, flipHold: !fl }); fl = true; } W.on = on; return { e, esp, tq: P.bici ? P.bici.tq : -1 }; });
  ok('O toque no ar gasta a barra e solta o especial', f.e === 1 && f.esp === 0, JSON.stringify(f));
  await x.fim();
  /* do jeito que se joga: teclado no computador (E ou F) e o botão na tela do celular, com o jogo lendo os comandos sozinho, quadro a quadro.
     Quem já viu as dicas da Cratera vê a dica nova das manobras no primeiro super pulo */
  for (const cel of [false, true]) {
    const y = await nav({ ...(cel ? { t: true, v: { width: 390, height: 760 } } : { v: { width: 480, height: 270 } }), save: { v: 5, modo: 'livre', unlocked: 1, dif: 'normal', best: {}, rank: {}, grana: 100, cfg: { qual: 'baixo' }, dicas: { d_crossA: 9, d_crossB: 9 } } }), q = y.p; await q.waitForFunction(() => window.__dbg && __dbg.hero.lista().length > 100, null, { timeout: 120000 });
    await q.evaluate(async () => { const d = __dbg; await Serra.preparar(); d.start(17); window.__mt = []; const on = d.W.on; d.W.on = (id, e) => { if (id === 'toque' || id === 'truque' || id === 'mortal') __mt.push(id + ':' + (e.n || e.k || e.gira)); on(id, e); }; });
    if (!cel) await q.keyboard.down('KeyW');
    const voa = () => q.evaluate(cel => { const d = __dbg, P = d.P; for (let i = 0; i < 60 * 40; i++) { if (cel) { d.stick.x = 0; d.stick.y = -1; } d.quadro(1 / 60); if (!P.g && P.leve < 1 && P.airT > .25) return true; } return false; }, cel);
    const no = await voa(); const quadros = k => q.evaluate(k => { for (let i = 0; i < k; i++) __dbg.quadro(1 / 60); return { mt: __mt.join(' '), tq: __dbg.P.bici && __dbg.P.bici.tq, rot: document.getElementById('tFlip').textContent, dica: document.getElementById('hint').textContent, toast: document.getElementById('toasts').textContent }; }, k);
    const aperta = async () => { if (cel) await q.tap('#tFlip'); else await q.keyboard.press('KeyE'); };
    await aperta(); const a = await quadros(20); ok(`${cel ? 'Celular, botão MANOBRA' : 'Computador, tecla E'}: um toque no super pulo faz o nac-nac e avisa na tela`, no && a.tq === 4 && /toque:1/.test(a.mt) && /Nac-nac/.test(a.toast), JSON.stringify(a));
    if (cel) ok('Celular: no ar o botão se chama MANOBRA', a.rot === 'MANOBRA', a.rot);
    ok(`${cel ? 'Celular' : 'Computador'}: quem já viu as dicas da Cratera vê a dica das manobras`, /Manobra da moto/.test(a.dica) && (cel ? /MANOBRA/.test(a.dica) : /E/.test(a.dica)), a.dica);
    await quadros(50); for (let i = 0; i < 4; i++) { await aperta(); await quadros(3); } const b = await quadros(110); ok(`${cel ? 'Celular' : 'Computador'}: quatro toques seguidos viram o mortal para trás`, /toque:4/.test(b.mt) && /mortal:tras/.test(b.mt), b.mt);
    await y.fim();
  }
  console.log(`\n${n - ruim}/${n} ok`); process.exit(ruim ? 1 : 0);
})();
