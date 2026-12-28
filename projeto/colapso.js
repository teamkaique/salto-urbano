/* Colapso Total: a fuga de um arranha-céu, do heliponto até a rua, enquanto ele desaba atrás de quem corre.
   O caminho é um só, sem carregamento. As fachadas tombadas são ladeiras de deslize ('tobo' na física) e cada trecho vive numa camada própria:
   quando a frente do desabamento passa por ele, a camada treme, racha e cai. Nada disso é simulado peça por peça; só o que toca no corpo tem colisão. */
window.Colapso = function (T, q) {
  const { M, box, cyl, put, city, L, addBox, pt, D } = q, PI = Math.PI, RUA = -60, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
  let sem = 29; const rn = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + sem / 2147483647 * (b - a); }, lado = () => rn() < .5 ? -1 : 1;
  const cai = (t, t0, d) => { const u = clamp((t - t0) / d, 0, 1); return (Math.exp(3 * u) - 1) / (Math.exp(3) - 1); }, quica = (t, t0, a = .25) => t > t0 ? a * Math.exp(-(t - t0) * 5) * Math.abs(Math.sin((t - t0) * 13)) : 0;
  const cena = o => { const c = { x: q.x, yB: q.y, pecas: [], poeira: [], estil: [], fogos: [], bolas: [], atos: [], ...o }; L.cenas.push(c); return c; }, chama = (...l) => l;
  const CO = L.colapso = { segs: [], caidas: [], v: [4.6, 5.9, 6][D], vd: [9.4, 11.4, 10.6][D], folga: [34, 28, 26][D], ladeiras: [], fogos: [] };
  let seg = '', nT = 0, nAla = 1; const em = k => { if (city.em) city.em(k); }, peca = (k, f) => { em(k); f(); em(seg); };
  const trecho = () => { if (nT++ % 2 === 0) { seg = 'cl' + CO.segs.length; CO.segs.push({ k: seg, z0: q.z, x: q.x, y: q.y }); } em(seg); }; q.aoTelhado = trecho;
  const anda = (z, x, y, w, len) => { q.cur = { x, y, z0: z, z1: z - len, w, len, semMirante: true }; L.roofs.push(q.cur); };
  const novo = (n, f) => { if (!M[n]) { M[n] = f(); if (city.compart) city.compart.add(M[n]); } }; novo('fumo', () => new T.MeshStandardMaterial({ color: city.C('#2b3138'), roughness: .35, metalness: .3 })); novo('alerta', () => new T.MeshStandardMaterial({ color: city.C('#ff3b1f'), emissive: city.C('#ff2a10'), emissiveIntensity: 2.2, roughness: .5 }));
  /* peça que cai na frente da pessoa: a colisão já está no lugar final, e o relógio garante que tudo parou antes de alguém chegar */
  const caida = (k, z, p, T_, m, o = {}) => CO.caidas.push({ k, p, gat: z + (o.antes || 52), T: T_, m, x: p[0], y: p[1], z, som: o.som || 'impacto', f: o.f || .7 });
  const entulho = (x, y, z, n, r = 1.2) => { for (let i = 0; i < n; i++) q.B.pedra(x + rn(-r, r), y + rn(0, .3), z + rn(-r, r), rn(.12, .42), i % 2 ? M.esc : M.conc); };
  /* ala do prédio ao lado do caminho: andares à mostra, lajes rasgadas e vigas penduradas */
  function ala(e, z, len, y, alt, w = 11, folga = 1.4, cai_ = false) {
    if (cai_) { const k = 'cd' + CO.caidas.length, cx = q.x + e * (6 + folga + w / 2); peca(k, () => ala(e, z, len, y, alt, w, folga)); CO.caidas.push({ k, p: [cx, y - 26, z - len / 2], gat: z + 32, T: 1.7, x: cx - e * w / 2, y, z: z - len / 2, som: 'range', f: 1, ala: true, m: t => { const u = Math.max(0, t - .7); return { d: [e * 1.1 * u + (u ? 0 : .07 * Math.sin(t * 47)), -6.2 * u * u, 0], r: [.01 * u * u, 0, -e * .075 * u * u], v: u < 3 }; } }); return; }
    const cx = q.x + e * (6 + folga + w / 2), zc = z - len / 2, face = cx - e * w / 2, top = y + alt; city.building(3, cx, zc, w, len, top, Math.max(1, top - RUA), true, .5);
    for (let h = y - 7; h < top - 1; h += 3.5) { if (rn() < .38) continue; const a = rn(.25, 1) * len, zz = z - rn(0, len - a) - a / 2, s = rn(.5, 1.5); put(M.conc, box(s, .28, a, 3), face - e * s * .45, h, zz, { rz: e * rn(-.12, .16), cast: false }); if (rn() < .55) put(M.beam, box(.12, .12, rn(1.4, 3.4)), face - e * s, h - .1, zz + rn(-.3, .3) * a, { rx: rn(-.7, .7), ry: rn(-.6, .6), cast: false }); if (rn() < .3) put(M.lamp, box(.14, .06, 1.3), face - e * .3, h + 2.6, zz, { rx: rn(-.4, .4), cast: false }); }
    if (rn() < .5) CO.fogos.push([face - e * .3, y + rn(1, 6), z - rn(.2, .8) * len, rn(1.2, 2.4)]); if (rn() < .8) q.B.monte(cx, top, zc, Math.min(w, len) * .32, 8, 1); return top;
  }
  const B = {
    dif: D, desceAte(y, f) { f(q.y); return q.B; },
    regiao14(n) { L.regioes.push({ z: q.z, n }); return q.B; },
    alas(alt = 14, o = {}) { const c = q.cur; for (const e of [-1, 1]) if (!o.so || o.so === e) ala(e, c.z0 - .4, c.len - .8, c.y, alt * rn(.6, 1.25), o.w || 11, (c.w / 2 - 6) + (o.folga ?? 1.4), (nAla++ + (e > 0 ? 1 : 0)) % 3 === 0); return q.B; },
    /* ---------- fachada tombada: a ladeira de deslize ----------
       obs: [fração, tipo, dx, largura]. viga = pular; bloco = desviar; baixo = ficar deslizando; furos: [fração, metros] = pular o rombo */
    ladeira(len, dy, o = {}) {
      nT += nT % 2; trecho(); const x = q.x += o.dx || 0, z0 = q.z, y0 = q.y, w = o.w || 11, h = -dy, k = h / len, a = Math.atan(k), v = (o.v || [13, 14.6, 16])[D], yE = y0 - h, at = m => [z0 - m, y0 - m * k]; let m0 = 0, nP = 0; CO.ladeiras.push([z0, z0 - len]);
      for (const [f, g] of [...(o.furos || []), [1, 0]]) {
        const m1 = f * len, [zA, yA] = at(m0), [zB, yB] = at(m1), C = m1 - m0, S = Math.hypot(C, C * k), zc = (zA + zB) / 2, yc = (yA + yB) / 2, b = addBox(x - w / 2, yB - 1.2, zB, x + w / 2, yA, zA, null, { grab: false, surf: 'vidro' }); b.sl = { ax: 'z', a: yB, b: yA }; b.tobo = v; b.vaz = true;
        put(M.vidro, box(w - .1, .5, S, 6), x, yc - .25 * Math.cos(a), zc - .25 * Math.sin(a), { rx: -a });
        for (let m = Math.ceil(m0 / 3.5) * 3.5; m < m1; m += 3.5) { const [z, y] = at(m); put(M.conc, box(w, .06, .16, 3), x, y + .02, z, { rx: -a, cast: false }); } for (const u of [-.5, -.25, 0, .25, .5]) put(M.fumo, box(.09, .05, S), x + u * (w - .3), yc + .02, zc, { rx: -a, cast: false });
        const semG = D === 2 && (nP + CO.ladeiras.length) % 2; for (const e of [-1, 1]) { const px = x + e * (w / 2 + .16); if (!semG) { const g2 = addBox(px - .18, yB - 1, zB, px + .18, yA + .7, zA, null, { grab: false, surf: 'metal' }); g2.sl = { ax: 'z', a: yB + .7, b: yA + .7 }; g2.vaz = true; put(M.beam, box(.34, .7, S), px, yc + .32, zc, { rx: -a }); } else for (let m = m0 + 1; m < m1; m += 4.2) { const [z, y] = at(m); put(M.beam, box(.3, rn(.3, .8), 1.2), px, y + .1, z, { rx: -a, rz: rn(-.3, .3) }); } }
        /* o corpo do prédio embaixo da ladeira, cortado nos rombos */
        { const hb = Math.max(yA - yE, .1) + .7, g3 = box(w - .8, hb, C, 4), p3 = g3.attributes.position; for (let i = 0; i < p3.count; i++) if (p3.getY(i) > 0) p3.setY(i, (p3.getZ(i) > 0 ? yA : yB) - .52 - (yE - .7) - hb / 2); g3.computeVertexNormals(); put(M.esc, g3, x, yE - .7 + hb / 2, zc); }
        if (g) { for (const [z, y, s] of [[zB, yB, 1], [zB - g, yB - g * k, -1]]) for (let i = 0; i < 9; i++) put(i % 3 ? M.beam : M.conc, box(rn(.08, .3), rn(.08, .26), rn(.5, 1.5)), x + (i - 4) * w / 9.4 + rn(-.3, .3), y - rn(.1, .5), z - s * rn(0, .5), { rx: rn(-.5, .3), ry: rn(-.4, .4), cast: false }); put(M.hazard, box(w - .4, .08, .3), x, yB + .06, zB + .5, { rx: -a, cast: false }); for (let i = 1; i <= 3; i++) q.B.coin(x, yB - g * k * i / 4 + 1.9 + .7 * Math.sin(PI * i / 4), zB - g * i / 4); }
        m0 = m1 + g; nP++;
      }
      city.building(3, x, z0 - len / 2, w - .6, len, yE - .7, Math.max(1, yE - .7 - RUA), true, 1);
      for (let i = 0; i < len / 5; i++) { const [z, y] = at(rn(.05, .95) * len), dx = rn(-.38, .38) * w; if (M.trinca) put(M.trinca, new T.PlaneGeometry(2.8, 2.8), x + dx, y + .05, z, { rx: -PI / 2 - a, cast: false }); } /* o sorteio é o mesmo com ou sem o desenho: o mapa não muda com a qualidade gráfica */
      let i = 0; for (const [f, tipo, dx = 0, larg] of o.obs || []) {
        const [z, y] = at(f * len), bx = x + dx, cai_ = tipo !== 'baixo' && i % 2 === 0, kk = 'cd' + CO.caidas.length, des = g => cai_ ? peca(kk, g) : g(); i++;
        if (tipo === 'viga') { const W2 = larg || w - .4; addBox(bx - W2 / 2, y - .6, z - .2, bx + W2 / 2, y + .8, z + .2, null, { surf: 'metal' }).vaz = true; des(() => { put(M.beam, box(W2, .1, .46), bx, y + .75, z); put(M.beam, box(W2, .1, .46), bx, y + .12, z); put(M.hazard, box(W2, .56, .12, 1), bx, y + .44, z); }); }
        else if (tipo === 'bloco') { const W2 = larg || 3.4; addBox(bx - W2 / 2, y - 1, z - 1, bx + W2 / 2, y + 2.1, z + 1, null, { grab: false }).vaz = true; des(() => { put(M.conc, box(W2, 2.9, 2, 3), bx, y + .62, z, { rx: -a * .5 }); put(M.hazard, box(W2 + .04, .16, 2.04), bx, y + 1.95, z, { rx: -a * .5, cast: false }); for (let j = 0; j < 4; j++) put(M.beam, cyl(.03, 1.3, 5), bx + rn(-.4, .4) * W2, y + 2.3, z + rn(-.7, .7), { rx: rn(-.6, .6), rz: rn(-.6, .6), cast: false }); entulho(bx, y + .1, z + 1.4, 4, W2 * .45); }); }
        else { const yb = y + 1.14 + .4 * k; addBox(bx - w / 2 - .3, yb, z - .35, bx + w / 2 + .3, yb + 2.3, z + .35, null, { grab: false, surf: 'metal' }).vaz = true; /* a lente passa por dentro da viga em vez de colar nas costas */ put(M.dark, box(w + .6, 1.7, .5, 2), bx, yb + 1.25, z); put(M.hazard, box(w + .6, .3, .56), bx, yb + .2, z, { cast: false }); for (const e of [-1, 1]) put(M.beam, box(.3, 4.4, .4), bx + e * (w / 2 + .2), y + 1.4, z, { rz: e * .04 }); if (city.C) put(M.alerta, box(.5, .16, .06), bx, yb + .66, z + .27, { cast: false }); }
        if (cai_) { const s = lado(), alto = rn(15, 22); caida(kk, z, [bx, y, z], 1.5, t => { const u = cai(t, .35, 1.0), r = 1 - u; return { d: [s * 5 * r, alto * r + quica(t, 1.35, .35), 4 * r], r: [.9 * r, .5 * s * r, s * 1.3 * r], v: t > .02 }; }, { som: tipo === 'viga' ? 'metal' : 'impacto' }); }
      }
      for (const [f0, f1, n, dx = 0] of o.moedas || []) for (let j = 0; j < n; j++) { const [z, y] = at(mix(f0, f1, n > 1 ? j / (n - 1) : 0) * len); q.B.coin(x + dx, y + 1, z); }
      pt(x, y0, z0 - .8); for (const [f, dx] of o.linha || [[.33, 0], [.66, 0]]) { const [z, y] = at(f * len); pt(x + dx, y, z, { largo: true }); } pt(x, yE, z0 - len + .8);
      const nA = Math.ceil(len / 11); for (let j = 0; j < nA; j++) { const [z, y] = at(j * len / nA); anda(z, x, y - len / nA * k, w, len / nA); }
      if (o.alas !== 0) for (const e of [-1, 1]) if (!o.so || o.so === e) { const n = Math.ceil(len / 17); for (let j = 0; j < n; j++) ala(e, z0 - j * len / n - .3, len / n - .6, y0 - (j + .5) * h / n, (o.alas || 9) * rn(.5, 1.3), 10, w / 2 - 6 + 1.2, (nAla++) % 3 === 0); }
      q.z = z0 - len; q.y = yE; nT += nT % 2; q.B.fimPrep(); return q.B;
    },
    /* piso rasgado entre duas partes do prédio que estão se separando: nasce encostado e abre enquanto se chega */
    separa(g, dy, dx = 0) { nT += nT % 2; q.B.gap(g, dy, dx); const s = 'cl' + CO.segs.length; CO.abre = { k: s, gat: q.z + g + 44, T: 2.4, g, dy }; return q.B; },
    abriu() { const a = CO.abre, s = a && CO.segs.find(c => c.k === a.k); if (s) s.abre = a; CO.abre = null; return q.B; },
    /* poço dos elevadores: a cabine despenca pelo vão; a luz vermelha acende um pouco antes */
    elevadores(vao = 3.4) {
      const z = q.z, x = q.x, y = q.y, zc = z - vao / 2, per = 3.3 * q.RIT, ph = rn(0, 2), W2 = 7.6, g = new T.Group(), add = (m, ge, a, b, c) => { const o = new T.Mesh(ge, m); o.position.set(a, b, c); o.castShadow = true; g.add(o); }, ciclo = t => ((t + ph) % per + per) % per;
      add(M.duct, box(W2, .2, 2.5), 0, 0, 0); add(M.duct, box(W2, .2, 2.5), 0, 2.7, 0); for (const e of [-1, 1]) { add(M.steel, box(.16, 2.7, 2.5), e * W2 / 2, 1.35, 0); add(M.alerta, box(W2 * .4, .1, .06), e * W2 * .22, 2.45, 1.28); } add(M.vidroCarro || M.fumo, box(W2 - .3, 2.3, .06), 0, 1.35, -1.2); add(M.dark, cyl(.05, 9, 6), 0, 7.2, 0);
      const lz = new T.Mesh(box(W2, .14, .1), M.alerta); lz.position.set(x, y + 3.6, z - .06); q.world.add(lz); g.position.set(x, y + 20, zc); q.world.add(g); const Y = t => { const c = ciclo(t) - (per - 1.0); return c < 0 ? 24 : 18 - 42 * cai(c, 0, 1.0); };
      for (const e of [-1, 1]) { for (const d of [-.9, .9]) put(M.steel, box(.12, 46, .12), x + e * (W2 / 2 + .35), y - 2, zc + d, { cast: false }); put(M.conc, box(1, 5, vao + .4, 3), x + e * (W2 / 2 + 1), y + 1.6, zc); addBox(x + e * (W2 / 2 + 1) - .5, y - 1, z - vao - .2, x + e * (W2 / 2 + 1) + .5, y + 4.2, z + .2, null, { grab: false }); } put(M.conc, box(W2 + 3, 1.1, .5, 3), x, y + 4.1, z - .1); put(M.dark, box(W2, 1.6, .1), x, y - 1, z - vao - .04, { cast: false });
      if (q.dica) q.dica('elevadores'); q.trap('elevador', zc, 3, t => { const v = Y(t); return v < 2.4 && v > -3.4; }, t => { const v = y + Y(t); return [x - W2 / 2, v, zc - 1.2, x + W2 / 2, v + 2.8, zc + 1.2]; }, { g, ver: t => { const c = ciclo(t); g.position.y = y + Y(t); lz.visible = c > per - 1.9 && (c * 7 | 0) % 2 === 0; } });
      q.B.fimPrep(); q.z = z - vao; return q.B;
    },
    /* viga que despenca de tempos em tempos no mesmo ponto, com a marca no piso */
    cadente(f, dx = 0, w = 3.2) {
      const z = q.B.at(f), x = q.cur.x + dx, y = q.cur.y, per = 2.7 * q.RIT, ph = rn(0, 2), g = new T.Group(), ciclo = t => ((t + ph) % per + per) % per, a = new T.Mesh(box(w, .55, .7, 1), M.beam), b = new T.Mesh(box(w + .02, .14, .74), M.hazard); a.castShadow = true; b.position.y = -.1; g.add(a, b); g.position.set(x, y, z); q.world.add(g);
      put(M.hazard, box(w, .02, 1.1), x, y + .03, z, { cast: false }); put(M.dark, box(w - .24, .024, .86), x, y + .032, z, { cast: false }); const Y = t => { const c = ciclo(t); return c < per - 1.35 ? (c < .7 ? -c * .1 : 30) : c < per - .6 ? 15 + .06 * Math.sin(c * 50) : 15 - 14.7 * cai(c, per - .6, .6); };
      if (q.dica) q.dica('cadente'); q.trap('viga', z, 2, t => { const c = ciclo(t); return c > per - .2 || c < .34; }, () => [x - w / 2, y, z - .34, x + w / 2, y + 2.4, z + .34], { g, ver: t => { const v = Y(t); g.visible = v < 29; g.position.y = y + .3 + v; g.rotation.z = v > 1 ? .1 * Math.sin(t * 3) : .05; } }); return q.B;
    },
    /* andaimes: descida em zigue-zague por tábuas presas na fachada */
    andaimes(n, dy = -2.1) { const x0 = q.x; for (let i = 0; i < n; i++) { const e = i % 2 ? -1 : 1; q.B.gap(2.5, dy, 0); const x = x0 + e * 1.5, y = q.y, z = q.z, l = 3.8, w = [3.6, 3, 2.5][D]; trecho(); addBox(x - w / 2, y - .2, z - l, x + w / 2, y, z, null, { surf: 'madeira', grab: true }); put(M.crate, box(w, .1, l, 1.4), x, y - .05, z - l / 2); for (const a of [-1, 1]) for (const c of [.1, l - .1]) put(M.steel, cyl(.045, a === e ? 5.4 : 4.2, 6), x + a * w / 2, y - (a === e ? 1.6 : 2.25), z - c); for (const a of [-1, 1]) { if (a === e) put(M.steel, box(.05, .05, l), x + a * w / 2, y + 1.05, z - l / 2, { cast: false }); /* corrimão só do lado de fora: o de dentro passaria na frente da lente */ put(M.steel, cyl(.03, 4.6, 5), x + a * w / 2, y - 2.2, z - l / 2, { rx: .85, cast: false }); } pt(x, y, z - l * .5); q.B.coin(x, y + 1.1, z - l * .5); anda(z, x, y, w, l); q.z = z - l; } q.x = x0; q.B.fimPrep(); return q.B; },
    /* a antena do heliponto quebra e atravessa o caminho */
    mastro(f) { const z = q.B.at(f), x = q.cur.x, y = q.cur.y, k = 'cd' + CO.caidas.length; addBox(x - 5, y, z - .3, x + 5, y + .85, z + .3, null, { surf: 'metal' }); peca(k, () => { for (const a of [-.24, .24]) for (const b of [.2, .72]) put(M.perigo, box(13, .1, .1), x + 1, y + b, z + a); for (let i = 0; i < 12; i++) put(i % 3 ? M.branco || M.conc : M.perigo, box(.07, .74, .56), x - 5.2 + i * 1.12, y + .46, z, { rz: i % 2 ? .6 : -.6, cast: false }); }); caida(k, z, [x + 7, y, z], 1.9, t => ({ r: [0, 0, -1.45 * (1 - cai(t, .4, 1.3))], d: [0, quica(t, 1.7, .3), 0] }), { som: 'metal', antes: 34 }); put(M.conc, box(1.4, .6, 1.4), x + 7, y + .3, z); return q.B; },
    /* ========== uma fachada inteira se solta e leva junto o caminho da frente: a descida continua ao lado ========== */
    soltaFachada(e = 1) {
      const z0 = q.z, x = q.x, y = q.y, C = cena({ nome: 'A fachada se soltou', aviso: ['A fachada está se soltando!', e > 0 ? 'mude para a direita' : 'mude para a esquerda'], T: 3.2, zA: -1e9, zB: -1e9, gat: z0 + 58, momento: 99, alvos: [[0, 0, z0 + 10], [0, -12, z0 - 20], [0, -20, z0 - 36]], mira: s => [0, mix(2, -16, s), mix(z0 - 6, z0 - 26, s)] }), k = 'cs' + L.cenas.length, S = 42, a = .66;
      peca(k, () => { put(M.vidro, box(10.8, .6, S, 6), x, y - S / 2 * Math.sin(a) - .3, z0 - S / 2 * Math.cos(a), { rx: -a }); for (let i = 1; i < 12; i++) put(M.conc, box(11, .1, .3), x, y - i * 3.5 * Math.sin(a) + .06, z0 - i * 3.5 * Math.cos(a), { rx: -a, cast: false }); });
      C.pecas.push({ k, p: [x, y, z0], m: t => { const u = Math.max(0, t - 1.1); return { r: [-.02 * sm(.2, 1, t) - .16 * u * u, 0, -e * .05 * u * u], d: [-e * .8 * u, .05 * Math.sin(t * 40) * sm(.1, .8, t) * (u ? 0 : 1) - 5.5 * u * u, -2.4 * u], v: u < 3.4 }; } });
      C.poeira.push([40, () => ({ t: 1 + rn() * .9, x: x + rn(-6, 6), y: y - rn(0, 20), z: z0 - rn(0, 30), vx: rn(-10, 10), vy: rn(-3, 6), vz: rn(-6, 4), k: .9, s0: 2, s1: rn(6, 10), vida: rn(4, 7), a: .8 })]); C.estil.push([60, () => ({ t: rn(.5, 1.8), x: x + rn(-5, 5), y: y - rn(0, 14), z: z0 - rn(0, 24), vx: rn(-7, 7), vy: rn(0, 7), vz: rn(-6, 3), s: rn(.08, .3), m: rn() < .6 ? 'vidro' : 'esc' })]);
      C.atos.push(chama(.1, 'metal', .8, .4), chama(.5, 'range', 1, .3), chama(1.1, 'racha', .9), chama(1.2, 'estrondo', .8, 3), chama(1.5, 'vidro', .8), chama(2.8, 'impacto', .6), chama(3.6, 'cascalho', .5)); return q.B;
    },
    /* ========== primeira ruptura: o alto do prédio estoura e tudo começa a inclinar ========== */
    estoura(dz = 14) {
      const z0 = q.z, x = q.x, y = q.y, C = cena({ nome: 'O prédio começou a cair', aviso: ['O prédio está caindo!', 'desça, e não pare'], T: 3, zA: -1e9, zB: -1e9, gat: z0 + dz, momento: 99, alvos: [[0, 0, z0 + dz + 8], [0, 4, z0 + dz + 20]], mira: s => [0, mix(8, 2, s), z0 + dz + 14] });
      CO.ini = z0 + dz - 2; for (let i = 0; i < 6; i++) C.bolas.push({ t: .1 + i * .14, x: x - 8 + i * 3.2, y: y + (i % 2) * 2, z: z0 + dz + 9 + (i % 3) * 2, s: 5 }); C.poeira.push([46, () => ({ t: .2 + rn() * 1.1, x: x + rn(-9, 9), y: y + rn(-2, 4), z: z0 + dz + rn(3, 14), vx: rn(-10, 10), vy: rn(2, 10), vz: rn(-9, 3), k: 1, s0: 2, s1: rn(6, 11), vida: rn(4, 8), a: .85 })]); C.estil.push([50, () => ({ t: rn(.1, .9), x: x + rn(-7, 7), y: y + 1, z: z0 + dz + rn(4, 12), vx: rn(-9, 9), vy: rn(4, 13), vz: rn(-11, 0), s: rn(.1, .36), m: rn() < .5 ? 'vidro' : 'esc' })]);
      C.atos.push(chama(.1, 'explode', 1), chama(.35, 'explode', .8), chama(.6, 'estrondo', 1, 5), chama(.7, 'alarme'), chama(1.2, 'range', 1, .22), chama(2, 'racha', .8), chama(3, 'metal', .7, .3)); return q.B;
    },
    /* ========== o último bloco: torre de pé atrás da saída, que desce inteira quando a pessoa chega à rua ========== */
    ultimoBloco(alt = 112) {
      const x = q.x, y = q.y, zc = q.z - 15, W2 = 34, dp = 26, N = 5, h = alt / N, y0 = y + 10; for (const e of [-1, 1]) for (const d of [-1, 1]) put(M.conc, box(3, y0 - RUA, 3, 4), x + e * (W2 / 2 - 1.6), (y0 + RUA) / 2, zc + d * (dp / 2 - 1.6)); CO.torre = { x, y0, zc, h, N };
      for (let i = 0; i < N; i++) peca('tf' + i, () => { const b = y0 + i * h; put(M.vidro, box(W2, h, dp, 6), x, b + h / 2, zc, { faces: [0, 1, 4, 5] }); put(M.esc, box(W2 + .3, .6, dp + .3, 5), x, b + .3, zc); put(M.esc, box(W2 + .1, .4, dp + .1, 5), x, b + h - .2, zc, { cast: false }); for (let j = 1; j < 6; j++) put(M.conc, box(W2 + .4, .34, dp + .4, 4), x, b + j * h / 6, zc, { cast: false }); for (let j = 0; j < 5; j++) { const zz = zc - dp / 2 - .1; put(M.dark, box(rn(2, 5), rn(2, 3.2), .2), x + rn(-.4, .4) * W2, b + rn(2, h - 3), zz, { cast: false }); } });
      if (!CO.torreGat) CO.torreGat = 1; return q.B;
    },
    caiTudo() {
      const f = L.finish, t = CO.torre, N = t.N, h = t.h, C = cena({ x: t.x, yB: f.y, nome: 'O arranha-céu foi ao chão', aviso: ['Você saiu!', 'o arranha-céu vem abaixo'], T: 5.6, zA: -1e9, zB: -1e9, gat: f.z + 5, momento: 99, final: true, alvos: [[0, 0, f.z], [0, 40, t.zc]], mira: s => [0, mix(50, 10, s), t.zc] }), total = t.y0 - RUA;
      for (let i = 0; i < N; i++) C.pecas.push({ k: 'tf' + i, p: [t.x, t.y0 + i * h, t.zc], m: s => { const u = Math.max(0, s - .7 - i * .05), d = Math.min(total + (i + .6) * h, 5.2 * u * u), fim = total + i * h; return { d: [(i % 2 ? 1 : -1) * .35 * u, -d + (s < .7 ? .06 * Math.sin(s * 50) : 0), .9 * u * (i / N)], r: [.018 * u * u * (i + 1) / 2, 0, .012 * (i % 2 ? 1 : -1) * u * u], v: d < fim + h * .5 }; } });
      for (let j = 0; j < 10; j++) C.bolas.push({ t: .05 + j * .09, x: t.x - 14 + j * 3.1, y: t.y0 + (j % 3) * 4, z: t.zc - 13, s: 6 }); C.poeira.push([90, () => { const t1 = 1.2 + rn() * 3.4; return { t: t1, x: t.x + rn(-20, 20), y: RUA + rn(0, 14), z: t.zc - rn(8, 18), vx: rn(-14, 14), vy: rn(1, 11), vz: rn(-13, -2), k: .7, s0: 4, s1: rn(9, 16), vida: rn(5, 9), a: .85 }; }], [30, () => ({ t: .6 + rn() * 2, x: t.x + rn(-17, 17), y: t.y0 + rn(0, 60), z: t.zc - 14, vx: rn(-8, 8), vy: rn(-4, 3), vz: rn(-6, 0), k: .8, s0: 2, s1: rn(6, 10), vida: rn(3, 6), a: .7 })]); C.estil.push([90, () => ({ t: rn(.8, 3.6), x: t.x + rn(-16, 16), y: rn(t.y0, t.y0 + 70), z: t.zc - 13.6, vx: rn(-6, 6), vy: rn(-2, 4), vz: rn(-9, -1), s: rn(.12, .5), m: rn() < .5 ? 'vidro' : 'esc' })]);
      C.atos.push(...[.05, .2, .35, .5].map(s => chama(s, 'explode', .8)), chama(.7, 'range', 1, .2), chama(1, 'estrondo', 1, 6), chama(2.2, 'impacto', 1), chama(3.2, 'impacto', 1), chama(4.2, 'estrondo', .9, 5), chama(5.4, 'cascalho', .8), chama(7, 'cascalho', .4)); C.nevoa = { d: .008, t0: 2, z0: f.z - 6, z1: t.zc + 10 }; return q.B;
    },
    solo() { CO.rua = q.z; q.aoTelhado = null; seg = ''; em(''); return q.B; },
    fim14() { q.aoTelhado = null; seg = ''; em(''); CO.segs.forEach((s, i) => { s.z1 = CO.segs[i + 1] ? CO.segs[i + 1].z0 : q.z; }); for (const r of L.roofs) r.semMirante = true; return q.B; },
  };
  return B;
};

