/* Quem está na cidade aberta: oito tipos de gente atrás de você, cada um com o seu lugar, o seu jeito de ver e o seu modo de chegar.
   Correm pela mesma rede de caminhos de quem joga: pulam becos, sobem beirais e descem cabos. De perto, a luta é a de aventura.js. */
window.Perseguidores = function (T, g) { // g: { aventura, mega, fis, som, toast, jogando, dif, cam }
  const { aventura, mega, fis, som } = g, { P } = fis, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = (a, b) => a + Math.random() * (b - a), dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), Gv = 27;
  /* ve = até onde enxerga; corre = velocidade na rede; por = travessias que sabe fazer; larga = segundos até desistir */
  const PULO = new Set(['p', 'w', 'e', 'passarela', 'viga', 'duto', 'cargas', 'placas', 'r']), SOBE = new Set([...PULO, 'b', 'c', 's', 'a', 'mirante']), TUDO = new Set([...SOBE, 'barras', 'cabo', 'x', 'cabo longo']);
  const JEITO = {
    soco: { n: 'Patrulheiro', ve: 17, corre: 5.0, por: null, rua: true, larga: 7 }, corre: { n: 'Corredor', ve: 22, corre: 7.3, por: PULO, rua: true, larga: 11 }, sobe: { n: 'Escalador', ve: 20, corre: 6.0, por: SOBE, rua: true, larga: 13 },
    bastao: { n: 'Vigia', ve: 21, corre: 4.6, por: new Set(), alarme: true, larga: 6 }, fecha: { n: 'Interceptador', ve: 26, corre: 6.6, por: PULO, corta: true, larga: 12 }, rival: { n: 'Rival', ve: 24, corre: 7.6, por: TUDO, larga: 15 },
    chefe: { n: 'Pesado', ve: 15, corre: 3.6, por: new Set(), larga: 5 }, elite: { n: 'Elite', ve: 28, corre: 7.4, por: TUDO, rua: true, larga: 20 },
  };
  /* quem aparece em cada região, do mais comum ao mais raro */
  const POR_REGIAO = [['bastao', 'corre', 'sobe'], ['bastao', 'sobe', 'fecha', 'corre'], ['corre', 'fecha', 'bastao', 'rival'], ['sobe', 'bastao', 'rival', 'chefe', 'fecha'], ['elite', 'bastao', 'fecha', 'rival', 'sobe'], ['elite', 'chefe', 'elite', 'bastao']];
  let L = null, D = 1, postos = [], ativos = [], t = 0, prox = 0, avisoT = -9, noP = -1, noPT = 0, alerta = 0; const LIMITE = [2, 3, 4];
  function montar(l, d) {
    L = l; D = d; ativos = []; t = 0; alerta = 0; prox = 2; postos = []; let i = 0; const cam = new Set(L.caminho); L.areas = [...L.tetos, ...[[38, 60], [30, 130], [21, 175], [12.6, 205]].map(([w, h]) => ({ x: 0, z: 0, w, d: w, h, torre: true }))];
    for (const p of L.tetos) { if (p.no === undefined || p.no === L.caminho[0] || p.no === L.caminho[1]) continue; const l = POR_REGIAO[p.r]; if ((i++ * 7) % (cam.has(p.no) ? 5 : 3) > 1) continue; postos.push({ tipo: l[(i * 3 + p.j) % l.length], x: p.x, y: p.h - 60, z: p.z, area: p, no: p.no, volta: 0 }); }
    L.nos.forEach((n, k) => { if (n.rua && Math.abs(n.x) < 190 && Math.abs(n.z) < 190 && k % 3 === 0) postos.push({ tipo: k % 9 === 0 ? 'corre' : 'soco', x: n.x, y: n.y, z: n.z, area: null, no: k, volta: 0 }); }); for (const [k, tp] of [[L.n130, 'elite'], [L.n175, 'elite'], [L.n205, 'chefe']]) { const n = L.nos[k], a = L.areas.find(q => q.torre && Math.abs(q.h - n.h) < 1); postos.push({ tipo: tp, x: n.x, y: n.y, z: n.z, area: a, no: k, volta: 0 }); }
  }
  const areaEm = (x, y, z) => { if (y < -59.2) return 'rua'; const h = y + 60; for (const a of L.areas) if (Math.abs(a.h - h) < 1.2 && Math.abs(x - a.x) < a.w / 2 + .4 && Math.abs(z - a.z) < a.d / 2 + .4) return a; return null; };
  const cerco = a => a === 'rua' ? { x0: -214, x1: 214, z0: -214, z1: 214, y: -59.84, viva: true, t: 9, feito: false } : { x0: a.x - a.w / 2 + .45, x1: a.x + a.w / 2 - .45, z0: a.z - a.d / 2 + .45, z1: a.z + a.d / 2 - .45, y: a.h - 60, viva: true, t: 9, feito: false };
  const troca = (e, st, sd) => { if (e.P.st !== st) { e.P.st = st; e.P.stT = 0; } e.P.sd = sd || null; };

  /* ---------- chamar e dispensar: sempre os mais próximos, sem brotar na frente da câmera ---------- */
  function distribuir() {
    const p = P.p; for (const e of [...ativos]) { if (e.livre || e.morto) { ativos.splice(ativos.indexOf(e), 1); e.guia = null; if (e.posto) { e.posto.volta = t + (e.morto ? 110 : 25); e.posto.e = null; } continue; } const d = Math.hypot(e.P.p.x - p.x, e.P.p.z - p.z) + Math.abs(e.P.p.y - p.y) * .8; if (d > 80 && !e.passo) dispensar(e); }
    if (ativos.length >= LIMITE[D] + (p.y > 40 ? 1 : 0)) return; let m = null; const vx = -Math.sin(g.cam.yaw), vz = -Math.cos(g.cam.yaw); for (const q of postos) { if (q.volta > t || q.e) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), dy = Math.abs(q.y - p.y); if (d > 58 || d < 13 || dy > 26 || d < 27 && (dx * vx + dz * vz) / d > .55 && dy < 9) continue; const n = d + dy * 1.3; if (!m || n < m.n) m = { n, q }; }
    if (m) criar(m.q);
  }
  function criar(q) {
    const a = q.area || 'rua', lado = q.area ? 4.2 : 0, e = aventura.chamar(q.tipo, q.x + lado, q.y, q.z + (q.area ? 2.4 : 0), cerco(a)); if (!e) { q.volta = t + 12; return null; }
    q.e = e; Object.assign(e, { posto: q, guia, area: a, mg: 'patrulha', visto: 0, ultimo: t, passo: null, trilha: null, tP: rnd(0, 1.2), alvoP: null, no: q.no, vaiT: 0, parado: 0 }); if (fis.colide(e.P.p.x, e.P.p.y + .1, e.P.p.z, 1.6)) { e.P.p.x = q.x; e.P.p.z = q.z; } ativos.push(e); return e;
  }
  function dispensar(e) { if (e.posto) { e.posto.e = null; e.posto.volta = t + 6; } e.livre = true; e.guia = null; e.c.levantar(); e.c.root.visible = false; e.c.shadow.visible = false; e.brilho.visible = false; e.P.p.y = -99; const i = ativos.indexOf(e); if (i >= 0) ativos.splice(i, 1); }
  const limpar = () => { for (const e of [...ativos]) dispensar(e); for (const q of postos) q.e = null; };

  /* ---------- a cabeça de cada um: devolve true quando o corpo já foi movido aqui; false entrega para a luta ---------- */
  function ver(e) { const j = JEITO[e.tipo], q = e.P.p, dx = P.p.x - q.x, dy = P.p.y - q.y, dz = P.p.z - q.z, d = Math.hypot(dx, dz); if (d + Math.abs(dy) * 1.2 > j.ve * [.8, 1, 1.2][D]) return false; if (d > 5 && e.mg === 'patrulha' && Math.abs(dif(Math.atan2(dx, dz), e.P.face)) > 1.25) return false; const n = Math.ceil(d / 1.2); for (let i = 1; i < n; i++) { const k = i / n; const x = q.x + dx * k, y = q.y + 1.5 + (dy) * k, z = q.z + dz * k; for (const b of fis.perto(z, x)) if (!b.off && b.type === 'solid' && x > b.minx && x < b.maxx && z > b.minz && z < b.maxz && y > b.miny && y < b.maxy) return false; } return true; }
  function guia(e, dt) {
    if (e.modo !== 'espera' && e.modo !== 'cerca') return false; if (e.modo === 'cerca' && e.mg === 'patrulha') { e.mg = 'caça'; e.ultimo = t; } /* apanhou de surpresa: agora sabe de você */ const E = e.P, p = E.p, j = JEITO[e.tipo]; if (e.passo) { percorrer(e, dt); return true; }
    if ((e.tP -= dt) <= 0) { e.tP = .22 + Math.random() * .1; const v = g.jogando() && ver(e); if (v) { e.ultimo = t; if (e.mg === 'patrulha') { e.visto += .24 * [.8, 1, 1.5][D]; if (e.visto > .5) alertar(e); } } else if (e.mg === 'patrulha') e.visto = Math.max(0, e.visto - .1); e.area = areaEm(p.x, p.y, p.z) || e.area; e.aP = areaEm(P.p.x, P.p.y, P.p.z); }
    if (e.mg === 'patrulha') { patrulhar(e, dt); return true; }
    if (t - e.ultimo > j.larga || !g.jogando()) { if (g.jogando()) { e.mg = 'patrulha'; e.visto = 0; e.modo = 'espera'; } return e.mg === 'patrulha' ? (patrulhar(e, dt), true) : false; }
    if (e.aP && e.aP === e.area) { if (e.modo === 'espera') { e.modo = 'cerca'; e.cd = rnd(.3, .9); } if (e.cercoDe !== e.area) { e.cercoDe = e.area; e.ar = cerco(e.area); } return false; } // no mesmo piso: a luta assume
    /* pisos diferentes: procura caminho; se não souber chegar, espera na beirada, de olho */
    if ((e.vaiT -= dt) <= 0) { e.vaiT = 1.1 + Math.random() * .5; const de = noDe(e), ate = j.corta ? adiante() : noP; const tr = de >= 0 && ate >= 0 && de !== ate ? mega.trilha(de, ate, el => (el.rua ? j.rua : j.por && (el.como ? j.por.has(el.como) : true)) && el.como !== 'v' && el.como !== 'movel', 420) : null; if (tr && tr.length && tr.length < 9) { entrar(e, tr[0]); return true; } }
    patrulhar(e, dt, true); return true;
  }
  const noDe = e => { const a = e.area; if (a && a !== 'rua' && a.no !== undefined) return a.no; return mega.perto(e.P.p.x, e.P.p.y, e.P.p.z, n => Math.abs(n.y - e.P.p.y) < 1.5); };
  /* o interceptador não corre atrás: vai para o próximo telhado do seu caminho e fecha a passagem */
  function adiante() { const i = L.caminho.indexOf(noP); return i >= 0 && i < L.caminho.length - 1 ? L.caminho[i + 1] : noP; }
  function alertar(e) { e.mg = 'caça'; e.modo = 'cerca'; e.cd = rnd(.5, 1.1); e.ultimo = t; som.alarme(); if (t - avisoT > 7) { avisoT = t; g.toast(`${JEITO[e.tipo].n} viu você`, JEITO[e.tipo].alarme ? 'e chamou os outros' : e.tipo === 'fecha' ? 'vai tentar fechar o caminho' : ''); } if (JEITO[e.tipo].alarme) for (const o of ativos) if (o !== e && o.mg === 'patrulha' && Math.hypot(o.P.p.x - e.P.p.x, o.P.p.z - e.P.p.z) < 46) { o.mg = 'caça'; o.ultimo = t + 2; } }
  function patrulhar(e, dt, deOlho) {
    const E = e.P, p = E.p, a = e.area && e.area !== 'rua' ? e.area : null; E.guarda = 0; E.mira = null; E.re = false; e.modo = deOlho ? e.modo : 'espera'; e.parado -= dt; let vx = 0, vz = 0;
    if (deOlho) { const c = e.ar || cerco(e.area || 'rua'), x = clamp(P.p.x, c.x0 + .4, c.x1 - .4), z = clamp(P.p.z, c.z0 + .4, c.z1 - .4), d = Math.hypot(x - p.x, z - p.z); if (d > .8) { const v = Math.min(4.4, d * 2); vx = (x - p.x) / d * v; vz = (z - p.z) / d * v; } else E.face += clamp(dif(Math.atan2(P.p.x - p.x, P.p.z - p.z), E.face), -6 * dt, 6 * dt); }
    else if (e.parado <= 0) { if (!e.alvoP) { const c = a ? cerco(a) : { x0: e.posto.x - (Math.abs(e.posto.x) % 56 < 28 ? 3 : 16), x1: e.posto.x + 16, z0: e.posto.z - 16, z1: e.posto.z + 3 }; e.alvoP = { x: rnd(c.x0 + 1, c.x1 - 1), z: rnd(c.z0 + 1, c.z1 - 1), t: 9 }; if (!a) { if (Math.random() < .5) e.alvoP.x = e.posto.x; else e.alvoP.z = e.posto.z; } } const q = e.alvoP, d = Math.hypot(q.x - p.x, q.z - p.z); q.t -= dt; if (d < .5 || q.t < 0) { e.alvoP = null; e.parado = rnd(1, 3.4); } else { vx = (q.x - p.x) / d * 1.5; vz = (q.z - p.z) / d * 1.5; } }
    mover(e, vx, vz, dt);
  }
  function mover(e, vx, vz, dt) { const E = e.P, p = E.p, m = Math.min(1, dt * 8); E.v.x += (vx - E.v.x) * m; E.v.z += (vz - E.v.z) * m; const x = p.x, z = p.z, tenta = (k, d) => { const v = p[k]; p[k] += d; if (fis.colide(p.x, p.y + .45, p.z, 1.15) || fis.floor(p.x, p.y + .4, p.z) < p.y - .6) { p[k] = v; return true; } }; if (tenta('x', E.v.x * dt) | tenta('z', E.v.z * dt)) e.alvoP = null; troca(e, 'chao'); E.g = true; E.hs = Math.hypot(p.x - x, p.z - z) / Math.max(dt, 1e-4); E.phase += E.hs * dt / (1 + .36 * E.hs); if (E.hs > .3) E.face += clamp(dif(Math.atan2(E.v.x, E.v.z), E.face), -8 * dt, 8 * dt); p.y = Math.max(fis.floor(p.x, p.y + .5, p.z), p.y - dt * 9); E.stT += dt; E.v.y = 0; }

  /* ---------- percurso: segue os pontos de um elo da rede com o gesto de cada trecho ---------- */
  function entrar(e, q) { const el = L.elos[q.e], pts = el.pts.map(k => ({ x: k.x, y: k.y, z: k.z, t: k.t })); let l = pts; if (q.s < 0) { l = pts.slice().reverse(); l = l.map((k, i) => ({ ...k, t: i ? (pts[pts.length - i].t === 'anda' ? 'anda' : 'desce') : 'anda' })); } e.passo = { l, i: 0, u: 0, de: { ...e.P.p }, para: q.para, sub: null }; E0(e); }
  const E0 = e => { e.P.guarda = 0; e.P.mira = null; e.P.re = false; e.brilho.visible = false; };
  function percorrer(e, dt) {
    const s = e.passo, E = e.P, p = E.p, j = JEITO[e.tipo], v = j.corre * [.82, 1, 1.12][D]; E.stT += dt; E.airT += dt; let k = s.l[s.i]; if (!k) { e.passo = null; e.no = s.para; e.area = areaEm(p.x, p.y, p.z) || e.area; e.vaiT = Math.min(e.vaiT, .15); troca(e, 'chao'); return; }
    const dx = k.x - p.x, dz = k.z - p.z, d = Math.hypot(dx, dz), vira = (a, q) => { E.face += clamp(dif(a, E.face), -q * dt, q * dt); }, chega = () => { s.i++; s.sub = null; s.de = { ...p }; };
    /* o jogador cruzou o caminho dele em piso firme: para de correr e luta */
    if (k.t === 'anda' && !s.sub && g.jogando() && Math.abs(P.p.y - p.y) < 1 && Math.hypot(P.p.x - p.x, P.p.z - p.z) < 2.6) { const a = areaEm(p.x, p.y, p.z); if (a && a === areaEm(P.p.x, P.p.y, P.p.z)) { e.passo = null; e.area = a; e.ultimo = t; return; } }
    if (k.t === 'anda') { troca(e, 'chao'); E.g = true; const m = Math.min(d, v * dt); if (d > .02) { p.x += dx / d * m; p.z += dz / d * m; vira(Math.atan2(dx, dz), 12); } const f = fis.floor(p.x, p.y + .9, p.z); p.y = f > -900 && Math.abs(f - p.y) < 1.4 ? f : p.y + (k.y - p.y) * Math.min(1, dt * 8); E.v.x = d ? dx / d * v : 0; E.v.z = d ? dz / d * v : 0; E.v.y = 0; E.hs = v; E.phase += v * dt / (1 + .36 * v); if (d < .12) chega(); return; }
    if (k.t === 'escala') { // corre até a base, sobe de frente para a parede e salta para cima
      if (!s.sub) s.sub = { f: 0, bx: k.x, bz: k.z, ang: Math.atan2(k.x - s.de.x, k.z - s.de.z) }; const q = s.sub, alto = k.y - s.de.y, nx = Math.sin(q.ang), nz = Math.cos(q.ang), bx = k.x - nx * 1.35, bz = k.z - nz * 1.35; if (q.f === 0) { const ex = bx - p.x, ez = bz - p.z, l = Math.hypot(ex, ez), m = Math.min(l, v * dt); if (l > .05) { p.x += ex / l * m; p.z += ez / l * m; vira(Math.atan2(ex, ez), 14); E.v.x = ex / l * v; E.v.z = ez / l * v; E.hs = v; E.phase += v * dt / (1 + .36 * v); troca(e, 'chao'); } else { q.f = 1; troca(e, 'sobe', { ax: 'z', s: 1 }); som.toca('passo', .12, .9, 0, 2200); } return; }
      if (q.f === 1) { vira(q.ang, 16); p.y += 3.3 * dt; if (E.stT > .34) E.stT = .06; E.phase += dt * 3; E.v.x = E.v.z = 0; E.v.y = 3; E.hs = 0; E.g = false; if (p.y > k.y - 1.3) { q.f = 2; q.t = 0; q.a = { ...p }; } return; } q.t += dt; const u = Math.min(1, q.t / .42); troca(e, 'ar'); p.x = q.a.x + (k.x - q.a.x) * u; p.z = q.a.z + (k.z - q.a.z) * u; p.y = q.a.y + (k.y - q.a.y) * u + Math.sin(u * Math.PI) * .45; E.v.y = 2 - 5 * u; if (u >= 1) { troca(e, 'chao'); E.g = true; E.landed = .4; chega(); } return; }
    if (k.t === 'cabo') { if (!s.sub) s.sub = { t: 0, a: { ...p }, T: Math.hypot(k.x - p.x, k.y - p.y, k.z - p.z) / 12.5 }; const q = s.sub; q.t += dt; const u = Math.min(1, q.t / q.T); p.x = q.a.x + (k.x - q.a.x) * u; p.z = q.a.z + (k.z - q.a.z) * u; p.y = q.a.y + 1.1 + (k.y + .5 - q.a.y - 1.1) * u; vira(Math.atan2(k.x - q.a.x, k.z - q.a.z), 12); troca(e, 'cabo', { v: 11, c: {} }); E.g = false; if (u >= 1) { p.y = k.y; troca(e, 'chao'); E.g = true; E.landed = .5; chega(); } return; }
    /* pulo, descida, barra e exaustor: uma parábola só, com o tempo que um salto de verdade levaria */
    if (!s.sub) { const l = Math.hypot(k.x - p.x, k.z - p.z), dy = k.y - p.y, T0 = Math.max(l / 8.4, Math.sqrt(2 * Math.max(0, dy + .5) / Gv) * 1.05 + (dy < 0 ? Math.sqrt(2 * -dy / Gv) * .9 : 0), .42); s.sub = { t: 0, a: { ...p }, T: T0, vy: dy / T0 + Gv * T0 / 2 }; E.tkv = l / T0; E.airT = 0; }
    { const q = s.sub; q.t = Math.min(q.T, q.t + dt); const u = q.t / q.T; p.x = q.a.x + (k.x - q.a.x) * u; p.z = q.a.z + (k.z - q.a.z) * u; p.y = q.a.y + q.vy * q.t - Gv * q.t * q.t / 2; E.v.x = (k.x - q.a.x) / q.T; E.v.z = (k.z - q.a.z) / q.T; E.v.y = q.vy - Gv * q.t; E.hs = Math.hypot(E.v.x, E.v.z); if (E.hs > .5) vira(Math.atan2(E.v.x, E.v.z), 14); E.g = false; troca(e, 'ar'); if (q.t >= q.T) { p.y = k.y; troca(e, 'chao'); E.g = true; E.landed = Math.min(1, Math.abs(E.v.y) / 20); E.v.y = 0; if (Math.hypot(P.p.x - p.x, P.p.z - p.z) < 14) som.toca('passo', .14, .85, 0, 2400); chega(); } }
  }
  function atualizar(dt) { // devolve true quando há alguém brigando com você
    t += dt; if ((noPT -= dt) <= 0) { noPT = .5; const a = areaEm(P.p.x, P.p.y, P.p.z); noP = a && a !== 'rua' && a.no !== undefined ? a.no : P.g || noP < 0 ? mega.perto(P.p.x, P.p.y, P.p.z) : noP; } if (t > prox) { prox = t + .5; distribuir(); }
    let luta = false; alerta = 0; for (const e of ativos) { if (e.livre || e.morto) continue; if (e.mg !== 'patrulha') alerta++; if (e.mg !== 'patrulha' && !e.passo && e.aP && e.aP === e.area && Math.hypot(e.P.p.x - P.p.x, e.P.p.z - P.p.z) < 7.5) luta = true; } return luta;
  }
  return { JEITO, montar, atualizar, limpar, areaEm, criar, adiante, get ativos() { return ativos; }, get alerta() { return alerta; }, get noP() { return noP; }, get postos() { return postos; } };
};
