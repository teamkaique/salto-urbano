/* Trem Fora de Controle (fase 19): parkour em cima de trens a 144 km/h. A pessoa troca de composição, atravessa vagões, escapa de um descarrilamento,
   passa por um túnel e uma ponte e salta antes da batida final.
   Como funciona: as composições andam juntas, então a física é montada no ritmo delas (o trem em que se pisa fica parado em relação à pessoa) e é o mundo
   que corre em volta: trilhos, postes, túnel, ponte e paisagem passam a 40 m/s (trem-vista.js), como na fase do trem de Uncharted 2.
   Os trens vizinhos andam de verdade em relação ao da pessoa (plataformas móveis da física): ganham e perdem distância, e um deles troca de trilho de tempos em tempos.
   Túnel, ponte e acidentes começam quando a pessoa passa por um ponto do trem (gat) e seguem um relógio próprio (trem-regras.js): é o mesmo em todo aparelho. */
window.Trem = function (T, q) {
  const { M, box, cyl, put, city, L, addBox, pt, D, trap, world } = q, PI = Math.PI, X = [-8.4, -4.2, 0, 4.2, 8.4], GAP = 1.0, V = 40, RITMO = 1.2; /* V: o mundo passa a 40 m/s (144 km/h). RITMO: quanto quem corre é mais rápido aqui do que nas outras corridas (10 contra 8,3 m/s) */
  const K = window.TremCarros(T, q), E = L.trem = { V, X, RITMO, K: V / 26 / RITMO, comps: {}, carros: [], movers: [], est: {}, ev: {}, cps: [], D, zonas: [] };
  const novo = (n, f) => { if (!M[n]) { M[n] = f(); if (city.compart) city.compart.add(M[n]); } return M[n]; };
  /* uma composição: vagões em fila, da traseira (zA) para a frente. o.mover: { ax, amp, per, ph, onda } faz o trem inteiro andar em relação aos outros.
     onda: troca de trilho; cada vagão anda com um atraso, como um trem fazendo a curva. o.solto: cada vagão numa camada (pode tombar ou cair) */
  function comp(nome, f, zA, lista, o = {}) {
    const x = typeof f === 'number' && Number.isInteger(f) ? X[f] : f, C = { nome, x, cars: [], o }; let z = zA;
    lista.forEach((it, i) => {
      const [tipo, oo = {}] = Array.isArray(it) ? it : [it, {}], lay = o.solto || o.mover && o.mover.onda ? nome + i : o.mover ? nome : '';
      const c = K.carro(tipo, x, z, { ...oo, viz: /^[NVWT]/.test(nome), i: i + (o.i0 || 0), ini: i === 0, fim: i === lista.length - 1, lay, tinta: oo.tinta || o.tinta }); c.comp = C; c.k = i; C.cars.push(c); E.carros.push(c); z = c.z1 - GAP;
      L.roofs.push({ x, y: c.top, z0: c.z0, z1: c.z1, w: 3, len: c.len, semMirante: true, trem: true });
    });
    C.z0 = zA; C.z1 = C.cars[C.cars.length - 1].z1; E.comps[nome] = C;
    if (o.mover) mover(C, o.mover); else if (o.solto) for (const c of C.cars) movel(c, 'z', 0, 0, PI / 2, 6); /* parado, mas pronto para se soltar do resto */
    return C;
  }
  /* liga as caixas de um vagão à física das plataformas móveis. c0 = g0 = amp: o desenho anda exatamente o que a caixa anda */
  function movel(c, ax, amp, w, ph, folga = 0, desloc = 0) {
    const g = new T.Object3D(); c.mov = []; for (const b of c.boxes) { b.type = 'move'; b.ax = ax; b.amp = Math.max(amp * 2, folga) + .2; const m = { b, g, ax, c0: desloc, g0: desloc, q: desloc, amp, w, w0: w, ph, d: 0, carro: c, trem: true }; L.movers.push(m); E.movers.push(m); c.mov.push(m); }
    c.ax = ax; return c;
  }
  function mover(C, o) { const w = PI * 2 / o.per; for (const c of C.cars) { const zc = (c.z0 + c.z1) / 2, ph = (o.ph || 0) + (o.onda ? -w / V * zc : 0); movel(c, o.ax, o.amp, w, ph, 0, o.onda ? o.amp : 0); } C.mov = o; }
  const ponto = (x, y, z, o = {}) => pt(x, y, z, o);
  const sobre = (c, f, dx = 0, o = {}) => { const z = c.z0 + (c.z1 - c.z0) * f; ponto(c.x + dx, o.y ?? c.top, z, { carro: c, ...o }); return z; };
  const moedas = (c, f0, f1, n, dx = 0, h = 1.1, y) => { for (let i = 0; i < n; i++) { const z = c.z0 + (c.z1 - c.z0) * (f0 + (f1 - f0) * (n > 1 ? i / (n - 1) : 0)); q.B.coin(c.x + dx, (y ?? c.top) + h, z); } };
  const arco = (a, b, n = 3, alto = 1.6) => { for (let i = 1; i <= n; i++) { const t = i / (n + 1); q.B.coin(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 1.1 + alto * Math.sin(PI * t), a[2] + (b[2] - a[2]) * t); } };
  /* posto de volta: bandeira presa no teto do vagão parado */
  function posto(c, f, dx = .9) {
    const z = c.z0 + (c.z1 - c.z0) * f, y = c.top, xx = c.x + dx; put(M.pole || M.steel, cyl(.035, 2.4, 8), xx, y + 1.2, z); put(M.conc || M.steel, cyl(.22, .12, 14), xx, y + .06, z);
    const fl = new T.Mesh(new T.PlaneGeometry(1, .62, 10, 4), new T.MeshStandardMaterial({ color: city.C('#d23a1f'), side: T.DoubleSide, roughness: .85 })); fl.position.set(xx - .52, y + 2.1, z); fl.castShadow = true; world.add(fl);
    L.cps.push({ x: c.x, y, z, flag: fl, on: false }); E.cps.push(z); return z;
  }
  /* chegada em cima da plataforma de resgate */
  function chegada(c, f) {
    const z = c.z0 + (c.z1 - c.z0) * f, y = c.top, hw = 1.2; for (const e of [-1, 1]) { put(M.steel, cyl(.05, 3.6, 8), c.x + e * hw, y + 1.8, z); put(M.hazard || M.steel, box(.3, .3, .3), c.x + e * hw, y + .15, z); }
    put(M.check || M.steel, new T.BoxGeometry(hw * 2, .6, .06), c.x, y + 3.3, z); L.finish = { x: c.x, y, z, w: 2.8 }; ponto(c.x, y, z - .8, { fim: true, carro: c });
  }
  /* o chão entre os trilhos: quem cai do trem a 144 km/h não volta (conferido em trem-regras.js, sem armadilha, para não travar o rolamento) */
  E.chaoY = .5; const HT = window.Trem.TUNEL.teto;
  return {
    trem: comp, carroT: (...a) => K.carro(...a), ponto, sobre, moedas, arco, posto, chegada, comp: n => E.comps[n], X, V, nivel: D,
    /* evento com relógio próprio: tipo, ponto de disparo e parâmetros (trem-regras.js lê) */
    evento(tipo, o) { E.ev[tipo] = { tipo, ...o }; return q.B; },
    zona(z, tipo) { E.zonas.push({ z, tipo }); return q.B; },
    /* armadilhas que leem o estado do relógio (E.est): vigas do túnel, boca estreita, vento da ponte e vagões que tombam na linha ao lado */
    perigos() {
      /* cada armadilha fica longe (z = 1e7) até o perigo chegar perto da pessoa; trem-regras.js a traz para junto dela */
      const S = t => V * t, est = E.est, R = 14;
      E.tViga = trap('vigaT', 1e7, R, () => !!est.tunel, (t, p) => { const u = est.tunel, s = S(t) - p.z, k = Math.round((s - u.v0) / u.passo), sv = u.v0 + k * u.passo, z = S(t) - sv; if (sv < u.v0 - 1 || sv > u.v1 || Math.abs(z - p.z) > 4 || (est.graca && Math.abs(sv - est.graca.s) < 60 * E.K && t < est.graca.t)) return [0, -99, 0, 0, -98, 0]; return [-30, u.y0, z - .32, 30, u.y1, z + .32]; }, {});
      E.tEstreito = trap('estreito', 1e7, R, () => !!est.estreito, (t, p) => { const u = est.estreito, zA = S(t) - u.s0, zB = S(t) - u.s1; return [u.x - 1.9, 4.3, Math.min(zA, zB), u.x + 1.9, 9, Math.max(zA, zB)]; }, {});
      E.tVento = trap('vento', 1e7, R, () => !!(est.ponte && est.ponte.rajada), (t, p) => { const u = est.ponte, s = S(t) - p.z; return s > u.s0 && s < u.s1 ? [-40, 0, -1e5, 40, 40, 1e5] : [0, -99, 0, 0, -98, 0]; }, { forca: 0 });
      /* viadutos baixos e pórticos da rede que caíram em cima dos trens: vêm de frente no ritmo do mundo; abaixar, pular ou trocar de trem */
      E.tObst = trap('obst', 1e7, R, () => true, (t, p) => { let m = null, dm = 4; for (const k in est) { const u = est[k]; if (!u || !u.obst) continue; const z = S(t) - u.s; if (Math.abs(z - p.z) < dm && p.x > u.xa - .4 && p.x < u.xb + .4 && !(est.graca && t < est.graca.t && Math.abs(u.s - est.graca.s) < 60 * E.K)) { dm = Math.abs(z - p.z); m = [u.xa, u.y0, z - u.dz / 2, u.xb, u.yt || u.y1, z + u.dz / 2]; } } return m || [0, -99, 0, 0, -98, 0]; }, {});
      /* paredes, teto e pilares de verdade: o túnel e o ramal estreito têm colisão, para o corpo e para a câmera. As caixas cobrem o percurso inteiro
         e trem-regras.js põe cada uma no trecho em que o túnel está naquele instante (fora dele ficam longe e desligadas) */
      const sol = (tipo, a, b2, y0, y1) => { const k = addBox(a, y0, -1800, b2, y1, 140, null, { grab: false, surf: 'conc' }); Object.assign(k, { off: true, solido: tipo, x0: a, x1: b2 }); return k; }, xr = E.ev.estreito ? E.ev.estreito.x : X[1];
      E.solidos = [sol('tunel', -14.4, -12.0, 0, HT + 1.8), sol('tunel', 12.0, 14.4, 0, HT + 1.8), sol('tunel', -14.4, 14.4, HT, HT + 1.8),
        sol('ramal', xr - 2.32, xr - 1.88, 0, 8.1), sol('ramal', xr + 1.88, xr + 2.32, 0, 8.1), sol('ramal', xr - 2.32, xr + 2.32, 4.42, 8.1),
      sol('ponte', -12.0, -11.25, -1, 10.4), sol('ponte', 11.25, 12.0, -1, 10.4), sol('ponte', -12.0, 12.0, 9.3, 10.4)];
      E.tTomba = trap('tombou', 1e7, R, () => !!(est.batida && est.batida.caindo.length), (t, p) => { for (const k of est.batida.caindo) if (p.z < k.z0 + .4 && p.z > k.z1 - .4) return [k.xa, 3.6, k.z1, k.xb, 8, k.z0]; return [0, -99, 0, 0, -98, 0]; }, {});
      return q.B;
    },
  };
};

