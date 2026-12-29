/* Cratera GP: o que existe fora da pista e em volta da cava, para o lugar parecer uma mina de verdade com uma corrida dentro.
   Paddock das equipes atrás das arquibancadas (carretas, tendas, motorhomes e geradores), máquinas da mina nas bancadas (escavadeiras e perfuratrizes),
   a usina na borda (silos, galpão, britador, caixa d'água e correia que desce para a cava), pilhas de estéril em degraus, a linha de transmissão e árvores no platô.
   Só desenho: nada aqui tem colisão nem muda a corrida. Sorteio próprio, de semente fixa, para não mexer na ordem das outras peças da fase. */
window.Cross.entorno = function (T, q, SE, k) {
  const { funde, torre, treliça, met, add, lote, V, low, C, guarda } = k, { R0, h, XM } = SE, PI = Math.PI, alt = (x, z) => SE.altura(x, z, false), chao = (x, z) => Math.abs(x) < XM - 3 ? h(x, z) : alt(x, z);
  let sem = 4241; const rn = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + sem / 2147483647 * (b - a); };
  const AM = '#e0a414', ESC = '#26292e', CZA = '#8d9298', BR = '#e9ebee', TERRA = ['#a0714a', '#b4825a', '#8f6443', '#c09068'];
  const B = (l, w, a, p, c, x, y, z, rx = 0, ry = 0, rz = 0) => l.push([new T.BoxGeometry(w, a, p), c, x, y, z, rx, ry, rz]);
  const Cl = (l, r1, r2, a, c, x, y, z, s = 10, rx = 0, ry = 0, rz = 0) => l.push([new T.CylinderGeometry(r1, r2, a, s), c, x, y, z, rx, ry, rz]);
  /* o lugar mais plano perto de (x, z): devolve o centro e a altura mais baixa e mais alta do terreno debaixo de um quadrado de lado l */
  const plano = (x0, z0, l, busca = 40) => { let m = null; for (let dx = -busca; dx <= busca; dx += 10) for (let dz = -busca; dz <= busca; dz += 10) { const x = x0 + dx, z = z0 + dz; if (Math.abs(x) < XM + l / 2 + 4) continue; let a = 1e9, b = -1e9; for (const u of [-.5, 0, .5]) for (const v of [-.5, 0, .5]) { const y = alt(x + u * l, z + v * l); a = Math.min(a, y); b = Math.max(b, y); } if (!m || b - a < m.d) m = { x, z, y0: a, y1: b, d: b - a }; } return m; };
  const poe = (g, x, y, z, ry = 0, z0 = z + 80, z1 = z - 80) => { const m = new T.Mesh(g, met); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = !low; m.receiveShadow = true; return add(m, z0, z1, 'mina'); };

  /* pintura limpa das equipes: carretas, tendas e motorhomes não enferrujam; a parte 'time' pega a cor de cada uma */
  const mEq = window.Cross.mEq = window.Cross.mEq || guarda((() => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .12, envMapIntensity: .9 }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float aTime;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz = mix( color, color * instanceColor, aTime );\n#endif'); }; m.customProgramCacheKey = () => 'equipes'; return m; })());
  /* ================= paddock: atrás das arquibancadas da largada, no platô ================= */
  {
    const gCar = funde((() => { const l = []; B(l, 2.55, 3.4, 13.4, 'time', 0, 2.95, -1.6); B(l, 2.58, .5, 13.42, BR, 0, 2.0, -1.6); B(l, 2.58, .12, 13.42, BR, 0, 4.0, -1.6); B(l, 2.5, 2.9, 2.3, 'time', 0, 2.25, 6.6); B(l, 2.3, 1.1, .08, '#1a2530', 0, 3.0, 7.76); B(l, 2.4, .9, 1.6, ESC, 0, .95, 6.4); B(l, 2.4, .5, 12, ESC, 0, 1.0, -1.8); for (const z of [6.9, 4.4, 3.1, -5.6, -6.9, -8.2]) for (const s of [-1, 1]) Cl(l, .52, .52, .34, '#151618', s * 1.08, .52, z, 12, 0, 0, PI / 2); B(l, .1, .12, 12.6, CZA, -1.3, 4.6, -1.6); for (let i = 0; i < 4; i++) Cl(l, .05, .05, 4.4, CZA, -5.1, 2.2, -7.2 + i * 3.8); B(l, 4.0, .08, 12.6, 'time', -3.2, 4.45, -1.6, 0, 0, -.12); return l; })(), true);
    const gTen = funde((() => { const l = []; l.push([new T.ConeGeometry(2.3, .9, 4, 1, true).rotateY(PI / 4), 'time', 0, 3.05, 0]); B(l, 3.3, .32, 3.3, 'time', 0, 2.45, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) Cl(l, .035, .035, 2.6, CZA, a * 1.6, 1.3, b * 1.6, 6); B(l, 1.8, .75, .7, BR, 0, .38, -.6); return l; })(), true);
    const gMot = funde((() => { const l = []; B(l, 2.5, 3.0, 9.5, BR, 0, 2.0, 0); B(l, 2.52, .45, 9.52, 'time', 0, 1.6, 0); B(l, 2.52, .7, 4, '#1b2733', 0, 2.8, 3.4); B(l, 2.3, .8, 1.5, BR, 0, 3.7, 3.6); for (const z of [3.2, -2.6, -3.8]) for (const s of [-1, 1]) Cl(l, .48, .48, .3, '#151618', s * 1.05, .48, z, 12, 0, 0, PI / 2); return l; })(), true);
    const gGer = funde((() => { const l = []; B(l, 1.2, 1.3, 2.4, '#c9c6bd', 0, .65, 0); B(l, .3, .5, .3, ESC, .3, 1.5, -.8); return l; })());
    const EQ = ['#e8322c', '#1f6fe0', '#ffb21a', '#1fa35c', '#7a3fd0', '#f2f4f6', '#e8322c', '#1f6fe0'], car = [], ten = [], mot = [], ger = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const z = 40 - i * 18, x = s * (38 + (i % 2) * 2), c = EQ[(i * 2 + (s > 0 ? 1 : 0)) % EQ.length]; car.push({ x, y: Math.min(chao(x, z), chao(x, z - 8), chao(x, z + 6)) - .05, z, ry: s > 0 ? 0 : PI, cor: c }); for (const dz of [-4, 1]) ten.push({ x: x - s * 6.8, y: chao(x - s * 6.8, z + dz) - .05, z: z + dz, ry: rn(-.05, .05), cor: c }); ger.push({ x: x + s * 2.6, y: chao(x + s * 2.6, z + 4), z: z + 4, ry: rn(0, 3) }); }
      for (let i = 0; i < 3; i++) { const z = 36 - i * 22, x = s * 62; mot.push({ x, y: chao(x, z) - .05, z, ry: s > 0 ? PI : 0, cor: EQ[(i + 3) % EQ.length] }); }
    }
    lote(gCar, mEq, car, 'mina', { passo: 400, som: !low }); lote(gTen, mEq, ten, 'mina', { passo: 400, som: !low }); lote(gMot, mEq, mot, 'mina', { passo: 400, som: !low }); lote(gGer, met, ger, 'mina', { passo: 400 });
    /* telão e torre da TV ao lado da largada */
    { const l = []; torre(l, -4, 0, 6.5, 0, 1, CZA, .9); torre(l, 4, 0, 6.5, 0, 1, CZA, .9); B(l, 11, 6.4, .5, ESC, 0, 9.6, 0); B(l, 10.2, 5.6, .1, '#0d1118', 0, 9.6, .3); const g = funde(l), s = 1, z = -66, x = R0.x(z) + s * (R0.w(z) + 16), m = poe(g, x, h(x, z) - .3, z, -PI / 2 + .25, 40, -140);
      const tela = document.createElement('canvas'); tela.width = 512; tela.height = 280; { const c = tela.getContext('2d'), gr = c.createLinearGradient(0, 0, 512, 280); gr.addColorStop(0, '#0a3c9e'); gr.addColorStop(1, '#09152e'); c.fillStyle = gr; c.fillRect(0, 0, 512, 280); c.fillStyle = '#ffc21a'; c.font = 'italic 900 64px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('CRATERA GP', 256, 112); c.fillStyle = '#fff'; c.font = 'italic 800 30px Arial, sans-serif'; c.fillText('AO VIVO  •  MINA DO PLATÔ', 256, 170); c.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 0; y < 280; y += 4) c.fillRect(0, y, 512, 2); }
      const t = new T.CanvasTexture(tela); t.encoding = T.sRGBEncoding; const mt = guarda(new T.MeshBasicMaterial({ map: t, toneMapped: false })), pl = new T.Mesh(new T.PlaneGeometry(10, 5.5), mt); pl.position.set(0, 9.6, .36); m.add(pl);
      const l2 = []; torre(l2, 0, 0, 11, 0, 1.4, CZA, 1.1); B(l2, 2.6, .15, 2.6, ESC, 0, 11.1, 0); B(l2, .7, .6, 1.1, ESC, 0, 11.6, 0); Cl(l2, .16, .2, .5, '#1b1c1f', 0, 11.7, .75, 10, PI / 2); const z2 = -150, x2 = R0.x(z2) - (R0.w(z2) + 14); poe(funde(l2), x2, h(x2, z2) - .3, z2, 0, 0, -250); }
  }

  /* ================= máquinas nas bancadas: escavadeira e perfuratriz ================= */
  {
    const gEsc = funde((() => { const l = []; for (const s of [-1, 1]) { B(l, 1.3, 1.4, 7.4, '#2b2d31', s * 2.2, .7, 0); for (let i = 0; i < 6; i++) Cl(l, .45, .45, 1.32, '#3a3d42', s * 2.2, .55, -2.9 + i * 1.16, 10, 0, 0, PI / 2); } B(l, 4.0, .6, 4.0, ESC, 0, 1.65, 0); B(l, 5.2, 2.4, 6.2, AM, 0, 3.15, -.6); B(l, 5.0, 1.6, 1.4, '#3a3d42', 0, 2.95, -3.9); B(l, 1.9, 2.0, 1.9, AM, -1.55, 5.3, 1.7); B(l, 1.7, 1.3, .08, '#1b2731', -1.55, 5.5, 2.67); B(l, 1.0, 1.0, 7.0, AM, .6, 6.3, 4.6, -.75); B(l, .9, .9, 5.8, AM, .6, 6.6, 9.2, .55); Cl(l, .2, .2, 4.2, '#c9cdd2', 1.2, 5.6, 4.3, 8, -.75 - PI / 2); B(l, 2.6, 2.1, 2.2, '#4a4d52', .6, 3.2, 11.4, .3); for (let i = 0; i < 5; i++) B(l, .2, .5, .3, '#8a8f94', -.4 + i * .5, 2.0, 12.3); return l; })());
    const gPer = funde((() => { const l = []; for (const s of [-1, 1]) B(l, .9, 1.0, 5.6, '#2b2d31', s * 1.5, .5, 0); B(l, 3.2, 1.6, 4.4, AM, 0, 1.8, -.4); B(l, 1.6, 1.8, 1.6, AM, -.8, 3.4, 1.0); B(l, 1.4, 1.2, .06, '#1b2731', -.8, 3.6, 1.82); B(l, .7, 13, .7, AM, .7, 8.0, 2.2, .06); for (let i = 0; i < 8; i++) B(l, .9, .08, .9, '#8a5a12', .7, 2.4 + i * 1.6, 2.2 + i * .1); Cl(l, .12, .12, 13, '#9aa0a6', .7, 8.0, 2.55, 8, .06); return l; })());
    const esc = [], per = [];
    /* nas mesmas bancadas dos caminhões (cross-vista.js), um pouco antes ou depois deles, só onde o chão é plano */
    [[-196, 1, 40, -1.0], [-420, -1, 9, 2.4], [-706, 1, 11, -1.9], [-1010, 1, 24, .9], [-1330, -1, 13, 1.6], [-1760, 1, 20, -.4], [-1990, -1, 14, 2.2], [-2330, -1, 13, 1.1]].forEach(([zc, s, e, r], i) => {
      const xc = R0.x(zc) + s * (R0.w(zc) + e), yc = h(xc, zc);
      for (const dz of [16, -16, 24, -24]) { const z = zc + dz, x = R0.x(z) + s * (R0.w(z) + e); if (Math.abs(x) > XM - 3) continue; const ys = [h(x - 2.6, z), h(x + 2.6, z), h(x, z + 4), h(x, z - 4), h(x, z)], y = Math.min(...ys); if (Math.max(...ys) - y > 1.2 || Math.abs(y - yc) > 2.5) continue; (i % 2 ? per : esc).push({ x, y: y - .1, z, ry: r }); break; }
    });
    lote(gEsc, met, esc, 'mina', { passo: 300 }); lote(gPer, met, per, 'mina', { passo: 300 });
  }

  /* ================= usina na borda: silos, galpão, britador, caixa d'água e correia descendo para a cava ================= */
  const usina = (x0, z0, s) => {
    const p = plano(x0, z0, 46, 40); if (!p) return; const { x, z } = p, y = p.y0 - .5, base = p.y1 - p.y0 + 2, l = [];
    B(l, 48, base, 40, '#a57852', 0, base / 2 - 1.5, 0); const t = base - 1.5;
    B(l, 30, 13, 18, '#b9b4aa', -4, t + 6.5, -6); B(l, 30.4, .5, 9.6, '#6f7f8c', -4, t + 14.2, -10.3, .32); B(l, 30.4, .5, 9.6, '#6f7f8c', -4, t + 14.2, -1.7, -.32); for (let i = 0; i < 7; i++) B(l, .12, 12.5, .2, '#8f8a80', -18.5 + i * 4.8, t + 6.4, 3.05); B(l, 6, 7, .2, '#4a4f55', 2, t + 3.5, 3.05);
    for (let i = 0; i < 3; i++) { const sx = 16, sz = -14 + i * 9.5; Cl(l, 4, 4, 15, '#d3d5d8', sx, t + 11.5, sz, 16); l.push([new T.ConeGeometry(4, 2.6, 16), '#c2c5c9', sx, t + 20.3, sz]); l.push([new T.ConeGeometry(4, 3.2, 16).rotateX(PI), '#c2c5c9', sx, t + 2.4, sz]); for (const a of [-1, 1]) for (const b of [-1, 1]) Cl(l, .2, .2, 4, CZA, sx + a * 2.8, t + 2, sz + b * 2.8, 6); }
    torre(l, 4, t, t + 18, 12, 6, CZA, 5); B(l, 8, 6, 8, AM, 4, t + 21, 12); B(l, 6, 3, 6, '#6c6458', 4, t + 25.5, 12); Cl(l, 3.2, 3.2, 3.2, '#9fb3bf', -16, t + 12, 12, 14); torre(l, -16, t, t + 10.5, 12, 4, CZA, 4);
    for (const a of [-1, 1]) B(l, .3, 2.2, .3, '#6c7076', -22 + a * .1, t + 1.1, 18 + a * 6);
    const g = funde(l); poe(g, x, y, z, 0, z + 120, z - 120);
    /* correia transportadora: do britador até uma bancada lá dentro, com pernas */
    const zb = z + 4, xb = s * (XM - 10), yb = h(xb, zb) + 1, xa = x + 4 * (s > 0 ? 1 : 1) - s * 0, ya = y + t + 20, A = [x + 4, ya, z + 12], Bp = [xb, yb + 4, zb], lc = [], n = 6;
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, P = c => [A[0] + (Bp[0] - A[0]) * c, A[1] + (Bp[1] - A[1]) * c, A[2] + (Bp[2] - A[2]) * c], p0 = P(a), p1 = P(b); treliça(lc, p0, p1, 1.6, '#c0bdb5'); treliça(lc, [p0[0], p0[1] + 1.1, p0[2]], [p1[0], p1[1] + 1.1, p1[2]], .35, '#3a3d42'); if (i) { const gy = Math.max(h(p0[0], p0[2]), alt(p0[0], p0[2])); if (p0[1] - gy > 2) treliça(lc, [p0[0], gy - .5, p0[2]], [p0[0], p0[1], p0[2]], .45, CZA); } }
    const gc = funde(lc), mc = new T.Mesh(gc, met); mc.castShadow = !low; add(mc, Math.max(A[2], Bp[2]) + 120, Math.min(A[2], Bp[2]) - 120, 'mina');
  };
  usina(165, -620, 1); usina(-170, -1720, -1); usina(175, -2520, 1);

  /* ================= pilhas de estéril em degraus, fora da cava ================= */
  {
    const mT = window.Cross.mTerra = window.Cross.mTerra || guarda(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true, envMapIntensity: .5 }));
    const pilha = (x0, z0, r0, n) => { const p = plano(x0, z0, r0 * 1.6, 30); if (!p) return; const l = []; let y = 0, r = r0; for (let i = 0; i < n; i++) { const a = 5 + rn(0, 2), r2 = r - a * 1.25; l.push([new T.CylinderGeometry(r2, r, a, 14, 1), TERRA[i % TERRA.length], 0, y + a / 2, 0]); y += a; r = r2 - 3.5; l.push([new T.CylinderGeometry(r, r2, .25, 14, 1), TERRA[(i + 1) % TERRA.length], 0, y + .12, 0]); if (r < 6) break; }
      const g = funde(l); const c = g.attributes.color, P = g.attributes.position; for (let i = 0; i < c.count; i++) { const v = .92 + .16 * Math.sin(P.getX(i) * .31 + P.getZ(i) * .17); c.setXYZ(i, c.getX(i) * v, c.getY(i) * v, c.getZ(i) * v); } const m = new T.Mesh(g, mT); m.position.set(p.x, p.y0 - 1.5, p.z); m.rotation.y = rn(0, 6); m.receiveShadow = true; m.castShadow = !low; add(m, p.z + 200, p.z - 200, 'mina'); };
    pilha(-300, -380, 60, 4); pilha(290, -1180, 70, 5); pilha(-310, -2260, 64, 4); pilha(320, -1950, 50, 3); if (!low) pilha(-330, -980, 46, 3);
  }

  /* ================= linha de transmissão pela borda da direita ================= */
  {
    const tor = [], gT = funde((() => { const l = []; torre(l, 0, 0, 24, 0, 5, CZA, 1.6); B(l, 14, .4, .4, CZA, 0, 22, 0); B(l, 10, .4, .4, CZA, 0, 18, 0); for (const x of [-6.8, 6.8, -4.8, 4.8]) Cl(l, .12, .12, 1.3, '#d8d2c0', x, (Math.abs(x) > 6 ? 22 : 18) - .7, 0, 6); return l; })());
    const pts = []; for (let z = 120; z > -2900; z -= 165) { const x = 128 + 20 * Math.sin(z * .0015), y = alt(x, z); if (y < -57) continue; pts.push([x, y - .3, z]); tor.push({ x, y: y - .3, z, ry: Math.atan2(20 * .0015 * Math.cos(z * .0015), 1) }); }
    lote(gT, met, tor, 'mina', { passo: 500 });
    const lc = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; for (const [dx, dy] of [[-6.8, 21.3], [6.8, 21.3], [-4.8, 17.3], [4.8, 17.3]]) { const N = 4; for (let j = 0; j < N; j++) { const t0 = j / N, t1 = (j + 1) / N, sag = t => -4 * 4 * t * (1 - t) * .5, P = t => [a[0] + dx + (b[0] - a[0]) * t, a[1] + dy + (b[1] - a[1]) * t + sag(t), a[2] + (b[2] - a[2]) * t]; treliça(lc, P(t0), P(t1), .06, '#2d2f33'); } } }
    if (lc.length) { const m = new T.Mesh(funde(lc), met); add(m, 200, -3000, 'mina'); }
  }

  /* ================= árvores e mato no platô: eucaliptos em fileira perto da usina e do paddock, e árvores soltas ================= */
  if (V && V.poePlanta && V.uv) {
    const uv = V.uv, FOL = [['tree0', 'tree1'], ['tree1', 'tree0'], ['ilha0', 'ilha1']].filter(f => uv[f[0]] && uv[f[1]]), cor = (a = .72, b = 1.0) => { const c = rn(a, b); return [c * 1.05, c * .98, c * .72]; };
    if (FOL.length) {
      const arv = (x, z, a, tipo = 'lon') => { const y = chao(x, z); if (y < -57) return; const y2 = alt(x + 5, z); if (Math.abs(y2 - y) > 6) return; const f = FOL[rn(0, FOL.length) | 0]; V.poePlanta(tipo, x, y - .6, z, a * uv[f[0]][4] * 1.15, a, rn(0, PI), f[0], f[1], cor()); };
      /* quebra-vento de eucalipto: fileiras retas, como se planta em volta de mina */
      for (const [x0, z0, z1] of [[96, 70, -70], [-96, 70, -70], [210, -540, -720], [-215, -1640, -1820], [222, -2430, -2620]]) for (let z = z0; z > z1; z -= low ? 9 : 5.5) arv(x0 + Math.sign(x0) * rn(-1.5, 1.5), z + rn(-1, 1), rn(13, 19), 'fol');
      /* árvores soltas no platô, mais raras perto da borda */
      for (let z = 160; z > -2900; z -= low ? 26 : 13) for (let x = -560; x < 560; x += low ? 26 : 13) { if (Math.abs(x) < XM + 28) continue; const px = x + rn(-6, 6), pz = z + rn(-6, 6); if (rn() > .16 + .12 * Math.sin(px * .01 + pz * .007)) continue; arv(px, pz, rn(7, 14)); }
      for (let z = 150; z > -2900; z -= low ? 14 : 7) for (let x = -480; x < 480; x += low ? 14 : 7) { if (Math.abs(x) < XM + 10) continue; const px = x + rn(-3.5, 3.5), pz = z + rn(-3.5, 3.5); if (rn() > .30 + .22 * Math.sin(px * .013 - pz * .009)) continue; arv(px, pz, rn(1.8, 4.2)); }
      V.fecha();
    }
  }
};
