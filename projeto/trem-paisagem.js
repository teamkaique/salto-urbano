/* Trem Fora de Controle: a paisagem em fotos. Chão de grama, brita e terra fotografados, árvores e capim escaneados (Poly Haven, CC0, as mesmas
   imagens da Serra Abaixo) e morros cobertos de mata. As fotos chegam depois que a fase abre; até lá o chão fica na cor de cada foto e as árvores não aparecem. */
window.Trem.Paisagem = function (T, q) {
  const { M, low, guarda } = q, PI = Math.PI; let sem = 313; const rn = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + sem / 2147483647 * (b - a); };
  const url = n => window.arquivo ? window.arquivo(n) : n, abre = n => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url(n); });
  const mat = (n, cor, o = {}) => M[n] || (M[n] = new T.MeshStandardMaterial({ color: cor, roughness: 1, metalness: 0, ...o }));
  /* recortes do atlas de chão (4 x 2 fotos de 1024): 0 rocha, 1 cascalho, 2 terra, 3 grama, 4 folhas, 5 lama, 6 brita, 7 rocha com musgo */
  const CHAO = { trGramaF: [3, '#5e7034'], trBritaF: [6, '#7d7a74'], trTerraF: [2, '#7a6650'], trRochaF: [7, '#6f6c5e'], trCascF: [1, '#8c7f6c'], trMataF: [4, '#4a4a28'], trPedraF: [0, '#77736c'] };
  for (const [n, [, c]] of Object.entries(CHAO)) mat(n, c);
  M.trMontF = M.trMontF || new T.MeshStandardMaterial({ color: '#3f4a2c', roughness: 1, metalness: 0 });
  const mato = M.trMato || (M.trMato = new T.MeshStandardMaterial({ alphaTest: .5, side: T.FrontSide, roughness: 1, metalness: 0, color: '#9aa58c', visible: false }));
  const pronto = (async () => {
    const [ch, mt] = await Promise.all([abre('mt_chao.webp'), abre('mt_mato.webp')]);
    if (ch) for (const [n, [k]] of Object.entries(CHAO).concat([['trMontF', [4]]])) { const lado = low ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = lado; c.getContext('2d').drawImage(ch, (k % 4) * 1024, (k >> 2) * 1024, 1024, 1024, 0, 0, lado, lado); const t = guarda(new T.CanvasTexture(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = low ? 2 : 8; const m = M[n]; m.map = t; m.color.set('#ffffff'); m.needsUpdate = true; }
    if (mt) { const c = document.createElement('canvas'), lado = low ? 1024 : 2048; c.width = c.height = lado; const x = c.getContext('2d'); x.drawImage(mt, 0, 0, lado, lado); try { const d = x.getImageData(0, 0, lado, lado), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 140) { a[i] = 46; a[i + 1] = 58; a[i + 2] = 32; } x.putImageData(d, 0, 0); } catch (e) {} /* o fundo transparente vira verde-escuro: sem contorno claro nas folhas */
      const t = guarda(new T.CanvasTexture(c)); t.encoding = T.sRGBEncoding; t.anisotropy = low ? 2 : 4; mato.map = t; mato.visible = true; mato.needsUpdate = true; }
  })();
  /* atlas das plantas: [u0, v0, u1, v1, largura/altura] */
  const UV = { fir0: [0, .502, .248, .9883, .51], fir1: [.25, .502, .498, .9883, .51], fir2: [.5, .502, .748, .9883, .51], fir3: [.75, .502, .998, .9878, .511], tree0: [.0239, .1885, .2227, .499, .64], tree1: [.25, .1885, .4971, .4502, .944], ilha0: [.5, .1885, .7471, .3887, 1.234], ilha1: [.75, .1885, .9971, .395, 1.196], sear0: [.022, .002, .1631, .1855, .769], sear1: [.1982, .002, .3623, .1855, .894], grama0: [.375, .0957, .5195, .166, 2.056], grama1: [.5215, .0957, .666, .1641, 2.114], grama2: [.375, .0029, .5195, .0542, 2.819], grama3: [.5215, .0029, .666, .0894, 1.672], muda0: [.6782, .0957, .7402, .1855, .69], muda1: [.7612, .0957, .8228, .1851, .689] };
  const PIN = ['fir0', 'fir1', 'fir2', 'fir3'], FOL = ['tree0', 'tree1', 'ilha0', 'ilha1'], ARB = ['sear0', 'sear1', 'muda0', 'muda1'], CAP = ['grama0', 'grama1', 'grama2', 'grama3'];
  /* uma planta: duas folhas em cruz com a foto do atlas */
  function planta(J, nome, x, z, h, y = -.25) { const u = UV[nome], w = h * u[4], g = new T.BufferGeometry(), p = [], uv = [], nr = [], ix = [], a0 = rn(0, PI);
    for (let k = 0; k < 2; k++) { const a = a0 + k * PI / 2, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, o = p.length / 3; p.push(-c, 0, -s, c, 0, s, c, h, s, -c, h, -s); uv.push(u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]); for (let j = 0; j < 4; j++) nr.push(0, 1, 0); ix.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); } /* as duas faces desenhadas de verdade, com a normal para cima: nenhuma fica preta contra o sol */
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); J.put('trMato', g, x, y, z, { cast: false }); }
  const pega = l => l[(rn() * l.length) | 0];
  /* mata ao lado da linha num pedaço de TL metros: d = densidade (0 campo aberto, 1 mata fechada) */
  function margem(J, TL, d, x0 = 13.5) {
    const n = f => Math.round(f * (low ? .45 : 1));
    for (const e of [-1, 1]) {
      for (let i = 0; i < n(26); i++) planta(J, pega(CAP), e * rn(x0 - 1.2, x0 + 6), -rn(0, TL), rn(.5, 1.1)); /* capim rente: passa colado e mostra a velocidade */
      for (let i = 0; i < n(8 + 10 * d); i++) planta(J, pega(ARB), e * rn(x0 + 1, x0 + 12), -rn(0, TL), rn(1.4, 3.2));
      for (let i = 0; i < n(6 + 18 * d); i++) { const x = e * rn(x0 + 4, 48); planta(J, rn() < .45 ? pega(PIN) : pega(FOL), x, -rn(0, TL), rn(7, 15)); }
      for (let i = 0; i < n(10 + 26 * d); i++) { const x = e * rn(48, 150); planta(J, rn() < .6 ? pega(PIN) : pega(FOL), x, -rn(0, TL), rn(11, 21)); }
      if (!low) for (let i = 0; i < 10 + 22 * d; i++) planta(J, pega(PIN), e * rn(150, 300), -rn(0, TL), rn(15, 26));
    }
  }
  /* serras longe: um anel de relevo contínuo em volta de tudo, mata embaixo e rocha nas cristas, sem bordas nem cúpulas */
  function morros(alvo) { const NA = low ? 96 : 180, NR = low ? 14 : 26, R0 = 380, R1 = 2600, pos = [], uv = [], cor = [], ix = [], f1 = rn(0, 6), f2 = rn(0, 6), f3 = rn(0, 6), cm = new T.Color('#5d6b3c'), cr = new T.Color('#8a8578'), c = new T.Color();
    const alt = (a, r) => { const k = Math.min(1, Math.max(0, (r - R0) / 700)), sm = k * k * (3 - 2 * k), n = .55 + .25 * Math.sin(a * 3 + f1) + .14 * Math.sin(a * 7 + f2 + r * .0021) + .07 * Math.sin(a * 17 + f3 - r * .004) + .04 * Math.sin(a * 41 + r * .01); return sm * (40 + 330 * Math.max(.05, n) * (.6 + .4 * Math.min(1, r / 1500))); };
    for (let j = 0; j <= NR; j++) { const r = R0 + (R1 - R0) * Math.pow(j / NR, 1.6); for (let i = 0; i <= NA; i++) { const a = i / NA * PI * 2, h = alt(a, r), x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, h - 30, z); uv.push(x / 45, z / 45); const ra = Math.min(1, Math.max(0, (h - 150) / 160)); c.copy(cm).lerp(cr, ra * .85); const sh = .8 + .2 * Math.sin(a * 23 + r * .02); cor.push(c.r * sh, c.g * sh, c.b * sh); } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setIndex(ix); g.computeVertexNormals(); guarda(g);
    M.trMontF.vertexColors = true; M.trMontF.color.set('#ffffff'); const o = new T.Mesh(g, M.trMontF); o.receiveShadow = false; alvo.add(o); }
  /* rochedo: bloco de pedra irregular com a foto de rocha, para os paredões do cânion e o fundo do vale */
  function rocha(J, x, y, z, w, h, d, mat = 'trRochaF') { const g = new T.IcosahedronGeometry(1, low ? 2 : 3), p = g.attributes.position, f = [rn(0, 6), rn(0, 6), rn(0, 6)], uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { let a = p.getX(i), b = p.getY(i), c = p.getZ(i); const n = 1 + .18 * Math.sin(a * 3.1 + f[0]) * Math.cos(c * 2.7 + f[1]) + .1 * Math.sin(b * 5.3 + f[2]) + .05 * Math.sin((a + c) * 9); a *= w * n; b *= h * (b > 0 ? n : 1); c *= d * n; p.setXYZ(i, a, b, c); uv[i * 2] = (a + c) / 9; uv[i * 2 + 1] = b / 9; }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeVertexNormals(); J.put(mat, g, x, y, z, { cast: false }); }
  return { planta, margem, morros, rocha, pronto, PIN, FOL, ARB, CAP, pega, rn };
};