window.Colapso.FASE = { name: 'Colapso Total', lema: 'Fuga do arranha-céu', hab: 'Desça o prédio inteiro enquanto ele desaba', time: 180, hour: 17.35, dia: .010, fach: [3, 5, 3], ceu: 'limpo', semente: 71, livre: true, gigante: true, desce: 200, colapso: true, build: B => {
  const d = B.dif;
  /* ---- 1. heliponto: o topo estoura ---- */
  B.regiao14('Heliponto').recuo(30, 15).mureta(.44, -2, 7).coins(.3, .9, 5).mastro(.8).gap(2.6, -1.4).recuo(17, 12).cp(.12).estoura(12).grade(.55).coins(.7, .95, 3);
  B.ladeira(46, -28, { obs: [[.34, 'viga', -2.6, 5.6], [.62, 'bloco', 2.6]], linha: [[.2, 1.6], [.36, 2.8], [.62, -2.4], [.85, 0]], moedas: [[.1, .28, 4, 2.4], [.7, .94, 4, -1.5]], alas: 0 });
  /* ---- 2. escritórios: por dentro dos andares ---- */
  B.regiao14('Escritórios').roof(14, 11).cp(.4).alas(16).mureta(.72, 0, 8);
  B.gap(2.8, -1.8).interno(22, 9).banco(.34, -1.6).mureta(.66).coins(.12, .92, 5);
  B.gap(2.8, -2).roof(17, 11).cp(.14).alas(13).cadente(.55, d ? 0 : -2.4, 4).coins(.7, .95, 3).separa(4.4, -1.6).roof(17, 11).abriu().alas(15).duct(.55).coins(.65, .9, 3);
  B.ladeira(44, -27, { obs: [[.26, 'baixo'], [.52, 'viga'], [.8, 'bloco', -2.8]], linha: [[.2, 0], [.46, 0], [.6, .6], [.8, 2]], moedas: [[.3, .46, 3], [.6, .78, 3, 2]], alas: 13 });
  B.regiao14('Poço dos elevadores').roof(12, 11).cp(.4).alas(17).elevadores().roof(12, 11).coins(.3, .8, 3).elevadores().roof(15, 11).alas(12).mureta(.6);
  B.rota('Cabo do elevador', { seg: true, dif: 3 }, [[2.8, 5.4, -1.6, 3, 1.3, 'metal'], [7.6, 5.9, -2.6, 3, 1.3, 'metal'], [12.6, 5.6, -3.8, 3, 1.3, 'metal']]);
  B.gap(3.2, -2.6).roof(16, 10).cp(.16).cadente(.4, 1.6).cadente(.68, -1.6).coins(.8, .96, 2);
  /* ---- 3. andaimes, tubos e a fachada que se solta ---- */
  B.regiao14('Andaimes').andaimes(4).gap(2.6, -1.4).roof(16, 10).cp(.2).duct(.6).tirolesa(20, -8).roof(17, 11).cp(.16).pendulo(.5).coins(.65, .92, 3).soltaFachada(1);
  B.ladeira(40, -27, { dx: 7.6, w: 9, so: 1, alas: 12, obs: [[.36, 'viga', 0, 8.6], [.7, 'bloco', 2.2, 3]], linha: [[.12, 0], [.3, 0], [.5, -.5], [.7, -2]], moedas: [[.1, .3, 3], [.46, .66, 3, -1.8]] });
  B.gap(3, -2, -3.6).roof(15, 10).cp(.2).mureta(.6).coins(.65, .92, 2);
  B.quedas(4).roof(16, 10).cp(.18).alas(14, { so: -1 }).viga(.5).coins(.6, .92, 3).wallgap(11, 1).roof(15, 10).cp(.2).lajota(.62, 0, 9.6);
  B.rota('Tubulação externa', { dif: 3 }, [[2.6, -5.8, -.8, 3.4, 1.2, 'metal'], [8, -6.2, -1.8, 3.4, 1.2, 'metal'], [13.4, -5.8, -2.6, 3.4, 1.2, 'metal']]);
  B.gap(3, -2).roof(14, 11).cp(.3).alas(12).grade(.7);
  B.ladeira(46, -29, { obs: [[.2, 'bloco', -2.8], [.46, 'baixo'], [.74, 'viga', 2.6, 5.6]], furos: [[.56, d === 2 ? 5 : 4.4]], linha: [[.1, 1.5], [.2, 2.4], [.46, 0], [.52, 0], [.66, -2], [.76, -2.8]], moedas: [[.08, .3, 4, 2.4], [.66, .8, 3, -2.8]], alas: 14 });
  B.roof(14, 11).cp(.35).coins(.4, .8, 3).mureta(.75, 0, 8);
  /* ---- 4. a grande ladeira: tudo desmorona em volta ---- */
  B.gap(3, -2).regiao14('Fachada partida').roof(14, 11).cp(.24).coins(.4, .9, 3);
  B.ladeira(70, -43, { furos: [[.36, d === 2 ? 5.6 : 5], [.74, d === 2 ? 5.8 : 5]], obs: [[.16, 'bloco', 0, 3.2], [.56, 'viga'], [.9, 'baixo']], linha: [[.1, 2], [.16, 3], [.33, 0], [.46, 0], [.52, 0], [.62, 0], [.7, 0], [.84, 0], [.9, 0]], moedas: [[.08, .24, 4, 3], [.46, .53, 2], [.6, .7, 3]], alas: 15 });
  B.roof(15, 11).cp(.4).alas(18).grade(.75).separa(4.8, -2).roof(17, 11).abriu().alas(12).cadente(.35, d ? -1 : 2.4, 4.4).mureta(.72).coins(.8, .95, 2);
  B.gap(2.8, -2.4).interno(22, 9).cp(.1).banco(.4, 1.6).mureta(.7).coins(.15, .9, 4);
  /* ---- 5. átrio: as rampas de baixo ---- */
  B.gap(3, -2).regiao14('Átrio').roof(15, 11).cp(.2).alas(15).pendulo(.6, 1).coins(.7, .95, 2);
  B.ladeira(44, -27, { obs: [[.22, 'viga', 2.8, 5.2], [.45, 'viga', -2.8, 5.2], [.7, 'baixo']], linha: [[.15, -2.4], [.24, -2.8], [.44, 2.8], [.6, 1], [.7, 0]], moedas: [[.2, .28, 2, -2.8], [.42, .5, 2, 2.8], [.75, .95, 3]], alas: 14 });
  B.roof(16, 11).cp(.3).alas(12).cadente(.62, d ? 0 : 2.2, 4.4).andaimes(3, -2.2).gap(2.6, -1.6).roof(16, 10).cp(.2).mureta(.5).grade(.8).coins(.56, .74, 2);
  B.rota('Marquise do lobby', { dif: 2 }, [[2.8, 5.6, -.8, 3.2, 1.5, 'metal'], [7.8, 6, -1.8, 3.2, 1.5, 'metal'], [12.8, 5.6, -2.6, 3.2, 1.5, 'metal']]);
  B.gap(3, -2.2).roof(16, 11).cp(.2).elevadores().roof(13, 11).coins(.4, .9, 2);
  /* ---- 6. a saída: a última seção vem abaixo ---- */
  B.desceAte(-59.7, y => B.regiao14('Última saída').roof(16, 12).cp(.3).ultimoBloco().mureta(.7, 0, 9).ladeira(Math.max(26, (y + 59.7) / .62), -(y + 59.7), { v: [14, 15.6, 17], obs: [[.2, 'viga', -2.4, 6], [.42, 'bloco', 2.4], [.62, 'viga'], [.84, 'baixo']], linha: [[.12, 1.5], [.22, 3], [.42, -2.6], [.56, 0], [.7, 0], [.84, 0]], moedas: [[.24, .4, 3, -2.6], [.66, .8, 3]], alas: 0 }));
  B.solo().regiao14('Rua').chao(30).cp(.12).carro(.42, -2.6, true).mureta(.42, 3, 5.4).coins(.5, .9, 4).carro(.82, 1.6, true).chao(34).carreta(.3).coins(.4, .7, 4).finish(.8).caiTudo().fim14();
} };

