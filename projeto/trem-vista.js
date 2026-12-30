/* Trem Fora de Controle: o que se vê e se ouve. O mundo passa em volta dos trens a 26 m/s: cidade, zona industrial, túnel e ponte (trem-cidade.js)
   saem em pedaços de 40 m que andam para trás e voltam lá na frente. Aqui também ficam a luz, o borrão, os vagões que balançam, tombam, caem da ponte e amassam na batida,
   as faíscas, a fumaça, o trem da contramão, o vento e a câmera do final. As regras (quando cada coisa acontece) estão em trem-regras.js. */
window.Trem.Frente = function (T, g) {
  const { world, city, L, som, cam, calmo, low, W, P, fis, scene, camera, D } = g, E = L.trem, V = E.V, X = E.X, est = E.est, PI = Math.PI;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, sm = t => (t = clamp(t, 0, 1)) * t * (3 - 2 * t);
  let sem = 29; const rn = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + sem / 2147483647 * (b - a); };
  const RG = window.Trem.Regras({ L, W, P, D }), TL = 40, AHEAD = low ? 440 : 600, BEHIND = 60;
  /* as regras andam junto com cada passo da física (também no teste, que chama a física passo a passo) */
  const passo0 = fis.step; fis.step = function (dt, I) { const r = passo0.call(this, dt, I); RG.passo(dt); return r; };
  const grupo = new T.Group(); world.add(grupo); const descarta = []; const guarda = o => { descarta.push(o); return o; };
  const MT = city.tremMT || (city.tremMT = window.TremMateria(T, city, low)), U = MT.U, M = MT.M, C = MT.C;
  const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const xr = E.ev.estreito ? E.ev.estreito.x : X[1], CN = window.Trem.Cenario(T, { MT, low, X, xr, guarda }), { MOD, Junta, instancia, bx, cl, chao, VALE } = CN;
  /* uma peça avulsa (que voa, gira ou anda sozinha) */
  const peca = (nome, gg, vel = .5) => { const [mt, c] = MT.acha(nome), m = MT.vel(mt, vel), n = gg.attributes.position.count; if (m.vertexColors) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } gg.setAttribute('color', new T.BufferAttribute(a, 3)); } guarda(gg); const q = new T.Mesh(gg, m); q.castShadow = true; q.receiveShadow = true; return q; };
  /* ---------- fila de pedaços que anda ---------- */
  const pool = {}, ativos = new Map();
  const pega = (tipo, v) => { const k = tipo + v, l = pool[k] || (pool[k] = []); const o = l.pop() || instancia(MOD[tipo][v], k); o.userData.k = k; o.visible = true; grupo.add(o); return o; };
  const devolve = o => { o.visible = false; grupo.remove(o); (pool[o.userData.k] || (pool[o.userData.k] = [])).push(o); };
  const zona = z => { let t = 'cidade'; for (const q of E.zonas) if (z <= q.z) t = q.tipo; return t; }, RUA = t => t === 'cidade' || t === 'fabrica';
  const tipoEm = (k, zp) => { const s = k * TL + TL / 2, tu = est.tunel, po = est.ponte;
    if (tu && s > tu.s0 - TL / 2 && s < tu.s1 + TL / 2) { if (s < tu.s0 + TL / 2) return 'boca'; if (s > tu.s1 - TL / 2) return 'saida'; return 'tunel'; }
    if (po && s > po.s0 - TL / 2 && s < po.s1 + TL / 2) { if (s < po.s0 + TL / 2) return 'ponteIni'; if (s > po.s1 - TL / 2) return 'ponteFim'; const d = est.desaba; if (d && s > d.s - TL / 2 && s < d.s + 60) return 'ponteR'; return 'ponte'; }
    return zona(zp); };
  let Sv = 0, zCam = 0, aqui = 'cidade';
  function fila() {
    const k0 = Math.floor((Sv - zCam - BEHIND) / TL), k1 = Math.ceil((Sv - zCam + AHEAD) / TL), zp = P.p.z - 130, kc = Math.floor((Sv - zCam + 6) / TL);
    for (const [k, o] of ativos) if (k < k0 || k > k1) { devolve(o.g); ativos.delete(k); }
    for (let k = k0; k <= k1; k++) { let o = ativos.get(k), tp = tipoEm(k, zp); if (RUA(tp) && o && RUA(o.tp)) tp = o.tp;
      if (!o || o.tp !== tp) { if (o) devolve(o.g); const n = MOD[tp].length, v = ((k % n) + n) % n; o = { tp, g: pega(tp, v) }; ativos.set(k, o); } o.g.position.set(0, 0, Sv - k * TL); if (k === kc) aqui = tp; }
  }
  /* ---------- a cidade ao longe, a água lá embaixo ---------- */
  const longe = new T.Group(), margens = new T.Group(); CN.longe(longe); CN.margens(margens); grupo.add(longe, margens); margens.visible = false;
  const agua = new T.Mesh(guarda(new T.PlaneGeometry(3400, 3400)), CN.agua); agua.rotation.x = -PI / 2; agua.position.y = VALE; agua.visible = false; grupo.add(agua);
  const chaoL = new T.Mesh(guarda(new T.PlaneGeometry(2400, 2400)), MT.vel(M.trPecaB, 1)); { const a = new Float32Array(12).fill(.07); chaoL.geometry.setAttribute('color', new T.BufferAttribute(a, 3)); } chaoL.rotation.x = -PI / 2; chaoL.position.y = -.35; grupo.add(chaoL);
  /* ---------- vigas do túnel e o ramal estreito ---------- */
  const vigas = Array.from({ length: low ? 7 : 11 }, () => { const o = instancia(CN.viga, 'viga'); o.visible = false; grupo.add(o); return o; });
  const ramais = Array.from({ length: 8 }, () => { const o = instancia(CN.ramal, 'ramal'); o.visible = false; grupo.add(o); return o; }), porta = instancia(CN.porta, 'porta'); porta.visible = false; grupo.add(porta);
  /* ---------- luz: sol baixo na frente, à direita; reflexo da rua assado uma vez para cada lugar ---------- */
  const apagadas = []; scene.traverse(o => { if (o.isPointLight && o.visible) { o.visible = false; apagadas.push(o); } }); /* cada lâmpada ligada custa em todos os pontos da tela: aqui bastam duas */
  const SOL = new T.Vector3(.50, .37, -.78).normalize(); let envR = null, horaL = -99;
  function luzDoDia() {
    if (city.time.hour === horaL && envR) return; horaL = city.time.hour; const dia = city.time.night < .5; if (dia) { city.U.sd.value.copy(SOL); city.lightDir.copy(SOL); } U.uSolD.value.copy(city.lightDir);
    if (envR) for (const k in envR) envR[k].dispose(); envR = {}; if (!g.renderer) return; const pm = new T.PMREMGenerator(g.renderer), cena = new T.Scene(), ceu = new T.Mesh(new T.SphereGeometry(500, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...city.U, env: { value: 1 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: city.vis.CEU })); cena.add(ceu);
    const k = dia ? 1 : .25, solido = (c, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(...c).multiplyScalar(k), fog: false, toneMapped: false })); m.position.set(x, y, z); cena.add(m); };
    solido([.10, .10, .11], 900, 1, 900, 0, -8, 0); envR.aberto = pm.fromScene(cena, .01, .1, 1000); solido([.085, .10, .13], 10, 46, 900, 22, 14, 0); solido([.22, .155, .105], 10, 60, 900, -22, 20, 0); solido([.16, .13, .11], 40, 8, 900, 0, -8, 0); envR.rua = pm.fromScene(cena, .01, .1, 1000); pm.dispose(); }
  const sonda0 = city.sonda.ligada; let img = g.fx && g.fx.imagem;
  /* sombra de contato: mancha macia no teto, debaixo de quem corre. Dá peso ao corpo mesmo na sombra dos prédios */
  const mancha = new T.Mesh(guarda(new T.PlaneGeometry(1, 1)), guarda(new T.MeshBasicMaterial({ map: guarda(new T.CanvasTexture(tela(64, 64, x => { const d = x.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(0,0,0,.95)'); d.addColorStop(.45, 'rgba(0,0,0,.6)'); d.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); }))), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, fog: false, toneMapped: false }))); mancha.rotation.x = -PI / 2; mancha.renderOrder = 2; grupo.add(mancha);
  function poeMancha(p) { let y = -9; for (const b of fis.perto(p.z, p.x)) if (!b.off && p.x > b.minx && p.x < b.maxx && p.z > b.minz && p.z < b.maxz && b.maxy <= p.y + .12 && b.maxy > y) y = b.maxy; mancha.visible = y > .5; if (!mancha.visible) return; const h = clamp((p.y - y) / 3.2, 0, 1), s = mix(1.15, .85, h); mancha.position.set(p.x, y + .025, p.z + .05); mancha.scale.set(s, s * 1.15, 1); mancha.material.opacity = mix(.72, .4, h) * (est.tunel && U.uTun.value > .5 ? .8 : 1); }
  /* ---------- vagões soltos: balançam, tombam, caem e ficam para trás ---------- */
  const CM = city.camadas ? city.camadas() : {};
  for (const m of E.movers) { const c = m.carro; if (!c.comp.o.solto && CM[c.lay]) m.g = CM[c.lay]; }
  const soltos = E.carros.filter(c => c.comp.o.solto && CM[c.lay]).map(c => { const o = CM[c.lay]; o.matrixAutoUpdate = false; return { c, o }; });
  const Mx = new T.Matrix4(), Mq = new T.Matrix4(), Mt = new T.Matrix4(), Mt2 = new T.Matrix4();
  /* a batida freia forte: os destroços recuam depressa e depois arrastam devagar, pegando fogo, ainda à vista */
  const capB = r => r < 40 ? r : 40 + (r - 40) * .025;
  function poseSolto(s) { const c = s.c, e = c.ev || {}, zc = (c.z0 + c.z1) / 2, des = c.desl || 0, lado = e.lado || (c.comp.nome === 'J' ? 1 : -1); let inc = e.inc || 0, dy = 0, dz = des, gir = 0, yaw = 0; s._dx = 0;
    const tb = W.t; if (e.off) { const u = tb - (e.tF || tb); if (c.comp.nome === 'J') { dy = -.5 * 30 * u * u; inc = .1 + u * .9; dz += RG.recua(u) * .2; } else if (c.comp === E.ev.descarrila.comp) { /* descarrilou: arrasta de lado pelo barranco, tomba, rola e vai ficando para trás devagar, ainda à vista */ const i = c._i ?? (c._i = c.comp.cars.indexOf(c)), rola = i % 3 === 1 ? 2.6 : i % 3 === 2 ? 1.75 : PI / 2, k = Math.min(1, u / 1.6); dz += RG.recua(Math.min(u, 1.2)) * .5 + Math.max(0, u - 1.2) * 11; inc = .16 + (rola - .16) * k * k * (3 - 2 * k); dy = -Math.min(1.1, u * u * 1.6) + (u > .9 && u < 1.5 ? Math.sin((u - .9) / .6 * PI) * .5 : 0); yaw = lado * (i % 2 ? .32 : .14) * Math.min(1, u * 1.3); dz += 0; s._dx = lado * Math.min(7 + (i % 3) * 2, u * 5.5); } else { dz += c.comp.nome === 'P' ? capB(RG.recua(u)) : RG.recua(u); inc = Math.min(PI / 2, .16 + u * 1.9); dy = -Math.min(2.4, u * u * 3); yaw = (c.comp.nome === 'P' ? .25 : .08) * lado * Math.min(1, u); } if (dz > 900 || dy < -200) { s.o.visible = false; return; } }
    else if (!e.tA && inc < .02 && (c.comp.nome === 'K' || est.ponte)) inc = 0;
    s.o.visible = true; const px = c.x + lado * 1.45, wob = inc > 0 && !e.off ? Math.sin(tb * 23 + zc) * .012 : 0;
    Mt.makeTranslation(px, 0, zc); Mq.makeRotationZ(-lado * (inc + wob)); Mx.copy(Mt).multiply(Mq); if (yaw) Mx.multiply(Mt2.makeRotationY(yaw)); Mt2.makeTranslation(-px, 0, -zc); Mx.multiply(Mt2); Mt.makeTranslation(e.off ? s._dx || 0 : 0, dy, dz); Mx.premultiply(Mt); s.o.matrix.copy(Mx); s.o.matrixWorldNeedsUpdate = true; void gir; }
  /* ---------- trem da contramão e o da batida (só desenho) ---------- */
  const K2 = window.TremCarros(T, { M: city.M, box: city.box, cyl: city.cyl, put: () => 0, city: Object.assign({}, city, { em: null }), addBox: () => ({}) }), VC = .05; /* na contramão tudo passa quase duas vezes mais depressa: o borrão é maior */
  function tremFeito(lista, frente) { const G = new T.Group(); let z = 0; const pecas = []; lista.forEach((t, i) => { const J = Junta(VC); K2.add = (m, gg, x, y, zz, o) => J.put(m, gg, x, y, zz, o); const [tp, oo] = Array.isArray(t) ? t : [t, {}], c = K2.carro(tp, 0, z, { liga: false, i, ini: i === lista.length - 1, fim: i === 0, tinta: tp === 'loco' ? 'tVerm' : undefined, ...oo }); const o = instancia(J.malhas(), tp); const zc = (c.z0 + c.z1) / 2; o.children.forEach(m => m.geometry.translate(0, 0, -zc)); o.position.z = zc; G.add(o); pecas.push({ o, zc, len: c.len }); z = c.z1 - 1; }); if (frente) { G.rotation.y = PI; } return { G, pecas, len: -z }; }
  const contras = [0, 1].map(i => { const t = tremFeito(i ? ['loco', ['box', { tinta: 'tVerde' }], 'stack', 'tank', 'box'] : ['pass', 'pass', 'pass', 'pass'], true); t.G.visible = false; grupo.add(t.G); return { ...t, ativo: false, z: 0, x: 0, ouviu: false }; });
  const batidaT = tremFeito(['loco', 'box', 'box', 'tank', 'hopper', 'box'], true); batidaT.G.visible = false; grupo.add(batidaT.G);
  /* faróis */
  const farTex = (() => { const c = tela(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(.2, 'rgba(255,235,190,.55)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }); return guarda(new T.CanvasTexture(c)); })();
  const mFar = guarda(new T.SpriteMaterial({ map: farTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })), farois = Array.from({ length: 6 }, () => { const s = new T.Sprite(mFar); s.visible = false; grupo.add(s); return s; });
  /* ---------- partículas: faíscas, fumaça, fogo e destroços ---------- */
  const Part = (n, tipo) => { const pa = new Float32Array(n * 3), pc = new Float32Array(n * 4), ps = new Float32Array(n), L2 = Array.from({ length: n }, () => ({ v: 0 })); let i0 = 0, vivos = 0; const gg = guarda(new T.BufferGeometry()); gg.setAttribute('position', new T.BufferAttribute(pa, 3)); gg.setAttribute('aC', new T.BufferAttribute(pc, 4)); gg.setAttribute('aS', new T.BufferAttribute(ps, 1));
    const mt = guarda(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: tipo === 'fumaca' ? T.NormalBlending : T.AdditiveBlending, uniforms: { uH: { value: 800 } }, vertexShader: 'attribute vec4 aC;attribute float aS;varying vec4 vC;uniform float uH;void main(){vC=aC;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(512.,aS*uH/max(.5,-p.z));}', fragmentShader: tipo === 'fumaca' ? 'varying vec4 vC;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float a=smoothstep(1.,.2,d)*vC.a;gl_FragColor=vec4(vC.rgb,a);}' : 'varying vec4 vC;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float a=smoothstep(1.,0.,d);a*=a;gl_FragColor=vec4(vC.rgb*a*vC.a,1.);}' }));
    const pts = new T.Points(gg, mt); pts.frustumCulled = false; pts.renderOrder = tipo === 'fumaca' ? 6 : 7; grupo.add(pts);
    return { solta(x, y, z, vx, vy, vz, vida, s0, s1, cor, gr = 0, arr = 0) { const p = L2[i0]; i0 = (i0 + 1) % n; Object.assign(p, { x, y, z, vx, vy, vz, v: vida, d: vida, s0, s1, r: cor[0], g: cor[1], b: cor[2], a: cor[3] ?? 1, gr, arr }); vivos = 1; },
      passo(dt, c) { if (!vivos) { pts.visible = false; return; } vivos = 0; for (let i = 0; i < n; i++) { const p = L2[i], o = i * 3; if (p.v > 0) { p.v -= dt; p.vy -= p.gr * dt; p.vz += p.arr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz) * dt; vivos++; } const on = p.v > 0, u = on ? 1 - p.v / p.d : 1; pa[o] = p.x; pa[o + 1] = on ? p.y : -1e4; pa[o + 2] = p.z; pc[i * 4] = p.r; pc[i * 4 + 1] = p.g; pc[i * 4 + 2] = p.b; pc[i * 4 + 3] = on ? p.a * (tipo === 'fumaca' ? Math.min(1, u * 6) * (1 - u) : 1 - u * u) : 0; ps[i] = on ? mix(p.s0, p.s1, u) : 0; } gg.attributes.position.needsUpdate = gg.attributes.aC.needsUpdate = gg.attributes.aS.needsUpdate = true; pts.visible = true; mt.uniforms.uH.value = c; },
      limpa() { for (const p of L2) p.v = 0; vivos = 0; }, soltar() { grupo.remove(pts); } }; };
  const fa = Part(low ? 220 : 520, 'faisca'), fu = Part(low ? 140 : 300, 'fumaca'), fogo = Part(low ? 120 : 260, 'fogo');
  const FAI = [3, 1.6, .5, 1], FOG = [3.2, 1.2, .25, 1], FUM = [.16, .15, .14, .55], POE = [.55, .48, .4, .4];
  const faiscas = (x, y, z, n, f = 1) => { for (let i = 0; i < n; i++) fa.solta(x, y, z, rn(-4, 4) * f, rn(1, 6) * f, rn(2, 14), rn(.25, .6), .12, .03, FAI, 16, V * .2); };
  const fumaca = (x, y, z, n, s = 3, cor = FUM) => { for (let i = 0; i < n; i++) fu.solta(x + rn(-1, 1), y, z + rn(-1, 1), rn(-.6, .6), rn(1.5, 3.5), rn(4, 10), rn(1.6, 3.2), s, s * 3.2, cor, -.3, V * .35); };
  const labareda = (x, y, z, n, s = 2) => { for (let i = 0; i < n; i++) fogo.solta(x + rn(-1.2, 1.2), y, z + rn(-1.2, 1.2), rn(-.5, .5), rn(2, 5), rn(0, 3), rn(.4, .9), s, s * .3, FOG, -2, V * .1); };
  /* destroços: peças de chapa que voam, giram e caem */
  const DN = low ? 24 : 48, dGeo = guarda(new T.BoxGeometry(1, .08, .7)), dest = new T.InstancedMesh(dGeo, peca('tGraf', dGeo).material, DN); dest.castShadow = true; dest.frustumCulled = false; grupo.add(dest); const DS = Array.from({ length: DN }, () => ({ v: 0 })), D4 = new T.Object3D(); let di = 0;
  const voa = (x, y, z, f = 1) => { const d = DS[di]; di = (di + 1) % DN; Object.assign(d, { x, y, z, vx: rn(-6, 6) * f, vy: rn(4, 12) * f, vz: rn(-4, 10), rx: rn(-8, 8), ry: rn(-8, 8), a: 0, b: 0, v: 3.5, s: rn(.6, 1.8) }); };
  function passoDest(dt) { for (let i = 0; i < DN; i++) { const d = DS[i]; if (d.v > 0) { d.v -= dt; d.vy -= 22 * dt; d.vz += V * .25 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.a += d.rx * dt; d.b += d.ry * dt; if (d.y < .1 && !(est.ponte && Sv - d.z > est.ponte.s0 && Sv - d.z < est.ponte.s1)) { d.y = .1; d.vy = Math.abs(d.vy) * .3; d.vx *= .6; d.vz = V; } } D4.position.set(d.x, d.v > 0 ? d.y : -1e4, d.z); D4.rotation.set(d.a, d.b, 0); D4.scale.setScalar(d.s || 1); D4.updateMatrix(); dest.setMatrixAt(i, D4.matrix); } dest.instanceMatrix.needsUpdate = true; }
  /* ---------- luz do clarão da batida e do fogo ---------- */
  const clarao = { position: new T.Vector3(), intensity: 0 }; /* clarão da batida, das explosões e dos arcos: uma lâmpada só, no mais forte dos três */
  /* ---------- explosões: bola de fogo, clarão, fumaça, estilhaços e tranco na câmera ---------- */
  const boom = { position: new T.Vector3(), intensity: 0 }, arco = { position: new T.Vector3(), intensity: 0 }, forte = new T.PointLight(0xffb060, 0, 140, 2), QUENTE = new T.Color(0xffb060), FRIA = new T.Color(0xa8ccff); grupo.add(forte); const luzForte = () => { const q = boom.intensity >= clarao.intensity && boom.intensity >= arco.intensity ? boom : clarao.intensity >= arco.intensity ? clarao : arco; forte.position.copy(q.position); forte.intensity = q.intensity; forte.distance = q === arco ? 45 : 130; forte.color.copy(q === arco ? FRIA : QUENTE); }; let boomI = 0, boomM = false, arcoI = 0, arcoT = 1;
  /* luz de preenchimento atrás de quem corre: com o sol baixo de frente, a roupa e o rosto não ficam chapados no escuro */
  const luzP = new T.PointLight(0xffe6c8, .9, 7, 2); grupo.add(luzP);
  const mLamp = guarda(new T.SpriteMaterial({ map: farTex, color: 0xff2a10, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  /* ---------- viadutos e pórticos caídos: o que vem de frente (a colisão é a armadilha obst das regras) ---------- */
  const obsts = Object.entries(E.ev).filter(([k, e]) => e.tipo === 'obst').map(([k, e]) => {
    const G = new T.Group(), J = Junta(); G.visible = false; grupo.add(G);
    if (e.forma === 'viaduto') { const meio = e.xb < 10, le = e.xa - 2, re = meio ? e.xb + .45 : e.xb + 2, w = re - le, xc = (le + re) / 2, h = e.y1 - e.y0;
      J.put('trConc', bx(w, h, e.dz, 4), xc, (e.y0 + e.y1) / 2, 0); J.put('trListra', bx(w, .7, .12, 1), xc, e.y0 + .38, e.dz / 2 + .03, { cast: false }); for (let x = le + 1.5; x < re; x += 3) J.put('trConcE', bx(.5, .3, e.dz - .6, 2), x, e.y0 - .02, 0, { cast: false }); for (const zz of [-e.dz / 2 + .2, e.dz / 2 - .2]) { J.put('trConc', bx(w, .9, .3), xc, e.y1 + .45, zz); J.put('trAco', bx(w, .1, .1), xc, e.y1 + 1.1, zz, { cast: false }); }
      for (const [x, lg] of [[e.xa - .6, 1.4], meio ? [e.xb + .25, .45] : [e.xb + .6, 1.4]]) for (const zz of [-2, 2]) J.put('trConc', bx(lg, e.y0, lg), x, e.y0 / 2, zz); for (let x = e.xa + 1; x < e.xb; x += 4.2) { J.put('tLanterna', cl(.2, .14, 12), x, e.y0 + .95, e.dz / 2 + .1, { rx: PI / 2, cast: false }); J.put('tLuz', bx(1.2, .08, .2), x + 2, e.y0 - .16, 0, { cast: false }); }
      G.add(...instancia(J.malhas()).children); const mk = f => { const j2 = Junta(); f(j2); const o = new T.Group(); o.add(...instancia(j2.malhas()).children); o.rotation.y = PI / 2; G.add(o); return o; }, car = mk(j => CN.carro(j, 0, 0, '#c9a227')), cam2 = mk(j => { j.put('tBranco', bx(2.4, 2.6, 6.4), 0, 1.9, 1); j.put('tAzul', bx(2.3, 2.2, 1.8), 0, 1.6, -3.3); j.put('tVid', bx(2.32, .8, 1.2), 0, 2.1, -3.7, { cast: false }); for (const a of [-3, 1.5, 3]) j.put('tEsc', cl(.45, 2.4, 10), 0, .45, a, { rz: PI / 2 }); });
      car.position.set(xc - 4, e.y1, -1.4); cam2.position.set(xc + 6, e.y1, 1.6); return { k, e, G, carro: car, caminhao: cam2 }; }
    /* pórtico que caiu: treliça listrada atravessada em cima dos trens, um poste torto, sinais pendurados e lampiões */
    const w = e.xb - e.xa, xc = (e.xa + e.xb) / 2, yc = (e.y0 + e.y1) / 2;
    J.put('trListra', bx(w + 1.5, e.y1 - e.y0, e.dz, 1), xc, yc, 0); CN.trelica(J, 'trAco', e.xa - .7, e.xb + .7, e.y0 - .02, e.y1 - e.y0 + .04, 0, e.dz + .3, 1.2);
    J.put('trAco', bx(.4, 9, .4), e.xb + 1.3, 3.6, 1.6, { rx: .35, rz: -.42 }); J.put('trAco', bx(.4, 7, .4), e.xa - 1.3, 2.4, -.8, { rx: -.2, rz: .9 }); J.put('tEsc', bx(.5, 1.3, .35), xc + w * .2, e.y0 - .5, .3, { rz: .4 }); J.put('trSinalV', cl(.14, .06, 10), xc + w * .2 + .1, e.y0 - .2, .5, { rx: PI / 2, cast: false });
    for (let i = 0; i < 5; i++) J.put('trFio', bx(.04, 4.2, .04), e.xa + (i + .5) * w / 5, yc + 2, i % 2 ? .4 : -.4, { rx: i % 2 ? .35 : -.3, rz: (i - 2) * .12, cast: false }); G.add(...instancia(J.malhas()).children);
    for (const x of [e.xa, xc, e.xb]) { const sp = new T.Sprite(mLamp); sp.position.set(x, e.y1 + .3, 0); sp.scale.set(1.6, 1.6, 1); G.add(sp); }
    return { k, e, G };
  });
  function passoObst(dt, c) { let perto = null;
    for (const o of obsts) { const u = est[o.k]; if (!u) { o.G.visible = false; continue; } const z = Sv - u.s; o.G.visible = z > c.z - AHEAD && z < c.z + 120; if (!o.G.visible) continue; o.G.position.set(0, 0, z);
      if (o.carro) { const q = (W.t * 9) % 60 - 30; o.carro.position.x = q; o.caminhao.position.x = -q * .7; }
      if (u.forma === 'portico' && rn() < dt * 30) faiscas(rn(u.xa, u.xb), u.y0, z, 2, 1.2);
      const d = P.p.z - z; if (d > 0 && d < 170 && (!perto || d < perto.d)) perto = { d, nome: u.forma === 'viaduto' ? 'Viaduto' : 'Pórtico' };
      if (!o.passou && d < 2 && d > -6) { o.passou = true; som.passaTrem && som.passaTrem(.7, 0); if (!calmo) cam.shake = Math.max(cam.shake, .25); } if (d > 30) o.passou = false; }
    obsAviso = perto; }
  let obsAviso = null;
  let nBoom = 0;
  function explosao(x, y, z, k = 1, mundo = true) { nBoom++;
    const vz0 = mundo ? V : 0; /* presa ao chão, vai ficando para trás no ritmo do cenário */
    for (let i = 0; i < (low ? 22 : 46) * k; i++) { const a = rn(0, PI * 2), b = rn(-.2, 1), sp = rn(3, 11) * Math.sqrt(k); fogo.solta(x + rn(-1, 1), y + rn(0, 1.5), z + rn(-1, 1), Math.cos(a) * sp * (1 - b * .5), b * sp + rn(1, 4), Math.sin(a) * sp * .7 + vz0, rn(.5, 1.25), rn(3, 6) * Math.min(k, 1.4), rn(1, 2) * Math.min(k, 1.4), FOG, -3, 0); }
    for (let i = 0; i < (low ? 6 : 12) * k; i++) fu.solta(x + rn(-2, 2), y + rn(1, 4), z + rn(-2, 2), rn(-1.5, 1.5), rn(3, 7), vz0 * .85 + rn(-1, 1), rn(2.5, 4.5), 4 * k, 14 * k, FUM, -.5, 0);
    for (let i = 0; i < 10 * k; i++) faiscas(x, y + 1, z, 2, 1.6);
    for (let i = 0; i < Math.round(6 * k); i++) voa(x + rn(-1.5, 1.5), y + 1, z, 1.3 * Math.min(k, 1.6));
    boom.position.set(x, y + 3, z); boomI = calmo ? 0 : 38 * Math.min(k, 1.5); boomM = mundo;
    const d = Math.hypot(x - P.p.x, z - P.p.z); if (!calmo) cam.shake = Math.max(cam.shake, clamp(1.1 * k - d * .012, .08, 1));
    som.estrondo && som.estrondo(clamp(1 - d / 260, .25, 1) * Math.min(1, .7 + k * .3), 2 + k, 110 + rn(0, 40)); if (g.tempo && d < 36 && k >= 1) g.tempo(.5, .4);
  }
  function luzes(dt) { if (boomI > 0) { boomI *= Math.exp(-dt * 3.2); if (boomM) boom.position.z += V * dt; if (boomI < .5) boomI = 0; } boom.intensity = boomI * (1 + .25 * Math.sin(W.t * 40)); arcoI *= Math.exp(-dt * 14); arco.intensity = arcoI < .2 ? 0 : arcoI; }
  /* ---------- passagens de nível: um carro parado no trilho, e o trem sem freio passa por cima ---------- */
  const pedacos = [];
  function passagem(o) {
    const G = new T.Group(), V2 = new T.Group(); G.visible = false; grupo.add(G); G.add(V2);
    const put = (pai, m, gg, x, y, z, r) => { const q = peca(m, gg); q.position.set(x, y, z); if (r) q.rotation.set(r[0], r[1], r[2]); pai.add(q); return q; };
    put(G, 'trConc', bx(26, .08, 6), 0, .06, 0); const lamps = [];
    for (const e of [-1, 1]) { put(G, 'trAco', bx(.26, 3.4, .26), e * 13.6, 1.7, e * 2.4); put(G, 'tBranco', bx(3.2, .14, .14), e * 12, 1.15, e * 2.4); put(G, 'tVerm', bx(.6, .14, .16), e * 11.2, 1.15, e * 2.4); for (const k of [-.32, .32]) { const sp = new T.Sprite(mLamp); sp.position.set(e * 13.6 + k, 3.05, e * 2.4 - e * .2); sp.scale.set(1.4, 1.4, 1); G.add(sp); lamps.push(sp); } }
    o.monta((m, gg, x, y, z, r) => put(V2, m, gg, x, y, z, r)); V2.position.x = o.x;
    const pecas = V2.children.map(q => ({ q, p: q.position.clone(), r: q.rotation.clone() }));
    return Object.assign(o, { G, V2, lamps, pecas, on: false, feito: false, bateu: false, z: 0, sino: 0 });
  }
  const frente = C => { const k = C.cars[C.cars.length - 1], m = k.mov && k.mov[0]; return k.z1 + (m && m.ax === 'z' ? m.q - m.c0 : 0); };
  const cruz = [
    passagem({ x: E.comps.A.x, gat: -55, lead: 5, k: 1.2, zHit: () => frente(E.comps.A), monta: put => { put('tAmar', K2.cubo(4.4, 1.0, 1.9, .16), 0, .95, 0); put('tAmar', K2.cubo(2.9, .85, 1.8, .22), -.4, 1.75, 0); put('tVid', bx(2.5, .5, 1.84), -.4, 1.72, 0); put('tVid', bx(2.94, .5, 1.5), -.4, 1.72, 0); put('tLuz', bx(.06, .2, 1.5), 2.2, 1.0, 0); for (const a of [-1.4, 1.4]) for (const b of [-.86, .86]) put('tRoda', cl(.38, .3, 10), a, .38, b, [PI / 2, 0, 0]); } }),
    passagem({ x: E.comps.E.x, gat: -330, lead: 4.5, k: 1.9, zHit: () => frente(E.comps.E), monta: put => { put('tVerm', bx(1.9, 2.3, 2.2), -3.3, 1.6, 0); put('tJan', bx(.2, .8, 1.9), -4.26, 2.1, 0); put('tPreto', bx(8.2, .4, 1.6), 0, .72, 0); put('tPrata', cl(1.05, 5.6, 14), .9, 2.05, 0, [0, 0, PI / 2]); put('tAmar', cl(1.07, .5, 14), .9, 2.05, 0, [0, 0, PI / 2]); for (const a of [-3.2, -.6, 1.4, 2.8]) for (const b of [-.8, .8]) put('tRoda', cl(.46, .3, 10), a, .46, b, [PI / 2, 0, 0]); } }),
  ];
  function esmaga(q) {
    const wx = q.V2.position.x, wz = q.z; for (const pc of q.pecas) { const o = pc.q; o.updateMatrixWorld(); const w = new T.Vector3().setFromMatrixPosition(o.matrixWorld); grupo.attach(o); pedacos.push({ o, x: w.x, y: w.y, z: w.z, vx: (w.x - wx) * rn(1.5, 3) + rn(-5, 5), vy: rn(7, 16), vz: V + rn(-6, 5), rx: rn(-7, 7), ry: rn(-7, 7), rz: rn(-7, 7), dono: q }); }
    explosao(wx, 1.2, wz, q.k); for (const e of [-1, 1]) faiscas(wx + e * 1.5, .5, wz, 10, 1.4);
  }
  function passoPedacos(dt, c) { for (let i = pedacos.length - 1; i >= 0; i--) { const d = pedacos[i]; d.vy -= 22 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < .3) { d.y = .3; d.vy = Math.abs(d.vy) * .3; d.vx *= .5; d.vz = V; d.rx *= .5; d.ry *= .5; d.rz *= .5; } d.o.position.set(d.x, d.y, d.z); d.o.rotation.x += d.rx * dt; d.o.rotation.y += d.ry * dt; d.o.rotation.z += d.rz * dt; if (d.z > c.z + 260) { d.o.visible = false; } } }
  function devolveCarro(q) { for (const pc of q.pecas) { q.V2.add(pc.q); pc.q.position.copy(pc.p); pc.q.rotation.copy(pc.r); pc.q.visible = true; } for (let i = pedacos.length - 1; i >= 0; i--) if (pedacos[i].dono === q) pedacos.splice(i, 1); }
  function passagens(dt, c) {
    for (const q of cruz) {
      if (!q.feito && P.p.z < q.gat && !P.morto && !RG.morte) { q.feito = true; q.on = true; q.bateu = false; devolveCarro(q); q.G.visible = true; q.z = q.zHit() - V * q.lead; }
      if (!q.on) continue; q.z += V * dt; q.G.position.z = q.z; const pisca = (W.t * 2.2) % 1 < .5; q.lamps.forEach((sp, i) => { sp.visible = (i % 2 === 0) === pisca; });
      if (!q.bateu) { if ((q.sino -= dt) < 0) { q.sino = .46; som.toca && som.toca('metal', clamp(.22 - Math.abs(q.z - c.z) / 900, .02, .2), 1.7, 0, 2800); } if (q.z >= q.zHit() - 1.4) { q.bateu = true; q.tB = W.t; esmaga(q); } } else if (W.t - q.tB < 8 && q.z < c.z + 120) { const x = q.V2.position.x; if (rn() < dt * 14) labareda(x + rn(-2, 2), .4, q.z + rn(-2, 2), 1, 2.2); if (rn() < dt * 6) fu.solta(x + rn(-1, 1), 1.5, q.z, rn(-.5, .5), rn(3, 5), V * .9, rn(2.5, 4), 3, 10, FUM, -.4, 0); }
      if (q.z > c.z + 260) { q.on = false; q.G.visible = false; }
    }
    passoPedacos(dt, c);
  }
  function resetPassagens(z) { for (const q of cruz) { q.on = false; q.G.visible = false; q.feito = z < q.gat; devolveCarro(q); } for (const d of pedacos) d.o.visible = false; pedacos.length = 0; boomI = 0; arcoI = 0; }
  /* ---------- riscos de vento: dão a velocidade sem borrar a imagem ---------- */
  const RN = low ? 60 : 140, rGeo = guarda(new T.BufferGeometry()), rPos = new Float32Array(RN * 6), riscos = []; rGeo.setAttribute('position', new T.BufferAttribute(rPos, 3)); const rMat = guarda(new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false })), linhas = new T.LineSegments(rGeo, rMat); linhas.frustumCulled = false; grupo.add(linhas);
  for (let i = 0; i < RN; i++) riscos.push({ x: rn(-14, 14), y: rn(-1, 7), z: rn(-60, 10) });
  function passoRiscos(dt, c) { const cx = c.x, cy = c.y, cz = c.z, tun = dentroTunel(); rMat.opacity = calmo ? 0 : tun ? .16 : .09; for (let i = 0; i < RN; i++) { const r = riscos[i]; r.z += (V + 6) * dt; if (r.z > cz + 8) { r.z = cz - rn(40, 90); r.x = cx + rn(-14, 14); r.y = cy + rn(-3, 4); if (Math.abs(r.x - cx) < 1.2 && Math.abs(r.y - cy) < 1.2) r.x += 3; } const o = i * 6, l = tun ? 4.2 : 3.2; rPos[o] = r.x; rPos[o + 1] = r.y; rPos[o + 2] = r.z; rPos[o + 3] = r.x; rPos[o + 4] = r.y; rPos[o + 5] = r.z - l; } rGeo.attributes.position.needsUpdate = true; }
  const dentroTunel = () => { const u = est.tunel, s = Sv - zCam; return !!u && s > u.s0 + 4 && s < u.s1 - 4; };
  /* ---------- sons ---------- */
  let clack = 0, rugido = 0, aviso = {}, buzinaT = 2.5, tSom = 0;
  const avisos = { descarrila: ['Descarrilamento!', 'corra para a frente e pule para o trem ao lado'], separa: ['O engate arrebentou!', 'pule o vão antes que ele abra'], tunel: ['Túnel à frente', 'vigas baixas: deslize por baixo ou entre no vagão pelo rombo'], estreito: ['Ramal estreito na linha da esquerda', 'o teto vai raspar no trem: saia de cima dele'], ponte: ['Ponte sobre o vale', 'segure o vento: as rajadas empurram de lado'], desaba: ['A ponte está cedendo!', 'saia do trem da direita antes do vão'], batida: ['Trem na contramão!', 'a linha do meio vai bater: pule para a esquerda'], bateu: ['', ''], viaduto: ['Viaduto baixo vindo aí!', 'deslize por baixo ou pule para um trem mais baixo'], portico: ['Pórtico caído na linha!', 'pule por cima ou troque de trem'] };
  /* ---------- estado do desenho ---------- */
  let dist0 = null, veloz = 0, inclina = 0, trava = null, morteTipo = null, fimFeito = false, bat = null, desBum = false;
  function reset(z) { RG.reset(z, z > -3); fa.limpa(); fu.limpa(); fogo.limpa(); for (const d of DS) d.v = 0; morteTipo = null; trava = null; fimFeito = false; bat = null; Sv = RG.S(); for (const [k, o] of ativos) { devolve(o.g); ativos.delete(k); } for (const c of contras) c.ativo = false; batidaT.G.visible = false; clarao.intensity = 0; aviso = {}; resetPassagens(z); for (const C of Object.values(E.comps)) for (const k of C.cars) k._bum = k.ev && k.ev.off ? 1 : 0; desBum = !!est.desaba; }
  const API = {
    trem: true, get on() { return !!obsAviso || !!(est.descarrila && !fimDescarrila()) || !!(est.batida && est.batida.bateu && !P.morto && P.p.z > E.ev.batida.comp.z1 - 30) || !!(est.desaba && dDesaba() < 160); },
    get nome() { return obsAviso && !(est.batida && est.batida.bateu) && !(est.desaba && dDesaba() < 160) && !(est.descarrila && !fimDescarrila()) ? obsAviso.nome : est.batida && est.batida.bateu ? 'Batida' : est.desaba && dDesaba() < 160 ? 'Ponte' : 'Descarrilamento'; },
    dist() { if (obsAviso && !(est.batida && est.batida.bateu) && !(est.desaba && dDesaba() < 160) && !(est.descarrila && !fimDescarrila())) return obsAviso.d; if (est.batida && est.batida.bateu) return Math.max(0, P.p.z - est.batida.zw); if (est.desaba && dDesaba() < 160) return dDesaba(); return est.descarrila ? Math.max(0, (est.descarrila.zf ?? 0) - P.p.z) : 99; },
    get inclina() { return inclina; }, get morte() { return morteTipo; }, get z() { return Sv; }, get travado() { return !!trava; }, get veloz() { return veloz; }, get explosoes() { return nBoom; }, get esmagados() { return cruz.filter(q => q.bateu).length; }, regras: RG,
    reset, evento() {},
    passo(dt, p) { if (RG.morte && !morteTipo) { morteTipo = RG.morte; return true; } return false; },
    cinema(dt) { if (!trava) return false; trava.t += dt; const f = P.p.z < L.finish.z + 12 && P.p.z > L.finish.z - 30 ? { x: P.p.x, y: P.p.y, z: P.p.z } : L.finish, al = bat ? bat.alvo : { x: 0, y: 3, z: f.z + 30 }, t = trava.t;
      /* duas tomadas: primeiro rente aos destroços pegando fogo, enchendo a tela; depois ao lado de quem chegou, com a batida atrás */
      if (t < 3) { const u = sm(t / 3), sx = f.x < al.x ? -1 : 1; camera.position.set(al.x + sx * mix(13, 8.5, u), mix(2.2, 3.6, u), al.z + mix(-16, -9, u)); camera.lookAt(al.x - sx * 1.5, 2.6, al.z + 2); }
      else { const u = sm((t - 3) / 3.4), dz = Math.sign(al.z - f.z) || 1; camera.position.set(f.x - 3.2 - u * 2, f.y + mix(1.6, 3.4, u), f.z - dz * mix(5.5, 9, u)); camera.lookAt(mix(f.x, al.x, .35), mix(f.y + 1.2, 3, .3), mix(f.z, al.z, .4)); }
      if (t > 6.4) trava = null; return true; },
    desenha(dt, p, cm, vivo) {
      if (trava && g.jogando && !g.jogando()) W.t += dt; /* na cena final o trem segue andando e a batida continua ao fundo */
      const c = cm.position; zCam = c.z; const St = RG.S(); Sv += V * dt; if (Math.abs(St - Sv) > 4) Sv = St; else Sv += (St - Sv) * Math.min(1, dt * 6);
      fila(); ambiente(dt, c, vivo);
      /* túnel: escurece por dentro e liga as luzes; as vigas passam no ritmo do mundo */
      const tun = dentroTunel(); if (dist0 == null) dist0 = cam.dist; cam.dist += ((tun ? Math.min(dist0, 3.0) : dist0 - .5) - cam.dist) * Math.min(1, dt * 3); /* em lugar fechado a câmera chega mais perto */ city.breu = mix(city.breu || 0, tun ? .82 : 0, Math.min(1, dt * 3)); city.sol = 1 - Math.min(1, city.breu / .7); U.uTun.value = Math.min(1, city.breu / .7); /* no túnel quem ilumina são as luminárias: o sol não atravessa a montanha */ if (city.veloz && !API._v) { city.veloz(); API._v = 1; }
      const tu = est.tunel; let nv = 0; if (tu) { const sA = Sv - c.z - BEHIND, sB = Sv - c.z + AHEAD; for (let k = Math.ceil((sA - tu.v0) / tu.passo); ; k++) { const sv = tu.v0 + k * tu.passo; if (sv > sB || sv > tu.v1 || nv >= vigas.length) break; if (sv < tu.v0) continue; const o = vigas[nv++]; o.visible = true; o.position.set(0, (tu.y0 + tu.y1) / 2, Sv - sv); } } for (let i = nv; i < vigas.length; i++) vigas[i].visible = false;
      const es = est.estreito; let nr = 0; porta.visible = false; if (es) { for (let s = es.s0; s < es.s1 && nr < ramais.length; s += TL) { const z = Sv - s; if (z > c.z + BEHIND + TL || z < c.z - AHEAD) continue; const o = ramais[nr++]; o.visible = true; o.position.z = z; } const zp = Sv - es.s0; if (zp < c.z + BEHIND + 4 && zp > c.z - AHEAD) { porta.visible = true; porta.position.z = zp; } } for (let i = nr; i < ramais.length; i++) ramais[i].visible = false;
      /* vagões soltos */
      for (const s of soltos) poseSolto(s);
      /* descarrilamento: faíscas sob as rodas, fumaça e peças voando */
      const dr = est.descarrila; if (dr) for (const k of E.ev.descarrila.comp.cars) { const e = k.ev; if (e.off) { const u = W.t - e.tF; if (!k._bum && (k.tipo === 'tank' || k.tipo === 'loco')) { k._bum = 1; explosao(k.x - 3, 1.4, (k.z0 + k.z1) / 2 + RG.recua(Math.min(u, 1.2)) * .5, k.tipo === 'tank' ? 1.5 : 1.1); } const so = soltos.find(q => q.c === k), dx = so ? so._dx || 0 : 0, zk = (k.z0 + k.z1) / 2 + RG.recua(Math.min(u, 1.2)) * .5 + Math.max(0, u - 1.2) * 11; if (u < 4.5) { if (rn() < dt * 9) fumaca(k.x + dx - 1, .8, zk + rn(-6, 6), 1.3, 5, POE); if (rn() < dt * 5) voa(k.x + dx - 1, 1.2, zk + rn(-6, 6), 1); if (u < 2.5 && rn() < dt * 14) faiscas(k.x + dx + rn(-1, 1), .3, zk + rn(-7, 7), 3, 1.4); if (!k._bate && u > .95) { k._bate = 1; cam.shake = Math.max(cam.shake, .35); som.toca && som.toca('metal', .5, .35, 0, 900); som.toca && som.toca('raspa', .4, .5, .05, 1800); } } continue; } if (e.tA != null || e.inc > 0) { const zc = (k.z0 + k.z1) / 2 + (k.desl || 0), n = e.tA != null ? 3 : rn() < .25 ? 1 : 0; for (let i = 0; i < n; i++) faiscas(k.x + rn(-1.2, 1.2), .4, zc + rn(-k.len / 2, k.len / 2), 2); if (e.tA != null && rn() < dt * 8) fumaca(k.x, .6, zc, 1, 2.5, POE); if (e.tA != null && rn() < dt * 1.4) voa(k.x, 2, zc, .6); } }
      /* engate que arrebentou */
      if (est.separa && W.t - est.separa.t0 < 2) { const k = E.ev.descarrila.comp.cars[E.ev.descarrila.separa.k]; faiscas(k.x, 1, k.z0 + (k.desl || 0) + .5, 3, 1.5); }
      /* ponte cedendo: o vão aparece com destroços caindo */
      const ds = est.desaba; if (ds) { const z = Sv - ds.s; if (!desBum) { desBum = true; explosao(ds.x, -.5, z, 1.3); } for (const k of E.ev.desaba.comp.cars) if (k.ev.off && !k._bum && k.tipo === 'loco') { k._bum = 1; explosao(k.x, -1, k.z1, 1.2); } if (z > c.z - AHEAD && z < c.z + 40 && rn() < dt * 5) { voa(ds.x + rn(-2, 2), -.5, z, .5); fumaca(ds.x, -2, z, 1, 6, POE); } for (const k of E.ev.desaba.comp.cars) if (k.ev.off && W.t - k.ev.tF < .4) faiscas(k.x, .3, k.z1, 4, 2); }
      /* batida: o trem da contramão vem com farol aceso; clarão, fogo e fumaça */
      const bt = est.batida; if (bt) { const ev = E.ev.batida, xL = ev.comp.x; batidaT.G.visible = true; const zF = bt.zF, tt = W.t - bt.tI; if (tt < 0) { batidaT.G.position.set(xL, 0, zF + tt * V * 2 - .5); batidaT.G.rotation.set(0, PI, 0); for (const q of batidaT.pecas) q.o.rotation.set(0, 0, 0); } else { const r = capB(RG.recua(tt) * .6); batidaT.G.position.set(xL, 0, zF - .5 + r); batidaT.pecas.forEach((q, i) => { const u = clamp(tt * 1.2 - i * .22, 0, 1), e = i % 2 ? 1 : -1; if (i === 0) { /* a locomotiva da contramão monta por cima da outra e empina */ const k = clamp(tt * 1.6, 0, 1); q.o.rotation.set(-.42 * k + Math.max(0, tt - 1.2) * .08, .18 * k, .25 * k); q.o.position.set(.6 * k, 3.1 * Math.sin(k * PI * .55), -2.5 * k); } else { /* os vagões dela dobram em sanfona para os dois lados e tombam */ q.o.rotation.set(0, e * u * 1.15, -e * u * (i % 3 === 1 ? 1.45 : .75)); q.o.position.set(e * u * (2 + i * .9), Math.sin(u * PI) * 1.2, 0); } }); }
        if (!bat && bt.bateu) { bat = { t: 0, alvo: { x: xL, y: 3, z: zF }, seq: [.5, 1.15, 1.9, 2.8] }; explosao(xL, 2.5, zF - .5, 2.2, false); } if (bat) { bat.t += dt; const zW = zF - .5 + capB(RG.recua(Math.max(0, tt)) * .6); bat.alvo.z = zW; while (bat.seq.length && bat.t > bat.seq[0]) { bat.seq.shift(); explosao(xL + rn(-2, 2), 2, zW + rn(2, 16), 1.2, false); } clarao.position.set(xL, 4, zW); clarao.intensity = calmo ? 0 : Math.max(0, (bat.t < .3 ? 30 : 14 * Math.exp(-(bat.t - .3) * .5)) * (1 + .2 * Math.sin(W.t * 30))); if (bat.t < .4) { for (let i = 0; i < 20; i++) faiscas(xL, 2, zW, 1, 3); for (let i = 0; i < 6; i++) voa(xL + rn(-2, 2), 2, zW, 1.6); if (!calmo) cam.shake = Math.max(cam.shake, .8); } if (zW - c.z < (trava ? 1500 : 600)) { const k = trava ? 3 : 1; if (rn() < dt * 20 * k) labareda(xL, 1, zW + rn(-6, 6), 1, 3 * k); if (rn() < dt * 10 * k) fumaca(xL, 4, zW, 1, 7 * k); if (trava) clarao.intensity = Math.max(clarao.intensity, 18 * (1 + .3 * Math.sin(W.t * 23))); } } }
      contramao(dt, c); farol(bt, c); passagens(dt, c); passoObst(dt, c); luzForte(); poeMancha(P.p); luzP.position.set(P.p.x * .7 + c.x * .3, P.p.y + 2.3, P.p.z + 2.4); if (tun && !calmo && vivo) { if ((arcoT -= dt) < 0) { arcoT = rn(.7, 2); const x = X[(rn() * 5) | 0], z = c.z - rn(8, 70); for (let i = 0; i < 3; i++) faiscas(x + rn(-.5, .5), 6.2, z, 6, 1.3); arco.position.set(x, 5.8, z); arcoI = 26; som.toca && som.toca('metal', .07, 2.4, 0, 5200); } } luzes(dt);
      fa.passo(dt, alturaTela()); fu.passo(dt, alturaTela()); fogo.passo(dt, alturaTela()); passoDest(dt); passoRiscos(dt, c);
      /* câmera: o trem balança, a ponte joga de lado, o vagão inclinado puxa a tela */
      let alvo = 0; if (P.gbox && P.gbox.carro && P.gbox.carro.ev && P.gbox.carro.ev.inc) alvo = -(P.gbox.carro.ev.lado || -1) * P.gbox.carro.ev.inc * .55; if (est.ponte && est.ponte.rajada) alvo += est.ponte.rajada * .035; inclina += (alvo + Math.sin(W.t * 1.7) * .004 - inclina) * Math.min(1, dt * 4); { const alvoV = calmo || !vivo ? 0 : 5 + (API.on ? 3 : 0) + (dentroTunel() ? 2 : 0) + (P.g ? 0 : 2); veloz += (alvoV - veloz) * Math.min(1, dt * 2.5); }
      if (!calmo && vivo && P.g && P.gbox && P.gbox.carro) { const q = (Sv % 25) / 25; if (q < clack) { cam.shake = Math.max(cam.shake, .045); } }
      sons(dt, vivo, tun); avisosNovos(); if (!fimFeito && g.jogando && !g.jogando() && L.finish && P.p.z < L.finish.z + 2.5 && !P.morto && !RG.morte) { fimFeito = true; trava = { t: 0 }; som.estrondo && som.estrondo(.6, 3, 160); }
    },
    soltar() { if (dist0 != null) cam.dist = dist0; if (window.Trem.ativo === API) window.Trem.ativo = null; fis.step = passo0; city.breu = 0; city.sol = 1; if (som.serra) som.serra(0, 0, 0, 0); world.remove(grupo); fa.soltar(); fu.soltar(); fogo.soltar(); city.sonda.ligada = sonda0; if (img && img.trem) img.trem(null); for (const o of apagadas) o.visible = true; MT.despe(); if (envR) for (const k in envR) envR[k].dispose(); scene.environment = env0; for (const o of descarta) o.dispose && o.dispose(); for (const k in pool) pool[k].length = 0; },
  };
  /* onde se está: rua, túnel ou ponte. Muda o reflexo, a névoa, o fundo e a força do borrão */
  const env0 = scene.environment; let nada = 0, nevoa = .0016;
  function ambiente(dt, c, vivo) {
    luzDoDia(); city.sonda.ligada = false; const tun = aqui === 'tunel' || aqui === 'boca' && false, po = /^ponte/.test(aqui), q = Math.min(1, dt * 5), per = CN.NC * TL; U.uS.value = ((Sv % per) + per) % per; U.uPer.value = per; U.uTp.value = W.t % 1000; const tb = CN.tabela[aqui === 'fabrica' ? 'fabrica' : 'cidade']; if (RUA(aqui)) U.tRua.value = tb; U.uCid.value += ((RUA(aqui) ? 1 : 0) - U.uCid.value) * q; U.uPon.value += ((po ? 1 : 0) - U.uPon.value) * q; void tun;
    if (envR && envR.rua && !(city.breu > .5)) scene.environment = (U.uCid.value > .5 && aqui !== 'fabrica' ? envR.rua : envR.aberto).texture;
    const vPo = !!est.ponte; agua.visible = margens.visible = vPo && Sv - c.z > est.ponte.s0 - 500; chaoL.visible = !(vPo && Sv - c.z > est.ponte.s0 - 60 && Sv - c.z < est.ponte.s1 + 60); longe.position.set(0, 0, c.z); margens.position.set(0, 0, c.z + (vPo ? clamp((Sv - c.z - est.ponte.s0) * .5, -200, 260) : 0)); agua.position.x = c.x; agua.position.z = c.z; chaoL.position.z = c.z;
    nevoa += ((po ? .0007 : aqui === 'fabrica' ? .0026 : .0034) - nevoa) * q; city.neblina = nevoa; if (img && img.trem) img.trem({ v: calmo || !vivo && !trava ? 0 : .62, r: calmo || !vivo ? 0 : clamp(P.hs / 8.3, 0, 1.6) * .13 }); if ((nada -= dt) < 0) { nada = 1; if (g.hero) MT.veste(g.hero.root); }
  }
  const fimDescarrila = () => E.ev.descarrila.comp.cars.every(c => c.ev.off) || P.p.z < E.ev.descarrila.comp.z1 - 10 || P.p.x > X[0] + 2.5 && P.g;
  const dDesaba = () => { const d = est.desaba; if (!d) return 999; const z = Sv - d.s; return Math.max(0, P.p.z - z); };
  const alturaTela = () => (innerHeight || 600) / (2 * Math.tan(camera.fov * PI / 360));
  /* trens da contramão: passam nas linhas livres, de farol aceso, com buzina e o deslocamento de ar */
  let contraT = 3;
  function livreLinha(x, za, zb) { for (const C of Object.values(E.comps)) { if (Math.abs(C.x - x) > 1) continue; const a = (C.mov ? C.mov.amp * 2 + 3 : 0); if (C.z0 + a > zb && C.z1 - a < za) return false; } return true; }
  function contramao(dt, c) { contraT -= dt; for (const k of contras) { if (!k.ativo) continue; k.z += V * 1.9 * dt; k.G.position.set(k.x, 0, k.z); const fr = k.z; if (!k.ouviu && fr > c.z - 140) { k.ouviu = true; som.buzina && som.buzina(.8, clamp((k.x - c.x) / 8, -1, 1) * .6); } if (!k.passou && fr > c.z - 10) { k.passou = true; som.passaTrem && som.passaTrem(.9, clamp((k.x - c.x) / 6, -1, 1) * .8); if (!calmo && Math.abs(k.x - c.x) < 6) cam.shake = Math.max(cam.shake, .22); if (Math.abs(k.x - P.p.x) < 5 && P.g) P.v.x += Math.sign(P.p.x - k.x) * 1.2; } if (fr - k.len > c.z + 160) { k.ativo = false; k.G.visible = false; } }
    if (contraT <= 0) { contraT = rn(6, 11); const tun = dentroTunel(), cand = [0, 4].map(i => X[i]).filter(x => livreLinha(x, c.z + 150, c.z - 500)); const k = contras.find(q => !q.ativo); if (k && cand.length) { k.ativo = true; k.passou = k.ouviu = false; k.x = cand[(rn() * cand.length) | 0]; k.z = c.z - AHEAD - 40; k.G.visible = true; } } }
  function farol(bt, c) { let n = 0; const luz = (x, y, z, k) => { if (n >= farois.length) return; const s = farois[n++]; s.visible = true; s.position.set(x, y, z); s.scale.set(k, k, 1); }; for (const k of contras) if (k.ativo) for (const e of [-.8, .8]) luz(k.x + e, 2.2, k.z + .6, 1.4 + Math.min(4, (c.z - k.z) * .02)); if (bt && W.t < bt.tI) { const z = bt.zF + (W.t - bt.tI) * V * 2; for (const e of [-.8, .8]) luz(E.ev.batida.comp.x + e, 2.2, z + .6, 2 + Math.min(6, (c.z - z) * .02)); } for (let i = n; i < farois.length; i++) farois[i].visible = false; }
  function sons(dt, vivo, tun) { if (!som.serra) return; const k = vivo ? 1 : .4; tSom += dt; if (tSom > .1) { tSom = 0; som.serra(tun ? .16 : .08, (tun ? .75 : .5) * k, (tun ? .85 : .62) * k, est.ponte && est.ponte.rajada ? 1.5 : .3); }
    const q = (Sv % 25) / 25; if (q < clack && vivo) { for (const d of [0, .055]) som.toca && som.toca('metal', tun ? .05 : .03, .42, d, 900); } clack = q; if ((buzinaT -= dt) < 0 && buzinaT > -1) { buzinaT = -9; som.buzina && som.buzina(.5, 0); }
    if (est.descarrila && !fimDescarrila() && (rugido -= dt) < 0) { rugido = .45; som.toca && som.toca('raspa', .25, .5, 0, 2200); som.toca && som.toca('metal', .12, .6, .1, 1400); } }
  function avisosNovos() { for (const [k] of RG.avisos.splice(0)) { if (aviso[k]) continue; aviso[k] = 1; const a = avisos[k] || (E.ev[k] && avisos[E.ev[k].forma]); if (E.ev[k] && E.ev[k].forma) som.buzina && som.buzina(.9, 0); if (k === 'bateu') { som.estrondo && som.estrondo(1, 2.6, 120); som.toca && som.toca('metal', .8, .4, 0, 1200); continue; } if (k === 'desaba' || k === 'descarrila') som.estrondo && som.estrondo(.55, 2, 200); if (k === 'batida') som.buzina && som.buzina(1, 0); if (a && a[0] && g.toast) g.toast(a[0], a[1]); } }
  window.Trem.ativo = API; return API;
};
