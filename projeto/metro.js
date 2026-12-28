/* Último Metrô: fuga por três linhas de trem com um guarda atrás. A corrida é automática; a pessoa troca de linha, pula e desliza.
   Trens parados bloqueiam a linha (ou viram caminho, quando têm rampa) e outros vêm de frente em alta velocidade.
   A posição de um trem que vem depende só de onde a pessoa está, então o encontro é sempre no mesmo ponto, e quem reage a tempo sempre passa. */
window.Metro = function (T, q) {
  const { M, box, cyl, put, city, L, addBox, pt, D } = q, PI = Math.PI, X = [-3.4, 0, 3.4], W2 = 6.7, HT = 3.12, VG = 13, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
  let sem = 17; const rn = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + sem / 2147483647 * (b - a); };
  const novo = (n, f) => { if (!M[n]) { M[n] = f(); if (city.compart) city.compart.add(M[n]); } }, liso = (n, cor, r = .7, m = 0, o = {}) => novo(n, () => new T.MeshStandardMaterial({ color: city.C(cor), roughness: r, metalness: m, ...o })), doc = typeof document !== 'undefined';
  liso('trA', '#c8502a', .38, .3); liso('trB', '#1f7f86', .38, .3); liso('trC', '#d8a92c', .38, .3); liso('trCinza', '#b9bfc4', .34, .55); liso('trEsc', '#262b30', .5, .4); liso('trVid', '#10202b', .08, .6); liso('tetoTr', '#7d858b', .62, .4); novo('trLuz', () => new T.MeshStandardMaterial({ color: 0xfff2d0, emissive: city.C('#ffe2a0'), emissiveIntensity: 3.2 })); novo('trJan', () => new T.MeshStandardMaterial({ color: 0xffe6b0, emissive: city.C('#ffcf86'), emissiveIntensity: 1.1, roughness: .3 })); novo('trVerm', () => new T.MeshStandardMaterial({ color: city.C('#ff2a18'), emissive: city.C('#ff2010'), emissiveIntensity: 2.6 })); novo('trVerde', () => new T.MeshStandardMaterial({ color: city.C('#2fe07a'), emissive: city.C('#1fd068'), emissiveIntensity: 1.8 })); liso('azul', '#e6e1d4', .35, .05); liso('faixaT', '#1f7f86', .4, .05); liso('concT', '#8b8d8c', .92);
  novo('dorm', () => { if (!doc) return M.dark; const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#5d5852'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = 60 + Math.random() * 90 | 0; g.fillStyle = `rgba(${v + 8},${v + 3},${v - 4},.75)`; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3); } for (const y of [18, 146]) { g.fillStyle = '#4b3a2c'; g.fillRect(10, y, 236, 54); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(10, y + 46, 236, 10); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '20,12,6' : '120,96,70'},.22)`; g.fillRect(10, y + Math.random() * 52, 236, 1.4); } } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return new T.MeshStandardMaterial({ map: t, roughness: .95 }); });
  const placa = (n, txt, cor = '#1f7f86') => novo(n, () => { if (!doc) return M.dark; const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#fff'; g.fillRect(0, 138, 1024, 8); g.font = '700 92px "Barlow Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 512, 76); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return new T.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 }); });
  const NV = [[8.9, 11.6], [9.9, 13.2], [10.8, 14.6]][D]; L.linhas = { x: X, v: z => mix(NV[0], NV[1], clamp(z / (L.fimZ || -1200), 0, 1)), vindos: [], y: 0,
    /* quem vem de frente espera parado, de farol aceso, logo antes do próximo bloqueio da linha, e só então arranca: nunca atravessa outro trem */
    monta() { for (const V of L.linhas.vindos) { let z = -1e9; for (const b of L.boxes) if (b.minx < V.x + 1.2 && b.maxx > V.x - 1.2 && b.maxy > V.y + .5 && b.miny < V.y + 3 && b.maxz < V.z + 1 && b.maxz > z && b.maxz - b.minz < 90) z = b.maxz; V.livre = V.z - z; V.ini = z + V.len + 1.2; } for (const r of L.roofs) r.semMirante = true; } };
  let C = null; const zAt = m => C.z0 - m;
  /* leito, trilhos e o terceiro trilho; tudo o que se pisa fica no mesmo nível */
  function leito(len, tipo) {
    const x = q.x, y = q.y, z = q.z, zc = z - len / 2; L.linhas.y = y; addBox(x - W2 - .6, y - 1.5, z - len, x + W2 + .6, y, z, null, { surf: 'terra', grab: false }); put(M.concT, box(W2 * 2 + 1, .5, len, 4), x, y - .27, zc, { cast: false });
    for (const u of X) { const g = new T.PlaneGeometry(2.9, len), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / 1.3); put(M.dorm, g, x + u, y + .012, zc, { rx: -PI / 2, cast: false }); for (const e of [-1, 1]) { put(M.steel, box(.07, .13, len), x + u + e * .72, y + .07, zc, { cast: false }); } }
    C = q.cur = { x, y, z0: z, z1: z - len, w: 12, len, semMirante: true, tipo }; L.roofs.push(C); pt(x, y, z - 1.4); pt(x, y, z - len + .9); q.z = z - len; q.B.fimPrep();
  }
  const parede = (e, h = 6.8) => addBox(C.x + e * (W2 + .3) - .3, C.y, C.z1, C.x + e * (W2 + .3) + .3, C.y + h, C.z0, null, { grab: false });
  /* vagão: y é o leito. Serve para os parados (put) e para os que vêm (malhas próprias) */
  function vagao(add, x, y, z, cor, frente = 0, aceso = false) { const vid = aceso ? M.trJan : M.trVid;
    add(cor, box(2.62, .86, VG - .7), x, y + 1.06, z); add(M.trCinza, box(2.6, .5, VG - .7), x, y + 2.62, z); add(vid, box(2.56, .82, VG - .8), x, y + 1.98, z); add(M.tetoTr, box(2.5, .2, VG - .6), x, y + 2.98, z); add(M.trEsc, box(2.3, .42, VG - 1.4), x, y + .44, z);
    for (const e of [-1, 1]) { for (const k of [-4.2, 0, 4.2]) { add(M.trCinza, box(.05, 1.9, 1.5), x + e * 1.31, y + 1.62, z + k); add(M.trVid, box(.06, .74, .5), x + e * 1.325, y + 1.98, z + k - .33); add(M.trVid, box(.06, .74, .5), x + e * 1.325, y + 1.98, z + k + .33); } for (const k of [-2.1, 2.1]) add(M.trCinza, box(.05, .84, .16), x + e * 1.3, y + 1.98, z + k); }
    for (const k of [-4.4, 4.4]) { add(M.trEsc, box(2.0, .5, 2.2), x, y + .36, z + k); for (const e of [-1, 1]) for (const d of [-.7, .7]) add(M.steel, new T.CylinderGeometry(.36, .36, .14, 12).rotateZ(PI / 2), x + e * .74, y + .4, z + k + d); } for (const k of [-3.2, 3.2]) add(M.trEsc, box(1.5, .1, 2.2), x, y + 3.09, z + k);
    if (frente) { const zf = z + frente * (VG / 2 - .28); add(cor, box(2.62, 1.3, .3), x, y + 1.1, zf); add(M.trVid, box(2.3, 1.0, .12), x, y + 2.22, zf + frente * .11); add(M.trCinza, box(2.62, .42, .3), x, y + 2.86, zf); add(M.trEsc, box(2.2, .4, .5), x, y + .42, zf + frente * .1); for (const e of [-1, 1]) add(M.trLuz, new T.CylinderGeometry(.15, .15, .08, 12).rotateX(PI / 2), x + e * .92, y + 1.2, zf + frente * .18); add(M.trLuz, box(.7, .16, .05), x, y + 2.86, zf + frente * .17); }
  }
  const TINTA = ['trA', 'trB', 'trC']; let nTr = 0; const arte = (m, g, x, y, z) => put(M[m] || m, g, x, y, z, { cast: g.type === 'BoxGeometry' && m === M.trCinza });
  const B = {
    fase(n) { L.regioes.push({ z: q.z, n }); return q.B; },
    /* ---------- cenários ---------- */
    patio(len) { leito(len, 'patio'); const { x, y, z0 } = C, zc = z0 - len / 2; for (const e of [-1, 1]) { parede(e, 5); put(M.concT, box(.5, 1.1, len, 3), x + e * (W2 + .25), y + .55, zc); for (let k = 1.5; k < len; k += 3) put(M.steel, cyl(.04, 2.6, 6), x + e * (W2 + .25), y + 2.3, z0 - k, { cast: false }); for (const h of [1.7, 2.6, 3.5]) put(M.steel, box(.04, .04, len), x + e * (W2 + .25), y + h, zc, { cast: false }); }
      for (let k = 12; k < len; k += 26) B.portal(k); return q.B; },
    portal(m) { const z = zAt(m), { x, y } = C; for (const e of [-1, 1]) put(M.trEsc, box(.28, 6.6, .28), x + e * (W2 - .15), y + 3.3, z); put(M.trEsc, box(W2 * 2, .3, .3), x, y + 6.5, z); put(M.trEsc, box(W2 * 2, .14, .14), x, y + 5.7, z, { cast: false }); for (const u of X) put(M.dark, cyl(.02, 1, 5), x + u, y + 6, z, { cast: false }); return q.B; },
    tunel(len) { leito(len, 'tunel'); const { x, y, z0 } = C, zc = z0 - len / 2, H = 7; addBox(x - W2 - .6, y + H, C.z1, x + W2 + .6, y + H + .6, z0, null, { grab: false }); put(M.concT, box(W2 * 2 + 1.6, .8, len, 4), x, y + H + .4, zc); for (const e of [-1, 1]) { parede(e, H); put(M.concT, box(.6, H, len, 4), x + e * (W2 + .3), y + H / 2, zc); put(M.concT, box(1.5, .3, len, 4), x + e * (W2 - .4), y + H - .55, zc, { rz: -e * .7, cast: false }); for (const h of [1.5, 1.8, 2.1]) put(M.trEsc, box(.08, .09, len), x + e * (W2 - .06), y + h, zc, { cast: false }); }
      for (let k = 4; k < len; k += 8) for (const e of [-1, 1]) { put(M.concT, box(.34, H, .7, 2), x + e * (W2 - .1), y + H / 2, z0 - k, { cast: false }); put(M.lamp, box(.1, .16, 1.7), x + e * (W2 - .18), y + 3.7, z0 - k - 4, { cast: false }); if (city.wallLamp && (k / 8 | 0) % 3 === (e > 0 ? 0 : 1)) city.wallLamp(x + e * (W2 - .2), y + 3.7, z0 - k - 4, e); } return q.B; },
    boca(txt) { const { x, y, z0 } = C, z = z0 + .1; for (const e of [-1, 1]) put(M.concT, box(3, 11, 1.4, 4), x + e * (W2 + 1.8), y + 5.5, z); put(M.concT, box(W2 * 2 + 6.6, 4, 1.4, 4), x, y + 9, z); placa('pl' + txt, txt); put(M['pl' + txt], new T.PlaneGeometry(9, 1.4), x, y + 8.6, z + .72, { cast: false }); return q.B; },
    estacao(len, nome) { leito(len, 'estacao'); const { x, y, z0 } = C, zc = z0 - len / 2, H = 7.6, hp = 1.15; addBox(x - 13, y + H, C.z1, x + 13, y + H + .5, z0, null, { grab: false }); put(M.concT, box(26, .5, len, 5), x, y + H + .25, zc); placa('es' + nome, nome); const pp = M['es' + nome];
      for (const e of [-1, 1]) { parede(e, 6); put(M.azul, box(6.4, hp, len, 3), x + e * (W2 + 3.1), y + hp / 2, zc, { cast: false }); put(M.trC, box(.36, .04, len), x + e * (W2 + .3), y + hp + .02, zc, { cast: false }); put(M.azul, box(.3, H - hp, len, 4), x + e * (W2 + 6.2), y + (H + hp) / 2, zc, { cast: false }); put(M.faixaT, box(.34, .5, len), x + e * (W2 + 6.16), y + 3.2, zc, { cast: false });
        for (let k = 5; k < len; k += 10) { put(M.azul, new T.CylinderGeometry(.34, .34, H - hp, 14), x + e * (W2 + 2.2), y + (H + hp) / 2, z0 - k); put(M.lamp, box(3.4, .08, .3), x + e * (W2 + 2.6), y + H - .12, z0 - k - 5, { cast: false }); if (pp && (k - 5) % 20 === 0) { put(M.trEsc, box(4.6, .8, .1), x + e * (W2 + 2.6), y + H - 1.5, z0 - k - 2, { cast: false }); put(pp, new T.PlaneGeometry(4.5, .7), x + e * (W2 + 2.6), y + H - 1.5, z0 - k - 1.94, { cast: false }); } if (city.wallLamp && k % 20 === 5) city.wallLamp(x + e * (W2 + 5.9), y + 4.6, z0 - k - 5, e); }
        for (let k = 3; k < len - 2; k += 4.6) if (rn() < .62) L.lugares.push({ x: x + e * (W2 + rn(2.9, 5)), y: y + hp, z: z0 - k, ry: -e * PI / 2 }); }
      for (let k = 6; k < len; k += 12) put(M.lamp, box(.5, .08, 3), x, y + H - .1, z0 - k, { cast: false }); return q.B; },
    ponte(len) { leito(len, 'ponte'); const { x, y, z0 } = C, zc = z0 - len / 2; for (const e of [-1, 1]) { parede(e, 5); for (const h of [.6, 4.6]) put(M.trB, box(.36, .5, len), x + e * (W2 + .2), y + h, zc); for (let k = 0; k <= len; k += 5) put(M.trB, box(.3, 4.4, .3), x + e * (W2 + .2), y + 2.5, z0 - Math.min(k, len - .2)); for (let k = 2.5; k < len; k += 5) put(M.trB, box(.2, 6, .2), x + e * (W2 + .2), y + 2.6, z0 - k, { rx: (k / 5 | 0) % 2 ? .88 : -.88, cast: false }); } for (let k = 5; k < len; k += 15) put(M.trB, box(W2 * 2 + .6, .34, .34), x, y + 6.6, z0 - k), [-1, 1].forEach(e => put(M.trB, box(.3, 2.2, .3), x + e * (W2 + .2), y + 5.6, z0 - k, { cast: false })); return q.B; },
    /* ---------- na linha ---------- f: 0 esquerda, 1 meio, 2 direita; m: metros desde o começo do trecho */
    barreira(m, ...fs) { for (const f of fs) { const x = C.x + X[f], y = C.y, z = zAt(m); addBox(x - 1.3, y, z - .12, x + 1.3, y + .95, z + .12, null, { surf: 'madeira' }); put(M.hazard, box(2.6, .3, .1, 1), x, y + .82, z); put(M.branco || M.azul, box(2.6, .22, .08), x, y + .46, z); for (const e of [-1, 1]) { put(M.trEsc, box(.1, .95, .5), x + e * 1.16, y + .47, z); } put(M.trVerm, box(.12, .12, .12), x, y + 1.02, z, { cast: false }); } return q.B; },
    cancela(m, ...fs) { for (const f of fs) { const x = C.x + X[f], y = C.y, z = zAt(m); addBox(x - 1.35, y + 1.12, z - .14, x + 1.35, y + 3.0, z + .14, null, { grab: false, surf: 'metal' }); put(M.trEsc, box(2.7, 1.5, .16), x, y + 2.2, z); put(M.hazard, box(2.7, .34, .2, 1), x, y + 1.32, z); for (const e of [-1, 1]) put(M.trEsc, box(.12, 3.1, .14), x + e * 1.38, y + 1.55, z); for (const e of [-.6, 0, .6]) put(M.trC, box(.3, .3, .04), x + e, y + 2.4, z + .1, { rz: PI / 4, cast: false }); } return q.B; },
    /* trem parado: n vagões; com rampa, o teto vira caminho */
    trem(m, f, n = 1, o = {}) { const x = C.x + X[f], y = C.y, z = zAt(m), len = n * VG - .3, cor = M[TINTA[nTr++ % 3]], b = addBox(x - 1.33, y, z - len, x + 1.33, y + HT, z, null, { grab: false, surf: 'metal' }); b.trem = b.vaz = true; for (let i = 0; i < n; i++) { vagao(arte, x, y, z - i * VG - VG / 2 + .15, cor, i === 0 ? 1 : i === n - 1 ? -1 : 0); if (i) put(M.trEsc, box(2.2, 2.4, .9), x, y + 1.7, z - i * VG + .15, { cast: false }), put(M.tetoTr, box(2.4, .1, .9), x, y + HT - .05, z - i * VG + .15, { cast: false }); }
      if (o.rampa) { const R = 6.2, r = addBox(x - 1.25, y, z, x + 1.25, y + HT, z + R, null, { grab: false, surf: 'metal' }); r.sl = { ax: 'z', a: y + HT, b: y }; r.vaz = r.trem = true; const S = Math.hypot(R, HT), a = Math.atan(HT / R); put(M.crate, box(2.5, .12, S, 1.6), x, y + HT / 2 - .05, z + R / 2, { rx: a }); for (const e of [-1, 1]) put(M.hazard, box(.12, .16, S), x + e * 1.2, y + HT / 2 + .02, z + R / 2, { rx: a, cast: false }); for (const k of [.35, .7]) put(M.trEsc, box(2.2, HT * k, .14), x, y + HT * k / 2, z + R * (1 - k), { cast: false }); }
      if (o.moedas) for (let i = 0; i < o.moedas; i++) q.B.coin(x, y + HT + 1, z - 2 - i * (len - 4) / Math.max(1, o.moedas - 1)); return q.B; },
    /* trem que vem de frente: cruza com a pessoa no metro m */
    vindo(m, f, o = {}) { const zc = zAt(m), x = C.x + X[f], y = C.y, u = (o.u || 1.5) + [0, .1, .2][D], n = o.n || 3, len = n * VG, V = { ini: -1e9, frente: pz => Math.max(V.ini, zc - (pz - zc) * u),  z: zc, x, y, f, u, n, len, cor: TINTA[nTr++ % 3] }; L.linhas.vindos.push(V);
      const a = q.trap('trem', zc, 200, (t, p) => !!p && V.frente(p.z) - len < p.z + 2 && V.frente(p.z) > p.z - 60, (t, p) => { const zf = V.frente(p.z); return [x - 1.3, y, zf - len, x + 1.3, y + HT - .1, zf]; }, {}); a.vindo = V; if (city.em) { V.k = 'tv' + (L.linhas.vindos.length - 1); city.em(V.k); for (let i = 0; i < n; i++) { vagao(arte, x, y, zc - i * VG - VG / 2, M[V.cor], i === 0 ? 1 : 0, true); if (i) put(M.trEsc, box(2.2, 2.4, .9), x, y + 1.7, zc - i * VG, { cast: false }); } city.em(''); } return q.B; },
    /* pórtico de sinais: vermelho na linha por onde vem trem */
    sinal(m, ...vivas) { const z = zAt(m), { x, y } = C, h = C.tipo === 'tunel' ? 5.2 : 5.6; put(M.trEsc, box(W2 * 2, .26, .26), x, y + h, z, { cast: false }); X.forEach((u, i) => { put(M.trEsc, box(.6, 1.1, .2), x + u, y + h - .7, z, { cast: false }); put(vivas.includes(i) ? M.trVerm : M.trEsc, new T.CylinderGeometry(.17, .17, .06, 14).rotateX(PI / 2), x + u, y + h - .44, z + .12, { cast: false }); put(vivas.includes(i) ? M.trEsc : M.trVerde, new T.CylinderGeometry(.17, .17, .06, 14).rotateX(PI / 2), x + u, y + h - .96, z + .12, { cast: false }); }); return q.B; },
    linha(m0, m1, f, n, h = 1) { for (let i = 0; i < n; i++) q.B.coin(C.x + X[f], C.y + h, zAt(mix(m0, m1, n > 1 ? i / (n - 1) : 0))); return q.B; },
    salto(m, f, n = 3) { for (let i = 0; i < n; i++) q.B.coin(C.x + X[f], C.y + 1.5 + .9 * Math.sin(PI * (i + .5) / n), zAt(m - 2.4 + i * 4.8 / (n - 1))); return q.B; },
    passe(m, f, nome, h = 0, dif = 2) { return q.B.ficha(C.x + X[f], C.y + h, zAt(m), nome, false, dif); },
    posto(m) { q.B.cp(m / C.len); const c = L.cps[L.cps.length - 1]; if (c && Math.abs(c.z - zAt(m)) < .1) c.x = C.x; return q.B; },
    chegada(m) { q.B.finish(m / C.len); return q.B; },
    dica3(t) { q.dica(t); return q.B; }, nivel: D,
  };
  window.Metro.vagao = vagao; window.Metro.medidas = { VG, HT }; return B;
};

window.Metro.FASE = { name: 'Último Metrô', lema: 'Três linhas e um guarda atrás', hab: 'Troque de linha, pule e deslize: os trens vêm de frente', time: 165, hour: 16.9, dia: .012, fach: [1, 4, 0], ceu: 'limpo', semente: 83, livre: true, trilhos: true, build: B => {
  const D = B.nivel, dif = (n, f) => { if (D >= n) f(); return B; };
  /* cada linha "viva" fica sem nada parado por uns 90 metros depois do cruzamento: é de lá que o trem vem, já em velocidade */
  /* ---- 1. pátio de manobras: aprender os quatro gestos ---- */
  B.fase('Pátio de manobras').patio(118).dica3('linhas').linha(14, 24, 1, 4).trem(30, 1, 1).linha(28, 42, 0, 4).barreira(54, 0).trem(50, 2, 2).salto(54, 0).linha(62, 72, 1, 4).cancela(80, 1).trem(76, 0, 2).linha(86, 98, 1, 4).barreira(102, 1).salto(102, 1).cancela(102, 2).barreira(114, 0);
  B.patio(124).posto(4).sinal(6, 2).trem(18, 0, 3, { rampa: true, moedas: 8 }).vindo(34, 2).barreira(26, 1).linha(30, 50, 1, 5).cancela(56, 1).passe(52, 0, 'Teto do vagão', 3.12).vindo(80, 2).barreira(74, 0).linha(64, 78, 1, 4).trem(84, 1, 2).linha(84, 96, 0, 3).barreira(100, 0).salto(100, 0).linha(110, 120, 0, 3);
  /* ---- 2. túnel: sempre há uma linha com trem vindo ---- */
  B.fase('Túnel da Linha 3').tunel(132).boca('LINHA 3').posto(5).sinal(4, 0).vindo(38, 0).linha(16, 34, 1, 4).barreira(40, 1).salto(40, 1).cancela(56, 1).linha(44, 58, 2, 3).trem(66, 1, 2, { rampa: true, moedas: 6 }).barreira(74, 2).vindo(84, 0, { n: 2 }).linha(80, 92, 2, 4).trem(100, 2, 1).linha(98, 112, 1, 4).barreira(118, 1).salto(118, 1);
  dif(1, () => B.barreira(26, 2).cancela(90, 2).barreira(16, 0, 1).cancela(16, 2)); dif(2, () => B.barreira(106, 1));
  B.tunel(128).posto(6).sinal(5, 1).linha(12, 30, 2, 5).vindo(40, 1).barreira(34, 2).salto(34, 2).trem(50, 2, 2, { rampa: true, moedas: 6 }).barreira(56, 0).salto(56, 0).cancela(72, 0).vindo(84, 1, { n: 2 }).linha(74, 88, 0, 4).trem(94, 0, 2).linha(90, 104, 2, 4).cancela(112, 2);
  dif(1, () => B.barreira(28, 0).barreira(92, 2).cancela(18, 2)); dif(2, () => B.barreira(84, 0));
  /* ---- 3. estação: gente na plataforma olhando ---- */
  B.fase('Estação Mirante').estacao(120, 'ESTAÇÃO MIRANTE').posto(4).trem(14, 2, 2).linha(12, 32, 0, 5).cancela(26, 0).trem(48, 0, 3, { rampa: true, moedas: 7 }).linha(44, 58, 1, 4).trem(60, 2, 2).barreira(66, 1).salto(66, 1).cancela(82, 1).passe(80, 0, 'Teto da estação', 3.12, 3).barreira(100, 0, 1).salto(100, 1).linha(106, 118, 1, 4);
  dif(1, () => B.cancela(100, 2).barreira(32, 1).cancela(114, 0).barreira(114, 2)); dif(2, () => B.cancela(50, 1).barreira(114, 1));
  /* ---- 4. o trecho mais rápido: duas linhas vivas ---- */
  B.fase('Linha expressa').tunel(136).boca('EXPRESSO').posto(5).sinal(4, 0, 2).linha(12, 28, 1, 4).vindo(34, 0).barreira(36, 1).salto(36, 1).vindo(54, 2).cancela(56, 1).linha(62, 70, 1, 3).trem(76, 1, 1).linha(74, 88, 0, 4).vindo(74, 0, { n: 2 }).vindo(101, 2, { n: 2 }).barreira(104, 1).salto(104, 1).vindo(118, 0, { n: 2 }).linha(108, 130, 1, 5).cancela(124, 1);
  B.tunel(126).posto(6).sinal(5, 1).linha(14, 30, 2, 4).vindo(42, 1, { n: 4 }).trem(44, 2, 3, { rampa: true, moedas: 8 }).passe(66, 2, 'Por cima do expresso', 3.12, 3).linha(30, 46, 0, 4).barreira(74, 0).salto(74, 0).vindo(88, 1, { n: 2 }).cancela(92, 0).linha(96, 110, 0, 4).barreira(100, 2).barreira(114, 0).cancela(116, 2).vindo(120, 1, { n: 2 });
  dif(1, () => B.cancela(26, 2).barreira(22, 0)); dif(2, () => B.barreira(56, 0));
  /* ---- 5. ponte: tudo junto, até a plataforma final ---- */
  B.fase('Ponte do Mirante').ponte(136).posto(5).sinal(4, 2).linha(14, 26, 0, 4).vindo(36, 2, { n: 4 }).barreira(28, 0).salto(28, 0).cancela(44, 0).trem(50, 1, 2, { rampa: true, moedas: 6 }).trem(66, 0, 1).vindo(76, 2).linha(84, 96, 0, 4).barreira(98, 0).cancela(94, 1).linha(100, 112, 1, 4).vindo(114, 2, { n: 2 }).trem(116, 0, 1).barreira(118, 1).salto(118, 1);
  dif(1, () => B.cancela(130, 1).barreira(12, 0));
  B.ponte(96).posto(4).sinal(3, 0, 2).vindo(24, 2, { n: 1 }).linha(10, 30, 1, 5).barreira(20, 1).vindo(40, 0).cancela(36, 1).linha(42, 54, 1, 4).trem(60, 1, 1).linha(56, 70, 2, 4).barreira(74, 2).salto(74, 2).cancela(86, 1, 2).vindo(80, 0, { n: 2 });
  dif(1, () => B.barreira(50, 1));
  B.fase('Terminal').estacao(84, 'TERMINAL NORTE').linha(8, 46, 1, 8).trem(16, 2, 3).trem(66, 0, 1).chegada(56);
} };

/* As regras da corrida, sem nada de desenho: linha atual, tropeços e a distância do guarda. O primeiro tropeço traz o guarda para perto; outro logo depois, e ele agarra. */
window.Metro.Linhas = function ({ W, P, L, D, avisa = () => {} }) {
  const X = L.linhas.x, PERTO = [3.6, 5, 6.4][D]; let i = 1, ant = 1, tT = 9, rT = 0, perto = 0, pego = null;
  const troca = d => { const n = Math.max(0, Math.min(X.length - 1, i + d)); if (n === i || tT < .11) return; ant = i; i = n; tT = 0; W.trilho.x = X[i]; avisa('troca', d); };
  const tropeca = q => { if (rT > 0 || pego) return; rT = .45; if (perto > 0) { pego = 'guarda'; return; } perto = PERTO; P.stumbleT = .6; avisa('tropeco', q); };
  return {
    get faixa() { return i; }, get perto() { return perto; }, get pego() { return pego; }, foto: () => [i, ant, tT, rT, perto, pego], volta(s) { [i, ant, tT, rT, perto, pego] = s; W.trilho.x = X[i]; },
    reset(p) { i = 0; X.forEach((x, k) => { if (Math.abs(x - p.x) < Math.abs(X[i] - p.x)) i = k; }); ant = i; tT = 9; rT = perto = 0; pego = null; W.trilho = { x: X[i], v: L.linhas.v(p.z) }; },
    passo(dt, I, c) { tT += dt; if (rT > 0) rT -= dt; if (perto > 0) perto -= dt; if (c.l) troca(-1); if (c.r) troca(1); W.trilho.v = L.linhas.v(P.p.z); I.x = 0; I.z = -1; I.jump = !!c.j; I.slide = !!c.s; I.hold = true; I.slideHold = false; I.walk = I.re = I.flip = I.eq = I.eqP = I.gancho = I.atq = I.forte = I.def = false; I.sprint = true; },
    evento(id, d) {
      if (id === 'raspao') { if (rT > 0) return; if (tT < .8) { i = ant; W.trilho.x = X[i]; } tropeca('lado'); }
      else if (id === 'vault') { if (!d.pulou) tropeca('barreira'); }
      else if (id === 'batida') { const rel = d.b.maxy - P.p.y; if (rel <= 1.25 && !d.b.sl) { P.p.y = d.b.maxy + .02; P.v.z = -W.trilho.v * .6; tropeca('barreira'); } else if (!pego) pego = 'batida'; }
    },
    soltar() { W.trilho = null; },
  };
};

/* O que se vê: os trens que vêm (cada um numa camada, só acordada quando está por perto), os faróis e o guarda.
   O guarda não tem inteligência própria: repete a corrida gravada da pessoa com um pequeno atraso, então pula, desliza e sobe nos trens exatamente por onde ela passou. */
window.Metro.Vista = function (T, g) {
  const { scene, world, city, L, som, cam, calmo, low, Corredor, P } = g, C = city.camadas(), VS = L.linhas.vindos.map(v => ({ v, o: C[v.k], s: 0 })).filter(q => q.o); for (const q of VS) { q.o.matrixAutoUpdate = false; q.o.visible = false; }
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,232,1)'); gr.addColorStop(.18, 'rgba(255,232,180,.6)'); gr.addColorStop(1, 'rgba(255,210,140,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })(), mF = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), luzes = Array.from({ length: 6 }, () => { const s = new T.Sprite(mF); s.visible = false; world.add(s); return s; });
  const sol = new T.HemisphereLight(0xffe9c8, 0x54504a, .2), claro = { patio: .25, ponte: .25, tunel: .8, estacao: 1.05 }; world.add(sol); const G = Metro.Vista.guarda ||= (() => { const c = Corredor(T, scene, city, { boneco: true }); c.root.visible = false; city.sonda.oculta.push(c.root); const o = { c, ok: false }; c.vestir('04').then(() => c.trajar('guarda_soco', ['#23303d', '#1a1d22'])).then(() => { o.ok = true; }).catch(() => {}); return o; })();
  let atraso = 1.5, desde = 0, extra = 0, dist = 18, passo = 0; const pos = {};
  return {
    get dist() { return dist; }, reset() { atraso = 1.0; desde = -1; for (const q of VS) q.s = q.v.z > P.p.z - 3 ? 2 : 0; extra = 0; },
    desenha(dt, e) {
      { const r = L.roofs.find(r => P.p.z - 8 <= r.z0 && P.p.z - 8 > r.z1), a = claro[r && r.tipo] ?? .25; sol.intensity += (a - sol.intensity) * Math.min(1, dt * 2.5); }
      const pz = P.p.z, v = L.linhas.v(pz); if (e.morre) extra += dt * v * 1.5; else extra = 0; let nL = 0;
      for (const q of VS) {
        const V = q.v, s = pz - V.z, zf = V.frente(pz) + extra, vis = s < 150 && zf - V.len < cam_z() + 6; q.o.visible = vis; if (!vis) continue; const bal = zf > V.ini + 1 ? Math.sin(zf * 1.9) * .012 : 0; q.o.matrix.makeTranslation(bal, Math.abs(bal) * .6, zf - V.z); q.o.matrixWorldNeedsUpdate = true;
        if (zf > pz - 210 && zf < pz + 1) for (const a of [-.92, .92]) if (nL < luzes.length) { const l = luzes[nL++], d = pz - zf, k = 1.1 + Math.min(3.2, d * .035); l.visible = true; l.position.set(V.x + a, V.y + 1.2, zf + .35); l.scale.set(k, k, 1); }
        if (e.vivo && !e.rep) { const lado = Math.max(-1, Math.min(1, (V.x - P.p.x) / 4)); if (q.s < 1 && s < v * 2.3 && s > 0) { q.s = 1; som.buzina(1, lado * .6); } if (q.s < 2 && s < v * .8) { q.s = 2; som.passaTrem(.8, lado * .9); if (!calmo) cam.shake = Math.max(cam.shake, .14); } }
      }
      for (let i = nL; i < luzes.length; i++) luzes[i].visible = false;
      /* guarda */
      const f = e.fita, on = G.ok && f && f.n > 12 && !e.rep; if (desde < 0) desde = e.tR; const alvo = e.pego ? .12 : e.perto > .8 ? .36 : e.perto > 0 ? .7 : 1.5; atraso += (alvo - atraso) * Math.min(1, dt * (alvo < atraso ? 5 : .8)); dist = Math.max(1, atraso * v); G.c.root.visible = false; if (!on || !(e.vivo || e.morre)) return;
      const t = e.tR - atraso; if (t < desde || t > f.dur) return; const [a, b, u] = f.em(t); f.pos(t, pos); if (pos.z < pz || pos.z > pz + 34) return; G.c.root.visible = true; G.c.posarFita(f.dados, a, b, u);
      if (e.vivo && atraso < .8 && (passo -= dt) < 0) { passo = .27; som.toca('passo', .22, .8, 0, 1500, .1); }
    },
    soltar() { mF.dispose(); tex.dispose(); G.c.root.visible = false; },
  }; function cam_z() { return g.camera ? g.camera.position.z : P.p.z + 8; }
};
