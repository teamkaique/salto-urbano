/* Cratera GP: o que existe em cima do relevo. Checkpoints, moedas, desvios e o relógio de tudo o que desaba na mina.
   Cada desastre começa quando a pessoa passa por um ponto da pista (gat) e segue um tempo fixo, então é o mesmo em todo aparelho. */
window.Cross.FASE = { name: 'Cratera GP', lema: 'cinco motos numa mina que está desabando', hab: 'Moto, saltos, manobras, turbo e quatro rivais', hour: 16.6, ceu: 'serra', time: 250, dia: .0125, rotas: 4, serra: true, cross: true, moto: true, livre: true, semente: 18, build: B => B.cross() };
/* nesta pista o motor rende mais do que na Serra: é corrida, e não descida */
window.Cross.MOTOR = 1.35;
window.Cross.mapa = function (T, q, SE, K) {
  const { L, D, addBox, trap } = q, { clamp, mix, sm } = K, { R0, h } = SE, tx = z => R0.x(z), ty = z => h(R0.x(z), z), lx = (z, u) => R0.x(z) + u * R0.w(z);
  const ev = o => { o.t0 = -1; SE.din.push(o); o.tau = t => o.t0 === -1 ? -1 : t - o.t0; return o; };
  const reg = (z, n, s) => L.regioes.push({ z, n, s }), dica = (z, tipo) => L.hints.push({ z, tipo });
  const cp = z => { const w = R0.w(z); q.cur = { x: tx(z), y: ty(z), z0: z + 2, z1: z - 2, w: w * 2 + 1.4, len: 4 }; q.B.cp(.5); }, moeda = (x, z, a = 1.05) => q.B.coin(x, h(x, z) + a, z);
  const fila = (z0, z1, n, u = 0, u1 = u) => { for (let i = 0; i < n; i++) { const k = i / Math.max(1, n - 1), z = mix(z0, z1, k); moeda(lx(z, mix(u, u1, k)), z); } };
  /* moedas no arco de quem sai da rampa embalado */
  const arco = (z, u, n = 4, v = 23, vy = 8) => { const y0 = h(lx(z + .3, u), z + .3); for (let i = 1; i <= n; i++) { const t = i * .20, zz = z - v * t; q.B.coin(lx(zz, u), Math.max(y0 + vy * t - 12.5 * t * t + 1.2, h(lx(zz, u), zz) + 1.05), zz); } };
  /* super pulo: moedas no voo e um aro de fogo no meio da subida. Passar por dentro do aro enche o turbo */
  SE.aros = []; const superS = (i, n = 6, t0 = 1.05, t1 = 2.1) => { const s = SE.supers[i]; for (let k = 0; k < n; k++) { const p = s.voo(mix(t0, t1, k / (n - 1))); q.B.coin(p.x, Math.max(p.y + .95, h(p.x, p.z) + 1.05), p.z); } const a = s.voo(.62); SE.aros.push({ x: a.x, y: a.y + .95, z: a.z, r: 3.7, s }); };
  /* fichas: ficam na linha mais arriscada de cada trecho */
  const linha = (nome, z, u, alt, seg, dif, abs) => { const x = lx(z, u), y = abs ? alt : h(x, z) + alt; q.B.ficha(x, y, z, nome, seg, dif); L.rotas.push({ nome, dif, seg, de: 0, pts: [{ x, y, z }], ficha: L.fichas.length - 1 }); };
  /* o que fica parado na pista: rivais e robô desviam por aqui. e: acontecimento que o põe ali */
  const obst = (z, x, w, e = null, c = 1.4) => SE.obst.push({ z, x, w, e, c });
  const peca = (e, x, y0, z, w, a, p, surf) => { const b = addBox(x - w / 2, y0, z - p / 2, x + w / 2, y0 + a, z + p / 2, null, { surf, grab: false }); b.off = true; e.b = b; return b; };
  /* pedra lançada pela detonação: voa, bate e fica */
  function rocha(z, u, w, a, lado, o = {}) { if (D < (o.n || 0)) return; const x = lx(z, u), y = h(x, z), e = ev({ tipo: 'rocha', z, gat: z + (o.gat || 58), x, y, w, a, s: lado, cai: 1.35 }); peca(e, x, y - .5, z, w, a + .5, w * .9, 'rocha'); const c = [x - w / 2, y, z - w / 2, x + w / 2, y + 3, z + w / 2]; trap('pedra', z, 2.4, t => { const k = e.tau(t); return k > e.cai - .2 && k < e.cai; }, () => c, { vx: -lado }); obst(z, x, w, e, w / 2 + .6); }
  /* carga de dinamite no paredão */
  const carga = (z, s, d = 9, o = {}) => ev({ tipo: 'carga', z, gat: z + (o.gat || 62), s, d, x: tx(z) + s * (R0.w(z) + d), at: o.at || 0, forca: o.forca || 1 });
  /* fardos de feno e cones: quebram com quem passa por cima e cobram equilíbrio */
  function quebra(forma, z, u, w, leve, o = {}) { if (D < (o.n || 0)) return; const x = lx(z, u), y = h(x, z), a = ev({ tipo: 'quebra', forma, z, gat: -1e9, x, y, w, alt: 1, feito: false }), c = [x - w / 2, y - .4, z - .5, x + w / 2, y + 1.1, z + .5]; const t = trap('cerca', z, 1.6, () => !a.feito, () => c, { vx: 0 }); t.leve = leve; t.ev = a; obst(z, x, w, null, 1); return a; }

  SE.anda = (t, p) => { for (const e of SE.din) { if (e.t0 === -1 && p.z < e.gat && e.tipo !== 'quebra') { e.t0 = t; e.novo = true; } if (e.b) e.b.off = !(e.tau(t) >= e.cai); } };
  SE.volta = z => { for (const e of SE.din) { if (e.z < z) { e.t0 = -1; e.feito = false; e.novo = false; } else if (e.tipo !== 'quebra') e.t0 = -999; } SE.anda(0, { z: 1e9 }); };
  /* a roda que se solta da escavadeira: rola atrás da pessoa, espera quem caiu, mas nunca para */
  const FR = SE.frente = { z: 1e9, seg: null, t: 0, passo(dt, p, caido) { if (!FR.seg) { for (const s of SE.segue) if (p.z < s.ini && p.z > s.fim + 6) { FR.seg = s; FR.z = Math.max(s.solta, p.z + s.folga); FR.t = 0; } if (!FR.seg) return false; } const s = FR.seg; FR.t += dt; FR.z = Math.min(FR.z - s.v * (caido ? .45 : FR.t < 3 ? .6 : 1) * dt, p.z + s.folga); if (p.z < s.fim) { FR.seg = null; FR.passou = s; FR.zp = FR.z; return false; } return FR.z < p.z + 1.4; }, volta() { FR.seg = null; FR.passou = null; FR.z = 1e9; } };
  SE.segue = [{ tipo: 'roda', ini: -1712, solta: -1668, fim: -2214, v: [15, 17.5, 19.5][D], folga: [44, 36, 30][D] }];

  function cross() {
    q.y = L.y0; q.z = -2740;
    /* --- 1. largada --- */
    reg(9, 'Largada', 'três voltas de acelerador e a cava é toda sua'); dica(-4, 'crossA'); fila(-18, -36, 4); superS(0); dica(-24, 'crossB'); fila(-146, -176, 4, .5, .5); reg(-170, 'Borda da cava', 'cem metros de queda do lado de lá'); cp(-212); quebra('fardo', -240, .72, 2.6, .10); arco(-262, .45, 4); fila(-296, -314, 4, -.6, .2); cp(-318);
    linha('Beira do abismo', -263, -.72, .1, false, 1);
    /* --- 2. bancadas --- */
    superS(1); arco(-448, -.2, 3); quebra('cone', -500, -.66, 2.2, .06); cp(-512); fila(-548, -586, 5, -.5, -.5); arco(-556, .6, 3, 20, 7); reg(-500, 'Bancadas', 'a esteira de minério não aguenta mais'); ev({ tipo: 'esteira', z: -622, gat: -548, x: tx(-622), y: ty(-622), dur: 2.6 }); dica(-575, 'crossC'); arco(-664, .2, 4); cp(-722);
    /* --- 3. usina --- */
    reg(-735, 'Usina', 'os silos estão cedendo'); arco(-752, 0, 3); quebra('cone', -782, .6, 2.4, .06); fila(-802, -840, 5, .3, -.3); cp(-866); ev({ tipo: 'silos', z: -964, gat: -904, x: tx(-964), y: ty(-964), dur: 3.4 }); superS(2, 5, 1, 1.8); cp(-1024); fila(-1040, -1100, 6, .62, .62); arco(-1040, -.62, 4); arco(-1086, -.62, 2, 20, 6); quebra('fardo', -1020, .8, 2, .10, { n: 1 }); linha('Linha de cima', -1052, -.62, 4.6, false, 2); cp(-1150); quebra('fardo', -1176, -.6, 2.6, .10);
    /* --- 4. ponte e detonação --- */
    reg(-1165, 'Ponte caída', 'só dá para passar voando'); ev({ tipo: 'ponte', z: -1272, gat: -1186, x: tx(-1272), y: ty(-1250), dur: 2.4 }); dica(-1205, 'crossD'); fila(-1206, -1240, 3); superS(3, 5, 1, 1.9); cp(-1322); reg(-1345, 'Detonação', 'as cargas estão estourando uma atrás da outra'); dica(-1360, 'crossE');
    for (const [z, s, d, at] of [[-1376, 1, 14, 0], [-1398, -1, 12, .25], [-1424, 1, 12, 0], [-1446, -1, 13, .2], [-1470, 1, 11, 0], [-1496, -1, 12, .15], [-1520, 1, 13, 0], [-1548, -1, 11, .2], [-1574, 1, 12, 0], [-1604, -1, 14, .1], [-1636, 1, 12, 0], [-1664, -1, 12, .15]]) carga(z, s, d, { at });
    arco(-1398, .1, 4); rocha(-1450, -.55, 2.8, 1.5, 1); cp(-1468); rocha(-1484, .55, 2.6, 1.4, -1, { n: 1 }); fila(-1496, -1534, 5, 0, 0); rocha(-1552, -.2, 2.6, 1.3, 1, { n: 1 }); { const z = -1578, e = ev({ tipo: 'caminhao', z, gat: -1500, x: lx(z, -.78), y: ty(z), cai: 2.1, w: 5.4 }); const b = peca(e, e.x - 1.2, h(e.x, z) - 1, z, 7.4, 4.6, 7.6, 'metal'); const c = [b.minx, b.miny, b.minz, b.maxx, b.maxy, b.maxz]; trap('carro', z, 5, t => { const k = e.tau(t); return k > e.cai - .35 && k < e.cai; }, () => c, { vx: 1 }); obst(z, e.x - 1.2, 7.4, e, 5); SE.caminhao = e; } fila(-1562, -1596, 4, .5, .5); cp(-1604); arco(-1620, 0, 4); rocha(-1662, .6, 2.8, 1.5, 1, { n: 2 }); rocha(-1682, -.5, 2.4, 1.2, -1);
    /* --- 5. a roda --- */
    cp(-1700); reg(-1706, 'Escavadeira', 'a roda de caçambas se soltou'); ev({ tipo: 'escavadeira', z: -1660, gat: -1640, x: tx(-1660), y: ty(-1660), dur: 3 }); superS(4); arco(-1846, .2, 4); arco(-1906, -.2, 4); cp(-1808); quebra('cone', -1792, .5, 2.4, .06, { n: 1 }); cp(-1960); quebra('fardo', -1985, -.65, 2.6, .10); arco(-2042, -.5, 4); fila(-2034, -2072, 5, .7, .7); linha('Lombadas de fora', -2068, .72, .1, false, 1); cp(-2098); superS(5); quebra('cone', -2208, -.55, 2.2, .06, { n: 1 });
    /* --- 6. barragem --- */
    cp(-2226); reg(-2232, 'Barragem', 'a represa de rejeito rompeu'); ev({ tipo: 'barragem', z: -2470, gat: -2246, x: tx(-2300) + 60, y: ty(-2300), dur: 9 }); fila(-2264, -2298, 4, 0, 0); cp(-2326); arco(-2352, 0, 3, 23, 7); fila(-2392, -2436, 4, -.3, .3); cp(-2418); dica(-2400, 'crossF'); superS(6, 7, 1.1, 2.6); { const p = SE.supers[6].voo(.27); linha('Salto sobre a lama', p.z, 0, p.y + .9, true, 3, true); } cp(-2546);
    /* --- 7. arena --- */
    reg(-2545, 'Arena', 'a reta da bandeira'); quebra('fardo', -2572, .7, 2.6, .10); arco(-2606, 0, 4); cp(-2652); arco(-2690, 0, 3, 24, 8); fila(-2716, -2752, 5, 0, 0);
    q.cur = { x: tx(FIM), y: ty(FIM), z0: FIM + 40, z1: FIM - 40, w: 24, len: 80, semMirante: true }; L.roofs.push(q.cur); q.B.finish(.5); L.finish.y = ty(FIM); L.finish.w = 26; L.fimZ = FIM;
    SE.volta(1e9); SE.obst.sort((a, b) => b.z - a.z);
    SE.ver = () => { if (SE.real) window.Cross.vista(T, q, SE, K); }; SE.ver();
  }
  const FIM = SE.FIM; return { cross };
};
