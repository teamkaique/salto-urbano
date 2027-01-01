/* Camaçari: obstáculos que se mexem na feira coberta e na Cidade do Saber. Nenhum existe nas outras fases.
   Guarda-sol que abre e fecha, balança de feira, carrinho que corre com quem sobe, roda de tábuas e globo de mosaico girando.
   O lugar de cada peça sai só do relógio da corrida e do peso de quem pisou (guardado no corredor), então é igual em todo aparelho. */
window.CamacariMecs = function (F) {
  const { addBox, T, q, K, low, NC, C, A, V, put, box, cyl, L, G, M, PI, clamp, sm, junta, liso, mt, guarda } = F, RIT = q.RIT, D = q.D, fase = (t, per, ph) => ((t / per + ph) % 1 + 1) % 1, novo = (x, y, z) => { const g = new T.Group(); g.position.set(x, G + y, z); q.world.add(g); return g; }, dica = (z, tipo) => L.hints.push({ z: z + 9, tipo });
  L.mecs ||= [];
  /* peça sólida que anda: x, y e z do meio do topo; alc diz até onde ela vai para a frente e para trás */
  const peca = (x, y, z, w, al, d, alc = 0, o = {}) => { const b = addBox(x - w / 2, G + y - al, z - d / 2, x + w / 2, G + y, z + d / 2, null, { type: 'move', grab: false, surf: 'madeira', ...o }); b.amp = 0; b.ax = 'z'; b.mx = w / 2; b.mz = d / 2; b.al = al; b.alc = [z - d / 2 - alc, z + d / 2 + alc]; b.cx = x; b.cy = G + y; b.cz = z; b.dx = b.dy = b.dz = 0; return b; };
  const mec = (tipo, z, caixas, em, toca) => { const m = { tipo, z, caixas, em, toca }; L.mecs.push(m); return m; }, anima = (z, g, ver) => L.anim.push({ z, g, ver });
  const pano = k => K.m['cmPn' + k] ||= guarda(new T.MeshStandardMaterial({ color: C(k), roughness: .86, side: T.DoubleSide })), cromo = () => A.cromo ||= liso('#c4c7c8', .25);

  /* guarda-sol: aberto, a lona estica e joga para cima; antes de fechar ele treme; fechado, não segura ninguém */
  function guardaSol(x, y, z, cor, ph, pe = 0, v = 11.6) {
    const per = 3.9 * RIT, on = [.76, .68, .60][D], b = addBox(x - 1.2, G + y - .16, z - 1.2, x + 1.2, G + y + .014, z + 1.2, null, { type: 'spring', grab: false, surf: 'pano' }); b.forca = v;
    const m = mec('guardaSol', z, [b], t => { b.off = fase(t, per, ph) > on; });
    put(cromo(), cyl(.045, y - pe, 8), x, G + (y + pe) / 2 - .1, z); V(M.conc, .8, .16, .8, x, pe, z);
    const g = novo(x, y, z), l = [[], []]; for (let i = 0; i < 8; i++) { const c = new T.ConeGeometry(1.62, .40, 3, 1, true, i * PI / 4, PI / 4); c.translate(0, -.20, 0); l[i % 2].push(c); const s = new T.CylinderGeometry(1.62, 1.60, .20, 2, 1, true, i * PI / 4, PI / 4); s.translate(0, -.49, 0); l[i % 2].push(s); }
    l.forEach((gs, i) => { const Q = [], N = [], I = []; for (const c of gs) { const o = Q.length / 3; Q.push(...c.attributes.position.array); N.push(...c.attributes.normal.array); for (const k of c.index.array) I.push(k + o); c.dispose(); } const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(Q, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); h.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(Q.length / 3 * 2), 2)); h.setIndex(I); const e = new T.Mesh(h, pano(i ? '#f3efe6' : cor)); e.castShadow = true; g.add(e); });
    const abre = u => u < on ? sm(0, .07, u) : 1 - sm(on, on + .06, u);
    anima(z, g, t => { const u = fase(t, per, ph), k = abre(u), treme = u > on - .16 && u < on ? Math.sin(t * 60) * .035 : 0; g.scale.set(.13 + .87 * k + treme, 1 + 2.6 * (1 - k), .13 + .87 * k - treme); g.position.y = G + y - .02 * Math.abs(treme) * 20; });
    F.ponto(x, y, z, { ar: true }); return m;
  }

  /* balança de feira: o prato em que se pisa desce e o outro sobe. Estado guardado: [hora, inclinação naquela hora, para onde vai] */
  function balanca(x, y, za, zb, amp, teto) {
    const kk = [2.0, 2.6, 3.2][D], s = (t, e) => { if (!e) return 0; const d = Math.max(0, t - e[0]), v = e[2] + (e[1] - e[2]) * Math.exp(-d * kk); return v * (d > 3.2 ? Math.exp(-(d - 3.2) * 1.4) : 1); };
    const a = peca(x, y, za, 2.5, .16, 2.3, .1), b = peca(x, y, zb, 2.5, .16, 2.3, .1), zc = (za + zb) / 2, br = Math.abs(za - zb) / 2, py = y + 5.1;
    const m = mec('balanca', zc, [a, b], (t, e, poe) => { const v = s(t, e) * amp + Math.sin(t * 1.3) * .03; poe(a, x, G + y - v, za); poe(b, x, G + y + v, zb); }, (t, e, c) => { const alvo = c === a ? 1 : -1; return e && e[2] === alvo && t - e[0] < 1.6 ? e : [t, s(t, e), alvo]; });
    /* suporte preso na treliça, travessão, mostrador com ponteiro e os dois pratos nas correntes */
    const am = liso('#d9a51d', .5), vm = liso('#a8281f', .5), fe = liso('#6b7074', .45); for (const e of [-.5, .5]) V(fe, .09, teto - py, .09, x + e, py, zc, NC); V(fe, 1.4, .16, .3, x, teto - .16, zc, NC);
    const g = novo(x, py, zc), tr = junta([[box(.09, .17, br * 2 + .3), '#a8281f'], [box(.12, .05, br * 2 + .2), '#d9a51d', 0, .11, 0], [cyl(.07, 1.1, 10), '#6b7074', 0, 0, 0, 0, 0, PI / 2]]); g.add(tr);
    { const r = cyl(.62, .16, 26); r.rotateZ(PI / 2); g.add(junta([[r, '#a8281f', .2, .1, 0]])); for (const e of [.29, -.0]) { const f = new T.Mesh(new T.CircleGeometry(.54, 26), mostrador()); f.position.set(.2 + (e ? .09 : -.09), .1, 0); f.rotation.y = e ? PI / 2 : -PI / 2; g.add(f); } }
    const po = junta([[box(.02, .44, .05), '#a8281f', 0, .2, 0]]); po.position.set(.31, .1, 0); g.add(po);
    const prato = () => { const L0 = [[cyl(1.24, .10, 24, 1.05), '#8f979b', 0, -.05, 0], [new T.TorusGeometry(1.24, .045, 6, 28), '#5f686c', 0, 0, 0, PI / 2]]; const r = novo(x, y, za); r.add(junta(L0)); const co = junta([-1, 1].map(e => [box(.022, 1.0, .022), '#565c60', e * .59, .5, 0, 0, 0, e * .87])); r.add(co); r.co = co; return r; }, pa = prato(), pb = prato(); let ze = null; pa.position.set(0, 0, 0); pb.position.set(0, 0, 0); const cj = novo(0, 0, 0); cj.position.set(0, 0, 0); q.world.remove(pa); q.world.remove(pb); cj.add(pa); cj.add(pb); cj.add(g);
    anima(zc, cj, () => { const v = (b.cy - a.cy) / 2, an = Math.asin(clamp(v / br, -.9, .9)); tr.rotation.x = an; po.rotation.x = -an * 2.4; for (const [r, c, e] of [[pa, a, 1], [pb, b, -1]]) { r.position.set(x, c.cy - .01, c.cz); const topo = G + py - Math.sin(an) * br * e - c.cy; r.co.scale.y = topo / .82; /* as correntes vão até a ponta do travessão */ } });
    dica(za, 'balanca'); const mv = c => ({ ax: 'y', get q() { return c.maxy; } }); F.ponto(x, y, za, { move: mv(a), balanca: true }); F.ponto(x, y, zb, { move: mv(b), balanca: true }); return m;
  }
  const mostrador = () => K.m.cmMostr ||= typeof document === 'undefined' ? liso('#f4f1e6', .4) : (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const h = c.getContext('2d'); h.fillStyle = '#f4f1e6'; h.fillRect(0, 0, 128, 128); h.translate(64, 64); h.strokeStyle = '#222'; h.fillStyle = '#222'; h.lineWidth = 2; for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2, r = i % 5 ? 52 : 46; h.beginPath(); h.moveTo(Math.sin(a) * r, -Math.cos(a) * r); h.lineTo(Math.sin(a) * 58, -Math.cos(a) * 58); h.stroke(); } h.font = 'bold 13px Barlow, sans-serif'; h.textAlign = 'center'; h.textBaseline = 'middle'; for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; h.fillText(String(i * 5), Math.sin(a) * 37, -Math.cos(a) * 37); } h.font = 'bold 12px Barlow, sans-serif'; h.fillText('kg', 0, 18); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return guarda(new T.MeshStandardMaterial({ map: t, roughness: .4 })); })();

  /* carrinho de feira: arranca com quem sobe, bate no fim do corredor e volta sozinho. Pular dele em movimento vai mais longe */
  function carrinho(x, y, z0, z1) {
    const VEL = [8.6, 9.6, 10.6][D], AC = 11, t1 = VEL / AC, d1 = AC * t1 * t1 / 2, tot = z0 - z1, ida = t1 + (tot - d1) / VEL, anda = e => { if (!e) return 0; return d => d < 0 ? 0 : d < t1 ? AC * d * d / 2 : d < ida ? d1 + VEL * (d - t1) : d < ida + 1.8 ? tot : d < ida + 5.4 ? tot * (1 - sm(0, 1, (d - ida - 1.8) / 3.6)) : 0; }, pos = (t, e) => e ? anda(e)(t - e[0]) : 0, h = .78;
    const b = peca(x, y + h, (z0 + z1) / 2, 1.5, .3, 2.1, tot / 2), m = mec('carrinho', (z0 + z1) / 2, [b], (t, e, poe) => poe(b, x, G + y + h, z0 - pos(t, e)), (t, e) => e && t - e[0] < ida + 5.4 ? e : [t, 0, 1]);
    const g = novo(x, y, z0), L0 = [[box(1.5, .10, 2.1), '#8a6238', 0, h - .05, 0], [box(.08, .16, 2.4), '#6e4a28', -.6, h - .17, 0], [box(.08, .16, 2.4), '#6e4a28', .6, h - .17, 0], [box(1.5, .3, .05), '#2f7f4f', 0, h - .24, -1.04], [box(1.5, .3, .05), '#d9a51d', 0, h - .24, 1.04]]; for (let k = 0; k < 6; k++) L0.push([box(.025, .012, 2.1), '#5e4124', -.62 + k * .25, h + .002, 0]); for (const e of [-.55, .55]) L0.push([box(.06, .06, 1.1), '#6e4a28', e, h + .08, 1.45, -.25]); L0.push([cyl(.03, 1.2, 6), '#6e4a28', 0, h + .2, 1.96, 0, 0, PI / 2]); g.add(junta(L0));
    const rs = [-1, 1].map(e => { const t = new T.TorusGeometry(.42, .055, 7, 20); t.rotateY(PI / 2); const l = [[t, '#1a1b1c'], [cyl(.07, .16, 8), '#8f9698', 0, 0, 0, 0, 0, PI / 2]]; for (let k = 0; k < 4; k++) l.push([box(.035, .8, .035), '#a8281f', 0, 0, 0, k * PI / 4]); const r = junta(l); r.position.set(e * .86, .46, .1); g.add(r); return r; });
    anima((z0 + z1) / 2, g, () => { g.position.z = b.cz; for (const r of rs) r.rotation.x = -(z0 - b.cz) / .46; }); V(M.hazard, 1.8, .3, .24, x, y, z1 - 1.5); V(M.hazard, 1.8, .3, .24, x, y, z0 + 1.5); dica(z0, 'carrinhoS'); return m;
  }

  /* roda de tábuas: uma sobe atrás da outra e leva até a laje de cima; quem tem pressa pula de tábua em tábua */
  function roda(x, yc, zc, R, n, per0) {
    const per = per0 * RIT, bs = Array.from({ length: n }, () => peca(x, yc, zc, 3, .13, 1.1, R)), th = (t, i) => (t / per + i / n) * PI * 2;
    const m = mec('roda', zc, bs, (t, e, poe) => { for (let i = 0; i < n; i++) { const a = th(t, i); poe(bs[i], x, G + yc + Math.sin(a) * R, zc + Math.cos(a) * R); } });
    const g = novo(x, yc, zc), L0 = [], CO = ['#1f6fae', '#e9b52c', '#c43a2b', '#2f8f5a', '#7a3f98']; for (const e of [-1.72, 1.72]) { const a = new T.TorusGeometry(R, .07, 7, 48), c = new T.TorusGeometry(R * .62, .045, 6, 36); a.rotateY(PI / 2); c.rotateY(PI / 2); L0.push([a, '#e9e6dc', e], [c, '#a8281f', e]); for (let i = 0; i < n * 2; i++) L0.push([box(.06, R * 2 - .1, .06), i % 2 ? '#e9e6dc' : CO[(i / 2 | 0) % 5], e, 0, 0, i / (n * 2) * PI]); L0.push([cyl(.3, .16, 18), '#e9b52c', e, 0, 0, 0, 0, PI / 2]); } L0.push([cyl(.1, 4.3, 12), '#6b7074', 0, 0, 0, 0, 0, PI / 2]); const ro = junta(L0); g.add(ro);
    const tb = bs.map((b, i) => { const s = junta([[box(3.3, .10, 1.1), '#a9814f', 0, -.05, 0], [box(3.34, .13, .08), CO[i % 5], 0, -.06, .55], [box(3.34, .13, .08), CO[i % 5], 0, -.06, -.55], ...[-1.1, -.55, 0, .55, 1.1].map(k => [box(.02, .105, 1.06), '#6e4a28', k, -.049, 0])]); g.add(s); return s; });
    anima(zc, g, t => { ro.rotation.x = -t / per * PI * 2; bs.forEach((b, i) => tb[i].position.set(0, b.cy - g.position.y, b.cz - zc)); });
    const fe = liso('#4b5358', .5); for (const e of [-2.05, 2.05]) for (const s of [-1, 1]) put(fe, box(.16, Math.hypot(yc, 1.5), .16), x + e, G + yc / 2, zc + s * .75, { rx: -s * Math.atan2(1.5, yc) });
    dica(zc + R, 'rodaS'); const sobe = () => { let v = bs[0], n1 = -9; for (const b of bs) { const k = b.cz > zc - .2 && b.cy < G + yc + R * .9 ? b.cy : -999; if (k > n1 && b.cy < G + yc + .9) { n1 = k; v = b; } } return v; };
    F.ponto(x, yc - .8, zc + R * .8, { move: { ax: 'y', get q() { return sobe().cy; } }, largo: true, balanca: true }); return m;
  }

  /* globo de mosaico girando na sua direção: a esfera leva para trás e para o lado, então é tocar e pular */
  function globo(x, y, z, R, mat, geo) {
    const v = [2.0, 2.8, 3.6][D], lado = t => Math.sin(t * 1.15) * [1.2, 1.9, 2.5][D], cx = (h, w) => { const b = addBox(x - w, G + h - .5, z - w, x + w, G + h, z + w, null, { type: 'move', grab: false, surf: 'conc' }); b.amp = 0; b.ax = 'z'; b.vel = v; b.velx = lado; return b; }; cx(y, R * .56); cx(y - .30, R * .74); cx(y - .62, R * .88);
    const g = novo(x, y - R, z), s = new T.Mesh(geo || new T.SphereGeometry(R, low ? 30 : 44, low ? 20 : 30), mat); s.castShadow = s.receiveShadow = true; g.add(s); let a0 = 0, u = null; const qx = new T.Quaternion(), qz = new T.Quaternion(), EX = new T.Vector3(1, 0, 0), EZ = new T.Vector3(0, 0, 1);
    anima(z, g, t => { const d = u === null ? 0 : clamp(t - u, 0, .1); u = t; s.quaternion.premultiply(qx.setFromAxisAngle(EX, v / R * d)).premultiply(qz.setFromAxisAngle(EZ, -lado(t) / R * d)).normalize(); }); dica(z + 4, 'globoM'); F.ponto(x, y, z, { balanca: true }); return g;
  }

  /* lona esticada no fundo do pátio: quem cai volta para cima */
  function lona(x, y, z, w, d, v) { const b = addBox(x - w / 2, G + y - .3, z - d / 2, x + w / 2, G + y + .014, z + d / 2, null, { type: 'spring', grab: false, surf: 'pano' }); b.forca = v; const g = new T.PlaneGeometry(w, d, 10, 6), p = g.attributes.position; g.rotateX(-PI / 2); for (let i = 0; i < p.count; i++) p.setY(i, -.22 * (1 - Math.pow(Math.abs(p.getX(i)) / w * 2, 2)) * (1 - Math.pow(Math.abs(p.getZ(i)) / d * 2, 2))); g.computeVertexNormals(); put(pano('#2a5fa8'), g, x, G + y, z); for (const e of [-1, 1]) { V(liso('#e8d9b0', .8), w + .1, .06, .06, x, y - .02, z + e * d / 2, NC); V(liso('#e8d9b0', .8), .06, .06, d, x + e * w / 2, y - .02, z, NC); for (const s of [-1, 1]) put(M.steel, cyl(.05, y + .1, 7), x + e * (w / 2 + .1), G + y / 2, z + s * (d / 2 - .05)); } return b; }
  return { guardaSol, balanca, carrinho, roda, globo, lona };
};
window.CamacariMecs.DICAS = { guardaSolF: 'Guarda-sol aberto joga você para cima. Quando ele treme, vai fechar.', balanca: 'Balança: o prato em que você pisa desce e o outro sobe. {pular} antes de chegar embaixo.', carrinhoS: 'Carrinho de feira: suba que ele arranca. Pule com ele correndo para ir mais longe.', rodaS: 'Suba numa tábua da roda e espere, ou pule de tábua em tábua até a laje.', globoM: 'O globo gira contra você: pise e pule logo.' };