/* túnel: altura do teto e das luminárias penduradas; o desenho, a luz, as paredes e os testes leem daqui */
window.Trem.TUNEL = { teto: 14, luz: 11.6 };
window.Trem.FASE = { name: 'Trem Fora de Controle', lema: 'Seis trens, uma linha e nenhum freio', hab: 'Troque de trem em movimento, fuja do descarrilamento e salte antes da batida', time: 300, hour: 17.0, dia: .003, ceu: 'serra', semente: 91, livre: true, trem: true, build: B => {
  const D = B.nivel, X = B.X, dif = (a, b, c) => [a, b, c][D], gap = 1.0;
  /* SO: a sorte dos acidentes (sorteio.js). 0 é a versão de sempre; o percurso, os postos e a chegada são os mesmos em todas */
  const SO = window.Sorteio ? window.Trem.FASE.sorte | 0 : 0, so = SO ? window.Sorteio.gera(SO, 19) : () => 0;
  /* --------- 1. INÍCIO: no teto do expresso de passageiros, já correndo --------- */
  const A = B.trem('A', 2, 8, [['pass', { lanterna: true, teto: [['ant', .45, -.8], ['panto', .78]] }], ['pass', { teto: [['ac', .25], ['elev', .58], ['cabo', .86]] }], ['pass', { teto: [['fan', .15, .5], ['ac', .38], ['elev', .66, 0, { l: 4.2 }], ['ant', .9, -.6]] }], ['dd', { teto: [['ac', .3, 0], ['resist', .58], ['fan', .82, .6]] }],
    ['pass', { teto: [['cabo', .22], ['elev', .48, 0, { h: 1.05 }], ['ac', .74], ['ant', .92, -.6]] }], ['pass', { teto: [['resist', .2], ['ac', .48], ['fan', .72, -.5], ['panto', .9]] }], ['pass', { teto: [['ac', .3], ['elev', .6], ['cabo', .86]] }], ['loco', { tinta: 'tAzul', liga: false }]]);
  /* vizinhos do começo: um cargueiro que ganha e perde terreno do lado esquerdo e o cargueiro fechado da direita, que é para onde se vai */
  /* as cinco linhas ocupadas desde o começo: tanques à esquerda e porta-contêineres altos à direita, cada um no seu ritmo */
  B.trem('N0', 0, 30, ['tank', ['tank', { tinta: 'tPreto' }], 'gond', 'tank', ['tank', { tinta: 'tPreto' }], ['loco', { tinta: 'tVerde' }]], { mover: { ax: 'z', amp: 10, per: 13, ph: 3 } });
  B.trem('N4', 4, 42, ['stack', 'stack', 'stack', 'stack', 'stack', ['loco', { tinta: 'tAmar' }]], { mover: { ax: 'z', amp: 8, per: 9.5, ph: .5 } });
  B.trem('N1', 1, 30, [['pass', { teto: [['ac', .3], ['fan', .8]] }], ['pass', { teto: [['resist', .5]] }], 'pass', ['pass', { teto: [['ac', .6], ['barra', .25]] }], ['pass', { teto: [['fan', .4]] }], 'loco'], { mover: { ax: 'z', amp: 9, per: 11, ph: 1 } });
  B.trem('N5', 3, 34, [['pass', { teto: [['ac', .5]] }], ['pass', { teto: [['fan', .3], ['barra', .7]] }], ['pass', { teto: [['resist', .6]] }], ['pass', { teto: [['ac', .4]] }], ['pass', { teto: [['fan', .6]] }]], { mover: { ax: 'z', amp: 2, per: 9, ph: 4 } });
  const Bx = B.trem('B', 3, -96, ['box', 'box', ['box', { tinta: 'tFerr' }], 'box', 'box', ['box', { tinta: 'tVerde' }], 'box', 'box', ['loco', { tinta: 'tAmar' }]], { mover: { ax: 'z', amp: dif(3.5, 4.5, 5.5), per: 7.5, ph: 2 } });
  const a = A.cars; B.posto(a[2], .35); B.moedas(a[0], .35, .95, 4); B.moedas(a[1], .1, .55, 4); B.moedas(a[2], .55, .95, 3); B.moedas(a[3], .05, .3, 3); B.moedas(a[4], .45, .5, 1, 0, 1.6); B.moedas(a[5], .3, .7, 4); B.moedas(a[6], .1, .3, 3);
  for (const [c, fs] of [[a[0], [.3, .9]], [a[1], [.12, .5, .85]], [a[2], [.12, .4, .65, .92]], [a[3], [.15, .55, .9]], [a[4], [.15, .45, .8, .97]], [a[5], [.1, .35, .65, .95]], [a[6], [.2, .6, .95]], [a[7], [.3, .7]]]) for (const f of fs) B.sobre(c, f);
  /* troca 1: da locomotiva do expresso para o cargueiro fechado da direita. O vão abre e fecha com o balanço dos dois */
  B.sobre(Bx.cars[4], .55, 0, { troca: 1 }); B.sobre(Bx.cars[5], .2); B.sobre(Bx.cars[5], .7); B.sobre(Bx.cars[6], .3); B.sobre(Bx.cars[6], .8); B.sobre(Bx.cars[7], .4);
  /* --------- 2. TROCA ENTRE TRENS: cinco linhas, alturas e velocidades diferentes --------- */
  const C = B.trem('C', 4, -196, ['stack', 'stack', 'stack', 'stack', 'stack', 'stack', 'stack', 'stack'], { mover: { ax: 'z', amp: dif(3, 4, 5), per: 8.5, ph: 0 } });
  const E = B.trem('E', 3, -298, [['flat', { carga: [['cont', .3], ['cont', .72]] }], ['flat', { carga: [['caixas', .25], ['cont', .7]] }], ['flat', { carga: [['cont12', .5]] }], ['flat', { carga: [['tubos', .3], ['cont', .74]] }], ['flat', { carga: [['cont', .28], ['caixas', .72]] }], ['flat', { carga: [['trator', .5]] }]]);
  const Dk = B.trem('D', 2, -380, [['tank', { tinta: 'tPreto' }], ['tank', { tinta: 'tBranco' }], ['tank', { tinta: 'tPreto' }], ['tank', { tinta: 'tBranco' }], ['tank', { tinta: 'tPreto' }], ['tank', { tinta: 'tPreto' }], ['tank', { tinta: 'tBranco' }]]);
  const F = B.trem('F', 1, -462, ['gond', 'gond', 'gond', 'gond', 'gond', ['gond', { tinta: 'tMarrom' }]], { mover: { ax: 'z', amp: dif(2.5, 3.2, 4), per: 8.5, ph: 4 } });
  B.trem('N2', 0, -150, ['box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'box', 'loco'], { mover: { ax: 'z', amp: 14, per: 15, ph: 3 } });
  for (const [c, f] of [[C.cars[1], .5], [C.cars[2], .5], [C.cars[3], .5], [C.cars[4], .5]]) B.sobre(c, f, 0, { troca: 1 });
  const e = E.cars; B.sobre(e[0], .7, 0, { y: 3.9, troca: 1 }); B.posto(e[0], .92, .7); B.sobre(e[1], .7, 0, { y: 3.9 }); B.sobre(e[1], .9); B.sobre(e[2], .2, 0, { y: 3.9 }); B.sobre(e[2], .8, 0, { y: 3.9 }); B.sobre(e[3], .74, 0, { y: 3.9 });
  B.moedas(e[0], .62, .82, 3, 0, 1.1, 3.9); B.moedas(e[2], .1, .9, 6, 0, 1.1, 3.9);
  const d = Dk.cars; B.sobre(d[0], .2, 0, { troca: 1 }); for (const [c, fs] of [[d[0], [.4, .8]], [d[1], [.2, .6, .9]], [d[2], [.2, .6, .9]], [d[3], [.2, .6, .9]], [d[4], [.2, .65]]]) for (const f of fs) B.sobre(c, f); B.moedas(d[1], .1, .9, 5); B.moedas(d[3], .1, .9, 5);
  const fg = F.cars; B.sobre(fg[1], .6, 0, { y: 1.15, troca: 1 }); for (const [c, fs] of [[fg[2], [.2, .8]], [fg[3], [.2, .8]], [fg[4], [.2, .8]], [fg[5], [.3]]]) for (const f of fs) B.sobre(c, f, 0, { y: 1.15 });
  /* --------- 3. DESCARRILAMENTO: o cargueiro da ponta esquerda sai do trilho de trás para a frente, e o engate do meio arrebenta --------- */
  const G = B.trem('G', 0, -540, [['hopper', { tinta: 'tVerde' }], 'tank', 'box', 'hopper', ['box', { tinta: 'tFerr' }], ['tank', { tinta: 'tBranco' }], 'hopper', 'box', 'tank', ['hopper', { tinta: 'tVerde' }], 'box', ['loco', { tinta: 'tGraf' }]], { solto: true });
  const g = G.cars; B.sobre(g[0], .4, 0, { troca: 1 }); B.posto(g[0], .55, .8); for (const [c, fs] of [[g[1], [.3, .7]], [g[2], [.3, .7]], [g[3], [.3, .7]], [g[4], [.3, .7]], [g[5], [.3, .7]], [g[6], [.3, .75]], [g[7], [.2, .6]], [g[8], [.3]]]) for (const f of fs) B.sobre(c, f);
  B.moedas(g[1], .2, .8, 4, 0, 1.1); B.moedas(g[3], .2, .8, 4); B.moedas(g[6], .2, .8, 4); /* sorte: que engate arrebenta */ const kS = SO ? 5 + Math.floor(so() * 2.99) : 6;
  B.evento('descarrila', { gat: g[1].z0 - 4, comp: G, v: dif(5.0, 6.0, 6.9), folga: 0, separa: { gat: g[kS - 1].z1 + 26, k: kS, max: dif(2.4, 3.0, 3.4), t: 1.6 } });
  /* --------- 4. TÚNEL: vigas baixas, um ramal estreito na linha da esquerda e trens na contramão --------- */
  const H = B.trem('H', 1, -700, [['pass', { teto: [['ac', .55]] }], ['pass', { int: true, rombo: .3, malas: [[.62, .55]] }], ['pass', { int: true, escotilha: .8, malas: [[.3, .6]] }], ['pass', { teto: [['ac', .45], ['ant', .8, .6]] }], ['pass', { teto: [['fan', .3], ['ac', .7]] }], ['dd', { teto: [['ac', .5]] }], 'pass', ['loco', { tinta: 'tVerm', liga: false }]]);
  const h = H.cars; B.sobre(h[0], .3, 0, { troca: 1 }); B.posto(h[0], .25, -.9); B.sobre(h[0], .75); B.sobre(h[1], .3, 0, { y: 1.25, dentro: 1 }); B.sobre(h[1], .7, 0, { y: 1.25 }); B.sobre(h[1], .96, 0, { y: 1.25 }); B.sobre(h[2], .2, 0, { y: 1.25 }); B.sobre(h[2], .6, 0, { y: 1.25 });
  B.sobre(h[2], .8, .55, { y: 2.3 }); B.sobre(h[2], .9); B.sobre(h[3], .3); B.sobre(h[3], .65); B.moedas(h[1], .4, .9, 5, 0, 1.0, 1.25); B.moedas(h[2], .1, .55, 4, 0, 1.0, 1.25);
  const I = B.trem('I', 2, -800, ['box', ['box', { tinta: 'tVerde' }], 'box', 'box', ['box', { tinta: 'tFerr' }], 'box', 'box', 'box', ['box', { tinta: 'tVerde' }], ['loco', { tinta: 'tAmar' }]], { mover: { ax: 'z', amp: dif(2.5, 3.5, 4.2), per: 9, ph: 5 } });
  for (const [c, fs] of [[I.cars[2], [.5]], [I.cars[3], [.3, .8]], [I.cars[4], [.3, .8]], [I.cars[5], [.3, .8]], [I.cars[6], [.3, .8]], [I.cars[7], [.4]]]) for (const f of fs) B.sobre(c, f, 0, c === I.cars[2] ? { troca: 1 } : {});
  const J = B.trem('J', 3, -930, [['pass', { teto: [['ant', .7, -.6]] }], ['pass', { teto: [['ac', .4]] }], ['pass', { teto: [['fan', .3], ['ac', .65]] }], ['pass', { teto: [['ac', .5]] }], ['pass', { teto: [['cabo', .5]] }], ['pass', { teto: [['ac', .4]] }], 'pass', ['loco', { tinta: 'tVerm', liga: false }]], { solto: true });
  const j = J.cars; B.sobre(j[0], .4, 0, { troca: 1 }); B.posto(j[0], .3, .9); for (const [c, fs] of [[j[0], [.85]], [j[1], [.2, .75]], [j[2], [.15, .5, .9]], [j[3], [.25]]]) for (const f of fs) B.sobre(c, f); B.moedas(j[1], .4, .95, 4); B.moedas(j[2], .55, .85, 3);
  B.evento('tunel', { gat: h[0].z0 - 12, lead: 320, comp0: h[0].z0, fim: j[3].z0, passo: dif(84, 70, 60), y0: 5.15, y1: 6.6 });
  B.evento('estreito', { gat: h[3].z0, lead: 360, len: 230, x: X[1], comp: H });
  /* --------- 5. PONTE: vento lateral, a linha da direita cede e um salto longo entre composições --------- */
  const Kc = B.trem('K', 2, -1040, ['stack', 'stack', 'stack', 'stack', 'stack', 'stack', 'stack', 'stack', 'stack'], {});
  const k = Kc.cars; B.sobre(k[0], .5, 0, { troca: 1 }); B.posto(k[0], .5, .7); for (const c of k.slice(1)) B.sobre(c, .5); B.moedas(k[2], .2, .8, 3); B.moedas(k[5], .2, .8, 3);
  B.trem('N3', 4, -1000, [['flat', { carga: [['tora', .5]] }], ['flat', { carga: [['tora', .5]] }], ['flat', { carga: [['tubos', .5]] }], ['flat', { carga: [['tora', .5]] }], ['flat', { carga: [['tora', .5]] }], ['flat', { carga: [['cont12', .5]] }], 'loco'], { mover: { ax: 'z', amp: 6, per: 10, ph: 1 } });
  B.evento('ponte', { gat: j[3].z1, lead: 280, fim: Kc.z1 + 14, rajada: { per: dif(7.5, 6.2, 5.2), dura: dif(1.6, 2.0, 2.3), forca: dif(3.0, 4.4, 5.8) } });
  B.evento('desaba', { gat: j[2].z1 - 4, lead: dif(330, 300, 280), comp: J, x: X[3] });
  /* --------- 6. FINAL: o expresso da linha do meio bate de frente; os vagões tombam na linha da esquerda; salto final para a plataforma de resgate --------- */
  const Pz = Kc.z1 - dif(5.6, 6.4, 7.0);
  const Pc = B.trem('P', 2, Pz, [['pass', { teto: [['ac', .5]] }], ['pass', { teto: [['ant', .4, .6], ['ac', .7]] }], ['pass', { teto: [['ac', .4]] }], ['pass'], ['loco', { tinta: 'tAzul', liga: false }]], { solto: true });
  const Lc = B.trem('L', 1, Pz - 6, [['pass', { teto: [['ac', .35], ['cabo', .75]] }], ['pass', { teto: [['caixa', .3, -.4, { h: .9 }], ['ac', .6], ['caixa', .85, .5, { h: 1.2, w: 1.1 }]] }], ['pass', { teto: [['cabo', .25], ['ac', .55], ['fan', .85, .4]] }], ['pass', { teto: [['ac', .35], ['ant', .7, -.5]] }], ['loco', { tinta: 'tGraf', liga: false }]]);
  const Mc = B.trem('M', 0, Lc.z1 - dif(5.5, 6.2, 6.8), [['flat', { carga: [['caixas', .85]] }], ['flat'], ['loco', { tinta: 'tAmar' }]]);
  const p = Pc.cars, l = Lc.cars, m = Mc.cars; B.sobre(p[0], .1, 0, { salto: 1 }); B.sobre(p[0], .5); B.sobre(p[0], .85); B.sobre(l[0], .2, 0, { troca: 1 }); for (const [c, fs] of [[l[0], [.55, .95]], [l[1], [.15, .45, .72, .95]], [l[2], [.1, .4, .7, .95]], [l[3], [.2, .5, .8]], [l[4], [.3, .75]]]) for (const f of fs) B.sobre(c, f);
  B.moedas(l[1], .05, .2, 3); B.moedas(l[2], .55, .6, 2, 0, 1.4); B.moedas(l[3], .3, .9, 4); B.arco([X[1], l[4].top, l[4].z1 + .5], [X[0], 1.3, m[0].z0 - 3], 4, 2);
  B.chegada(m[0], .55);
  B.evento('batida', { gat: p[0].z0 - 6, comp: Pc, antes: dif(6.4, 5.4, 4.6), onda: dif(7.5, 9.5, 11.5), lados: SO ? [[-1, 1, -1, -1, 1], [1, -1, 1, -1, -1], [-1, -1, 1, -1, 1], [1, -1, -1, 1, -1]][Math.floor(so() * 4)] : [-1, 1, -1, -1, 1], vaoL: X[1] });
  /* obstáculos que vêm de frente: o primeiro só ensina; o segundo tira quem está nos contêineres; os pórticos caídos pedem pulo ou deslize */
  const VI = { tipo: 'obst', forma: 'viaduto', y0: 5.85, y1: 7.6, yt: 9.8, xa: -14, xb: 14, dz: 7 }; /* yt: em cima do viaduto passam carro e caminhão, ninguém pula por cima */
  B.evento('obst1', { ...VI, cai: 'caminhao', gat: a[1].z0, lead: 230 });
  B.evento('obst2', { ...VI, cai: 'passarela', xb: X[3] + 1.8, gat: Bx.cars[6].z0, lead: dif(240, 220, 200) }); /* passarela de sinais sobre as quatro linhas da esquerda: no cargueiro fechado se desliza; os contêineres passam ao lado dela */ /* chega enquanto o cargueiro fechado ainda corre ao lado dos contêineres: dá para descer nele e deslizar */
  B.evento('obst3', { tipo: 'obst', forma: 'portico', cai: 'guindaste', gat: d[1].z0, lead: dif(230, 210, 190), y0: 4.5, y1: 4.9, xa: X[2] - 2.2, xb: X[4] + 2.2, dz: .55 });
  B.evento('obst4', { tipo: 'obst', forma: 'portico', cai: 'rede', gat: l[1].z0, lead: dif(220, 200, 185), y0: 4.3, y1: 4.7, xa: X[1] - 2.2, xb: X[1] + 2.2, dz: .55 });
  /* as linhas que sobrariam vazias levam composições curtas, coladas nas vizinhas: não há campo aberto em volta, e servem de caminho para quem inventar o seu */
  /* sorte: um terceiro trem da ponta direita também capota, cada vez num trecho */
  let T3 = null; const capota = SO ? ['V40', 'W40', 'W50'][Math.floor(so() * 3)] : '';
  const enche = (n, f, zA, zB, l, amp, per, ph) => { const LEN = { pass: 22, dd: 22, box: 17, hopper: 15, stack: 14, tank: 16, gond: 16, flat: 18, loco: 20 }; let z = zA, parte = 0, cars = [], ini = zA; const fecha = () => { if (cars.length) capota === n + parte ? (T3 = B.trem(n + parte++, f, ini, cars, { solto: true })) : B.trem(n + parte++, f, ini, cars, { mover: { ax: 'z', amp, per, ph: ph + parte * 1.7 } }); cars = []; }; for (let i = 0; ; i++) { const t = l[i % l.length], q = (Array.isArray(t) ? LEN[t[0]] : LEN[t]) + 1; if (z - q < zB) break; cars.push(t); z -= q; if (cars.length === 5) { fecha(); z -= amp * 4 + 1; ini = z; } } fecha(); };
  const ps = (...t) => ['pass', { teto: t }];
  enche('V1', 1, -130, -448, [ps(['ac', .4]), 'dd', ps(['fan', .3], ['ac', .7]), 'pass', ps(['barra', .5])], 1, 8, 0);
  /* duas composições vizinhas capotam bem à frente de quem corre: vagão por vagão sai do trilho, voa e passa rolando ao lado */
  /* sorte: a ordem dos vagões muda, então muda quem explode e quando */ const baralha = l => { if (SO) for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(so() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const T1 = B.trem('T1', 1, -574, baralha(['gond', 'tank', ['box', { tinta: 'tVerde' }], ['tank', { tinta: 'tBranco' }], 'box', ['gond', { tinta: 'tMarrom' }]]), { solto: true }), T2 = B.trem('T2', 4, -432, baralha(['stack', 'tank', 'box', ['tank', { tinta: 'tPreto' }], 'stack']), { solto: true });
  B.evento('tomba1', { tipo: 'tomba', comp: T1, gat: g[1].z0 - 5, perto: SO ? 38 + so() * 16 : 46, lado: 1 }); B.evento('tomba2', { tipo: 'tomba', comp: T2, gat: d[1].z0 - 4, perto: SO ? 34 + so() * 14 : 40, lado: 1 });
  enche('V2', 2, -250, -368, [ps(['ac', .3]), ps(['resist', .6]), 'dd', 'pass'], 1, 9, 1); enche('W2', 2, -512, -786, ['box', ['box', { tinta: 'tVerde' }], ps(['ac', .5]), 'box', 'dd'], 1.2, 9, 2);
  enche('V5', 3, -426, -466, [ps(['ac', .5]), 'box'], .6, 9, 2); enche('V3', 3, -470, -915, [ps(['ac', .5]), 'box', ps(['fan', .4]), 'dd', ['box', { tinta: 'tFerr' }]], 1.2, 10, 3);
  enche('V4', 4, -76, -182, ['pass', ps(['ac', .5]), 'pass', 'dd'], 1, 8, 2); enche('V6', 1, -1006, -1172, ['pass', ps(['ac', .5]), 'dd', ps(['fan', .4])], 1, 9, 1); enche('V7', 4, -1146, -1290, ['pass', ps(['ac', .4]), 'dd'], 1, 9, 3); enche('W4', 4, -328, -424, ['stack', 'pass', 'hopper', 'dd', 'box'], 1.5, 11, 4); enche('W5', 4, T2.z1 - 8, -690, ['pass', 'hopper', 'dd', 'box'], 1.5, 11, 4);
  if (T3) B.evento('tomba3', { tipo: 'tomba', comp: T3, gat: T3.cars[0].z0 + 70, perto: 44, lado: 1 });
  B.zona(40, 'cidade').zona(-430, 'fabrica').zona(-900, 'fabrica').zona(-1100, 'cidade');
  B.perigos();
} };