/* A frente do desabamento: corre atrás da pessoa, derruba os trechos por onde passa e enche o ar de poeira e destroços. Guarda só a própria posição, então morrer, continuar depois e rever no replay são triviais. */
window.Colapso.Frente = function (T, g) {
  const { world, city, L, som, cam, calmo, low, burst } = g, CO = L.colapso, C = city.camadas(), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a);
  const E = new T.Euler(0, 0, 0, 'YXZ'), Q = new T.Quaternion(), A = new T.Matrix4(), V = new T.Vector3(), UM = new T.Vector3(1, 1, 1), ZERO = new T.Matrix4().makeScale(0, 0, 0);
  const segs = CO.segs.filter(s => C[s.k]).map((s, i) => ({ ...s, o: C[s.k], e: i % 2 ? 1 : -1, t: -1, w: '' })), cds = CO.caidas.filter(c => C[c.k]).map(c => ({ ...c, o: C[c.k], t: -1, feito: false })); for (const q of [...segs, ...cds]) q.o.matrixAutoUpdate = false;
  const poe = (o, p, d, r) => { o.matrix.compose(V.set(p[0] + d[0], p[1] + d[1], p[2] + d[2]), Q.setFromEuler(E.set(r[0], r[1], r[2], 'YXZ')), UM).multiply(A.makeTranslation(-p[0], -p[1], -p[2])); o.matrixWorldNeedsUpdate = true; };
  let fz = 1e9, on = false, tempo = 0, proxSom = 2, inc = 0, rasT = 0;
  /* poeira: manchas grandes e macias que nascem na frente do desabamento */
  const nN = low ? 14 : 26, tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 30 * Math.sqrt(i / 26), px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r, gr = x.createRadialGradient(px, py, 0, px, py, 30); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); } return new T.CanvasTexture(c); })(), mP = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: .62, color: 0x9a8676 }), nuv = Array.from({ length: nN }, () => { const s = new T.Sprite(mP); s.visible = false; s.renderOrder = 6; world.add(s); return { s, a: rnd(0, 3), v: 3, x: 0, y: 0, z: 0 }; });
  /* baforadas das alas que caem, e os focos de incêndio com a fumaça escura */
  const baf = Array.from({ length: low ? 10 : 20 }, () => { const s = new T.Sprite(mP); s.visible = false; s.renderOrder = 6; world.add(s); return { s, a: 1, v: 2.6, x: 0, y: 0, z: 0, vx: 0 }; }); let iB = 0; const baforada = (x, y, z, n) => { for (let i = 0; i < n; i++) { const b = baf[iB++ % baf.length]; b.a = -i * .05; b.v = rnd(2, 3.4); b.x = x + rnd(-2, 2); b.y = y + rnd(-6, 9); b.z = z + rnd(-7, 7); b.vx = -Math.sign(x - (b.x0 = 0)) * rnd(1, 4); } };
  const texF = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const x = c.getContext('2d'); for (const [px, py, r, cor] of [[32, 70, 26, '255,90,20'], [26, 50, 19, '255,120,30'], [38, 42, 16, '255,140,40'], [32, 66, 15, '255,220,130'], [31, 26, 9, '255,120,30']]) { const g2 = x.createRadialGradient(px, py, 0, px, py, r); g2.addColorStop(0, `rgba(${cor},.85)`); g2.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = g2; x.fillRect(0, 0, 64, 96); } return new T.CanvasTexture(c); })(), mFo = new T.SpriteMaterial({ map: texF, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), mFu = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: .5, color: 0x2a2624 }), fgs = Array.from({ length: low ? 5 : 9 }, () => { const f = new T.Sprite(mFo), h = [0, 1, 2].slice(low ? 1 : 0).map(() => { const s = new T.Sprite(mFu); s.renderOrder = 5; world.add(s); return s; }); world.add(f); return { f, h }; }), focos = CO.fogos.slice().sort((a, b) => b[2] - a[2]);
  /* destroços que passam caindo pelos lados */
  const nD = low ? 26 : 52, geoD = new T.BoxGeometry(1, .7, .5), mD = new T.InstancedMesh(geoD, city.M.esc || city.M.conc, nD), dts = Array.from({ length: nD }, () => ({ y: -999, v: 0, x: 0, z: 0, s: 1, a: 0, w: 1, e: new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize() })); mD.frustumCulled = false; mD.castShadow = false; for (let i = 0; i < nD; i++) mD.setMatrixAt(i, ZERO); world.add(mD);
  const naLadeira = z => CO.ladeiras.some(l => z < l[0] && z > l[1]), pan = x => clamp(x / 14, -.9, .9), longe = d => clamp(1.15 - d / 70, .15, 1);
  const F = {
    get z() { return fz; }, set z(v) { fz = v; }, get on() { return on; }, get inclina() { return inc; }, dist: z => fz - z, naLadeira,
    /* ponto de partida: no começo da fase ou num checkpoint; o que já tinha caído na frente da pessoa continua no lugar */
    reset(z) { on = z < CO.ini; fz = on ? z + CO.folga * .92 : 1e9; for (const c of cds) { c.t = z < c.gat - 4 ? 99 : -1; c.feito = c.t > 0; c.pos = null; } for (const s of segs) if (s.abre) s.at = z < s.abre.gat - 4 ? 99 : -1; },
    /* devolve true quando a frente alcança a pessoa */
    passo(dt, p) {
      if (!on) { if (p.z >= CO.ini) return false; on = true; fz = p.z + CO.folga; } const v = naLadeira(p.z) ? CO.vd : CO.v, fim = p.z < (CO.rua ?? -1e9) + 40; fz = Math.min(fz - v * dt, p.z + CO.folga * (fim ? .85 : 1)); return fz - p.z < 1.1;
    },
    desenha(dt, p, camera, vivo, rep, raspa) {
      if (raspa && (rasT -= dt) < 0) { rasT = .13; som.toca('raspa', .13, .7, 0, 2100); burst(p.x, p.y + .06, p.z, 1, 0xd8e6ee, 2.4, .22, .8); }
      const z = p.z, zF = rep === undefined ? fz : rep, vF = 9; tempo += dt;
      for (const s of segs) {
        const m = s.z1 + 2 - zF, u = m / vF, vis = u < 3 && s.z0 > z - (low ? 190 : 270) && s.z1 < camera.position.z + 260; s.o.visible = vis; if (!vis) continue; const pre = on || rep !== undefined ? clamp(1 - (zF - s.z0) / 11, 0, 1) : 0; let d = [0, 0, 0], r = [0, 0, 0];
        if (s.abre) { if (s.at < 0 && z < s.abre.gat) { s.at = 0; som.toca('metal', .7, .4, .1, 1800, 0); som.range(.8, .3); } if (s.at >= 0 && s.at < 90) s.at += dt; const w = rep !== undefined ? 1 : s.at < 0 ? 0 : sm(.3, s.abre.T, s.at); d = [Math.sin(tempo * 31) * .04 * (w > 0 && w < 1 ? 1 : 0), -s.abre.dy * (1 - w), s.abre.g * .8 * (1 - w)]; r = [-.03 * (1 - w), 0, 0]; }
        if (pre > 0) { const q = Math.max(0, u); d = [d[0] + Math.sin(tempo * 43 + s.z0) * .035 * pre * (q ? 0 : 1), d[1] - .08 * pre - 7.5 * q * q, d[2] + 1.6 * q]; r = [r[0] + .015 * pre + .12 * q * q, 0, s.e * (.006 * pre + .075 * q * q)]; if (q && !s.caiu && rep === undefined) { s.caiu = true; const f = longe(Math.abs(zF - z)); som.estrondo(.55 * f, 2.6); som.cascalho(.6 * f); som.toca('telha', .7 * f, .5, .1, 1900, pan(s.e * 8)); if (!calmo) cam.shake = Math.max(cam.shake, .3 * f); } } else s.caiu = false;
        const w = d.concat(r).map(v => v.toFixed(3)).join(); if (w !== s.w) { s.w = w; poe(s.o, [s.x, s.y, s.z1], d, r); }
      }
      for (const c of cds) {
        if (c.t < 0 && z < c.gat && vivo) c.t = 0; const perto = c.z > z - 230 && c.z < camera.position.z + 60; if (c.t < 0) { c.o.visible = false; continue; } if (c.t < 90) c.t += dt; const m = c.m(rep !== undefined ? 99 : c.t); c.o.visible = perto && m.v !== false; const fim = c.t > c.T + 1; if (!(fim && c.pos === 'fim') || rep !== undefined) poe(c.o, c.p, m.d || [0, 0, 0], m.r || [0, 0, 0]); c.pos = fim ? 'fim' : '';
        if (!c.feito && c.t > c.T * .92) { c.feito = true; const f = longe(Math.abs(c.z - z)) * c.f; som.pancada(f, true); som.toca(c.som === 'metal' ? 'metal' : 'range', f, .5, 0, 2400, pan(c.x - p.x)); som.estrondo(f * .7, 1.8); if (c.ala) baforada(c.x, c.y, c.z, low ? 5 : 10); else burst(c.x, c.y + .4, c.z, 14, 0xc9b9a6, 5, 1.1, 1.4); if (!calmo) cam.shake = Math.max(cam.shake, .34 * f); }
      }
      const viva = on || rep !== undefined; { const k = city.U; if (k) mP.color.setRGB(k.hor.value.r * .5 + k.glow.value.r * .3 + .06, k.hor.value.g * .47 + k.glow.value.g * .27 + .05, k.hor.value.b * .42 + k.glow.value.b * .22 + .05); }
      for (const n of nuv) { n.a += dt / n.v; if (n.a >= 1 || !n.s.visible) { if (!viva) { n.s.visible = false; continue; } n.a = n.s.visible ? 0 : Math.random(); n.v = rnd(1.8, 3.4); n.x = p.x + rnd(-13, 13); n.y = p.y + rnd(-5, 7) + Math.max(0, zF - z) * (naLadeira(z) ? .45 : .06); n.z = zF + rnd(-3, 5); n.s.visible = true; } n.z -= dt * 3.4; n.y += dt * 1.6; const q = 5 + 9 * n.a; n.s.scale.set(q, q, 1); n.s.position.set(n.x, n.y, n.z); n.s.material = mP; }
      for (const b of baf) { if (b.a >= 1) { b.s.visible = false; continue; } b.a += dt / b.v; if (b.a < 0) { b.s.visible = false; continue; } b.x += b.vx * dt; b.y += dt * 1.2; const q = 5 + 10 * Math.sqrt(b.a); b.s.visible = b.a < 1; b.s.scale.set(q * (1 - .35 * Math.max(0, b.a - .6) / .4), q * (1 - .8 * Math.max(0, b.a - .6) / .4), 1); b.s.position.set(b.x, b.y, b.z); }
      { let i = 0; if (viva) for (const [x, y, zz, s] of focos) { if (zz > z + 12 || zz < z - 95 || i >= fgs.length) continue; const o = fgs[i++], k = 1 + .16 * Math.sin(tempo * 11 + zz) + .1 * Math.sin(tempo * 23 + x); o.f.visible = true; o.f.scale.set(s * 1.5, s * 2.3 * k, 1); o.f.position.set(x, y + s * k, zz); o.h.forEach((h, j) => { const u = (tempo * .28 + j / o.h.length + zz * .13) % 1, q = s * (1.6 + 4.6 * u); h.visible = true; h.scale.set(q, q * Math.min(1, (1 - u) * 4), 1); h.position.set(x + u * 1.6, y + s * 1.6 + u * s * 7, zz); }); } for (; i < fgs.length; i++) { fgs[i].f.visible = false; for (const h of fgs[i].h) h.visible = false; } }
      mD.visible = viva; if (viva) { for (let i = 0; i < nD; i++) { const q = dts[i]; if (q.y < p.y - 34) { const e = Math.random() < .5 ? -1 : 1; q.x = p.x + e * rnd(6.8, 17); q.z = z - rnd(-6, 62); q.y = p.y + rnd(14, 40); q.v = rnd(2, 9); q.s = Math.random() < .8 ? rnd(.2, .8) : rnd(1, 2.6); q.a = rnd(0, 6); q.w = rnd(1, 5); } q.v += 14 * dt; q.y -= q.v * dt; q.a += q.w * dt; mD.setMatrixAt(i, A.compose(V.set(q.x, q.y, q.z), Q.setFromAxisAngle(q.e, q.a), UM.set(q.s, q.s, q.s))); } UM.set(1, 1, 1); mD.instanceMatrix.needsUpdate = true; }
      /* o prédio geme e balança; a inclinação cresce com a descida */
      const f = viva && L.fimZ ? clamp(z / L.fimZ, 0, 1) : 0, rua = CO.rua !== undefined && z < CO.rua; inc += ((viva && !rua && vivo ? (.012 + .040 * f) * Math.sin(tempo * .33) + .010 * Math.sin(tempo * 1.7) : 0) - inc) * Math.min(1, dt * 1.6);
      if (viva && vivo && (proxSom -= dt) < 0) { proxSom = rnd(1.9, 4.2); const e = Math.random() < .5 ? -1 : 1, k = Math.random(), v = rnd(.35, .75); if (k < .3) som.toca('metal', v * .7, rnd(.35, .6), 0, 1500, e * .8); else if (k < .55) som.toca('vidro', v * .5, rnd(.5, .8), 0, 3000, e * .8); else if (k < .8) som.toca('range', v, rnd(.25, .5), 0, 900, e * .7); else som.estrondo(v * .7, 2.2); if (Math.random() < .6 && !calmo) cam.shake = Math.max(cam.shake, rnd(.06, .16)); }
    },
    soltar() { mFo.dispose(); mFu.dispose(); texF.dispose(); mP.dispose(); tex.dispose(); geoD.dispose(); },
  };
  return F;
};
