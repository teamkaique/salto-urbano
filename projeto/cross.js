/* Grande Prêmio da Cratera (fase 18): corrida de moto numa mina a céu aberto que está sendo demolida. Um relevo contínuo de 2,8 km, da borda ao fundo da cava.
   A altura de cada metro sai de números fixos: a mesma pista em todo aparelho e em toda qualidade gráfica. Rivais em cross-rivais.js, o que desaba em cross-vida.js e o que se vê em cross-vista.js. */
window.Cross = function (T, q) {
  const { L, city, world, addBox, trap, D } = q, vis = city.vis, real = !!(world && world.isObject3D && vis && window.Serra && window.Serra.im), PI = Math.PI;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let sem = 1808; const rn = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + sem / 2147483647 * (b - a); };
  const Z0 = 60, Z1 = -2880, XM = 96, FIM = -2768;
  /* L.serra é o contrato das fases com relevo (física, câmera, corrida com amigo); L.cross é o que só existe aqui */
  const SE = L.serra = L.cross = { cross: true, rn, FIM, CID: FIM - 130, din: [], quedas: [], placas: [], lama: [], obst: [], rampas: [], segue: [], tick: [] };

  /* ================= ruído por contas inteiras: igual em todo navegador ================= */
  const hs = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const vn = (x, z) => { const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hs(i, k), q1 = hs(i + 1, k), r = hs(i, k + 1), s = hs(i + 1, k + 1); return p + (q1 - p) * a + (r - p) * b + (p - q1 - r + s) * a * b; };
  const fb = (x, z, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += (vn(x, z) - .5) * a; x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; a *= .5; } return s * 2; };

  /* ================= a pista: [z, x, altura, meia largura] ================= */
  const PT = [[60, 0, 97, 11], [6, 0, 96, 11], [-30, 0, 95, 10.5], [-80, 0, 90, 9.5], [-130, 2, 85, 9], [-180, 16, 81, 8.6], [-235, 42, 78, 8.6], [-290, 46, 75, 8.6], [-350, 18, 71, 8.6], [-410, -18, 67, 8.4], [-470, -42, 63, 8.4], [-530, -40, 60, 8.6], [-590, -12, 57, 9], [-650, 14, 54, 9], [-710, 16, 51, 8.8],
    [-770, -6, 48, 8.6], [-825, -36, 45, 8.4], [-880, -50, 42, 8.4], [-940, -34, 39, 9], [-1000, 0, 36, 10], [-1060, 24, 33.5, 11], [-1120, 26, 31, 11], [-1180, 8, 28, 9.4], [-1240, -4, 24, 8.8], [-1300, -6, 18, 8.8], [-1350, 6, 14, 8.6], [-1410, 36, 11, 8.6], [-1470, 50, 8.5, 8.6], [-1530, 34, 6, 8.6], [-1590, 0, 3.5, 8.6],
    [-1650, -30, 1, 8.6], [-1710, -36, -2, 9], [-1770, -14, -5, 9], [-1830, 10, -8, 9], [-1890, 12, -11, 9], [-1950, -4, -14, 9], [-2010, -34, -16.5, 8.6], [-2070, -44, -19, 8.6], [-2130, -22, -21.5, 8.8], [-2190, 12, -24, 8.8], [-2250, 30, -26, 8.8], [-2310, 22, -28, 9], [-2370, 4, -30, 9.4], [-2430, 0, -34, 9.6], [-2490, 0, -40, 9.6], [-2540, 0, -46, 9.6],
    [-2590, 4, -48.5, 9.6], [-2640, 8, -50, 9.8], [-2690, 4, -51, 10], [-2740, 0, -51.5, 10.5], [-2800, 0, -51.8, 11], [-2880, 0, -52, 11]];
  const n = PT.length, dz = [], K = [null, [], []]; for (let i = 0; i < n - 1; i++) dz[i] = PT[i + 1][0] - PT[i][0];
  for (const c of [1, 2]) { const d = []; for (let i = 0; i < n - 1; i++) d[i] = (PT[i + 1][c] - PT[i][c]) / dz[i]; for (let i = 0; i < n; i++) K[c][i] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : (d[i - 1] + d[i]) / 2; }
  const at = (c, z) => { if (z >= PT[0][0]) return PT[0][c]; if (z <= PT[n - 1][0]) return PT[n - 1][c]; let i = clamp(Math.floor((60 - z) / 62) - 2, 0, n - 2); while (i < n - 2 && z < PT[i + 1][0]) i++; while (i > 0 && z > PT[i][0]) i--; const h = dz[i], t = (z - PT[i][0]) / h; if (c === 3) return mix(PT[i][3], PT[i + 1][3], t * t * (3 - 2 * t)); const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * PT[i][c] + (t3 - 2 * t2 + t) * h * K[c][i] + (-2 * t3 + 3 * t2) * PT[i + 1][c] + (t3 - t2) * h * K[c][i + 1]; };
  const R0 = SE.R0 = { nome: 'pista', z0: 1e9, z1: -1e9, x: z => at(1, z), y0: z => at(2, z), w: z => at(3, z), curva: z => (at(1, z + 6) - 2 * at(1, z) + at(1, z - 6)) / 36 }; SE.rotas = [R0]; SE.RA = [];
  /* quanto a pista anda para o lado a cada metro para a frente: dá o rumo de quem corre nela */
  R0.rumo = z => (at(1, z - 3) - at(1, z + 3)) / 6;

  /* ================= formas: cada uma vale numa faixa da largura (de -1, esquerda, a 1, direita) =================
     r: rampa que lança. d: descida de pouso. m: mesa (sobe, anda reto e desce). o: lombadas. c: canteiro que separa duas linhas */
  const FO = []; const faixa = (o, l = [-1, 1]) => { o.a = l[0]; o.b = l[1]; o.l0 = l[0] <= -1; o.l1 = l[1] >= 1; FO.push(o); return o; };
  const rampa = (z, c, h, l) => { faixa({ k: 'r', z0: z + c, z1: z, h }, l); SE.rampas.push({ z, h, c, k: 'r', a: l ? l[0] : -1, b: l ? l[1] : 1 }); }, pouso = (z, c, h, l) => faixa({ k: 'd', z0: z + 5, zt: z, z1: z - c, h }, l), mesa = (z, c, t, e, h, l) => { faixa({ k: 'm', z0: z + c, za: z, zb: z - t, z1: z - t - e, h }, l); SE.rampas.push({ z, h, c, k: 'm', a: l ? l[0] : -1, b: l ? l[1] : 1 }); }, ondas = (z0, z1, h, p, l) => faixa({ k: 'o', z0, z1, h, p }, l), canteiro = (z0, z1, h, m = 0, w = .16) => faixa({ k: 'c', z0, z1, h, m, w }, [m - w - .2, m + w + .2]);
  /* rampa e pouso feitos um para o outro: a descida começa onde chega quem salta no ritmo da corrida */
  const RITMO = 23.2, duplo = (z, c, h, hp, cp, l) => { rampa(z, c, h, l); const cs = 1 / Math.hypot(1, R0.rumo(z)), vy = RITMO * cs * (1.75 * h / c - (R0.y0(z + 3) - R0.y0(z - 3)) / 6), y = R0.y0(z) + h; let t = .3, zz = z; for (; t < 2; t += .02) { zz = z - RITMO * cs * t; if (vy - 25 * t < 0 && y + vy * t - 12.5 * t * t < R0.y0(zz) + hp + 1.0) break; } SE.rampas[SE.rampas.length - 1].pouso = zz; pouso(zz, cp, hp, l); };
  /* super pulos: a rampa ocupa a pista inteira e lança todo mundo do mesmo jeito (a conta do voo está em fisica.js e cross-rivais.js).
     vy: impulso para cima; leve: quanto da gravidade sobra no voo; min: velocidade mínima com que se sai; tema: o que fica no vão, embaixo de quem voa */
  const SUP = SE.supers = [], superp = (z, c, h, vy, leve, tema, min = 18) => { rampa(z, c, h); Object.assign(SE.rampas[SE.rampas.length - 1], { sup: true }); SUP.push({ z, c, h, vy, leve, min, tema }); };
  /* 1. largada e borda da cava */
  superp(-56, 17, 4.4, 15, .52, 'onibus', 19); ondas(-146, -186, .75, 10); duplo(-262, 11, 2.6, 2.4, 16, [-.1, 1]);
  /* 2. bancadas: duplos seguidos e a esteira */
  superp(-345, 18, 4.6, 16, .5, 'caminhoes'); duplo(-448, 10, 2.4, 2.2, 14); ondas(-540, -588, .85, 10.6, [-1, .1]); mesa(-556, 12, 12, 15, 2.6, [.2, 1]); duplo(-664, 13, 3.5, 3.2, 19);
  /* 3. usina: silos e corredor com duas linhas */
  rampa(-752, 10, 2.2); ondas(-800, -842, .7, 9.6); superp(-948, 17, 4.2, 14, .56, 'silos'); canteiro(-1030, -1124, 2.8); duplo(-1040, 11, 3.2, 2.8, 15, [-1, -.24]); mesa(-1092, 10, 8, 12, 2.4, [-1, -.24]); ondas(-1030, -1106, .55, 9, [.24, 1]);
  /* 4. ponte que cai e detonação */
  superp(-1262, 15, 4.4, 14, .6, 'ponte', 20); duplo(-1398, 11, 2.8, 2.6, 16); ondas(-1494, -1536, .75, 10); duplo(-1620, 12, 3.1, 2.9, 17);
  /* 5. a roda gigante vem atrás */
  superp(-1740, 18, 4.8, 16, .5, 'fogo'); duplo(-1846, 11, 2.7, 2.5, 15); duplo(-1906, 11, 2.7, 2.5, 15); duplo(-2042, 11, 2.8, 2.6, 16, [-1, .2]); ondas(-2030, -2074, .6, 9.4, [.3, 1]); superp(-2134, 18, 4.8, 16, .5, 'conteineres');
  /* 6. barragem e o salto sobre a lama */
  ondas(-2262, -2300, .8, 10); mesa(-2352, 12, 12, 16, 2.8); superp(-2462, 18, 5.4, 18, .48, 'lama', 20);
  /* 7. arena */
  duplo(-2606, 11, 2.7, 2.5, 15); mesa(-2690, 13, 14, 18, 3.4);
  FO.sort((a, b) => b.z0 - a.z0); SE.formas = FO;
  /* fendas que cortam a mina de lado a lado: [z começo, z fim, fundo, alcance] */
  const FE = SE.fendas = [[-1263.2, -1282, 34, 60], [-2463.2, -2484.5, 30, 120]];
  const forma = (z, u) => { let y = 0; for (const f of FO) { if (z > f.z0) break; if (z < f.z1 - 1) continue; let p = 1; if (!f.l0) p *= sm(f.a - .06, f.a + .10, u); if (!f.l1) p *= sm(f.b + .06, f.b - .10, u); if (p <= 0) continue; let h = 0; const t = (f.z0 - z) / (f.z0 - f.z1);
    if (f.k === 'r') h = z >= f.z1 ? f.h * Math.pow(clamp(t, 0, 1), 1.75) : f.h * Math.max(0, 1 - (f.z1 - z) / .9);
    else if (f.k === 'd') h = z > f.zt ? f.h * sm(f.z0, f.zt, z) : f.h * (1 - sm(0, 1, clamp((f.zt - z) / (f.zt - f.z1), 0, 1)));
    else if (f.k === 'm') h = z > f.za ? f.h * Math.pow(clamp((f.z0 - z) / (f.z0 - f.za), 0, 1), 1.6) : z > f.zb ? f.h : f.h * (1 - sm(0, 1, clamp((f.zb - z) / (f.zb - f.z1), 0, 1)));
    else if (f.k === 'o') h = f.h * (.5 - .5 * Math.cos((f.z0 - z) / f.p * 2 * PI)) * sm(0, .1, t) * sm(1, .9, t);
    else h = f.h * sm(0, .08, t) * sm(1, .92, t) * sm(f.w, f.w * .35, Math.abs(u - f.m)); y += h * p; } return y; };
  R0.y = z => R0.y0(z) + forma(z, 0);

  /* ================= o que há de cada lado: paredão em bancadas (positivo) ou a cava, lá embaixo (negativo) ================= */
  const EN = [[60, 3, 3], [-20, 4, 4], [-110, 5, 4], [-170, 26, -30], [-330, 44, -46], [-430, 20, -30], [-500, -40, 40], [-640, -46, 52], [-720, 10, 34], [-780, 30, 18], [-1000, 24, 22], [-1140, 12, 26], [-1200, -20, 16], [-1262, -34, -20], [-1330, 30, 26], [-1400, 46, 52], [-1640, 56, 44], [-1720, 34, -20], [-1840, 40, -34], [-1980, 24, -26], [-2060, -24, 40], [-2180, -30, 46], [-2280, 16, 30], [-2380, 20, 24], [-2470, 26, 26], [-2560, 30, 28], [-2640, 14, 14], [-2760, 12, 12], [-2900, 12, 12]];
  const EV = [0, 0]; let evZ = 1e9; const enc = z => { if (z === evZ) return EV; evZ = z; let i = 0; while (i < EN.length - 2 && z < EN[i + 1][0]) i++; const a = EN[i], b = EN[i + 1], t = sm(0, 1, clamp((z - a[0]) / (b[0] - a[0]), 0, 1)); EV[0] = mix(a[1], b[1], t); EV[1] = mix(a[2], b[2], t); return EV; };
  /* bancadas da mina: degrau de 9 m de altura a cada 13 m, com a berma quase plana */
  const degraus = (d, l = 13, a = 9) => { if (d <= 0) return 0; const k = Math.floor(d / l), f = d / l - k; return a * (k + sm(.04, .42, f) + .04 * f); };
  let trZ = 1e9, X = 0, Y = 0, W_ = 0, BK = 0; const linha = z => { if (z === trZ) return; trZ = z; X = R0.x(z); Y = R0.y0(z); W_ = R0.w(z); BK = clamp(-R0.curva(z) * 15, -.40, .40) * sm(-120, -170, z) * sm(-2520, -2440, z); };
  const inf = { e: 0, r: 0, d: 0, lado: 1 };
  function altura(x, z, fino = true) {
    linha(z); const E = enc(z), d = x - X, ad = Math.abs(d), e = Math.max(0, ad - W_), s = d < 0 ? 0 : 1; inf.e = e; inf.r = 0; inf.d = d; inf.lado = s ? 1 : -1;
    const u = clamp(d / W_, -1, 1); let h = Y + BK * clamp(d, -W_ - 1.6, W_ + 1.6) + forma(z, u) * sm(3.4, .3, e);
    if (fino) h += (vn(x * .9 + 3, z * .9) - .5) * .07 + (vn(x * .23, z * .23) - .5) * .16;
    if (e > 0) {
      const A = E[s], fora = BK * (s ? 1 : -1) > .08 ? 1 : 0; h += (.9 + 1.5 * fora) * sm(0, 2.6 + fora, e) + (vn(x * .8, z * .8) - .5) * .5 * sm(.4, 2, e); /* barranco que segura a moto na pista; na parte de fora da curva é mais alto */
      const e2 = e - 4 + (vn(x * .045 + 5, z * .045) - .5) * 9 * sm(4, 16, e), c = Math.abs(A), al = degraus(e2); let k = c < 1 ? 0 : al < c ? al : c + (al - c) * .02;
      if (A > 0) { h += k; const top = sm(c * .9, c * 1.25, al); h += top * (fb(x * .013 + 7, z * .013, 3) * 22 * sm(40, 200, e) + sm(120, 700, e) * 46); }
      else { h -= k + 1.2 * sm(3, 6, e); const l = c / 9 * 13; h += degraus(e - l - 110, 15, 9) * .92 * sm(l + 100, l + 130, e) - Math.max(0, degraus(e - l - 110, 15, 9) * .92 - c - 34) * .97; }
      if (fino) h += fb(x * .11, z * .11, 2) * 1.1 * sm(5, 14, e); else h += fb(x * .02, z * .02, 2) * 2 * sm(30, 90, e);
    }
    for (const [a, b, f, al] of FE) if (z < a + 2 && z > b - 2) { const k = z <= a ? 1 : 1 - (z - a) / .9, k2 = z >= b ? 1 : 1 - (b - z) / .9, g = Math.max(0, Math.min(k, k2, 1)); if (g > 0) h -= g * f * (1 - sm(al * .5, al, ad)); }
    return Math.max(h, -128);
  }
  /* ================= malha guardada de metro em metro: é nela que se pisa e é ela que se vê ================= */
  const NX = XM * 2 + 1, NZ = Z0 - Z1 + 1, G = SE.G = new Float32Array(NX * NZ), BE = new Float32Array(NX * NZ);
  for (let k = 0; k < NZ; k++) { const z = Z0 - k; for (let i = 0; i < NX; i++) { const v = k * NX + i; G[v] = altura(i - XM, z); BE[v] = inf.e; } }
  const h = (x, z) => { let u = x + XM, v = Z0 - z; if (u < 0 || v < 0 || u >= NX - 1 || v >= NZ - 1) return u < -40 || u > NX + 40 ? -999 : altura(x, z); const i = u | 0, k = v | 0, a = k * NX + i; u -= i; v -= k; const p = G[a], q1 = G[a + 1], r = G[a + NX], s = G[a + NX + 1]; return u + v < 1 ? p + (q1 - p) * u + (r - p) * v : s + (r - s) * (1 - u) + (q1 - s) * (1 - v); };
  const borda = (x, z) => { const u = clamp(Math.round(x + XM), 0, NX - 1), v = clamp(Math.round(Z0 - z), 0, NZ - 1); return BE[v * NX + u]; };
  const g = (x, z, o) => { o.x = clamp((h(x + .8, z) - h(x - .8, z)) / 1.6, -3, 3); o.z = clamp((h(x, z + .8) - h(x, z - .8)) / 1.6, -3, 3); return o; }, GG = { x: 0, z: 0 };
  /* pisos, na mesma ordem das fotos da Serra: rocha, cascalho, terra, mato, folhas, lama, seixos, rocha */
  const PE = new Float32Array(8), poca = (x, z) => { let m = 0; for (const l of SE.lama) { const a = Math.abs(z - l.z) / l.c, b = Math.abs(x - l.x) / l.w; if (a < 1.2 && b < 1.2) m = Math.max(m, sm(1.05, .7, Math.hypot(a, b) + (vn(x * .7, z * .7) - .5) * .35)); } return m; };
  function pesos(x, z, e, incl) {
    const w = PE; w.fill(0); const n1 = vn(x * .23, z * .23), n2 = vn(x * .05 + 9, z * .05), tr = 1 - sm(.2, 2.6, e + (n1 - .5) * 1.8), ing = sm(.62, 1.1, incl + (n1 - .5) * .35);
    w[2] = tr * .92 + (1 - tr) * (1 - ing) * .34 * n2; w[1] = tr * .10 * n1 + (1 - tr) * (1 - ing) * (.75 + .3 * n1); w[0] = (1 - tr) * ing * .55; w[7] = (1 - tr) * ing * .55 + (1 - tr) * (1 - ing) * .10; w[3] = (1 - tr) * (1 - ing) * .55 * sm(.62, .8, n2) * sm(8, 30, e);
    const lm = SE.lama.length ? poca(x, z) : 0; if (lm > 0) { for (let i = 0; i < 8; i++) w[i] *= 1 - lm; w[5] += lm; } return w;
  }
  const s = (x, z) => { if (poca(x, z) > .5) return 'lama'; const e = borda(x, z); return e < 1.6 ? 'terra' : (g(x, z, GG), Math.hypot(GG.x, GG.z) > .85) ? 'rocha' : 'cascalho'; };
  /* quem está em cima da boca de uma rampa de super pulo; tr: ponto do voo depois de t segundos, no ritmo v */
  for (const q of SUP) { q.x = R0.x(q.z); q.rumo = R0.rumo(q.z); q.y = h(q.x, q.z); q.voo = (t, v = 23.2) => { const s = Math.min(t, q.vy / (25 * q.leve)), d = t - s, c = v / Math.hypot(1, q.rumo) * t; return { x: q.x + q.rumo * c, y: q.y + q.vy * s - 12.5 * q.leve * s * s - 14.375 * q.leve * d * d, z: q.z - c }; }; }
  const salto = p => { for (const q of SUP) if (p.z <= q.z + 2.6 && p.z > q.z - 1.6) return Math.abs(p.x - q.x) < R0.w(q.z) + 1.4 ? q : null; return null; }; SE.salto = salto;
  SE.terr = { cross: true, h, g, s, salto, freio: (x, z) => borda(x, z) > 2.2 ? .9 : 0 }; Object.assign(SE, { h, grad: g, borda, altura, inf, vn, fb, forma, pesos, real, Z0, Z1, XM, NX, NZ, BE, enc });
  L.y0 = h(0, -1.5); L.quedaEm = (z, x) => { const y = R0.y0(clamp(z, Z1, 4)); for (const [p, r, f] of FE) if (z < p + 1 && z > r - 1) return y - f * .5; return y - 13; }; L.perfil = () => -60;
  SE.K = { clamp, mix, sm, vn, fb, rn, FE };
  return window.Cross.mapa(T, q, SE, SE.K);
};
