/* Moto de motocross dois tempos: o desenho da moto de quem joga e dos rivais, no lugar da moto de blocos.
   Formas de uma moto de verdade (carenagem, quadro de alumínio, motor com aletas, escape em barriga, garfo dourado, rodas de aro azul e pneus de cravo),
   com marca, número e adesivos inventados para o jogo (SALTO). Nada é baixado: a textura dos adesivos é desenhada aqui, uma vez, num canvas.
   Um material só para tudo: a cor vem de cada vértice e da textura; o brilho e o metal vêm de uma segunda textura (verde = aspereza, azul = metal).
   O vermelho dessa segunda textura marca a pintura da equipe (o azul): os rivais trocam só essa parte pela cor deles.
   As medidas que o piloto usa (eixos, guidão, banco, pedaleiras) são as de bicicleta.js e não mudam aqui. A frente aponta para +z, a origem fica no chão. */
window.MotoModelo = function (T) {
  const F = window.MotoModelo.feito ||= {}; if (F.r) return F.r;
  const V3 = T.Vector3, M4 = T.Matrix4, PI = Math.PI, EY = new V3(0, 1, 0), col = h => new T.Color(h).convertSRGBToLinear();
  const COR = { azul: '#1d52d8', branco: '#eef1f4', preto: '#16171a', alu: '#c3c8cd', aluE: '#8d9399', ouro: '#c99a35', anod: '#1e4fd0', banco: '#1b2131', motor: '#80858c', cano: '#4c4844', borracha: '#1b1b1c', aco: '#4f5358', vermelho: '#d8322a', titanio: '#a8a08a' };
  /* ---------- a textura: amostras lisas na primeira faixa e os adesivos no resto. W x H em pixels ---------- */
  const W = 1024, H = 512;
  /* amostras: [aspereza, metal, pintura da equipe] */
  const CLS = { plastico: [.30, 0, 0], time: [.30, 0, 1], borracha: [.93, 0, 0], alu: [.30, .85, 0], aco: [.45, .75, 0], cromo: [.12, 1, 0], anod: [.26, .80, 0], banco: [.78, 0, 0], motor: [.55, .55, 0], fosco: [.62, 0, 0], cano: [.36, .72, 0] }, NC = Object.keys(CLS);
  const amostra = k => { const i = NC.indexOf(k); return [(i * 24 + 12) / W, 1 - 12 / H]; };
  /* áreas dos adesivos [x, y, l, a] em pixels, y de cima para baixo */
  const R = { radiador: [0, 40, 128, 128], disco: [128, 40, 128, 128], aba: [256, 0, 384, 192], lateral: [640, 0, 256, 192], placa: [896, 0, 128, 160], banco: [0, 200, 256, 72], paralama: [256, 200, 384, 96], balanca: [640, 200, 256, 64], protetor: [896, 168, 128, 96], frente: [0, 288, 384, 112] };
  const uvR = (k, u, v) => { const r = R[k], cu = Math.min(1, Math.max(0, u)), cv = Math.min(1, Math.max(0, v)); return [(r[0] + 2 + cu * (r[2] - 4)) / W, 1 - (r[1] + 2 + (1 - cv) * (r[3] - 4)) / H]; };
  function texturas() {
    if (F.tex) return F.tex;
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, a = mk(), b = mk(), g = a.getContext('2d'), m = b.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); m.fillStyle = 'rgb(0,140,0)'; m.fillRect(0, 0, W, H);
    NC.forEach((k, i) => { const [r, me, t] = CLS[k]; m.fillStyle = `rgb(${t * 255},${Math.round(r * 255)},${Math.round(me * 255)})`; m.fillRect(i * 24, 0, 24, 24); });
    /* as duas telas ao mesmo tempo: f(ctx, éPintura) desenha a cor numa e a aspereza/metal/equipe na outra */
    const area = (k, f) => { const [x, y, w, h] = R[k]; for (const [c, mr] of [[g, false], [m, true]]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(c, mr, w, h); c.restore(); } };
    const tinta = (mr, cor, rough = .30, met = 0, time = 0) => mr ? `rgb(${time * 255},${Math.round(rough * 255)},${Math.round(met * 255)})` : cor;
    const letra = (c, s, x, y, tam, cor, w, rot = 0, al = 'center') => { c.save(); c.translate(x, y); c.rotate(rot); c.font = `italic 900 ${tam}px Arial, sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = cor; c.fillText(s, 0, 0, w); c.restore(); };
    /* radiador: aletas finas e escuras */
    area('radiador', (c, mr, w, h) => { c.fillStyle = tinta(mr, '#2a2c30', .5, .6); c.fillRect(0, 0, w, h); if (!mr) { for (let x = 0; x < w; x += 4) { c.fillStyle = x % 8 ? '#3c3f44' : '#1d1e21'; c.fillRect(x, 0, 2, h); } c.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 2); } });
    /* disco de freio: aço com furos e pista polida */
    area('disco', (c, mr, w, h) => { c.fillStyle = tinta(mr, '#9aa0a6', .25, .95); c.fillRect(0, 0, w, h); if (!mr) { const cx = w / 2, cy = h / 2; c.strokeStyle = '#c9ced3'; c.lineWidth = 3; for (let r = 30; r < 62; r += 6) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); } c.fillStyle = '#1b1c1f'; for (let i = 0; i < 18; i++) { const an = i / 18 * PI * 2, r = 46 + (i % 2) * 7; c.beginPath(); c.arc(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 3.2, 0, 7); c.fill(); } c.fillStyle = '#55595e'; c.beginPath(); c.arc(cx, cy, 26, 0, 7); c.fill(); } });
    /* aba do radiador: pintura da equipe, faixas brancas em diagonal, marca SALTO e um friso escuro */
    area('aba', (c, mr, w, h) => {
      c.fillStyle = tinta(mr, COR.azul, .28, 0, 1); c.fillRect(0, 0, w, h);
      c.fillStyle = tinta(mr, COR.branco, .28); c.beginPath(); c.moveTo(0, h * .62); c.lineTo(w, h * .30); c.lineTo(w, h * .42); c.lineTo(0, h * .80); c.fill();
      c.fillStyle = tinta(mr, '#111318', .30); c.beginPath(); c.moveTo(0, h * .82); c.lineTo(w, h * .44); c.lineTo(w, h * .50); c.lineTo(0, h * .90); c.fill();
      c.fillStyle = tinta(mr, '#7fb2ff', .28); c.beginPath(); c.moveTo(w * .55, 0); c.lineTo(w * .72, 0); c.lineTo(w * .30, h); c.lineTo(w * .13, h); c.fill();
      if (!mr) { letra(c, 'SALTO', w * .47, h * .40, 70, COR.branco, w * .8, -.32); c.strokeStyle = '#0b2a7a'; c.lineWidth = 2; c.save(); c.translate(w * .47, h * .40); c.rotate(-.32); c.font = 'italic 900 70px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('SALTO', 0, 0, w * .8); c.restore(); letra(c, '250 2T', w * .80, h * .76, 26, COR.branco, w * .3, -.32); }
      else { c.save(); c.translate(w * .47, h * .40); c.rotate(-.32); c.font = 'italic 900 70px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = tinta(true, '', .28); c.fillText('SALTO', 0, 0, w * .8); c.restore(); }
    });
    /* tampa lateral: placa branca com o número 27, borda da equipe */
    area('lateral', (c, mr, w, h) => {
      c.fillStyle = tinta(mr, COR.azul, .28, 0, 1); c.fillRect(0, 0, w, h); c.fillStyle = tinta(mr, COR.branco, .34); c.beginPath(); c.moveTo(w * .10, h * .14); c.lineTo(w * .92, h * .10); c.lineTo(w * .86, h * .80); c.lineTo(w * .16, h * .88); c.closePath(); c.fill();
      if (!mr) { letra(c, '27', w * .52, h * .48, 118, '#111318', w * .7); letra(c, 'SALTO RACING', w * .50, h * .94, 18, COR.branco, w * .8); }
    });
    /* placa da frente: equipe, número e um rasgo branco */
    area('placa', (c, mr, w, h) => { c.fillStyle = tinta(mr, COR.azul, .28, 0, 1); c.fillRect(0, 0, w, h); c.fillStyle = tinta(mr, COR.branco, .3); c.beginPath(); c.ellipse(w / 2, h * .52, w * .40, h * .30, 0, 0, 7); c.fill(); if (!mr) { letra(c, '27', w / 2, h * .53, 62, '#111318', w * .7); letra(c, 'SALTO', w / 2, h * .12, 22, COR.branco, w * .8); } });
    /* banco: capa escura com gomos antiderrapantes e a marca atrás */
    area('banco', (c, mr, w, h) => { c.fillStyle = tinta(mr, COR.banco, .80); c.fillRect(0, 0, w, h); if (!mr) { c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; for (let x = 0; x < w * .62; x += 9) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.fillStyle = '#2b62e6'; c.fillRect(w * .64, h * .44, w * .36, h * .12); letra(c, 'SALTO', w * .84, h * .25, 20, '#e8ecf2', w * .3); letra(c, 'SALTO', w * .84, h * .76, 20, '#e8ecf2', w * .3); } });
    /* para-lama de trás: branco com faixa da equipe */
    area('paralama', (c, mr, w, h) => { c.fillStyle = tinta(mr, COR.branco, .30); c.fillRect(0, 0, w, h); c.fillStyle = tinta(mr, COR.azul, .28, 0, 1); c.fillRect(0, h * .40, w * .75, h * .20); c.beginPath(); c.moveTo(w * .75, h * .40); c.lineTo(w * .85, h * .5); c.lineTo(w * .75, h * .60); c.fill(); });
    /* balança: adesivo da equipe */
    area('balanca', (c, mr, w, h) => { c.fillStyle = tinta(mr, '#c3c8cd', .30, .85); c.fillRect(0, 0, w, h); c.fillStyle = tinta(mr, '#111318', .4); c.fillRect(w * .08, h * .22, w * .84, h * .56); if (!mr) letra(c, 'SALTO URBANO RACING', w / 2, h / 2, 22, '#ffffff', w * .78); });
    /* protetor do garfo */
    area('protetor', (c, mr, w, h) => { c.fillStyle = tinta(mr, COR.azul, .28, 0, 1); c.fillRect(0, 0, w, h); if (!mr) letra(c, 'SALTO', w / 2, h / 2, 34, COR.branco, w * .85); });
    /* para-lama da frente: equipe com friso branco */
    area('frente', (c, mr, w, h) => { c.fillStyle = tinta(mr, COR.azul, .28, 0, 1); c.fillRect(0, 0, w, h); c.fillStyle = tinta(mr, COR.branco, .30); c.fillRect(0, h * .46, w, h * .08); });
    const t1 = new T.CanvasTexture(a), t2 = new T.CanvasTexture(b); t1.encoding = T.sRGBEncoding; for (const t of [t1, t2]) { t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; }
    return F.tex = { map: t1, mr: t2 };
  }
  /* ---------- formas ---------- */
  const L = { q: [], r0: [], r1: [] };
  /* uma peça: geometria, classe (brilho/metal), cor e, se tiver adesivo, de onde tirar a textura. uvf recebe o ponto antes de mt */
  function poe(parte, g, cls, cor, uvf, mt) {
    g = g.index ? g.toNonIndexed() : g; if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), c = new Float32Array(n * 3), k = col(uvf ? '#ffffff' : cor), s = amostra(cls);
    for (let i = 0; i < n; i++) { const w = uvf ? uvf(p.getX(i), p.getY(i), p.getZ(i)) : s; uv[i * 2] = w[0]; uv[i * 2 + 1] = w[1]; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(c, 3)); if (mt) g.applyMatrix4(mt); L[parte].push(g); return g;
  }
  const ent = (a, b) => { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), l = d.length(); return [l, new M4().compose(A.add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(EY, d.normalize()), new V3(1, 1, 1))]; };
  const tubo = (a, b, r, cls, cor, r2 = r, seg = 10, parte = 'q') => { const [l, mt] = ent(a, b); poe(parte, new T.CylinderGeometry(r2, r, l, seg), cls, cor, null, mt); };
  /* viga: caixa entre dois pontos; larg no eixo x da moto */
  const viga = (a, b, lx, lh, cls, cor, uvf) => { const [l, mt] = ent(a, b); poe('q', new T.BoxGeometry(lx, l + lh * .6, lh), cls, cor, uvf, mt); };
  const caixa = (cls, cor, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, parte = 'q') => poe(parte, new T.BoxGeometry(w, h, d), cls, cor, null, new M4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z));
  const bola = (cls, cor, sx, sy, sz, x, y, z, rx = 0, seg = 16) => poe('q', new T.SphereGeometry(1, seg, Math.round(seg * .65)), cls, cor, null, new M4().makeRotationX(rx).premultiply(new M4().makeScale(1, 1, 1)).multiply(new M4().makeScale(sx, sy, sz)).setPosition(x, y, z));
  /* varre um círculo de raio variável ao longo de uma curva: escape, guidão, corrente */
  function varre(pts, rf, seg, rad, fechada) {
    const cv = new T.CatmullRomCurve3(pts.map(p => new V3(...p)), !!fechada), fr = cv.computeFrenetFrames(seg, !!fechada), pos = [], nor = [], id = [];
    for (let i = 0; i <= seg; i++) { const t = i / seg, P = cv.getPointAt(fechada ? t % 1 : t), N = fr.normals[i % (seg + (fechada ? 0 : 1))], B = fr.binormals[i % (seg + (fechada ? 0 : 1))], r = rf(t); for (let j = 0; j <= rad; j++) { const a = j / rad * PI * 2, cx = Math.cos(a), sx = Math.sin(a), nx = cx * N.x + sx * B.x, ny = cx * N.y + sx * B.y, nz = cx * N.z + sx * B.z; pos.push(P.x + r * nx, P.y + r * ny, P.z + r * nz); nor.push(nx, ny, nz); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; id.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(id); return g;
  }
  /* perfil de lado: contorno (z, y) arredondado, com espessura no eixo x, centrado em xc. torce(x,y,z) ajusta cada ponto depois (abas abertas, banco abaulado) */
  function perfil(pts, esp, xc, bev = .006, torce, n = 48) {
    const cv = new T.CatmullRomCurve3(pts.map(([z, y]) => new V3(z, y, 0)), true, 'centripetal'), sh = new T.Shape(cv.getPoints(n).map(p => new T.Vector2(p.x, p.y)));
    const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 4 }).toNonIndexed();
    /* forma no plano (z, y), espessura em -x: a mesma orientação dos triângulos */
    g.applyMatrix4(new M4().set(0, 0, -1, xc + esp / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); g.deleteAttribute('uv'); if (torce) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = torce(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); } } g.computeVertexNormals(); return g;
  }
  const caixaDe = pts => { let z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [z, y] of pts) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [z0, z1, y0, y1]; };
  /* adesivo visto de lado: o texto se lê da frente para trás de um lado e de trás para a frente do outro, como numa moto de verdade */
  const deLado = (k, pts, lado) => { const [z0, z1, y0, y1] = caixaDe(pts); return (x, y, z) => uvR(k, lado > 0 ? (z1 - z) / (z1 - z0) : (z - z0) / (z1 - z0), (y - y0) / (y1 - y0)); };
  /* visto de cima: u ao longo da moto (de trás para a frente), v de um lado ao outro */
  const deCima = (k, z0, z1, xw) => (x, y, z) => uvR(k, (z - z0) / (z1 - z0), (x + xw) / (2 * xw));

  function monta() {
    const AZ = COR.azul;
    /* ======== rodas: pneu de cravo, aro azul anodizado, raios cruzados, cubo e disco ======== */
    for (const [r, tras] of [['r0', 1], ['r1', 0]]) {
      const ex = PI / 2, gira = new M4().makeRotationZ(ex), lw = tras ? .062 : .055;
      /* pneu: seção oval aberta por dentro, girada em volta do eixo x */
      const sec = []; for (let i = 0; i <= 20; i++) { const a = -.4 * PI + i / 20 * 1.8 * PI; sec.push(new T.Vector2(.292 + .046 * Math.sin(a), -lw * Math.cos(a))); }
      poe(r, new T.LatheGeometry(sec, 40), 'borracha', COR.borracha, null, gira);
      /* cravos: fileira do meio e dos ombros, alternados */
      const nk = 34; for (let i = 0; i < nk; i++) { const an = i / nk * PI * 2; for (const [dx, dr, w, ga] of [[0, .338, .038, 0], [i % 2 ? .036 : -.036, .328, .026, 0]]) poe(r, new T.BoxGeometry(w, .016, .030), 'borracha', '#202021', null, new M4().makeRotationX(an).multiply(new M4().makeTranslation(dx, dr, 0))); if (i % 2) for (const s of [-1, 1]) poe(r, new T.BoxGeometry(.012, .022, .026), 'borracha', '#202021', null, new M4().makeRotationX(an + .09).multiply(new M4().makeTranslation(s * (lw + .006), .30, 0))); }
      /* aro: perfil em U, anodizado */
      const aro = [[.226, -.020], [.250, -.024], [.253, -.018], [.243, -.012], [.243, .012], [.253, .018], [.250, .024], [.226, .020], [.226, -.020]].map(([a, b]) => new T.Vector2(a, b));
      poe(r, new T.LatheGeometry(aro, 40), 'anod', COR.anod, null, gira);
      /* cubo e flanges */
      poe(r, new T.CylinderGeometry(.038, .038, .12, 14), 'alu', COR.alu, null, gira); for (const s of [-1, 1]) poe(r, new T.CylinderGeometry(.052, .052, .008, 16), 'alu', COR.aluE, null, new M4().makeRotationZ(ex).setPosition(s * .045, 0, 0));
      /* 32 raios cruzados, de cada flange até o aro */
      for (let i = 0; i < 32; i++) { const s = i % 2 ? 1 : -1, a0 = i / 32 * PI * 2, a1 = a0 + s * .55 * (i % 4 < 2 ? 1 : -1); const p0 = [s * .045, Math.cos(a0) * .048, Math.sin(a0) * .048], p1 = [s * .012, Math.cos(a1) * .228, Math.sin(a1) * .228]; tubo(p0, p1, .0026, 'aco', '#b8bcc0', .0026, 3, r); }
      /* disco: na frente fica do lado esquerdo, atrás do direito; a coroa da corrente fica do lado esquerdo atrás */
      const dx = tras ? -.068 : .062, dr = tras ? .112 : .132, gd = new T.CylinderGeometry(dr, dr, .005, 36); poe(r, gd, 'aco', '#ffffff', (x, y, z) => uvR('disco', .5 + z / (dr * 2.1), .5 + x / (dr * 2.1)), new M4().makeRotationZ(ex).setPosition(dx, 0, 0));
      if (tras) { poe(r, new T.CylinderGeometry(.108, .108, .006, 40), 'alu', '#b9bec4', null, new M4().makeRotationZ(ex).setPosition(.075, 0, 0)); for (let i = 0; i < 48; i++) poe(r, new T.BoxGeometry(.006, .012, .010), 'alu', '#b9bec4', null, new M4().makeRotationX(i / 48 * PI * 2).multiply(new M4().makeTranslation(.075, .113, 0))); poe(r, new T.CylinderGeometry(.06, .06, .008, 6), 'alu', COR.aluE, null, new M4().makeRotationZ(ex).setPosition(.075, 0, 0)); }
    }
    /* ======== garfo: tubos de cima dourados, de baixo escuros, protetores da equipe ======== */
    const TOPO = [.345, 1.01], EIXO = [.74, .34], gf = t => [TOPO[0] + (EIXO[0] - TOPO[0]) * t, TOPO[1] + (EIXO[1] - TOPO[1]) * t];
    for (const s of [-1, 1]) {
      const x = s * .085, a = gf(-.02), b = gf(.50), c = gf(.42), d = gf(.97);
      tubo([x, a[1], a[0]], [x, b[1], b[0]], .030, 'anod', COR.ouro, .031, 14); tubo([x, b[1] + .004, b[0] - .002], [x, b[1] - .018, b[0] + .011], .034, 'aco', '#2c2e31', .034, 14);
      tubo([x, c[1], c[0]], [x, d[1], d[0]], .022, 'cromo', COR.titanio, .022, 12); caixa('alu', COR.aluE, .05, .085, .06, x, EIXO[1] + .02, EIXO[0] - .01, -.52);
      /* protetor: placa curva da equipe na frente e por fora do tubo de baixo */
      const pa = gf(.56), pb = gf(.90), [l, mt] = ent([x + s * .018, pa[1], pa[0] + .022], [x + s * .018, pb[1], pb[0] + .022]); poe('q', new T.CylinderGeometry(.034, .034, l, 10, 1, true, s > 0 ? -.6 : -2.7, 3.3), 'time', AZ, (px, py, pz) => uvR('protetor', .5 - py / l, s > 0 ? (px + .034) / .068 : (.034 - px) / .068), mt);
    }
    /* mesas do garfo e caixa de direção */
    for (const [t, h] of [[0, .035], [.20, .045]]) { const p = gf(t); caixa('alu', COR.alu, .25, h, .075, 0, p[1], p[0] - .012, -.53); }
    tubo([0, gf(.02)[1], gf(.02)[0] - .045], [0, gf(.19)[1], gf(.19)[0] - .045], .032, 'alu', COR.aluE, .032, 12);
    /* ======== guidão, punhos, manetes e protetor da barra ======== */
    poe('q', varre([[-.40, 1.065, .25], [-.25, 1.06, .285], [-.12, 1.035, .325], [0, 1.03, .335], [.12, 1.035, .325], [.25, 1.06, .285], [.40, 1.065, .25]], t => .0105 + .004 * Math.sin(t * PI), 40, 8), 'alu', '#aeb4ba');
    poe('q', new T.CylinderGeometry(.02, .02, .16, 10), 'fosco', COR.azul, null, new M4().makeRotationZ(PI / 2).setPosition(0, 1.058, .33)); for (const s of [-1, 1]) { caixa('alu', COR.aluE, .045, .03, .05, s * .05, 1.035, .335); tubo([s * .27, 1.062, .272], [s * .405, 1.066, .248], .0165, 'borracha', COR.preto, .0165, 10); caixa('borracha', COR.preto, .008, .044, .044, s * .41, 1.066, .247); tubo([s * .20, 1.062, .305], [s * .37, 1.05, .355], .006, 'alu', COR.alu, .008, 6); }
    caixa('motor', '#202226', .045, .04, .03, -.19, 1.08, .30); caixa('motor', '#202226', .04, .035, .035, .19, 1.075, .30); tubo([-.25, 1.062, .28], [-.29, 1.062, .27], .022, 'fosco', COR.preto, .022, 10);
    /* placa da frente, inclinada com o garfo */
    { const pts = [[-.10, .115], [0, .128], [.10, .115], [.132, .03], [.112, -.085], [0, -.115], [-.112, -.085], [-.132, .03]], cv = new T.CatmullRomCurve3(pts.map(([x, y]) => new V3(x, y, 0)), true, 'centripetal'), sh = new T.Shape(cv.getPoints(40).map(p => new T.Vector2(p.x, p.y)));
      const g = new T.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, curveSegments: 4 }); g.deleteAttribute('uv'); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 1.2 * p.getX(i) ** 2); g.computeVertexNormals();
      poe('q', g, 'time', AZ, (x, y) => uvR('placa', (x + .135) / .27, (y + .118) / .25), new M4().makeRotationX(-.52).setPosition(0, .99, .455)); }
    /* ======== para-lama da frente: alto, preso na mesa de baixo ======== */
    { const top = [[.38, .80], [.52, .845], [.70, .865], [.88, .85], [1.04, .805]], pts = [...top, ...top.slice().reverse().map(([z, y]) => [z + .004, y - .022])];
      poe('q', perfil(pts, .17, 0, .004, (x, y, z) => [x, y - 2.4 * x * x, z], 60), 'time', AZ, (x, y, z) => uvR('frente', (z - .38) / .66, (x + .09) / .18)); }
    /* ======== quadro de alumínio: duas longarinas, berço e subquadro ======== */
    for (const s of [-1, 1]) {
      const x = s * .075, P = [[x, .88, .36], [x, .80, .14], [x, .69, -.03], [x, .46, -.09]]; for (let i = 0; i < 3; i++) viga(P[i], P[i + 1], .030, .058, 'alu', COR.alu); caixa('alu', COR.aluE, .02, .12, .10, s * .088, .45, -.10);
      tubo([s * .07, .73, -.04], [s * .072, .865, -.62], .012, 'alu', COR.alu, .011, 8); tubo([s * .07, .52, -.11], [s * .072, .84, -.50], .011, 'alu', COR.alu, .010, 8);
      viga([s * .05, .46, .27], [s * .05, .27, .19], .028, .036, 'alu', COR.alu); viga([s * .05, .27, .19], [s * .05, .24, -.06], .026, .032, 'alu', COR.alu);
    }
    viga([0, .86, .35], [0, .47, .28], .042, .042, 'alu', COR.alu); caixa('aco', COR.aluE, .2, .04, .06, 0, .88, .36);
    /* protetor de motor por baixo */
    caixa('fosco', '#2b2d31', .16, .012, .34, 0, .225, .08, .05);
    /* ======== motor dois tempos: cárter, tampas, cilindro com aletas e cabeçote ======== */
    caixa('motor', COR.motor, .15, .13, .24, 0, .37, .06); poe('q', new T.CylinderGeometry(.115, .115, .15, 22), 'motor', COR.motor, null, new M4().makeRotationZ(PI / 2).setPosition(0, .35, .02)); poe('q', new T.CylinderGeometry(.075, .075, .16, 18), 'motor', COR.motor, null, new M4().makeRotationZ(PI / 2).setPosition(0, .38, .16));
    poe('q', new T.CylinderGeometry(.10, .10, .035, 24), 'motor', '#8a8f95', null, new M4().makeRotationZ(PI / 2).setPosition(-.095, .37, .02)); poe('q', new T.CylinderGeometry(.06, .06, .02, 18), 'alu', COR.alu, null, new M4().makeRotationZ(PI / 2).setPosition(-.115, .37, .02));
    poe('q', new T.CylinderGeometry(.07, .07, .03, 20), 'motor', '#3a3d42', null, new M4().makeRotationZ(PI / 2).setPosition(.095, .38, .07));
    { const inc = -.26, base = new V3(0, .47, .11), eixo = new V3(0, 1, 0).applyAxisAngle(new V3(1, 0, 0), inc); const em = (k, y) => { const p = base.clone().addScaledVector(eixo, y); return new M4().makeRotationX(inc).setPosition(p.x, p.y, p.z); };
      poe('q', new T.BoxGeometry(.10, .20, .11), 'motor', '#9aa0a6', null, em(0, .10)); for (let i = 0; i < 7; i++) poe('q', new T.BoxGeometry(.155, .009, .15), 'alu', '#b4b9be', null, em(0, .035 + i * .026));
      poe('q', new T.BoxGeometry(.15, .045, .145), 'alu', '#c9cdd2', null, em(0, .225)); for (let i = 0; i < 3; i++) poe('q', new T.BoxGeometry(.16, .006, .16), 'alu', '#a9aeb3', null, em(0, .208 + i * .014)); poe('q', new T.CylinderGeometry(.008, .008, .05, 6), 'aco', '#d9b06a', null, em(0, .27)); }
    /* admissão: palheta, carburador e coifa até a caixa do filtro */
    tubo([0, .56, .02], [0, .60, -.10], .036, 'fosco', '#24262a', .040, 12); caixa('alu', '#a6abb0', .09, .07, .08, 0, .60, -.13); tubo([0, .62, -.17], [0, .68, -.24], .04, 'fosco', '#24262a', .045, 12); caixa('fosco', '#202226', .17, .16, .30, 0, .72, -.34);
    /* radiadores atrás das abas */
    for (const s of [-1, 1]) { const g = new T.BoxGeometry(.04, .26, .17); poe('q', g, 'aco', '#ffffff', (x, y, z) => uvR('radiador', (z + .085) / .17, (y + .13) / .26), new M4().makeRotationY(s * .18).setPosition(s * .095, .70, .24)); tubo([s * .06, .60, .17], [s * .03, .52, .20], .012, 'borracha', COR.preto, .012, 6); }
    /* ======== escape: barriga do lado direito, e o silencioso de alumínio debaixo da tampa ======== */
    poe('q', varre([[0, .60, .205], [-.025, .555, .30], [-.07, .47, .34], [-.115, .41, .27], [-.135, .43, .12], [-.14, .49, -.04], [-.13, .555, -.16], [-.125, .60, -.25]], t => .022 + .034 * Math.sin(Math.min(1, t * 1.25) * PI) ** .8 + .006 * t, 56, 14), 'cano', COR.cano);
    poe('q', varre([[-.128, .605, -.24], [-.135, .66, -.42], [-.142, .735, -.66], [-.143, .76, -.74]], t => t < .06 ? .03 + t * .35 : .051, 22, 16), 'alu', '#cfd3d7'); poe('q', new T.CylinderGeometry(.044, .044, .02, 16), 'aco', '#2a2b2e', null, ent([-.143, .758, -.73], [-.143, .768, -.755])[1]); tubo([-.143, .766, -.75], [-.143, .772, -.79], .012, 'aco', '#1b1c1e', .012, 8);
    caixa('aco', COR.aluE, .02, .05, .03, -.13, .62, -.42);
    /* ======== balança, corrente e coroa da frente ======== */
    for (const s of [-1, 1]) {
      const x = s * .095, a = [x, .44, -.09], b = [x, .345, -.70], [l, mt] = ent(a, b); const g = new T.BoxGeometry(.034, l, .07); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (.78 + .22 * (p.getY(i) / l + .5))); }
      poe('q', g, 'alu', COR.alu, s > 0 ? (px, py, pz) => px > .01 ? uvR('balanca', .5 - py / (l * .7), .5 + pz / .07) : amostra('alu') : null, mt); caixa('aco', '#2a2c30', .04, .03, .05, x, .345, -.69);
    }
    tubo([-.12, .44, -.09], [.12, .44, -.09], .018, 'aco', '#8a8f94', .018, 10); caixa('alu', COR.alu, .17, .05, .06, 0, .43, -.20);
    caixa('fosco', COR.preto, .016, .02, .38, .12, .435, -.30, .17); caixa('time', AZ, .018, .07, .14, .108, .27, -.48, .05);
    poe('q', varre([[.112, .405, .06], [.112, .425, -.20], [.112, .447, -.50], [.112, .43, -.73], [.112, .34, -.785], [.112, .245, -.72], [.112, .26, -.40], [.112, .30, .00], [.112, .335, .095], [.112, .385, .10]], () => .0075, 120, 4, true), 'aco', '#2a2a2c');
    poe('q', new T.CylinderGeometry(.045, .045, .012, 14), 'aco', '#3c3f43', null, new M4().makeRotationZ(PI / 2).setPosition(.112, .36, .06));
    /* ======== amortecedor de trás com mola ======== */
    tubo([0, .79, -.11], [0, .44, -.23], .022, 'alu', COR.alu, .02, 10); tubo([0, .79, -.11], [0, .70, -.145], .03, 'anod', '#c9a03a', .03, 12); tubo([.045, .80, -.12], [.045, .72, -.15], .022, 'alu', COR.alu, .022, 10);
    for (let i = 0; i < 9; i++) { const t = .2 + i * .075, p = [0, .79 + (.44 - .79) * t, -.11 + (-.23 + .11) * t], [, mt] = ent([0, .79, -.11], [0, .44, -.23]); poe('q', new T.TorusGeometry(.036, .0065, 5, 16), 'anod', '#2e6be6', null, new M4().makeRotationX(PI / 2).premultiply(new M4().extractRotation(mt)).setPosition(...p)); }
    /* ======== tanque, abas do radiador, banco, tampas laterais e para-lama de trás ======== */
    bola('time', AZ, .108, .075, .21, 0, .895, .19, .10, 18); bola('fosco', COR.preto, .022, .012, .022, 0, .965, .27);
    const ABA = [[.435, .99], [.30, .968], [.12, .942], [.00, .918], [-.035, .865], [.02, .80], [.14, .735], [.27, .655], [.36, .615], [.415, .70], [.445, .87]];
    for (const s of [-1, 1]) poe('q', perfil(ABA, .009, s * .128, .004, (x, y, z) => [x + s * (.05 * Math.max(0, z) / .45 + .03 * Math.max(0, .95 - y)), y, z]), 'time', AZ, deLado('aba', ABA, s));
    const BAN = [[.13, .978], [.02, .935], [-.20, .905], [-.50, .898], [-.66, .91], [-.665, .865], [-.50, .852], [-.20, .858], [.00, .885], [.12, .93]];
    poe('q', perfil(BAN, .20, 0, .016, (x, y, z) => [x, y - (y > .875 ? 2.0 * x * x : 0), z], 64), 'banco', COR.banco, deCima('banco', -.67, .14, .115));
    const LAT = [[-.13, .862], [-.40, .878], [-.64, .885], [-.66, .80], [-.50, .66], [-.24, .625], [-.12, .70]];
    for (const s of [-1, 1]) poe('q', perfil(LAT, .008, s * .118, .004, (x, y, z) => [x + s * .03 * Math.max(0, .88 - y), y, z]), 'time', AZ, deLado('lateral', LAT, s));
    { const top = [[-.34, .862], [-.56, .884], [-.80, .918], [-1.03, .962]], pts = [...top, ...top.slice().reverse().map(([z, y]) => [z + .006, y - .02])];
      poe('q', perfil(pts, .20, 0, .004, (x, y, z) => [x, y - 2.2 * x * x, z], 56), 'plastico', COR.branco, (x, y, z) => uvR('paralama', (-.34 - z) / .69, (x + .105) / .21)); }
    /* ======== pedaleiras, pedal do freio, alavanca do câmbio e pedal de partida ======== */
    for (const s of [-1, 1]) { caixa('aco', '#9a9fa4', .15, .022, .055, s * .145, .36, -.02); for (let i = 0; i < 4; i++) caixa('aco', '#7b8085', .15, .008, .006, s * .145, .372, -.04 + i * .013); }
    tubo([-.115, .385, -.04], [-.135, .35, .17], .008, 'aco', COR.aco, .008, 6); caixa('aco', COR.aco, .04, .01, .04, -.135, .35, .18);
    tubo([.11, .43, .04], [.145, .405, .19], .007, 'aco', COR.aco, .007, 6); tubo([-.13, .44, -.06], [-.15, .29, -.13], .009, 'aco', '#9aa0a6', .009, 6);
    /* pinça dos freios: na frente presa na perna esquerda do garfo; atrás, embaixo do eixo, do lado direito */
    caixa('motor', '#c8a137', .03, .07, .05, .070, .34 + .085, .74 - .075, -.5); caixa('motor', '#c8a137', .03, .05, .07, -.074, .34 - .04, -.66 + .09);
    /* junta tudo em três malhas */
    const geo = {}; for (const k of ['q', 'r0', 'r1']) geo[k] = junta(L[k]); return geo;
  }
  function junta(l) {
    const n = l.reduce((s, g) => s + g.attributes.position.count, 0), o = new T.BufferGeometry();
    for (const [k, t] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * t); let i = 0; for (const g of l) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, t)); }
    o.computeBoundingSphere(); return o;
  }
  /* o material da moto de quem joga; os rivais fazem o seu, com a cor de cada equipe */
  function material() { const t = texturas(); return new T.MeshStandardMaterial({ vertexColors: true, map: t.map, roughnessMap: t.mr, metalnessMap: t.mr, roughness: 1, metalness: 1, envMapIntensity: 1.1 }); }
  /* rivais em lote: troca a pintura da equipe (vermelho da segunda textura) pela cor de cada um */
  function materialRival() { const m = material(); m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vEq;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\nvEq = instanceColor;\n#else\nvEq = vec3(1.);\n#endif'); s.fragmentShader = 'varying vec3 vEq;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ float eq = texture2D( roughnessMap, vUv ).r; diffuseColor.rgb = mix( diffuseColor.rgb, vEq * ( .45 + .55 * min( 1., dot( diffuseColor.rgb, vec3( .2126, .7152, .0722 ) ) / .13 ) ), eq ); }'); }; m.customProgramCacheKey = () => 'motoRival'; return m; }
  const geo = monta();
  return F.r = { geo, material, materialRival, texturas, COR };
};
