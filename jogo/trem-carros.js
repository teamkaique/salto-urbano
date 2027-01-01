/* Trem Fora de Controle: os vagões. Cada tipo sai com desenho (peças juntadas por material) e com as caixas de colisão que a física usa.
   O trem anda para -z. zA é a traseira do vagão (o lado de onde a pessoa vem) e o vagão vai até zA - len. y = 0 é o topo do trilho.
   Tudo o que se pisa é caixa: teto, passarela, carga, bancos. O desenho pode ir para uma camada própria (vagão que se move, tomba ou cai).
   Os materiais (inox com reflexo da rua, chapa de carga, vidro, luz) estão em trem-materia.js; sem tela (robô de teste) só valem as caixas. */
window.TremCarros = function (T, q) {
  const { M, box, cyl, put, city, addBox } = q, PI = Math.PI, real = !!(city && city.vis), mix = (a, b, t) => a + (b - a) * t, MT = real ? city.tremMT || (city.tremMT = window.TremMateria(T, city, city.leve)) : null;
  const HEX = { tVerm: '#a8281f', tAmar: '#dd9c12', tAzul: '#1c4f98', tVerde: '#2f6348', tGraf: '#4a525b', tPreto: '#26292e', tBranco: '#dcdcd6', tMarrom: '#7a3a26', tFerr: '#8a4a2c', tCinza: '#8b9298', tC1: '#b04330', tC2: '#2a66a4', tC3: '#d89c26', tC4: '#38844f', tC5: '#868b92' }, cores = {}, cor = n => cores[n] || (cores[n] = city.C ? city.C(HEX[n] || '#ffffff') : null);
  /* acabamento: tudo passa por add(), que decide entre peça fixa e camada */
  const poe = (m, g, x, y, z, o) => { if (!real) return put(M[m] || m, g, x, y, z, o || {}); const [mt, c] = MT.acha(m, o && o.cor); return put(mt, g, x, y, z, { ...o, cor: c, cast: mt === MT.M.trLado ? true : mt === MT.M.trPeca && vizinho ? false : o && o.cast }); /* a lateral sai num lote só; nos trens em que ninguém anda, a miudeza também, e sem sombra: é metade dos desenhos e dos triângulos deles */ }; let vizinho = false;
  let add = poe;
  const P_ = (m, w, h, d, x, y, z, o) => add(m, box(w, h, d, o && o.tile || 2), x, y, z, o || {});
  const C_ = (m, r, h, x, y, z, o = {}) => add(m, cyl(r, h, o.seg || 12, o.r2 ?? r), x, y, z, o);
  /* ---------- formas ---------- */
  /* casca: perfil (pontos x, y) esticado ao longo do vagão, com curvas lisas. uv em metros: x ao longo do perfil, y ao longo do trem */
  function casca(pts, len, u0 = 0, n = 1) {
    const p = [], nr = [], uv = [], ix = [], ang = []; let L = 0; const seg = pts.slice(1).map((b, i) => { const a = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return { a, b, l, n: [-dy / l, dx / l] }; }); void ang;
    seg.forEach((s, i) => { const jn = (o, k) => { if (!o) return s.n; const d = o.n[0] * s.n[0] + o.n[1] * s.n[1]; if (d < .7) return s.n; const x = o.n[0] + s.n[0], y = o.n[1] + s.n[1], l = Math.hypot(x, y); return [x / l, y / l]; }, na = jn(seg[i - 1]), nb = jn(seg[i + 1]);
      for (let k = 0; k < n; k++) { const z0 = len / 2 - len * k / n, z1 = len / 2 - len * (k + 1) / n, o = p.length / 3; for (const [q, m, u] of [[s.a, na, L], [s.b, nb, L + s.l]]) for (const z of [z0, z1]) { p.push(q[0], q[1], z); nr.push(m[0], m[1], 0); uv.push(u0 + u, -z); } ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } L += s.l; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  }
  /* cubo com as quinas de cima chanfradas: a quina pega luz e o aparelho deixa de parecer caixote */
  function cubo(w, h, d, b = .06) {
    const p = [], nr = [], uv = [], ix = [], X = w / 2, Z = d / 2, a = X - b, c = Z - b, t = h / 2, s = t - b, f = -t, quad = (A, B, D, E, n, U, V) => { const o = p.length / 3; for (const q of [A, B, D, E]) { p.push(...q); nr.push(...n); } uv.push(0, 0, U / 2, 0, U / 2, V / 2, 0, V / 2); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }, r = Math.SQRT1_2;
    quad([-X, f, Z], [X, f, Z], [X, s, Z], [-X, s, Z], [0, 0, 1], w, h); quad([X, f, -Z], [-X, f, -Z], [-X, s, -Z], [X, s, -Z], [0, 0, -1], w, h); quad([X, f, Z], [X, f, -Z], [X, s, -Z], [X, s, Z], [1, 0, 0], d, h); quad([-X, f, -Z], [-X, f, Z], [-X, s, Z], [-X, s, -Z], [-1, 0, 0], d, h);
    quad([-X, s, Z], [X, s, Z], [a, t, c], [-a, t, c], [0, r, r], w, b); quad([X, s, -Z], [-X, s, -Z], [-a, t, -c], [a, t, -c], [0, r, -r], w, b); quad([X, s, Z], [X, s, -Z], [a, t, -c], [a, t, c], [r, r, 0], d, b); quad([-X, s, -Z], [-X, s, Z], [-a, t, c], [-a, t, -c], [-r, r, 0], d, b); quad([-a, t, c], [a, t, c], [a, t, -c], [-a, t, -c], [0, 1, 0], w, d);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  }
  const Q_ = (m, w, h, d, x, y, z, o = {}) => add(m, cubo(w, h, d, o.b), x, y, z, o);
  /* chapa plana com uv em metros. eixo: 1 e -1 são os lados do vagão, 2 e -2 a traseira (vista por quem vem) e a frente, 3 o topo */
  function chapa(eixo, w, h, U = w, V = h, u0 = 0) { const g = new T.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, u0 + a.getX(i) * U, a.getY(i) * V); if (eixo === 1) g.rotateY(PI / 2); else if (eixo === -1) g.rotateY(-PI / 2); else if (eixo === -2) g.rotateY(PI); else if (eixo === 3) g.rotateX(-PI / 2); return g; }
  const F_ = (m, eixo, w, h, x, y, z, o = {}) => add(m, chapa(eixo, w, h, o.U, o.V, o.u0), x, y, z, o);
  const luz = (m, w, h, d, x, y, z) => P_(m, w, h, d, x, y, z, { cast: false });
  /* roda: o aro e só a face de fora, que é a que aparece no vão escuro entre os trens */
  const roda = (x, z) => { for (const e of [-1, 1]) { add('tRoda', new T.CylinderGeometry(.46, .46, .14, 8, 1, true).rotateZ(PI / 2), x + e * .72, .46, z, { cast: false }); add('tRoda', new T.CircleGeometry(.46, 8).rotateY(e * PI / 2), x + e * .79, .46, z, { cast: false }); } };
  const truque = (x, zc) => { P_('tEsc', 2.3, .5, 3.0, x, .6, zc, { cast: false }); for (const e of [-1, 1]) Q_('tGraf', .16, .34, 2.6, x + e * 1.2, .62, zc, { cast: false }); for (const d of [-.95, .95]) roda(x, zc + d); };
  const engate = (x, z, s) => { P_('tEsc', .34, .3, .9, x, .98, z + s * .4, { cast: false }); };
  const escada = (x, y0, y1, z) => { for (const e of [-.22, .22]) P_('tAmar', .05, y1 - y0, .05, x, (y0 + y1) / 2, z + e, { cast: false }); for (let y = y0 + .3; y < y1; y += .42) P_('tAmar', .05, .04, .46, x, y, z, { cast: false }); };
  /* barreira listrada: tábuas em cavalete com lampiões que piscam de longe. Diz sem palavra: pule */
  function barreira(x, y, z, w, h, d) { for (const s of [-1, 1]) { const n = h > .95 ? 2 : 1; for (let k = 0; k < n; k++) add('trListra', box(w, h * (n > 1 ? .36 : .6), .07, 1), x, y + h * (n > 1 ? .28 + k * .48 : .6), z + s * (d / 2 - .04), {}); } for (const e of [-1, 1]) { Q_('tGraf', .1, h, d, x + e * (w / 2 - .12), y + h / 2, z); Q_('tEsc', .3, .12, d + .3, x + e * (w / 2 - .12), y + .06, z); C_('tEsc', .1, .08, x + e * (w / 2 - .25), y + h + .04, z, { seg: 8 }); C_('tLanterna', .11, .16, x + e * (w / 2 - .25), y + h + .15, z, { seg: 8, cast: false }); } }
  /* a carga solta do teto: aparelhos, antenas, ventiladores, barreiras e cabos. Cada item tem desenho e caixa */
  function teto(c, k, f, dx = 0, o = {}) {
    const z = mix(c.z0 - 1.5, c.z1 + 1.5, f), x = c.x + dx, y = c.top;
    if (k === 'ac') { c.bx(x - .95, y, z - 1.3, x + .95, y + .52, z + 1.3, { surf: 'metal' }); Q_('tPrataE', 1.9, .52, 2.6, x, y + .26, z, { b: .12 }); for (const d of [-.62, .62]) { C_('tEsc', .46, .04, x, y + .53, z + d, { seg: 18, cast: false }); C_('tGraf', .12, .06, x, y + .54, z + d, { seg: 10, cast: false }); for (const a of [0, 1.05, 2.1]) P_('tGraf', .86, .025, .035, x, y + .555, z + d, { ry: a, cast: false }); } for (const e of [-1, 1]) for (let i = -1.05; i <= 1.06; i += .3) P_('tEsc', .02, .2, .2, x + e * .955, y + .22, z + i, { cast: false }); }
    else if (k === 'ant') { c.bx(x - .2, y, z - .2, x + .2, y + .95, z + .2, { surf: 'metal', grab: false }); C_('tCabo', .03, 1.4, x, y + .7, z, { seg: 6 }); C_('tCabo', .02, .9, x + .3, y + .45, z + .2, { seg: 6 }); Q_('tPrataE', .44, .14, .44, x, y + .07, z); P_('tEsc', .6, .02, .02, x, y + 1.3, z, { cast: false }); luz('tLanterna', .06, .06, .06, x, y + 1.42, z); }
    else if (k === 'fan') { c.bx(x - .55, y, z - .55, x + .55, y + .36, z + .55, { surf: 'metal' }); C_('tPrataE', .56, .34, x, y + .17, z, { seg: 20, r2: .52 }); C_('tEsc', .44, .02, x, y + .345, z, { seg: 20, cast: false }); for (const a of [.6, 1.65, 2.7]) P_('tPrataE', .84, .03, .07, x, y + .36, z, { ry: a, cast: false }); }
    else if (k === 'caixa') { const h = o.h || 1.1, w = o.w || 1.3, d = o.d || 1.3; c.bx(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, { surf: 'metal' }); barreira(x, y, z, w, h, d); }
    else if (k === 'barra') { /* barreira baixa de lado a lado: pulo curto */ const h = o.h || .85, w = o.w || 2.3; c.bx(x - w / 2, y, z - .3, x + w / 2, y + h, z + .3, { surf: 'metal' }); barreira(x, y, z, w, h, .6); }
    else if (k === 'cabo') { /* barra listrada na altura do peito, em dois postes: passa deslizando */ const h = o.h || 1.05; c.bx(c.x - 1.5, y + h, z - .05, c.x + 1.5, y + h + .1, z + .05, { surf: 'metal', grab: false }); for (const e of [-1, 1]) { c.bx(c.x + e * 1.32 - .07, y, z - .07, c.x + e * 1.32 + .07, y + h + .2, z + .07, { surf: 'metal', grab: false }); add('trListra', box(.14, h + 1, .14, 1), c.x + e * 1.32, y + (h + 1) / 2, z, {}); Q_('tEsc', .4, .1, .7, c.x + e * 1.32, y + .05, z); C_('tLanterna', .13, .1, c.x + e * .8, y + h + .42, z + .09, { rx: PI / 2, seg: 12, cast: false }); } add('trListra', box(2.7, .62, .1, 1), c.x, y + h + .36, z, {}); }
    else if (k === 'elev') { /* casa de equipamento: degrau de .9 m na largura do teto, com venezianas, para subir e descer correndo */ const h = o.h || .9, l = o.l || 3.6; c.bx(c.x - 1.15, y, z - l / 2, c.x + 1.15, y + h, z + l / 2, { surf: 'metal' }); Q_('tPrataE', 2.3, h, l, c.x, y + h / 2, z, { b: .1 }); for (const e of [-1, 1]) { for (let i = -l / 2 + .4; i < l / 2 - .3; i += .5) { P_('tEsc', .02, h * .5, .36, c.x + e * 1.155, y + h * .48, z + i, { cast: false }); } luz('tAmbar', .02, .05, l - .4, c.x + e * 1.16, y + h - .16, z); } for (const s of [-1, 1]) add('trListra', box(2.1, .16, .02, 1), c.x, y + h - .2, z + s * (l / 2 + .005), { cast: false }); C_('tEsc', .5, .03, c.x, y + h + .015, z, { seg: 20, cast: false }); for (const a of [.3, 1.35, 2.4]) P_('tPrataE', .94, .03, .06, c.x, y + h + .035, z, { ry: a, cast: false }); }
    else if (k === 'panto') { /* pantógrafo abaixado: base baixa com isoladores e os braços dobrados em losango */ c.bx(x - .8, y, z - .7, x + .8, y + .42, z + .7, { surf: 'metal', grab: false }); Q_('tGraf', 1.5, .1, 1.3, x, y + .06, z); for (const e of [-1, 1]) for (const d of [-1, 1]) C_('tC1', .08, .26, x + e * .62, y + .22, z + d * .5, { seg: 8, r2: .05 }); for (const e of [-1, 1]) { P_('tC1', .045, .045, 1.7, x + e * .5, y + .33, z, { rx: .12, cast: false }); P_('tC1', .045, .045, 1.4, x + e * .5, y + .38, z - .1, { rx: -.2, cast: false }); } P_('tPrata', 1.8, .05, .12, x, y + .44, z - .7, { cast: false }); }
    else if (k === 'resist') { /* resistências de freio: grade larga e baixa, quente (passa por cima) */ c.bx(x - .9, y, z - 1.1, x + .9, y + .5, z + 1.1, { surf: 'metal' }); Q_('tGraf', 1.8, .5, 2.2, x, y + .25, z, { b: .08 }); for (let i = -.8; i <= .81; i += .2) P_('tEsc', 1.5, .02, .1, x, y + .505, z + i, { cast: false }); luz('tLanterna', 1.3, .03, .03, x, y + .3, z + 1.11); }
    return c;
  }
  const VEIO = { teto };
  const branco = () => city.C ? cor('_') : null;
  /* perfis de teto: metade direita, espelhada */
  const arco = m => [...m.map(([x, y]) => [-x, y]), ...m.slice().reverse().filter(p => p[0] > 0)];
  const TETO_P = arco([[1.55, 3.5], [1.52, 3.66], [1.42, 3.82], [1.26, 3.94], [1.02, 4.015], [.6, 4.045], [0, 4.05]]), TETO_D = arco([[1.55, 4.14], [1.52, 4.3], [1.42, 4.46], [1.26, 4.59], [1.02, 4.665], [.6, 4.695], [0, 4.7]]), TETO_B = arco([[1.52, 4.06], [1.5, 4.14], [1.4, 4.17], [0, 4.2]]), TETO_L = arco([[1.22, 3.95], [1.2, 4.1], [1.1, 4.24], [.92, 4.295], [0, 4.3]]);
  /* laterais, teto e pontas do carro de passageiros; os furos do teto (salão) deixam buracos */
  function corpoP(c, o, H = 2.6, prof = TETO_P, furos = []) {
    const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, l = L - .3; for (const e of [-1, 1]) { F_('trLado', e, l, 2.6, x + e * 1.55, 2.25, zc, { U: 22, V: 2.6 }); if (H > 3) F_('trLado', e, l, H - 2.6 + .0, x + e * 1.55, 3.55 + (H - 2.6) / 2, zc, { U: 22, V: 1.35, u0: 5.5, cast: false }); for (let k = -l / 2 + 2; k < l / 2 - 1; k += 5.4) luz('tAmbar', .03, .05, 1.7, x + e * 1.555, H + .84, zc + k); }
    let a = c.z0 - .15; for (const [z, f] of [...furos, [c.z1 + .15, 0]]) { const b = z + f / 2, d = a - b; if (d > .1) add('trTeto', casca(prof, d, -.17), x, 0, (a + b) / 2, {}); a = z - f / 2; }
    for (const [z, s, face] of [[c.z0 - .15, 1, o.ini], [c.z1 + .15, -1, o.fim]]) { const y1 = prof[prof.length >> 1][1]; if (face) { F_('trFrente', s * 2, 3.1, y1 - .95, x, .95 + (y1 - .95) / 2, z + s * .02, { U: 1, V: 1 }); continue; } P_('tPrataE', 3.06, H, .04, x, .95 + H / 2, z, { cast: false }); Q_('tBorr', 1.9, H - .1, .5, x, .95 + H / 2, z + s * .22, { b: .1, cast: false }); }
    P_('tEsc', 2.7, .6, L - 5.6, x, .72, zc, { cast: false }); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 3.1));
  }
  /* ===== tipos de vagão ===== */
  const TIPOS = {
    /* carro de passageiro em aço inox: teto curvo com nervuras, janelas acesas. int: tem salão por dentro, com rombo no teto e escotilha */
    pass: { len: 22, top: 4.05, faz(c, o) { const { x } = c;
      if (!o.int) { c.bx(x - 1.55, .95, c.z1, x + 1.55, 3.8, c.z0, { surf: 'metal' }); c.bx(x - 1.28, 3.8, c.z1 + .25, x + 1.28, 4.05, c.z0 - .25, { surf: 'metal', grab: false }); }
      const furos = [o.rombo, o.escotilha].filter(v => o.int && v != null).map(f => [mix(c.z0 - 2, c.z1 + 2, f), f === o.rombo ? 3.2 : 1.7]).sort((p, q) => q[0] - p[0]); corpoP(c, o, 2.6, TETO_P, furos);
      if (o.lanterna) for (const e of [-1, 1]) luz('tLanterna', .25, .18, .06, x + e * 1.1, 1.4, c.z0 + .02);
      /* passarela entre carros, na altura do teto: a pessoa passa sem pular */
      if (o.liga !== false && !o.fim) { c.bx(x - .75, 3.85, c.z1 - 1.02, x + .75, 4.0, c.z1 + .1, { surf: 'metal', grab: false }); Q_('tGraf', 1.5, .1, 1.4, x, 3.95, c.z1 - .5, { b: .02 }); for (const e of [-1, 1]) P_('tAmar', .06, .03, 1.3, x + e * .7, 4.005, c.z1 - .5, { cast: false }); }
      if (o.int) salao(c, o); },
    },
    /* dois andares: mais alto e mais comprido */
    dd: { len: 24, top: 4.7, faz(c, o) { const { x } = c;
      c.bx(x - 1.55, .95, c.z1, x + 1.55, 4.45, c.z0, { surf: 'metal' }); c.bx(x - 1.28, 4.45, c.z1 + .3, x + 1.28, 4.7, c.z0 - .3, { surf: 'metal', grab: false }); corpoP(c, o, 3.22, TETO_D);
      if (!o.fim) { c.bx(x - .75, 4.5, c.z1 - 1.02, x + .75, 4.65, c.z1 + .1, { surf: 'metal', grab: false }); Q_('tGraf', 1.5, .1, 1.4, x, 4.6, c.z1 - .5, { b: .02 }); } },
    },
    /* locomotiva diesel: capô com passadiço dos lados, cabine na frente, ventoinhas e escapamento no teto */
    loco: { len: 20, top: 4.3, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, t = cor(o.tinta || 'tVerm').clone().multiplyScalar(.62).lerp(new T.Color(.05, .055, .06), .25), zcab = c.z1 + 2.2, lh = L - 4.9, zh = c.z0 - .6 - lh / 2, T_ = { cor: t };
      c.bx(x - 1.55, .95, c.z1 + .6, x + 1.55, 1.65, c.z0 - .2, { surf: 'metal' }); c.bx(x - 1.2, 1.65, c.z1 + 4.2, x + 1.2, 4.3, c.z0 - .6, { surf: 'metal' }); c.bx(x - 1.5, 1.65, c.z1 + 1.6, x + 1.5, 4.42, c.z1 + 4.2, { surf: 'metal' }); c.bx(x - 1.4, 1.65, c.z1 + .6, x + 1.4, 2.7, c.z1 + 1.6, { surf: 'metal' });
      Q_('tEsc', 3.1, .7, L - .8, x, 1.3, zc, { b: .04 }); for (const e of [-1, 1]) { P_('tAmar', .02, .12, L - .9, x + e * 1.556, 1.52, zc, { cast: false }); add('trPecaT', chapa(e, lh, 2.35, lh, 2.35), x + e * 1.22, 2.82, zh, T_); }
      add('trPecaT', casca(TETO_L, lh, 0), x, 0, zh, T_); add('trPecaT', chapa(2, 2.44, 2.62), x, 2.95, c.z0 - .6, T_);
      /* cabine com quinas chanfradas, para-brisa inclinado e nariz */
      Q_('trPecaT', 3.0, 2.74, 2.6, x, 3.05, zcab + .7, { ...T_, b: .16 }); Q_('trPecaT', 2.7, 1.1, 1.1, x, 2.2, c.z1 + 1.1, { ...T_, b: .18 }); add('tVid', box(2.4, .85, .06), x, 3.62, c.z1 + 1.56, { rx: .12, cast: false }); P_('tEsc', .12, .9, .08, x, 3.62, c.z1 + 1.53, { cast: false }); for (const e of [-1, 1]) { P_('tVid', .04, .75, 1.3, x + e * 1.505, 3.55, zcab + .8, { cast: false }); P_('tEsc', .03, .95, 1.5, x + e * 1.5, 3.55, zcab + .8, { cast: false }); }
      for (const e of [-1, 1]) { for (let z = c.z0 - 1.4; z > c.z1 + 5; z -= 2.5) { P_('tEsc', .03, 1.4, 1.9, x + e * 1.225, 2.95, z - .9, { cast: false }); for (let y = 2.4; y < 3.6; y += .24) P_('tGraf', .05, .06, 1.86, x + e * 1.24, y, z - .9, { cast: false }); } P_('tBranco', .02, .34, lh, x + e * 1.225, 2.05, zh, { cast: false });
        P_('tAmar', .04, .04, L - 5, x + e * 1.5, 2.6, zc + 1.6, { cast: false }); for (let k = -L / 2 + 1; k < L / 2 - 5; k += 2.6) P_('tAmar', .04, 1.0, .04, x + e * 1.5, 2.1, zc - k, { cast: false });
        luz('tLuz', .34, .24, .06, x + e * .7, 2.35, c.z1 + .54); luz('tLuz', .2, .2, .06, x + e * .5, 4.0, c.z0 - .57); luz('tLanterna', .2, .14, .06, x + e * .95, 1.9, c.z0 - .57); }
      luz('tLuz', .6, .2, .06, x, 4.2, c.z1 + 1.55); add('trListra', box(2.9, .6, .1, 1), x, .75, c.z1 + .5, {}); add('trListra', box(2.9, .5, .1, 1), x, 1.3, c.z0 - .35, {});
      for (const k of [.15, .32, .5]) { const z = mix(c.z0, c.z1 + 4.2, k); C_('tGraf', .66, .14, x, 4.35, z, { seg: 20, r2: .62 }); C_('tEsc', .55, .02, x, 4.425, z, { seg: 20, cast: false }); for (const a of [0, 1.05, 2.1]) P_('tPrataE', 1.08, .03, .07, x, 4.44, z, { ry: a + k * 9, cast: false }); }
      Q_('tEsc', .6, .42, 1.0, x, 4.5, mix(c.z0, c.z1, .78)); c.bx(x - .3, 4.3, mix(c.z0, c.z1, .78) - .5, x + .3, 4.72, mix(c.z0, c.z1, .78) + .5, { surf: 'metal', grab: false }); for (const d of [-.15, 0, .15]) C_('tPrata', .05, .36, x + .45 + d, 4.52, zcab + .4, { rx: PI / 2, seg: 8, r2: .09, cast: false });
      for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 3.4)); engate(x, c.z1, 1); },
    },
    /* vagão fechado de carga: chapa ondulada, porta de correr, passadiço antiderrapante no teto e escada nas pontas */
    box: { len: 17, top: 4.2, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, t = cor(o.tinta || 'tMarrom'), T_ = { cor: t };
      c.bx(x - 1.52, 1.15, c.z1 + .1, x + 1.52, 4.2, c.z0 - .1, { surf: 'metal' }); for (const e of [-1, 1]) { F_('trCarga', e, L - .2, 2.95, x + e * 1.5, 2.6, zc, { ...T_, V: 2.6 }); Q_('trPecaT', .1, 2.7, 3.0, x + e * 1.53, 2.55, zc - .4, { ...T_, b: .03 }); for (const d of [-1, 0, 1]) P_('tEsc', .04, 2.5, .06, x + e * 1.59, 2.55, zc - .4 + d * .95, { cast: false }); P_('tGraf', .06, .12, 6.6, x + e * 1.56, 4.0, zc - .4, { cast: false }); P_('tGraf', .05, .14, L - .2, x + e * 1.53, 1.16, zc, { cast: false }); escada(x + e * 1.56, 1.2, 4.1, c.z0 - .5); }
      for (const [z, s] of [[c.z0 - .1, 2], [c.z1 + .1, -2]]) F_('trCarga', s, 3.0, 2.95, x, 2.6, z, { ...T_, V: 2.6 }); add('trTampo', casca(TETO_B, L - .2, -.1), x, 0, zc, T_); P_('tEsc', 2.5, .5, L - 4, x, .92, zc, { cast: false }); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 2.4)); engate(x, c.z0, -1); engate(x, c.z1, 1); },
    },
    /* tanque: cilindro com domo, passadiço em cima. Os ombros do cilindro também seguram quem pisa */
    tank: { len: 16, top: 3.6, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, t = cor(o.tinta || 'tPreto'), T_ = { cor: t };
      c.bx(x - .62, 1.0, c.z1 + .7, x + .62, 3.6, c.z0 - .7, { surf: 'metal' }); for (const e of [-1, 1]) c.bx(x + Math.min(e * .62, e * 1.42), 1.0, c.z1 + .9, x + Math.max(e * .62, e * 1.42), 3.22, c.z0 - .9, { surf: 'metal', grab: false });
      add('trPecaM', cyl(1.38, L - 1.8, 20), x, 2.22, zc, { ...T_, rx: PI / 2 }); for (const s of [-1, 1]) { const g = new T.SphereGeometry(1.38, 20, 5, 0, PI * 2, 0, PI / 2); g.scale(1, .5, 1); add('trPecaM', g, x, 2.22, zc + s * (L / 2 - .9), { ...T_, rx: s * PI / 2 }); }
      for (const k of [-.34, -.12, .12, .34]) C_('tPrataE', 1.41, .1, x, 2.22, zc + k * L, { rx: PI / 2, seg: 20, cast: false }); C_('tPrataE', .55, .42, x, 3.76, zc, { seg: 20 }); C_('tGraf', .6, .06, x, 3.97, zc, { seg: 20 }); c.bx(x - .55, 3.6, zc - .55, x + .55, 3.98, zc + .55, { surf: 'metal', grab: false });
      add('trTampo', chapa(3, 1.24, L - 2.0, 1.24, L - 2.0, .88), x, 3.605, zc, { cor: cor('tCinza') }); for (const e of [-1, 1]) { P_('tAmar', .05, .08, L - 2.0, x + e * .62, 3.62, zc, { cast: false }); P_('tAmar', .04, .04, L - 2.6, x + e * .72, 4.12, zc, { cast: false }); for (let k = -L / 2 + 1.5; k < L / 2 - 1; k += 2.6) P_('tAmar', .04, .6, .04, x + e * .72, 3.84, zc + k, { cast: false }); add('trListra', box(.02, .5, 1.8, 1), x + e * 1.385, 2.3, zc + 2, { cast: false }); }
      P_('tEsc', 2.4, .4, L - 1, x, .95, zc, { cast: false }); luz('tLanterna', .2, .14, .05, x + .9, 1.3, c.z0 - .3); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 2.2)); engate(x, c.z0, -1); engate(x, c.z1, 1); },
    },
    /* graneleiro: lados ondulados, tampas no teto */
    hopper: { len: 16, top: 3.9, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, t = cor(o.tinta || 'tCinza'), T_ = { cor: t };
      c.bx(x - 1.52, 1.6, c.z1 + .2, x + 1.52, 3.9, c.z0 - .2, { surf: 'metal' }); for (const e of [-1, 1]) { F_('trCarga', e, L - .4, 2.3, x + e * 1.5, 2.72, zc, { ...T_, V: 2.6 }); P_('tGraf', .1, .14, L - .3, x + e * 1.5, 3.84, zc, { cast: false }); } for (const [z, s] of [[c.z0 - .2, 2], [c.z1 + .2, -2]]) F_('trCarga', s, 3.0, 2.3, x, 2.72, z, { ...T_, V: 2.6 });
      add('trTampo', chapa(3, 3.0, L - .4), x, 3.87, zc, T_); for (const k of [-.3, 0, .3]) { add('trPecaT', new T.CylinderGeometry(1.4, .4, 1.2, 4, 1), x, 1.05, zc + k * L, { ...T_, ry: PI / 4, cast: false }); Q_('tPrataE', 1.5, .07, 3.4, x, 3.9, zc + k * L, { b: .03 }); for (const e of [-1, 1]) for (const d of [-1.2, 0, 1.2]) P_('tEsc', .18, .05, .1, x + e * .72, 3.94, zc + k * L + d, { cast: false }); }
      for (const s of [-1, 1]) { truque(x, zc + s * (L / 2 - 2)); escada(x + 1.54, 1.2, 3.8, zc + s * (L / 2 - .7)); } engate(x, c.z0, -1); engate(x, c.z1, 1); },
    },
    /* gôndola: caixa aberta. Pode-se cair dentro e correr pelo fundo */
    gond: { len: 16, top: 2.5, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, t = cor(o.tinta || 'tFerr'), T_ = { cor: t }, a = c.z1 + .1, b = c.z0 - .1;
      c.bx(x - 1.5, .9, a, x + 1.5, 1.15, b, { surf: 'metal' }); for (const e of [-1, 1]) c.bx(x + Math.min(e * 1.36, e * 1.5), 1.15, a, x + Math.max(e * 1.36, e * 1.5), 2.5, b, { surf: 'metal' }); for (const z of [a, b]) c.bx(x - 1.36, 1.15, Math.min(z, z + (z === a ? .14 : -.14)), x + 1.36, 2.5, Math.max(z, z + (z === a ? .14 : -.14)), { surf: 'metal' });
      for (const e of [-1, 1]) { F_('trCarga', e, L - .2, 1.6, x + e * 1.5, 1.7, zc, { ...T_, V: 2.6 }); F_('trCarga', -e, L - .2, 1.35, x + e * 1.36, 1.82, zc, { ...T_, V: 2.6 }); Q_('trPecaT', .22, .12, L - .1, x + e * 1.43, 2.45, zc, { ...T_, b: .03 }); }
      for (const [z, s] of [[a, 1], [b, -1]]) { F_('trCarga', s > 0 ? -2 : 2, 3.0, 1.6, x, 1.7, z, { ...T_, V: 2.6 }); F_('trCarga', s > 0 ? 2 : -2, 2.72, 1.35, x, 1.82, z + s * .14, { ...T_, V: 2.6 }); Q_('trPecaT', 3.0, .12, .2, x, 2.45, z + s * .07, { ...T_, b: .03 }); } add('trTampo', chapa(3, 2.74, L - .4), x, 1.155, zc, { cor: cor('tFerr') }); P_('tEsc', 2.9, .3, L - .2, x, .95, zc, { cast: false });
      for (let i = 0; i < 10; i++) { const e = i % 2 ? 1 : -1; Q_(['tFerr', 'tGraf', 'tPrataE'][i % 3], .4 + (i % 3) * .2, .16 + (i % 2) * .16, .5 + (i % 4) * .2, x + e * (.9 + (i * 37 % 10) / 40), 1.24, zc + (i - 4.5) * 1.45, { ry: i * .7, cast: false }); } for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 2)); engate(x, c.z0, -1); engate(x, c.z1, 1); },
    },
    /* plataforma com carga presa */
    flat: { len: 18, top: 1.3, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2;
      c.bx(x - 1.5, .95, c.z1 + .1, x + 1.5, 1.3, c.z0 - .1, { surf: 'madeira' }); add('trTampo', chapa(3, 3.0, L - .2), x, 1.305, zc, { cor: cor('tFerr') }); Q_('tGraf', 3.04, .34, L - .1, x, 1.13, zc, { b: .02 }); P_('tEsc', 1.2, .5, L - 3, x, .75, zc, { cast: false }); for (const e of [-1, 1]) for (let k = -L / 2 + 1; k < L / 2; k += 2) luz('tAmbar', .03, .06, .3, x + e * 1.53, 1.14, zc + k); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 2)); engate(x, c.z0, -1); engate(x, c.z1, 1);
      for (const [k, f] of o.carga || []) carga(c, k, f); },
    },
    /* vagão de dois contêineres empilhados, articulado: as pilhas ficam a menos de três metros uma da outra */
    stack: { len: 14, top: 5.8, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, n0 = o.cor ?? c.i, h = 2.6, cz = 12.2;
      c.bx(x - 1.5, .85, c.z1 + .1, x + 1.5, 1.2, c.z0 - .1, { surf: 'metal' }); c.bx(x - 1.26, 1.2, zc - cz / 2, x + 1.26, 5.8, zc + cz / 2, { surf: 'metal' });
      Q_('tGraf', 3.0, .5, L - .2, x, .95, zc, { b: .03 }); for (const e of [-1, 1]) P_('tAmar', .16, .9, cz, x + e * 1.42, 1.3, zc, { cast: false }); for (let n = 0; n < 2; n++) conteiner(x, .6 + n * h, zc, cz, COR_C[(n0 * 3 + n * 2 + 1) % 5], h); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 1.4)); },
    },
  };
  const COR_C = ['tC1', 'tC2', 'tC3', 'tC4', 'tC5'];
  function conteiner(x, y, zc, len, m, h = 2.6) {
    const T_ = { cor: cor(m) }; for (const e of [-1, 1]) F_('trCarga', e, len, h, x + e * 1.25, y + h / 2, zc, { ...T_, V: 2.6, u0: e > 0 ? 0 : 3 }); for (const s of [-1, 1]) F_('trCarga', s * 2, 2.5, h, x, y + h / 2, zc + s * len / 2, { ...T_, V: 2.6, u0: 1.5 }); { const g = chapa(3, 2.5, len, 2.6, len), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getY(i), a.getX(i)); add('trCarga', g, x, y + h, zc, T_); }
    for (const s of [-1, 1]) { P_('trPecaT', 2.54, .14, .16, x, y + h - .07, zc + s * (len / 2 - .07), { ...T_, cast: false }); for (const e of [-1, 1]) { P_('trPecaT', .14, h, .14, x + e * 1.22, y + h / 2, zc + s * (len / 2 - .05), { ...T_, cast: false }); Q_('tPrataE', .2, .14, .2, x + e * 1.18, y + h + .01, zc + s * (len / 2 - .1), { b: .02, cast: false }); } } for (const e of [-.75, -.25, .25, .75]) C_('tPrataE', .025, h - .2, x + e, y + h / 2, zc + len / 2 + .04, { seg: 6, cast: false }); for (const e of [-1, 1]) P_('trPecaT', .1, .12, len, x + e * 1.23, y + h - .04, zc, { ...T_, cast: false });
  }
  function carga(c, k, f) {
    const { x } = c, y = 1.3, z = mix(c.z0 - 1, c.z1 + 1, f);
    if (k === 'cont') { const len = 6.1; c.bx(x - 1.26, y, z - len / 2, x + 1.26, y + 2.6, z + len / 2, { surf: 'metal' }); conteiner(x, y, z, len, COR_C[(c.i + Math.round(f * 7)) % 5]); }
    else if (k === 'cont12') { const len = 12.2; c.bx(x - 1.26, y, z - len / 2, x + 1.26, y + 2.6, z + len / 2, { surf: 'metal' }); conteiner(x, y, z, len, COR_C[(c.i * 2 + 3) % 5]); }
    else if (k === 'caixas') { for (const [dx, dz, h] of [[-.6, -1, 1.2], [.6, -1, .8], [0, .4, 1.6], [-.5, 1.6, .9], [.55, 1.7, 1.25]]) { c.bx(x + dx - .55, y, z + dz - .6, x + dx + .55, y + h, z + dz + .6, { surf: 'madeira' }); Q_(['tC2', 'tMad', 'tC3', 'tMad', 'tC5'][Math.round(h * 10) % 5], 1.1, h, 1.2, x + dx, y + h / 2, z + dz, { b: .05 }); for (const d of [-.35, .35]) P_('tEsc', 1.12, h + .01, .05, x + dx, y + h / 2, z + dz + d, { cast: false }); } }
    else if (k === 'tubos') { c.bx(x - 1.3, y, z - 3, x + 1.3, y + 1.2, z + 3, { surf: 'metal' }); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { C_('tPrataE', .3, 6, x - .9 + i * .6 + r * .3, y + .3 + r * .5, z, { rx: PI / 2, seg: 14 }); C_('tEsc', .25, 6.02, x - .9 + i * .6 + r * .3, y + .3 + r * .5, z, { rx: PI / 2, seg: 12, cast: false }); } for (const d of [-2.2, 2.2]) P_('tAmar', 2.7, 1.3, .08, x, y + .65, z + d, { cast: false }); }
    else if (k === 'trator') { c.bx(x - 1.25, y, z - 2.6, x + 1.25, y + 1.6, z + 2.6, { surf: 'metal' }); c.bx(x - .9, y + 1.6, z - .5, x + .9, y + 3.0, z + 1.4, { surf: 'metal' }); Q_('tAmar', 1.7, 1.0, 3.4, x, y + 1.1, z - .9, { b: .14 }); Q_('tAmar', 1.8, 1.0, 1.9, x, y + 1.1, z + 1.5, { b: .1 }); Q_('tAmar', 1.8, 1.5, 1.9, x, y + 2.25, z + .45, { b: .14 }); P_('tVid', 1.82, .8, 1.5, x, y + 2.35, z + .45, { cast: false }); P_('tVid', 1.4, .8, 1.92, x, y + 2.35, z + .45, { cast: false }); for (const e of [-1, 1]) { Q_('tEsc', .5, .95, 5.2, x + e * 1.0, y + .47, z, { b: .3 }); for (const d of [-1.7, -.6, .6, 1.7]) C_('tGraf', .3, .06, x + e * 1.26, y + .45, z + d, { rz: PI / 2, seg: 12, cast: false }); } Q_('tPrataE', 2.6, 1.0, .3, x, y + .6, z - 2.7, { b: .05 }); luz('tAmbar', .2, .2, .2, x, y + 3.1, z + .45); }
    else if (k === 'tora') { c.bx(x - 1.35, y, z - 4, x + 1.35, y + 1.5, z + 4, { surf: 'madeira' }); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) C_('trTronco', .27, 8, x - 1.08 + i * .54 + r * .27, y + .27 + r * .47, z, { rx: PI / 2, seg: 10 }); for (const d of [-3, 0, 3]) for (const e of [-1, 1]) P_('tGraf', .08, 1.6, .08, x + e * 1.38, y + .8, z + d, { cast: false }); }
  }
  /* salão por dentro: piso, bancos dos dois lados, corredor no meio, luz no forro. rombo: buraco no teto (para entrar); escotilha: buraco com pilha de malas embaixo (para sair) */
  function salao(c, o) {
    const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, F = 1.25, H = 3.7, a = c.z1 + .1, b = c.z0 - .1;
    c.bx(x - 1.55, .9, a, x + 1.55, F, b, { surf: 'metal' }); for (const e of [-1, 1]) c.bx(x + Math.min(e * 1.33, e * 1.55), F, a, x + Math.max(e * 1.33, e * 1.55), H, b, { surf: 'metal' });
    for (const z of [a, b]) { const s = z === a ? 1 : -1; for (const e of [-1, 1]) c.bx(x + Math.min(e * .58, e * 1.33), F, Math.min(z, z + s * .12), x + Math.max(e * .58, e * 1.33), H, Math.max(z, z + s * .12), { surf: 'metal' }); c.bx(x - .58, 3.3, Math.min(z, z + s * .12), x + .58, H, Math.max(z, z + s * .12), { surf: 'metal', grab: false }); }
    const furos = [o.rombo, o.escotilha].filter(v => v != null).map(f => [mix(c.z0 - 2, c.z1 + 2, f), f === o.rombo ? 3.2 : 1.7]).sort((p, q) => q[0] - p[0]); let z0 = b;
    for (const [zf, l] of [...furos, [a - 1e3, 0]]) { const z1 = Math.max(a, zf + l / 2); if (z0 - z1 > .2) { c.bx(x - 1.45, H, z1, x + 1.45, 4.05, z0, { surf: 'metal' }); P_('tInt', 2.62, .04, z0 - z1, x, H - .02, (z0 + z1) / 2, { cast: false }); for (const e of [-1, 1]) luz('tTeto', .22, .03, z0 - z1 - .3, x + e * .55, H - .05, (z0 + z1) / 2); } z0 = zf - l / 2; }
    for (const [zf, l] of furos) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) P_('tPrata', .45, .05, .35 + (i % 3) * .22, x - 1.1 + i * .44, 4.0 - (i % 2) * .16, zf + s * l / 2, { rx: s * (.5 + (i % 3) * .35), rz: (i - 2) * .15, cast: false });
    if (o.escotilha != null) { const z = mix(c.z0 - 2, c.z1 + 2, o.escotilha); for (const [dx, dz, h] of [[0, 0, 1.05], [.55, .8, .6], [-.6, -.7, .5]]) { c.bx(x + dx - .45, F, z + dz - .4, x + dx + .45, F + h, z + dz + .4, { surf: 'madeira' }); Q_(h > 1 ? 'tC1' : 'tBanco', .9, h, .8, x + dx, F + h / 2, z + dz, { b: .08 }); } }
    /* bancos: de cada lado, deixando um corredor de um metro */
    for (let k = -L / 2 + 2.6; k < L / 2 - 2.4; k += 1.05) { const z = zc + k, ocupa = furos.some(([zf, l]) => Math.abs(z - zf) < l / 2 + .5) && o.escotilha != null && Math.abs(z - mix(c.z0 - 2, c.z1 + 2, o.escotilha)) < 1.6; if (ocupa) continue; for (const e of [-1, 1]) { c.bx(x + Math.min(e * .52, e * 1.32), F, z - .3, x + Math.max(e * .52, e * 1.32), F + .5, z + .3, { surf: 'madeira', grab: false }); Q_('tBanco', .78, .45, .55, x + e * .92, F + .23, z, { b: .06 }); Q_('tBanco', .78, .65, .12, x + e * .92, F + .7, z + .26, { b: .05 }); C_('tPrata', .02, 2.4, x + e * .5, F + 1.2, z + .26, { seg: 6, cast: false }); } }
    for (const [k, h] of o.malas || []) { const z = mix(c.z0 - 3, c.z1 + 3, k); c.bx(x - .45, F, z - .35, x + .45, F + h, z + .35, { surf: 'madeira' }); Q_('tC1', .9, h, .7, x, F + h / 2, z, { b: .08 }); }
    P_('tPisoI', 2.66, .05, L - .3, x, F + .02, zc, { cast: false }); for (const e of [-1, 1]) { P_('tInt', .04, 2.4, L - .3, x + e * 1.31, F + 1.25, zc, { cast: false }); P_('tJanV', .02, 1.15, L - 2.4, x + e * 1.28, 2.55, zc, { cast: false }); }
    if (o.liga !== false) { c.bx(x - .62, .95, c.z1 - 1.02, x + .62, F, c.z1 + .1, { surf: 'metal' }); for (const e of [-1, 1]) c.bx(x + Math.min(e * .62, e * .76), F, c.z1 - 1.02, x + Math.max(e * .62, e * .76), 3.45, c.z1 + .1, { surf: 'metal', grab: false }); c.bx(x - .76, 3.45, c.z1 - 1.02, x + .76, 3.7, c.z1 + .1, { surf: 'metal', grab: false }); }
  }
  /* monta um vagão. o.lay: nome da camada (desenho que se move junto) */
  function carro(tipo, x, zA, o = {}) {
    vizinho = !!o.viz;
    const d = TIPOS[tipo], len = o.len || d.len, c = { tipo, x, z0: zA, z1: zA - len, len, top: o.top ?? d.top, boxes: [], i: o.i || 0, o, lay: o.lay || '' };
    c.bx = (a, b, e, f, g, h, k = {}) => { const q = addBox(a, b, e, f, g, h, null, k); q.carro = c; c.boxes.push(q); return q; };
    if (city.em) city.em(c.lay); d.faz(c, o); for (const [k, f, dx, oo] of o.teto || []) teto(c, k, f, dx || 0, oo || {}); if (city.em) city.em('');
    return c;
  }
  void branco; return { carro, TIPOS, VEIO, conteiner, casca, cubo, chapa, MT, acha: real ? MT.acha : null, set add(f) { add = f; } };
};
