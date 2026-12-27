/* Bicicleta: um modelo só para o jogo inteiro. A do Hotel Inferno usa os materiais do hotel; a de quem comprou o acessório sai numa cor só por peça, em quatro malhas.
   A força dela (velocidade, pulo, batida) está em fisica.js; preço e níveis, em acessorios.js. Aqui só se desenha.
   A frente aponta para +z, igual ao corpo; a origem fica no chão, embaixo do pedivela. */
window.Bicicleta = function (T) {
  const V3 = T.Vector3, PI = Math.PI, M4 = T.Matrix4, clamp = (x, a, b) => x < a ? a : x > b ? b : x, EY = new V3(0, 1, 0), EX = new V3(1, 0, 0), EZ = new V3(0, 0, 1);
  const CORES = { ac: '#ff7a1a', pr: '#17191d', al: '#b9c2c9' }, cor = h => new T.Color(h).convertSRGBToLinear();
  /* medidas: selim, caixa da direção, pedivela, eixo de trás e da frente. A pose de quem pedala, em corredor.js, conta com elas */
  const SE = [0, .78, -.22], CX = [0, .55, .40], MV = [0, .30, .02], RT = [0, .32, -.46], RF = [0, .32, .58];
  /* peças: [parte, material, faz sombra, geometria já no lugar] */
  function pecas() {
    const l = [], poe = (parte, m, g, s, mt) => { if (mt) g.applyMatrix4(mt); l.push([parte, m, s, g]); }, tubo = (a, b, r, m) => { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), c = A.clone().add(B).multiplyScalar(.5); poe('q', m, new T.CylinderGeometry(r, r, d.length(), 8), true, new M4().compose(c, new T.Quaternion().setFromUnitVectors(EY, d.normalize()), new V3(1, 1, 1))); }, em = (x, y, z) => new M4().makeTranslation(x, y, z);
    tubo([0, .70, -.18], CX, .022, 'ac'); tubo([0, .70, -.18], MV, .020, 'ac'); tubo(MV, CX, .024, 'ac');
    for (const e of [-.055, .055]) { tubo([e, .30, 0], [e, .32, -.46], .012, 'ac'); tubo([e * .4, .68, -.18], [e, .32, -.46], .012, 'ac'); tubo([e, .52, .42], [e, .32, .58], .015, 'al'); }
    tubo(CX, [0, .92, .34], .016, 'al'); tubo([-.30, .98, .28], [.30, .98, .28], .013, 'pr'); for (const e of [-1, 1]) tubo([e * .30, .98, .28], [e * .32, .98, .19], .018, 'pr'); poe('q', 'pr', new T.BoxGeometry(.13, .05, .26), false, em(...SE));
    for (const r of ['r0', 'r1']) { const gy = new M4().makeRotationY(PI / 2); poe(r, 'pr', new T.TorusGeometry(.29, .034, 8, 28), true, gy); poe(r, 'al', new T.TorusGeometry(.255, .012, 6, 28), false, gy); for (let i = 0; i < 8; i++) poe(r, 'al', new T.CylinderGeometry(.0035, .0035, .5, 4), false, new M4().makeRotationX(i * PI / 8)); }
    poe('ped', 'al', new T.CylinderGeometry(.075, .075, .012, 20), false, new M4().makeRotationZ(PI / 2).premultiply(em(.07, 0, 0))); for (const [e, y] of [[-1, -1], [1, 1]]) { poe('ped', 'al', new T.BoxGeometry(.018, .17, .026), false, em(e * .085, y * .085, 0)); poe('ped', 'pr', new T.BoxGeometry(.10, .022, .08), false, em(e * .14, y * .17, 0)); } return l;
  }
  /* junta várias peças numa malha só. tinta: cor de cada peça, para um material servir a todas */
  function junta(l, tinta) {
    const gs = l.map(([, m, , g]) => [m, g.toNonIndexed()]), n = gs.reduce((s, [, g]) => s + g.attributes.position.count, 0), o = new T.BufferGeometry(); for (const [k, t] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * t); let i = 0; for (const [, g] of gs) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, t)); }
    if (tinta) { const a = new Float32Array(n * 3); let i = 0; for (const [m, g] of gs) { const c = tinta[m]; for (let k = g.attributes.position.count; k--; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } } o.setAttribute('color', new T.BufferAttribute(a, 3)); } o.computeBoundingSphere(); return o;
  }
  /* ---------- moto de trilha: três malhas e um material. Mesmas partes da bicicleta (q, rodas, ped), para o resto do jogo tratar as duas igual ---------- */
  const MT = { r: .34, RT: [0, .34, -.66], RF: [0, .34, .74], CORES: { ac: '#1f6fe0', pr: '#15171b', al: '#aab3ba', br: '#f2f4f6', am: '#ffb21a' } };
  function pecasMoto() {
    const l = [], poe = (parte, m, g, mt) => { if (mt) g.applyMatrix4(mt); l.push([parte, m, true, g]); }, tubo = (a, b, r, m, r2 = r) => { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), c = A.clone().add(B).multiplyScalar(.5); poe('q', m, new T.CylinderGeometry(r2, r, d.length(), 9), new M4().compose(c, new T.Quaternion().setFromUnitVectors(EY, d.normalize()), new V3(1, 1, 1))); }, bloco = (m, w, h, p, x, y, z, rx = 0) => poe('q', m, new T.BoxGeometry(w, h, p), new M4().makeRotationX(rx).premultiply(new M4().makeTranslation(x, y, z))), bola = (m, sx, sy, sz, x, y, z, rx = 0) => poe('q', m, new T.SphereGeometry(1, 14, 9), new M4().makeScale(sx, sy, sz).premultiply(new M4().makeRotationX(rx)).premultiply(new M4().makeTranslation(x, y, z)));
    /* motor, quadro e balança */ bloco('al', .20, .22, .26, 0, .44, .02); bloco('pr', .26, .14, .20, 0, .36, -.02); tubo([0, .54, .04], [0, .70, .12], .075, 'al', .065); for (let i = 0; i < 4; i++) bloco('pr', .17, .012, .17, 0, .56 + i * .034, .06 + i * .016, -.4); tubo([0, .34, .20], [0, .86, .34], .026, 'ac'); tubo([0, .86, .34], [0, .74, -.20], .028, 'ac'); tubo([0, .74, -.20], [0, .36, -.10], .026, 'ac'); for (const e of [-1, 1]) { tubo([e * .09, .38, -.08], [e * .09, .34, -.66], .022, 'al'); tubo([e * .085, .92, .39], [e * .085, .34, .74], .026, 'al', .032); tubo([e * .06, .92, .39], [e * .36, 1.06, .26], .013, 'pr'); tubo([e * .27, 1.045, .28], [e * .39, 1.065, .25], .019, 'pr'); tubo([e * .08, .36, -.02], [e * .24, .36, -.02], .014, 'al'); bloco('ac', .02, .17, .34, e * .115, .66, .22, -.35); bloco('br', .018, .15, .26, e * .10, .72, -.42, .22); }
    tubo([0, .40, -.12], [0, .66, -.26], .035, 'am'); /* tanque, banco, para-lamas e placa */ bola('ac', .125, .105, .22, 0, .84, .16, .30); bloco('pr', .15, .075, .56, 0, .865, -.26, .05); bola('pr', .075, .045, .10, 0, .885, -.02); bloco('br', .13, .022, .46, 0, .86, -.66, .30); bloco('ac', .12, .022, .50, 0, .80, .80, .16); bloco('br', .17, .20, .03, 0, .98, .47, -.28); /* escape */ tubo([.10, .62, .10], [.13, .44, .20], .022, 'al'); tubo([.13, .44, .20], [.14, .52, -.20], .024, 'al'); tubo([.14, .52, -.20], [.14, .74, -.58], .045, 'pr', .05);
    for (const r of ['r0', 'r1']) { const gy = new M4().makeRotationY(PI / 2); poe(r, 'pr', new T.TorusGeometry(MT.r - .062, .062, 9, 26), gy); for (let i = 0; i < 26; i++) for (const e of [-.032, .032]) poe(r, 'pr', new T.BoxGeometry(.036, .022, .034), new M4().makeTranslation(e, MT.r - .004, 0).premultiply(new M4().makeRotationX((i + (e > 0 ? .5 : 0)) * PI / 13))); poe(r, 'am', new T.TorusGeometry(MT.r - .12, .016, 6, 24), gy); poe(r, 'al', new T.CylinderGeometry(.045, .045, .15, 10), new M4().makeRotationZ(PI / 2)); poe(r, 'al', new T.CylinderGeometry(.11, .11, .006, 18), new M4().makeRotationZ(PI / 2).premultiply(new M4().makeTranslation(-.075, 0, 0))); for (let i = 0; i < 9; i++) poe(r, 'al', new T.CylinderGeometry(.004, .004, (MT.r - .11) * 2, 4), new M4().makeRotationX(i * PI / 9)); } return l;
  }
  function minhaMoto() {
    if (!C.moto) { const t = {}, l = pecasMoto(); for (const k in MT.CORES) t[k] = cor(MT.CORES[k]); C.moto = {}; for (const p of ['q', 'r0', 'r1']) C.moto[p] = junta(l.filter(x => x[0] === p), t); C.motoM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .30 }); }
    const m = [], G = new T.Group(), q = new T.Group(), rodas = [MT.RT, MT.RF].map(r => { const w = new T.Group(); w.position.set(...r); q.add(w); return w; }), g = { q, r0: rodas[0], r1: rodas[1] }; G.add(q); for (const p in C.moto) { const k = new T.Mesh(C.moto[p], C.motoM); k.castShadow = true; g[p].add(k); m.push(k); } G.q = q; G.rodas = rodas; G.ped = new T.Group(); q.add(G.ped); G.visible = false; G.malhas = m; G.mat = C.motoM; G.moto = true; return G;
  }
  function montar(faz) { const G = new T.Group(), q = new T.Group(), rodas = [RT, RF].map(r => { const w = new T.Group(); w.position.set(...r); q.add(w); return w; }), ped = new T.Group(); ped.position.set(...MV); q.add(ped); G.add(q); faz({ q, r0: rodas[0], r1: rodas[1], ped }); G.q = q; G.rodas = rodas; G.ped = ped; G.visible = false; return G; }
  const B = window.Bicicleta, C = B.feito ||= {}; /* as geometrias são feitas uma vez e servem a todas */
  /* com os materiais de quem chama: { ac, pr, al } */
  function modelo(mats) {
    if (!C.sep) { const s = new Map(); for (const p of pecas()) { const k = p[0] + p[1] + p[2]; if (!s.has(k)) s.set(k, { parte: p[0], m: p[1], s: p[2], l: [] }); s.get(k).l.push(p); } C.sep = [...s.values()].map(({ parte, m, s, l }) => ({ parte, m, s, g: junta(l) })); }
    return montar(g => { for (const { parte, m, s, g: ge } of C.sep) { const k = new T.Mesh(ge.clone(), mats[m]); k.castShadow = s; g[parte].add(k); } });
  }
  /* a de quem comprou: quatro malhas e um material só */
  function minha(moto) {
    if (moto) return minhaMoto();
    if (!C.uni) { const t = { ac: cor(CORES.ac), pr: cor(CORES.pr), al: cor(CORES.al) }, l = pecas(); C.uni = {}; for (const p of ['q', 'r0', 'r1', 'ped']) C.uni[p] = junta(l.filter(x => x[0] === p), t); C.mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .38 }); }
    const m = []; const G = montar(g => { for (const p in C.uni) { const k = new T.Mesh(C.uni[p], C.mat); k.castShadow = true; g[p].add(k); m.push(k); } }); G.malhas = m; G.mat = C.mat; return G;
  }
  /* solta no mundo depois de uma batida: voa, bate no chão, deita de lado e some. longe: z a partir do qual ninguém mais a vê */
  function tomba(b, dt, longe, { fis, som, burst, rnd }) {
    const c = b.cai, p = b.position; c.t += dt; c.v.y -= 22 * dt; p.x += c.v.x * dt; p.y += c.v.y * dt; p.z += c.v.z * dt; const f = fis.floor(p.x, p.y + 1, p.z); if (f > -900 && p.y < f + .1) { p.y = f + .1; if (c.v.y < -3) { som.toca('metal', .5, rnd(.6, 1)); burst(p.x, p.y + .1, p.z, 8, 0xffc070, 3, .05, 1); } c.v.y = Math.abs(c.v.y) * .3; c.v.x *= .72; c.v.z *= .72; c.w *= .6; }
    b.rotation.z += clamp((p.y - f < .5 ? PI / 2 : 0) - b.rotation.z, -4 * dt, 4 * dt); b.rotation.y += c.w * dt * .5; if (c.t > 6 || p.z > longe) { b.cai = null; b.visible = false; b.rotation.set(0, 0, 0); }
  }
  /* ---------- presa ao corpo ----------
     Quando a física manda, o giro vem dela (inc: inclinação na curva; pit: nariz para cima; flip: mortal). Numa pose gravada (fantasma, replay, amigo) só há as juntas:
     os dois pés estão nos pedais e as duas mãos no guidão, e daí saem o lugar, a inclinação e a volta do pedivela, sem gravar nem transmitir nada a mais */
  const qa = new T.Quaternion(), qb = new T.Quaternion(), va = new V3(), vb = new V3(), vc = new V3(), PES = new V3(0, .40, -.03), MAOS = [.628, .235], F0 = Math.atan2(MAOS[1], MAOS[0]), GIRO = .80, PESM = new V3(0, .46, -.07), F0M = Math.atan2(.255, .648); /* o mesmo, com as medidas da moto */
  /* empinar gira em volta de onde a roda de trás toca o chão; o giro 360 vai no corpo inteiro (corredor.js), não aqui */
  const TRAS = new V3(0, RT[1], RT[2]); function ergue(b, Q, P) { const a = (b.em || 0) * .95; if (a < .002) return; vb.copy(TRAS).applyQuaternion(Q); Q.multiply(qb.setFromAxisAngle(EX, -a)); va.copy(TRAS).applyQuaternion(Q); P.add(vb).sub(va); }
  function giro(b, flip, gira, Q, P) { Q.setFromAxisAngle(EZ, b.inc).multiply(qa.setFromAxisAngle(EX, -b.pit)); P.set(0, 0, 0); ergue(b, Q, P); if (flip > 0 && gira !== 'esq' && gira !== 'dir') { qa.setFromAxisAngle(EX, flip * 2 * PI * (gira === 'frente' ? 1 : -1)); Q.premultiply(qa); P.set(0, -GIRO, 0).applyQuaternion(qa); P.y += GIRO; } return Q; }
  function poe(G, Q, P, ped, rola, k = 1) { G.visible = true; G.position.copy(P); G.quaternion.copy(Q); G.scale.setScalar(k); for (const r of G.rodas) r.rotation.x += rola / .32; G.ped.rotation.x = ped; }
  let incA = 0; function daPose(G, peL, peR, maoL, maoR, rola) {
    va.addVectors(maoL, maoR).multiplyScalar(.5); vb.addVectors(peL, peR).multiplyScalar(.5); va.sub(vb); const s = va.y < 0 ? -1 : 1, y = Math.hypot(va.x, va.y) * s; if (Math.abs(y) > .18) incA = clamp(Math.atan2(-va.x * s, va.y * s), -.8, .8);
    qb.setFromAxisAngle(EZ, incA).multiply(qa.setFromAxisAngle(EX, Math.atan2(va.z, y) - (G.moto ? F0M : F0))); vc.copy(G.moto ? PESM : PES).applyQuaternion(qb); vb.sub(vc); va.subVectors(peL, peR).applyQuaternion(qa.copy(qb).conjugate()); poe(G, qb, vb, G.moto ? 0 : Math.atan2(va.z, va.y), rola);
  }
  /* pose gravada de uma manobra em que as mãos ou os pés estão fora: sobra um par no lugar dele. A inclinação de lado sai das mãos; a da frente, da direção do voo (sobe: metros subidos por metro andado) */
  const MAOJ = new V3(0, 1.028, .205), MAOJM = new V3(0, 1.108, .185); let pitA = 0; function daManobra(G, peL, peR, maoL, maoR, semMaos, sobe, rola) {
    if (sobe !== null) pitA += (Math.atan(clamp(sobe, -.55, .7) * .75) - pitA) * .25; if (!semMaos) incA = clamp(Math.atan2(maoL.y - maoR.y, Math.max(.1, maoL.x - maoR.x)), -.8, .8); else incA *= .9;
    qb.setFromAxisAngle(EZ, incA).multiply(qa.setFromAxisAngle(EX, -pitA)); if (semMaos) { vb.addVectors(peL, peR).multiplyScalar(.5); vc.copy(G.moto ? PESM : PES); } else { vb.addVectors(maoL, maoR).multiplyScalar(.5); vc.copy(G.moto ? MAOJM : MAOJ); } vb.sub(vc.applyQuaternion(qb)); poe(G, qb, vb, G.moto ? 0 : PI / 2, rola);
  }
  /* molas do kit de amortecimento: duas atrás e duas na frente; quem desenha encolhe cada uma junto com a suspensão */
  function molas(moto) {
    if (!C.mola) { class He extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = t * PI * 12; return o.set(Math.cos(a) * .042, (t - .5) * .25, Math.sin(a) * .042); } } C.mola = new T.TubeGeometry(new He(), 72, .011, 5); C.molaM = new T.MeshStandardMaterial({ color: new T.Color('#ff7a1a').convertSRGBToLinear(), roughness: .35, metalness: .45 }); }
    const G = new T.Group(); for (const [x, y, z, r] of moto ? [[.11, .56, -.40, .42], [-.11, .56, -.40, .42], [.115, .60, .62, -.42], [-.115, .60, .62, -.42]] : [[.05, .56, -.30, .55], [-.05, .56, -.30, .55], [.07, .56, .50, -.30], [-.07, .56, .50, -.30]]) { const k = new T.Mesh(C.mola, C.molaM); k.position.set(x, y, z); k.rotation.x = r; k.castShadow = true; G.add(k); } return G;
  }
  return { molas, modelo, minha, tomba, giro, poe, daPose, daManobra };
};
