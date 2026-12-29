/* Trem Fora de Controle: os vagões. Cada tipo sai com desenho (peças juntadas por material) e com as caixas de colisão que a física usa.
   O trem anda para -z. zA é a traseira do vagão (o lado de onde a pessoa vem) e o vagão vai até zA - len. y = 0 é o topo do trilho.
   Tudo o que se pisa é caixa: teto, passarela, carga, bancos. O desenho pode ir para uma camada própria (vagão que se move, tomba ou cai). */
window.TremCarros = function (T, q) {
  const { M, box, cyl, put, city, addBox } = q, PI = Math.PI, real = !!(city && city.vis), mix = (a, b, t) => a + (b - a) * t;
  const novo = (n, f) => { if (!M[n]) { M[n] = f(); if (city.compart) city.compart.add(M[n]); } return M[n]; };
  const foto = (n, t, o) => novo(n, () => real ? city.vis.foto(t, o) : new T.MeshBasicMaterial());
  const liso = (n, c, o = {}) => novo(n, () => new T.MeshStandardMaterial({ color: city.C(c), roughness: .7, ...o }));
  const brilho = (n, c, e, k) => novo(n, () => new T.MeshStandardMaterial({ color: city.C(c), emissive: city.C(e), emissiveIntensity: k, roughness: .4 }));
  /* metais de verdade: chapa com reflexo, ferrugem nas peças de carga e tinta com verniz gasto */
  /* aço inox e tintas: lisos, com reflexo do céu (a sonda de reflexo do jogo faz o resto) */
  const metal = (n, c, mt, r) => liso(n, c, { metalness: mt, roughness: r });
  metal('tPrata', '#c9ced4', .88, .3); metal('tPrataE', '#8b9299', .8, .42); metal('tAzul', '#1d4f96', .45, .32); metal('tVerm', '#b8322a', .4, .36); metal('tAmar', '#e6ae1e', .35, .42); metal('tGraf', '#3b4046', .55, .45);
  foto('tFerr', 'ferrugem', { esc: .5, metal: .6, ferro: 1, livre: 1 });
  foto('tMarrom', 'ferrugem', { esc: .45, metal: .4, rug: .8, cor: '#c06a48', livre: 1 }); foto('tVerde', 'chapa', { esc: .5, metal: .4, rug: .6, cor: '#3d6a52', livre: 1 }); foto('tCinza', 'chapa', { esc: .5, metal: .5, rug: .55, cor: '#a3a9ae', livre: 1 });
  foto('tPreto', 'chapa', { esc: .5, metal: .6, rug: .42, cor: '#26292d' }); foto('tBranco', 'chapa', { esc: .5, metal: .4, rug: .45, cor: '#e6e6e0' });
  foto('tC1', 'chapa', { esc: .45, metal: .35, rug: .6, cor: '#b9452f', livre: 1, nerv: 1 }); foto('tC2', 'chapa', { esc: .45, metal: .35, rug: .6, cor: '#2c64a2', livre: 1, nerv: 1 }); foto('tC3', 'chapa', { esc: .45, metal: .35, rug: .6, cor: '#d7a02c', livre: 1, nerv: 1 }); foto('tC4', 'chapa', { esc: .45, metal: .35, rug: .6, cor: '#3e8653', livre: 1, nerv: 1 }); foto('tC5', 'chapa', { esc: .45, metal: .35, rug: .6, cor: '#80848b', livre: 1, nerv: 1 });
  foto('tMad', 'madeira', { esc: .8, cor: '#b08a62' }); foto('tPisoI', 'concretov', { esc: .5, cor: '#55585c' });
  liso('tEsc', '#1b1d20', { metalness: .55, roughness: .62 }); liso('tRoda', '#6b7076', { metalness: .92, roughness: .32 }); liso('tBorr', '#141414', { roughness: .95 });
  liso('tVid', '#0d1821', { metalness: .9, roughness: .06 }); liso('tInt', '#d8d1c2', { roughness: .8 }); liso('tBanco', '#284b7f', { roughness: .95 }); liso('tCabo', '#202020', { roughness: .6 });
  brilho('tJan', '#ffe3b0', '#ffcf8a', 1.25); brilho('tLuz', '#fff6e0', '#fff1cf', 4); brilho('tLanterna', '#ff3020', '#ff2010', 2.6); brilho('tTeto', '#fff7e8', '#fff2da', 2.2);
  const MAT = n => M[n], COR_C = ['tC1', 'tC2', 'tC3', 'tC4', 'tC5'];
  /* acabamento: tudo passa por add(), que decide entre peça fixa e camada */
  let add = (m, g, x, y, z, o) => put(MAT(m) || m, g, x, y, z, o || {});
  const P_ = (m, w, h, d, x, y, z, o) => add(m, box(w, h, d, o && o.tile || 2), x, y, z, o);
  const C_ = (m, r, h, x, y, z, o = {}) => add(m, cyl(r, h, o.seg || 14, o.r2 ?? r), x, y, z, o);
  const roda = (x, y, z) => { for (const e of [-1, 1]) { C_('tRoda', .46, .14, x + e * .72, y + .46, z, { rz: PI / 2, seg: 16 }); C_('tEsc', .2, .2, x + e * .78, y + .46, z, { rz: PI / 2, seg: 8 }); } };
  const truque = (x, zc) => { P_('tEsc', 2.25, .42, 2.7, x, .62, zc); P_('tEsc', .18, .3, 2.9, x - 1.02, .55, zc); P_('tEsc', .18, .3, 2.9, x + 1.02, .55, zc); for (const d of [-.95, .95]) roda(x, 0, zc + d); C_('tFerr', .14, .5, x - 1.02, .78, zc, { seg: 8 }); C_('tFerr', .14, .5, x + 1.02, .78, zc, { seg: 8 }); };
  const engate = (x, z, s) => { P_('tEsc', .3, .26, .7, x, .98, z + s * .3); P_('tFerr', .5, .4, .3, x, .98, z + s * .7); };
  const escada = (x, y0, y1, z, s) => { for (const e of [-.22, .22]) P_('tFerr', .05, y1 - y0, .05, x, (y0 + y1) / 2, z + e); for (let y = y0 + .3; y < y1; y += .38) P_('tFerr', .05, .04, .5, x, y, z, { cast: false }); };
  /* a carga solta do teto: aparelhos, antenas, ventiladores, caixas e cabos. Cada item tem desenho e caixa */
  function teto(c, k, f, dx = 0, o = {}) {
    const z = mix(c.z0 - 1.5, c.z1 + 1.5, f), x = c.x + dx, y = c.top;
    if (k === 'ac') { c.bx(x - .95, y, z - 1.3, x + .95, y + .52, z + 1.3, { surf: 'metal' }); P_('tPrataE', 1.9, .5, 2.6, x, y + .25, z); P_('tEsc', 1.6, .04, 2.2, x, y + .52, z, { cast: false }); for (const d of [-.7, 0, .7]) C_('tEsc', .32, .06, x, y + .53, z + d, { seg: 12 }); for (let i = -1.1; i <= 1.1; i += .22) P_('tEsc', 1.92, .03, .03, x, y + .38, z + i, { cast: false }); }
    else if (k === 'ant') { c.bx(x - .2, y, z - .2, x + .2, y + .95, z + .2, { surf: 'metal', grab: false }); C_('tCabo', .03, 1.4, x, y + .7, z, { seg: 6 }); C_('tCabo', .02, .9, x + .3, y + .45, z + .2, { seg: 6 }); P_('tPrataE', .4, .12, .4, x, y + .06, z); P_('tEsc', .6, .02, .02, x, y + 1.3, z, { cast: false }); }
    else if (k === 'fan') { c.bx(x - .55, y, z - .55, x + .55, y + .36, z + .55, { surf: 'metal' }); C_('tPrataE', .55, .34, x, y + .17, z, { seg: 18 }); C_('tEsc', .46, .04, x, y + .35, z, { seg: 18 }); P_('tEsc', .9, .03, .06, x, y + .37, z, { ry: .6, cast: false }); P_('tEsc', .9, .03, .06, x, y + .37, z, { ry: -.9, cast: false }); }
    else if (k === 'caixa') { const h = o.h || 1.1, w = o.w || 1.3, d = o.d || 1.3; c.bx(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, { surf: 'madeira' }); P_('tMad', w, h, d, x, y + h / 2, z); P_('tEsc', w + .02, .06, d + .02, x, y + h * .7, z, { cast: false }); }
    else if (k === 'cabo') { /* cabo esticado de lado a lado na altura do peito: passa deslizando */ const h = o.h || 1.05; c.bx(c.x - 1.5, y + h, z - .05, c.x + 1.5, y + h + .1, z + .05, { surf: 'metal', grab: false }); for (const e of [-1, 1]) { c.bx(c.x + e * 1.32 - .07, y, z - .07, c.x + e * 1.32 + .07, y + h + .2, z + .07, { surf: 'metal', grab: false }); C_('tFerr', .06, h + .2, c.x + e * 1.32, y + (h + .2) / 2, z, { seg: 8 }); } C_('tCabo', .035, 2.7, c.x, y + h + .05, z, { rz: PI / 2, seg: 6 }); P_('tAmar', .5, .08, .05, c.x, y + h + .05, z, { cast: false }); }
    else if (k === 'elev') { /* casa de equipamento: degrau de .9 m na largura do teto, com venezianas, para subir e descer correndo */ const h = o.h || .9, l = o.l || 3.6; c.bx(c.x - 1.15, y, z - l / 2, c.x + 1.15, y + h, z + l / 2, { surf: 'metal' }); P_('tCinza', 2.3, h, l, c.x, y + h / 2, z); P_('tPrataE', 2.36, .05, l + .06, c.x, y + h, z, { cast: false }); for (const e of [-1, 1]) { for (let i = -l / 2 + .35; i < l / 2 - .2; i += .18) P_('tEsc', .02, h * .55, .06, c.x + e * 1.16, y + h * .5, z + i, { cast: false }); P_('tAmar', .02, .07, l, c.x + e * 1.16, y + h - .1, z, { cast: false }); } for (const s of [-1, 1]) P_('tAmar', 2.32, .06, .02, c.x, y + h - .03, z + s * (l / 2 + .005), { cast: false }); C_('tEsc', .38, .06, c.x, y + h + .03, z, { seg: 16 }); C_('tGraf', .3, .02, c.x, y + h + .065, z, { seg: 16 }); }
    else if (k === 'panto') { /* pantógrafo abaixado: base baixa com isoladores e os braços dobrados em losango */ c.bx(x - .8, y, z - .7, x + .8, y + .42, z + .7, { surf: 'metal', grab: false }); P_('tGraf', 1.5, .1, 1.3, x, y + .06, z); for (const e of [-1, 1]) for (const d of [-1, 1]) { C_('tBranco', .07, .28, x + e * .62, y + .22, z + d * .5, { seg: 8 }); C_('tEsc', .1, .03, x + e * .62, y + .31, z + d * .5, { seg: 8 }); } for (const e of [-1, 1]) { P_('tFerr', .04, .04, 1.7, x + e * .5, y + .33, z, { rx: .12, cast: false }); P_('tFerr', .04, .04, 1.4, x + e * .5, y + .38, z - .1, { rx: -.2, cast: false }); } P_('tGraf', 1.8, .05, .12, x, y + .44, z - .7, { cast: false }); P_('tPrataE', 1.4, .04, .05, x, y + .47, z - .7, { cast: false }); }
    else if (k === 'resist') { /* resistências de freio: grade larga e baixa, quente (passa por cima) */ c.bx(x - .9, y, z - 1.1, x + .9, y + .5, z + 1.1, { surf: 'metal' }); P_('tEsc', 1.8, .5, 2.2, x, y + .25, z); for (let i = -.95; i <= .95; i += .12) P_('tGraf', 1.82, .03, .04, x, y + .5, z + i, { cast: false }); P_('tVerm', 1.84, .06, .04, x, y + .44, z - 1.11, { cast: false }); }
    return c;
  }
  /* o que todo teto de passageiro tem e não muda a pisada: eletroduto, calha, respiros e tampa de inspeção */
  function miudos(c, top, L, zc) { const x = c.x; for (const e of [-1, 1]) { C_('tPrataE', .045, L - 2.4, x + e * .58, top + .04, zc, { rx: PI / 2, seg: 6, cast: false }); P_('tGraf', .06, .06, L - .8, x + e * 1.2, top - .02, zc, { cast: false }); for (let k = -L / 2 + 1.6; k < L / 2 - 1.2; k += 1.4) P_('tEsc', .16, .05, .08, x + e * .58, top + .02, zc + k, { cast: false }); }
    let i = 0; for (let k = -L / 2 + 2.4; k < L / 2 - 2; k += 3.1, i++) { const e = i % 2 ? 1 : -1; P_('tEsc', .44, .09, .6, x + e * .86, top + .04, zc + k, { cast: false }); for (const d of [-.18, 0, .18]) P_('tGraf', .46, .02, .04, x + e * .86, top + .09, zc + k + d, { cast: false }); }
    for (const k of [-.3, .3]) { P_('tGraf', .9, .025, .03, x, top + .012, zc + k * L - .5, { cast: false }); P_('tGraf', .9, .025, .03, x, top + .012, zc + k * L + .5, { cast: false }); P_('tGraf', .03, .025, 1, x - .45, top + .012, zc + k * L, { cast: false }); P_('tGraf', .03, .025, 1, x + .45, top + .012, zc + k * L, { cast: false }); } }
  const VEIO = { teto };
  /* ===== tipos de vagão ===== */
  const TIPOS = {
    /* carro de passageiro em aço inox: teto arredondado, faixa azul, janelas escuras. int: tem salão por dentro, com rombo no teto e escotilha */
    pass: { len: 22, top: 4.05, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2;
      if (!o.int) { c.bx(x - 1.45, .95, c.z1, x + 1.45, 3.8, c.z0, { surf: 'metal' }); c.bx(x - 1.22, 3.8, c.z1 + .25, x + 1.22, 4.05, c.z0 - .25, { surf: 'metal', grab: false }); }
      P_('tPrata', 2.9, 2.6, L - .2, x, 2.45, zc); P_('tVid', 2.94, .78, L - 2.4, x, 2.78, zc); for (let k = -L / 2 + 2.2; k < L / 2 - 2; k += 1.62) for (const e of [-1, 1]) P_('tPrata', .03, .8, .16, x + e * 1.475, 2.78, zc + k, { cast: false });
      P_('tAzul', 2.95, .2, L - .2, x, 2.2, zc, { cast: false }); P_('tVerm', 2.955, .07, L - .2, x, 2.04, zc, { cast: false });
      for (const s of [-1, 1]) { const zd = zc + s * (L / 2 - 1.5); for (const e of [-1, 1]) { P_('tPrataE', .03, 2.15, 1.3, x + e * 1.47, 2.2, zd, { cast: false }); P_('tVid', .035, .7, .5, x + e * 1.472, 2.75, zd, { cast: false }); } P_('tBorr', 2.1, 2.5, .5, x, 2.45, s > 0 ? c.z0 + .1 : c.z1 - .1); }
      if (!o.int) { P_('tPrataE', 2.4, .22, L - .5, x, 3.92, zc); for (const e of [-1, 1]) P_('tPrataE', .42, .2, L - .5, x + e * 1.27, 3.82, zc, { rz: -e * .42 }); for (let k = -L / 2 + 1; k < L / 2 - .5; k += 2.2) P_('tPrata', 2.42, .03, .05, x, 4.04, zc + k, { cast: false }); miudos(c, 4.03, L, zc); }
      P_('tEsc', 2.4, .55, L - 5.5, x, .92, zc); for (const k of [-.25, .2]) P_('tGraf', 1.6, .5, 2.4, x, .9, zc + k * L); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 3.1));
      if (o.lanterna) for (const e of [-1, 1]) P_('tLanterna', .25, .18, .06, x + e * 1.1, 1.4, c.z0 + .02, { cast: false });
      /* passarela entre carros, na altura do teto: a pessoa passa sem pular */
      if (o.liga !== false) { c.bx(x - .75, 3.85, c.z1 - 1.02, x + .75, 4.0, c.z1 + .1, { surf: 'metal', grab: false }); P_(M.grade || 'tEsc', 1.5, .1, 1.1, x, 3.94, c.z1 - .5); }
      if (o.int) salao(c, o); },
    },
    /* dois andares: mais alto e mais comprido */
    dd: { len: 24, top: 4.7, faz(c) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2;
      c.bx(x - 1.45, .95, c.z1, x + 1.45, 4.45, c.z0, { surf: 'metal' }); c.bx(x - 1.22, 4.45, c.z1 + .3, x + 1.22, 4.7, c.z0 - .3, { surf: 'metal', grab: false });
      P_('tPrata', 2.9, 3.3, L - .2, x, 2.8, zc); for (const y of [2.05, 3.45]) P_('tVid', 2.94, .7, L - 3, x, y, zc); P_('tAzul', 2.95, .22, L - .2, x, 2.75, zc, { cast: false });
      P_('tPrataE', 2.4, .25, L - .6, x, 4.58, zc); miudos(c, 4.7, L, zc); for (const e of [-1, 1]) P_('tPrataE', .45, .22, L - .6, x + e * 1.27, 4.46, zc, { rz: -e * .45 }); P_('tEsc', 2.4, .5, L - 6, x, .9, zc); for (const s of [-1, 1]) { truque(x, zc + s * (L / 2 - 3)); P_('tBorr', 2.1, 3.1, .5, x, 2.8, s > 0 ? c.z0 + .1 : c.z1 - .1); }
      c.bx(x - .75, 4.5, c.z1 - 1.02, x + .75, 4.65, c.z1 + .1, { surf: 'metal', grab: false }); P_(M.grade || 'tEsc', 1.5, .1, 1.1, x, 4.59, c.z1 - .5); },
    },
    /* locomotiva diesel: capô estreito com passadiço dos lados, cabine na frente, ventoinhas e escapamento no teto */
    loco: { len: 20, top: 4.3, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, t0 = o.tinta || 'tVerm', zcab = c.z1 + 2.2, CORL = { tVerm: '#a8302a', tAmar: '#d39a1c', tAzul: '#1f4f8f', tVerde: '#3d6a52', tGraf: '#3b4046', tPreto: '#26292d', tBranco: '#d8d8d2' }, tinta = CORL[t0] ? foto('L' + t0, 'chapa', { esc: .5, metal: .35, rug: .5, cor: CORL[t0], livre: 1 }) && 'L' + t0 : t0;
      c.bx(x - 1.5, .95, c.z1 + .6, x + 1.5, 1.65, c.z0 - .2, { surf: 'metal' }); c.bx(x - 1.2, 1.65, c.z1 + 4.2, x + 1.2, 4.3, c.z0 - .6, { surf: 'metal' }); c.bx(x - 1.5, 1.65, c.z1 + 1.6, x + 1.5, 4.42, c.z1 + 4.2, { surf: 'metal' }); c.bx(x - 1.4, 1.65, c.z1 + .6, x + 1.4, 2.7, c.z1 + 1.6, { surf: 'metal' });
      P_('tEsc', 3.0, .25, L - .4, x, 1.52, zc); P_(tinta, 2.4, 2.65, L - 5.4, x, 2.98, zc + 1.7); P_(tinta, 3.0, 2.77, 2.6, x, 3.03, zcab + .7); P_('tVid', 2.6, .9, .1, x, 3.7, c.z1 + 1.55, { rx: .25 }); for (const e of [-1, 1]) P_('tVid', .05, .8, 1.4, x + e * 1.51, 3.6, zcab + .9, { cast: false });
      P_(tinta, 2.8, 1.05, 1.0, x, 2.18, c.z1 + 1.1); P_('tAmar', 2.85, .12, 1.0, x, 2.6, c.z1 + 1.1, { cast: false }); P_('tAmar', 2.45, .1, L - 5.4, x, 1.85, zc + 1.7, { cast: false });
      for (const e of [-1, 1]) { P_('tLuz', .3, .3, .06, x + e * .8, 2.2, c.z1 + .58, { cast: false }); P_('tFerr', .04, .04, L - 4, x + e * 1.42, 2.65, zc + 1, { cast: false }); for (let k = -L / 2 + 3; k < L / 2 - 1; k += 2.2) P_('tFerr', .04, 1.0, .04, x + e * 1.42, 2.15, zc + k, { cast: false }); }
      P_('tLuz', .5, .2, .06, x, 4.25, c.z1 + 1.58, { cast: false }); for (const k of [.15, .32, .5]) { const z = mix(c.z0, c.z1 + 4.2, k); C_('tEsc', .62, .16, x, 4.36, z, { seg: 18 }); C_('tGraf', .54, .05, x, 4.45, z, { seg: 18 }); }
      for (let k = .62; k < .9; k += .06) P_('tEsc', 2.42, .02, .4, x, 4.31, mix(c.z0, c.z1 + 4.2, k), { cast: false }); P_('tEsc', .5, .45, 1.0, x, 4.5, mix(c.z0, c.z1, .78)); c.bx(x - .3, 4.3, mix(c.z0, c.z1, .78) - .5, x + .3, 4.72, mix(c.z0, c.z1, .78) + .5, { surf: 'metal', grab: false });
      C_('tPrataE', .07, .5, x - .5, 4.6, zcab + .8, { seg: 8 }); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 3.4)); P_('tEsc', 2.4, .9, L - 9, x, .85, zc); engate(x, c.z1, 1);
      if (o.ancora) for (const k of [.3, .6]) P_('tAmar', 2.3, .02, .3, x, 4.31, mix(c.z0, c.z1, k), { cast: false });
      /* acabamento: venezianas e portas do capô, sujeira de óleo embaixo, número, fundo da cabine com janelas, traseira com faróis, buzina */
      const zh0 = c.z0 - .8, zh1 = c.z1 + 4.4; for (const e of [-1, 1]) { const xs = x + e * 1.205; for (let z = zh0 - .6; z > zh1 + .4; z -= 2.3) { P_('tEsc', .03, 1.5, 1.6, xs, 2.95, z - .9, { cast: false }); for (let y = 2.35; y < 3.65; y += .14) P_('tGraf', .04, .05, 1.56, xs + e * .01, y, z - .9, { cast: false }); P_('tEsc', .035, 2.2, .04, xs, 2.95, z - 1.85, { cast: false }); }
        P_('tFerr', .03, .55, L - 1.2, x + e * 1.51, 1.3, zc, { cast: false }); P_('tBranco', .03, .32, .9, x + e * 1.52, 3.3, zcab + .9 - 1.2, { cast: false }); P_('tEsc', .03, .7, .9, x + e * 1.505, 3.6, zcab + 2.05, { cast: false }); }
      P_('tVid', 1.0, .55, .05, x - .55, 3.75, zcab + 2.0, { cast: false }); P_('tVid', 1.0, .55, .05, x + .55, 3.75, zcab + 2.0, { cast: false });
      P_(tinta, 2.42, .5, .12, x, 4.05, c.z0 - .64); for (const e of [-1, 1]) { P_('tLuz', .22, .22, .05, x + e * .55, 3.95, c.z0 - .56, { cast: false }); P_('tLanterna', .16, .12, .05, x + e * 1.0, 2.0, c.z0 - .56, { cast: false }); } P_('tEsc', .9, .25, .05, x, 3.55, c.z0 - .57, { cast: false }); P_('tBranco', .7, .16, .06, x, 3.55, c.z0 - .56, { cast: false });
      for (const e of [-1, 1]) { P_('tAmar', .05, .05, 1.4, x + e * 1.45, 2.1, c.z0 - .3, { cast: false }); P_('tAmar', .05, .6, .05, x + e * 1.45, 1.8, c.z0 - 1.0, { cast: false }); }
      for (const d of [-.15, 0, .15]) C_('tPrataE', .05, .32, x + .45 + d, 4.58, zcab + .4, { rx: PI / 2, seg: 8, cast: false }); P_('tEsc', .22, .14, 1.6, x - .7, 4.34, zc + 2, { cast: false }); },
    },
    /* vagão fechado de carga: nervuras, porta de correr, passadiço de madeira no teto e escada nas pontas */
    box: { len: 17, top: 4.2, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, m = o.tinta || 'tMarrom';
      c.bx(x - 1.48, 1.15, c.z1 + .1, x + 1.48, 4.2, c.z0 - .1, { surf: 'metal' }); P_(m, 2.96, 3.05, L - .2, x, 2.67, zc); for (let k = -L / 2 + .6; k < L / 2; k += .95) P_(m, 3.04, 3.0, .07, x, 2.67, zc + k, { cast: false });
      for (const e of [-1, 1]) { P_('tFerr', .1, 2.7, 3.2, x + e * 1.52, 2.55, zc - .4); P_('tFerr', .05, .1, 6.6, x + e * 1.55, 4.0, zc - .4, { cast: false }); escada(x + e * 1.55, 1.2, 4.1, c.z0 - .5, 1); }
      P_('tFerr', 3.0, .1, L - .1, x, 4.16, zc); P_('tMad', .56, .06, L - .3, x, 4.23, zc, { cast: false }); P_('tEsc', 2.5, .45, L - 4, x, .95, zc); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 2.4)); engate(x, c.z0, -1); engate(x, c.z1, 1);
      if (o.aberto) for (const e of [-1, 1]) P_('tEsc', .02, 2.4, 2.8, x + e * 1.495, 2.45, zc - .4, { cast: false }); },
    },
    /* tanque: cilindro com domo, passadiço estreito em cima. Os ombros do cilindro também seguram quem pisa */
    tank: { len: 16, top: 3.6, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, m = o.tinta || 'tPreto';
      c.bx(x - .62, 1.0, c.z1 + .7, x + .62, 3.6, c.z0 - .7, { surf: 'metal' }); for (const e of [-1, 1]) c.bx(x + Math.min(e * .62, e * 1.38), 1.0, c.z1 + .9, x + Math.max(e * .62, e * 1.38), 3.22, c.z0 - .9, { surf: 'metal', grab: false });
      C_(m, 1.36, L - 1.4, x, 2.25, zc, { rx: PI / 2, seg: 28 }); for (const s of [-1, 1]) add(m, new T.SphereGeometry(1.36, 24, 10, 0, PI * 2, 0, PI / 2), x, 2.25, zc + s * (L / 2 - .7), { rx: s * PI / 2 });
      for (const k of [-.3, .3]) C_('tFerr', 1.4, .12, x, 2.25, zc + k * L, { rx: PI / 2, seg: 28 }); C_('tGraf', .55, .5, x, 3.72, zc, { seg: 18 }); c.bx(x - .55, 3.6, zc - .55, x + .55, 3.98, zc + .55, { surf: 'metal', grab: false });
      P_(M.grade || 'tEsc', 1.2, .06, L - 2.2, x, 3.62, zc, { cast: false }); for (const e of [-1, 1]) { P_('tFerr', .04, .04, L - 2.6, x + e * .66, 4.12, zc, { cast: false }); for (let k = -L / 2 + 1.5; k < L / 2 - 1; k += 2.4) P_('tFerr', .04, .5, .04, x + e * .66, 3.86, zc + k, { cast: false }); }
      P_('tEsc', 2.2, .4, L - 1, x, .95, zc); P_('tAmar', .02, .5, 1.6, x + 1.37, 2.3, zc + 2, { cast: false }); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 2.2)); engate(x, c.z0, -1); engate(x, c.z1, 1); },
    },
    /* graneleiro: lados inclinados embaixo, tampas no teto */
    hopper: { len: 16, top: 3.9, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, m = o.tinta || 'tCinza';
      c.bx(x - 1.46, 1.6, c.z1 + .2, x + 1.46, 3.9, c.z0 - .2, { surf: 'metal' }); P_(m, 2.92, 2.3, L - .4, x, 2.75, zc); for (let k = -L / 2 + 1; k < L / 2; k += 1.35) P_(m, 3.0, 2.3, .09, x, 2.75, zc + k, { cast: false });
      for (const k of [-.3, 0, .3]) { add(m, new T.CylinderGeometry(1.4, .4, 1.2, 4, 1), x, 1.05, zc + k * L, { ry: PI / 4 }); P_('tEsc', 1.5, .06, 2.2, x, 3.93, zc + k * L, { cast: false }); }
      P_(m, 2.95, .1, L - .3, x, 3.88, zc); for (const s of [-1, 1]) { truque(x, zc + s * (L / 2 - 2)); escada(x + 1.5, 1.2, 3.8, zc + s * (L / 2 - .7), 1); } engate(x, c.z0, -1); engate(x, c.z1, 1); },
    },
    /* gôndola: caixa aberta. Pode-se cair dentro e correr pelo fundo */
    gond: { len: 16, top: 2.5, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, m = o.tinta || 'tFerr', a = c.z1 + .1, b = c.z0 - .1;
      c.bx(x - 1.46, .9, a, x + 1.46, 1.15, b, { surf: 'metal' }); for (const e of [-1, 1]) c.bx(x + Math.min(e * 1.34, e * 1.46), 1.15, a, x + Math.max(e * 1.34, e * 1.46), 2.5, b, { surf: 'metal' }); for (const z of [a, b]) c.bx(x - 1.34, 1.15, Math.min(z, z + (z === a ? .14 : -.14)), x + 1.34, 2.5, Math.max(z, z + (z === a ? .14 : -.14)), { surf: 'metal' });
      for (const e of [-1, 1]) { P_(m, .12, 1.6, L - .2, x + e * 1.4, 1.7, zc); for (let k = -L / 2 + .7; k < L / 2; k += 1.15) P_(m, .22, 1.6, .1, x + e * 1.5, 1.7, zc + k, { cast: false }); P_('tFerr', .2, .1, L - .2, x + e * 1.42, 2.5, zc, { cast: false }); }
      for (const z of [a + .07, b - .07]) P_(m, 2.7, 1.4, .14, x, 1.82, z); P_('tFerr', 2.9, .25, L - .2, x, 1.02, zc); for (let i = 0; i < 9; i++) P_('tFerr', .5 + (i % 3) * .3, .2 + (i % 2) * .18, .6, x + ((i * 37) % 21 / 10 - 1), 1.25, zc + (i - 4) * 1.6, { ry: i * .7 }); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 2)); engate(x, c.z0, -1); engate(x, c.z1, 1); },
    },
    /* plataforma com carga presa */
    flat: { len: 18, top: 1.3, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2;
      c.bx(x - 1.45, .95, c.z1 + .1, x + 1.45, 1.3, c.z0 - .1, { surf: 'madeira' }); P_('tMad', 2.9, .14, L - .2, x, 1.24, zc); P_('tFerr', 3.0, .3, L - .1, x, 1.05, zc); P_('tEsc', 1.2, .5, L - 3, x, .75, zc); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 2)); engate(x, c.z0, -1); engate(x, c.z1, 1);
      for (const [k, f] of o.carga || []) carga(c, k, f); },
    },
    /* vagão de dois contêineres empilhados, articulado: as pilhas ficam a menos de três metros uma da outra */
    stack: { len: 14, top: 5.8, faz(c, o) { const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, cor = o.cor ?? c.i, h = 2.6, cz = 12.2;
      c.bx(x - 1.45, .85, c.z1 + .1, x + 1.45, 1.2, c.z0 - .1, { surf: 'metal' }); c.bx(x - 1.22, 1.2, zc - cz / 2, x + 1.22, 5.8, zc + cz / 2, { surf: 'metal' });
      P_('tFerr', 2.9, .5, L - .2, x, .95, zc); for (const e of [-1, 1]) P_('tFerr', .2, .9, cz, x + e * 1.35, 1.3, zc); for (let n = 0; n < 2; n++) conteiner(x, .6 + n * h, zc, cz, COR_C[(cor * 3 + n * 2 + 1) % 5], h); for (const s of [-1, 1]) truque(x, zc + s * (L / 2 - 1.4)); },
    },
  };
  function conteiner(x, y, zc, len, m, h = 2.6) {
    P_(m, 2.44, h, len, x, y + h / 2, zc); for (let k = -len / 2 + .3; k < len / 2; k += .55) for (const e of [-1, 1]) P_(m, .05, h - .25, .26, x + e * 1.235, y + h / 2, zc + k, { cast: false });
    for (const e of [-1, 1]) { P_('tEsc', 2.5, .12, .14, x, y + h - .06, zc + e * (len / 2 - .07), { cast: false }); P_('tEsc', 2.5, .12, .14, x, y + .06, zc + e * (len / 2 - .07), { cast: false }); }
    for (const e of [-.4, .4]) P_('tFerr', .05, h - .3, .05, x + e, y + h / 2, zc + len / 2 + .03, { cast: false }); P_(m, 2.3, .06, len - .4, x, y + h + .01, zc, { cast: false });
  }
  function carga(c, k, f) {
    const { x } = c, y = 1.3, z = mix(c.z0 - 1, c.z1 + 1, f);
    if (k === 'cont') { const len = 6.1, zc = z; c.bx(x - 1.22, y, zc - len / 2, x + 1.22, y + 2.6, zc + len / 2, { surf: 'metal' }); conteiner(x, y, zc, len, COR_C[(c.i + Math.round(f * 7)) % 5]); }
    else if (k === 'cont12') { const len = 12.2; c.bx(x - 1.22, y, z - len / 2, x + 1.22, y + 2.6, z + len / 2, { surf: 'metal' }); conteiner(x, y, z, len, COR_C[(c.i * 2 + 3) % 5]); }
    else if (k === 'caixas') { for (const [dx, dz, h] of [[-.6, -1, 1.2], [.6, -1, .8], [0, .4, 1.6], [-.5, 1.6, .9], [.55, 1.7, 1.25]]) { c.bx(x + dx - .55, y, z + dz - .6, x + dx + .55, y + h, z + dz + .6, { surf: 'madeira' }); P_('tMad', 1.1, h, 1.2, x + dx, y + h / 2, z + dz); P_('tEsc', 1.12, .05, 1.22, x + dx, y + h - .2, z + dz, { cast: false }); } }
    else if (k === 'tubos') { c.bx(x - 1.3, y, z - 3, x + 1.3, y + 1.2, z + 3, { surf: 'metal' }); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) C_('tFerr', .3, 6, x - .9 + i * .6 + r * .3, y + .3 + r * .5, z, { rx: PI / 2, seg: 12 }); for (const d of [-2.2, 2.2]) P_('tAmar', 2.7, 1.3, .08, x, y + .65, z + d, { cast: false }); }
    else if (k === 'trator') { c.bx(x - 1.25, y, z - 2.6, x + 1.25, y + 1.6, z + 2.6, { surf: 'metal' }); c.bx(x - .9, y + 1.6, z - .5, x + .9, y + 3.0, z + 1.4, { surf: 'metal' }); P_('tAmar', 2.4, 1.2, 5, x, y + 1.0, z); P_('tAmar', 1.8, 1.4, 1.9, x, y + 2.3, z + .45); P_('tVid', 1.82, .8, 1.5, x, y + 2.45, z + .45, { cast: false }); for (const e of [-1, 1]) P_('tEsc', .55, .8, 5.2, x + e * 1.0, y + .4, z); P_('tFerr', 2.6, .9, .4, x, y + .7, z - 2.8); }
    else if (k === 'tora') { c.bx(x - 1.35, y, z - 4, x + 1.35, y + 1.5, z + 4, { surf: 'madeira' }); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) C_('tMad', .27, 8, x - 1.08 + i * .54 + r * .27, y + .27 + r * .47, z, { rx: PI / 2, seg: 10 }); for (const d of [-3, 0, 3]) for (const e of [-1, 1]) P_('tFerr', .08, 1.6, .08, x + e * 1.38, y + .8, z + d, { cast: false }); }
  }
  /* salão por dentro: piso, bancos dos dois lados, corredor no meio, luz no forro. rombo: buraco no teto (para entrar); escotilha: buraco com pilha de malas embaixo (para sair) */
  function salao(c, o) {
    const { x } = c, L = c.len, zc = (c.z0 + c.z1) / 2, F = 1.25, H = 3.7, a = c.z1 + .1, b = c.z0 - .1;
    c.bx(x - 1.45, .9, a, x + 1.45, F, b, { surf: 'metal' }); for (const e of [-1, 1]) c.bx(x + Math.min(e * 1.33, e * 1.45), F, a, x + Math.max(e * 1.33, e * 1.45), H, b, { surf: 'metal' });
    for (const z of [a, b]) { const s = z === a ? 1 : -1; for (const e of [-1, 1]) c.bx(x + Math.min(e * .58, e * 1.33), F, Math.min(z, z + s * .12), x + Math.max(e * .58, e * 1.33), H, Math.max(z, z + s * .12), { surf: 'metal' }); c.bx(x - .58, 3.3, Math.min(z, z + s * .12), x + .58, H, Math.max(z, z + s * .12), { surf: 'metal', grab: false }); }
    /* teto em pedaços, deixando os buracos */
    const furos = [o.rombo, o.escotilha].filter(v => v != null).map(f => [mix(c.z0 - 2, c.z1 + 2, f), f === o.rombo ? 3.2 : 1.7]).sort((p, q) => q[0] - p[0]); let z0 = b;
    for (const [zf, l] of [...furos, [a - 1e3, 0]]) { const z1 = Math.max(a, zf + l / 2); if (z0 - z1 > .2) { c.bx(x - 1.45, H, z1, x + 1.45, 4.05, z0, { surf: 'metal' }); P_('tPrataE', 2.9, .35, z0 - z1, x, 3.88, (z0 + z1) / 2); } z0 = zf - l / 2; }
    for (const [zf, l] of furos) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) P_('tPrata', .55, .08, .35 + (i % 3) * .2, x - 1.1 + i * .55, 4.0 - (i % 2) * .14, zf + s * l / 2, { rx: s * (.5 + (i % 3) * .35), rz: (i - 2) * .15, cast: false }); }
    if (o.escotilha != null) { const z = mix(c.z0 - 2, c.z1 + 2, o.escotilha); for (const [dx, dz, h] of [[0, 0, 1.05], [.55, .8, .6], [-.6, -.7, .5]]) { c.bx(x + dx - .45, F, z + dz - .4, x + dx + .45, F + h, z + dz + .4, { surf: 'madeira' }); P_('tBanco', .9, h, .8, x + dx, F + h / 2, z + dz); } }
    /* bancos: de cada lado, deixando um corredor de um metro */
    for (let k = -L / 2 + 2.6; k < L / 2 - 2.4; k += 1.05) { const z = zc + k, ocupa = furos.some(([zf, l]) => Math.abs(z - zf) < l / 2 + .5) && o.escotilha != null && Math.abs(z - mix(c.z0 - 2, c.z1 + 2, o.escotilha)) < 1.6; if (ocupa) continue; for (const e of [-1, 1]) { c.bx(x + Math.min(e * .52, e * 1.32), F, z - .3, x + Math.max(e * .52, e * 1.32), F + .5, z + .3, { surf: 'madeira', grab: false }); P_('tBanco', .78, .45, .55, x + e * .92, F + .23, z); P_('tBanco', .78, .65, .12, x + e * .92, F + .7, z + .26); } }
    for (const [k, h] of o.malas || []) { const z = mix(c.z0 - 3, c.z1 + 3, k); c.bx(x - .45, F, z - .35, x + .45, F + h, z + .35, { surf: 'madeira' }); P_('tMad', .9, h, .7, x, F + h / 2, z, { ry: .2 }); }
    P_('tPisoI', 2.66, .05, L - .3, x, F + .02, zc, { cast: false }); for (const e of [-1, 1]) { P_('tInt', .04, 2.4, L - .3, x + e * 1.31, F + 1.25, zc, { cast: false }); P_('tJan', .02, .7, L - 2.6, x + e * 1.3, 2.78, zc, { cast: false }); } P_('tTeto', .5, .03, L - 2.5, x, H - .03, zc, { cast: false }); P_('tInt', 2.62, .04, L - .3, x, H - .05, zc, { cast: false });
    if (o.liga !== false) { c.bx(x - .62, .95, c.z1 - 1.02, x + .62, F, c.z1 + .1, { surf: 'metal' }); for (const e of [-1, 1]) c.bx(x + Math.min(e * .62, e * .76), F, c.z1 - 1.02, x + Math.max(e * .62, e * .76), 3.45, c.z1 + .1, { surf: 'metal', grab: false }); c.bx(x - .76, 3.45, c.z1 - 1.02, x + .76, 3.7, c.z1 + .1, { surf: 'metal', grab: false }); }
  }
  /* monta um vagão. o.lay: nome da camada (desenho que se move junto) */
  function carro(tipo, x, zA, o = {}) {
    const d = TIPOS[tipo], len = o.len || d.len, c = { tipo, x, z0: zA, z1: zA - len, len, top: o.top ?? d.top, boxes: [], i: o.i || 0, o, lay: o.lay || '' };
    c.bx = (a, b, e, f, g, h, k = {}) => { const q = addBox(a, b, e, f, g, h, null, k); q.carro = c; c.boxes.push(q); return q; };
    if (city.em) city.em(c.lay); d.faz(c, o); for (const [k, f, dx, oo] of o.teto || []) teto(c, k, f, dx || 0, oo || {}); if (city.em) city.em('');
    return c;
  }
  return { carro, TIPOS, VEIO, conteiner, set add(f) { add = f; } };
};
