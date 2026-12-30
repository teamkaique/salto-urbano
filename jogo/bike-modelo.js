/* Bicicleta de downhill com suspensão dos dois lados: o desenho da bicicleta de quem joga, dos amigos, dos fantasmas e dos bandidos do hotel.
   Quadro vermelho de tubos moldados, garfo de coroa dupla com hastes douradas, amortecedor de pé com a balancinha preta, pneu largo de cravo,
   aro preto com vermelho, freio a disco, corrente, cassete e câmbio do lado direito. A marca SALTO é inventada, a mesma da moto; nada é baixado: os adesivos saem num canvas.
   Um material só: a cor vem do vértice e da textura; brilho e metal vêm de uma segunda textura (verde = aspereza, azul = metal).
   Cabe em quatro malhas (q, r0, r1, ped) e menos de 6 mil triângulos. As medidas que o corpo usa (pedivela, manoplas, selim) são as de bicicleta.js.
   A frente aponta para +z, a origem fica no chão, embaixo do pedivela; o lado da corrente é -x (o direito de quem pedala). */
window.BikeModelo = function (T) {
  const F = window.BikeModelo.feito ||= {}; if (F.r) return F.r;
  const V3 = T.Vector3, M4 = T.Matrix4, PI = Math.PI, EY = new V3(0, 1, 0), EX = new V3(1, 0, 0), EZ = new V3(0, 0, 1), col = h => new T.Color(h).convertSRGBToLinear();
  const COR = { verm: '#c8101a', vermE: '#8f0a12', preto: '#141518', grafite: '#24262b', ouro: '#d09a45', prata: '#b9bec4', aco: '#8b9096', borr: '#17171a', cravo: '#1f1f22' };
  const MED = { RT: [0, .345, -.50], RF: [0, .345, .66], MV: [0, .30, .02], r: .345 };
  /* ---------- texturas: amostras lisas na primeira faixa, adesivos no resto ---------- */
  const W = 1024, H = 512, CLS = { tinta: [.24, .12], fosco: [.58, .05], borracha: [.94, 0], anod: [.22, .88], cromo: [.14, 1], alu: [.34, .85], aco: [.42, .8], plast: [.44, 0], capa: [.72, 0] }, NC = Object.keys(CLS);
  const amostra = k => [(NC.indexOf(k) * 24 + 12) / W, 1 - 12 / H];
  const R = { baixo: [0, 32, 640, 96], pneu: [0, 136, 1024, 96], aro: [0, 240, 1024, 48], garfo: [0, 296, 256, 64], disco: [264, 296, 128, 64], corrente: [400, 296, 256, 24], cassete: [400, 328, 64, 32], amort: [664, 296, 128, 64], traseira: [648, 32, 256, 40], cima: [648, 80, 256, 40] };
  const uvR = (k, u, v) => { const r = R[k], cu = Math.min(1, Math.max(0, u)), cv = Math.min(1, Math.max(0, v)); return [(r[0] + 1.5 + cu * (r[2] - 3)) / W, 1 - (r[1] + 1.5 + (1 - cv) * (r[3] - 3)) / H]; };
  function texturas() {
    if (F.tex) return F.tex;
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, a = mk(), b = mk(), g = a.getContext('2d'), m = b.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); m.fillStyle = 'rgb(0,140,0)'; m.fillRect(0, 0, W, H);
    NC.forEach((k, i) => { m.fillStyle = `rgb(0,${Math.round(CLS[k][0] * 255)},${Math.round(CLS[k][1] * 255)})`; m.fillRect(i * 24, 0, 24, 24); });
    const area = (k, f) => { const [x, y, w, h] = R[k]; for (const [c, mr] of [[g, false], [m, true]]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(c, (cor, r = .24, me = 0) => mr ? `rgb(0,${Math.round(r * 255)},${Math.round(me * 255)})` : cor, w, h, mr); c.restore(); } };
    const letra = (c, s, x, y, tam, cor, w, o = {}) => { c.save(); c.translate(x, y); c.scale(o.sx || 1, o.sy || 1); c.font = `italic 900 ${tam}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = cor; c.fillText(s, 0, 0, w); c.restore(); };
    /* tubo de baixo: vermelho, marca amarela dos dois lados e traços pretos por baixo. v = volta no tubo: 0 e 1 no alto, .5 embaixo */
    area('baixo', (c, t, w, h) => { c.fillStyle = t(COR.verm, .24, .12); c.fillRect(0, 0, w, h); c.fillStyle = t('#17090b', .3, .1); for (let i = 0; i < 9; i++) { const x = w * (.16 + i * .075); c.beginPath(); c.moveTo(x, h * .40); c.lineTo(x + 30, h * .40); c.lineTo(x + 14, h * .60); c.lineTo(x - 16, h * .60); c.fill(); } c.fillRect(w * .86, h * .30, w * .03, h * .40); c.fillStyle = t('#f2d21c', .3); c.fillRect(w * .90, h * .28, w * .008, h * .44);
      letra(c, 'SALTO', w * .47, h * .25, 50, t('#f4d51e', .3), w * .62, { sx: -1.7 }); letra(c, 'SALTO', w * .47, h * .75, 50, t('#f4d51e', .3), w * .62, { sx: 1.7, sy: -1 }); });
    for (const k of ['traseira', 'cima']) area(k, (c, t, w, h) => { c.fillStyle = t(COR.verm, .24, .12); c.fillRect(0, 0, w, h); if (k === 'traseira') { letra(c, 'DOWNHILL', w * .5, h * .27, 17, t('#f4d51e', .3), w * .6, { sx: -1.2 }); letra(c, 'DOWNHILL', w * .5, h * .77, 17, t('#f4d51e', .3), w * .6, { sx: 1.2, sy: -1 }); } else { c.fillStyle = t('#17090b', .3, .1); c.fillRect(w * .70, 0, w * .05, h); c.fillRect(w * .78, 0, w * .02, h); } });
    /* pneu: borracha com desenho em relevo no meio e letra branca nas laterais (vale por meia volta) */
    area('pneu', (c, t, w, h, mr) => { c.fillStyle = t(COR.borr, .94); c.fillRect(0, 0, w, h); if (!mr) for (let x = 0; x < w; x += 16) { c.fillStyle = '#0d0d0f'; c.fillRect(x, h * .34, 7, h * .32); c.fillStyle = '#242427'; c.fillRect(x + 8, h * .28, 6, h * .44); }
      for (const [y, s] of [[.11, 1], [.89, -1]]) { letra(c, 'SALTO GRIP', w * .28, h * y, 19, t('#e9e9ea', .7), w * .3, { sx: 1.5 * s, sy: s }); c.fillStyle = t('#b9b9bc', .7); c.fillRect(w * .46, h * y - 1.5, w * .10, 3); letra(c, '27.5 x 2.6', w * .66, h * y, 11, t('#b9b9bc', .7), w * .2, { sx: 1.5 * s, sy: s }); } });
    /* aro: preto acetinado com chamas vermelhas (meia volta) */
    area('aro', (c, t, w, h) => { c.fillStyle = t('#15161a', .38, .4); c.fillRect(0, 0, w, h); c.fillStyle = t('#d3131c', .3, .1); for (const x of [.10, .60]) { c.beginPath(); c.moveTo(w * x, h * .02); c.lineTo(w * (x + .24), h * .02); c.lineTo(w * (x + .20), h * .30); c.lineTo(w * (x + .15), h * .18); c.lineTo(w * (x + .13), h * .36); c.lineTo(w * (x + .02), h * .30); c.fill(); c.beginPath(); c.moveTo(w * x, h * .98); c.lineTo(w * (x + .24), h * .98); c.lineTo(w * (x + .20), h * .70); c.lineTo(w * (x + .15), h * .82); c.lineTo(w * (x + .13), h * .64); c.lineTo(w * (x + .02), h * .70); c.fill(); } c.fillStyle = t('#d9dbde', .4); for (let i = 0; i < 14; i++) c.fillRect((i + .5) / 14 * w - 2, h * .44, 5, h * .12); });
    /* pernas de baixo do garfo: preto, cinza e bloco vermelho */
    area('garfo', (c, t, w, h) => { c.fillStyle = t(COR.preto, .36, .2); c.fillRect(0, 0, w, h); c.fillStyle = t('#a7abb0', .34, .3); c.fillRect(w * .16, 0, w * .34, h); c.fillStyle = t('#c5141d', .3); c.fillRect(w * .30, 0, w * .02, h); c.fillRect(w * .46, 0, w * .32, h); for (const y of [.25, .75]) letra(c, 'DH 200', w * .62, h * y, 18, t('#f1f1f2', .35), w * .28, { sy: -1 }); });
    area('disco', (c, t, w, h, mr) => { c.fillStyle = t('#aeb3b8', .24, .95); c.fillRect(0, 0, w, h); if (!mr) { c.fillStyle = '#2a2c30'; for (let i = 0; i < 16; i++) for (const [d, y] of [[0, .22], [2.6, .5], [5.2, .78]]) { c.beginPath(); c.ellipse((i + .3) * 8 + d, h * y, 1.7, 6, .3, 0, 7); c.fill(); } } });
    area('corrente', (c, t, w, h, mr) => { c.fillStyle = t('#1c1d20', .5, .6); c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = t('#a9adb2', .3, .9); c.beginPath(); c.ellipse(x + 4, h / 2, 5, h * .42, 0, 0, 7); c.ellipse(x + 12, h / 2, 5, h * .34, 0, 0, 7); c.fill(); if (!mr) { c.fillStyle = '#3a3c41'; c.fillRect(x + 3, h * .4, 2, h * .2); c.fillRect(x + 11, h * .4, 2, h * .2); } } });
    area('cassete', (c, t, w, h) => { for (let y = 0; y < h; y++) { c.fillStyle = y % 4 < 2 ? t('#c2c6cb', .28, .95) : t('#33353a', .5, .7); c.fillRect(0, y, w, 1); } });
    area('amort', (c, t, w, h) => { c.fillStyle = t('#17181b', .3, .3); c.fillRect(0, 0, w, h); c.fillStyle = t('#c5141d', .3); c.fillRect(0, h * .62, w, h * .10); c.fillRect(w * .1, h * .15, w * .25, h * .2); c.fillRect(w * .6, h * .15, w * .25, h * .2); c.fillStyle = t('#e2e3e5', .35); c.fillRect(w * .1, h * .42, w * .25, h * .1); c.fillRect(w * .6, h * .42, w * .25, h * .1); });
    const t1 = new T.CanvasTexture(a), t2 = new T.CanvasTexture(b); t1.encoding = T.sRGBEncoding; for (const t of [t1, t2]) { t.anisotropy = 4; t.minFilter = T.LinearMipmapLinearFilter; } return F.tex = { map: t1, mr: t2 };
  }
  /* ---------- formas ---------- */
  const L = { q: [], r0: [], r1: [], ped: [] };
  /* uvf recebe (x, y, z, u, v) do ponto antes de mt, mais o triângulo inteiro para quem precisa saber de que volta ele é */
  function poe(parte, g, cls, cor, uvf, mt) {
    const tem = !!g.attributes.uv; g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = p.count, o = tem ? g.attributes.uv : null, uv = new Float32Array(n * 2), c = new Float32Array(n * 3), k = col(uvf ? '#ffffff' : cor), s = amostra(cls);
    for (let i = 0; i < n; i++) { const t = i - i % 3, w = uvf ? uvf(p.getX(i), p.getY(i), p.getZ(i), o ? o.getX(i) : 0, o ? o.getY(i) : 0, o ? Math.min(o.getX(t), o.getX(t + 1), o.getX(t + 2)) : 0) : s; uv[i * 2] = w[0]; uv[i * 2 + 1] = w[1]; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(c, 3)); if (mt) g.applyMatrix4(mt); L[parte].push(g);
  }
  const ent = (a, b) => { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), l = d.length(); return [l, new M4().compose(A.add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(EY, d.normalize()), new V3(1, 1, 1))]; };
  const tubo = (a, b, r, cls, cor, r2 = r, seg = 8, parte = 'q', tampa = false, uvf = null) => { const [l, mt] = ent(a, b); poe(parte, new T.CylinderGeometry(r2, r, l, seg, 1, !tampa), cls, cor, uvf, mt); };
  const cil = (parte, r, larg, seg, cls, cor, x, y, z, r2 = r, uvf = null) => poe(parte, new T.CylinderGeometry(r2, r, larg, seg), cls, cor, uvf, new M4().makeRotationZ(PI / 2).setPosition(x, y, z));
  const caixa = (cls, cor, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, parte = 'q', uvf = null) => poe(parte, new T.BoxGeometry(w, h, d), cls, cor, uvf, new M4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z));
  /* varre uma elipse ao longo de uma curva: f(t) = [raio de lado, raio de pé]. ref: o eixo "de lado". u ao longo, v em volta (0 no alto) */
  function varre(pts, f, seg, rad, ref = EX) {
    const cv = new T.CatmullRomCurve3(pts.map(p => new V3(...p)), false, 'centripetal'), pos = [], nor = [], uv = [], id = [], t3 = new V3(), B = new V3(), N = new V3();
    for (let i = 0; i <= seg; i++) { const t = i / seg, P = cv.getPointAt(t); cv.getTangentAt(t, t3); B.copy(ref).addScaledVector(t3, -ref.dot(t3)).normalize(); N.crossVectors(B, t3).normalize(); if (N.y < -.01) { N.negate(); } const [a, b] = f(t); for (let j = 0; j <= rad; j++) { const w = j / rad * 2 * PI, s = Math.sin(w), c = Math.cos(w), nn = new V3().addScaledVector(B, s / a).addScaledVector(N, c / b).normalize(); pos.push(P.x + B.x * s * a + N.x * c * b, P.y + B.y * s * a + N.y * c * b, P.z + B.z * s * a + N.z * c * b); nor.push(nn.x, nn.y, nn.z); uv.push(t, j / rad); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; id.push(a, b, a + 1, b, b + 1, a + 1); }
    /* a volta pode sair para dentro, conforme o sentido da curva: confere o primeiro triângulo com a normal */
    const v = k => new V3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]), q = Math.floor(seg / 2) * rad * 6, A = v(id[q]), fn = new V3().crossVectors(v(id[q + 1]).sub(A), v(id[q + 2]).sub(A)), n0 = new V3(nor[id[q] * 3], nor[id[q] * 3 + 1], nor[id[q] * 3 + 2]); if (fn.dot(n0) < 0) for (let k = 0; k < id.length; k += 3) { const w = id[k + 1]; id[k + 1] = id[k + 2]; id[k + 2] = w; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(id); return g;
  }
  const curva = (pts, f, seg, rad, cls, cor, uvf, ref, parte = 'q') => poe(parte, varre(pts, typeof f === 'number' ? () => [f, f] : f, seg, rad, ref), cls, cor, uvf);
  const deTubo = k => (x, y, z, u, v) => uvR(k, u, v);
  /* chapa recortada: contorno (z, y), espessura em x */
  function chapa(pts, esp, xc, cls, cor) { const sh = new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y))), g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 1 }); g.applyMatrix4(new M4().set(0, 0, -1, xc + esp / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); poe('q', g, cls, cor); }

  function monta() {
    /* ======== rodas ======== */
    const gira = new M4().makeRotationZ(PI / 2), meia = (k, inv) => (x, y, z, u, v, u0) => { const b = Math.floor(u0 * 2 + 1e-4) / 2; return uvR(k, (u - b) * 2, inv ? 1 - v : v); };
    const cravo = (w, h, d, sem) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(), o = new T.BufferGeometry(); for (const [k, t] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = []; for (let f = 0; f < 6; f++) if (!sem.includes(f)) a.push(...g.attributes[k].array.slice(f * 6 * t, f * 6 * t + 6 * t)); o.setAttribute(k, new T.BufferAttribute(new Float32Array(a), t)); } return o; }; /* sem a face que fica contra o pneu (3 = baixo) */
    for (const [r, tras] of [['r0', 1], ['r1', 0]]) {
      const sec = []; for (let i = 0; i <= 8; i++) { const a = -.36 * PI + i / 8 * 1.72 * PI; sec.push(new T.Vector2(.3085 + .0285 * Math.sin(a), -.033 * Math.cos(a))); } poe(r, new T.LatheGeometry(sec, 22), 'borracha', COR.borr, meia('pneu'), gira);
      const nk = 18; for (let i = 0; i < nk; i++) { const an = i / nk * 2 * PI, m = (a, dx, dr, rz) => new M4().makeRotationX(a).multiply(new M4().makeTranslation(dx, dr, 0)).multiply(new M4().makeRotationZ(rz)); poe(r, cravo(i % 2 ? .036 : .023, .013, .024, [3]), 'borracha', COR.cravo, null, m(an, 0, .3385, 0)); for (const s of [-1, 1]) poe(r, cravo(.015, .015, i % 2 ? .034 : .025, [3]), 'borracha', COR.cravo, null, m(an + PI / nk, s * .0275, .3275, -s * .85)); }
      const aro = [[.286, -.0175], [.2585, -.0165], [.253, 0], [.2585, .0165], [.286, .0175]].map(([a, b]) => new T.Vector2(a, b)); poe(r, new T.LatheGeometry(aro, 24), 'fosco', COR.preto, meia('aro'), gira); inverte(L[r][L[r].length - 1]);
      cil(r, .017, .10, 6, 'anod', COR.preto, 0, 0, 0); for (const s of [-1, 1]) cil(r, .030, .006, 8, 'anod', COR.grafite, s * .033, 0, 0);
      for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1, a0 = i / 24 * 2 * PI, a1 = a0 + (i % 4 < 2 ? 1 : -1) * .42, [l, mt] = ent([s * .033, Math.cos(a0) * .028, Math.sin(a0) * .028], [s * .006, Math.cos(a1) * .2535, Math.sin(a1) * .2535]); poe(r, new T.CylinderGeometry(.0017, .0017, l, 3, 1, true), 'aco', '#3a3c41', null, mt); }
      /* disco do lado esquerdo: pista furada, cinco braços e o miolo */
      { const dx = .046, re = tras ? .088 : .098, ri = re - .020, n = 16; for (const s of [-1, 1]) { const g = new T.RingGeometry(ri, re, n, 1); poe(r, g, 'aco', '#fff', (x, y, z) => { const d = Math.hypot(x, y); return uvR('disco', (Math.atan2(y, x) / (2 * PI) + 1) % 1 * .998, (d - ri) / (re - ri)); }, new M4().makeRotationY(s * PI / 2).setPosition(dx + s * .0012, 0, 0)); } for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; tubo([dx, Math.cos(a) * .02, Math.sin(a) * .02], [dx, Math.cos(a + .35) * ri, Math.sin(a + .35) * ri], .0045, 'aco', COR.aco, .0045, 4, r); } cil(r, .024, .005, 8, 'anod', COR.preto, dx, 0, 0); }
      if (tras) poe(r, new T.LatheGeometry([[.018, .062], [.034, .060], [.047, .050], [.062, .044], [.077, .039], [.077, .036]].map(([a, b]) => new T.Vector2(a, b)), 16), 'aco', '#fff', (x, y, z, u, v) => uvR('cassete', u, v), gira), inverte(L[r][L[r].length - 1]);
    }
    /* ======== garfo de coroa dupla ======== u: subindo pela perna, a partir do eixo da frente */
    const [, ey, ez] = MED.RF, U = [-.446, .895], pe = (s, x, f = 0) => [x, ey + U[1] * s + .446 * f, ez + U[0] * s + .895 * f], XG = .062;
    for (const s of [-1, 1]) {
      const x = s * XG; tubo(pe(.36, x), pe(.668, x), .0185, 'anod', COR.ouro, .0185, 10); tubo(pe(.668, x), pe(.676, x), .017, 'anod', COR.preto, .014, 8, 'q', true);
      curva([pe(-.022, x, -.004), pe(.06, x), pe(.20, x), pe(.33, x), pe(.385, x)], t => { const k = t < .12 ? .9 : t > .86 ? 1.12 : 1; return [.0235 * k, .0265 * k]; }, 4, 8, 'fosco', COR.preto, (a, b, c, u, v) => uvR('garfo', u, v)); tubo(pe(.383, x), pe(.391, x), .0265, 'fosco', '#0d0e10', .0185, 8);
      caixa('fosco', COR.preto, .030, .046, .046, x, ey, ez, -.46);
    }
    curva([pe(.350, -XG, .004), pe(.392, -XG * .80, .022), pe(.417, 0, .028), pe(.392, XG * .80, .022), pe(.350, XG, .004)], () => [.012, .017], 6, 6, 'fosco', COR.preto, null, EZ);
    cil('q', .010, .16, 6, 'anod', COR.grafite, 0, ey, ez);
    /* coroas: miolo atrás das hastes e um abraço em cada uma */
    for (const [s, h] of [[.650, .024], [.505, .026]]) { const p = pe(s, 0, -.026); caixa('fosco', COR.preto, .125, h, .046, 0, p[1], p[2], -.462); for (const e of [-1, 1]) tubo(pe(s - h / 2, e * XG), pe(s + h / 2, e * XG), .0265, 'fosco', COR.preto, .0265, 8, 'q', true); }
    /* caixa de direção */
    tubo(pe(.518, 0, -.052), pe(.638, 0, -.052), .030, 'tinta', COR.verm, .0275, 10); for (const s of [.521, .635]) tubo(pe(s - .006, 0, -.052), pe(s + .006, 0, -.052), .0325, 'anod', COR.preto, .0325, 8, 'q', true); { const p = pe(.585, 0, -.022); caixa('plast', '#e8e8ea', .022, .030, .006, 0, p[1], p[2], -.462); }
    /* ======== guidão: mesa direta, tubo com subida, manoplas, manetes e cabos ======== */
    caixa('fosco', COR.preto, .052, .040, .062, 0, .962, .358, -.40); caixa('fosco', COR.grafite, .056, .034, .020, 0, .972, .388, -.40);
    const GU = [[-.340, .996, .238], [-.22, .993, .268], [-.140, .986, .302], [-.070, .968, .352], [0, .966, .362], [.070, .968, .352], [.140, .986, .302], [.22, .993, .268], [.340, .996, .238]];
    curva(GU, t => { const r = .0095 + .0065 * Math.max(0, 1 - Math.abs(t - .5) * 7); return [r, r]; }, 12, 6, 'fosco', '#1a1b1f', null, EZ);
    for (const s of [-1, 1]) {
      const g0 = [s * .205, .9925, .2715], g1 = [s * .350, .9965, .2355]; tubo(g0, g1, .0165, 'borracha', '#1b1c1f', .0165, 8, 'q', true); for (const k of [.98]) { const p = i => [0, 1, 2].map(j => g0[j] + (g1[j] - g0[j]) * i); tubo(p(k - .05), p(k + .05), .0195, 'anod', COR.grafite, .0195, 8, 'q', true); }
      caixa('fosco', COR.preto, .030, .024, .030, s * .178, .980, .296, .1, s * .3); curva([[s * .176, .976, .306], [s * .200, .968, .328], [s * .255, .960, .324], [s * .305, .954, .306]], t => [.0045 + .001 * t, .0045], 3, 4, 'alu', '#3a3c41', null, EY);
      /* cabos: do manete ao freio da frente (esquerda) e para dentro do quadro (direita) */
      const fim = s > 0 ? [[.05, .80, .47], [.075, .62, .565], [.078, .44, .625]] : [[-.03, .86, .43], [-.045, .80, .37], [-.035, .75, .31]]; curva([[s * .170, .976, .312], [s * .115, .948, .415], ...fim], .0034, 9, 3, 'borracha', '#0d0e10', null, new V3(.3, 0, 1).normalize());
    }
    /* ======== quadro: tubo de cima, tubo de baixo moldado, tubo do selim e reforços ======== */
    curva([[0, .800, .392], [0, .742, .322], [0, .610, .232], [0, .455, .148], [0, .350, .078], [0, .298, .010]], t => [.029 + .007 * Math.sin(t * PI), .027 + .012 * Math.sin(Math.min(1, t * 1.35) * PI)], 11, 10, 'tinta', COR.verm, deTubo('baixo'));
    curva([[0, .872, .352], [0, .835, .290], [0, .745, .130], [0, .660, -.020], [0, .600, -.105]], t => [.021 + .003 * Math.sin(t * PI), .024 - .004 * t], 6, 8, 'tinta', COR.verm, deTubo('cima'));
    curva([[0, .295, .015], [0, .400, -.030], [0, .500, -.062], [0, .590, -.096], [0, .672, -.128]], t => [.019, .023 - .003 * t], 5, 8, 'tinta', COR.verm);
    curva([[0, .655, -.120], [0, .652, -.070], [0, .690, .020], [0, .735, .105]], t => [.012, .013], 4, 6, 'tinta', COR.verm); /* reforço em forquilha */
    cil('q', .036, .086, 12, 'tinta', COR.vermE, 0, .30, .02); caixa('tinta', COR.verm, .040, .050, .040, 0, .398, .098, .55);
    tubo([0, .664, -.125], [0, .682, -.132], .0235, 'anod', COR.preto, .0235, 8, 'q', true); tubo([.02, .672, -.129], [.045, .672, -.150], .004, 'anod', COR.preto, .004, 4); tubo([0, .675, -.129], [0, .772, -.167], .0145, 'fosco', '#1a1b1f', .0145, 8);
    /* ======== suspensão de trás: balança, tirantes, balancinha preta e amortecedor de pé ======== */
    const LK = [[-.172, .540], [-.150, .553], [-.070, .521], [.040, .546], [.052, .532], [.040, .518], [-.066, .474], [-.092, .480], [-.160, .524]];
    for (const s of [-1, 1]) {
      chapa(LK, .009, s * .036, 'fosco', '#1d1f23'); curva([[s * .044, .536, -.160], [s * .052, .475, -.262], [s * .060, .400, -.395], [s * .061, .352, -.486]], t => [.0085, .0135 - .003 * t], 4, 6, 'tinta', COR.verm);
      curva([[s * .040, .325, -.030], [s * .050, .322, -.110], [s * .058, .328, -.290], [s * .061, .342, -.490]], t => [.0095, .0165 - .005 * t], 4, 6, 'tinta', COR.verm, deTubo('traseira')); caixa('tinta', COR.vermE, .013, .052, .050, s * .061, .347, -.498);
      cil('q', .011, .012, 6, 'anod', COR.verm, s * .044, .538, -.158);
    }
    cil('q', .013, .098, 6, 'anod', '#8b9096', 0, .497, -.076); cil('q', .010, .092, 6, 'anod', '#8b9096', 0, .532, .040); cil('q', .013, .094, 6, 'anod', '#8b9096', 0, .325, -.028); cil('q', .009, .145, 6, 'anod', COR.grafite, 0, .345, -.50);
    { const a = [0, .532, .040], b = [0, .404, .092], em = k => [0, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; tubo(em(.08), em(.62), .0235, 'fosco', COR.preto, .0235, 10, 'q', true, (x, y, z, u, v) => uvR('amort', u, v)); tubo(em(.60), em(1), .0115, 'cromo', COR.prata, .0115, 6); tubo(em(-.06), em(.10), .020, 'anod', COR.grafite, .024, 8, 'q', true); tubo(em(.60), em(.65), .026, 'anod', COR.grafite, .026, 8, 'q', true); tubo([.0, .528, .072], [.0, .466, .099], .0135, 'anod', '#c5141d', .0135, 6, 'q', true); cil('q', .012, .044, 6, 'anod', COR.grafite, ...b); }
    /* ======== transmissão: corrente, câmbio, freio de trás ======== */
    const XC = -.049, fita = (a, b) => { const [l, mt] = ent(a, b); poe('q', new T.BoxGeometry(.006, l, .0085), 'aco', '#fff', (x, y, z) => uvR('corrente', .5 + y / Math.max(l, .5), .5 + (Math.abs(z) > .004 ? z / .0085 : 0)), mt); };
    fita([XC, .3645, .012], [XC, .398, -.494]); fita([XC, .2365, .010], [XC, .158, -.452]); fita([XC, .186, -.470], [XC, .262, -.510]);
    caixa('fosco', COR.preto, .028, .040, .052, -.074, .286, -.520, .35); caixa('fosco', COR.grafite, .020, .055, .024, -.068, .312, -.508, -.25); chapa([[-.525, .275], [-.500, .285], [-.445, .165], [-.455, .146], [-.472, .150]], .004, -.060, 'anod', COR.preto); for (const [y, z] of [[.266, -.507], [.163, -.460]]) cil('q', .0155, .010, 7, 'plast', COR.grafite, XC, y, z);
    caixa('fosco', COR.preto, .030, .044, .030, .053, .413, -.440, .8); caixa('fosco', COR.preto, .030, .050, .030, .055, .420, .580, -.46);
    /* ======== selim: casca em curva, bico fino, trilhos ======== */
    { const n = 9, k = 6, pos = [], id = [], P = i => { const u = i / n, z = -.330 + .270 * u, w = .068 * Math.pow(Math.sin(Math.min(1, (1 - u) * 1.02 + .06) * PI * .62), .8) * (1 - .22 * (u > .55 ? (u - .55) / .45 : 0)) * (u > .5 ? 1 - .55 * Math.min(1, (u - .5) / .28) : 1) * (i === 0 ? .72 : 1), y = .803 + .020 * Math.pow(1 - u, 2.2) - .006 * Math.sin(u * PI) - (i === n ? .008 : 0); return [z, Math.max(.012, w), y]; };
      for (let i = 0; i <= n; i++) { const [z, w, y] = P(i); for (let j = 0; j <= k; j++) { const v = j / k * 2 - 1, b = Math.abs(v); pos.push(v * w * (b > .9 ? .94 : 1), y - .010 * v * v - (b > .9 ? .026 : 0), z); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; id.push(a, b, a + 1, b, b + 1, a + 1); } for (const i of [0, n]) for (let j = 1; j < k; j++) { const a = i * (k + 1); i ? id.push(a, a + j + 1, a + j) : id.push(a, a + j, a + j + 1); } /* pontas */ { for (let i = 0; i < n; i++) { const a = i * (k + 1), b = a + k, c = a + k + 1, d = c + k; id.push(a, b, c, b, d, c); } } /* fundo */
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(id); g.computeVertexNormals(); poe('q', g, 'capa', '#1a1b1f'); for (const s of [-1, 1]) curva([[s * .020, .786, -.285], [s * .022, .772, -.225], [s * .022, .772, -.150], [s * .012, .790, -.085]], .0035, 4, 3, 'alu', COR.aco); caixa('fosco', COR.preto, .055, .024, .045, 0, .770, -.172, -.1); }
    /* ======== pedivela: coroa, braços e pedais de plataforma (gira em volta do próprio eixo) ======== */
    poe('ped', new T.LatheGeometry([[.051, -.003], [.0655, -.0025], [.0655, .0025], [.051, .003]].map(([a, b]) => new T.Vector2(a, b)), 18), 'anod', COR.preto, null, new M4().makeRotationZ(PI / 2).setPosition(XC, 0, 0)); for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + .4; tubo([XC, Math.cos(a) * .015, Math.sin(a) * .015], [XC, Math.cos(a) * .056, Math.sin(a) * .056], .007, 'anod', COR.grafite, .006, 4, 'ped'); } cil('ped', .0165, .15, 7, 'anod', COR.grafite, 0, 0, 0);
    for (const [e, y] of [[-1, -1], [1, 1]]) { const [l, mt] = ent([e * .073, -y * .012, 0], [e * .079, y * .182, 0]), g = new T.BoxGeometry(.016, l, .036); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (p.getY(i) > 0 ? .70 : 1)); } poe('ped', g, 'fosco', '#1a1b1f', null, mt); for (const z of [-.040, .040]) caixa('anod', COR.grafite, .096, .015, .016, e * .150, y * .17, z, 0, 0, 0, 'ped'); for (const x of [.106, .194]) caixa('anod', COR.grafite, .014, .013, .080, e * x, y * .17, 0, 0, 0, 0, 'ped'); }
    const geo = {}; for (const k in L) geo[k] = junta(L[k]); return geo;
  }
  function inverte(g) { for (const k of ['position', 'normal', 'uv', 'color']) { const a = g.attributes[k], t = a.itemSize, r = a.array; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < t; j++) { const x = r[(i + 1) * t + j]; r[(i + 1) * t + j] = r[(i + 2) * t + j]; r[(i + 2) * t + j] = x; } if (k === 'normal') for (let i = 0; i < r.length; i++) r[i] = -r[i]; } }
  function junta(l) { const n = l.reduce((s, g) => s + g.attributes.position.count, 0), o = new T.BufferGeometry(); for (const [k, t] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * t); let i = 0; for (const g of l) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, t)); } o.computeBoundingSphere(); return o; }
  function material() { const t = texturas(); return new T.MeshStandardMaterial({ vertexColors: true, map: t.map, roughnessMap: t.mr, metalnessMap: t.mr, roughness: 1, metalness: 1, envMapIntensity: 1.1 }); }
  return F.r = { geo: monta(), material, MED, COR };
};
