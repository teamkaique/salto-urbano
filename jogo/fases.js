/* Fases: peças de montagem, os nove mapas e a área de treino. */
window.Fases = function (T, city) {
  /* as peças dos desastres ficam em desastres.js */ const { M, box, cyl, put } = city, SURF = new Map([[M.steel, 'metal'], [M.duct, 'metal'], [M.crate, 'madeira'], [M.vidro, 'vidro'], [M.beam, 'metal'], [M.grade, 'metal'], [M.boost, 'conc']]);
  const low_ = !!city.leve, coinGeo = new T.CylinderGeometry(.3, .3, .07, 24), tokGeo = new T.TorusGeometry(.42, .09, 10, 28), tokGeo2 = new T.OctahedronGeometry(.24);

  function montar(def, world, D = 1) { // D: 0 fácil, 1 normal, 2 difícil
    let s = def.semente || 7; const rng = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, rnd = (a, b) => a + rng() * (b - a);
    const L = { boxes: [], movers: [], coins: [], fichas: [], cps: [], hints: [], est: [], pontos: [], rotas: [], roofs: [], finish: null, vapor: [], traps: [], anim: [], cabos: [], barras: [], equipes: [], lugares: [], bombeiros: [], cheio: [], cenas: [], regioes: [], sempre: [] };
    const PE = def.gigante ? v => Math.max(.4, v + 60.3) : () => 60; // quanto cada prédio desce até a rua: na fase gigante o caminho começa no chão
    const RIT = [1.4, 1, .78][D], DUTY = [.34, .47, .55][D]; let nCp = 0; // ritmo e tempo ligado das armadilhas
    let x = 0, y = 0, z = 0, cur = null, last = null, fach = def.fach || [0, 1, 2, 3, 4, 5]; const later = [];
    function addBox(minx, miny, minz, maxx, maxy, maxz, mat, o = {}) {
      if (mat) put(mat, box(maxx - minx, maxy - miny, maxz - minz, o.tile || 2), (minx + maxx) / 2, (miny + maxy) / 2, (minz + maxz) / 2, { cast: o.cast });
      const b = { minx, miny, minz, maxx, maxy, maxz, type: o.type || 'solid', grab: o.grab !== false, surf: o.surf || SURF.get(mat) || 'conc' }; if (o.fino) b.fino = true; L.boxes.push(b); return b;
    }
    const pt = (px, py, pz, o) => L.pontos.push({ x: px, y: py, z: pz, ...o });
    const trap = (tipo, zc, raio, on, caixa, o) => { const a = { tipo, z: zc, raio, on, caixa, vx: o.vx || 0, forca: o.forca || 0 }; L.traps.push(a); if (o.g) L.anim.push({ z: zc, g: o.g, ver: o.ver }); return a; };
    const dica = tipo => L.hints.push({ z: z + 7, tipo });
    const DZ = { M, box, cyl, put, city, L, addBox, pt, D, aoTelhado: null, trap, dica, world, RIT, fach: i => fach[i % fach.length], set fachadas(v) { fach = v; }, get x() { return x; }, set x(v) { x = v; }, get y() { return y; }, set y(v) { y = v; }, get z() { return z; }, set z(v) { z = v; }, get cur() { return cur; }, set cur(v) { cur = v; }, get B() { return B; } };
    /* passagem de serviço: atravessa por dentro, no nível de baixo, o prédio que se sobe pela fachada. Teto a 1,05 m quase de ponta a ponta: só passa quem desliza (embaixo do teto o corpo não para).
       No meio há um vão onde se fica em pé; no fundo, o poço de ventilação tem uma mola e devolve a pessoa ao telhado, atrás da bandeira. A subida continua como estava. Medidas fixas, sem sorteio: o resto do mapa não muda */
    function passagem(p, len, w, piso, fi) {
      const y0 = p.y, y1 = y, xc = x - 2, hw = 1.05, H = 2.6, za = z - 4.4, zb = za - 2.4, zs = zb - 3.4, zd = zs - 2.5, zf = z - len, xe = x - w / 2, xd = x + w / 2, NC = { cast: false }, meio = (a, b) => (a + b) / 2, sup = o => ({ surf: o || 'conc' });
      /* o que segura o corpo: chão, um bloco de cada lado e, por cima do corredor, o prédio menos o poço */
      addBox(xe, y0 - PE(y0), zf, xd, y0, z, null); addBox(xe, y0, zf, xc - hw, y1, z, null); addBox(xc + hw, y0, zf, xd, y1, z, null); const teto = [addBox(xc - hw, y0 + 1.05, za, xc + hw, y1, z, null), addBox(xc - hw, y0 + H, zb, xc + hw, y1, za, null), addBox(xc - hw, y0 + 1.05, zs, xc + hw, y1, zb, null)]; addBox(xc - hw, y0, zf, xc + hw, y1, zd, null, { grab: false });
      /* prédio: andares de cima, faixa de serviço no nível do corredor e o que desce até a rua */
      const zc = meio(z, zf); city.building(fi, x, zc, w, len, y1, y1 - y0 - H, true, .5, false); for (let yy = y1 - 3.1; yy > y0 + H + .3; yy -= 3) for (const [a, b, c, d] of [[w + .14, .07, 0, len / 2], [w + .14, .07, 0, -len / 2], [.07, len, w / 2, 0], [.07, len, -w / 2, 0]]) put(M.conc, box(a, .16, b), x + c, yy, zc + d, NC); if (fi % 6 !== 3) for (const a of [-1, 1]) for (const b of [-1, 1]) put(M.conc, box(.5, y1 - y0 - H - .1, .5), x + a * (w / 2 - .2), (y1 + y0 + H) / 2 - .1, zc + b * (len / 2 - .2), NC); city.building(fi, x, zc, w, len, y0, PE(y0), true, 0); for (const [a, b] of [[xe, xc - hw - .12], [xc + hw + .12, xd]]) city.building(fi, meio(a, b), zc, b - a, len, y0 + H, H, true, 0, false);
      const topo = (a, b, c, d) => { const g = box(b - a, .06, c - d, 2), u = g.attributes.uv, q = g.attributes.position, X = meio(a, b), Z = meio(c, d); if (u) for (let i = 8; i < 12; i++) u.setXY(i, (q.getX(i) + X) / 2, (q.getZ(i) + Z) / 2); put(piso, g, X, y1 - .03, Z, { faces: [2] }); }; topo(xe, xd, z, zs); topo(xe, xc - hw, zs, zd); topo(xc + hw, xd, zs, zd); topo(xe, xd, zd, zf);
      /* frente: parede de tijolo com a boca da passagem, placa acesa e moldura listrada */
      const f = z + .06, tij = (a, b, c, d) => put(M.tijolo, box(b - a, d - c, .12), meio(a, b), y0 + meio(c, d), f); tij(xe, xc - hw, 0, H); tij(xc + hw, xd, 0, H); tij(xc - hw, xc + hw, 1.05, H); if (DZ.tel) DZ.tel.mural(meio(xc + hw + .1, xd), xd - xc - hw - .1, y0, y0 + .12, y0 + H - .1, f + .06); put(M.conc, box(w + .2, .2, .34), x, y0 + H + .02, z + .1);
      put(M.hazard, box(hw * 2 + .34, .17, .26), xc, y0 + 1.14, z + .06); for (const e of [-1, 1]) put(M.hazard, box(.17, 1.06, .26), xc + e * (hw + .085), y0 + .53, z + .06); put(M.dark, box(2.36, .74, .1), xc, y0 + 1.72, z + .16); put(M.lamp, box(2.1, .07, .12), xc, y0 + 2.2, z + .3, NC); { const g = new T.PlaneGeometry(2.24, .62); put(placaPassa(), g, xc, y0 + 1.72, z + .22, NC); }
      for (const [a, k] of [[1.1, 1], [1.8, 1], [2.5, 1], [-.9, 0], [-2.2, 0], [-3.5, 0], [-7.5, 0], [-8.8, 0]]) for (const e of [-1, 1]) put(M.seta, box(k ? .62 : .5, .02, .15), xc + e * (k ? .22 : .17), y0 + .03, z + a, { ry: e * -.75, cast: false });
      /* corredor: chão cimentado, paredes de azulejo, teto baixo com tubulação à mostra e fita de luz dos dois lados */
      const pare = (a, b, h, m = M.conc) => { for (const e of [-1, 1]) put(m, box(.1, h, a - b), xc + e * (hw + .05), y0 + h / 2, meio(a, b)); }; pare(z, za, 1.05); pare(za, zb, H, M.tijolo); pare(zb, zs, 1.05); put(M.conc, box(hw * 2, .02, z - zd), xc, y0 + .01, meio(z, zd), NC);
      for (const [a, b] of [[z, za], [zb, zs]]) { put(M.duct, box(hw * 2, .1, a - b, 1.4), xc, y0 + 1.1, meio(a, b)); for (const e of [-1, 1]) { put(M.hazard, box(.03, .1, a - b), xc + e * (hw - .015), y0 + .06, meio(a, b), NC); for (let k = .7; k < a - b; k += 1.35) put(M.lamp, box(.04, .07, .8), xc + e * (hw - .02), y0 + .86, a - k, NC); } for (let k = .3; k < a - b; k += 1.1) put(M.steel, box(hw * 2, .03, .06), xc, y0 + 1.045, a - k, NC); }
      for (const [q, s] of [[za, -1], [zb, 1]]) { put(M.tijolo, box(hw * 2, H - 1.05, .1), xc, y0 + (H + 1.05) / 2, q + s * -.05 + (s < 0 ? 0 : 0)); put(M.hazard, box(hw * 2, .13, .14), xc, y0 + 1.12, q, NC); }
      put(M.conc, box(hw * 2, .1, za - zb), xc, y0 + H + .05, meio(za, zb)); put(M.lamp, box(.9, .06, .2), xc, y0 + H - .03, meio(za, zb), NC); for (const [r, h] of [[.09, 2.3], [.06, 2.08], [.05, 1.93]]) put(M.steel, cyl(r, za - zb, 10), xc - hw + .14, y0 + h, meio(za, zb), { rx: Math.PI / 2, cast: false }); put(M.ac, box(.1, .8, .6), xc + hw - .05, y0 + 1.35, meio(za, zb) + .3, NC); put(M.perigo, box(.03, .1, .1), xc + hw - .12, y0 + 1.6, meio(za, zb) + .3, NC);
      /* poço: tijolo até em cima, escada de marinheiro, a mola no chão e a borda marcada no telhado */
      const ps = meio(zs, zd), ha = y1 - y0; for (const e of [-1, 1]) put(M.tijolo, box(.1, ha, 2.5), xc + e * (hw + .05), y0 + ha / 2, ps); put(M.tijolo, box(hw * 2 + .2, ha, .1), xc, y0 + ha / 2, zd - .05); put(M.tijolo, box(hw * 2 + .2, ha - 1.05, .1), xc, y0 + 1.05 + (ha - 1.05) / 2, zs + .05);
      for (const e of [-1, 1]) put(M.steel, box(.05, ha - .3, .05), xc + e * .24, y0 + ha / 2, zd + .1, NC); for (let k = .4; k < ha - .2; k += .38) put(M.steel, box(.48, .035, .035), xc, y0 + k, zd + .1, NC); for (let k = 2.2; k < ha - .6; k += 2.1) for (const e of [-1, 1]) put(M.lamp, box(.05, .07, .7), xc + e * (hw - .03), y0 + k, ps, NC);
      const zm = zs - 1.6, mo = addBox(xc - .85, y0, zm - .75, xc + .85, y0 + .3, zm + .75, null, { type: 'spring', grab: false, surf: 'mola' }); mo.forca = Math.sqrt(60 * (ha + .9)); put(M.dark, box(1.4, .03, 1.2), xc, y0 + .27, zm); for (const e of [-1, 1]) { put(M.pad, box(.2, .09, 1.5), xc + e * .75, y0 + .27, zm); put(M.pad, box(1.4, .09, .2), xc, y0 + .27, zm + e * .65); for (const q of [-1, 1]) put(M.steel, cyl(.03, .26, 8), xc + e * .7, y0 + .13, zm + q * .6); }
      for (const e of [-1, 1]) { put(M.hazard, box(.14, .05, 2.78), xc + e * (hw + .07), y1 + .025, ps, NC); put(M.hazard, box(hw * 2, .05, .14), xc, y1 + .025, ps + e * 1.32, NC); } put(M.grade, box(.95, .05, 2.4, 1), xc + hw + .7, y1 + .045, ps, NC); if (city.luz) for (const q of [meio(z, za), meio(za, zb), ps]) { const v = new T.Vector3(xc, y0 + (q === ps ? 2.4 : .95), q); v.v = .3; city.luz(v); }
      (L.passas ||= []).push({ x: xc, y: y0, topo: y1, z0: z, za, zb, zs, zd, teto, pts: [{ x: xc, y: y0, z: z + 1.3 }, { x: xc, y: y0, z: meio(za, zb) }, { x: xc, y: y0, z: zm }, { x: xc, y: y1, z: zd - .9 }] });
      return { x0: xc - hw - .15, x1: xc + hw + .15, z0: zd - .1, z1: zs + .1 };
    }
    /* placa da passagem, desenhada uma vez para o jogo todo */
    function placaPassa() {
      if (city.placaPassa || typeof document === 'undefined') return city.placaPassa || M.dark; const c = document.createElement('canvas'); c.width = 512; c.height = 142; const g = c.getContext('2d'); g.fillStyle = '#f2b51d'; g.fillRect(0, 0, 512, 142); g.fillStyle = '#15171b'; g.fillRect(9, 9, 494, 124); g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 52px Bungee, Impact, sans-serif'; g.fillText('PASSAGEM', 256, 48); g.font = '700 32px Arial, sans-serif'; g.fillText('deslize por baixo', 256, 100); for (const e of [-1, 1]) { const X = 256 + e * 205; g.beginPath(); g.moveTo(X - 22, 78); g.lineTo(X + 22, 78); g.lineTo(X, 116); g.fill(); }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.onUpdate = () => { c.width = c.height = 0; t.onUpdate = null; }; const m = new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .55, roughness: .6 }); if (city.compart) city.compart.add(m); return city.placaPassa = m;
    }
    const B = {
      fimPrep() { last = null; return B; },
      roof(len, w = 8, o = {}) {
        if (DZ.aoTelhado) DZ.aoTelhado();
        const tl = DZ.aoTelhado ? null : DZ.tel, ver = tl && tl.soVer /* só a aparência muda: sorteio e colisão ficam como eram */, n = L.roofs.length, bx = o.oco ? 3.4 : 0; const ps = tl && !o.oco && !o.dentro ? tl.piso() : null, pas = DZ.passa; DZ.passa = null; let furo = null;
        if (pas && ps) furo = passagem(pas, len, w, ps, fach[n % fach.length]); else { city.building(o.torre ? 3 : fach[n % fach.length], x, z - len / 2, w, len, y - bx, PE(y), true, 2, ps); addBox(x - w / 2, y - PE(y), z - len, x + w / 2, y - bx, z, null, { surf: o.surf }); }
        cur = { x, y, z0: z, z1: z - len, w, len }; if (furo) cur.furo = furo; L.roofs.push(cur); if (o.surf === 'terra') put(M.leaf, box(w - .6, .03, len, 2), x, y + .012, z - len / 2, { cast: false });
        if (!o.limpo && !o.surf && !DZ.aoTelhado && !def.gigante && !def.demolicao && !def.trilhos) (L.pelos ||= []).push({ k: 'beira', x, y, z0: z, z1: z - len, w }); /* musgo junto da mureta: só enfeite (pelo.js) */
        if (tl) { if (!o.limpo) for (const e of [-1, 1]) addBox(x + e * w / 2 - (e > 0 ? .3 : 0), y, z - len, x + e * w / 2 + (e < 0 ? .3 : 0), y + .35, z, null, { grab: false }); tl.veste(cur, o); if (ver && !o.limpo) { rng(); rng(); } }
        if (!o.limpo && !tl) for (const e of [-1, 1]) {
          addBox(x + e * w / 2 - (e > 0 ? .3 : 0), y, z - len, x + e * w / 2 + (e < 0 ? .3 : 0), y + .35, z, M.conc, { grab: false }); put(M.steel, box(.36, .04, len), x + e * (w / 2 - .15), y + .37, z - len / 2);
          if (rng() < .6) { const px = x + e * (w / 2 - .55); put(M.steel, cyl(.05, len * .8, 8), px, y + .1, z - len / 2, { rx: Math.PI / 2 }); for (let k = 0; k < 4; k++) put(M.dark, box(.2, .08, .1), px, y + .04, z - len * (.2 + k * .2)); }
        }
        for (const e of [z - .02, z - len + .02]) put(M.steel, box(w, .05, .12), x, y + .005, e, { cast: false });
        if (D === 0 && !def.treino) for (const k of [0, .7]) for (const e of [-1, 1]) put(M.seta, box(.9, .02, .2), x + e * .3, y + .03, z - len + 2.6 + k, { ry: e * -.75, cast: false }); // no fácil, setas no piso apontam o caminho
        if (!o.vazio && !DZ.aoTelhado && (!tl || ver)) {
          if (rng() < .7 && len > 11) later.push([cur, rnd(.2, .8), rng() < .5 ? -1 : 1]);
          if (rng() < .5) { const e = rng() < .5 ? -1 : 1, vx = x + e * (w / 2 - .16), vz = z - len * rnd(.2, .8); put(M.steel, cyl(.03, 3.6, 6), vx, y + 2, vz); for (let k = 0; k < 4; k++) put(M.steel, box(.9 - k * .16, .02, .02), vx, y + 2.6 + k * .32, vz); }
          if (rng() < .5) { const e = rng() < .5 ? -1 : 1, vx = x + e * (w / 2 - .5), vz = z - len * rnd(.25, .75); put(M.steel, cyl(.12, .9, 10), vx, y + .45, vz); put(M.steel, new T.ConeGeometry(.22, .18, 12), vx, y + 1, vz); L.vapor.push({ x: vx, y: y + 1.1, z: vz }); }
          if (rng() < .4) { const e = rng() < .5 ? -1 : 1, vx = x + e * (w / 2 - .2), vz = z - len * rnd(.2, .8); put(M.pole, new T.SphereGeometry(.42, 14, 8, 0, 6.3, 0, 1.1), vx, y + .75, vz, { rx: -1.1, ry: e }); put(M.steel, cyl(.03, .8, 6), vx, y + .5, vz); }
          if (len > 8) { const e = n % 2 ? 1 : -1; city.lamp(x + e * (w / 2 - .16), y + .35, z - len * .5); }
        }
        pt(x, y, z - Math.min(1.4, len * .3)); pt(x, y, z - len + .9); z -= len; return B;
      },
      extras() { for (const [r, f, e] of later) { const q = r.z0 - f * r.len, bx = r.x + e * (r.w / 2 - 1); if (L.boxes.some(b => b.maxy - b.miny < 50 && !(b.maxy - r.y < .4) && b.minz < q + 2.6 && b.maxz > q - 2.6 && b.minx < bx + 1.7 && b.maxx > bx - 1.7 && b.miny < r.y + 3 && b.maxy > r.y - .5)) continue; const c = cur; cur = r; B.ac(f, e); cur = c; } },
      gap(g, dy = 0, dx = 0) { if (!def.treino && !def.fixo) g += g > 6 ? [-.5, 0, .2][D] : g >= 2.5 ? [-.3, 0, .35][D] : 0; last = { zA: z, xA: x, yA: y }; z -= g; y += dy; x += dx; Object.assign(last, { zB: z, xB: x, yB: y }); return B; },
      at: f => cur.z0 - f * cur.len,
      hint(f, html) { L.hints.push({ z: B.at(f), html }); return B; },
      /* --- itens --- */
      coin(cx, cy, cz) { const m = new T.Object3D(); m.rotation.x = Math.PI / 2; m.position.set(cx, cy, cz); /* o jogo desenha todas de uma vez, em InstancedMesh */ L.coins.push({ m, x: cx, y: cy, z: cz, got: false }); return B; },
      coins(f0, f1, n, dx = 0, h = 1.1) { for (let i = 0; i < n; i++) B.coin(cur.x + dx, cur.y + h, B.at(f0 + (f1 - f0) * (n > 1 ? i / (n - 1) : 0))); return B; },
      arc(n = 3) { if (last) for (let i = 1; i <= n; i++) { const t = i / (n + 1); B.coin(last.xA + (last.xB - last.xA) * t, last.yA + (last.yB - last.yA) * t + 1.2 + 1.6 * Math.sin(Math.PI * t), last.zA + (last.zB - last.zA) * t); } return B; },
      ficha(fx, fy, fz, nome, seg, dif, vel) { const g = new T.Group(), mt = vel ? M.fichaV : seg ? M.fichaS : M.ficha; g.add(new T.Mesh(tokGeo, mt), new T.Mesh(tokGeo2, mt)); g.position.set(fx, fy + 1.15, fz); world.add(g); L.fichas.push({ m: g, x: fx, y: fy + 1.15, z: fz, nome, seg, dif, vel: !!vel, got: false }); return B; },
      cp(f) {
        if (D === 2 && nCp++ % 2) return B; const zc = B.at(f), xx = cur.x + cur.w / 2 - .8; put(M.pole, cyl(.04, 3, 10), xx, cur.y + 1.5, zc); put(M.conc, cyl(.28, .14, 16), xx, cur.y + .07, zc);
        const fl = new T.Mesh(new T.PlaneGeometry(1.1, .7, 10, 4), (city.vis ? city.vis.tecido : m => m)(new T.MeshStandardMaterial({ color: city.C('#a8322a'), side: T.DoubleSide, roughness: .95 }))); fl.position.set(xx - .58, cur.y + 2.6, zc); fl.castShadow = true; world.add(fl); L.cps.push({ x: cur.x, y: cur.y, z: zc, flag: fl, on: false }); return B;
      },
      finish(f) {
        const zc = B.at(f), hw = cur.w / 2 - .6; for (const e of [-1, 1]) { for (const a of [-.15, .15]) for (const b of [-.15, .15]) put(M.steel, cyl(.03, 4.4, 8), cur.x + e * hw + a, cur.y + 2.2, zc + b); for (let k = 0; k < 9; k++) put(M.steel, box(.42, .03, .03), cur.x + e * hw, cur.y + .3 + k * .5, zc, { rz: k % 2 ? .7 : -.7 }); put(M.conc, box(.8, .15, .8), cur.x + e * hw, cur.y + .075, zc); }
        put(M.check, new T.BoxGeometry(hw * 2, .8, .06), cur.x, cur.y + 3.9, zc); L.finish = { x: cur.x, y: cur.y, z: zc, w: cur.w }; L.pontos.pop(); pt(cur.x, cur.y, zc - .8, { fim: true }); return B;
      },
      /* --- obstáculos sobre o telhado (f = fração do comprimento) --- */
      block(f, h, d = 2, w = null, dx = 0, mat = M.conc) { w = w || cur.w; const zc = B.at(f), bx = cur.x + dx; addBox(bx - w / 2, cur.y, zc - d / 2, bx + w / 2, cur.y + h, zc + d / 2, mat); for (const e of [-1, 1]) put(M.steel, box(w + .06, .06, .1), bx, cur.y + h - .02, zc + e * d / 2); return B; },
      mureta(f, dx = 0, w = null, h = .95) { w = w || cur.w - .6; const zc = B.at(f), bx = cur.x + dx; addBox(bx - w / 2, cur.y, zc - .17, bx + w / 2, cur.y + h, zc + .17, M.tijolo); put(M.conc, box(w + .1, .07, .46), bx, cur.y + h - .01, zc); return B; },
      grade(f, dx = 0, w = null) { w = w || cur.w - .6; const zc = B.at(f), bx = cur.x + dx; addBox(bx - w / 2, cur.y, zc - .05, bx + w / 2, cur.y + 1.05, zc + .05, null, { surf: 'metal' }); for (const h of [1.02, .55, .15]) put(M.hazard, box(w, .06, .06), bx, cur.y + h, zc); for (let k = 0; k <= Math.round(w / 1.4); k++) put(M.hazard, box(.06, 1.04, .06), bx - w / 2 + k * w / Math.round(w / 1.4), cur.y + .52, zc); return B; },
      banco(f, dx = 0, w = 3.2, d = 2.3) { // mesa longa: pede o kong
        const zc = B.at(f), bx = cur.x + dx; addBox(bx - w / 2, cur.y, zc - d / 2, bx + w / 2, cur.y + 1.05, zc + d / 2, null, { surf: 'metal' }); put(M.duct, box(w, .85, d, 1.4), bx, cur.y + .5, zc); put(M.hazard, box(w + .08, .12, d + .08), bx, cur.y + .99, zc); put(M.dark, box(w - .2, .1, d - .2), bx, cur.y + .05, zc); return B;
      },
      muro(f, h = 3.5, dx = 0, w = null, d = .7) { w = w || cur.w; const zc = B.at(f), bx = cur.x + dx; addBox(bx - w / 2, cur.y, zc - d / 2, bx + w / 2, cur.y + h, zc + d / 2, M.tijolo); put(M.conc, box(w + .02, .12, d + .012), bx, cur.y + h - .055, zc); for (const e of [-1, 1]) put(M.tijolo, box(.5, h, d + .24), bx + e * (w / 2 - .25), cur.y + h / 2, zc); if (DZ.tel && w > 3.4) DZ.tel.mural(bx, w - 1, cur.y, cur.y + .2, cur.y + h - .15, zc + d / 2); return B; },
      crate(f, dx = 0, c = 1.2, h = c) { const zc = B.at(f); addBox(cur.x + dx - c / 2, cur.y, zc - c / 2, cur.x + dx + c / 2, cur.y + h, zc + c / 2, M.crate, { tile: c }); return B; },
      duct(f, w = null, dx = 0) {
        w = w || cur.w; const zc = B.at(f), bx = cur.x + dx; addBox(bx - w / 2, cur.y + 1.05, zc - .7, bx + w / 2, cur.y + 2.1, zc + .7, M.duct, { tile: 1.4 });
        for (let k = 0; k <= 3; k++) put(M.steel, box(.07, 1.13, 1.48), bx - w / 2 + .5 + k * (w - 1) / 3, cur.y + 1.575, zc); for (const e of [-1, 1]) addBox(bx + e * (w / 2 - .15) - .1, cur.y, zc - .1, bx + e * (w / 2 - .15) + .1, cur.y + 1.05, zc + .1, M.steel); return B;
      },
      fresta(f, h = 4.6, w = null, mt = M.tijolo) { w = w || cur.w; const zc = B.at(f); addBox(cur.x - w / 2, cur.y + 1.05, zc - .25, cur.x + w / 2, cur.y + h, zc + .25, null, { grab: false }); put(mt, box(w, h - 1.05, .5), cur.x, cur.y + (h + 1.05) / 2, zc); if (DZ.tel && mt === M.tijolo) DZ.tel.mural(cur.x, w, cur.y + 1.05, cur.y + 1.3, cur.y + h, zc + .25); put(M.hazard, box(w, .16, .56), cur.x, cur.y + 1.12, zc); for (const e of [-1, 1]) addBox(cur.x + e * (w / 2 - .2) - .2, cur.y, zc - .25, cur.x + e * (w / 2 - .2) + .2, cur.y + 1.05, zc + .25, mt); return B; },
      /* salão em obra: a entrada e a saída são abertas de lado a lado, só com um pilar em cada canto. A colisão era de uma porta estreita que não aparece */
      vaosAbertos() { const r = cur; for (const b of L.boxes) { if (b.sl || b.minz < r.z1 - .1 || b.maxz > r.z0 + .1 || Math.abs(b.maxz - b.minz - .24) > .01 || b.miny < r.y - .1 || b.minx < r.x - r.w / 2 - .1 || b.maxx > r.x + r.w / 2 + .1) continue; if (b.miny < r.y + .1) { if (b.maxx < r.x) b.maxx = b.minx + .5; else if (b.minx > r.x) b.minx = b.maxx - .5; } else b.sai = true; } L.boxes = L.boxes.filter(b => !b.sai); return B; },
      casinha(f, dx, w = 3, d = 3, h = 2.4) { const zc = B.at(f), bx = cur.x + dx; addBox(bx - w / 2, cur.y, zc - d / 2, bx + w / 2, cur.y + h, zc + d / 2, M.tijolo); put(M.roof, box(w + .03, .1, d + .03), bx, cur.y + h - .045, zc); put(M.dark, box(.95, 1.9, .06), bx, cur.y + .95, zc + d / 2 + .02); put(M.lamp, box(.3, .1, .12), bx, cur.y + 2.05, zc + d / 2 + .08, { cast: false }); return B; },
      chamine(f, dx, h = 2.6) { const zc = B.at(f), bx = cur.x + dx; addBox(bx - .45, cur.y, zc - .45, bx + .45, cur.y + h, zc + .45, M.tijolo); put(M.conc, box(1.1, .14, 1.1), bx, cur.y + h, zc); put(M.dark, cyl(.18, .5, 10), bx, cur.y + h + .28, zc); L.vapor.push({ x: bx, y: cur.y + h + .6, z: zc }); return B; },
      /* rampa: sobe de h0 a h1 enquanto se avança */
      rampa(f0, f1, h0, h1, w = null, dx = 0, mat = M.telha) {
        w = w || cur.w; const za = B.at(f0), zb = B.at(f1), bx = cur.x + dx, mh = Math.max(h0, h1), g = box(w, mh, za - zb, 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) a.setY(i, (a.getZ(i) > 0 ? h0 : h1) - mh / 2 + .001); g.computeVertexNormals();
        put(mat, g, bx, cur.y + mh / 2, (za + zb) / 2); const b = addBox(bx - w / 2, cur.y, zb, bx + w / 2, cur.y + mh, za, null, { grab: false, surf: mat === M.vidro ? 'vidro' : 'telha' }); b.sl = { ax: 'z', a: cur.y + h1, b: cur.y + h0 }; return B;
      },
      telhado(f, d = 6, h = 1.5, mat) { const k = d / 2 / cur.len; return B.rampa(f - k, f, .02, h, null, 0, mat).rampa(f, f + k, h, .02, null, 0, mat); },
      spring(f, dx = 0, forca) { const zc = B.at(f), sx = cur.x + dx, b = addBox(sx - 1, cur.y, zc - 1, sx + 1, cur.y + .3, zc + 1, null, { type: 'spring', grab: false, surf: 'mola' }); if (forca) b.forca = forca; put(M.dark, box(1.6, .03, 1.6), sx, cur.y + .27, zc); for (const e of [-1, 1]) { put(M.pad, box(.22, .09, 2), sx + e * .89, cur.y + .27, zc); put(M.pad, box(1.6, .09, .22), sx, cur.y + .27, zc + e * .89); for (const q of [-1, 1]) put(M.steel, cyl(.03, .26, 8), sx + e * .85, cur.y + .13, zc + q * .85); } return B; },
      boost(f, dx = 0, len = 3) { const zc = B.at(f); addBox(cur.x + dx - 1.2, cur.y, zc - len / 2, cur.x + dx + 1.2, cur.y + .04, zc + len / 2, M.boost, { type: 'boost', tile: 2.4, grab: false, cast: false }); return B; },
      ac(f, e) { const zc = B.at(f), xx = cur.x + e * (cur.w / 2 - 1); addBox(xx - .6, cur.y, zc - .7, xx + .6, cur.y + 1, zc + .7, null, { surf: 'metal' }); city.acUnit(xx, cur.y, zc, true); return B; },
      tank(f, e) { const zc = B.at(f), xx = cur.x + e * (cur.w / 2 - 1.4); /* a caixa fica sobre quatro pés: embaixo é vazio, e quem desliza passa. No percurso gravado (fixo) continua inteira */ if (def.fixo) addBox(xx - 1.1, cur.y, zc - 1.1, xx + 1.1, cur.y + 3.4, zc + 1.1, null, { surf: 'madeira' }); else { addBox(xx - 1.1, cur.y + 1.3, zc - 1.1, xx + 1.1, cur.y + 3.4, zc + 1.1, null, { surf: 'madeira' }); for (const a of [-1, 1]) for (const b of [-1, 1]) addBox(xx + a * .75 - .06, cur.y, zc + b * .75 - .06, xx + a * .75 + .06, cur.y + 1.3, zc + b * .75 + .06, null, { surf: 'metal', grab: false }); } city.waterTank(xx, cur.y, zc, true); return B; },
      billboard(f, e) { L.cheio.push([cur.x + e * (cur.w / 2 + 5.4), B.at(f), 5.5]); city.billboard(cur.x + e * (cur.w / 2 + 5.4), cur.y - 1, B.at(f), -e * .45, L.roofs.length % 4); return B; },
      dumpster(f, dx) { const zc = B.at(f), bx = cur.x + dx; addBox(bx - .9, cur.y, zc - .65, bx + .9, cur.y + 1.25, zc + .65, null, { surf: 'metal' }); put(M.leaf, box(1.8, 1.1, 1.3), bx, cur.y + .62, zc); put(M.dark, box(1.9, .1, 1.4), bx, cur.y + 1.2, zc); return B; },
      alley(h = 15) {
        for (const e of [-1, 1]) { const cx = cur.x + e * (cur.w / 2 + 3), cz = (cur.z0 + cur.z1) / 2; city.building(fach[(L.roofs.length + (e > 0 ? 1 : 2)) % fach.length], cx, cz, 6, cur.len, cur.y + h, PE(cur.y) + h, true, 1); if (DZ.tel) DZ.tel.beco(e, cur.x + e * cur.w / 2, cur.z0, cur.z1, cur.y + h, cur.y, fach[(L.roofs.length + (e > 0 ? 1 : 2)) % fach.length] % 11); addBox(cx - 3, cur.y - PE(cur.y), cur.z1, cx + 3, cur.y + h, cur.z0, null);
          for (let k = 0; k < cur.len / 6; k++) { const q = cur.z0 - 3 - k * 6, ix = cur.x + e * (cur.w / 2 - .5); put(M.steel, box(1, .06, 2.4), ix, cur.y + 6.6, q); put(M.steel, box(.04, .9, 2.4), ix - e * .5, cur.y + 7.1, q); put(M.steel, box(.05, 5.2, .05), ix, cur.y + 9.2, q, { rx: .5 }); if (k % 2) put(M.dark, cyl(.07, h, 8), cur.x + e * (cur.w / 2 - .1), cur.y + h / 2, q - 2.4); }
          for (let q = cur.z0 - 4; q > cur.z1 + 2; q -= 8) city.wallLamp(cur.x + e * (cur.w / 2 - .12), cur.y + 3.5, q - (e > 0 ? 4 : 0), e); city.sign(true, (L.roofs.length * 2 + (e > 0 ? 1 : 0)) % 6, 1.5, 5.6, cur.x + e * (cur.w / 2 - 1), cur.y + 10.6, cur.z0 - cur.len * (e > 0 ? .35 : .7) + .02, 0); }
        return B;
      },
      /* --- travessias --- */
      beam(len, w = .9) {
        last = null; dica('viga'); w *= [1.5, 1, .85][D]; addBox(x - w / 2, y - .5, z - len, x + w / 2, y, z, null, { grab: false, surf: 'metal', fino: true }); const c = z - len / 2; put(M.beam, box(w, .06, len), x, y - .03, c); put(M.beam, box(w, .06, len), x, y - .57, c); put(M.beam, box(.08, .5, len), x, y - .3, c); for (let k = .5; k < len; k += 1.5) put(M.beam, box(w * .9, .5, .04), x, y - .3, z - k);
        pt(x, y, z - len / 2); z -= len; return B;
      },
      painel(zc, len, px, y0, h, e) { // parede solta para correr; e = lado em que fica o corredor
        addBox(px - .15, y0, zc - len / 2, px + .15, y0 + h, zc + len / 2, M.conc, { grab: false }); for (let k = 0; k * 9 < len - 7; k++) city.sign(false, (L.roofs.length + k) % 4, Math.min(8.4, h * 1.7), Math.min(4.2, h * .85), px - e * .165, y0 + h * .52, zc + len / 2 - 4.4 - k * 9, -e * Math.PI / 2);
        for (const q of [0, h]) put(M.steel, box(.42, .14, len), px, y0 + q, zc); for (let q = zc + len / 2 - .3; q > zc - len / 2; q -= 3) put(M.steel, box(.12, h, .12), px + e * .22, y0 + h / 2, q); for (const q of [-.4, .4]) put(M.steel, box(.3, PE(y0), .3), px + e * .3, y0 - PE(y0) / 2, zc + q * len, { cast: false }); return B;
      },
      wallgap(len, e = 1, off = 2) { last = null; dica('parede'); B.painel(z - len / 2, len - 1.4, x + e * (off + .15), y - 2.5, 7.1, e); for (let i = 0; i < 4; i++) B.coin(x + e * (off - .5), y + 1.9 - i * .12, z - len * (.32 + i * .15)); z -= len; return B; },
      zigue(e = 1) { // dois painéis: parede → parede
        last = null; dica('zigue'); B.painel(z - 5, 8, x + e * 2.4, y - 2.5, 7.4, e); B.painel(z - 12.4, 8, x - e * 2.4, y - 2.5, 7.4, -e); for (const [q, w] of [[3.5, e], [6.5, e], [11, -e], [14, -e]]) B.coin(x + w * 1.7, y + 1.8, z - q); pt(x - e * 1.8, y + 1.5, z - 11.4, { ar: true }); z -= 17.4; return B;
      },
      mover(len, period = 4.2) { return B.plataforma(len, period, 'z'); },
      elevador(len, dy, period = 6) { B.plataforma(len, period, 'y', dy); y += dy; return B; },
      plataforma(len, period, ax, dy = 0) {
        last = null; dica(ax === 'y' ? 'elevador' : 'mover'); const c = ax === 'y' ? Math.min(3.4, len - 1.6) : 4.2, zc = z - len / 2, amp = ax === 'y' ? Math.abs(dy) / 2 + .1 : ax === 'x' ? 3 : len / 2 - c / 2 - .3, yc = ax === 'y' ? y + dy / 2 : y, b = addBox(x - c / 2, yc - .5, zc - c / 2, x + c / 2, yc, zc + c / 2, null, { type: 'move', grab: false, surf: 'metal' }); b.amp = amp; b.ax = ax;
        const g = new T.Group(); g.position.set(x, yc, zc); world.add(g); const add = (mat, geo, px, py, pz) => { const m = new T.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; g.add(m); };
        add(M.duct, box(c, .1, c, 1), 0, -.05, 0); for (const e of [-1, 1]) { add(M.hazard, box(.1, .22, c + .1), e * c / 2, -.12, 0); add(M.hazard, box(c, .22, .1), 0, -.12, e * c / 2); add(M.steel, box(.05, .05, c), e * c / 2, 1, 0); for (const k of [-1, 1]) { add(M.steel, box(.05, 1.1, .05), e * c / 2, .5, k * c / 2); add(M.dark, cyl(.018, 40, 5), e * c / 2, 21, k * c / 2); } }
        const c0 = ax === 'x' ? x : ax === 'y' ? yc : zc; const m = { b, g, ax, c0, q: c0, amp, w: Math.PI * 2 / period, ph: rng() * 6, g0: g.position[ax], d: 0 }; L.movers.push(m); pt(x, yc, zc, { move: m }); z -= len; return B;
      },
      poco(dy, vao = 3.3) { // duas paredes frente a frente: sobe-se pulando de uma para a outra
        dica('poco'); const zc = z + .2, h = dy + 1.2; addBox(cur.x - cur.w / 2, cur.y + 2.3, zc - .2, cur.x + cur.w / 2, cur.y + h, zc + .2, M.tijolo, { grab: false }); if (DZ.tel) DZ.tel.mural(cur.x, cur.w, cur.y + 2.3, cur.y + 2.6, cur.y + Math.min(h, 6.4) - .1, zc + .2); for (const e of [-1, 1]) addBox(cur.x + e * (cur.w / 2 - .2) - .2, cur.y, zc - .2, cur.x + e * (cur.w / 2 - .2) + .2, cur.y + 2.3, zc + .2, M.steel);
        put(M.hazard, box(cur.w, .14, .46), cur.x, cur.y + 2.36, zc); addBox(cur.x - cur.w / 2, cur.y - .4, z - vao, cur.x + cur.w / 2, cur.y, z, M.conc); for (let k = 0; k < dy - 2; k += 2) B.coin(cur.x, cur.y + 3 + k, z - vao / 2); last = null; pt(cur.x, cur.y, z - vao / 2); pt(cur.x, cur.y + dy, z - vao - .8, { ar: true }); z -= vao; y += dy; return B;
      },
      /* --- torre que desaba: cada pedaço é uma camada que o espetáculo move; a camada 'depois' é o caminho pelos destroços --- */
      em(k) { if (city.em) city.em(k); return B; },
      laje(len, w = 18, o = {}) { // superfície larga sem prédio próprio: fachada tombada, laje quebrada
        cur = { x, y, z0: z, z1: z - len, w: o.util || 10, len, semMirante: true }; L.roofs.push(cur); addBox(x - w / 2, y - 14, z - len, x + w / 2, y, z, null, { surf: o.surf || 'vidro' }); pt(x, y, z - 1.4); pt(x, y, z - len + .9); z -= len; last = null; return B;
      },
      viga(f, dx = 0, w = 9, h = .92) { // viga de aço caída de lado a lado
        const zc = B.at(f), bx = cur.x + dx; addBox(bx - w / 2, cur.y, zc - .17, bx + w / 2, cur.y + h, zc + .17, null, { surf: 'metal' }); put(M.beam, box(w + 1.4, .07, .36), bx, cur.y + h - .035, zc); put(M.beam, box(w + 1.4, .07, .36), bx, cur.y + h - .60, zc); put(M.beam, box(w + 1.4, .5, .06), bx, cur.y + h - .32, zc); for (const e of [-1, 0, 1]) put(M.esc, box(.7, h - .6, .5), bx + e * w * .42, cur.y + (h - .6) / 2, zc, { ry: e * .3 }); return B;
      },
      lajota(f, dx = 0, w = 9, d = 2.4) { // laje inteira apoiada nos escombros: passa-se por baixo deslizando
        const zc = B.at(f), bx = cur.x + dx; addBox(bx - w / 2, cur.y + 1.05, zc - d / 2, bx + w / 2, cur.y + 1.62, zc + d / 2, M.esc, { tile: 3 }); put(M.conc, box(w + .5, .16, d + .3, 3), bx, cur.y + 1.64, zc, { rz: .012 }); for (const e of [-1, 1]) addBox(bx + e * (w / 2 - .3) - .35, cur.y, zc - d / 2 + .1, bx + e * (w / 2 - .3) + .35, cur.y + 1.05, zc + d / 2 - .1, M.conc); for (let k = 0; k < 9; k++) put(M.beam, cyl(.016, .9, 5), bx - w / 2 + .4 + k * (w - .8) / 8, cur.y + 1.3, zc + d / 2 + .3, { rx: 1.2 + (k * 1.7 % 1) * .7, cast: false }); return B;
      },
      pedra(px, py, pz, s, mat = M.esc) { const g = new T.IcosahedronGeometry(s, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i), v = a.getY(i), w = a.getZ(i), k = .68 + .5 * Math.abs(Math.sin(u * 12.9 / s + v * 78.2 / s + w * 37.7 / s + px)); a.setXYZ(i, u * k, v * k * .75, w * k); } g.computeVertexNormals(); put(mat, g, px, py, pz, { ry: px * 7 + pz, rx: pz, cast: s > .35 }); return B; },
      monte(cx, y0, cz, r, n, alt = 1) { // pilha de escombros: blocos, lajes tortas, vigas e vergalhões
        for (let i = 0; i < n; i++) { const a = i * 2.399, q = Math.sqrt((i + .5) / n), px = cx + Math.cos(a) * q * r, pz = cz + Math.sin(a) * q * r, h = alt * (1 - q) * (.75 + .5 * Math.abs(Math.sin(i * 5.1))), k = i % 7, s = (.22 + .75 * Math.abs(Math.sin(i * 3.7))) * Math.min(1, r / 3.2);
          if (k < 4) B.pedra(px, y0 + h, pz, s, k % 2 ? M.esc : M.conc); else if (k === 4) put(M.conc, box(s * 3.4, .2, s * 2.2, 3), px, y0 + h + s * .4, pz, { rx: Math.sin(i) * .55, rz: Math.cos(i * 1.7) * .5, ry: i }); else if (k === 5) put(M.beam, box(.16, .22, s * 5), px, y0 + h + .35, pz, { rx: Math.sin(i * 2.1) * .5, ry: i * 1.3 }); else for (let j = 0; j < 4; j++) put(M.beam, cyl(.016, 1.3, 5), px + j * .13, y0 + h + .6, pz, { rx: Math.sin(i + j) * .8, rz: Math.cos(i * 2 + j) * .8, cast: false }); } return B;
      },
      torre() {
        const zT = z, Y0 = y, zP = z - 84, Yp = y - 8.8, cx = x, Wd = 20, Dp = 16, PI_ = 3.5, zc = zP - Dp / 2, cam = (k, f) => { B.em(k); f(); B.em(''); }, L4 = [0, 1, 4, 5], sr = (() => { let q = 5; return () => (q = (q * 16807) % 2147483647) / 2147483647; })(), rr = (a, b) => a + sr() * (b - a);
        const D_ = L.demo = { x: cx, zT, zP, Y0, Yp, gat: zT + 78, fim: zP - Dp, fogos: [], esm: [] };
        const cinta = (h, e = .10) => { for (const s of [-1, 1]) { put(M.conc, box(Wd + e * 2, .42, .18 + e), cx, Yp + h, zc + s * (Dp / 2 - .02)); put(M.conc, box(.18 + e, .42, Dp), cx + s * (Wd / 2 - .02), Yp + h, zc); } };
        const pilares = (a, b) => { for (const s of [-1, 1]) { for (const q of [-9.8, -4.9, 0, 4.9, 9.8]) put(M.conc, box(.44, b - a, .22), cx + q, Yp + (a + b) / 2, zc + s * (Dp / 2)); for (const q of [-7.8, -2.6, 2.6, 7.8]) put(M.conc, box(.22, b - a, .44), cx + s * Wd / 2, Yp + (a + b) / 2, zc + q); } };
        /* ponta quebrada: laje rasgada, paredes internas, colunas partidas com vergalhão; buraco = por onde passa o corredor */
        const quebra = (h, dir, furo) => {
          const y1 = Yp + h - dir * 1.9, q = (w, d, dx, dd) => put(M.esc, box(w, .3, d, 4), cx + dx, y1, zP - dd); if (furo) { q(Wd - .5, furo[0], 0, furo[0] / 2); q(Wd - .5, Dp - furo[1], 0, (Dp + furo[1]) / 2); for (const s of [-1, 1]) q(Wd / 2 - 4, furo[1] - furo[0], s * (Wd / 4 + 2), (furo[0] + furo[1]) / 2); } else q(Wd - .5, Dp - .5, 0, Dp / 2);
          const fora = (px, d) => furo && Math.abs(px) < 4.5 && d > furo[0] - .4 && d < furo[1] + .4; for (const px of [-9, -4.8, 0, 4.8, 9]) for (const d of [1.2, 5.6, 10.4, 14.8]) { if (fora(px, d)) continue; const c = rr(1, 2.7); put(M.conc, box(.5, c, .5), cx + px, y1 + dir * c / 2, zP - d); for (const a of [-.15, .15]) for (const b of [-.15, .15]) put(M.beam, cyl(.02, 1.1, 5), cx + px + a, y1 + dir * (c + .45), zP - d + b, { rx: rr(-.35, .35), rz: rr(-.35, .35), cast: false }); }
          for (let k = 0; k < 7; k++) { const px = rr(-8, 8), d = rr(2, 14), c = rr(.8, 1.9), w = rr(1.5, 4); if (fora(px, d)) continue; put(M.branco, k % 2 ? box(w, c, .12) : box(.12, c, w), cx + px, y1 + dir * c / 2, zP - d); }
          for (let k = -9.4; k < 9.5; k += 1.35) for (const s of [0, 1]) { const c = rr(.3, 2); put(k % 2 > .6 ? M.vidro : M.conc, box(1.36, c, .2, 6), cx + k, Yp + h - dir * 1.9 + dir * c / 2, zP - s * Dp + (s ? .12 : -.12)); } for (let d = .8; d < 15.6; d += 1.35) for (const s of [-1, 1]) { const c = rr(.3, 2); put(M.conc, box(.2, c, 1.36), cx + s * (Wd / 2 - .12), Yp + h - dir * 1.9 + dir * c / 2, zP - d); }
        };
        const pedaco = (k, a, b, base, topo, furo) => cam(k, () => { const a1 = a + (base ? 0 : 1.9), b1 = b - (topo ? 0 : 1.9); put(M.vidro, box(Wd - .16, b1 - a1, Dp - .16, 6), cx, Yp + (a1 + b1) / 2, zc, { faces: L4 }); for (let f = Math.ceil(a1 / PI_); f * PI_ < b1; f++) cinta(f * PI_); pilares(a1, b1); if (!base) quebra(a, -1, furo); if (!topo) quebra(b, 1, furo); });
        const furo = [8.55, 13.5]; pedaco('torre3', 0, 26, true, false); pedaco('torre2', 29, 55, false, false, furo); pedaco('torre1', 58, 84, false, true);
        cam('torre3', () => put(M.esc, box(Wd - .5, .3, Dp - .5, 4), cx, Yp + .1, zc)); // sola
        cam('torre1', () => { put(M.roof, box(Wd, .4, Dp, 8), cx, Yp + 84, zc); for (const s of [-1, 1]) { put(M.conc, box(.3, 1, Dp), cx + s * (Wd / 2 - .15), Yp + 84.6, zc); put(M.conc, box(Wd, 1, .3), cx, Yp + 84.6, zc + s * (Dp / 2 - .15)); } put(M.conc, box(8, 3, 6), cx + 2, Yp + 85.6, zc + 1); put(M.steel, cyl(.09, 9, 8), cx - 5, Yp + 88.5, zc); for (const e of [-1, 1]) put(M.ac, box(2, 1.4, 2), cx + e * 7, Yp + 84.9, zc - 4); if (M.placaT) put(M.placaT, new T.PlaneGeometry(15, 2.9), cx, Yp + 80.4, zP + .26, { cast: false }); });
        for (const [k, a] of [['anel1', 24], ['anel2', 53]]) cam(k, () => put(M.tela, box(Wd + .5, 7, Dp + .5, 4), cx, Yp + a + 3.5, zc, { faces: L4 })); // tela de demolição em volta das cargas
        put(M.vidro, box(Wd - .16, Yp + 60, Dp - .16, 6), cx, (Yp - 60) / 2, zc, { faces: L4 }); for (let f = 0; f < 9; f++) cinta(-f * PI_ - .2); put(M.esc, box(Wd - .4, .4, Dp - .4, 4), cx, Yp - .25, zc); put(M.tela, box(Wd + .5, 5, Dp + .5, 4), cx, Yp - 3.2, zc, { faces: L4 });
        /* vizinhos de baixo: três são esmagados, o do meio segura a torre e parte ela ao meio */
        [[zT - 6.4, 9, 9.4, -.5, 0], [zT - 19.6, 10.5, 12.6, 1.4, 4], [zP + 21, 11, 10.6, -1.2, 1], [zP + 6.6, 10, 10, .5, 5]].forEach(([cz, w, d, dy, fi], i) => { D_.esm.push({ k: 'esm' + i, z: cz, top: Y0 + dy }); cam('esm' + i, () => { city.building(fi, cx + (i % 2 ? .6 : -.5), cz, w, d, Y0 + dy, 60, true, 1); for (const s of [-1, 1]) { put(M.conc, box(.3, .5, d), cx + (i % 2 ? .6 : -.5) + s * (w / 2 - .15), Y0 + dy + .25, cz); put(M.conc, box(w, .5, .3), cx + (i % 2 ? .6 : -.5), Y0 + dy + .25, cz + s * (d / 2 - .15)); } }); });
        city.building(2, cx, zP + 42, 15, 25, Yp - .1, 58, true, 1);
        /* destroços */
        cam('depois', () => {
          for (const [q, r, n, a, dy] of [[zT + 1, 8, 34, 6, -13], [zP + 56.5, 9, 46, 6.5, -14], [zP + 27.5, 9, 46, 6.5, -14], [zP - 2, 7, 26, 5, -11]]) B.monte(cx, Y0 + dy, q, r, low_ ? n >> 1 : n, a);
          for (const s of [-1, 1]) for (let k = 0; k < 6; k++) B.monte(cx + s * rr(6.6, 8.2), Y0 - (k > 3 ? .6 : 0), k < 3 ? zT - 5 - k * 8.4 : zP + 4 + (k - 3) * 8.4, rr(1, 1.7), 11, rr(.5, 1.1)); // pilhas nas beiradas da fachada tombada
          for (const [px, pz, py] of [[-6.4, zT - 12, 0], [6.9, zP + 54, -.2], [-7.4, zP + 17, -.6], [5.6, zP + 5, -.6], [-3.1, zP + 38, 0], [6.6, zP - 8, -1.8]]) D_.fogos.push({ x: cx + px, y: Y0 + py, z: pz, s: rr(.75, 1.35) });
          for (const [zz, yy, d] of [[zT - 24, Y0, -1], [zP + 24, Y0 - .6, 1]]) for (let k = 0; k < 9; k++) { const c = rr(2.0, 2.5); put(k % 3 ? M.esc : M.conc, box(2.3, .3, c, 3), cx - 9 + k * 2.25, yy - .14 + (k % 2) * .02, zz + d * (c / 2 - .15), { ry: (k % 3 - 1) * .03 }); put(M.beam, cyl(.018, .9, 5), cx - 9 + k * 2.25, yy - .2, zz + d * (c + .2), { rx: 1.57 + rr(-.4, .4), cast: false }); } // a ponta quebrada continua com laje até a beirada em que se pisa
          for (let k = 0; k < 26; k++) { const a = k < 13, zz = a ? rr(zT - 25, zT - 1) : rr(zP + 1, zP + 25), yy = Y0 + (a ? 0 : -.6); if (M.trinca) put(M.trinca, new T.PlaneGeometry(2.6, 2.6), cx + rr(-8, 8), yy + .125, zz, { rx: -Math.PI / 2, rz: rr(0, 6), cast: false }); } // vidro trincado
          for (let k = 0; k < 40; k++) B.pedra(cx + rr(-8.6, 8.6), Y0 + (k % 2 ? 0 : -.6) + .1, k % 2 ? rr(zT - 25, zT - 1) : rr(zP + 1, zP + 25), rr(.06, .22), k % 3 ? M.esc : M.conc);
        }); return B;
      },
      tombado(len = 26) { // por dentro da torre deitada: o piso é parede, a parede é piso
        const y0 = y, zi = z, zf = z - len, cx = x, hc = 4.7; addBox(cx - 4, y0 - .5, zf, cx + 4, y0, zi, M.esc, { tile: 4 }); cur = { x, y, z0: zi, z1: zf, w: 7.6, len, semMirante: true }; L.roofs.push(cur);
        for (const e of [-1, 1]) { addBox(cx + e * 4 - (e > 0 ? 0 : .3), y0, zf, cx + e * 4 + (e > 0 ? .3 : 0), y0 + hc, zi, M.conc, { grab: false }); for (let q = 2; q < len; q += 3.5) { put(M.dark, box(.06, 2.1, 1.3), cx + e * 3.98, y0 + 1.6 + (q % 2), zi - q - 1, { cast: false }); put(M.esc, box(.75, hc, .26), cx + e * 3.7, y0 + hc / 2, zi - q, { rz: e * .04 }); for (let j = 0; j < 5; j++) put(M.beam, cyl(.014, .7, 5), cx + e * 3.1, y0 + .7 + j * .85, zi - q, { rz: 1.57 + (j % 3 - 1) * .4, ry: j * .5, cast: false }); } }
        addBox(cx - 4, y0 + hc, zf, cx + 4, y0 + hc + .4, zi, null); for (let q = 0; q < len - .1; q += 3.25) { put(M.esc, box(8, .4, 1.7, 4), cx, y0 + hc + .2, zi - q - .85); put(M.beam, box(8, .1, .1), cx, y0 + hc + .1, zi - q - 2.5); if (q % 2 < 1) put(M.vidro, box(3, .05, 1.4, 6), cx + (q % 3 - 1) * 2, y0 + hc + .3, zi - q - 2.5); }
        for (let q = 3; q < len - 2; q += 5.2) { const e = q % 4 < 2 ? 1 : -1; put(M.dark, cyl(.012, 1.9, 5), cx + e * 1.7, y0 + hc - .95, zi - q, { rz: .1, cast: false }); put(M.lamp, box(1.1, .07, .2), cx + e * 1.8, y0 + hc - 1.9, zi - q, { rz: e * .5, cast: false }); put(M.crate, box(1.3, .08, .7), cx - e * 2.6, y0 + .55, zi - q - 1, { rz: e * .9 }); put(M.branco, box(.5, .4, .4), cx - e * 2.1, y0 + .2, zi - q - 1.9, { ry: q }); B.pedra(cx + e * 2.9, y0 + .15, zi - q - 2, .32); }
        pt(cx, y0, zi - 1.4); pt(cx, y0, zf + .9); z = zf; last = null; return B;
      },
      /* --- variações novas --- */
      se(n, fn) { if (D >= n) fn(B); return B; },
      janela(f, dx = 0, ab = 2.6, mt = M.tijolo) { // parede com um vão de janela: vault por dentro
        const zc = B.at(f), hw = cur.w / 2, xa = cur.x + dx - ab / 2, xb = cur.x + dx + ab / 2; for (const [a, b, y0, y1] of [[cur.x - hw, xa, 0, 4.4], [xb, cur.x + hw, 0, 4.4], [xa, xb, 0, .95], [xa, xb, 2.75, 4.4]]) if (b - a > .1) addBox(a, cur.y + y0, zc - .16, b, cur.y + y1, zc + .16, mt, { grab: y0 === 0 && y1 < 1 });
        put(M.conc, box(ab + .2, .08, .5), cur.x + dx, cur.y + .95, zc); put(M.hazard, box(ab + .2, .12, .4), cur.x + dx, cur.y + 2.78, zc); return B;
      },
      chicane(f0, f1, n, h = 2.8) { for (let i = 0; i < n; i++) { const e = i % 2 ? 1 : -1, w = cur.w * .52; B.muro(f0 + (f1 - f0) * (n > 1 ? i / (n - 1) : 0), h, e * (cur.w - w) / 2, w, .4); } return B; },
      degraus(f, n = 3, dx = 0, w = 3.4, h = .85) { for (let i = 0; i < n; i++) { const k = 1.7 / cur.len; B.block(f + i * k, h * (i + 1), 1.7, w, dx, i % 2 ? M.duct : M.crate); } return B; },
      postes(f0, f1, n) { for (let i = 0; i < n; i++) { const zc = B.at(f0 + (f1 - f0) * i / Math.max(1, n - 1)); for (const k of i % 2 ? [-.25, .25] : [-.42, 0, .42]) { const px = cur.x + k * cur.w; addBox(px - .16, cur.y, zc - .16, px + .16, cur.y + 3.2, zc + .16, null, { grab: false, surf: 'metal' }); put(M.hazard, cyl(.16, 3.2, 12), px, cur.y + 1.6, zc); put(M.dark, cyl(.18, .3, 12), px, cur.y + 1.1, zc); } } return B; },
      tunel(f, len = 4) { const zc = B.at(f), w = cur.w; addBox(cur.x - w / 2, cur.y + 1.05, zc - len / 2, cur.x + w / 2, cur.y + 1.7, zc + len / 2, M.duct, { tile: 1.4 }); for (let q = -len / 2 + .1; q <= len / 2; q += (len - .2) / 2) for (const e of [-1, 1]) addBox(cur.x + e * (w / 2 - .1) - .1, cur.y, zc + q - .1, cur.x + e * (w / 2 - .1) + .1, cur.y + 1.05, zc + q + .1, M.steel); put(M.hazard, box(w, .1, .08), cur.x, cur.y + 1.12, zc + len / 2 + .03); return B; },
      esteira(f, len = 6, vel = 3, dx = 0, w = 3) { // vel > 0 empurra contra quem corre
        const zc = B.at(f), bx = cur.x + dx, b = addBox(bx - w / 2, cur.y, zc - len / 2, bx + w / 2, cur.y + .22, zc + len / 2, null, { grab: false, surf: 'madeira' }); b.vel = vel * (vel > 0 ? [.6, 1, 1.35][D] : 1); for (const e of [-1, 1]) put(M.hazard, box(.12, .28, len), bx + e * w / 2, cur.y + .14, zc); put(M.dark, box(w - .1, .2, len), bx, cur.y + .11, zc); const g = new T.Group(); world.add(g); const n = Math.round(len / .8), tiras = Array.from({ length: n }, () => { const m = new T.Mesh(box(w - .3, .015, .16), M.steel); m.position.set(bx, cur.y + .23, 0); g.add(m); return m; }); L.anim.push({ z: zc, g, ver: t => tiras.forEach((m, i) => { m.position.z = zc - len / 2 + (((i * len / n + t * b.vel) % len) + len) % len; }) }); return B;
      },
      pilares(n, esp = 3.6, dy = 0, zig = .9) { // travessia obrigatória de pilar em pilar
        last = null; const c = [1.9, 1.35, 1.1][D]; for (let i = 0; i < n; i++) { z -= i ? esp : 2.6; y += dy; const px = x + (i % 2 ? zig : -zig); addBox(px - c / 2, y - PE(y), z - c / 2, px + c / 2, y, z + c / 2, M.conc, { fino: true }); put(M.hazard, box(c + .08, .1, c + .08), px, y - .04, z); pt(px, y, z); if (i % 2) B.coin(px, y + 1.1, z); } z -= 2.6; return B;
      },
      quedas(n, l = 2.6, vao = 1.7) { // placas soltas: aguentam só um instante
        last = null; dica('placa'); const dura = [1.5, .95, .6][D]; for (let i = 0; i < n; i++) { z -= vao; const px = x + (i % 2 ? .5 : -.5), zc = z - l / 2, b = addBox(px - 1.4, y - .3, zc - l / 2, px + 1.4, y, zc + l / 2, null, { type: 'placa', grab: false }); b.dura = dura; const g = new T.Group(); g.position.set(px, y, zc); const m = new T.Mesh(box(2.8, .3, l, 2), M.racha); m.position.y = -.15; m.castShadow = m.receiveShadow = true; g.add(m); for (const e of [-1, 1]) { const k = new T.Mesh(box(.1, .12, l + .04), M.perigo); k.position.set(e * 1.4, -.06, 0); g.add(k); } world.add(g);
          L.anim.push({ z: zc, g, ver: t => { const q = b.toque; g.visible = q < b.dura + 1.4 || q < 0; if (q < 0) { g.position.set(px, y0, zc); g.rotation.set(0, 0, 0); } else if (q < b.dura) { const k = q / b.dura * .05; g.position.set(px + Math.sin(t * 70) * k, y0 - k, zc + Math.cos(t * 61) * k); } else { const f = q - b.dura; g.position.y = y0 - 15 * f * f; g.rotation.set(f * .8, 0, f * .6); } } }); const y0 = y; pt(px, y, zc, { largo: true }); z -= l; } z -= vao; return B;
      },
      tirolesa(len, dy = -5) { // cabo de um prédio ao outro
        last = null; dica('tirolesa'); const a = { x, y: y + 3.35, z: z + .6 }, b = { x, y: y + dy + 2.5, z: z - len - 2.4 }; const cr = new T.Group(); { const add = (mt, g, px, py, pz, rx = 0, rz = 0) => { const m = new T.Mesh(g, mt); m.position.set(px, py, pz); m.rotation.set(rx, 0, rz); m.castShadow = true; cr.add(m); }; for (const e of [-.09, .09]) add(M.steel, cyl(.045, .03, 16), 0, .045, e, 0, Math.PI / 2); for (const e of [-1, 1]) { add(M.steel, box(.010, .085, .23), e * .026, .025, 0); add(M.dark, cyl(.026, .13, 12), e * .22, -.17, 0, 0, Math.PI / 2); } add(M.steel, box(.05, .13, .03), 0, -.10, 0); add(M.steel, cyl(.016, .64, 12), 0, -.17, 0, 0, Math.PI / 2); } world.add(cr); L.cabos.push({ a, b, carro: cr, u: .03 }); // carrinho com guidão: é nele que as mãos seguram
         const comp = Math.hypot(b.y - a.y, b.z - a.z); put(M.dark, cyl(.014, comp + 3, 8), x, (a.y + b.y) / 2, (a.z + b.z) / 2, { rx: Math.PI / 2 - Math.atan2(a.y - b.y, a.z - b.z) });
        for (const [q, e] of [[a, 1.5], [b, -1.5]]) { const k = e / comp, qy = q.y + (a.y - b.y) * k; for (const s of [-1, 1]) put(M.hazard, box(.16, qy - (e > 0 ? y : y + dy) + .1, .16), x + s * 1.3, ((e > 0 ? y : y + dy) + qy) / 2, q.z + e); put(M.hazard, box(2.8, .18, .18), x, qy + .05, q.z + e); }
        for (let i = 1; i < 5; i++) B.coin(x, a.y + (b.y - a.y) * i / 5 - 1.1, a.z + (b.z - a.z) * i / 5); pt(x, y + dy * .5, z - len * .5, { ar: true }); z -= len; y += dy; return B;
      },
      barras(n = 1, dy = 0) { // barras de balanço sobre o vão
        last = null; dica('barra'); for (let i = 0; i < n; i++) { z -= i ? 4.6 : 3.2; const by = y + 3.5; L.barras.push({ x0: x - 1.7, x1: x + 1.7, y: by, z }); put(M.pole, cyl(.03, 3.8, 12), x, by, z, { rz: Math.PI / 2 }); for (const e of [-1, 1]) { put(M.hazard, box(.16, PE(y) + 4, .16), x + e * 1.9, by - PE(y) / 2 - 1.9, z, { cast: false }); } B.coin(x, by - 1.2, z - 1.9); pt(x, y + 1.2, z, { ar: true }); } z -= 3.9; y += dy; return B;
      },
      /* cobertura oca: a claraboia aberta leva a uma passagem escondida, que sai na fachada da frente */
      sotao(len, w, nome, e = 1) {
        const y0 = y, zi = z, zf = z - len, hx = x + e * (w / 2 - 1.7), h0 = z - 4.2, h1 = z - 7; B.roof(len, w, { oco: true, vazio: true }); const fl = y0 - 3.4, cx = cur.x;
        for (const s of [-1, 1]) addBox(cx + s * w / 2 - (s > 0 ? .35 : 0), fl, zf, cx + s * w / 2 + (s < 0 ? .35 : 0), y0 - .35, zi, M.tijolo); addBox(cx - w / 2, fl, zi - .35, cx + w / 2, y0 - .35, zi, M.tijolo);
        for (const [a, b, c, d] of [[cx - w / 2, cx + w / 2, h0, zi], [cx - w / 2, cx + w / 2, zf, h1], [cx - w / 2, hx - 1.1, h1, h0], [hx + 1.1, cx + w / 2, h1, h0]]) if (b - a > .05) { addBox(a, y0 - .35, c, b, y0, d, DZ.tel ? DZ.tel.mt('lajota') : M.roof, { tile: DZ.tel ? 2 : 8 }); }
        const pa = hx - 1.25, pb = hx + 1.25; for (const [a, b, c, d] of [[cx - w / 2, pa, fl, y0 - .35], [pb, cx + w / 2, fl, y0 - .35], [pa, pb, fl + 2.5, y0 - .35]]) if (b - a > .05) addBox(a, c, zf, b, d, zf + .35, M.tijolo, { grab: false });
        for (const s of [-1, 1]) { put(M.hazard, box(.12, .14, 2.9), hx + s * 1.12, y0 + .05, (h0 + h1) / 2); put(M.hazard, box(2.3, .14, .12), hx, y0 + .05, s > 0 ? h0 : h1); } put(M.vidro, box(2.1, .05, .8), hx, y0 + .03, h0 - .45, { rx: .12 });
        for (let q = zi - 3; q > zf + 2; q -= 5) { put(M.lamp, box(.9, .06, .2), cx, y0 - .42, q, { cast: false }); } addBox(cx - e * (w / 2 - 1), fl, zi - 9.6, cx - e * (w / 2 - 2.1), fl + 1.1, zi - 8.5, M.crate, { tile: 1.1 }); for (let i = 0; i < 3; i++) B.coin(hx, fl + 1.1, zi - 9 - i * 1.4);
        const fz = zf + 2.6; B.ficha(hx, fl, fz, nome, true, 2); L.rotas.push({ nome, seg: true, dif: 2, de: L.pontos.length - 1, pts: [{ x: hx, y: fl, z: (h0 + h1) / 2 }, { x: hx, y: fl, z: fz }, { x: hx, y: fl, z: zf + .7 }], ficha: L.fichas.length - 1 }); return B;
      },
      /* --- trechos da versão 5: interiores, fachadas, andaimes, tubos, lança de guindaste, passarelas e contêineres --- */
      interno(len = 16, w = 8, h = 4.2) { // andar aberto: janelas dos dois lados e laje por cima, que também serve de caminho
        const y0 = y, zi = z; B.roof(len, w, { limpo: true, vazio: true }); const cx = cur.x, zc = zi - len / 2;
        for (const e of [-1, 1]) { addBox(cx + e * w / 2 - (e > 0 ? .3 : 0), y0, zi - len, cx + e * w / 2 + (e < 0 ? .3 : 0), y0 + h, zi, null, { grab: false }); put(M.tijolo, box(.3, 1, len), cx + e * (w / 2 - .15), y0 + .5, zc); put(M.conc, box(.3, .7, len), cx + e * (w / 2 - .15), y0 + h - .35, zc); for (let q = 0; q <= Math.round(len / 3); q++) put(M.conc, box(.34, h, .3), cx + e * (w / 2 - .15), y0 + h / 2, zi - q * len / Math.round(len / 3)); put(M.steel, box(.4, .07, len), cx + e * (w / 2 - .15), y0 + 1.03, zc); }
        addBox(cx - w / 2, y0 + h, zi - len, cx + w / 2, y0 + h + .4, zi, M.conc, { tile: 3 }); put(M.hazard, box(w, .1, .1), cx, y0 + h + .05, zi + .04); for (let q = 2.5; q < len - 1; q += 4) { put(M.lamp, box(1.5, .07, .22), cx, y0 + h - .05, zi - q, { cast: false }); city.wallLamp(cx + (q % 8 < 4 ? 1 : -1) * (w / 2 - .4), y0 + h - .5, zi - q, q % 8 < 4 ? 1 : -1); }
        return B;
      },
      fachada(n = 2, passo = 2.3) { // sacadas alternadas presas na frente do prédio seguinte: pular, segurar, subir
        last = null; dica('subiu'); const y0 = y; for (let k = 1; k <= n; k++) { const e = k % 2 ? 1 : -1, bx = x + e * 1.45, by = y0 + k * passo; addBox(bx - 1.3, by - .22, z, bx + 1.3, by, z + 1.35, M.grade, { tile: 1 }); for (const s of [-1, 1]) { put(M.steel, box(.07, .07, 1.6), bx + s * 1.1, by - .55, z + .65, { rx: .62 }); } put(M.hazard, box(2.64, .1, .08), bx, by - .06, z + 1.36); B.coin(bx, by + 1.1, z + .7); pt(bx, by, z + .75); } if (def.tema && !def.fixo && !def.treino) DZ.passa = { y: y0 }; /* o próximo telhado ganha a passagem por dentro */ y += (n + 1) * passo; return B;
      },
      andaime(n = 3, dy = 1.8, l = 3.2, w = 6) { // patamares de andaime com tela, cada um mais alto que o anterior
        last = null; dy *= [.85, 1, 1.1][D]; const cx = x, base = y - 6, zf = z - n * l; for (let k = 0; k < n; k++) { y += dy; const za = z - k * l; addBox(cx - w / 2, base, za - l, cx + w / 2, y, za, null, { surf: 'madeira' }); put(M.crate, box(w, .1, l, 2), cx, y - .05, za - l / 2); put(M.tela, box(w - .1, y - base, .06, 3), cx, (y + base) / 2 - .1, za - .03); for (const q of [-.36, -.12, .12, .36]) put(M.steel, cyl(.045, dy, 8), cx + q * w, y - dy / 2, za + .05); put(M.steel, box(w, .06, .06), cx, y - dy * .5, za + .08); for (const e of [-1, 1]) put(M.steel, box(.05, Math.hypot(dy, w * .24), .05), cx + e * w * .24, y - dy / 2, za + .09, { rz: e * Math.atan2(w * .24, dy) }); put(M.hazard, box(w, .12, .08), cx, y - .06, za + .02); for (const e of [-1, 1]) { put(M.tela, box(.06, y - base, l, 3), cx + e * (w / 2 - .03), (y + base) / 2 - .1, za - l / 2); for (const q of [.06, l - .06]) put(M.steel, cyl(.05, y - base + 1.1, 8), cx + e * w / 2, (y + base) / 2 + .55, za - q); put(M.hazard, box(.05, .05, l), cx + e * w / 2, y + 1.05, za - l / 2); } if (k % 2 === 0) B.coin(cx, y + 1.1, za - l / 2); pt(cx, y, za - l * .55); } cur = { x: cx, y, z0: zf + l, z1: zf, w, len: l }; z = zf; return B;
      },
      tubos(n = 4, l = 5) { // tubulação: canos estreitos em alturas diferentes
        last = null; dica('viga'); const w = [1.3, .95, .85][D], y0 = y; for (let i = 0; i < n; i++) { z -= 1.5; const px = x + (i % 2 ? 1.2 : -1.2), py = y0 + [0, .5, -.3, .4, 0][i % 5]; addBox(px - w / 2, py - w, z - l, px + w / 2, py, z, null, { grab: false, surf: 'metal', fino: true }); put(M.duct, cyl(w / 2, l, 20), px, py - w / 2, z - l / 2, { rx: Math.PI / 2 }); for (const q of [.25, l / 2, l - .25]) put(M.hazard, new T.TorusGeometry(w / 2 + .02, .05, 8, 24), px, py - w / 2, z - q); put(M.steel, box(.2, 58, .2), px, py - w - 29, z - l / 2, { cast: false }); if (i % 2) B.coin(px, py + 1.1, z - l / 2); pt(px, py, z - .8); pt(px, py, z - l + .7); z -= l; } z -= 1.6; return B;
      },
      lanca(len = 8, w = 1.05) { // lança de guindaste: treliça estreita
        last = null; dica('viga'); w *= [1.4, 1, .9][D]; const zc = z - len / 2; addBox(x - w / 2, y - .9, z - len, x + w / 2, y, z, null, { grab: false, surf: 'metal', fino: true }); put(M.grade, box(w, .05, len, 1), x, y - .025, zc); for (const e of [-1, 1]) { put(M.crane, box(.1, .1, len), x + e * w / 2, y - .05, zc); put(M.crane, box(.1, .1, len), x + e * w * .25, y - .95, zc); } const m = Math.round(len / 1.1); for (let k = 0; k < m; k++) for (const e of [-1, 1]) put(M.crane, box(.05, 1.25, .05), x + e * w * .38, y - .5, z - (k + .5) * len / m, { rx: k % 2 ? .75 : -.75 }); put(M.crane, box(.7, 58, .7), x, y - 30, zc, { cast: false }); pt(x, y, zc); z -= len; return B;
      },
      passarela(len = 12, w = 3) { // ponte coberta entre dois prédios
        const y0 = y, zi = z, zc = z - len / 2; addBox(x - w / 2, y - .4, z - len, x + w / 2, y, z, M.grade, { tile: 1.5, surf: 'metal' }); for (const e of [-1, 1]) { addBox(x + e * w / 2 - .05, y, z - len, x + e * w / 2 + .05, y + 3.1, z, null, { grab: false }); put(M.steel, box(.06, .08, len), x + e * w / 2, y + 1.05, zc); put(M.vidro, box(.04, .95, len, 1.4), x + e * w / 2, y + .5, zc, { cast: false }); for (let q = 0; q <= Math.round(len / 3); q++) put(M.dark, box(.1, 3.1, .1), x + e * w / 2, y + 1.55, zi - q * len / Math.round(len / 3)); }
        addBox(x - w / 2 - .1, y + 3.1, z - len, x + w / 2 + .1, y + 3.3, z, M.vidro, { tile: 2 }); for (let q = 2; q < len; q += 4) put(M.lamp, box(.9, .05, .16), x, y + 3.07, zi - q, { cast: false }); cur = { x, y: y0, z0: zi, z1: zi - len, w, len }; L.roofs.push(cur); pt(x, y, z - 1); pt(x, y, z - len + .9); z -= len; last = null; return B;
      },
      conteineres(lista) { // pilhas de contêiner: [vão, lado, altura, comprimento]
        last = null; const cor = M.cont || [M.crane]; lista.forEach(([v, dx, dy, l = 6], i) => { z -= v; y += dy; const px = x + dx, w = 2.8, zc = z - l / 2; addBox(px - w / 2, y - PE(y), z - l, px + w / 2, y, z, null, { surf: 'metal' }); for (let k = 0; k < 5; k++) { const m = cor[(i + k * 2 + 1) % cor.length], yy = y - 1.3 - k * 2.6; put(m, box(w - .06, 2.52, l - .06), px, yy, zc, { cast: k < 2 }); for (const e of [-1, 1]) for (let q = .35; q < l; q += .55) put(m, box(.06, 2.3, .22), px + e * (w / 2 - .01), yy, z - q, { cast: false }); for (const q of [0, l]) put(M.steel, box(w, .12, .1), px, y - k * 2.6 - .05, z - q, { cast: false }); } put(M.dark, box(w - .1, 46, l - .1), px, y - 36, zc, { cast: false }); if (i % 2 === 0) B.coin(px, y + 1.1, zc); pt(px, y, z - 1); pt(px, y, z - l + 1); z -= l; }); return B;
      },
      /* rota de velocidade: faixas de impulso com vãos longos, só para quem não freia */
      veloz(nome, lado, lista) { return B.rota(nome, { dif: 3, vel: true }, lista.map(([dz, dy, l = 4.4, dx = 6.3]) => [dz, lado * dx, dy, l, 2.6, 'metal'])); },
      /* --- armadilhas: n = dificuldade mínima (0 fácil, 1 normal, 2 difícil) --- */
      laser(f, modo = 'baixo', n = 0, fixo = false) {
        if (D < n) return B; dica('laser'); const zc = B.at(f), hw = cur.w / 2 - .45, y0 = cur.y, hs = modo === 'baixo' ? [.42] : modo === 'alto' ? [1.3, 1.75] : [.4, .95, 1.5, 2.05, 2.6], per = (modo === 'grade' ? 2.9 : 2.2) * RIT, on = modo === 'grade' ? DUTY : 1, ph = rng(), cxx = cur.x;
        for (const e of [-1, 1]) { put(M.dark, box(.22, Math.max(...hs) + .35, .3), cxx + e * (hw + .12), y0 + (Math.max(...hs) + .35) / 2, zc); for (const h of hs) put(M.perigo, box(.1, .1, .34), cxx + e * (hw + .02), y0 + h, zc, { cast: false }); }
        const g = new T.Group(), mt = M.laser.clone(); for (const h of hs) { const m = new T.Mesh(cyl(.04, hw * 2, 8), mt); m.rotation.z = Math.PI / 2; m.position.set(cxx, y0 + h, zc); g.add(m); } world.add(g); const c = [cxx - hw, y0 + hs[0] - .06, zc - .06, cxx + hw, y0 + hs[hs.length - 1] + .06, zc + .06], fase = t => ((t / per + ph) % 1 + 1) % 1;
        trap('laser', zc, 1, t => on === 1 || fase(t) < on, () => c, { g, ver: t => { const q = fase(t), a = on === 1 || q < on, av = !a && (1 - q) * per < .5; g.visible = a || av; mt.opacity = a ? .92 : .25 + .2 * Math.sin(t * 40); } }); return B;
      },
      jato(f, dx = 0, n = 0, ph = rng()) { // vapor que sai do piso em pulsos
        if (D < n) return B; dica('jato'); const zc = B.at(f), bx = cur.x + dx, y0 = cur.y, per = 2.4 * RIT; put(M.dark, box(1.1, .05, 1.1), bx, y0 + .02, zc, { cast: false }); put(M.grade, box(.95, .07, .95, 1), bx, y0 + .025, zc, { cast: false }); for (const e of [-1, 1]) { put(M.perigo, box(1.2, .06, .08), bx, y0 + .03, zc + e * .56, { cast: false }); put(M.perigo, box(.08, .06, 1.2), bx + e * .56, y0 + .03, zc, { cast: false }); }
        const g = new T.Group(), mt = M.vapor.clone(), m1 = new T.Mesh(new T.CylinderGeometry(.62, .2, 2.6, 14, 1, true), mt), m2 = new T.Mesh(new T.CylinderGeometry(.34, .12, 2.9, 10, 1, true), mt); m1.position.set(bx, y0 + 1.3, zc); m2.position.set(bx, y0 + 1.45, zc); g.add(m1, m2); world.add(g); const c = [bx - .4, y0, zc - .4, bx + .4, y0 + 2.4, zc + .4], fase = t => ((t / per + ph) % 1 + 1) % 1;
        trap('jato', zc, 1.2, t => fase(t) < DUTY, () => c, { g, ver: t => { const q = fase(t), a = q < DUTY, av = !a && (1 - q) * per < .5; g.visible = a || av; const k = a ? 1 : .22; g.scale.set(1, 1, 1); m1.scale.set(k, a ? 1 : .3, k); m1.position.y = y0 + 1.3 * m1.scale.y; m2.visible = a; m1.rotation.y = t * 5; m2.rotation.y = -t * 7; mt.opacity = a ? .5 + .12 * Math.sin(t * 50) : .3; } }); return B;
      },
      jatos(f0, f1, n, min = 0) { for (let i = 0; i < n; i++) B.jato(f0 + (f1 - f0) * i / Math.max(1, n - 1), (i % 2 ? 1 : -1) * cur.w * .2, min, i / n); return B; },
      pendulo(f, n = 0) { // bola de demolição
        if (D < n) return B; dica('pendulo'); const zc = B.at(f), cxx = cur.x, y0 = cur.y, py = y0 + 7.6, R = 6.6, w = Math.PI * 2 / (3.1 * RIT), ph = rng() * 6, A = Math.min(1, (cur.w / 2 + .4) / R * 1.1), th = t => A * Math.sin(w * t + ph); for (const e of [-1, 1]) put(M.hazard, box(.26, 7.8, .26), cxx + e * (cur.w / 2 - .16), y0 + 3.9, zc); put(M.hazard, box(cur.w, .3, .3), cxx, py + .1, zc);
        const g = new T.Group(); g.position.set(cxx, py, zc); const m = new T.Mesh(new T.SphereGeometry(.6, 20, 14), M.dark), k = new T.Mesh(cyl(.04, R, 6), M.steel), an = new T.Mesh(new T.TorusGeometry(.6, .05, 8, 24), M.perigo); m.position.y = an.position.y = -R; an.rotation.x = Math.PI / 2; k.position.y = -R / 2; m.castShadow = true; g.add(m, k, an); world.add(g); const c = [0, 0, zc - .45, 0, 0, zc + .45];
        const a = trap('pendulo', zc, 1.4, () => true, t => { const q = th(t), bx = cxx + Math.sin(q) * R, by = py - Math.cos(q) * R; a.vx = Math.cos(w * t + ph); c[0] = bx - .45; c[3] = bx + .45; c[1] = by - .5; c[4] = by + .5; return c; }, { g, ver: t => { g.rotation.z = th(t); } }); return B;
      },
      prensa(f, e = 1, n = 0) { // pistão que atravessa parte do caminho
        if (D < n) return B; dica('prensa'); const zc = B.at(f), y0 = cur.y, per = 2.8 * RIT, ph = rng(), al = cur.w * .56, xe = cur.x + e * (cur.w / 2 - .1), ext = t => { const q = ((t / per + ph) % 1 + 1) % 1; return q < .10 ? q / .10 : q < .36 ? 1 : q < .72 ? 1 - (q - .36) / .36 : 0; }; put(M.dark, box(.9, 1.7, 1.7), xe + e * .5, y0 + .85, zc); put(M.perigo, box(.95, .12, 1.75), xe + e * .5, y0 + 1.7, zc);
        const g = new T.Group(), m = new T.Mesh(box(.5, 1.25, 1.3, 1.3), M.hazard), k = new T.Mesh(cyl(.14, al, 10), M.steel), pr = new T.Mesh(box(.06, 1.3, 1.36), M.perigo); m.castShadow = true; m.position.set(0, .72, 0); k.rotation.z = Math.PI / 2; k.position.set(e * (al / 2 + .2), .75, 0); pr.position.set(-e * .26, .72, 0); g.add(m, k, pr); g.position.set(xe, y0, zc); world.add(g); const c = [0, y0 + .1, zc - .6, 0, y0 + 1.3, zc + .6];
        trap('prensa', zc, 1.6, t => ext(t) > .06, t => { const q = xe - e * al * ext(t); c[0] = Math.min(q, xe) - .2; c[3] = Math.max(q, xe) + .2; return c; }, { g, vx: -e, ver: t => { g.position.x = xe - e * al * ext(t); } }); return B;
      },
      espinhos(f, dx = 0, w = null, n = 0) { // rolo de arame farpado: só por cima
        if (D < n) return B; dica('espinhos'); w = w || cur.w - .8; const zc = B.at(f), bx = cur.x + dx, y0 = cur.y; for (let k = 0; k < w / .3; k++) put(M.steel, new T.TorusGeometry(.24, .016, 5, 14), bx - w / 2 + .15 + k * .3, y0 + .25, zc, { ry: Math.PI / 2 + (k % 2 ? .35 : -.35) }); for (const e of [-1, 1]) put(M.perigo, box(.1, .55, .5), bx + e * w / 2, y0 + .27, zc); const c = [bx - w / 2, y0, zc - .2, bx + w / 2, y0 + .38, zc + .2]; trap('espinhos', zc, 1, () => true, () => c, {}); return B;
      },
      oleo(f, len = 4, dx = 0, w = null, n = 0) { if (D < n) return B; w = w || cur.w - .7; const zc = B.at(f); addBox(cur.x + dx - w / 2, cur.y, zc - len / 2, cur.x + dx + w / 2, cur.y + .012, zc + len / 2, M.oleo, { grab: false, surf: 'oleo', cast: false, tile: 5 }); return B; },
      vento(dz, len, lado = 1, n = 0) { // ventilador industrial que sopra de lado sobre a travessia seguinte
        if (D < n) return B; dica('vento'); const zc = z - dz, per = 3.4 * RIT, ph = rng(), fx = x - lado * 6.2, y0 = y, fase = t => ((t / per + ph) % 1 + 1) % 1; put(M.dark, box(.7, 3.6, 3.6), fx - lado * .4, y0 + 1.6, zc); put(M.steel, box(.4, PE(y0), .4), fx - lado * .4, y0 - PE(y0) / 2, zc, { cast: false }); const an = new T.TorusGeometry(1.6, .12, 8, 28); put(M.perigo, an, fx, y0 + 1.6, zc, { ry: Math.PI / 2 });
        const g = new T.Group(), h = new T.Group(); for (let k = 0; k < 4; k++) { const m = new T.Mesh(box(.06, 1.45, .42), M.steel); m.position.set(0, .75, 0); const q = new T.Group(); q.rotation.x = k * Math.PI / 2; m.rotation.y = .5; q.add(m); h.add(q); } h.position.set(fx + lado * .05, y0 + 1.6, zc); g.add(h); const mt = M.jato.clone(), ri = Array.from({ length: 9 }, (_, i) => { const m = new T.Mesh(box(1.6, .025, .025), mt); g.add(m); return m; }); world.add(g); const c = [x - 5.5, y0 - 3, zc - len / 2, x + 5.5, y0 + 5, zc + len / 2];
        trap('vento', zc, len / 2 + 1, t => fase(t) < .55, () => c, { g, forca: lado * [4, 6.5, 9][D], ver: t => { const a = fase(t) < .55; h.rotation.x = t * (a ? 16 : 5); ri.forEach((m, i) => { m.visible = a; m.position.set(fx + lado * (1 + (t * 13 + i * 3.7) % 11), y0 + .2 + (i * 1.37) % 3, zc + ((i * 2.3) % len - len / 2)); }); mt.opacity = .4; } }); return B;
      },
      /* --- rotas: sequência de apoios soltos [avanço, lado, altura, comp., larg., tipo] a partir da borda atual --- */
      rota(nome, o, lista) {
        const r = { nome, rotulo: o.rotulo, seg: !!o.seg, vel: !!o.vel, dif: o.dif || 2, de: L.pontos.length, pts: [] }, k = o.ficha ?? lista.length - 1; lista.forEach(([dz, dx, dy, l, w, tipo = 'laje', extra], i) => {
          const cx = x + dx, cy = y + dy, cz = z - dz, f = Math.min(l, w) <= 1.3, bx = [cx - w / 2, cx + w / 2, cz - l / 2, cz + l / 2];
          if (tipo === 'apoio') { r.pts.push({ x: cx, y: cy, z: cz }); return; } /* só o caminho: pisa no que já existe */
          if (tipo === 'painel') { B.painel(cz, l, cx, cy, w, Math.sign(extra || 1)); r.pts.push({ x: cx - Math.sign(extra || 1) * .6, y: cy + w * .6, z: cz - l / 2 + 1, ar: true }); }
          else {
            if (tipo === 'predio') { city.building(fach[(i + 3) % fach.length], cx, cz, w, l, cy, PE(cy), true, 1); addBox(bx[0], cy - PE(cy), bx[2], bx[1], cy, bx[3], null, { fino: f }); put(M.steel, box(w + .1, .06, l + .1), cx, cy, cz); }
            else if (tipo === 'pilar') { addBox(bx[0], cy - PE(cy), bx[2], bx[1], cy, bx[3], M.conc, { fino: f }); put(M.hazard, box(w + .08, .1, l + .08), cx, cy - .04, cz); }
            else if (tipo === 'metal') { addBox(bx[0], cy - .16, bx[2], bx[1], cy, bx[3], M.grade, { fino: f, grab: true, tile: 1 }); for (const e of [-1, 1]) put(M.hazard, box(.07, .2, l), cx + e * w / 2, cy - .08, cz); put(M.steel, cyl(.09, PE(cy), 8), cx, cy - PE(cy) / 2, cz, { cast: false }); }
            else { addBox(bx[0], cy - .45, bx[2], bx[1], cy, bx[3], M.conc, { fino: f }); put(M.hazard, box(w + .06, .08, l + .06), cx, cy - .05, cz); for (const e of [-1, 1]) put(M.steel, box(.14, PE(cy), .14), cx, cy - PE(cy) / 2 - .4, cz + e * (l / 2 - .2) * .8, { cast: false }); }
            if (o.vel) addBox(bx[0] + .25, cy, bx[2] + .2, bx[1] - .25, cy + .04, bx[3] - .2, M.boost, { type: 'boost', tile: 2.4, grab: false, cast: false });
            r.pts.push({ x: cx, y: cy, z: cz });
          }
          if (i === k) { B.ficha(tipo === 'painel' ? cx - Math.sign(extra || 1) * .7 : cx, tipo === 'painel' ? cy + w * .4 : cy, cz, nome, r.seg, r.dif, r.vel); r.ficha = L.fichas.length - 1; if (r.rotulo) L.fichas[r.ficha].rotulo = r.rotulo; } else if (i % 2 === 0 && tipo !== 'painel') B.coin(cx, cy + 1.1, cz);
        }); L.rotas.push(r); return B;
      },
      /* ficha em cima de algo que já existe no telhado atual */
      mat: n => M[n],
      desafio(nome, f, dx, h, dif = 1, seg = false) { B.ficha(cur.x + dx, cur.y + h, B.at(f), nome, seg, dif); L.rotas.push({ nome, dif, seg, de: L.pontos.length - 1, pts: [{ x: cur.x + dx, y: cur.y + h, z: B.at(f), perto: true }], ficha: L.fichas.length - 1 }); return B; },
      estacao(nome, html, evs, meta = 3) { L.est.push({ x, y, z: z - 1.2, nome, html, evs: [].concat(evs), meta }); return B; },
    };
    /* mirantes: coberturas vizinhas, coladas ao percurso, com público ou equipe de reportagem. Só onde não há rota, painel ou armadilha */
    function mirantes() {
      if (def.treino || L.camacari) return; const n = L.roofs.length, usados = [], livre = (x0, x1, z0, z1, y) => !L.boxes.some(b => b.minx < x1 && b.maxx > x0 && b.minz < z1 && b.maxz > z0 && b.maxy > y - 7 && b.miny < y + 9) && !L.coins.some(c => c.x > x0 - 1 && c.x < x1 + 1 && c.z > z0 && c.z < z1) && !L.traps.some(a => a.tipo === 'vento' && a.z > z0 - 4 && a.z < z1 + 4) && !L.cheio.some(([x, z, r]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);
      const alvos = [.10, .24, .40, .56, .72, .86]; alvos.forEach((q, i) => { const eq = i % 2 === 1 || i === 0 && def.demolicao; let ok = false; for (let d = 0; d < 3 && !ok; d++) for (const k of d ? [Math.round(q * (n - 1)) + d, Math.round(q * (n - 1)) - d] : [Math.round(q * (n - 1))]) { const r = L.roofs[k]; if (!r || usados.includes(k) || r.len < 9 || ok || r.semMirante) continue;
        for (const e of (k + i) % 2 ? [1, -1] : [-1, 1]) { const W = 4.8, C = 6.4, cx = r.x + e * (r.w / 2 + 1 + W / 2), cz = r.z0 - r.len * .5, y = r.y - .3; if (!livre(cx - W / 2 - .3, cx + W / 2 + .3, cz - C / 2 - .3, cz + C / 2 + .3, y)) continue; usados.push(k); ok = true;
          city.building(fach[(k + 1) % fach.length], cx, cz, W, C, y, PE(y), true, 1); addBox(cx - W / 2, y - PE(y), cz - C / 2, cx + W / 2, y, cz + C / 2, null); for (const [w, c, dx, dz] of [[.18, C, W / 2 - .09, 0], [.18, C, -W / 2 + .09, 0], [W, .18, 0, C / 2 - .09], [W, .18, 0, -C / 2 + .09]]) put(M.conc, box(w, .42, c), cx + dx, y + .21, cz + dz);
          if (eq) { L.equipes.push({ x: cx + e * 1.15, y, z: cz, ry: -e * Math.PI / 2 }); // refletor em tripé, maletas e cabo
            const tx = cx - e * .5, tz = cz + 1.9; put(M.dark, cyl(.02, 1.9, 6), tx, y + .95, tz); for (const a of [0, 2.1, 4.2]) put(M.dark, cyl(.012, .95, 5), tx + Math.cos(a) * .24, y + .42, tz + Math.sin(a) * .24, { rz: Math.cos(a) * .5, rx: -Math.sin(a) * .5 }); put(M.dark, box(.46, .34, .08), tx, y + 1.95, tz, { ry: e * .9 }); put(M.lamp, box(.40, .28, .02), tx + e * .045, y + 1.95, tz - .035, { ry: e * .9, cast: false });
            put(M.dark, box(.7, .34, .42), cx + e * 1.9, y + .17, cz - 1.9, { ry: .3 }); put(M.steel, box(.5, .28, .36), cx + e * 1.2, y + .14, cz - 2.4, { ry: -.2 }); put(M.dark, new T.TorusGeometry(.22, .03, 6, 18), cx + e * .4, y + .03, cz - 2.2, { rx: Math.PI / 2 }); }
          else for (let j = 0; j < 4; j++) L.lugares.push({ x: cx - e * (W / 2 - .75 - (j % 2) * .55), y, z: cz + (j - 1.5) * 1.25, ry: -e * Math.PI / 2 }); break; } } });
      if (L.finish) { const f = L.finish, r = L.roofs[L.roofs.length - 1], z = Math.max(r.z1 + 1.1, f.z - 3.2); L.equipes.push({ x: f.x + (f.w / 2 - 1.7), y: f.y, z, ry: 0, so: true }); for (const q of [-1, 1]) L.lugares.push({ x: f.x - f.w / 2 + 1.1 + (q > 0 ? .9 : 0), y: f.y, z: z + .2 * q, ry: 0 }); }
    }
    if (window.Desastres) Object.assign(B, window.Desastres(T, DZ)); if (def.gigante || def.trilhos) { Object.assign(B, window.Ascensao(T, DZ)); y = L.y0 = def.desce ?? -59.7; } if (def.colapso) Object.assign(B, window.Colapso(T, DZ)); if (def.trilhos) Object.assign(B, window.Metro(T, DZ)); if (def.trem) { L.sorte = def.sorte | 0; Object.assign(B, window.Trem(T, DZ)); y = L.y0 = 4.05; } if (def.tema && window.Telhados) { DZ.tel = window.Telhados(T, DZ, window.Telhados.TEMAS[def.tema]); Object.assign(B, DZ.tel.B); } if (def.tema && !def.fixo && window.Sorteio) { L.sorte = def.sorte | 0; Object.assign(B, window.Sorteio.Pecas(T, DZ, L.sorte)); } if (def.submundo) Object.assign(B, window.Submundo(T, DZ)); if (def.hotel) { Object.assign(B, window.Ascensao(T, DZ)); y = L.y0 = -59.7; Object.assign(B, window.Hotel(T, DZ)); } if (def.serra) Object.assign(B, (def.cross ? window.Cross : window.Serra)(T, DZ)); def.build(B); if (L.linhas) L.linhas.monta(); if (L.cena && L.cena.monta) L.cena.monta(); for (const c of L.cenas) if (c.monta) c.monta(); if (B.fechaSorte) { B.acidentes(def.acid ?? 2); B.fechaSorte(); } B.extras(); mirantes(); L.killY = Math.min(...L.roofs.map(r => r.y)) - 16; L.fimZ = L.finish ? L.finish.z : z; if (DZ.tel) DZ.tel.fecha();
    if (def.gigante) { /* o caminho sobe 215 m: o limite da queda e a altura dos prédios em volta acompanham a altura de cada trecho */
      const R = L.roofs, baixo = v => { let m = 1e9; for (const r of R) if (r.z0 + 8 > v && r.z1 - 8 < v && r.y < m) m = r.y; if (m > 1e8) { let d = 1e9; for (const r of R) { const k = Math.min(Math.abs(r.z0 - v), Math.abs(r.z1 - v)); if (k < d) { d = k; m = r.y; } } } return m; };
      L.quedaEm = v => { const m = baixo(v); return m < -58 ? -90 : Math.max(m - 16, -57.4); }; L.perfil = v => { let a = 0; for (const k of [-70, -35, 0, 35, 70]) a += baixo(v + k); return a / 5; }; if (def.desce) { const p = L.perfil; L.perfil = v => Math.max(-59.7, Math.min(24, p(v) - 46)); } // na descida o prédio é o mais alto em volta
      const t = R.filter(r => r.y > 80)[0], u = L.finish; if (!def.desce && t && u && window.Ascensao.farol && world.isObject3D && city.predios) L.sempre.push(window.Ascensao.farol(T, world, city, u.z + 30, u.y)); }
    if (def.submundo) { L.quedaEm = L.esgoto.quedaEm; L.perfil = () => -33; }
    if (def.hotel) { const R = L.roofs, rampas = L.boxes.filter(b => b.sl), baixo = v => { let m = 1e9; for (const r of R) if (r.z0 + 7 > v && r.z1 - 7 < v && r.y < m) m = r.y; for (const b of rampas) if (b.maxz + 7 > v && b.minz - 7 < v) m = Math.min(m, b.sl.a, b.sl.b); return m > 1e8 ? -59 : m; }; /* cair num rombo já conta uns metros abaixo do piso; em escada e rampa vale o degrau mais baixo: contando pelo de cima, quem subia andando morria no meio */ L.quedaEm = v => baixo(v) - (v < L.hotel.salto.z + 3 && v > L.hotel.salto.z - 175 ? 16 : 4.6); L.perfil = v => v > L.hotel.poco.z0 ? -40 : v > L.hotel.salto.z - 60 ? -14 : -50; }
    return L;
  }

  /* ---------- os mapas ---------- */
  const LEVELS = [
    { name: 'Primeiro salto', lema: 'Bairro de tijolos', hab: 'Corrida, vault e bordas', time: 170, hour: 15.2, fach: [0, 4, 2], ceu: 'limpo', semente: 11, tema: 'bairro', mapa: 2, build: B => {
      B.roof(18, 9).coins(.35, .9, 4).mureta(.55);
      B.rota('Marquises', { dif: 1 }, [[2.5, 6.6, -.6, 3, 2.4], [7.5, 7, .4, 3, 2.4], [13, 7, 1.2, 3.4, 2.4]]);
      B.gap(3).roof(13, 8).arc(3).chamine(.5, -2.2).espinhos(.6, 1.4, 3, 2);
      B.gap(3, 0, 1.2).apartamento(21, 8, { acima: 7 }); // por dentro do prédio: sala, cozinha, quarto e a janela
      B.gap(2.8, -1.8).roof(16, 9).arc(3).cp(.2).casinha(.62, 2.1, 3, 3.4).desafio('Topo da casinha', .62, 2.1, 2.4).laser(.85, 'baixo', 1, true);
      B.rota('Fundos do prédio', { seg: true, dif: 2 }, [[2, -5.4, -4.4, 4, 3], [7.4, -6.2, -3.6, 3, 3], [12.4, -6.2, -2.4, 3.4, 3]]);
      B.gap(2.6).beiral(14, 1); // rente à fachada, com o vazio do outro lado
      B.gap(2.6, 0, -1).sotao(20, 8, 'Sótão da pensão', 1).janela(.68, -1.6).coins(.2, .5, 3, -1.6);
      B.gap(1.6, -.3).ladeira(22, -8.6, { obs: [[.3, -1.7], [.52, 1.9, 'mansarda'], [.76, -1.2], [.42, 0, 'fio'], [.9, 0, 'fio']], moedas: [[.16, 0], [.3, 1.6], [.52, -1.6], [.76, 1.8], [.9, 0]], pts: [[.1, .4], [.3, 1.5], [.52, -1.5], [.76, 1.6], [.93, .6]] });
      B.gap(1.4, -.8).roof(17, 9).cp(.2).espinhos(.5).degraus(.72, 2, -1.8).jato(.76, 2, 1);
      B.gap(2.6, 1).quedas(2).roof(17, 8).jatos(.35, .6, 2, 1).mureta(.8);
      B.andaime(3, 1.6).roof(17, 8).cp(.25).chamine(.6, 2.2).mureta(.7, -1.2, 4);
      B.veloz('Varal expresso', -1, [[5, .2], [14.6, .5], [24.4, .4]]);
      B.gap(3.4, -1.6).passarela(12, 3.4).mureta(.5, 0, 3.2, .8).roof(15, 8).coins(.2, .8, 4).se(1, b => b.espinhos(.6, -1.6, 3));
      B.desastre('chamineCai', ['facada', 25], ['painelao', 25]).roof(22, 9).cp(.12).mureta(.35).laser(.55, 'baixo', 0, true).coins(.4, .6, 3).finish(.82);
      B.tempo([[0, 0, .22], [.3, .05, .3], [.5, .55, .75], [.68, .72, 1], [.86, .3, .6], [1, 0, .3]]);
    } },
    { name: 'Dutos e molas', tema: 'fabrica', mapa: 2, lema: 'Distrito industrial', hab: 'Deslize, vapor e tubulações', time: 200, hour: 16.4, fach: [1, 4, 1], ceu: 'fumaca', semente: 12, build: B => {
      B.roof(18, 9).duct(.55).coins(.45, .65, 3, 0, .6);
      B.gap(3).roof(17, 8).arc(3).grade(.32).jato(.55, -1.8).spring(.86, 1.6);
      B.rota('Chaminés', { dif: 3 }, [[2.5, -6, 1.4, 1.2, 1.2, 'pilar'], [6.6, -6.4, 2.4, 1.2, 1.2, 'pilar'], [10.8, -6.2, 3.4, 1.2, 1.2, 'pilar']]);
      B.gap(3, 4).roof(16, 7).cp(.2).duct(.62).ac(.86, -1).jato(.84, 1.4, 1);
      B.gap(3.6, -1.5).roof(16, 8).arc(3).telhado(.5, 8, 1.8).desafio('Cumeeira', .5, 2.8, 1.8);
      B.beam(9).roof(17, 8).coins(.2, .6, 3).tank(.75, -1).crate(.5, 1.5).crate(.5, 2.7).banco(.32, -1.8).oleo(.72, 3, 1.4, 4, 1);
      B.rota('Tubulação baixa', { seg: true, dif: 2 }, [[2, 5.6, -3.6, 4, 2.4, 'metal'], [8, 6.6, -3.2, 5, 1.2, 'metal'], [13.5, 6.4, -2.2, 3, 2.4, 'metal']]);
      B.gap(3.4, 1, -2).roof(15, 7).arc(3).cp(.15).block(.55, 2.4, 3).coins(.55, .55, 1, 0, 3.5);
      B.gap(1.6, -.3).ladeira(21, -7.6, { mat: 'zinco', obs: [[.26, 1.7, 'duto'], [.47, -1.8, 'ar'], [.72, 1.5, 'duto'], [.88, 0, 'corrente']], moedas: [[.14, 0], [.26, -1.5], [.47, 1.6], [.72, -1.6], [.9, 0]], pts: [[.1, -.4], [.26, -1.4], [.47, 1.5], [.72, -1.5], [.93, -.4]] }); // telhado de zinco da fundição, entre dutos e máquinas de ar
      B.gap(3).sotao(22, 8, 'Casa de caldeiras', -1).esteira(.42, 6, 3, 1.5, 3.4).laser(.8, 'alto', 1);
      B.gap(3, -1.5).roof(18, 8).cp(.15).prensa(.4, 1).prensa(.68, -1, 1).coins(.3, .8, 3);
      B.tirolesa(15, -5).roof(20, 8).cp(.2).oleo(.42, 4, 0, null, 1).duct(.72);
      B.rota('Respiradouros', { dif: 2 }, [[2.6, 6, 1, 1.6, 1.6, 'pilar'], [6.6, 6.6, 2, 1.6, 1.6, 'pilar'], [11, 6.4, 2.8, 3, 2.4, 'metal']]);
      B.tubos(4).roof(16, 8).cp(.2).duct(.5).jato(.78, 1.6, 1);
      B.veloz('Linha de vapor', 1, [[5, .2], [14.8, .6], [24.6, .6]]);
      B.gap(3).salao(16, 8, { tipo: 'galpao' }).gap(3, -1.2).roof(14, 8).arc(3).banco(.55, 1.6);
      B.tempo([[0, 0, .3], [.25, .35, .5, 1.3], [.5, .8, .85, 1.7], [.72, .5, .6, 1.4], [1, .1, .3, .9]]); // a fumaça das chaminés baixa no meio da fase
      B.gap(3).roof(20, 8).cp(.12).fuga(4).gap(3).roof(13, 8).mureta(.5).coins(.6, .9, 2).gap(3.2).roof(12, 8).grade(.5).gap(3).roof(13, 8).duct(.5).coins(.65, .9, 2).gap(3.4, -1).roof(12, 8).mureta(.45);
      B.gap(3).roof(18, 9).arc(3).cp(.12).mureta(.35).jato(.58, 0, 2).finish(.78);
    } },
    { name: 'Andaimes', tema: 'obra', mapa: 2, lema: 'Canteiro de obras', hab: 'Precisão, andaimes e placas soltas', time: 215, hour: 11.5, fach: [2, 5, 0], ceu: 'limpo', semente: 13, build: B => {
      B.roof(17, 8).coins(.3, .6, 3).grade(.45).boost(.84);
      B.gap(7).roof(15, 8).arc(5).cp(.25).banco(.62, 1.5).espinhos(.62, -2, 2.8, 1).billboard(.9, -1);
      B.rota('Estacas', { dif: 3 }, [[2.6, 5.4, 0, 1.1, 1.1, 'pilar'], [6, 6.4, .4, 1, 1, 'pilar'], [9.6, 6, .8, .9, .9, 'pilar'], [13.4, 6.4, 1.2, 1.2, 1.2, 'pilar']]);
      B.beam(8).roof(15, 7).crate(.35, -1.5, 1.3).muro(.72, 3.4).coins(.72, .72, 1, 0, 4.6);
      B.gap(3, -3.4).roof(18, 8).duct(.32).pendulo(.6, 1).mureta(.82).coins(.3, .7, 4, 0, .6);
      B.gap(3.4, 0, -3).roof(13, 7).arc(3).spring(.82, 1.5);
      B.rota('Telhado do vizinho', { dif: 2 }, [[4, 6.6, 2.4, 6, 3.4, 'predio'], [12, 7.4, 3.2, 5, 3.4, 'predio']]);
      B.gap(3, 3.4).roof(16, 8).cp(.2).tank(.6, 1).mureta(.45, -1.6, 3.4).se(2, b => b.jato(.78, -1.4));
      B.rota('Sob o andaime', { seg: true, dif: 3 }, [[2.4, -5.6, -3, 3.4, 2.4, 'metal'], [7.4, -6, -2.6, 1.2, 1.2, 'metal'], [11.4, -5.8, -1.8, 3, 2.4, 'metal']]);
      B.mover(10).roof(18, 8).cp(.15).chicane(.42, .72, 2);
      B.gap(2.6).quedas(3).sotao(20, 8, 'Laje escondida', 1).pendulo(.62).coins(.4, .8, 3, -1.6);
      B.gap(2.6, -.6).beiral(14, -1, { tipo: 'andaime' }).gap(2.6, -.4).roof(17, 8).cp(.18).degraus(.4, 3, 1.6).laser(.42, 'baixo', 2, true);
      B.rota('Gaiola alta', { dif: 3 }, [[3, 5.8, 2.6, 3, 2, 'metal'], [7.6, 6.4, 3.4, 1.2, 1.2, 'metal'], [11.6, 6, 4, 3, 2, 'metal']]);
      B.gap(2.8, .3).andaime(4, 1.75).roof(15, 8).cp(.25).grade(.6);
      B.veloz('Correia da obra', 1, [[5, .2], [14.8, .4], [24.6, .2]]);
      B.gap(3, -2.6).salao(16, 8, { tipo: 'obra' }).vaosAbertos().gap(3, -2).roof(14, 8).arc(4).mureta(.55);
      B.desastre('domino', ['facada', 23.6, 0, 1.4], ['painelao', 23.6, 0, 1.4]).roof(16, 8).cp(.2).mureta(.6);
      B.barras(1).roof(20, 9).cp(.15).coins(.25, .5, 3).banco(.42).pendulo(.68, 2).finish(.82);
      B.tempo([[0, 0, .3], [.3, .1, .55, 1.3], [.48, .3, 1, 2.6], [.62, .25, .8, 1.9], [.8, 0, .35], [1, 0, .5]]); // vento de poeira
    } },
    { name: 'Guindastes', tema: 'porto', mapa: 2, lema: 'Porto e guindastes', hab: 'Contêineres, lanças e bola de aço', time: 235, hour: 17.2, fach: [1, 5, 4], ceu: 'neblina', semente: 14, build: B => {
      B.roof(15, 8).coins(.3, .8, 3).mureta(.5);
      B.mover(11).roof(13, 7).cp(.3).spring(.84);
      B.rota('Lança do guindaste', { dif: 3 }, [[3, 5.6, 4.4, 5, 1, 'metal'], [9.4, 6, 5, 5, 1, 'metal'], [15, 5.4, 5.4, 3, 2, 'metal']]);
      B.gap(3, 4.2, 1).roof(16, 7).duct(.35).coins(.35, .35, 1, 0, .6).espinhos(.6, 0, null, 1).boost(.86);
      B.gap(6.4, -1).roof(14, 8).arc(5).cp(.2).muro(.7, 3.6);
      B.gap(2.4).beiral(13, 1, { tipo: 'grade' }).gap(2.6).roof(20, 8).cp(.18).block(.45, 2.4, 3).coins(.45, .45, 1, 0, 3.5).grade(.78);
      B.rota('Contêineres', { dif: 2 }, [[3.6, -6.4, .6, 5, 3, 'predio'], [11, -6.8, 2, 5, 3, 'predio'], [18, -6.4, 3.2, 4, 3, 'predio']]);
      B.mover(12, 5).roof(14, 7).crate(.5, 1.6).crate(.5, -1.6).se(1, b => b.jato(.5, 0));
      B.rota('Doca baixa', { seg: true, dif: 3 }, [[2.6, 5.4, -4, 4, 2.6], [8, 5.6, -4.4, 1.2, 1.2, 'pilar'], [12, 5.4, -3.6, 4, 2.6]]);
      B.gap(3.8, -2.5, -1.5).roof(20, 8).arc(3).cp(.12).duct(.34).pendulo(.56).fresta(.8);
      B.gap(3, 1).sotao(20, 8, 'Porão de carga', -1).postes(.45, .78, 4).coins(.3, .8, 3, 1.4);
      B.gap(3, -1.4).roof(9, 8).arc(3).barras(2, -1).roof(18, 8).cp(.15).prensa(.4, -1).prensa(.64, 1, 1).mureta(.86);
      B.tirolesa(17, -5).roof(17, 8).cp(.2).pendulo(.5, 0).pendulo(.74, 2);
      B.rota('Boias', { dif: 3 }, [[2.8, -6, .4, 1.4, 1.4, 'pilar'], [6.6, -6.6, 1.2, 1.4, 1.4, 'pilar'], [10.8, -6.2, 2, 3, 2.2, 'metal']]);
      B.conteineres([[2.8, -1, .4, 6], [2.8, 1.4, 1.2, 6], [3, -.6, 1.2, 6]]).gap(2.4, .4, .6).tunelC(2, 6).gap(2.8, -.6).roof(11, 8).cp(.25).mureta(.6);
      B.veloz('Esteira do cais', 1, [[5, .3], [14.8, .5], [24.6, .5]]);
      B.lanca(8).barras(1).lanca(7).gap(1.6).roof(16, 8).cp(.2).coins(.3, .8, 3).prensa(.6, 1, 1);
      B.desastre('guindaste', ['facada', 26.2, 5.2], ['painelao', 26.2, 5.2]).roof(16, 8).cp(.2).duct(.6);
      B.gap(3, 2.6).roof(19, 9).tank(.4, -1).coins(.2, .7, 4).laser(.6, 'baixo', 1, true).finish(.82);
      B.tempo([[0, .1, .25, .7], [.22, .3, .35, 1.6], [.38, .2, .3, .7], [.58, .5, .45, 1.9], [.78, .3, .5, .8], [1, 0, .3, .45]]); // bancos de névoa que entram do mar e abrem
    } },
    { name: 'Corrida contra o sol', tema: 'sol', mapa: 2, lema: 'Avenida ao pôr do sol', hab: 'Velocidade, óleo e passarelas', time: 250, hour: 17.45, fach: [3, 2, 3], ceu: 'limpo', semente: 15, build: B => {
      B.roof(22, 9).coins(.3, .7, 3).mureta(.3).banco(.5).duct(.72);
      B.rota('Linha de letreiros', { dif: 3, ficha: 0 }, [[5.4, 6.4, -1.8, 7.5, 6.4, 'painel', 1], [11.8, 5.2, .3, 3.6, 2.4, 'metal']]);
      B.gap(2.6, 2.8).roof(14, 7).cp(.2).espinhos(.55, 1.2, 2.6, 1);
      B.beam(9).roof(14, 7).block(.6, 2.3, 2.5);
      B.gap(3.4, -3, -2).roof(20, 8).arc(4).cp(.2).grade(.4).oleo(.55, 3, 0, null, 1).banco(.74, 0, 7);
      B.rota('Varandas', { seg: true, dif: 3 }, [[2.4, -5.8, -2.6, 3, 2.2], [7, -6.2, -1.6, 3, 2.2], [11.6, -5.8, -.8, 1.2, 1.2]]);
      B.gap(1.6, -.3).ladeira(20, -6.4, { mat: 'vidro', obs: [[.3, -1.7, 'ar'], [.56, 1.6, 'duto'], [.8, -1.5, 'duto'], [.44, 0, 'lanternas']], moedas: [[.14, 0], [.3, 1.6], [.56, -1.5], [.8, 1.5]], pts: [[.1, .4], [.3, 1.5], [.56, -1.5], [.8, 1.5], [.94, .4]] }).gap(2.4, -.6).roof(13, 7).boost(.8); // cobertura de vidro da galeria
      B.gap(6.8, -1).roof(18, 8).arc(5).cp(.18).mureta(.32).muro(.64, 3.4).coins(.64, .64, 1, 0, 4.6);
      B.gap(3.2, -3.4).roof(14, 8).cp(.2).spring(.84).laser(.5, 'baixo', 1, true);
      B.rota('Cobertura de vidro', { dif: 2 }, [[4, -6.8, 4, 6, 4, 'predio'], [11.6, -7, 4.6, 5, 4, 'predio']]);
      B.gap(3, 4).roof(15, 7).duct(.45);
      B.gap(3).roof(26, 8).cp(.1).esteira(.32, 8, -4, 0, 5).espinhos(.52).esteira(.74, 7, 3.4, 0, 5).coins(.2, .8, 4);
      B.gap(3.6).sotao(22, 8, 'Garagem secreta', 1).mureta(.42, -1.4, 4.6).laser(.62, 'alto', 0).mureta(.82, -1, 5.4);
      B.gap(3.4, 1).roof(20, 8).cp(.12).prensa(.36, 1).oleo(.55, 4, 0, null, 2).janela(.74).boost(.92);
      B.gap(6.8, -1).roof(18, 8).arc(5).cp(.2).jatos(.45, .72, 3, 1);
      B.rota('Outdoor', { dif: 3, ficha: 0 }, [[5.6, -6.6, -2, 7.5, 6.4, 'painel', -1], [12, -5.4, .2, 3.6, 2.4, 'metal']]);
      B.gap(3).passarela(12, 3.4).mureta(.5, 0, 3.2, .85).coins(.1, .9, 4).roof(16, 8).cp(.2).boost(.82);
      B.veloz('Faixa expressa', -1, [[6, 0], [15.8, .3], [25.8, .3], [35.6, .1]]);
      B.gap(6.8).roof(15, 8).arc(5).grade(.5).gap(3, -1).salao(16, 9, { tipo: 'bar' });
      B.gap(3).roof(20, 9).cp(.3).coins(.45, .8, 3).aviao(); // daqui até o fim a pessoa segue ferida: vãos curtos e obstáculos baixos
      B.gap(1.9).roof(14, 8).cp(.2).block(.55, .5, .5, 7.4).gap(2.1, -.6).roof(12, 8).coins(.3, .8, 2).gap(2, .3).roof(18, 9).mureta(.3, 0, 8, .5).finish(.8);
      B.tempo([[0, 0, .3], [.3, .1, .6], [.45, .45, .9], [.6, .2, .6], [1, 0, .25]]);
    } },
    { name: 'Becos da noite', tema: 'becos', mapa: 2, lema: 'Becos com néon', hab: 'Corrida na parede, fachadas e lasers', time: 240, hour: 20.4, fach: [0, 4, 5], ceu: 'neblina', semente: 16, build: B => {
      B.roof(15, 8).coins(.3, .7, 3).grade(.5);
      B.rota('Escada de incêndio', { dif: 3 }, [[3.4, -5.8, -.6, 4, 2, 'metal'], [8.6, -6.2, .6, 3, 2, 'metal'], [13.6, -6.2, 1.8, 3, 2, 'metal']]);
      B.wallgap(10, 1).roof(15, 8).cp(.3).mureta(.65);
      B.gap(3, -5).roof(29, 7).alley(16).dumpster(.2, -1.6).duct(.4).laser(.56, 'baixo').dumpster(.7, 1.4).laser(.86, 'grade', 1).coins(.3, .9, 5);
      B.gap(3.4).roof(23, 6.5).arc(3).alley(14).cp(.12).fresta(.4).jato(.58, 1.4, 1).crate(.74, -1.2, 1.2);
      B.gap(3, 2.6).roof(15, 8).spring(.84);
      B.gap(3, 4).roof(16, 8).cp(.25).coins(.4, .8, 3).casinha(.62, -2.2).desafio('Casa das máquinas', .62, -2.2, 2.4).laser(.86, 'baixo', 1, true);
      B.rota('Atrás do cinema', { seg: true, dif: 4, ficha: 1 }, [[3, -6, -1.2, 3, 2.4], [9.5, -8.2, -3.2, 7, 7, 'painel', -1], [16, -6.4, -1.2, 4, 2.6]]);
      B.wallgap(11, -1).roof(16, 8).banco(.5).se(2, b => b.espinhos(.72));
      B.gap(3.4, -4).roof(19, 8).arc(3).cp(.12).duct(.35).coins(.3, .45, 2, 0, .6).grade(.7);
      B.gap(3).sotao(22, 8, 'Cinema abandonado', 1).laser(.45, 'grade').laser(.72, 'baixo', 0, true).coins(.5, .85, 3, -1.6);
      B.gap(3, -4.4).roof(26, 7).alley(15).cp(.1).chicane(.32, .56, 2).laser(.72, 'alto').dumpster(.84, 1.4);
      B.zigue(1).roof(15, 8).cp(.25).jatos(.5, .7, 2, 1);
      B.rota('Marquise do bar', { dif: 3 }, [[3, 5.8, -.8, 3, 2.2, 'metal'], [7.6, 6.4, .2, 1.3, 1.3, 'pilar'], [11.6, 6, 1.2, 3, 2.2, 'metal']]);
      B.fachada(2).roof(15, 8).cp(.25).grade(.6);
      B.veloz('Fio de néon', 1, [[5, 0], [14.8, .4], [24.6, .4]]);
      B.gap(3, -2).salao(16, 8, { tipo: 'cozinha' }).gap(3, -1.6).roof(14, 8).arc(3).cp(.3).mureta(.7);
      B.desastre('metro', ['facada', 21.6], ['painelao', 21.6]).roof(16, 8).cp(.2).duct(.55);
      B.gap(2.6).beiral(14, 1, { tipo: 'neon' }).gap(2.6).roof(19, 9).mureta(.35).laser(.58, 'grade', 2).finish(.8);
      B.tempo([[0, 0, .2, .8, 0], [.28, .4, .3, 1, 0], [.4, .7, .6, 1.2, .75], [.62, .8, .7, 1.2, 1], [.76, .4, .4, 1, .25], [1, .1, .2, .8, 0]]); // a garoa chega, engrossa e passa
    } },
    { name: 'Torre em obras', tema: 'torre', mapa: 2, lema: 'Arranha-céu inacabado', hab: 'Subir fachadas, vento e barras', time: 280, hour: 7.4, fach: [5, 1, 2], ceu: 'nuvens', semente: 17, build: B => {
      B.roof(16, 8).mureta(.45).coins(.55, .85, 3);
      B.gap(2.6, 3.4).roof(15, 8).cp(.25).muro(.68, 3.5);
      B.rota('Vigas soltas', { dif: 3 }, [[2.4, 5.6, .6, 4, .9, 'metal'], [7.6, 6.2, 1.6, 4, .9, 'metal'], [13, 5.8, 2.8, 3, 1.2, 'metal']]);
      B.elevador(5.4, 5).roof(15, 8).grade(.45).jato(.65, 0, 1).coins(.3, .8, 3);
      B.poco(6).roof(15, 8).cp(.25).duct(.6);
      B.vento(7, 10, 1, 1).beam(7, .8).gap(2.6, .8).beam(6, .8).roof(15, 7).cp(.2).block(.58, 2.4, 2);
      B.rota('Laje suspensa', { dif: 3 }, [[3, -5.6, 1.6, 3, 2.2], [7.4, -6, 3, 3, 2.2], [12.4, -5.6, 4.4, 4, 2.4]]);
      B.gap(2.6, 3.4).roof(16, 8).banco(.35, 1.4).muro(.75, 3.6).coins(.75, .75, 1, 0, 4.8);
      B.rota('Fosso', { seg: true, dif: 4 }, [[2.4, 5.6, -3.4, 3, 2.4], [6, 6.4, -1.8, 1.1, 1.1, 'pilar'], [9.4, 6.2, 0, 1.1, 1.1, 'pilar'], [12.8, 6.4, 1.8, 1.1, 1.1, 'pilar'], [16.6, 6.4, 3.2, 3, 2.4]]);
      B.elevador(5.4, 5, 5.4).roof(18, 8).cp(.15).pendulo(.48).mureta(.75);
      B.gap(2.8).quedas(3).sotao(20, 8, 'Andar esquecido', -1).degraus(.45, 3, 1.6).coins(.45, .6, 2, 1.6, 3);
      B.gap(2.6, .4).beiral(14, 1, { tipo: 'viga', alt: 11 }).gap(2.6).roof(9, 8).barras(2).roof(16, 8).cp(.18).prensa(.5, 1).se(2, b => b.prensa(.78, -1));
      B.poco(6).roof(16, 8).cp(.2).laser(.5, 'baixo', 0, true).laser(.76, 'alto', 1);
      B.vento(8, 12, -1, 0).pilares(4, 3.4, .3, .7).roof(16, 8).cp(.2).pendulo(.55, 1);
      B.rota('Gruas gêmeas', { dif: 4 }, [[3, 5.8, 1, 1.2, 1.2, 'metal'], [6.8, 6.4, 2, 1.2, 1.2, 'metal'], [10.8, 6, 3, 1.2, 1.2, 'metal'], [14.8, 6.2, 3.8, 3, 2, 'metal']]);
      B.gap(3).salao(16, 8, { tipo: 'escritorio' }).roof(5, 8).fachada(3).roof(16, 8).cp(.2).mureta(.6);
      B.veloz('Guincho', 1, [[5, .2], [14.8, .6], [24.6, .6]]);
      B.gap(2.6, .2).lanca(9).gap(1.8).lanca(7, .95).gap(1.6).roof(14, 8).cp(.25).coins(.4, .8, 2);
      B.desastre('lajes', ['dupla', 41, -5.7]).gap(1.4, -.7).roof(16, 8).cp(.2).mureta(.6);
      B.elevador(5.4, 5, 5).roof(18, 9).mureta(.35).coins(.4, .65, 3).finish(.82);
      B.tempo([[0, .1, .5], [.25, .3, .75, 1.5], [.4, .5, 1, 3], [.55, .35, .9, 1.4], [.75, .5, 1, 2.6], [1, 0, .7, .7]]); // nuvens que atravessam o andar
    } },
    { name: 'Chuva de néon', tema: 'chuva', mapa: 2, lema: 'Centro sob temporal', hab: 'Parede a parede e chão liso', time: 275, hour: 23, fach: [3, 0, 3], ceu: 'chuva', semente: 18, build: B => {
      B.roof(16, 8).mureta(.35).coins(.5, .85, 3);
      B.rota('Letreiros altos', { dif: 4, ficha: 1 }, [[3, -6, .6, 3, 2.2, 'metal'], [9.4, -8.2, -1.4, 7, 7, 'painel', -1], [16.4, -6, .6, 4, 2.4, 'metal']]);
      B.zigue(1).roof(16, 8).cp(.25).duct(.62);
      B.gap(3.2, -4.4).roof(27, 7).alley(15).dumpster(.25, 1.4).laser(.38, 'grade', 1).fresta(.55).dumpster(.8, -1.4).coins(.3, .85, 4);
      B.poco(6).roof(16, 8).cp(.2).telhado(.62, 7, 1.7, M.vidro);
      B.rota('Marquise molhada', { seg: true, dif: 3 }, [[2.6, 5.8, -3, 4, 2.4], [8.2, 6.2, -2.4, 3, 1.2, 'metal'], [13, 6, -1.4, 4, 2.4]]);
      B.wallgap(11, -1).roof(15, 7).cp(.3).grade(.68);
      B.gap(3, 2.8).roof(14, 7).boost(.8);
      B.rota('Caixas de luz', { dif: 3 }, [[3, 5.4, .8, 1.2, 1.2, 'pilar'], [6.8, 6.4, 1.6, 1.2, 1.2, 'pilar'], [10.8, 6, 2.4, 1.2, 1.2, 'pilar']]);
      B.gap(6.8).roof(17, 8).arc(5).cp(.2).laser(.45, 'grade').banco(.72);
      B.gap(3).sotao(22, 8, 'Estúdio de rádio', -1).oleo(.42, 4, 1.5, 4.6).laser(.62, 'baixo', 0, true).janela(.82, 1.4);
      B.gap(1.6, -.3).ladeira(20, -6.6, { mat: 'zinco', obs: [[.28, 1.6, 'ar'], [.55, -1.6, 'duto'], [.8, 1.5, 'duto'], [.42, 0, 'neon'], [.92, 0, 'neon']], moedas: [[.14, 0], [.28, -1.6], [.55, 1.6], [.8, -1.6]], pts: [[.1, -.4], [.28, -1.5], [.55, 1.5], [.8, -1.5], [.94, -.4]] }).gap(2.4, -.6).roof(10, 8).tirolesa(18, -6).roof(24, 7).alley(14).cp(.15).jatos(.35, .58, 3).tunel(.8);
      B.desastre('apagao', ['facada', 17], ['painelao', 17]).roof(15, 8).cp(.2).mureta(.55);
      B.poco(6).roof(16, 8).cp(.2).prensa(.5, 1).prensa(.74, -1, 1);
      B.gap(2.8).quedas(3).roof(16, 8).cp(.2).pendulo(.55);
      B.rota('Cobertura do hotel', { dif: 4, ficha: 2 }, [[3, -5.8, 1.4, 1.3, 1.3, 'pilar'], [6.6, -6.4, 2.6, 1.3, 1.3, 'pilar'], [10.8, -6, 3.6, 3, 2.4, 'predio'], [15.4, -2.4, 3.6, 0, 0, 'apoio'], [21, -.6, 3.6, 0, 0, 'apoio']]);
      B.gap(3).salao(17, 8, { tipo: 'servidor', acima: 0 }).gap(3, 1).roof(14, 8).cp(.3).oleo(.65, 3, 0, null, 1);
      B.veloz('Corredor de chuva', -1, [[5, .2], [14.6, .4], [24.2, .4]]);
      B.gap(3).passarela(14, 3.2).duct(.55, 3).roof(12, 8).coins(.3, .7, 2).fachada(2).roof(15, 8).cp(.25).grade(.65);
      B.tempo([[0, .5, .5], [.3, .8, .8, 1.2], [.5, 1, 1, 1.35], [.7, .7, .7, 1], [1, .3, .5, .7]]);
      B.zigue(-1).roof(21, 9).cp(.15).mureta(.35).laser(.55, 'grade', 1).coins(.4, .65, 3).finish(.8);
    } },
    { name: 'Linha do horizonte', tema: 'topo', mapa: 2, lema: 'O topo da cidade', hab: 'Tudo o que você aprendeu', time: 370, hour: 5.9, fach: [3, 5, 2, 0], ceu: 'nuvens', semente: 19, build: B => {
      B.roof(18, 8).mureta(.3).banco(.62).coins(.75, .95, 2);
      B.gap(4.4).roof(17, 7).arc(3).duct(.45).jato(.68, 0, 1).boost(.88);
      B.gap(6.8).roof(15, 7).arc(5).cp(.25).muro(.68, 3.6);
      B.rota('Fio da navalha', { dif: 4 }, [[2.8, -5, -.4, .9, .9, 'pilar'], [6.6, -5.8, .2, .9, .9, 'pilar'], [10.6, -5.4, .8, .9, .9, 'pilar'], [14.6, -5.8, 1.4, .9, .9, 'pilar'], [18.6, -5.4, 2, 1.2, 1.2, 'pilar']]);
      B.zigue(1).roof(15, 7).cp(.25).grade(.6);
      B.poco(6.4).roof(15, 7).telhado(.6, 7, 1.6);
      B.mover(12, 4.4).roof(14, 7).cp(.2).espinhos(.5, 0, null, 1).spring(.84);
      B.rota('Antenas', { dif: 4 }, [[3.4, 5.6, 4.6, 3, 1.1, 'metal'], [8.4, 6.2, 5.6, 3, 1.1, 'metal'], [13.4, 5.8, 6.6, 3, 1.1, 'metal']]);
      B.gap(3, 4.2).roof(18, 7).cp(.2).fresta(.42).laser(.62, 'baixo', 1).mureta(.8);
      B.gap(3.4, -5).roof(24, 7).arc(4).alley(14).cp(.12).dumpster(.32, -1.4).duct(.52).laser(.74, 'grade').coins(.25, .85, 4);
      B.elevador(5.4, 5, 5).roof(15, 7).cp(.25).block(.62, 2.4, 2);
      B.rota('Escada do céu', { seg: true, dif: 4 }, [[3, -5.4, 1.6, 1.2, 1.2, 'pilar'], [6.4, -6, 3.2, 1.2, 1.2, 'pilar'], [9.8, -5.4, 4.8, 1.2, 1.2, 'pilar'], [14.4, -5.6, 5.4, 4, 2.4, 'predio']]);
      B.wallgap(12, 1).roof(16, 7).cp(.15).muro(.6, 3.5);
      B.tirolesa(20, -6).roof(20, 8).cp(.18).pendulo(.42).pendulo(.66, 1).mureta(.86);
      B.gap(3).sotao(22, 8, 'Observatório', 1).chicane(.45, .75, 2, 2.6).coins(.3, .8, 3, -1.6);
      B.gap(1.6, -.3).ladeira(21, -7.2, { mat: 'vidro', obs: [[.26, -1.7, 'duto'], [.48, 1.8, 'ar'], [.74, -1.6, 'ar']], moedas: [[.14, 0], [.26, 1.5], [.48, -1.7], [.74, 1.7], [.92, 0]], pts: [[.1, .4], [.26, 1.4], [.48, -1.6], [.74, 1.6], [.94, .4]] }).gap(2.4, -.6).roof(9, 8).barras(3).roof(17, 8).cp(.18).esteira(.5, 6, 3.4, 0, 6).laser(.8, 'baixo', 2, true);
      B.gap(3).roof(18, 9).cp(.3).coins(.4, .9, 3).desastre('terremoto', ['dupla', 55.9]).roof(14, 8).cp(.2).duct(.6);
      B.vento(8, 14, 1, 0).pilares(4, 3.6, .3).roof(16, 8).cp(.2).prensa(.45, 1).prensa(.72, -1);
      B.rota('Trilha do vento', { dif: 4 }, [[3, 6.2, .6, 3, 1.1, 'metal'], [7.8, 6.6, 1.6, 1.3, 1.3, 'pilar'], [11.8, 6.2, 2.6, 1.3, 1.3, 'pilar'], [16, 6.2, 3.2, 3, 2, 'metal']]);
      B.gap(2.8).quedas(4).roof(16, 8).cp(.2).laser(.55, 'grade').jatos(.75, .85, 2, 2);
      B.tubos(3).roof(14, 8).cp(.25).mureta(.6);
      B.veloz('Última linha', 1, [[5, .2], [14.8, .5], [24.4, .5]]);
      B.gap(3, .6).salao(17, 8, { tipo: 'estufa' }).roof(5, 8).fachada(3, 2.2).roof(15, 8).cp(.2).banco(.6);
      B.gap(3).conteineres([[0, .8, .3, 6], [3, -1, .8, 6]]).lanca(8, .95).barras(1).roof(14, 8).cp(.25).grade(.65);
      B.tempo([[0, .1, .35, 1.8], [.2, 0, .4, .8], [.45, .3, .6, 1.8], [.6, .6, .8, 1.4], [.8, .15, .5, .8], [1, 0, .4, .5]]); // a névoa da manhã abre e o sol sai no fim
      B.gap(2.6).beiral(14, -1, { alt: 12 }).gap(2.6).roof(22, 9).cp(.15).mureta(.35).pendulo(.5, 2).banco(.62).finish(.82);
    } },
    /* corrida no morro: nada para esperar, só fluxo. Tudo igual nas três dificuldades, porque o rival corre um percurso gravado (rival.json; mudou o mapa, grave de novo com testes/grava-rival.js) */
    { name: 'Acerto de contas', tema: 'favela', mapa: 2, lema: 'Atrás de Saulo até o heliponto', hab: 'Perseguição: alcance o rival', time: 215, hour: 8.6, fach: [0, 1, 2], ceu: 'limpo', semente: 31, rival: true, fixo: true, build: B => {
      B.roof(24, 9).mureta(.52).coins(.6, .95, 3);
      B.gap(3.4, -.8).roof(16, 8).arc(3).grade(.55);
      B.gap(2.8, .3).escadao(13, 4.4).roof(15, 8).cp(.2).banco(.62).coins(.35, .9, 3);
      B.rota('Atalho da grua', { dif: 3, rotulo: 'Lajes de cima' }, [[2.8, -5.6, .8, 3, 2, 'predio'], [7, -5.9, 1.5, 3, 2, 'predio'], [11, -5.6, 1.7, 3, 2, 'predio']]);
      B.gap(4.2, -1.6, 1).roof(18, 8).arc(4).mureta(.4).mureta(.75);
      B.gap(2.6, -2.2).beco(30, 5.4, { placa: 0 }).cp(.12).banco(.34, 0, 4.6).coins(.42, .6, 3).duct(.66, 5.4).mureta(.86, 0, 5);
      B.escadao(14, 5, 5.4, { v: 1 }).roof(14, 8).grade(.6).coins(.2, .5, 2);
      B.wallgap(12, 1).roof(18, 8).cp(.15).duct(.55).coins(.65, .95, 3);
      B.gap(4.6, -1.8, -1).campo(28, 11).arc(4).cp(.14).mureta(.5, 0, 4).coins(.6, .9, 4);
      B.gap(3.2, .4).roof(16, 8).mureta(.35).grade(.7);
      B.tirolesa(20, -6).roof(20, 8).cp(.16).crate(.5, -2.2, 1.3).crate(.5, 2.2, 1.3).coins(.4, .9, 4);
      B.rota('Beiral do hotel', { seg: true, dif: 3, rotulo: 'Fundos da vila' }, [[3.2, 5.8, -1.0, 3, 1.8, 'predio'], [7.8, 6.2, -.4, 3, 1.8, 'predio'], [12.4, 5.8, .5, 3, 1.8, 'predio']]);
      B.gap(2.8, .8).ladeira(20, -7.4, { mat: 'zinco', obs: [[.36, -1.8], [.62, 1.7, 'duto'], [.84, 0, 'fio']], moedas: [[.2, 0], [.36, 1.6], [.62, -1.6], [.85, .4]], pts: [[.12, .3], [.36, 1.5], [.62, -1.5], [.9, 0]] });
      B.gap(1.6, -.6).beco(24, 5.2, { placa: 4, v: 2 }).cp(.14).mureta(.36, 0, 4.8).banco(.66, 0, 4.4).coins(.42, .58, 2).coins(.78, .95, 2);
      B.escadao(16, 5.6, 5.4, { v: 4 }).roof(14, 8).cp(.2).grade(.6);
      B.gap(4.4, -1.2, 1).roof(20, 8).arc(3).mureta(.36).duct(.68).coins(.8, .95, 2);
      B.wallgap(12, -1).roof(16, 8).cp(.16).mureta(.6);
      B.rota('Varal', { dif: 3 }, [[2.8, 5.2, .6, 1.6, 1.6, 'predio'], [6.6, 5.8, 1.2, 1.6, 1.6, 'predio'], [10.4, 5.4, 1.6, 2.6, 1.6, 'predio']]);
      B.gap(3.6, .4).roof(16, 8).banco(.5, 0, 7).coins(.7, .95, 3);
      B.gap(2.8, .3).escadao(15, 5.2, 6, { v: 2 }).campo(34, 13, { gente: 1, traves: false }).cp(.1).mureta(.34, 0, 7).coins(.45, .7, 4).finish(.82);
    } },
    /* desabamento: a torre cai na direção de quem corre, sobre os prédios da frente, e o caminho passa a ser por cima e por dentro dela */
    { name: 'A queda da torre', tema: 'demolicao', lema: 'Dia de demolição', hab: 'A torre desaba na sua frente: corra pelos destroços', time: 210, hour: 16.3, fach: [0, 4, 5, 1], ceu: 'limpo', semente: 43, livre: true, demolicao: true, fixo: true, build: B => {
      B.roof(24, 9).mureta(.42).coins(.5, .9, 3);
      B.gap(3.6).roof(18, 8).arc(3).grade(.5).cp(.12);
      B.rota('Marquise da praça', { dif: 2 }, [[2.8, 5.6, -.4, 3, 2.2, 'metal'], [7.6, 6, .3, 3, 2.2, 'metal'], [12.6, 5.6, .9, 3, 2.2, 'metal']]);
      B.gap(4, 1.2).roof(20, 8).duct(.35).mureta(.72).coins(.45, .65, 3);
      B.gap(4.6, -1.6).roof(20, 8).arc(4).cp(.14).banco(.5, 0, 7.4).jato(.8, 1.6, 1);
      B.gap(3.2, .6, 1).roof(18, 8).crate(.4, -2, 1.3).mureta(.62).coins(.7, .95, 3);
      B.gap(4, -1).roof(22, 8.5).arc(3).cp(.12).grade(.36).duct(.66);
      B.gap(3.4, 1.4, -1).roof(24, 9).cp(.1).mureta(.34).coins(.42, .62, 4).mureta(.72);
      B.gap(4.4, -.8).roof(22, 9).arc(3).cp(.16).grade(.5).coins(.6, .9, 3);
      B.gap(3.2, .5).roof(20, 9).cp(.14).mureta(.46);
      B.gap(3).torre().em('depois').laje(26).cp(.1).viga(.32).lajota(.62, 0, 10).coins(.72, .95, 3);
      B.rota('Costela de aço', { dif: 3 }, [[2.4, 11.6, -1.2, 4, 1.3, 'metal'], [8.2, 12, -.6, 3.4, 1.3, 'metal'], [14, 11.8, .1, 3.4, 1.3, 'metal'], [19.8, 11.8, .4, 3.4, 1.3, 'metal'], [26, 11.4, 0, 4, 1.6, 'metal']]);
      B.gap(3).tombado(26).cp(.08).janela(.27, .8, 2.7, M.esc).fresta(.52, 4.6, null, M.esc).janela(.78, -1.1, 2.7, M.esc).coins(.3, .48, 3).coins(.58, .74, 3, 0, 1.1);
      B.gap(3, -.6).laje(26).cp(.12).jatos(.3, .44, 2, 1).viga(.58).block(.8, 1.5, 2.4, 9, 0, M.esc).coins(.62, .74, 2);
      B.tirolesa(34, -7).em(''); // da ponta da fachada caída, por cima do que sobrou da torre, até o primeiro telhado inteiro
      B.roof(20, 8).cp(.18).mureta(.55);
      B.rota('Escada dos bombeiros', { seg: true, dif: 3 }, [[3, -5.4, -.4, 2.4, 1.2, 'metal'], [7.6, -5.8, .3, 2.4, 1.2, 'metal'], [12.2, -5.4, .9, 2.4, 1.2, 'metal']]);
      B.gap(3.8).roof(18, 8).arc(3).grade(.5).cp(.15);
      B.gap(4.2, .4).roof(30, 11).cp(.1).mureta(.3, 0, 8).coins(.36, .62, 4).mureta(.56, 0, 8).finish(.82);
    } },
  ];

  /* ---------- treino livre: uma estação para cada manobra ---------- */
  const TREINO = { name: 'Treino livre', treino: true, time: 0, hour: 9.5, fach: [2, 0, 5], ceu: 'limpo', semente: 21, build: B => {
    const v = { vazio: true }, sep = () => B.gap(16);
    B.estacao('Salto curto, médio e longo', 'Toque rápido em {pular} para um salto curto. Segure para subir mais. Corra até a borda para o salto longo.', ['longo']).roof(16, 9, v).gap(6.6).roof(12, 9, v); sep();
    B.estacao('Salto de precisão', 'Pule de pilar em pilar. Solte o comando ao tocar o pilar para parar em cima.', ['precisao']).roof(10, 8, v).rota('Pilares', { dif: 2 }, [[2.6, 0, 0, 1.2, 1.2, 'pilar'], [6.2, 0, .3, 1.1, 1.1, 'pilar'], [10, 0, 0, 1, 1, 'pilar']]).gap(13).roof(9, 8, v); sep();
    B.estacao('Speed Vault', 'Corra direto para a mureta. Com velocidade, a mão apoia e as pernas passam de lado.', ['speed']).roof(30, 9, v).mureta(.4).mureta(.68); sep();
    B.estacao('Kong Vault', 'Mesa longa: chegue correndo ou aperte {pular} perto dela para mergulhar com as duas mãos.', ['kong']).roof(30, 9, v).banco(.4, 0, 8.4).banco(.72, 0, 8.4); sep();
    B.estacao('Dash Vault e barreira', 'Aperte {pular} colado na grade para o dash. Correndo e um passo antes, a perna passa esticada por cima, sem pôr a mão, como nos 110 m com barreiras.', ['dash', 'barreira']).roof(30, 9, v).grade(.4).grade(.7); sep();
    B.estacao('Deslize', 'Corra e aperte {deslizar} antes do duto. Segure para ir mais longe.', ['porbaixo']).roof(30, 8, v).duct(.4).duct(.7); sep();
    B.estacao('Correr e deslizar de lado', 'Sem girar a câmera, corra para um lado e aperte {deslizar}: o corpo desliza para onde você aponta e o peito continua virado para a frente. Vale também para trás.', ['deslado']).roof(32, 14, v).crate(.3, -3, 1.2).crate(.5, 3, 1.2).crate(.7, -3, 1.2); sep();
    B.estacao('Mergulho', 'Correndo no chão, aperte {mortal}: o corpo se joga na direção do comando, passa por vãos baixos e sai rolando.', ['mergulho']).roof(32, 9, v).fresta(.38).duct(.7); sep();
    B.estacao('Agarrar e subir', 'Pule na parede do prédio mais alto. Empurre para a frente para subir, para o lado para andar na borda.', ['subiu', 'apoio']).roof(14, 9, v).gap(2.6, 2.9).roof(14, 9, v).gap(0, -2.9); sep();
    B.estacao('Andar pela borda', 'Agarre a borda e segure para um lado: as mãos caminham. {pular} com o comando de lado salta pela borda, e na quina o corpo dobra sem largar.', ['saltoborda', 'quina']).roof(14, 9, v).gap(2.6, 3).roof(14, 7, v).gap(0, -3); sep();
    B.estacao('Wall Climb', 'Corra de frente para o muro e aperte {pular} perto dele: os pés sobem pela parede até a borda.', ['sobe']).roof(26, 9, v).muro(.5, 3.7); sep();
    B.estacao('Wall Run', 'Pule em diagonal, na direção do painel, e continue segurando para a frente.', ['wallrun', 'saltoparede']).roof(14, 8, v).wallgap(11, 1).roof(12, 8, v); sep();
    B.estacao('Wall Jump', 'Entre no vão, suba pela parede e aperte {pular} para ir de uma parede à outra.', ['saltoparede']).roof(14, 8, v).poco(6).roof(12, 8, v).gap(0, -6); sep();
    B.estacao('Tic Tac', 'Pule de lado contra o painel e aperte {pular} no toque: a parede empurra você para o outro lado.', ['tictac', 'saltoparede']).roof(14, 8, v).zigue(1).roof(12, 8, v); sep();
    B.estacao('Rolamento', 'Pule do prédio alto e aperte {deslizar} logo antes de tocar o chão.', ['rolamento']).roof(12, 9, v).gap(3, -5.5).roof(26, 9, v).gap(0, 5.5); sep();
    B.estacao('Mortal', 'Na cama elástica, aperte {mortal} no ar e termine antes de pousar.', ['mortal']).roof(28, 9, v).spring(.4).spring(.62); sep();
    B.estacao('Tirolesa', 'Pule na borda embaixo do cabo: as mãos agarram sozinhas. {pular} solta com impulso.', ['cabo']).roof(14, 8, v).tirolesa(16, -5).roof(14, 8, v).gap(0, 5); sep();
    B.estacao('Barra de balanço', 'Pule na barra, espere o corpo ir para a frente e aperte {pular} para voar até a próxima.', ['balanco']).roof(14, 8, v).barras(3).roof(12, 8, v); sep();
    B.estacao('Armadilhas', 'Observe o ritmo: laser baixo se pula, laser alto se passa deslizando, vapor e pistão têm hora certa.', ['ilesa']).roof(44, 9, v).laser(.2, 'baixo').jatos(.34, .44, 2).laser(.56, 'alto').prensa(.7, 1).pendulo(.85); sep();
    B.estacao('Combo livre', 'Junte três ou mais manobras diferentes sem parar. Cada uma aumenta o multiplicador.', ['combo3'], 1).roof(34, 9, v).mureta(.22).banco(.4, 0, 8.4).duct(.6).grade(.8).gap(4.5).roof(20, 9, v).muro(.55, 3.5);
  } };
  return { LEVELS, TREINO, montar, coinGeo, tokGeo, tokGeo2 };
};
