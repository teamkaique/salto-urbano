/* Câmera: segue, antecipa, enquadra o pouso, abre o campo de visão com a velocidade e nunca atravessa paredes.
   g traz o que ela precisa do jogo (corredor, ajustes, modo); o estado dela fica em C. */
window.CameraJogo = function (T, camera, g) {
  const { P, hero, RUN, rnd, calmo } = g, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mira = new T.Vector3();
  const C = { yaw: 0, pitch: .2, dist: 4.1, last: -10, shake: 0, espia: 0, soco(dx, dz, f) { if (calmo || !g.cfg.tremor) return; tranco.vx += dx * f * 3.2; tranco.vz += dz * f * 3.2; tranco.vf -= f * 26; } }, tranco = { x: 0, z: 0, f: 0, vx: 0, vz: 0, vf: 0 }; // a imagem acompanha a pancada e volta
  const foco = new T.Vector3(), alvoC = new T.Vector3(), ant = new T.Vector3(), headP = new T.Vector3(); let camD = 5, headY = 1.6, fpUp = 0, tilt = 0, extraP = 0, yawO = 0, yawV = 0, av_ = 0, tapa = 1;
  /* maior distância livre a partir do foco, com folga de um raio de 22 cm */
  /* viga, duto ou placa por onde ele acabou de passar por baixo: em corrida a câmera sobe e passa por cima em vez de colar nas costas dele */
  let sob = 0, sobS = 0; const fresta = b => P.hs > 5 && Math.min(b.maxx - b.minx, b.maxz - b.minz) < 2.4 && b.miny > P.p.y + .5 && b.maxy < P.p.y + 3.1;
  function livre(o, dx, dy, dz, max) { let m = max; const q = .22; for (let c = -8; c <= 8; c += 8) for (const b of g.perto(o.z + c)) { if (b.vaz) continue; /* grade vazada: a lente enxerga através */ let t0 = 0, t1 = m; for (const [k, d] of [['x', dx], ['y', dy], ['z', dz]]) { const lo = b['min' + k] - q - o[k], hi = (k === 'y' && b.sl ? Math.max(b.sl.a, b.sl.b) : b['max' + k]) + q - o[k]; if (Math.abs(d) < 1e-5) { if (lo > 0 || hi < 0) { t0 = 1e9; break; } continue; } let u = lo / d, w = hi / d; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); } if (t0 < t1 && t0 > .02) { if (fresta(b)) sob = 1; else m = Math.min(m, t0); } } return Math.max(.8, m); }
  function camMorte(dt) { // segue o corpo de longe, um pouco de cima
    const c = hero.solto; if (!c) return; const k = 1 - Math.exp(-dt * 6); foco.x += (c.x - foco.x) * k; foco.y += (Math.max(c.y + .3, P.p.y - 3) - foco.y) * k; foco.z += (c.z - foco.z) * k; C.yaw += dt * .28; const pt = .42, cp = Math.cos(pt), dx = Math.sin(C.yaw) * cp, dz = Math.cos(C.yaw) * cp, m = livre({ x: foco.x, y: foco.y, z: foco.z }, dx, Math.sin(pt), dz, 4.4); camD += (m - camD) * (m < camD ? 1 : k); camera.position.lerp(alvoC.set(foco.x + dx * camD, foco.y + Math.sin(pt) * camD, foco.z + dz * camD), g.fp ? 1 : k * 1.6 > 1 ? 1 : k * 1.6); camera.lookAt(foco);
  }
  function updCamera(dt, snap) {
    const p = P.p, hs = P.st === 'cabo' || P.st === 'barra' ? P.hs : Math.hypot(P.v.x, P.v.z), k = (r) => snap ? 1 : 1 - Math.exp(-dt * r), retrato = camera.aspect < 1, noAr = P.st === 'ar' || P.st === 'queda' || P.st === 'lance', sobeP = P.st === 'agarra' || P.st === 'escala' || P.st === 'sobe', zn = !snap && g.zona, lt = g.luta;
    if (g.av && !snap && g.mode === 'play' && (zn || lt)) { // na aventura a câmera nunca disputa com a mão da pessoa: na luta só gira se o adversário saiu do quadro; no parkour, só com a pessoa indo em frente
      const yw = lt ? Math.atan2(p.x - lt.pos().x, p.z - lt.pos().z) : zn.yaw, d = Math.atan2(Math.sin(yw - C.yaw), Math.cos(yw - C.yaw)), quieto = g.clock - C.last; if (lt) { const l = Math.hypot(lt.pos().x - p.x, lt.pos().z - p.z), lim = l > 3.2 ? 1.0 : 2.1; if (quieto > 1.5 && Math.abs(d) > lim) C.yaw += Math.sign(d) * Math.min((Math.abs(d) - lim) * 1.2, .9) * dt; } else if (quieto > 2.2 && Math.abs(g.lado) < .4 && g.frente > -.3) C.yaw += d * k(1.5); if (quieto > 2.2) C.pitch += ((lt ? .26 : zn.pitch) - C.pitch) * k(1.2); yawV = 0;
    } else
    if (!snap && g.clock - C.last > (g.av ? 1.8 : 1.1) && g.mode === 'play' && !(g.av && Math.abs(g.lado) > .5 && g.frente < .3)) { // acompanha a corrida e se adianta nas curvas
      if (hs > 2.5 && (P.st === 'chao' || P.st === 'parede' || P.st === 'desliza' || P.st === 'cabo' || noAr && P.ticT <= 0)) { const lado = clamp(g.lado, -1, 1); let q = P.st === 'cabo' ? P.face + Math.PI : Math.atan2(-P.v.x, -P.v.z), d = Math.atan2(Math.sin(q - C.yaw), Math.cos(q - C.yaw)); if (Math.abs(d) < 2.3) yawV += ((d * 1.9 * g.cfg.segue * (!g.av && Math.abs(lado) > .5 && g.frente < .35 ? .42 : 1) - lado * .55 * (g.frente > .5 ? 0 : 1)) - yawV) * k(6); else yawV *= .9; } else if (sobeP) { const q = P.face + Math.PI, d = Math.atan2(Math.sin(q - C.yaw), Math.cos(q - C.yaw)); yawV += ((Math.abs(d) < 1.7 ? d * 1.6 : 0) - yawV) * k(6); } else yawV *= 1 - k(6); C.yaw += yawV * dt; }
    else yawV = 0;
    const paredeLado = P.st === 'parede' ? (P.sd.ax === 'x' ? P.sd.s * Math.cos(C.yaw) : -P.sd.s * Math.sin(C.yaw)) : 0;
    if (g.fp && g.mode !== 'menu') { // primeira pessoa
      hero.B.head.getWorldPosition(headP); headY += (headP.y + .07 - p.y - headY) * k(14); fpUp += ((P.st === 'agarra' ? .5 : P.st === 'sobe' ? .4 : P.st === 'escala' ? .5 * Math.max(0, 1 - P.sd.t * 2.6) : 0) - fpUp) * k(9);
      const pt = C.pitch - fpUp, cp = Math.cos(pt), lx = -Math.sin(C.yaw), lz = -Math.cos(C.yaw), lean = P.st === 'chao' ? .13 : .10; camera.position.set(p.x + (headP.x - p.x) * .5 + lx * lean, p.y + headY, p.z + (headP.z - p.z) * .5 + lz * lean); if (!g.cfg.tremor) C.shake = 0; if (C.shake > 0) { camera.position.y += rnd(-1, 1) * C.shake * .06; C.shake -= dt; }
      ant.set(camera.position.x + lx * cp, camera.position.y - Math.sin(pt), camera.position.z + lz * cp); camera.lookAt(ant);
      const tl = (calmo || !g.cfg.tremor) ? 0 : P.st === 'parede' ? paredeLado * .17 : P.st === 'rola' ? Math.sin(clamp(P.stT / P.sd.T, 0, 1) * Math.PI) * .35 : P.st === 'vault' ? .09 * Math.sin(P.sd.t * 3.14) : P.st === 'desliza' ? .07 : Math.sin(P.phase * Math.PI * 2) * .006 * Math.min(1, hs / RUN); tilt += (tl - tilt) * k(10); camera.rotateZ(tilt);
      fov(78 + (retrato ? 10 : 0) + (P.boostT > 0 ? 9 : 0) + Math.min(7, hs * .6), k(5)); g.after(dt); return;
    }
    // foco: segue de perto no plano, com folga na vertical para o salto não sacudir a imagem
    alvoC.set(p.x + P.v.x * .09, p.y + (P.h < 1 ? 1.05 : 1.4) + (sobeP ? .5 : 0), p.z + P.v.z * .09); if (lt) { const q = lt.pos(), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), m = Math.min(1.0, l * .3) / (l || 1); alvoC.x += dx * m; alvoC.z += dz * m; }
    { const r = g.av ? lt || P.st === 'luta' ? 8 : 13 : 15; foco.x += (alvoC.x - foco.x) * k(r); foco.z += (alvoC.z - foco.z) * k(r); } foco.y += (alvoC.y - foco.y) * k(noAr ? (P.v.y > 0 ? 6 : 11) : 11);
    // na queda olha mais para baixo (ponto de pouso); na escalada olha para cima e recua
    const ex = noAr && P.v.y < 0 ? Math.min(.34, -P.v.y / 42) : noAr ? .07 : g.beira ? .20 : sobeP ? -.16 : P.st === 'desliza' ? -.05 : 0; extraP += (ex - extraP) * k(ex > extraP ? 4.5 : 3);
    sobS += (sob - sobS) * k(sob ? 14 : 3); sob = 0; const pt = clamp(C.pitch + extraP + sobS * .2, -.3, 1.2), cp = Math.cos(pt), dy = Math.sin(pt); const YE = C.yaw + (g.mode === 'play' ? C.espia : 0); let dx = Math.sin(YE + yawO) * cp, dz = Math.cos(YE + yawO) * cp;
    const quer = (C.dist * g.cfg.dist) + (retrato ? 1.1 : 0) + clamp((hs - 5) / 6, 0, 1.2) * (g.av ? .4 : .9) + (P.boostT > 0 ? .6 : 0) + (sobeP ? 1.1 : 0) + (noAr ? .4 : 0) + (av_ += ((g.av && g.mode === 'play' ? (g.mega !== null ? .3 + g.mega * 1.2 : -.6) + (zn && zn.dist || 0) * .8 + (lt ? .35 : 0) : 0) - av_) * k(1.6)), o = { x: foco.x, y: foco.y, z: foco.z }, aperto = livre(o, Math.sin(C.yaw) * cp, dy, Math.cos(C.yaw) * cp, quer); let ang = 0; // em espaço apertado a câmera abre para o lado; o comando continua na mesma direção
    if (aperto < 2.6 && (noAr || sobeP || P.hs < 6)) { let best = aperto + .8; for (const a of yawO < 0 ? [-.6, -1.05, .6, 1.05] : [.6, 1.05, -.6, -1.05]) { const f = livre(o, Math.sin(C.yaw + a) * cp, dy, Math.cos(C.yaw + a) * cp, quer); if (f > best) { best = f + .5; ang = a; } } }
    yawO += (ang - yawO) * k(ang ? 5 : 2.5); dx = Math.sin(YE + yawO) * cp; dz = Math.cos(YE + yawO) * cp; const max = livre(o, dx, dy, dz, quer); camD += (max - camD) * k(max < camD ? 26 : 3.2); if (camD > max + .5) camD = max + .5;
    const des = -paredeLado * .7; camera.position.set(foco.x + dx * camD + Math.cos(C.yaw) * des * .6, foco.y + dy * camD, foco.z + dz * camD - Math.sin(C.yaw) * des * .6);
    { // nada entre a lente e a pessoa: se uma quina tapa o corpo, a câmera passa para a frente dela
      const o2 = { x: p.x, y: p.y + Math.min(1.35, P.h || 1.35), z: p.z }, ex = camera.position.x - o2.x, ey = camera.position.y - o2.y, ez = camera.position.z - o2.z, l = Math.hypot(ex, ey, ez) || 1, m = livre(o2, ex / l, ey / l, ez / l, l), q = m < l - .03 ? m / l : 1; tapa += (q - tapa) * k(q < tapa ? 22 : 4); if (tapa < .995) camera.position.set(o2.x + ex * tapa, o2.y + ey * tapa, o2.z + ez * tapa); }
    { const q = tranco, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { for (const a of ['x', 'z', 'f']) { q['v' + a] = (q['v' + a] - q[a] * 420 * h) * Math.exp(-20 * h); q[a] += q['v' + a] * h; } } camera.position.x += q.x; camera.position.z += q.z; }
    if (!g.cfg.tremor) C.shake = 0; if (C.shake > 0) { camera.position.x += rnd(-1, 1) * C.shake * .1; camera.position.y += rnd(-1, 1) * C.shake * .1; C.shake -= dt; }
    { // perto do pouso o olhar desce um pouco na direção de onde o pé vai cair
    const q = g.alvo, w = q && noAr && P.v.y < 2 ? clamp(1 - Math.hypot(q.x - p.x, q.z - p.z) / 14, 0, 1) * .16 : 0; mira.x += ((w ? (q.x - foco.x) * w : 0) - mira.x) * k(4); mira.y += ((w ? (q.y - foco.y) * w : 0) - mira.y) * k(4); mira.z += ((w ? (q.z - foco.z) * w : 0) - mira.z) * k(4);
  }
  ant.set(foco.x - dx * 2 + mira.x, foco.y + .25 - dy * 2 + mira.y, foco.z - dz * 2 + mira.z); camera.lookAt(ant); const tl = (calmo || !g.cfg.tremor) ? 0 : paredeLado * .09 + clamp(yawV * .02, -.03, .03); tilt += (tl - tilt) * k(7); camera.rotateZ(tilt);
    fov((retrato ? 72 + (g.mega || 0) * 5 : g.av && g.mode === 'play' ? g.mega !== null ? 57 + g.mega * 9 : 53 : 58) + (P.boostT > 0 ? 7 : 0) + clamp((hs - 4) * 1.3, 0, g.av ? 4 : 8), k(4)); g.after(dt);
  }
  function fov(f, k) { base_ += (f + g.cfg.fov - base_) * k; camera.fov = base_ + tranco.f; camera.updateProjectionMatrix(); } let base_ = camera.fov;
  /* dx, dy já vêm em radianos; a sensibilidade e a inversão são do jogador */
  function girar(dx, dy) { const s = g.cfg.sens; C.yaw -= dx * s; C.pitch = clamp(C.pitch + dy * s * (g.cfg.invY ? -1 : 1), g.fp ? -1.2 : -.25, g.fp ? 1.3 : 1.1); C.last = g.clock; }
  return Object.assign(C, { atualizar: updCamera, morte: camMorte, girar, livre });
};
