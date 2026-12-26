/* Serra Abaixo (fase 17): a montanha. Um relevo contínuo de 2,8 km, do pico a 600 m até a avenida, com trilhas que se separam e se encontram.
   A altura de cada metro sai de números fixos: a mesma montanha em todo aparelho e em toda qualidade gráfica. A qualidade só muda quantos triângulos e quantas árvores aparecem. */
window.Serra = function (T, q) {
  const { L, city, addBox, put, box, cyl, M, pt, D, world } = q, vis = city.vis, low = !!city.leve, V3 = T.Vector3, PI = Math.PI, real = !!(world && world.isObject3D && vis && window.Serra.im);
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let sem = 4242; const rn = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + sem / 2147483647 * (b - a); };
  const RUA = -59.7, Z0 = 60, Z1 = -2820, XM = 88, FIM = -2768, CID = -2640;
  const SE = L.serra = { rn, RUA, FIM, CID, din: [], cenas: [], agua: [], quedas: [], nuvens: [], placas: [], dicas: [], t: 0, regioes: [], lama: [], rotas: null, tick: [] };

  /* ================= ruído por contas inteiras: igual em todo navegador ================= */
  const hs = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const vn = (x, z) => { const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hs(i, k), q1 = hs(i + 1, k), r = hs(i, k + 1), s = hs(i + 1, k + 1); return p + (q1 - p) * a + (r - p) * b + (p - q1 - r + s) * a * b; };
  const fb = (x, z, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += (vn(x, z) - .5) * a; x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; a *= .5; } return s * 2; }, cris = (x, z, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += (1 - Math.abs(vn(x, z) * 2 - 1) * 1.6) * a; x = x * 2.1 + 5.3; z = z * 2.1 + 31.7; a *= .5; } return s; };

  /* ================= trilhas: [z, x, altura, meia largura] ================= */
  const rota = (pts, o = {}) => {
    const n = pts.length, dz = [], m = []; for (let i = 0; i < n - 1; i++) { dz[i] = pts[i + 1][0] - pts[i][0]; } // z desce
    const incl = c => { const d = [], k = []; for (let i = 0; i < n - 1; i++) d[i] = (pts[i + 1][c] - pts[i][c]) / dz[i]; for (let i = 0; i < n; i++) k[i] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : c === 2 ? d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) : (d[i - 1] + d[i]) / 2; return k; }, K = [null, incl(1), incl(2)];
    const at = (c, z) => { if (z >= pts[0][0]) return pts[0][c] + (c === 3 ? 0 : K[c][0] * (z - pts[0][0])); if (z <= pts[n - 1][0]) return pts[n - 1][c] + (c === 3 ? 0 : K[c][n - 1] * (z - pts[n - 1][0]) * (c === 1 ? 0 : 1)); let i = 0; while (i < n - 2 && z < pts[i + 1][0]) i++; const h = dz[i], t = (z - pts[i][0]) / h; if (c === 3) return mix(pts[i][3], pts[i + 1][3], t * t * (3 - 2 * t)); const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * pts[i][c] + (t3 - 2 * t2 + t) * h * K[c][i] + (-2 * t3 + 3 * t2) * pts[i + 1][c] + (t3 - t2) * h * K[c][i + 1]; };
    return { ...o, z0: pts[0][0], z1: pts[n - 1][0], x: z => at(1, z), y0: z => at(2, z), w: z => at(3, z), f: [], curva: z => (at(1, z + 6) - 2 * at(1, z) + at(1, z - 6)) / 36 };
  };
  const R0 = rota([[60, 0, 566, 9], [16, 0, 596, 6], [4, 0, 600, 5], [-14, 0, 598.6, 4.6], [-40, 0, 591, 4], [-75, 8, 579, 3.4], [-112, -3, 567, 3.2], [-150, -13, 556, 3.6], [-190, -8, 541, 3.6], [-235, 10, 528, 3.3], [-280, 16, 516, 3.6], [-330, 2, 500, 4.4], [-380, -12, 484, 4.8], [-430, -6, 468, 5],
    [-475, 12, 457, 4.4], [-520, -10, 446, 4], [-565, -26, 436, 4], [-610, -8, 424, 4], [-655, 18, 412, 4], [-700, 26, 402, 4.4], [-745, 6, 390, 4.2], [-790, -16, 377, 4], [-835, -22, 367, 4], [-880, 0, 354, 4.4], [-930, 14, 341, 4.6], [-980, 4, 330, 5],
    [-1030, -8, 318, 4.4], [-1080, -14, 308, 4], [-1140, -6, 294, 4.4], [-1190, 10, 281, 4], [-1240, 20, 270, 3.7], [-1290, 10, 257, 4.2], [-1360, -6, 236, 5], [-1420, -12, 218, 4.4], [-1480, 0, 200, 5.4],
    [-1530, 12, 189, 5.4], [-1580, 4, 178, 5.6], [-1625, -8, 162, 6.4], [-1670, -16, 151, 5.6], [-1720, -4, 139, 5.4], [-1765, 8, 128, 5.8], [-1810, 10, 109, 7.4], [-1860, -4, 98, 5.6], [-1910, -10, 87.5, 5.4], [-1960, 0, 78, 5.4],
    [-2010, 10, 68, 4.8], [-2060, 14, 59, 4.8], [-2110, 0, 49.5, 4.8], [-2160, -14, 41, 4.8], [-2210, -10, 32, 4.8], [-2260, 6, 23, 5], [-2310, 10, 13, 5.4], [-2360, 0, 3, 6.4],
    [-2410, -8, -7, 7.2], [-2460, 0, -18, 7.6], [-2520, 0, -31, 8], [-2580, 0, -43, 8], [-2640, 0, -53.5, 8], [-2690, 0, -59.6, 8.4], [-2720, 0, -59.7, 9], [-2820, 0, -59.7, 10]], { nome: 'trilha' });
  /* atalhos: saem da trilha e voltam a ela. Mais estreitos, mais retos e com mais moedas */
  const RA = [
    rota([[-196, -7, 539.6, 3], [-222, -20, 535, 2.4], [-255, -27, 526, 2.1], [-290, -24, 512, 2.2], [-318, -10, 503.6, 2.8], [-338, -1, 497.4, 3.6]], { nome: 'Crista' }),
    rota([[-588, -19, 429.8, 3], [-615, -27, 422, 2.5], [-650, -29, 411, 2.4], [-690, -24, 402.5, 2.4], [-725, -9, 394, 2.8], [-752, 2, 388.2, 3.4]], { nome: 'Troncos gigantes' }),
    rota([[-1146, -4, 292.4, 3.2], [-1172, -20, 276, 3], [-1205, -33, 262, 3.2], [-1250, -33, 251, 3.2], [-1290, -24, 243.5, 3], [-1330, -10, 240, 3], [-1352, -5, 238, 4]], { nome: 'Fundo do cânion' }),
    rota([[-1640, -11, 158.6, 3.4], [-1662, -27, 155.4, 2.8], [-1695, -36, 150, 2.8], [-1735, -31, 142.5, 2.8], [-1772, -13, 129.5, 3.2], [-1792, 3, 115.5, 4.4]], { nome: 'Margem alta' }),
    rota([[-2030, 12.4, 64.2, 3.4], [-2052, 30, 63, 2.7], [-2090, 37, 55, 2.7], [-2135, 29, 44, 2.7], [-2175, 10, 38, 3], [-2200, -9, 33.6, 4]], { nome: 'Beco de cima' }),
  ];
  const RT = SE.rotas = [R0, ...RA]; R0.z0 = 1e9;
  /* formas da trilha: rampa que lança, degrau que cai, lombadas */
  const FO = []; const rampa = (r, z, c, h) => FO.push({ r, k: 'r', z0: z + c, z1: z, h: h * 1.35 }), degrau = (r, z, h, c = 42) => FO.push({ r, k: 'd', z0: z + c * 1.8, z1: z, h }), ondas = (r, z0, z1, a, p) => FO.push({ r, k: 'o', z0, z1, h: a, p });
  rampa(R0, -58, 9, 1.5); rampa(R0, -163.5, 11, 2.3); rampa(R0, -246, 9, 1.7); rampa(R0, -352, 12, 2.6); ondas(R0, -386, -424, .55, 9.5);
  rampa(R0, -498, 8, 1.4); ondas(R0, -588, -612, .45, 8); rampa(R0, -676, 9, 1.8); rampa(R0, -768, 9, 1.7); ondas(R0, -846, -872, .5, 8.5); rampa(R0, -906, 11, 2.2); degrau(R0, -1004, 7, 34);
  rampa(R0, -1061, 9, 1.7); degrau(R0, -1212, 6, 30); rampa(R0, -1299, 10, 2.5); degrau(R0, -1392, 8, 32); rampa(R0, -1452, 11, 2.4);
  degrau(R0, -1594, 11, 44); ondas(R0, -1640, -1664, .4, 8); rampa(R0, -1706, 9, 1.6); degrau(R0, -1779, 15, 48); rampa(R0, -1842, 10, 2); rampa(R0, -1930, 11, 2.4);
  rampa(R0, -2034, 9, 1.7); ondas(R0, -2094, -2120, .45, 8.5); rampa(R0, -2186, 10, 2); rampa(R0, -2286, 11, 2.3); degrau(R0, -2345, 6, 30);
  rampa(R0, -2452, 13, 2.2); rampa(R0, -2540, 14, 2.6); rampa(R0, -2626, 15, 3);
  rampa(RA[0], -272, 9, 2); rampa(RA[1], -668, 8, 1.6); rampa(RA[2], -1236, 9, 1.8); degrau(RA[3], -1752, 7, 24); rampa(RA[4], -2112, 9, 1.8);
  /* fendas que cortam a montanha de lado a lado: [z começo, z fim, fundo, alcance] */
  const FE = [[-165.1, -171.4, 34, 46], [-1097, -1135, 58, 260], [-1300.6, -1305.8, 22, 26]]; SE.fendas = FE;
  for (const r of RT) { const fs = FO.filter(f => f.r === r); r.y = z => { let y = r.y0(z); for (const f of fs) { if (z > f.z0 || z < f.z1 - .9) continue; const t = (f.z0 - z) / (f.z0 - f.z1); if (f.k === 'o') { const e = sm(0, .15, t) * sm(1, .85, t); y += f.h * Math.sin((f.z0 - z) / f.p * 2 * PI) * e; } else if (f.k === 'r') y += z >= f.z1 ? f.h * Math.pow(clamp(t, 0, 1), 1.7) : f.h * Math.max(0, 1 - (f.z1 - z) / .9); else y += z >= f.z1 ? f.h * sm(0, 1, t) : f.h * Math.max(0, 1 - (f.z1 - z) / .9); } return y; }; }
  SE.formas = FO; SE.rampas = FO.filter(f => f.k !== 'o').map(f => ({ r: f.r, z: f.z1, k: f.k, h: f.h }));

  /* ================= encostas: o que há de cada lado da trilha em cada altura da serra ================= */
  const EN = [[60, -.6, 2, -1.2, 260, -.6, 2, -1.3, 420], [0, -.5, 2, -1.3, 260, -.5, 2, -1.45, 420], [-300, -.4, 2, -1.1, 200, -.45, 2, -1.25, 350], [-425, .15, 4, .32, 90, -.25, 4, -.5, 300], [-560, .20, 4, .5, 130, -.16, 4, -.42, 280], [-950, .24, 4, .6, 150, -.18, 4, -.5, 230], [-1030, .7, 1.4, 2.5, 110, -.7, 1.4, -2.3, 95], [-1440, .6, 1.5, 2.2, 120, -.6, 1.6, -1.7, 90], [-1530, .4, 3, .75, 110, .34, 3, .5, 40], [-1900, .34, 3, .62, 90, .22, 3, .26, 20], [-1990, .12, 5, .34, 90, -.06, 5, -.28, 60], [-2340, .10, 7, .25, 60, -.05, 7, -.2, 40], [-2500, .06, 9, .12, 26, 0, 9, -.08, 16], [-2650, 0, 9, .004, 1, 0, 9, -.004, 1], [-2900, 0, 9, .004, 1, 0, 9, -.004, 1]];
  const EV = new Float64Array(9); let evZ = 1e9; const enc = z => { if (z === evZ) return EV; evZ = z; let i = 0; while (i < EN.length - 2 && z < EN[i + 1][0]) i++; const a = EN[i], b = EN[i + 1], t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1); for (let k = 1; k < 9; k++) EV[k] = a[k] + (b[k] - a[k]) * t; return EV; };
  const TR = [0, 0, 0, 0, 0, 0].map(() => ({ on: false, x: 0, y: 0, w: 0, b: 0 })); let trZ = 1e9; const trilhas = z => { if (z === trZ) return TR; trZ = z; for (let i = 0; i < RT.length; i++) { const r = RT[i], o = TR[i]; o.on = z <= r.z0 && z >= r.z1; if (!o.on && i) continue; o.x = r.x(z); o.y = r.y(z); o.w = r.w(z); o.b = clamp(-r.curva(z) * 13, -.36, .36) * (i ? .7 : 1) * (1 - .6 * sm(-1480, -1510, z) * sm(-1980, -1950, z)) * sm(-2470, -2400, z) * sm(-6, -40, z); } return TR; };
  /* o rio: um leito raso que cruza a trilha de um lado para o outro */
  const rio = z => z < -1486 && z > -1972 ? R0.x(z) + 3.1 * Math.tanh(2.4 * Math.sin(z * .021)) : 1e9; SE.rio = rio; const largRio = z => (1.7 + .9 * vn(z * .06, 3) + 3.4 * Math.max(sm(-1590, -1600, z) * sm(-1622, -1608, z), sm(-1776, -1786, z) * sm(-1812, -1796, z))) * sm(-1486, -1498, z) * sm(-1972, -1960, z); SE.largRio = largRio; const LEITO = .46;
  const inf = { e: 0, r: 0, d: 0, lado: 1 }; /* o que a última conta descobriu: distância da borda da trilha mais perto, qual trilha, distância do meio */
  function altura(x, z, fino = true, cheio = false) {
    const R = trilhas(z), E = enc(z), pico = sm(-440, -330, z), can = sm(-1000, -1040, z) * sm(-1490, -1440, z), cid = sm(-2560, -2650, z); let num = 0, den = 0, me = 1e9;
    for (let i = 0; i < R.length; i++) {
      const r = R[i]; if (!r.on && i) continue; const d = x - r.x, ad = Math.abs(d), e = Math.max(0, ad - r.w), s = d < 0 ? 1 : 5, m1 = E[s], e1 = E[s + 1], m2 = E[s + 2], A = E[s + 3]; if (e < me) { me = e; inf.e = e; inf.r = i; inf.d = d; inf.lado = d < 0 ? -1 : 1; }
      let h = r.y + r.b * clamp(d, -r.w - 1.5, r.w + 1.5); if (e > 0) { const f = Math.max(0, e - e1), dir = s === 5; h += m1 * Math.min(e, e1) + (m2 < 0 ? -1 : 1) * A * (1 - Math.exp(-Math.abs(m2) * f / A)); if (dir) h -= Math.max(0, e - 170) * .5 * sm(-2500, -1900, z); else h += 170 * sm(110, 520, e) * (.35 + cris(x * .0021 + 3, z * .0021, 4)) * sm(-2700, -2100, z) - pico * 60 * sm(60, 300, e); if (r.b * (dir ? 1 : -1) > .1) h += .5 * sm(0, 1.6, e); }
      const w = 1 / ((e + .35) * (e + .35)); num += h * w; den += w;
    }
    let h = num / den; const e = me, fora = sm(0, 5, e), lon = sm(3, 40, e);
    if (e > .4) h += (fb(x * .045, z * .045, fino ? 4 : 2) * (1.2 + 8 * lon) + fb(x * .0085 + 7, z * .0085, 3) * 46 * sm(30, 220, e)) * fora * (1 - cid) + (pico + can) * (cris(x * .06, z * .06, fino ? 4 : 2) - .55) * (2.6 + 8 * lon) * fora;
    if (fino && !cheio && z < -1486 && z > -1972) h -= LEITO * sm(.7, -.7, Math.abs(x - rio(z)) - largRio(z));
    if (fino) h += fb(x * .55 + 3, z * .55, 2) * mix(.10 + .10 * pico + .05 * can, .35, fora) * sm(-2420, -2370, z);
    for (const [a, b, f, al] of FE) if (z < a + 3 && z > b - 3) { const k = (z <= a ? 1 : z > a ? 1 - (z - a) / 1.1 : 1), k2 = z >= b ? 1 : 1 - (b - z) / 1.1, g = Math.max(0, Math.min(k, k2, 1)); if (g > 0) h -= g * f * (1 - sm(al * .6, al, Math.abs(x - R[0].x))) * (.72 + .28 * sm(0, .4, Math.min(a - z, z - b) / (a - b))); }
    h -= sm(-2636, -2650, z) * sm(.2, 1.2, e) * 1.6; return Math.max(h, x > 60 ? -66 : -61.5);
  }
  /* ================= malha guardada de metro em metro: é nela que se pisa e é ela que se vê ================= */
  const NX = XM * 2 + 1, NZ = Z0 - Z1 + 1, G = new Float32Array(NX * NZ), B0 = new Uint8Array(NX * NZ), BE = new Float32Array(NX * NZ); SE.G = G;
  for (let k = 0; k < NZ; k++) { const z = Z0 - k; for (let i = 0; i < NX; i++) { const v = k * NX + i, x = i - XM; G[v] = altura(x, z); BE[v] = inf.e; B0[v] = inf.r; } }
  const h = (x, z) => { let u = x + XM, v = Z0 - z; if (u < 0 || v < 0 || u >= NX - 1 || v >= NZ - 1) return u < -40 || u > NX + 40 ? -999 : altura(x, z); const i = u | 0, k = v | 0, a = k * NX + i; u -= i; v -= k; const p = G[a], q1 = G[a + 1], r = G[a + NX], s = G[a + NX + 1]; return u + v < 1 ? p + (q1 - p) * u + (r - p) * v : s + (r - s) * (1 - u) + (q1 - s) * (1 - v); };
  const bil = (A, x, z) => { let u = clamp(x + XM, 0, NX - 1.001), v = clamp(Z0 - z, 0, NZ - 1.001); const i = u | 0, k = v | 0, a = k * NX + i; u -= i; v -= k; return (A[a] * (1 - u) + A[a + 1] * u) * (1 - v) + (A[a + NX] * (1 - u) + A[a + NX + 1] * u) * v; };
  const g = (x, z, o) => { o.x = clamp((h(x + .8, z) - h(x - .8, z)) / 1.6, -3, 3); o.z = clamp((h(x, z + .8) - h(x, z - .8)) / 1.6, -3, 3); return o; };
  const borda = (x, z) => bil(BE, x, z), GG = { x: 0, z: 0 };
  /* pisos: a mesma conta serve ao pé, ao som e à pintura do chão. Pesos: rocha, cascalho, terra, mato, folhas, lama, seixos, musgo */
  const NOMES = ['rocha', 'cascalho', 'terra', 'mato', 'folhas', 'lama', 'seixos', 'rocha'], PE = new Float32Array(8);
  const poca = (x, z) => { let m = 0; for (const l of SE.lama) { const dz = Math.abs(z - l.z) / l.c, dx = Math.abs(x - l.x) / l.w; if (dz < 1.2 && dx < 1.2) m = Math.max(m, sm(1.05, .7, Math.hypot(dx, dz) + (vn(x * .7, z * .7) - .5) * .35)); } return m; };
  function pesos(x, z, e, incl, y) {
    const w = PE; w.fill(0); const n = vn(x * .23, z * .23), n2 = vn(x * .05 + 9, z * .05), tr = 1 - sm(-.3, 1.5, e + (n - .5) * 1.6), ing = sm(.75, 1.25, incl + (n - .5) * .4), pico = sm(-455, -390, z), flo = sm(-420, -470, z) * sm(-1010, -970, z), can = sm(-975, -1020, z) * sm(-1500, -1470, z), cac = sm(-1470, -1500, z) * sm(-1985, -1950, z), vil = sm(-1950, -1985, z);
    w[1] = tr * (pico * .9 + can * .5); w[0] = tr * (pico * .35 * sm(.45, .7, n2) + can * .5 + cac * .25); for (const c of SE.casc || []) if (Math.abs(z - c[0]) < c[4] * 1.5 + 3 && (x - c[5]) * c[1] > c[2] - 4) { const k = sm(c[4] * 1.5 + 3, c[4] * .8, Math.abs(z - c[0]) + (n - .5) * 4) * sm(c[2] - 4, c[2] - 1, (x - c[5]) * c[1]) * (1 - tr); w[7] += k * 3; w[0] += k * 2; } w[2] = tr * (flo + vil + .15 * can + .15 * cac); w[6] = tr * cac * .8;
    const f = 1 - tr, ve = f * (1 - ing); w[0] += f * ing * (pico + can * .8 + (flo + cac) * .35) + ve * pico * .35; w[7] += f * ing * (flo * .65 + cac * .65 + can * .2 + vil) + ve * (pico * .25 + can * .75); w[1] += ve * pico * .4 * n; w[4] += ve * (flo * mix(.95, .4, n2) + cac * .35); w[3] += ve * (flo * mix(.05, .6, n2) + cac * .65 + vil * 1 + pico * .25 * sm(.5, .7, n2) + can * .25);
    const lm = poca(x, z); if (lm > 0) { for (let i = 0; i < 8; i++) w[i] *= 1 - lm; w[5] += lm; } const rx = rio(z); if (rx < 1e8) { const d = Math.abs(x - rx) - largRio(z), k = sm(1.3, -.2, d + (n - .5)); if (k > 0) { for (let i = 0; i < 8; i++) w[i] *= 1 - k; w[6] += k; } }
    if (y < -57 && x > 50) { const k = sm(-57, -58.6, y); for (let i = 0; i < 8; i++) w[i] *= 1 - k; w[6] += k; } return w;
  }
  const naAgua = (x, z) => { const rx = rio(z); return rx < 1e8 && Math.abs(x - rx) < largRio(z) - .15; };
  const s = (x, z) => { if (z < -2374 && borda(x, z) < 1) return 'asfalto'; if (naAgua(x, z)) return 'agua'; g(x, z, GG); const w = pesos(x, z, borda(x, z), Math.hypot(GG.x, GG.z), h(x, z)); let m = 0; for (let i = 1; i < 8; i++) if (w[i] > w[m]) m = i; return m === 0 && z < -1486 && z > -1972 ? 'musgo' : NOMES[m]; };
  SE.terr = { h, g, s, freio: (x, z) => borda(x, z) > 1.6 ? .8 : 0 }; Object.assign(SE, { h, grad: g, borda, altura, inf, R0, RA, enc, vn, fb, trilhas });
  L.y0 = h(0, -1.5); L.quedaEm = (z, x) => { const zz = clamp(z, Z1, 4), a = trilhas(zz); let m = 1e9, d = 1e9; for (let i = 0; i < a.length; i++) if (a[i].on || !i) { const k = x === undefined ? 0 : Math.max(0, Math.abs(x - a[i].x) - a[i].w - 7); if (k < d - .01 || k <= d && a[i].y < m) { if (k < d - .01) m = 1e9; d = Math.min(d, k); m = Math.min(m, a[i].y); } } for (const [p, r] of FE) if (z < p + 2 && z > r - 2) return m - 12; return m - 15; }; L.perfil = () => -52; SE.desde = CID;
  SE.ver = () => { if (real) window.Serra.vista(T, q, SE, { Z0, Z1, XM, NX, NZ, G, BE, pesos, altura, clamp, mix, sm, vn, fb, rn }); }; SE.real = real; SE.pesos = pesos;
  return window.Serra.mapa(T, q, SE, { clamp, mix, sm, vn, fb, rn });
};
