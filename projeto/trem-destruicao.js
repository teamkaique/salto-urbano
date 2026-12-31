/* Trem Fora de Controle: destruição e velocidade que não mexem nas regras. O que está aqui é desenho: a hora e o lugar de cada coisa vêm do relógio da corrida
   (trem-regras.js), então é igual em todo aparelho. A caixa que se pula ou por baixo da qual se desliza é a de sempre; o que muda é que agora se vê a peça cair. */
window.Trem.Destruicao = function (T, k) {
  const { grupo, guarda, Junta, instancia, bx, cl, CN, MT, mLamp, faiscas, fumaca, voa, explosao, labareda, relampago, som, cam, calmo, low, V, rn } = k, PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const tomba = u => { u = clamp(u, 0, 1); return u * u * (1 + .6 * u) / 1.6; }, quica = (t, a, v = 5) => t > 0 ? a * Math.exp(-t * v) * Math.abs(Math.sin(t * 11)) : 0;
  const POE = [.55, .48, .4, .45], junta = f => { const J = Junta(); f(J); const o = new T.Group(); o.add(...instancia(J.malhas()).children); return o; };

  /* ---------- guindaste de obra: em pé ao lado da linha, dobra na base e cai atravessado em cima dos trens ----------
     a lança fica exatamente onde está a caixa de colisão (e.xa a e.xb, e.y0 a e.y1); a ponta quebra na batida e explode */
  function guindaste(e, G) {
    const xb = 13.4, h = e.y1 - e.y0, y = (e.y0 + e.y1) / 2, comp = xb - (e.xa - .7), alto = 13, TB = chegada(e) - 1.35, D1 = 2.5, T0 = TB - D1; /* comp: o pedaço que fica atravessado; alto: a ponta, que quebra. TB: a queda termina 1,35 s antes de o trem chegar lá */
    const viga = junta(J => { J.put('trListra', bx(comp, h, e.dz, 1), -comp / 2, 0, 0); CN.trelica(J, 'tAmar', -comp, 0, -h / 2 - .02, h + .04, 0, e.dz + .5, 1.2); J.put('trAco', bx(1.6, 2.2, 2.2), .6, 0, 0); for (let i = 0; i < 4; i++) J.put('trFio', bx(.05, 5 + i, .05), -2 - i * 3.4, 2.4, i % 2 ? .5 : -.5, { rz: (i - 1.5) * .3, rx: .2, cast: false }); });
    const ponta = junta(J => { CN.trelica(J, 'tAmar', -alto, 0, -.7, 1.4, 0, 1.4, 1.5); J.put('tBranco', bx(2.2, 2.2, 2.2), -alto + 2, -1.4, 0); J.put('tVid', bx(1.4, .1, 1.8), -alto + 2, -2.52, 0, { cast: false }); });
    /* braço de cima, com contrapeso e uma carga pendurada: em pé ele cruza a rua inteira, e é o que se vê de longe */
    const braco = junta(J => { CN.trelica(J, 'tAmar', -17, 6, 0, 1.3, 0, 1.3, 1.6); J.put('trConc', bx(2.6, 2, 1.8), 5.4, -1, 0); J.put('trAco', bx(.3, 4, .3), 0, 2.6, 0); J.put('trFio', bx(17, .06, .06), -8, 3, 0, { rz: .22, cast: false }); J.put('trFio', bx(6.6, .06, .06), 3, 3, 0, { rz: -.62, cast: false }); for (const x of [-12.6, -11.4]) J.put('trFio', bx(.05, 5, .05), x, -2.5, 0, { cast: false }); J.put('tC1', bx(6, 2.5, 2.4), -12, -6.2, 0); });
    const base = junta(J => { J.put('trConc', bx(5, 1.2, 5), 0, .6, 0); for (let i = 0; i < 6; i++) J.put('tFerr', bx(.12, 1.6, .12), -1 + (i % 3), 1.7, i < 3 ? -1 : 1, { rz: (i - 2.5) * .22, cast: false }); });
    base.position.set(xb + 1.2, 0, 0); viga.add(ponta); ponta.position.x = -comp; G.add(viga, base, braco); const pisca = (pai, x, yy, t2) => { const s = new T.Sprite(mLamp); s.position.set(x, yy, 0); s.scale.set(t2, t2, 1); pai.add(s); return s; }, lamps = [e.xa, (e.xa + e.xb) / 2, e.xb].map(x => pisca(G, x, e.y1 + .3, 1.6)), alerta = [pisca(braco, -17, 1.9, 4), pisca(braco, 0, 5, 4), pisca(braco, 6, 1.9, 4)]; let ant = -1;
    return (t, z, dt) => {
      const u = tomba((t - T0) / D1), q = t - TB, a = PI / 2 * (1 - u) - quica(q, .05), treme = t > .3 && t < T0 ? Math.sin(t * 38) * .008 : 0; /* de pé a viga aponta para cima: gira em torno da base, que se arranca do chão */
      viga.rotation.z = -(a + treme); viga.position.set(xb, y * sm(.45, 1, u) + (q < 0 ? .6 * (1 - u) : 0), 0); const L = comp + alto, cx = viga.position.x - Math.cos(a) * L, cy = viga.position.y + Math.sin(a) * L;
      ponta.visible = q < .9; ponta.rotation.z = q > 0 ? -.5 * q - 1.1 * q * q : 0; ponta.position.y = q > 0 ? .8 * Math.sin(Math.min(1, q) * PI) - 6 * q * q : 0; braco.visible = q < .12; braco.position.set(cx, cy, 0); braco.rotation.z = .12 * u + treme * 3; const on = (t * 2.4) % 1 < .55; for (const s of lamps) s.visible = q > 0 && on; for (const s of alerta) s.visible = on;
      const bate = m => ant < m && t >= m && t - m < .3; if (ant < 0 && t < 1) som.toca && som.toca('range', .8, .5, 0, 900); if (bate(T0)) { som.toca && som.toca('range', 1, .32, 0, 800); som.estrondo && som.estrondo(.4, 2.2, 160); } if (t > T0 && t < T0 + 1.2 && rn() < dt * 26) fumaca(xb + 1, 1, z, 1, 3.4, POE); if (u > .55 && q < 0 && rn() < dt * 30) faiscas(rn(-6, 9), 9.4, z, 3, 1.4); if (bate(TB - .55)) relampago(3, 9.4, z, 9);
      if (bate(TB)) { explosao(e.xa - 6, 5, z, 1.7); for (let i = 0; i < 7; i++) { const x = e.xa + (e.xb - e.xa) * i / 6; faiscas(x, y, z, 7, 1.8); } for (let i = 0; i < 14; i++) voa(rn(e.xa - 8, e.xb), y + .5, z + rn(-2, 2), 1.4); fumaca(-6, 4, z, low ? 6 : 12, 5, POE); if (!calmo) cam.shake = Math.max(cam.shake, .7); som.toca && som.toca('metal', .9, .32, 0, 1400); som.toca && som.toca('chapa', .8, .4, .06, 1200); }
      if (q > 0) { if (rn() < dt * 34) faiscas(rn(e.xa, e.xb), e.y0, z, 2, 1.3); if (rn() < dt * 14) labareda(-5.5, 4.5, z, 1, 3); if (rn() < dt * 10) labareda(xb - 1.5, 1.5, z, 1, 2.6); if (rn() < dt * 5) { relampago(rn(-6, 6), 9, z, 5); faiscas(rn(-6, 6), 8.6, z, 4, 1); } } ant = t;
    };
  }
  /* ---------- pórtico da rede que despenca: solta de um lado, balança pendurado e cai em cima do trem ---------- */
  function rede(o, e) {
    let ant = -1; const filhos = o.children.slice(), P = new T.Group(); for (const f of filhos) P.add(f); o.add(P); const xe = e.xb + 1, H = 5.6, T1 = 1.1, T2 = 2.5;
    return (t, z, dt) => { const a = tomba((t - .3) / (T1 - .3)), b = tomba((t - T1) / (T2 - T1)); P.rotation.z = .42 * a * (1 - b) + quica(t - T2, .06); P.position.set(xe * (1 - Math.cos(P.rotation.z)), H * (1 - b) - Math.sin(P.rotation.z) * 0 + quica(t - T2, .25), 0); if (t < T2 && rn() < dt * 40) { faiscas(rn(e.xa, e.xb), 9.4 - 4 * b, z, 3, 1.2); relampago((e.xa + e.xb) / 2, 9.4, z, 6); } if (ant < T2 && t >= T2 && t - T2 < .3) { for (let i = 0; i < 6; i++) faiscas(e.xa + i, e.y0, z, 6, 1.7); for (let i = 0; i < 7; i++) voa(rn(e.xa, e.xb), 5, z, 1.2); relampago(-4, 6, z, 10); som.estrondo && som.estrondo(.6, 1.6, 260); som.toca && som.toca('metal', .8, .4, 0, 1500); if (!calmo) cam.shake = Math.max(cam.shake, .45); } ant = t; };
  }

  /* ---------- viaduto: o caminhão que passa em cima perde a direção, arranca a mureta, cai no trem da direita e explode ---------- */
  const chegada = e => e.lead * k.K / (V + 8.4); /* quando o trem alcança o que vem de frente, em segundos desde o disparo */
  function caminhao(cam2, e) {
    const TC = chegada(e), TQ = TC - 1.75, TE = TQ + .55, yT = e.y1, yB = 5.9; let ant = -1; cam2.rotation.order = 'YXZ'; const po = new T.Vector3();
    return (t, z, dt) => {
      const bate = m => ant < m && t >= m && t - m < .3; let x, y, zz, ry = PI / 2, rx = 0, rz = 0;
      if (t < TQ) { const u = t / TQ, v = sm(TQ - .7, TQ, t); x = -22 + 28.5 * u; y = yT; zz = 1.6 + 1.9 * v; ry = PI / 2 - .55 * v; rz = Math.sin(t * 9) * .03 * v; }
      else { const q = t - TQ, q1 = Math.min(q, TE - TQ), q2 = Math.max(0, t - TE); x = 6.5 + q1 * 5 + (1 - Math.exp(-q2 * 1.6)) * 4.6; zz = 3.5 + q1 * 7 + q2 * 2.4 * Math.exp(-q2); y = q2 <= 0 ? yT + .6 * q1 - (yT - yB + .33) * (q1 / (TE - TQ)) ** 2 : Math.max(.9, yB + 3.4 * q2 - 9 * q2 * q2); ry = PI / 2 - .55 - q * .7; rx = q1 * 1.3 + q2 * 1.6 * Math.exp(-q2 * .7); rz = q1 * .8 + (1 - Math.exp(-q2 * 1.7)) * 3.1; }
      cam2.position.set(x, y, zz); cam2.rotation.set(rx, ry, rz); po.set(x, y + 1, z + zz);
      if (bate(TQ - .7)) som.corneta ? som.corneta(.9, .3, 1) : 0; if (bate(TQ)) { for (let i = 0; i < 8; i++) voa(6 + rn(-1.5, 1.5), yT + .6, z + 3.4, 1.1); faiscas(6.5, yT + .3, z + 3.5, 16, 1.6); fumaca(6.5, yT, z + 3.5, 3, 3, POE); som.toca && som.toca('chapa', .8, .5, 0, 1500); }
      if (bate(TE)) { explosao(po.x, po.y, po.z, 1.5); fumaca(po.x, po.y, po.z, low ? 3 : 6, 4); for (let i = 0; i < 8; i++) voa(po.x + rn(-1, 1), po.y, po.z + rn(-3, 3), 1.5); }
      if (t > TE) { if (rn() < dt * 40) labareda(po.x, po.y, po.z, 1, 3); if (rn() < dt * 14) fumaca(po.x, po.y + 1, po.z, 1, 3); if (rn() < dt * 22) faiscas(po.x, Math.max(.4, po.y - 1), po.z, 3, 1.4); } ant = t; };
  }
  /* ---------- passarela que cede: a ponta da direita se parte no pilar e desaba, dobrada na outra margem ---------- */
  function passarela(G, e) {
    const x0 = e.xb + .5, x1 = 15.2, L = x1 - x0, h = e.y1 - e.y0, TC = chegada(e), TQ = TC - 1.7, D1 = .95; let ant = -1;
    const lage = junta(J => { J.put('trConc', bx(L, h, e.dz, 4), -L / 2, 0, 0); J.put('trListra', bx(L, .7, .12, 1), -L / 2, -h / 2 + .38, e.dz / 2 + .03, { cast: false }); for (const zz of [-e.dz / 2 + .2, e.dz / 2 - .2]) { J.put('trConc', bx(L, .9, .3), -L / 2, h / 2 + .45, zz); } for (let i = 0; i < 9; i++) J.put('tFerr', bx(rn(.6, 1.5), .07, .07), -L - .4, rn(-h / 2, h / 2), rn(-e.dz / 2, e.dz / 2), { rz: rn(-.5, .5), ry: rn(-.5, .5), cast: false }); });
    const carro = junta(J => CN.carro(J, 0, 0, '#e8e6e0')); carro.rotation.order = 'YXZ'; const mar = junta(J => J.put('trConc', bx(1.8, e.y1, e.dz, 3), 0, e.y1 / 2, 0)); mar.position.x = x1 + .9; G.add(lage, carro, mar);
    return (t, z, dt) => {
      const q = t - TQ, u = tomba(q / D1), a = q > 0 ? 1.28 * u - quica(q - D1, .08) : t > TQ - .8 ? (t - TQ + .8) * .035 + Math.sin(t * 60) * .004 : 0; lage.position.set(x1, (e.y0 + e.y1) / 2, 0); lage.rotation.z = a;
      const s = clamp(q, 0, 1.3), xc = q < 0 ? 12.5 - clamp(TQ - t, 0, 2) * 6 + 0 : 12.5; carro.position.set(xc - s * 1.2, q > 0 ? Math.max(.4, e.y1 - 5.4 * s * s) : e.y1, 1 + s * 3); carro.rotation.set(s * 1.1, PI / 2, -s * 2.4);
      const bate = m => ant < m && t >= m && t - m < .3; if (bate(TQ - .8)) { som.toca && som.toca('range', .9, .4, 0, 900); fumaca(x0, e.y0, z, 3, 2, POE); }
      if (bate(TQ)) { explosao(x0 + .5, e.y0, z, 1.0); for (let i = 0; i < 10; i++) voa(x0 + rn(0, 3), e.y0 + rn(0, 1.5), z + rn(-3, 3), 1.1); fumaca(x0 + 1, e.y0, z, low ? 3 : 7, 4, POE); }
      if (bate(TQ + D1)) { fumaca(x1 - 2, 1, z, low ? 6 : 12, 5, POE); for (let i = 0; i < 10; i++) voa(x1 - 3 + rn(-1, 1), 1, z + rn(-3, 3), 1.2); som.estrondo && som.estrondo(.9, 2.4, 300); if (!calmo) cam.shake = Math.max(cam.shake, .55); }
      if (q > 0 && q < 2.4 && rn() < dt * 26) fumaca(x1 - rn(0, 4), rn(.5, 4), z + rn(-3, 3), 1, 3, POE); if (q > 0 && rn() < dt * 20) faiscas(x0, e.y1 - .5, z + rn(-3, 3), 3, 1.2); ant = t; };
  }

  /* ---------- folha de ipê, papel e poeira: passam voando no ritmo do cenário, perto de quem corre. Um desenho só ---------- */
  const N = low ? 26 : 56, [mt] = MT.acha('tAmar'), g = guarda(new T.PlaneGeometry(.30, .22)); { const n = g.attributes.position.count, a = new Float32Array(n * 3).fill(1); g.setAttribute('color', new T.BufferAttribute(a, 3)); }
  const mL = guarda(new T.MeshLambertMaterial({ side: T.DoubleSide, opacity: .5, emissive: 0x2a2014 })), folhas = new T.InstancedMesh(g, mL, N), F = [], O = new T.Object3D(); folhas.frustumCulled = false; { const c = new T.Color(); for (let i = 0; i < N; i++) { F.push({ x: rn(-9, 9), y: rn(4, 9), z: -rn(10, 90), f: rn(0, 6), w: rn(3, 11), s: rn(.6, 1.5) }); folhas.setColorAt(i, c.set(['#f0b916', '#e8a90e', '#dcd6c4', '#c8792a', '#f3ead2'][i % 5]).convertSRGBToLinear()); } } grupo.add(folhas); void mt;
  function voam(dt, c, p, on) { folhas.visible = on; if (!on) return; for (let i = 0; i < N; i++) { const q = F[i]; q.f += dt * q.w; q.z += V * .82 * dt; q.x += Math.sin(q.f * .5 + i) * dt * 2.2; q.y += Math.cos(q.f * .4 + i * 2) * dt * 1.4; if (q.z > c.z + 3) { q.z = c.z - rn(40, 105); q.x = c.x + rn(-8, 8); q.y = p.y + rn(-.6, 4.2); if (Math.abs(q.x - c.x) < 1 && Math.abs(q.y - c.y) < .9) q.x += 2; } O.position.set(q.x, q.y, q.z); O.rotation.set(q.f, q.f * .7, i); O.scale.setScalar(q.s); O.updateMatrix(); folhas.setMatrixAt(i, O.matrix); } folhas.instanceMatrix.needsUpdate = true; }
  return { guindaste, rede, caminhao, passarela, voam, soltar() { folhas.dispose(); } };
};
