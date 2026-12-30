/* Física do corredor: passo fixo, colisões e máquina de estados. Não depende do 3D, então pode ser testada sozinha.
   Estados: chao, desliza, rola, vault, ar, queda, parede (wall run), sobe (wall climb), agarra, escala, cabo (tirolesa), barra. */
window.Fisica = function () {
  const R = .33, HS = 1.75, HL = .85, HB = 1.0, DEGRAU = .45, REACH = 1.95, CELL = 4; let G = 30, RUN = 8.3, JUMP = 11.4, J0 = 10.7, KJ = 1;
  /* a aventura usa um corpo mais pesado: corre menos, sobe menos e fica preso ao apoio que escolheu */
  function modo(av) { W.av = !!av; /* 'livre' é a cidade aberta: os apoios da aventura com o fôlego das corridas */ [G, RUN, JUMP, J0, KJ] = av === 'desce' ? [25, 8.6, 9.6, 8.6, .95] : av === 'trem' ? [30, 10, 11.4, 10.7, 1] : av === 'livre' ? [27, 8.1, 10.9, 10.1, .96] : av ? [25, 7.2, 9.9, 9.2, .91] : [30, 8.3, 11.4, 10.7, 1]; W.fluxo = false; if (av === 'desce' || av === 'trem') { W.av = false; av = false; } /* 'trem': as corridas, com o passo mais largo de quem foge em cima de um trem sem freio */ W.terr = null; if (!av) { W.foco = null; W.guarda = false; } }
  const HAB0 = { folego: 0, duplo: 0, maos: 0, pouso: 0, colete: 0 };
  /* acessórios equipados: tudo zero quando não há nenhum. ader = quanto a mais a parede de metal ou vidro segura; par e asa = descida por segundo; jato = segundos de empuxo; gancho = alcance */
  const EQ0 = { salto: 0, ader: 0, par: 0, asa: 0, jato: 0, jatoV: 3, gancho: 0, cargas: 0, escV: 60, bici: 0, biciP: 1, moto: 0 };
  const W = { hab: HAB0, eq: EQ0, esc: 0, escT: 0, ancoras: [], correntes: [], mira: null, trilho: null, dupla: false, coletes: 0, av: false, fluxo: false, terr: null, guarda: false, foco: null, postes: [], beirais: [], assist: true, boxes: [], movers: [], cells: new Map(), placas: [], traps: [], cabos: [], barras: [], letal: false, t: 0, mute: false, on: () => {}, erros: 0 };
  const P = {};
  const emit = (id, d) => { if (!W.mute) W.on(id, d || {}); };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const lerpA = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };
  const outro = ax => ax === 'x' ? 'z' : 'x', virar = (ax, s) => ax === 'x' ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : (s > 0 ? 0 : Math.PI);

  /* ---------- mundo ---------- */
  function build(boxes, movers, x = {}) {
    W.coletes = 0; W.esc = W.eq.cargas; W.escT = 0; W.ancoras = x.ancoras || []; W.correntes = x.correntes || []; W.dupla = !!x.dupla; W.boxes = boxes; W.movers = movers; W.cells.clear(); W.t = 0; W.traps = x.traps || []; W.cabos = x.cabos || []; W.barras = x.barras || []; W.ferido = x.ferido; W.postes = x.postes || []; W.beirais = x.beirais || []; W.placas = boxes.filter(b => b.type === 'placa'); W.placas.forEach((b, i) => { b.id = i; b.off = false; });
    const M = 9; if (W.dupla) for (const b of boxes) { // cidade aberta: a busca é por quadra nos dois eixos, senão cada passo olharia a cidade inteira de lado a lado
      const ex = b.type === 'move' && b.ax === 'x' ? b.amp + .1 : 0, ez = b.type === 'move' && b.ax === 'z' ? b.amp + .1 : 0, i0 = Math.floor((b.minx - M - ex) / CELD), i1 = Math.floor((b.maxx + M + ex) / CELD), k0 = Math.floor((b.minz - M - ez) / CELD), k1 = Math.floor((b.maxz + M + ez) / CELD);
      for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const c = i * 65536 + k; let l = W.cells.get(c); if (!l) W.cells.set(c, l = []); l.push(b); }
    } else for (const b of boxes) {
      const e = b.type === 'move' ? b.amp + .1 : 0, a = Math.floor((b.minz - M - (b.ax === 'z' ? e : 0)) / CELL), c = Math.floor((b.maxz + M + (b.ax === 'z' ? e : 0)) / CELL);
      for (let k = a; k <= c; k++) { let l = W.cells.get(k); if (!l) W.cells.set(k, l = []); l.push(b); }
    }
    for (const m of movers) { m.lo = m.b['min' + m.ax] - m.c0; m.hi = m.b['max' + m.ax] - m.c0; } setMovers(0);
  }
  const NADA = [], CELD = 6, perto = (z, x = P.p.x) => W.cells.get(W.dupla ? Math.floor(x / CELD) * 65536 + Math.floor(z / CELD) : Math.floor(z / CELL)) || NADA;
  let near = NADA;
  function setMovers(t) { for (const m of W.movers) { const q = m.c0 + Math.sin(t * m.w + m.ph) * m.amp, d = q - m.q; m.q = q; m.b['min' + m.ax] = q + m.lo; m.b['max' + m.ax] = q + m.hi; m.d = d; } }
  /* placas que caem: o tempo do toque fica no estado do corredor, então pode ser salvo e refeito */
  const CAI = 3.2; function setPlacas() { for (const b of W.placas) { const t = P.pl && P.pl[b.id]; b.off = false; b.toque = t === undefined ? -1 : W.t - t; if (b.toque > b.dura + CAI) { delete P.pl[b.id]; b.toque = -1; } else if (b.toque > b.dura) b.off = true; } }
  /* altura da superfície: em rampas varia ao longo do eixo */
  function topo(b, x, z) { const s = b.sl; if (!s) return b.maxy; const v = s.ax === 'x' ? x : z, a = b['min' + s.ax], c = b['max' + s.ax]; return s.a + (s.b - s.a) * clamp((v - a) / (c - a), 0, 1); }
  /* colisor em pé com a planta redonda: nas quinas conta a distância até o canto, não o quadrado em volta do corpo */
  const overlap = (px, py, pz, h, b) => {
    if (b.off || px + R <= b.minx || px - R >= b.maxx || py + h <= b.miny || pz + R <= b.minz || pz - R >= b.maxz || py >= topo(b, px, pz)) return false;
    const dx = px < b.minx ? b.minx - px : px > b.maxx ? px - b.maxx : 0, dz = pz < b.minz ? b.minz - pz : pz > b.maxz ? pz - b.maxz : 0; return !(dx && dz) || dx * dx + dz * dz < R * R;
  };
  function any(px, py, pz, h) { for (const b of near) if (overlap(px, py, pz, h, b)) return b; return null; }
  function floorY(x, y, z) { let g = -999; for (const b of perto(z, x)) if (!b.off && x > b.minx && x < b.maxx && z > b.minz && z < b.maxz) { const t = topo(b, x, z); if (t <= y + .05 && t > g) g = t; } if (W.terr) { const t = W.terr.h(x, z); if (t <= y + .05 && t > g) g = t; } return g; }
  /* chão sob o corpo inteiro (com a largura dos pés) */
  function apoio(x, y, z, r = .15) { let g = -999; for (const b of near) if (!b.off && x + r > b.minx && x - r < b.maxx && z + r > b.minz && z - r < b.maxz) { const t = topo(b, x, z); if (t <= y + .05 && t > g) g = t; } if (W.terr) { const t = W.terr.h(x, z); if (t <= y + .05 && t > g) g = t; } return g; }

  /* uma peça desceu sobre o corpo ou surgiu nele (piso de elevador, destroço): ele é tirado de lado, passo a passo, pelo lado livre mais perto */
  function expulsa(b) {
    const p = P.p, l = [['x', b.minx - R - .001], ['x', b.maxx + R + .001], ['z', b.minz - R - .001], ['z', b.maxz + R + .001]].map(q => [...q, Math.abs(q[1] - p[q[0]])]).sort((a, c) => a[2] - c[2]);
    for (const [e, v] of l) { const s = p[e]; p[e] = v; const ruim = any(p.x, p.y + .06, p.z, P.h - .06); p[e] = s; if (!ruim) { p[e] += clamp(v - s, -.05, .05); return true; } } return false;
  }
  let hit = null; const hits = { x: null, z: null };
  function moveAxis(ax, d) {
    if (!d) return; const p = P.p, p0 = p[ax]; p[ax] += d;
    for (const b of near) {
      if (!overlap(p.x, p.y, p.z, P.h, b)) continue;
      const tp = topo(b, p.x, p.z);
      if (ax === 'y') { if ((d < 0 ? tp - p0 > .75 : p0 + P.h - b.miny > .12) && expulsa(b)) { if (P.v.y > 0) P.v.y = 0; continue; } if (d < 0) { p.y = tp; P.v.y = 0; P.g = true; P.gbox = b; } else { p.y = b.miny - P.h - .001; P.v.y = 0; } continue; }
      const step = tp - p.y;
      if (b.sl && step > 0 && step < (ax === b.sl.ax ? .7 : DEGRAU + .06)) { const q = any(p.x, tp + .01, p.z, P.h); if (!q) { p.y = tp + .001; continue; }
        /* fim da rampa encostado no piso de cima: o corpo toca o piso antes de chegar à altura dele. Sobe o degrau que falta, em vez de travar até a pessoa pular */
        if (q !== b && q.type === 'solid' && !q.sl && P.g && P.v.y <= .1) { const t = q.maxy; if (t - p.y <= DEGRAU && !any(p.x, t + .01, p.z, P.h)) { p.y = t + .001; continue; } } }
      if ((P.g || P.coyote > .08) && P.v.y <= .1 && step > 0 && step <= DEGRAU && !any(p.x, tp + .01, p.z, P.h)) { p.y = tp + .001; continue; }
      if ((P.st === 'ar' || P.st === 'queda') && P.v.y <= 3.5 && step > 0 && step <= (W.trilho ? .85 : .36) && b.type !== 'spring' && !any(p.x, tp + .01, p.z, P.h)) { p.y = tp + .001; continue; } // a ponta do pé passa por cima da quina em vez de o corpo travar nela
      const mn = b['min' + ax], mx = b['max' + ax];
      if ((d > 0 ? p0 - mn : mx - p0) > .12 - R) { // o corpo já estava ao longo da peça (cabeça sob o lance de cima, lateral de uma rampa): sai de lado aos poucos, nunca é jogado para a outra ponta
        const o = outro(ax), lo = p[o] - b['min' + o], hi = b['max' + o] - p[o], f = clamp(lo < hi ? -lo - R - .0005 : hi + R + .0005, -.04, .04), livre = (p[ax] = p0, !any(p.x, p.y, p.z, P.h)); if (!livre && expulsa(b)) continue; p[o] += f; if (livre && any(p.x, p.y, p.z, P.h)) p[o] -= f; if (lo > 0 && hi > 0) { P.v[ax] = 0; if (!hit) hit = { b, ax, s: Math.sign(d) }; } continue;
      }
      const novo = { b, ax, s: Math.sign(d) }; { // bateu numa quina: escorrega em volta dela e perde só a velocidade que ia contra a parede
        const o = outro(ax), q = p[o] < b['min' + o] ? p[o] - b['min' + o] : p[o] > b['max' + o] ? p[o] - b['max' + o] : 0;
        if (q) { const e = Math.sqrt(Math.max(0, R * R - q * q));
          if (e < R * .8) { // raspão: o corpo é empurrado para fora da quina e segue, em vez de correr parado encostado nela
            const a = p[ax] < mn ? p[ax] - mn : p[ax] > mx ? p[ax] - mx : 0, l = Math.hypot(a, q) || 1, a0 = p[ax], o0 = p[o], f = Math.min(R + .0005 - l, .03); p[ax] += a / l * f; p[o] += q / l * f;
            if (!any(p.x, p.y, p.z, P.h)) { const vn = (P.v[ax] * a + P.v[o] * q) / l; if (vn < 0) { P.v[ax] -= vn * a / l; P.v[o] -= vn * q / l; } continue; }
            p[ax] = a0; p[o] = o0;
          }
          p[ax] = d > 0 ? mn - e - .0005 : mx + e + .0005; const na = (d > 0 ? -e : e) / R, no = q / R, vn = P.v[ax] * na + P.v[o] * no; if (vn < 0) { P.v[ax] -= vn * na; P.v[o] -= vn * no; } if (e > R * (P.st === 'chao' ? .35 : .8) && !hit) hit = novo; if (e > R * .35 && !hits[ax]) hits[ax] = novo; continue; }
      }
      p[ax] = d > 0 ? mn - R - .0005 : mx + R + .0005; P.v[ax] = 0;
      if (!hit || (b.grab && b.type === 'solid')) hit = novo; if (!hits[ax] || b.grab && b.type === 'solid') hits[ax] = novo;
    }
    if (W.terr) { const t = W.terr.h(p.x, p.z), s = t - p.y; if (s > 0) { if (ax === 'y') { p.y = t; if (P.v.y < 0) P.v.y = 0; P.g = true; P.gbox = TERRA; } else if (s < Math.abs(d) * 2.4 + .06 || s < .85 && (P.st === 'ar' || P.st === 'queda')) p.y = t; else { p[ax] = p0; P.v[ax] = 0; } } } // barranco quase em pé segura; ladeira sobe
  }

  /* ---------- descida de montanha ----------
     O chão é um relevo contínuo (W.terr). A velocidade vem da ladeira: a gravidade puxa, o piso segura e o ar freia. O comando não escolhe a velocidade, escolhe a linha:
     vira até onde o pé aguenta (aderência ÷ velocidade), freia contra o morro ou se agacha para embalar. Quem sai da crista mais rápido do que o chão cai, voa. */
  const TERRA = { terra: true, type: 'solid', grab: false, surf: 'terra', minx: -1e9, maxx: 1e9, miny: -1e9, maxy: -1e9, minz: -1e9, maxz: 1e9 }, GR = { x: 0, z: 0 }, PUXA = 19;
  /* piso: quanto segura, quanto deixa virar, som */
  const PISO = { rocha: [.055, 30], cascalho: [.08, 23], terra: [.05, 30], mato: [.11, 26], folhas: [.07, 24], lama: [.30, 13], seixos: [.07, 23], musgo: [.04, 20], agua: [.05, 15], madeira: [.04, 30], telha: [.06, 24], asfalto: [.035, 34], conc: [.04, 32], metal: [.03, 23] };
  function ladeiraAqui() { const b = P.gbox, p = P.p; if (b === TERRA) W.terr.g(p.x, p.z, GR); else if (b && b.sl) { const L = b['max' + b.sl.ax] - b['min' + b.sl.ax], k = (b.sl.b - b.sl.a) / L; GR.x = b.sl.ax === 'x' ? k : 0; GR.z = b.sl.ax === 'z' ? k : 0; } else GR.x = GR.z = 0; P.surf = b === TERRA ? W.terr.s(p.x, p.z) : b && b.surf || 'conc'; return GR; }
  function perdeEquilibrio(q, por) { P.eq = Math.max(0, P.eq - q * (1 - W.hab.pouso * .14)); P.eqT = 1.1; if (P.eq <= 0 && P.st !== 'rola') tombar(por); }
  function tombar(por) { if (P.inv > 0 && P.st === 'rola') return; desmontar('tombo'); const hs = Math.hypot(P.v.x, P.v.z); P.ant = P.st; P.st = 'rola'; P.sd = { T: 1.02, tombo: true }; P.stT = 0; P.h = HL; P.eq = .55; P.eqT = 1.4; P.flip = -1; P.truque = null; P.buf = P.slideBuf = P.rollBuf = 0; P.inv = Math.max(P.inv, 1.3); const k = hs > 6 ? .52 : .8; P.v.x *= k; P.v.z *= k; P.flow = P.mom = 0; emit('tombo', { por, hs }); }
  /* um quadro no chão. baixo: agachado, embala mais e passa por baixo das coisas */
  function descerMorro(dt, I, il, baixo) {
    const p = P.p, v = P.v, bk = P.bici, g = ladeiraAqui(), chao = PISO[P.surf] || PISO.terra, freia = W.terr.freio ? W.terr.freio(p.x, p.z) : 0; let hs = Math.hypot(v.x, v.z), dx = hs > .3 ? v.x / hs : Math.sin(P.face), dz = hs > .3 ? v.z / hs : Math.cos(P.face);
    const m = g.x * dx + g.z * dz, lat = -(g.x * dz - g.z * dx), inc = Math.sqrt(1 + m * m); /* m < 0 desce; lat: para que lado o chão tomba */
    /* gravidade ao longo da linha e de lado */
    let a = -PUXA * m / inc - chao[0] * PUXA * (baixo ? .55 : 1) * (bk ? .62 : 1) * Math.min(1, hs / 3) - (baixo ? .0058 : bk ? bk.moto ? .0074 : .0070 : .0076) * hs * hs * (1 + freia * 1.6); v.x -= g.x / inc * PUXA * .10 * dt; v.z -= g.z / inc * PUXA * .10 * dt;
    const ix = il > .1 ? I.x / il : dx, iz = il > .1 ? I.z / il : dz, cs = ix * dx + iz * dz, cr = ix * dz - iz * dx, alvo = Math.atan2(cr, cs), contra = il > .3 && cs < -.35; let giro = 0;
    const RUNv = (bk ? W.eq.bici : RUN) * (1 + W.hab.folego) * (I.walk ? .45 : 1) * (P.stumbleT > 0 ? .5 : 1) * il;
    if (contra) { a -= (bk ? bk.moto ? 20 : 17 : 15) * Math.min(1, chao[1] / 20); if (bk) bk.freia = true; } else if (il < .1) a -= hs > 1 ? 3.2 : hs / dt * .2; else if (hs < RUNv && !baixo) a += Math.min(bk ? bk.moto ? 13 : 7.5 : 16, (RUNv - hs) / dt) * Math.max(.25, cs); /* a perna só ajuda até a velocidade de corrida; dali para cima é o morro */
    if (P.boostT > 0) a += 9;
    if (il > .1 && !contra) { const lim = Math.min(6.5, (chao[1] * (baixo ? .72 : 1) * (bk && bk.moto ? .92 : 1) * (.7 + .3 * P.eq) + Math.max(0, Math.sign(alvo) * -lat * 16)) / Math.max(2.2, hs)) * dt; giro = clamp(alvo * Math.min(1, dt * 9), -lim, lim); if (hs < 1.2) giro = alvo * Math.min(1, dt * 12); const quer = Math.abs(alvo) * hs; if (quer > 9 && Math.abs(giro) >= lim * .98 && hs > 11) { a -= 2.4; P.derrapa = Math.min(1, P.derrapa + dt * 5); if (hs > 17 && Math.abs(alvo) > .5) P.eq = Math.max(.12, P.eq - dt * .16); } }
    P.derrapa = Math.max(0, P.derrapa - dt * 2.2); hs = Math.max(0, hs + a * dt); const c = Math.cos(giro), s = Math.sin(giro), nx = dx * c + dz * s, nz = dz * c - dx * s; const vx = v.x - dx * Math.hypot(v.x, v.z), vz = v.z - dz * Math.hypot(v.x, v.z); v.x = nx * hs + vx; v.z = nz * hs + vz;
    P.incl += (clamp(giro / dt * hs / 21, -1.25, 1.25) - P.incl) * Math.min(1, dt * 8); P.rampa += (m - P.rampa) * Math.min(1, dt * 9);
    if (il < .1 && hs < .25) { v.x = v.z = 0; }
    /* piso ruim balança o corpo; o equilíbrio volta sozinho */
    const treme = hs > 12 ? ({ cascalho: .02, seixos: .05, lama: .10, musgo: .05, agua: .07 }[P.surf] || 0) * (hs - 12) * .35 : 0; P.eqT = Math.max(0, P.eqT - dt); P.eq = clamp(P.eq + (P.eqT > 0 ? 0 : .30 + (baixo ? .10 : 0)) * dt - treme * dt, 0, 1); if (P.eq <= 0) { tombar('piso'); return true; }
    return false;
  }
  /* super pulo: rampas marcadas lançam sempre com a mesma força, com gravidade leve até o pouso (P.leve). O salto fica alto e longo em qualquer moto, e ninguém cai no vão por chegar devagar */
  function superPulo(s) { const v = P.v, hs = Math.hypot(v.x, v.z), k = Math.max(1, s.min / (hs || 1)); v.x *= k; v.z *= k; v.y = s.vy; P.leve = s.leve; P.buf = 0; P.usou = P.usouD = false; emit('superpulo', s); }
  /* anda sobre o relevo e decide se o corpo continua no chão */
  function seguirMorro(dt) {
    const p = P.p, v = P.v, hv = Math.hypot(v.x, v.z), y0 = p.y, g0 = P.g, b0 = P.gbox; P.vy0 = v.y; P.pre = hv; P.g = false; P.gbox = null; hit = hits.x = hits.z = null; const n = Math.max(1, Math.ceil(hv * dt / .15)), h = dt / n;
    for (let i = 0; i < n; i++) { P.g = g0; moveAxis('x', v.x * h); moveAxis('z', v.z * h); } P.g = false; const depois = Math.hypot(v.x, v.z);
    if (hit && hv > 7 && depois < hv - 4.5) { const perda = hv - depois; if (hit.b.maxy - p.y < .62 && !any(p.x + hit.s * (hit.ax === 'x' ? .5 : 0), hit.b.maxy + .02, p.z + hit.s * (hit.ax === 'z' ? .5 : 0), P.h)) { p.y = hit.b.maxy + .01; v[hit.ax] = hit.s * Math.sqrt(Math.max(0, hv * hv - v[outro(hit.ax)] ** 2)) * .86; perdeEquilibrio(.3, 'tropeco'); emit('raspou', { baixo: true }); } else { emit('bateu', { perda, b: hit.b }); perdeEquilibrio(perda > 9 ? 1 : .2 + perda * .055, 'batida'); if (P.st === 'rola') { v.y = 2.5; } } }
    else if (hit && hv > 11 && hv - depois > 1.2 && P.raspaT <= 0) { P.raspaT = .5; perdeEquilibrio(.14, 'raspao'); emit('raspou', {}); }
    /* arco de quem não segue o chão, comparado com o chão 0,2 s à frente: só a crista de verdade joga o corpo no ar, a lombada pequena a perna absorve */
    const ch = apoio(p.x, p.y + .6, p.z, .12), vy = P.vS, T = .2, x1 = p.x + v.x * T, z1 = p.z + v.z * T, f1 = floorY(x1, Math.max(p.y, p.y + vy * T) + 1.2, z1), arco = p.y + vy * T - .5 * G * T * T, solta = depois > 6.5 && f1 < arco - .34 - (P.st === 'desliza' ? .10 : 0) && floorY(p.x + v.x * .05, p.y + 1, p.z + v.z * .05) < p.y + vy * .05 - .045;
    const sp = W.terr.salto && v.z < -2 ? W.terr.salto(p) : null, lanca = sp && p.z <= sp.z + .25;
    if (ch > -900 && p.y - ch < (solta ? .02 : .30 + depois * dt * 1.4) && !solta && !lanca) { P.leve = 1; p.y = ch; v.y = 0; P.g = true; P.gbox = TERRA; P.vS += ((ch - y0) / dt - P.vS) * Math.min(1, dt * 26); const t = W.terr.h(p.x, p.z); if (ch > t + .01) for (const b of near) if (!b.off && p.x + .15 > b.minx && p.x - .15 < b.maxx && p.z + .15 > b.minz && p.z - .15 < b.maxz && Math.abs(topo(b, p.x, p.z) - ch) < .02) P.gbox = b; P.coyote = .13; P.wrB = null; return false; }
    v.y = Math.max(-14, vy + .4); p.y += .03; P.coyote = .17; P.tk = { ...p }; P.tkb = b0; P.tkv = depois; P.cut = true; P.semPulo = true; P.crista = vy > -6; if (sp) { superPulo(sp); P.coyote = 0; P.semPulo = false; } p.y += v.y * dt; P.airT = .001; P.usou = P.usouD = false; P.lado0 = P.face; go('ar'); return true;
  }
  /* o salto soma o embalo: quanto mais rápido, mais alto e mais longe */
  function saltarMorro(baixo) { const hs = Math.hypot(P.v.x, P.v.z); ladeiraAqui(); const sobe = GR.x * P.v.x + GR.z * P.v.z; decolar((J0 - .3 + Math.min(3.2, hs * .13)) * (P.bici ? W.eq.biciP : 1) * (1 + W.eq.salto) + clamp(sobe, -7, 9) * (sobe > 0 ? 1 : .55), hs > 14 ? 'embalo' : baixo ? 'deslize' : 'corrida'); P.v.y = Math.max(P.v.y, 3.2); P.crista = false; P.eq = Math.max(.1, P.eq - .02); }
  /* pouso: conta só a pancada contra o chão, não a queda. Cair numa ladeira que acompanha o voo quase não bate, e a queda vira velocidade */
  /* kit de amortecimento: segura a queda até a força do nível, com qualquer coisa nos pés ou nas rodas */
  function segurou(fv) { if (!(-fv <= W.eq.amort)) return false; emit('amorteceu', { imp: -fv, hora: false, kit: true }); return true; }
  const ALTA = 15; /* pancada, em m/s, a partir da qual a queda é alta */
  function pousarMorro(I, il) {
    const v = P.v, p = P.p, vy = P.vy0; ladeiraAqui(); const l = Math.sqrt(1 + GR.x * GR.x + GR.z * GR.z), nx = -GR.x / l, ny = 1 / l, nz = -GR.z / l, vn = v.x * nx + vy * ny + v.z * nz, imp = Math.max(0, -vn), ar = P.airT, alt = P.tk.y - p.y, d = Math.hypot(p.x - P.tk.x, p.z - P.tk.z), flip = P.flip, truq = P.truque;
    const ALTO = ALTA + (P.leve < 1 ? 10 : 0); P.leve = 1; /* quem vem de um super pulo pousa macio: a queda alta faz parte do salto */
    if (vn < 0) { const k = b0_() ? .55 : .8; v.x -= vn * nx * k; v.z -= vn * nz * k; } v.y = 0; P.vS = GR.x * v.x + GR.z * v.z; P.flip = -1; P.truque = null; P.solto = false; P.usou = P.usouD = P.usouR = false; P.semPulo = false; P.ajuda = false; const absorve = P.rollBuf > 0 || P.slideBuf > 0; P.rollBuf = P.slideBuf = 0; const hs = Math.hypot(v.x, v.z), lim = 24.5 + (P.bici ? P.bici.moto ? 6 : 3 : 0) + (absorve ? 8 : 0) + W.hab.pouso * 2 + (W.terr.folga || 0);
    emit('pouso', { fv: -imp, surf: P.surf, y: p.y }); let q = 'boa';
    if (flip >= 0 && flip < .80 || truqueAberto() || truq && truq.t > .12 && truq.tot > .42) { q = 'ruim'; perdeEquilibrio(1, 'manobra'); }
    else if (imp > ALTO && (absorve || imp <= W.eq.amort)) { /* pouso preparado: deslizar na hora do toque, ou o kit, que segura sozinho. Nada se perde, e quem acertou o tempo sai mais rápido */
      q = 'perfeita'; P.landed = 1; P.eq = Math.min(1, P.eq + .22); P.flow = Math.min(1, P.flow + .15); if (absorve) { const k = Math.min(2.6, .9 + ar * .6) * clamp((30 - hs) / 6, .15, 1); v.x += v.x / (hs || 1) * k; v.z += v.z / (hs || 1) * k; }
      emit('amorteceu', { imp, hora: absorve, kit: !absorve }); if (absorve && !P.bici && hs > 4 && !(imp <= W.eq.amort)) { P.face = Math.atan2(v.x, v.z); if (go('rola', { T: .5 })) emit('rolamento', { perfeito: true, fv: -imp }); }
    } else if (imp > ALTO) { /* pouso pesado: o corpo ou a suspensão afunda e a velocidade vai embora, mas ninguém cai só por causa da altura */
      q = 'dura'; P.landed = 1; const f = clamp((imp - ALTO) / (Math.max(lim, ALTO + 4) - ALTO), 0, 1), k = 1 - .10 - .26 * f; v.x *= k; v.z *= k; P.eq = Math.max(Math.min(P.eq, .4), P.eq - .12 - .3 * f); P.eqT = 1.1; if (P.st !== 'rola') P.stumbleT = Math.max(P.stumbleT, .22 + .3 * f); }
    else { P.landed = clamp((imp - 3) / 13, 0, 1); if (ar > .5 && (imp < 9 || absorve)) { q = 'perfeita'; P.eq = Math.min(1, P.eq + .22); P.flow = Math.min(1, P.flow + .12); const k = Math.min(1.8, .5 + ar * .5) * clamp((29 - hs) / 6, 0, 1); v.x += v.x / (hs || 1) * k; v.z += v.z / (hs || 1) * k; } }
    fimTruque(); if (flip >= .80) emit('mortal', { gira: P.gira }); emit('aterrissa', { q, ar, alt, d, imp }); P.flipD = 0; P.dobro = false; if (P.bici) P.bici.mola = P.landed; if (P.st !== 'rola' && !(!P.bici && I.slideHold && hs > 6 && go('desliza', { T: .3 }))) go('chao', { T: .3 });
  }
  /* parou com o corpo contra um tronco ou uma viga: passa por cima ou por baixo sem precisar de botão */
  function travou(dt, I, il) {
    const p = P.p, v = P.v; if (!hit || il < .3 || Math.hypot(v.x, v.z) > 2.5) { P.travT = 0; return false; } P.travT += dt; if (P.travT < .13) return false; P.travT = 0; const b = hit.b, x = I.x / il, z = I.z / il;
    if (b.miny > p.y + HL * .8) { v.x = x * 6.2; v.z = z * 6.2; if (go('desliza', { T: .3 })) emit('desliza'); return false; }
    if (b.maxy - p.y < 1.5) { v.x = x * 4; v.z = z * 4; v.y = Math.sqrt(2 * G * (b.maxy - p.y + .4)); P.g = false; P.gbox = null; P.cut = true; P.tk = { ...p }; P.tkv = 3; P.coyote = 0; go('ar'); P.airT = .1; emit('pulo', { tipo: 'corrida' }); return true; }
    return false;
  }
  /* vento do tornado: puxa para o lado dele e, no ar, sustenta um pouco o voo */
  const VT = { x: 0, y: 0, z: 0 }; function soprar(dt) { if (W.terr.vento && W.terr.vento(P.p, VT)) { P.v.x += VT.x * dt; P.v.z += VT.z * dt; if (!P.g) P.v.y += VT.y * dt; } }
  const b0_ = () => P.gbox && P.gbox !== TERRA && !P.gbox.sl;
  const MORRO = {
    chao(dt, I, il) {
      P.raspaT -= dt; soprar(dt); if (P.buf > 0 && (P.g || P.coyote > 0)) { saltarMorro(false); integrar(dt); return; } if (I.flip && P.g && P.hs > 5 && P.stumbleT <= 0) { /* MORTAL no chão: salta e já gira */ saltarMorro(false); P.v.y = Math.max(P.v.y, 9.4); integrar(dt); P.airT = .07; MORRO.ar(dt, I, il); return; }
      if (I.slide || I.slideHold && P.hs > 6 && P.stT > .1) { if (P.hs > 2.5 && go('desliza', { T: .3 })) { P.slideBuf = 0; emit('desliza'); return MORRO.desliza(dt, I, il); } }
      if (descerMorro(dt, I, il, false)) return; P.hs = Math.hypot(P.v.x, P.v.z);
      /* ladeira forte: o corpo desce deslizando sozinho, com o mesmo deslize do botão. O botão segurado ainda embala mais */
      if (P.rampa < -.235 && P.hs > 10.5 && P.stT > .34 && P.stumbleT <= 0 && P.g && !(il > .3 && I.x * P.v.x + I.z * P.v.z < 0) && go('desliza', { T: .3, solo: true })) { emit('escorrega'); return; }
      const o = P.hs > 2.2 && P.hs < 11.5 && il > .3 ? look(P.v.x / P.hs, P.v.z / P.hs, .32 + P.hs * .075) : null; if (o && o.rel > .5 && o.rel < 1.25 && I[o.ax] / il * o.s > .5 && P.stumbleT <= 0 && o.d < .12 + P.hs * .06 && tryVault(o, P.hs, false, false)) return;
      if (seguirMorro(dt)) return; if (P.st === 'chao' && travou(dt, I, il)) return; encarar(dt, 12); passo(dt, Math.min(P.hs, 11 + P.hs * .12)); if (P.st === 'chao') contatoChao();
    },
    desliza(dt, I, il) {
      P.raspaT -= dt; soprar(dt); const teto = any(P.p.x, P.p.y + .05, P.p.z, HS); if (teto && !P.sd.teto) { P.sd.teto = true; emit('porbaixo'); }
      if (P.buf > 0 && !teto && (P.g || P.coyote > 0)) { P.h = HS; saltarMorro(true); integrar(dt); return; }
      if (I.slideHold && P.sd.solo) P.sd.solo = false; const solo = !!P.sd.solo; if (descerMorro(dt, I, il, !solo)) return; if (teto && Math.hypot(P.v.x, P.v.z) < 6) { const h = Math.hypot(P.v.x, P.v.z), dx = h > .2 ? P.v.x / h : Math.sin(P.face), dz = h > .2 ? P.v.z / h : Math.cos(P.face); P.v.x = dx * 6; P.v.z = dz * 6; }
      if (seguirMorro(dt)) { P.h = HS; return; } encarar(dt, 12); if (P.st !== 'desliza') return; contatoChao(); if (!teto && (!I.slideHold && (solo ? P.stT > .55 && P.rampa > -.15 || P.hs < 8.5 : P.stT > .32 && (P.rampa > -.22 || P.hs < 9)) || P.hs < 2.2)) go('chao');
    },
    ar(dt, I, il) {
      if (W.terr.salto && P.leve === 1 && P.v.z < -2) { const s = W.terr.salto(P.p); if (s && P.p.z <= s.z + .25 && P.p.y < s.y + 3.5) superPulo(s); } /* pulou no botão em cima da rampa: ela lança do mesmo jeito */
      soprar(dt); const v = P.v, hs = Math.hypot(v.x, v.z); if (P.buf > 0 && P.coyote > 0) { P.buf = 0; saltarMorro(false); }
      else if (P.buf > 0 && W.hab.duplo && !P.bici && !P.usouD && P.airT > .2 && P.flip < 0) { P.usouD = true; P.buf = 0; v.y = Math.max(v.y, 0) * .4 + 7.6; emit('duplo'); }
      if (il > .1) { const dx = v.x / (hs || 1), dz = v.z / (hs || 1), cr = I.x / il * dz - I.z / il * dx, cs = I.x / il * dx + I.z / il * dz, a = clamp(Math.atan2(cr, cs), -1, 1) * 1.15 * dt, c = Math.cos(a), s = Math.sin(a), nx = dx * c + dz * s, nz = dz * c - dx * s, f = cs < -.4 ? -7 * dt : hs < 9 ? 5 * dt : 0; v.x = nx * Math.max(0, hs + f); v.z = nz * Math.max(0, hs + f); P.incl += (clamp(cr, -1, 1) * .55 - P.incl) * Math.min(1, dt * 5); } else P.incl *= 1 - Math.min(1, dt * 4);
      /* manobras: MORTAL gira (para trás com o comando para trás, parafuso para o lado); segurar DESLIZAR estica o corpo no voo */
      if (I.flip && P.flip < 0 && P.airT > .06 && !P.truque && !(P.bici && P.bici.tq) && !motoX()) { const dx = v.x / (hs || 1), dz = v.z / (hs || 1), cs = il > .3 ? I.x / il * dx + I.z / il * dz : 1, cr = il > .3 ? I.x / il * dz - I.z / il * dx : 0; P.gira = P.bici ? giraBici(I, il) : cs < -.45 ? 'costas' : Math.abs(cr) > .72 ? cr > 0 ? 'esq' : 'dir' : 'frente'; P.flip = 0; P.giros = 0; if (P.airT < .35) v.y = Math.max(v.y + 1.8, 3.4); emit('giro'); } /* o corpo que se fecha no começo do voo ganha um pouco de altura */
      if (P.flip >= 0) { P.flip += dt / (P.flipD || .56); if (P.flip >= 1) { P.flip = -1; if (P.flipD && P.bici && P.bici.mx) P.bici.mx.r = DESCANSO; P.flipD = 0; emit('mortal', { gira: P.gira }); } }
      else if (!I.slideHold || P.bici) { P.solto = true; if (P.truque) { P.truque.t -= dt * 2.6; if (P.truque.t <= 0) { const t = P.truque.tot; P.truque = null; if (t > .3) emit('voo', { t }); } } } else if (P.solto && P.airT > .16) { if (!P.truque) { P.truque = { t: 0, tot: 0 }; emit('estica'); } P.truque.t = Math.min(.3, P.truque.t + dt * 1.6); P.truque.tot += dt; }
      { const k = 1 - .0030 * hs * dt; v.x *= k; v.z *= k; } grav(dt); integrar(dt); encarar(dt, 6); if (hit && P.pre > 9 && Math.hypot(v.x, v.z) < P.pre - 6 && !P.g) { emit('bateu', { perda: P.pre, b: hit.b }); perdeEquilibrio(.5, 'batida'); if (P.st === 'rola') return; }
      if (P.g) { if (P.airT < .09 && P.flip < 0) { v.y = 0; P.semPulo = false; go('chao', { T: .3 }); return; } pousarMorro(I, il); return; } if (pegar(il)) return; if (P.st === 'ar' && v.y < -16 && P.leve === 1) go('queda'); else if (P.st === 'queda' && v.y > -12) go('ar');
    },
    rola(dt, I, il) {
      const v = P.v; P.raspaT -= dt; ladeiraAqui(); const hs = Math.hypot(v.x, v.z), dx = v.x / (hs || 1), dz = v.z / (hs || 1), m = GR.x * dx + GR.z * dz, a = -PUXA * .5 * m - 5.5 - .012 * hs * hs, n = Math.max(3, hs + a * dt); v.x = dx * n; v.z = dz * n; if (il > .1) { v.x += I.x * 5 * dt; v.z += I.z * 5 * dt; }
      if (!P.g) { grav(dt); integrar(dt); if (P.g) { v.y = 0; P.vS = 0; } } else { P.vS = GR.x * v.x + GR.z * v.z; const sd = P.sd, T0 = P.stT; seguirMorro(dt); P.st = 'rola'; P.h = HL; P.sd = sd; P.stT = T0; } P.hs = Math.hypot(v.x, v.z); encarar(dt, 14); P.incl *= .95; if (P.sd.tombo && P.stT > P.sd.T || !P.sd.tombo && P.stT > P.sd.T) { P.st = P.g ? 'chao' : 'ar'; P.sd = null; P.stT = 0; P.h = HS; if (P.sd === null && P.g) P.stumbleT = .25; emit('levantou'); }
    },
  }; MORRO.queda = MORRO.ar;
  /* ---------- máquina de estados: só estas passagens são possíveis ---------- */
  const TR = {
    chao: ['mergulha', 'ar', 'queda', 'desliza', 'rola', 'vault', 'sobe', 'parede', 'lance', 'agarra', 'luta', 'defesa'], desliza: ['chao', 'ar', 'queda', 'luta', 'mergulha'], mergulha: ['rola', 'chao', 'ar', 'queda'], rola: ['chao', 'ar', 'queda', 'luta', 'lance'], vault: ['chao', 'ar'],
    cabo: ['ar'], barra: ['ar', 'lance'],
    ar: ['cabo', 'barra', 'chao', 'queda', 'rola', 'vault', 'parede', 'sobe', 'agarra', 'escala', 'coluna', 'lance', 'luta'], queda: ['cabo', 'barra', 'chao', 'ar', 'rola', 'vault', 'parede', 'sobe', 'agarra', 'escala', 'coluna', 'lance', 'luta'],
    parede: ['sobe', 'ar', 'chao', 'agarra', 'escala', 'coluna', 'lance'], sobe: ['parede', 'ar', 'agarra', 'escala', 'chao', 'lance'], agarra: ['escala', 'ar', 'lance'], escala: ['chao'],
    coluna: ['ar', 'lance', 'chao'], lance: ['ar', 'chao', 'agarra', 'coluna', 'barra'], luta: ['chao', 'ar', 'luta', 'rola', 'defesa', 'lance'], defesa: ['chao', 'ar', 'luta', 'rola', 'lance'], apanha: ['chao', 'ar', 'rola'],
  };
  /* acessórios: asa e paraquedas nascem de uma queda; o gancho puxa de quase qualquer situação e entrega o corpo a uma borda, a uma parede ou ao ar */
  for (const k of ['ar', 'queda', 'parede', 'sobe', 'chao', 'agarra', 'coluna', 'desliza', 'rola', 'cabo', 'barra']) TR[k].push('gancho'); for (const k of ['ar', 'queda']) TR[k].push('planar');
  TR.planar = ['chao', 'rola', 'ar', 'queda', 'gancho', 'vault', 'agarra', 'escala', 'parede', 'sobe', 'cabo', 'barra', 'coluna']; TR.gancho = ['chao', 'ar', 'queda', 'vault', 'agarra', 'escala', 'parede', 'sobe', 'coluna', 'barra', 'planar'];
  const NOAR = { ar: 1, queda: 1, parede: 1, sobe: 1 };
  function go(n, d = null) {
    if (n === P.st && n === 'ar') { P.stT = 0; return true; }
    if (!TR[P.st].includes(n)) { W.erros++; if (W.log) W.log[P.st + '>' + n] = (W.log[P.st + '>' + n] || 0) + 1; return false; }
    if (P.bici && n !== 'chao' && n !== 'ar' && n !== 'queda') desmontar(n); /* parede, borda, cabo, rolamento: mãos e pés têm outro serviço */
    P.ant = P.st; P.st = n; P.sd = d; P.stT = 0; P.h = n === 'desliza' || n === 'rola' || n === 'mergulha' ? HL : P.bici && P.bici.abaixa ? HB : HS;
    if (n === 'chao' || n === 'desliza' || n === 'rola') P.airT = 0;
    if (n !== 'ar' && n !== 'queda') P.flip = -1;
    return true;
  }
  function reset(p, yaw) {
    Object.assign(P, { p: { ...p }, v: { x: 0, y: 0, z: 0 }, st: 'ar', ant: 'chao', sd: null, stT: 0, h: HS, g: false, gbox: null, coyote: 0, buf: 0, slideBuf: 0, rollBuf: 0, cut: true, airT: 0, tk: { ...p }, tkb: null, tkv: 0,
      emendaT: 0, ultG: 'frente', tranco: 0, boostT: 0, leve: 1, stumbleT: 0, balT: 0, balS: 1, skid: 0, prep: 0, prepT: -1, mom: 0, flow: 0, flip: -1, landed: 0, atqBuf: 0, forBuf: 0, seq: 0, seqT: 0, wallT: 0, wallN: { x: 0, z: 0 }, wallO: 0, kickCD: 0, grabCD: 0, wrCD: 0, wrB: null, ticT: 0, usou: false, kong: 0, fino: 0, lean: 0,
      comb: 1, combT: 0, jato: false, ajuda: false, fisgaCD: 0, corteT: 0, corteS: 1, eq: 1, eqT: 0, incl: 0, rampa: 0, derrapa: 0, raspaT: 0, vS: 0, surf: 'conc', truque: null, solto: false, travT: 0, gira: 'frente', crista: false, ferido: false, reach: null, empT: 0, usouR: false, usouD: false, semPulo: false, pl: {}, bici: null, biciCD: 0, inv: 0, morto: false, cordaCD: 0, vento: 0, tox: 0, preso: 0, runT: 0, runN: 0, runK: '', runD: null, runF: false, face: Math.PI + yaw, phase: 0, hs: 0 }); setPlacas(); near = perto(P.p.z);
  }
  const tempo = t => { W.t = t; setMovers(t); }; // leva as plataformas a um instante (replay)
  const snap = () => ({ ...P, pl: { ...P.pl }, p: { ...P.p }, v: { ...P.v }, wallN: { ...P.wallN }, sd: P.sd && { ...P.sd }, bici: P.bici && { ...P.bici }, _t: W.t });
  function restore(s) { const { _t, ...q } = s; Object.assign(P, q, { pl: { ...q.pl }, p: { ...q.p }, v: { ...q.v }, wallN: { ...q.wallN }, sd: q.sd && { ...q.sd }, bici: q.bici ? { ...q.bici } : null }); W.t = _t; setMovers(_t); setPlacas(); near = perto(P.p.z); }

  /* ---------- leitura do terreno à frente ---------- */
  function look(dx, dz, max) { // primeiro obstáculo na direção do corpo
    const p = P.p; let best = null;
    for (const b of near) {
      if (b.off || b.sl || b.type !== 'solid' || b.maxy < p.y + DEGRAU || b.miny > p.y + 1.6) continue;
      let t0 = -1e9, t1 = 1e9, ax = 'x';
      for (const [k, d] of [['x', dx], ['z', dz]]) { const a = b['min' + k] - (k === 'x' ? R : R) - p[k], c = b['max' + k] + R - p[k]; if (Math.abs(d) < 1e-4) { if (a > 0 || c < 0) { t0 = 1e9; break; } continue; } let u = a / d, w = c / d; if (u > w) [u, w] = [w, u]; if (u > t0) { t0 = u; ax = k; } t1 = Math.min(t1, w); }
      if (t0 > t1 || t1 < 0 || t0 > max || t0 < -.1) continue;
      if (!best || t0 < best.d) best = { b, d: Math.max(0, t0), out: t1, ax, s: Math.sign(ax === 'x' ? dx : dz), rel: b.maxy - p.y, vao: b.miny - p.y, into: Math.abs(ax === 'x' ? dx : dz) };
    }
    return best;
  }
  /* ultrapassagem: o tipo sai da altura, da profundidade, da velocidade e do comando */
  function tryVault(o, sp, pulou, noAr) {
    /* barreira: sai mais longe e pousa mais longe, sem pôr a mão */
    const saida = extra => { const d = o.out + extra, [x, z] = at(d), f = apoio(x, p.y + .4, z, R); if (f < p.y - .25 || any(x, f + .02, z, HS)) return false; for (let q = o.out; q < d; q += .3) { const [a, c] = at(q); if (any(a, p.y + .45, c, HS - .4)) return false; } fim = d; ye = f; return true; };
    const b = o.b, p = P.p; if (!b.grab || o.rel > 1.5 || o.rel <= .3 || o.into < (pulou || noAr ? .55 : W.assist ? .68 : .82) || !pulou && !noAr && !W.assist && o.rel > 1.12 || o.vao > .5 && !noAr) return false;
    const n = P.hs || 1, dx = P.hs > .5 ? P.v.x / n : Math.sin(P.face), dz = P.hs > .5 ? P.v.z / n : Math.cos(P.face), fund = o.out - o.d - 2 * R, topY = b.maxy;
    const at = d => [p.x + dx * d, p.z + dz * d];
    let k = null, fim = o.out + .12, ye = p.y;
    if (!noAr && (fund <= 1.15 || fund <= 3 && o.rel >= .55 && (pulou || sp >= 7))) {
      let ok = true; for (let d = o.d; d <= o.out && ok; d += .3) { const [x, z] = at(d); for (const c of near) if (c !== b && overlap(x, topY + .03, z, .95, c)) { ok = false; break; } }
      const [x, z] = at(fim), f = apoio(x, p.y + .4, z, R); if (f > p.y - .7) ye = f; if (ok && any(x, ye + .02, z, HS)) ok = false;
      if (ok) k = fund > 1.15 ? 'kong' : pulou && !W.av && sp >= 7 && o.into > .85 && o.rel <= 1.12 && fund <= .8 && o.d >= .9 && saida(1.0) ? 'barreira' : pulou ? 'dash' : sp >= 6.6 && o.into > .8 ? 'speed' : 'lateral';
    }
    if (!k) { fim = o.d + R + Math.min(.55, Math.max(.1, fund * .5)); const [x, z] = at(fim); if (any(x, topY + .02, z, HS)) return false; k = 'apoio'; ye = topY; }
    const [x, z] = at(fim), T = clamp(fim / Math.max(sp, 3.6), k === 'apoio' ? .30 : k === 'barreira' ? .32 : .36, k === 'kong' ? .72 : .55);
    if (!go('vault', { k, a: { ...p }, b: { x, y: ye, z }, t: 0, T, top: topY, sp, dx, dz, inn: o.d / fim, out: (o.out - .5) / fim, noAr, rel: o.rel })) return false;
    P.face = Math.atan2(dx, dz); P.g = false; P.v.x = P.v.y = P.v.z = 0; P.buf = 0; emit('vault', { k, pulou }); return true;
  }
  /* borda agarrável na parede tocada */
  function borda(h) {
    const b = h.b, rel = b.maxy - P.p.y; if (!b.grab || b.type !== 'solid' || b.sl || rel < .3 || rel > 2.6 || b.beiral && (b.n.ax !== h.ax || b.n.s !== h.s)) return null;
    const pr = b['max' + h.ax] - b['min' + h.ax], ins = Math.min(.45, pr / 2), top = { ...P.p, y: b.maxy + .01 }, wall = P.p[h.ax] + h.s * R; top[h.ax] = wall + h.s * ins;
    if (!b.beiral && any(top.x, top.y, top.z, HS)) return null; const o = outro(h.ax); if (P.p[o] < b['min' + o] - .12 || P.p[o] > b['max' + o] + .12) return null;
    return { ax: h.ax, s: h.s, b, top, edge: b.maxy, wall, rel };
  }
  /* trajetória do corpo na subida (relativa à borda), a mesma da animação */
  const PY = [-1.95, -1.98, -1.79, -1.51, -1.22, -.87, -.50, -.17, .01], PZ = [-.36, -.36, -.36, -.36, -.35, -.33, -.24, .04, .45];
  const curva = (a, t) => { const x = clamp(t, 0, 1) * 8, i = Math.min(7, x | 0), A = a[Math.max(0, i - 1)], B = a[i], C = a[i + 1], D = a[Math.min(8, i + 2)], u = x - i; return .5 * (2 * B + (C - A) * u + (2 * A - 5 * B + 4 * C - D) * u * u + (3 * B - A - 3 * C + D) * u * u * u); };
  function agarrar(e, empurra) {
    const vy = P.v.y, d = Math.hypot(P.p.x - P.tk.x, P.p.z - P.tk.z), voo = P.st !== 'sobe' && P.st !== 'parede' && d > 2.4;
    P.face = virar(e.ax, e.s); P.v.x = P.v.y = P.v.z = 0; P.reach = null; P.usou = P.usouD = false;
    const pe = { x: P.p.x, z: P.p.z }; pe[e.ax] = e.wall - e.s * R; const baixa = e.rel < 1.7 && floorY(pe.x, P.p.y + .1, pe.z) > e.edge - REACH + .1; // borda baixa, com chão logo embaixo: não há onde se pendurar, sobe direto
    if ((empurra || baixa) && e.rel < 1.7 && !e.b.beiral) { let t = .08; while (t < .6 && curva(PY, t) < -e.rel) t += .02; escalar(e, t); }
    else go('agarra', { ...e, t: 0, vy: clamp(vy, -6.5, 2), lado: 0 });
    emit('agarra', { voo, d });
  }
  function escalar(e, t) { const y = curva(PY, t), z = curva(PZ, t), p = P.p; if (go('escala', { ...e, t, age: 0, oy: p.y - e.edge - y, oz: (p[e.ax] - e.wall) * e.s - z })) emit('escala'); }

  /* ---------- salto com destino: procura a coluna, a barra ou o beiral para onde a pessoa está indo e leva o corpo até lá ---------- */
  function voo(a, b, T, vy, fora) { for (let i = 2; i < 9; i++) { const t = T * i / 10, x = a.x + (b.x - a.x) * i / 10, z = a.z + (b.z - a.z) * i / 10, y = a.y + vy * t - G * t * t / 2; for (const c of perto(z, x)) if (c !== fora && c.type === 'solid' && overlap(x, y + .15, z, 1.35, c)) return false; } return true; }
  function pontoBeiral(b, ao) { const { ax, s } = b.n, o = outro(ax), q = { y: b.maxy - REACH }; q[ax] = (s > 0 ? b['min' + ax] : b['max' + ax]) - s * (R + .002); q[o] = clamp(ao, b['min' + o] + .32, b['max' + o] - .32); return q; }
  const TETO = 11.8; function achar(dir, o = {}) {
    if (!W.av) return null; const p = P.p; let m = null;
    const tenta = (tipo, alvo, q, caixa) => {
      const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), dy = q.y - p.y; if (d > (o.max || 6.4) || d < .35 && Math.abs(dy) < .8 || dy > 2.55 || dy < (o.min ?? -4.6)) return;
      const c = d > .4 && dir ? (dx * dir.x + dz * dir.z) / d : .95; if (c < (o.cone ?? .8)) return;
      const T = Math.max(d / 7.2, Math.sqrt(2 * Math.abs(dy) / G) * .97, .34), vy = dy / T + G * T / 2; if (vy > TETO) return;
      const n = d * (1 + (1 - c) * 6) + Math.abs(dy) * .3; if (m && n >= m.n || !voo(p, q, T, vy, caixa)) return; m = { n, tipo, alvo, b: q, T, vy };
    };
    for (const c of W.postes) if (c !== o.fora && !c.off) { const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) || 1; tenta('coluna', c, { x: c.x - dx / d * BRACO, y: clamp(p.y + .15, c.y0 + .05, c.y1 - 1.9), z: c.z - dz / d * BRACO }); }
    for (const b of W.barras) if (b !== o.fora) { const u = eixoB(b), q = { y: b.y - MAO }; q[u] = b[u]; q[outro(u)] = clamp(p[outro(u)], b[outro(u) + '0'] + .3, b[outro(u) + '1'] - .3); if (!dir || Math.abs(dir[u]) > .5) tenta('barra', b, q); }
    for (const b of W.beirais) if (b !== o.fora && !b.off) { const { ax, s } = b.n, face = s > 0 ? b['min' + ax] : b['max' + ax], k = (face - p[ax]) * s; if (k < .1) continue; if (dir && dir[ax] * s < .35) continue; tenta('agarra', b, pontoBeiral(b, dir ? p[outro(ax)] + dir[outro(ax)] / dir[ax] * (face - p[ax]) : p[outro(ax)]), b); }
    return m;
  }
  /* pendurado: próximo beiral da mesma parede, para cima, para baixo ou para o lado */
  function acharBeiral(h, lado, sobe) {
    const p = P.p, o = outro(h.ax); let m = null; for (const b of W.beirais) { if (b === h.b || b.off || b.n.ax !== h.ax || b.n.s !== h.s) continue; const q = pontoBeiral(b, p[o] + lado * 1.6), dy = q.y - p.y, d = Math.hypot(q.x - p.x, q.z - p.z), dl = q[o] - p[o]; if (d > 4.4 || dy > 2.55 || dy < -3.4 || Math.abs(q[h.ax] - p[h.ax]) > .9) continue;
      if (sobe > 0 && dy < .5 || sobe < 0 && dy > -.5 || !sobe && lado && (dl * lado < .5 || Math.abs(dy) > 2.4) || sobe && Math.abs(dl) > 2.9) continue; const n = Math.abs(dy) * (sobe ? 1 : .8) + d; if (m && n >= m.n) continue;
      const T = Math.max(d / 6, Math.sqrt(2 * Math.abs(dy) / G) * .97, .32), vy = dy / T + G * T / 2; if (vy <= TETO) m = { n, tipo: 'agarra', alvo: b, b: q, T, vy }; } return m;
  }
  function lancar(m, giro) { // daqui em diante o corpo já tem dono: chega no apoio escolhido no tempo certo
    const p = P.p, esc = P.st === 'agarra' && m.tipo === 'agarra'; if (!go('lance', { ...m, esc, a: { ...p }, t: 0 })) return false; const dx = m.b.x - p.x, dz = m.b.z - p.z; P.v.x = dx / m.T; P.v.z = dz / m.T; P.v.y = m.vy; P.tk = { ...p }; P.tkb = null; P.tkv = Math.hypot(P.v.x, P.v.z); P.hs = P.tkv; P.airT = .06; P.buf = 0; P.g = false; P.gbox = null; P.coyote = 0; P.cut = true; P.wrB = null; P.usou = false; P.prepT = -1; P.kickCD = 0; P.reach = null; if (giro) P.flip = 0; emit('lance', { tipo: m.tipo, d: Math.hypot(dx, dz) }); return true;
  }
  /* pendurado: outra borda ao lado, da mesma parede ou da vizinha, ao alcance de um salto */
  function vizinha(h, sg) {
    const p = P.p, o = outro(h.ax); let m = null; for (const zz of o === 'z' ? [p.z, p.z + sg * 2.5] : [p.z]) for (const b of perto(zz, o === 'x' ? p.x + sg * 2.5 : p.x)) { if (b === h.b || b.off || !b.grab || b.type !== 'solid' || b.sl || b.beiral) continue; const face = h.s > 0 ? b['min' + h.ax] : b['max' + h.ax], dy = b.maxy - h.edge; if (Math.abs(face - h.wall) > .5 || dy > .9 || dy < -1.2) continue;
      const alvo = sg > 0 ? Math.max(b['min' + o] + .28, p[o] + .7) : Math.min(b['max' + o] - .28, p[o] - .7), d = Math.abs(alvo - p[o]); if (d > 3.6 || alvo > b['max' + o] - .1 || alvo < b['min' + o] + .1 || m && d >= m.n) continue; const q = { y: b.maxy - REACH }; q[h.ax] = face - h.s * (R + .001); q[o] = alvo; if (any(q.x, q.y + .1, q.z, 1.2)) continue;
      const T = Math.max(d / 5.8, .34), g = Object.create(b); g.n = { ax: h.ax, s: h.s }; m = { n: d, tipo: 'agarra', alvo: g, b: q, T, vy: dy / T + G * T / 2 }; } return m;
  }
  /* pendurado: dobra a quina do prédio sem largar */
  function quina(h, sg) {
    const p = P.p, o = outro(h.ax), b = h.b, e = b[(sg > 0 ? 'max' : 'min') + o], fundo = b['max' + h.ax] - b['min' + h.ax]; if (b.beiral || fundo < .7 || Math.abs(p[o] - e) > .3) return false; const q = { y: p.y }; q[o] = e + sg * (R + .001); q[h.ax] = h.wall + h.s * .34; if (any(q.x, q.y + .1, q.z, 1.2)) return false; const top = { y: h.edge + .01 }; top[o] = e - sg * Math.min(.45, (b['max' + o] - b['min' + o]) / 2); top[h.ax] = q[h.ax];
    P.sd = { ax: o, s: -sg, b, top, edge: h.edge, wall: e, rel: h.rel, t: .1, vy: 0, lado: h.lado, quina: .5, vai2: q[h.ax], trava: true, vl: 1.6 }; emit('quina'); return true;
  }
  const dirI = (I, il) => il > .3 ? { x: I.x / il, z: I.z / il } : null;
  /* corrida na parede saindo direto do chão */
  function paredeDoChao(I, il) {
    const p = P.p, v = P.v, hs = P.hs; if (hs < 3.4 || il < .3 || P.wrCD > 0) return false; const o = Math.abs(v.x) > Math.abs(v.z) ? 'x' : 'z', ax = outro(o), so = Math.sign(v[o]); if (Math.abs(v[o]) < hs * .74) return false; let m = null;
    for (const b of near) { if (b.off || b.type !== 'solid' || b.beiral || b.liso || b.maxy < p.y + 2.3 || b.miny > p.y + .5) continue; for (const s of [-1, 1]) { const face = s > 0 ? b['min' + ax] : b['max' + ax], g = (face - p[ax]) * s - R, frente = so > 0 ? b['max' + o] - p[o] : p[o] - b['min' + o]; if (g < -.05 || g > 1.15 || frente < 2.2 || (so > 0 ? b['min' + o] - p[o] : p[o] - b['max' + o]) > .9 || I[ax] * s / il < -.35 || m && g >= m.g) continue; m = { g, s, b }; } }
    if (!m) return false; let vao = I[ax] * m.s / il > .22; for (let d = 1.5; d < 6 && !vao; d += 1.5) { const q = { x: p.x, z: p.z }; q[o] += so * d; if (floorY(q.x, p.y, q.z) < p.y - 1.5) vao = true; } if (!vao) return false; // só quando há um vão adiante ou a pessoa pede a parede
    P.buf = 0; P.wrB = m.b; P.tk = { ...p }; P.tkb = P.gbox; P.g = false; P.gbox = null; P.coyote = 0; P.airT = .1; if (!go('parede', { ax, s: m.s, d: v[o], T: clamp(1.25 + (hs - 5) * .12, 1.15, 1.6) * (1 + adere(m.b)), b: m.b })) return false; P.v.y = 4.3; emit('parede'); return true;
  }
  /* agachar na beirada: vira de costas e desce o corpo até ficar pendurado */
  function descer() {
    const p = P.p, b = P.gbox; if (!b || b.type !== 'solid' || b.sl || !b.grab) return false; const fx = Math.sin(P.face), fz = Math.cos(P.face), ax = Math.abs(fx) > Math.abs(fz) ? 'x' : 'z', s = Math.sign(ax === 'x' ? fx : fz), borda = s > 0 ? b['max' + ax] : b['min' + ax]; if ((borda - p[ax]) * s > .95) return false; const q = { ...p }; q[ax] = borda + s * (R + .01); if (any(q.x, p.y - 1.9, q.z, HS) || floorY(q.x, p.y - .2, q.z) > p.y - 2.4) return false;
    const e = { ax, s: -s, b, top: { ...p, y: b.maxy + .01, [ax]: borda - s * .45 }, edge: b.maxy, wall: borda, rel: 0 }; p[ax] = q[ax]; p.y = b.maxy - .9; P.g = false; P.gbox = null; P.coyote = 0; P.slideBuf = 0; P.v.y = -1; agarrar(e, false); return true;
  }
  /* ---------- luta ---------- */
  /* T = duração, s = segundos até a pancada, d = distância do contato; cai = derruba, area = pega quem estiver em volta */
  const GOLPE = { jab: { T: .36, s: .11, d: .90, dano: 1 }, direto: { T: .40, s: .13, d: .92, dano: 1 }, gancho: { T: .44, s: .14, d: .92, dano: 1.3 }, upper: { T: .62, s: .18, d: .74, dano: 2.4, forte: 1, cai: 1 }, chute: { T: .58, s: .18, d: 1.12, dano: 1.8, forte: 1 }, rodado: { T: .70, s: .22, d: 1.12, dano: 2.6, forte: 1, cai: 1, area: 1 }, voadora: { T: .60, s: .24, d: 1.05, dano: 2.2, forte: 1, cai: 1 }, contra: { T: .52, s: .15, d: .95, dano: 3, forte: 1, cai: 1 } }, SEQ = ['jab', 'direto', 'gancho', 'upper'];
  function golpear(k, I, il) {
    const p = P.p, f = W.foco ? W.foco(il > .3 ? I : null, k) : null, g = GOLPE[k], falta = f ? Math.max(0, Math.hypot(f.x - p.x, f.z - p.z) - g.d) : 0, s = Math.max(g.s, Math.min(g.s + .17, falta / 13)), T = g.T - g.s + s; if (!go('luta', { k, T, t: 0, hit: s / T, dist: g.d, n: (P.seqN = (P.seqN || 0) + 1), alvo: f, feito: false, noAr: k === 'voadora' })) return false;
    P.atqBuf = P.forBuf = 0; if (f) P.sd.fim = Math.atan2(f.x - p.x, f.z - p.z); else { const o = il <= .3 && W.foco ? W.foco(null, 'vira') : null; P.sd.fim = il > .3 ? Math.atan2(I.x, I.z) : o ? Math.atan2(o.x - p.x, o.z - p.z) : P.face; } emit('solta', { k, alvo: f, forte: g.forte }); return true;
  }
  function lutar(dt, I, il) { // comandos de luta a partir do chão; devolve true se algum foi aceito
    if ((P.atqBuf > 0 || P.forBuf > 0) && P.st === 'chao' && P.hs > 4.4 && P.g && W.foco) { const f = W.foco(il > .3 ? I : null, 'voadora'), d = f && f.vivo ? Math.hypot(f.x - P.p.x, f.z - P.p.z) : 0; if (d > 2.2 && golpear('voadora', I, il)) { P.v.y = 12.5 * P.sd.hit * P.sd.T + .7; P.g = false; P.coyote = 0; P.seq = 0; return true; } } // correndo, o golpe vira voadora
    if (P.forBuf > 0) return golpear(P.seq >= 2 ? 'rodado' : 'chute', I, il) && (P.seq = 0, true);
    if (P.atqBuf > 0) { const k = SEQ[P.seq % 4]; if (golpear(k, I, il)) { P.seq++; P.seqT = 1; return true; } }
    if (I.def && W.guarda && P.g) { go('defesa'); return true; }
    if (W.guarda && P.slideBuf > 0 && P.g) return esquivar(I, il);
    if (W.guarda && P.buf > 0 && P.g && il > .3 && W.foco) { // salto por cima de quem está na frente
      const f = W.foco(I, 'pulo'), p = P.p; if (f) { const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < 2.3 && (dx * I.x + dz * I.z) / d / il > .75) { const q = { x: f.x + dx / d * 1.25, y: p.y, z: f.z + dz / d * 1.25 }, g = apoio(q.x, p.y + .3, q.z); if (Math.abs(g - p.y) < .3 && !any(q.x, g + .03, q.z, HS)) { q.y = g; const T = .62; if (lancar({ tipo: 'chao', alvo: null, b: q, T, vy: (g - p.y) / T + G * T / 2 }, true)) { P.inv = Math.max(P.inv, .6); emit('porcima'); return true; } } } } }
    return false;
  }
  /* fluxo: a luta de quem não pode parar. Correndo, o golpe longe vira voadora que mantém o embalo; perto, sai um soco por cima da própria corrida */
  const SOCO = .38, CONTATO = .13, PUNHOS = ['direto', 'gancho', 'jab'];
  function emCorrida(I, il) {
    if (P.runT > 0 && !P.runF && SOCO - P.runT >= CONTATO) { P.runF = true; emit('golpe', { k: P.runK, ...GOLPE[P.runK], forte: 1, cai: 1, correndo: true, alvo: P.runD }); }
    if (P.atqBuf <= 0) return false; if (P.preso > 0) { P.atqBuf = 0; emit('livrou'); return false; }
    const f = W.foco ? W.foco(il > .3 ? I : null, 'voadora') : null, p = P.p, d = f && f.vivo ? Math.hypot(f.x - p.x, f.z - p.z) : 0;
    if (P.g && P.hs > 4.4 && (!f || d > 2.3) && P.runT <= 0) { const sp = Math.max(6.6, P.hs); if (golpear('voadora', I, il)) { P.sd.fluxo = sp; P.v.y = 12.5 * P.sd.hit * P.sd.T + .5; P.g = false; P.coyote = 0; return true; } }
    if (P.runT > .12) return false; P.atqBuf = 0; P.runT = SOCO; P.runF = false; P.runK = PUNHOS[P.runN++ % 3]; P.runD = f; emit('solta', { k: P.runK, alvo: f, forte: 1 }); return false;
  }
  function esquivar(I, il) { const d = dirI(I, il) || { x: -Math.sin(P.face), z: -Math.cos(P.face) }; P.slideBuf = P.rollBuf = P.atqBuf = P.forBuf = 0; if (!go('rola', { T: .58, esq: 1 })) return false; P.face = Math.atan2(d.x, d.z); P.v.x = d.x * 6.6; P.v.z = d.z * 6.6; P.inv = Math.max(P.inv, .42); emit('esquiva'); return true; }
  /* levar um golpe interrompe qualquer coisa */
  function levar(dx, dz, forte, lado) { const l = Math.hypot(dx, dz) || 1, f = forte ? 6.2 : 2.6; P.ant = P.st; P.st = 'apanha'; P.sd = { T: forte ? .60 : .30, forte: !!forte, lado: lado || 1, corpo: Math.random() < .5 }; P.stT = 0; P.h = HS; P.flip = -1; P.atqBuf = P.forBuf = P.buf = P.slideBuf = 0; P.seq = 0; P.v.x = dx / l * f; P.v.z = dz / l * f; if (!P.g) P.v.y = Math.min(P.v.y, 1); }

  /* ---------- locomoção ---------- */
  function girar(vx, vz, ang) { const c = Math.cos(ang), s = Math.sin(ang); return [vx * c + vz * s, vz * c - vx * s]; }
  function correr(dt, I, il) {
    if (W.trilho) { P.skid = 0; return; }
    const v = P.v; let hs = Math.hypot(v.x, v.z);
    const inc = P.gbox && P.gbox.sl ? inclinacao(P.gbox, v) : 0; // >0 subindo
    const max = RUN * (1 + W.hab.folego) * (I.walk ? .38 : (1 + P.flow * .10 + P.mom * .05 + (I.sprint ? .09 : 0))) * (P.ferido ? .70 : 1) * (I.re ? .8 : 1) * (P.boostT > 0 ? 1.5 : 1) * (P.stumbleT > 0 ? .45 : 1) * (P.balT > 0 ? .55 : 1) * (P.preso > 0 ? .34 : 1) * (1 - clamp(inc, -.25, .5) * .55) * Math.min(1, il * 1.05);
    const movel = P.gbox && P.gbox.type === 'move', liso = P.gbox && P.gbox.surf === 'vidro' ? .55 : P.gbox && P.gbox.surf === 'oleo' ? .13 : 1;
    P.skid = Math.max(0, P.skid - dt * 5);
    if (il < .1) { const f = (W.av ? 40 : hs > 5 ? 22 : 30) * (movel ? 1.8 : 1) * (P.fino ? 1.5 : 1) * liso * dt; if (hs <= f) v.x = v.z = 0; else { v.x -= v.x / hs * f; v.z -= v.z / hs * f; } if (hs > 4.6) P.skid = Math.min(1, P.skid + dt * 14); P.mom = Math.max(0, P.mom - dt * 3); return; }
    const dx = I.x / il, dz = I.z / il;
    if (hs < .8) { const a = (W.av ? 58 : 42) * dt; v.x += dx * a; v.z += dz * a; return; }
    const cs = (v.x * dx + v.z * dz) / hs, A = W.av && liso === 1;
    if (cs < -.3 && hs > (A ? 5 : 4.2)) { const f = (A ? 62 : 56) * liso * dt; v.x -= v.x / hs * f; v.z -= v.z / hs * f; P.skid = Math.min(1, P.skid + dt * 16); P.mom = 0; return; } // freia antes de inverter
    // a direção gira com raio que cresce com a velocidade; curva fechada custa velocidade
    const ang = Math.atan2(dx * v.z - dz * v.x, v.x * dx + v.z * dz), giro = (A ? mix(30, 13, clamp(hs / RUN, 0, 1.2)) : mix(17, I.sprint ? 5.6 : 6.8, clamp(hs / RUN, 0, 1.2)) * (1 + sm(.4, .9, Math.abs(ang)) * .55)) * liso * dt, g = clamp(ang, -giro, giro); [v.x, v.z] = girar(v.x, v.z, g);
    const perda = Math.max(0, Math.abs(ang) - .35) * (A ? 5 : 4.5) * dt * clamp(hs / RUN, 0, 1); if (Math.abs(ang) > .6 && hs > 4.4 && P.corteT <= -.12) { P.corteT = .34; P.corteS = Math.sign(ang); emit('corte'); } hs = Math.max(.1, hs - perda);
    let n = hs; if (hs < max) n = Math.min(max, hs + (P.boostT > 0 ? 45 : A ? mix(44, 16, clamp(hs / max, 0, 1) ** 1.5) : mix(24, 7, clamp(hs / max, 0, 1) ** 1.5)) * dt); else n = Math.max(max, hs - (I.walk ? 16 : P.stumbleT > 0 || P.balT > 0 ? 26 : P.ferido ? 18 : 6) * dt); // sobra de velocidade se gasta aos poucos
    const q = Math.hypot(v.x, v.z); if (q > .01) { v.x *= n / q; v.z *= n / q; }
    P.mom = hs > RUN * .9 && Math.abs(ang) < .5 ? Math.min(1, P.mom + dt * .5) : Math.max(0, P.mom - dt * .8);
  }
  function inclinacao(b, v) { const s = b.sl, L = b['max' + s.ax] - b['min' + s.ax], k = (s.b - s.a) / L, d = v[s.ax], h = Math.hypot(v.x, v.z); return h > .3 ? k * d / h : 0; }
  function voar(dt, I, il) {
    if (il < .1 || W.trilho) return; const v = P.v, hs = Math.hypot(v.x, v.z), dx = I.x / il, dz = I.z / il, base = RUN * (1 + W.hab.folego) * il * (P.ferido ? .72 : 1) * (P.boostT > 0 ? 1.5 : 1) * (I.walk ? .5 : 1);
    const alvo = v.x * dx + v.z * dz > base ? hs : base, ax = dx * alvo - v.x, az = dz * alvo - v.z, l = Math.hypot(ax, az), a = (P.ticT > 0 ? 5 : 13) * dt; if (l <= a) { v.x += ax; v.z += az; } else { v.x += ax / l * a; v.z += az / l * a; }
  }
  function integrar(dt) {
    if (W.trilho) { // três linhas: a corrida é automática e o corpo só troca de linha
      const t = W.trilho, v = P.v, ax = clamp((t.x - P.p.x) * 15, -10.5, 10.5), az = -t.v * (P.stumbleT > 0 ? .74 : 1); v.x += clamp(ax - v.x, -150 * dt, 150 * dt); v.z += clamp(az - v.z, -36 * dt, 36 * dt); }
    const g0 = P.g, b0 = P.gbox, y0 = P.p.y; P.vy0 = P.v.y; P.pre = Math.hypot(P.v.x, P.v.z); P.g = false; P.gbox = null; hit = hits.x = hits.z = null;
    const c = P.coyote; { // passos curtos quando o corpo vai rápido, para nada fino ser atravessado
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(P.v.x), Math.abs(P.v.y), Math.abs(P.v.z)) * dt / .15)), h = dt / n; let chao = false; for (let i = 0; i < n; i++) { P.g = g0; moveAxis('x', P.v.x * h); moveAxis('z', P.v.z * h); P.g = false; moveAxis('y', P.v.y * h); chao = P.g; if (chao) break; } P.g = chao; }
    if (!P.g && g0 && b0 && b0.sl && P.v.y <= 0) { const f = apoio(P.p.x, P.p.y + .1, P.p.z); if (f > P.p.y - .35) { P.p.y = f; P.v.y = 0; P.g = true; P.gbox = b0; for (const b of near) if (overlap(P.p.x, P.p.y - .02, P.p.z, .1, b)) P.gbox = b; } }
    P.coyote = P.g ? .13 : c - dt; if (!P.g) P.airT += dt; else P.wrB = null;
    if (W.trilho) { const f = hits.z, l = hits.x; if (f && f.s < 0) emit('batida', f); else if (l && Math.abs(W.trilho.x - P.p.x) > .35) emit('raspao', l); }
  }
  const grav = dt => { P.v.y = Math.max(-42, P.v.y - (P.v.y < 0 ? G * 1.15 : G) * P.leve * dt); };
  function encarar(dt, k = 10) { const h = Math.hypot(P.v.x, P.v.z); P.hs = h; if (h > .5) P.face = lerpA(P.face, Math.atan2(P.v.x, P.v.z), Math.min(1, dt * k)); }
  const quaseChao = () => P.v.y < 0 && P.p.y - apoio(P.p.x, P.p.y, P.p.z, R) < -P.v.y * .15 + .1;
  const passo = (dt, sp) => P.phase += sp * dt / (1 + .36 * sp);

  function decolar(vy, tipo) {
    P.tk = { ...P.p }; P.tkb = P.gbox; P.tkv = Math.hypot(P.v.x, P.v.z); P.semPulo = false; P.v.y = vy; P.g = false; P.gbox = null; P.coyote = 0; P.buf = 0; P.airT = 0; P.cut = false; P.usou = P.usouD = false; P.skid = 0; P.prepT = -1; P.balT = 0;
    go('ar'); emit('pulo', { tipo });
  }
  /* impulso que não passa do teto, mas nunca tira velocidade já conquistada */
  function somar(ax, az, teto) { if (P.ferido) teto *= .70; const v = P.v, h0 = Math.hypot(v.x, v.z); v.x += ax; v.z += az; const h = Math.hypot(v.x, v.z), m = Math.max(teto, h0); if (h > m) { v.x *= m / h; v.z *= m / h; } }
  function pular(I, il, deslizando) {
    if (P.gbox && P.gbox.type === 'move') { const m = W.movers.find(m => m.b === P.gbox); if (m && m.ax !== 'y') P.v[m.ax] += m.d / (1 / 120); }
    const hs = Math.hypot(P.v.x, P.v.z), k = il > .1 ? (deslizando ? 1.3 : P.kong > 0 ? 1.1 : .45) : 0;
    if (k) somar(I.x / il * k, I.z / il * k, deslizando ? 9.8 : P.kong > 0 ? 9.9 : 9.3);
    if (W.av && !deslizando) { const d = dirI(I, il) || { x: Math.sin(P.face), z: Math.cos(P.face) }, m = achar(d, { cone: hs > 3 ? .84 : .74 }); if (m) { lancar(m); return; } }
    decolar((J0 + Math.min(1, hs / 7) * (JUMP - J0)) * (1 + W.eq.salto), deslizando ? 'deslize' : hs > 7 ? 'corrida' : hs > 2.5 ? 'medio' : 'parado');
  }
  function mergulhar(I, il) {
    const hs = Math.hypot(P.v.x, P.v.z), d = dirI(I, il) || (hs > 1 ? { x: P.v.x / hs, z: P.v.z / hs } : { x: Math.sin(P.face), z: Math.cos(P.face) }), sp = clamp(Math.max(hs, 6) + 1.4, 7.4, 10.2) * (P.ferido ? .75 : 1); P.tk = { ...P.p }; P.tkb = P.gbox;
    if (!go('mergulha', { dx: d.x, dz: d.z })) return false; P.v.x = d.x * sp; P.v.z = d.z * sp; P.v.y = 4.4; P.g = false; P.gbox = null; P.coyote = 0; P.buf = P.slideBuf = P.rollBuf = 0; P.airT = 0; P.cut = true; P.usou = false; P.prepT = -1; P.balT = 0; emit('mergulho'); return true;
  }
  /* espaço para rolar: piso no mesmo nível, nada na altura do corpo encolhido e nenhuma armadilha até o fim do rolamento, com folga para reagir */
  function livreRolar(hs) {
    const p = P.p, l = Math.hypot(P.v.x, P.v.z) || 1, dx = P.v.x / l, dz = P.v.z / l, ate = hs * .62 + 2.2; if (P.gbox && P.gbox.type === 'boost') return false;
    for (let s = .5; s <= ate; s += .45) { const x = p.x + dx * s, z = p.z + dz * s; if (Math.abs(floorY(x, p.y + .3, z) - p.y) > .12) return false; for (const b of perto(z, x)) if (!b.off && b.maxy > p.y + .1 && b.miny < p.y + 1.7 && x + R > b.minx && x - R < b.maxx && z + R > b.minz && z - R < b.maxz) return false; }
    const z0 = p.z, z1 = p.z + dz * (ate + 1.5); for (const a of W.traps) if (a.z + a.raio > Math.min(z0, z1) && a.z - a.raio < Math.max(z0, z1)) return false; return true;
  }
  /* pouso: tipo depende da queda, do comando e de onde o pé caiu */
  function pousar(I, il) {
    const fv = P.vy0 + (P.gbox && P.gbox.tobo && P.gbox.sl ? Math.max(0, -inclinacao(P.gbox, P.v)) * P.pre : 0), p = P.p, hs = P.pre, d = Math.hypot(p.x - P.tk.x, p.z - P.tk.z), novo = P.gbox !== P.tkb, b = P.gbox, ar = P.airT; P.usou = P.usouD = false;
    const mf = P.flip >= 0; P.flip = -1; P.usouR = false; P.semPulo = false; const ajuda = P.ajuda; P.ajuda = false; P.jato = false;
    if (b && (b.type === 'spring')) { P.v.y = b.forca || 17.5; P.g = false; P.gbox = null; P.airT = 0; P.cut = true; P.tk = { ...p }; P.tkb = b; if (P.st !== 'ar') go('ar'); emit('mola'); return; }
    const alinhado = il > .1 ? (I.x * P.v.x + I.z * P.v.z) / (il * (hs || 1)) : 0, dB = b ? Math.min(p.x - b.minx, b.maxx - p.x, p.z - b.minz, b.maxz - p.z) : 9;
    emit('pouso', { fv, surf: b && b.surf, y: p.y });
    if (mf) { P.stumbleT = .8; go('chao'); emit('tropeco', { mortal: true }); return; }
    if (novo && d > 6.4 && ar > .55 && !ajuda) emit('longo', { d }); // voo com equipamento não conta como salto longo
    if (fv < -9 && P.rollBuf > 0 && hs > 2.5) { P.rollBuf = P.slideBuf = 0; P.flow = Math.min(1, P.flow + .3); P.face = Math.atan2(P.v.x, P.v.z); go('rola', { T: .76 }); emit('rolamento', { perfeito: true, fv }); return; }
    if (fv < -26 - W.hab.pouso * 5 && segurou(fv)) {} else if (fv < -26 - W.hab.pouso * 5 && !(W.esc > 0 && escudar('queda'))) { P.stumbleT = 1; P.landed = 1; P.v.x *= .3; P.v.z *= .3; go('chao'); emit('tropeco', { fv }); return; }
    if (fv < -17.5 && hs > 3 && il > .1) { P.face = Math.atan2(P.v.x, P.v.z); go('rola', { T: .86 }); P.v.x *= .86; P.v.z *= .86; emit('rolamento', { perfeito: false, fv }); return; }
    /* queda média ou salto bem longo com espaço livre à frente: rola sozinho, sem perder embalo; sem espaço, pousa de pernas abertas */
    if (!W.guarda && !W.trilho && !P.ferido && hs > 4.2 && il > .1 && alinhado > .8 && !(b && (b.fino || b.sl || b.type !== 'solid')) && (fv < -13.2 || d > 6.4 && fv < -11) && livreRolar(hs)) { P.face = Math.atan2(P.v.x, P.v.z); if (go('rola', { T: .62 })) { emit('rolamento', { perfeito: false, auto: true, fv }); return; } }
    P.landed = clamp((-fv - 4) / 14, 0, 1); go('chao');
    if (b && b.fino) { P.fino = .3; if (novo && d > 1.8 && !ajuda) emit('precisao', { d }); }
    else if (!ajuda && novo && d > 3.6 && dB > .55 && alinhado > .94 && hs > 5.5 && fv > -17.5) { P.flow = Math.min(1, P.flow + .06); emit('perfeito', { d }); }
    if (dB < .24 && !(b && b.sl) && fv < -7 && (il < .1 || (b && b.fino))) { P.balT = .55; P.balS = Math.abs(P.v.x) > .4 ? Math.sign(P.v.x) : Math.floor(Math.abs(p.z) * 37) % 2 ? -1 : 1; /* cai para o lado em que já ia: a mesma corrida dá sempre no mesmo */ emit('equilibrio'); }
    if (fv < -13 - W.hab.pouso * 5) { P.v.x *= .82; P.v.z *= .82; }
  }
  const contatoChao = () => { const b = P.gbox; if (b && b.type === 'boost') { if (P.boostT <= 0) emit('impulso'); P.boostT = 1.5; } if (b && b.type === 'spring') { P.v.y = b.forca || 17.5; P.g = false; P.gbox = null; P.airT = 0; P.cut = true; P.tk = { ...P.p }; P.tkb = b; P.coyote = 0; if (P.st !== 'ar') go('ar'); emit('mola'); return true; } };

  /* cordas: cabo de tirolesa e barra de balanço são pegos no ar, com as mãos */
  const MAO = 2.03, BRACO = .36, eixoB = b => b.ax === 'z' ? 'x' : 'z';
  function pegarColuna() { const p = P.p; for (const c of W.postes) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d > .72 || p.y < c.y0 - .3 || p.y > c.y1 - 1.5) continue; return noPoste(c, Math.atan2(dx, dz)); } return false; }
  function noPoste(c, a) { const giro = P.v.x * Math.cos(a) - P.v.z * Math.sin(a), vy = P.v.y; if (!go('coluna', { c, a, vy: clamp(vy * .5, -3.5, 1.5), w: clamp(giro * .9, -5, 5) })) return false; P.v.x = P.v.y = P.v.z = 0; P.hs = 0; P.wrB = null; P.usou = P.usouD = false; P.reach = null; emit('coluna'); return true; }
  function pegar(il) {
    if (P.cordaCD > 0 || P.flip >= 0) return false; const p = P.p, hy = p.y + MAO; if (W.postes.length && pegarColuna()) return true;
    for (const c of W.cabos) { if (c.solto) { if (noCabo(c)) return true; continue; } const L = c.b.z - c.a.z, u = (p.z - c.a.z) / L; if (u < -.02 || u > .8) continue; const cx = c.a.x + (c.b.x - c.a.x) * u, cy = c.a.y + (c.b.y - c.a.y) * u, cai = P.v.y < -9; /* caindo de muito alto, os braços alcançam o cabo de mais longe */ if (Math.abs(p.x - cx) < (cai ? 1.15 : .75) && hy > cy - (cai ? .4 : .2) && hy < cy + .75) { const v = Math.max(6, P.hs); P.tranco = -P.v.y; if (go('cabo', { c, u, v })) { P.v.x = P.v.y = 0; P.wrB = null; P.usou = false; emit('cabo'); return true; } } }
    for (const b of W.barras) { if (b.ax === 'z') { const d = b.x - p.x; if (p.z < b.z0 - .2 || p.z > b.z1 + .2 || Math.abs(d) > .62 || Math.abs(hy - b.y) > .72) continue; const s = Math.sign(P.v.x) || 1; if (naBarra(b, s, -d * s * .5, Math.abs(P.v.x))) return true; continue; } const d = b.z - p.z; if (p.x < b.x0 - .2 || p.x > b.x1 + .2 || Math.abs(d) > .62 || Math.abs(hy - b.y) > .72) continue; const s = Math.sign(P.v.z) || -1; if (go('barra', { b, s, th: clamp(-d * s * .5, -.5, .4), om: clamp(Math.abs(P.v.z) / MAO, 2.4, 4.4) })) { P.v.x = P.v.y = P.v.z = 0; P.wrB = null; P.usou = false; P.face = s > 0 ? 0 : Math.PI; emit('barra'); return true; } }
    return false;
  }
  function naBarra(b, s, th, v) { const u = eixoB(b); if (!go('barra', { b, s, u, th: clamp(th, -.5, .4), om: clamp(v / MAO, 2.4, 4.4) })) return false; P.v.x = P.v.y = P.v.z = 0; P.wrB = null; P.usou = false; P.reach = null; P.face = virar(u, s); emit('barra'); return true; }
  /* cabo da cidade aberta: mesma tirolesa, em qualquer direção */
  function noCabo(c) { const p = P.p, dx = c.b.x - c.a.x, dz = c.b.z - c.a.z, q = dx * dx + dz * dz, u = ((p.x - c.a.x) * dx + (p.z - c.a.z) * dz) / q; if (u < -.02 || u > .85) return false; const cy = c.a.y + (c.b.y - c.a.y) * u, hy = p.y + MAO; const cai = P.v.y < -9; if (Math.hypot(p.x - c.a.x - dx * u, p.z - c.a.z - dz * u) > (cai ? 1.15 : .8) || hy < cy - (cai ? .4 : .25) || hy > cy + .8) return false; P.tranco = -P.v.y; if (!go('cabo', { c, u, v: Math.max(6, P.hs) })) return false; P.v.x = P.v.y = P.v.z = 0; P.wrB = null; P.usou = false; emit('cabo'); return true; }
  function descerCabo(dt, I) {
    const h = P.sd, c = h.c, p = P.p, dx = c.b.x - c.a.x, dy = c.b.y - c.a.y, dz = c.b.z - c.a.z, L = Math.hypot(dx, dy, dz), hz = Math.hypot(dx, dz), k = -dy / L, m = Math.min(1, P.stT / .16); h.v = Math.min(17, h.v + (G * k * .62 - h.v * .07) * dt); h.u += h.v * dt / L; const u = h.u, ux = dx / hz, uz = dz / hz;
    p.x += (c.a.x + dx * u - p.x) * m; p.y += (c.a.y + dy * u - MAO - p.y) * m; p.z += (c.a.z + dz * u - p.z) * m; P.hs = h.v; P.face = lerpA(P.face, Math.atan2(ux, uz), Math.min(1, dt * 12)); P.airT = .2; near = perto(p.z);
    if (u >= 1 || P.buf > 0 || I.slide || apoio(p.x, p.y + .3, p.z) > p.y - .02) { const j = P.buf > 0, s = Math.min(h.v, 10.5); P.buf = 0; P.cordaCD = .5; P.v.x = ux * s; P.v.z = uz * s; P.v.y = j ? 8.4 : -h.v * k * .6; P.cut = true; P.tk = { ...p }; P.tkb = null; P.slideBuf = 0; go('ar'); emit('soltacabo'); }
  }

  /* ---------- acessórios: todos passam pela mesma colisão do corpo, então nenhum atravessa parede ---------- */
  const adere = b => W.eq.ader && b && (b.surf === 'metal' || b.surf === 'vidro' || b.ima) ? W.eq.ader : 0;
  /* jetpack: empuxo com teto de velocidade enquanto houver combustível; com direção, troca subida por avanço */
  function empuxo(dt, I, il) {
    const q = W.eq.jato, ant = P.jato; P.jato = !!(q && I.eq && P.comb > 0 && P.flip < 0); if (!P.jato) { if (ant) emit('jatoFim', { seco: P.comb <= 0 }); return; } if (!ant) emit('jato'); const v = P.v, f = il > .3; P.comb = Math.max(0, P.comb - dt / q); P.combT = .3; P.ajuda = true; P.cut = true;
    const teto = f ? 6.4 : 8.8; if (v.y < teto) v.y = Math.min(teto, v.y + (G * 1.15 + (f ? 17 : 26)) * dt); if (f) somar(I.x / il * 27 * dt, I.z / il * 27 * dt, 12.6);
  }
  /* asa-delta e paraquedas: só abrem com altura para isso */
  function abrir(I, il) {
    const k = W.eq.asa ? 'asa' : W.eq.par ? 'par' : ''; if (!k || P.flip >= 0 || P.airT < .1) return false; const p = P.p, hs = Math.hypot(P.v.x, P.v.z), f = floorY(p.x, p.y, p.z); if (f > -900 && p.y - f < 2.2) { emit('baixo'); return true; }
    if (!go('planar', { k, rumo: hs > 1 ? Math.atan2(P.v.x, P.v.z) : P.face, sp: Math.max(hs, 5.5), inc: 0 })) return false; P.ajuda = true; P.buf = 0; P.cut = true; P.reach = null; emit('abriu', { k }); return true;
  }
  const fechar = (de) => { P.cut = true; P.airT = Math.max(P.airT, .2); P.tk = { ...P.p }; P.tkb = null; go('ar'); emit('fechou', { de }); };
  const vento = () => { const p = P.p; for (const c of W.correntes) if (p.x > c.x0 && p.x < c.x1 && p.z > c.z0 && p.z < c.z1 && p.y > c.y0 && p.y < c.y1) return c.f; return 0; };
  /* a argola que o gancho pegaria agora: dentro do alcance, à frente de quem olha e sem nada no meio */
  function livreAte(x, y, z, a) { const dx = a.x - x, dy = a.y - y, dz = a.z - z, d = Math.hypot(dx, dy, dz), n = Math.ceil((d - .5) / .35); for (let i = 1; i < n; i++) { const t = i * .35 / d, px = x + dx * t, py = y + dy * t, pz = z + dz * t; for (const b of perto(pz, px)) if (!b.off && b !== a.b && px > b.minx - .05 && px < b.maxx + .05 && pz > b.minz - .05 && pz < b.maxz + .05 && py > b.miny && py < topo(b, px, pz)) return false; } return true; }
  function argola(dir) {
    const q = W.eq.gancho; if (!q || !W.ancoras.length) return null; const p = P.p, x = p.x, y = p.y + 1.5, z = p.z; let m = null;
    for (const a of W.ancoras) { const dx = a.x - x, dy = a.y - y, dz = a.z - z; if (Math.abs(dx) > q || Math.abs(dz) > q) continue; const d = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz) || 1; if (d > q || d < 3 || dy < -1) continue; const c = dir ? (dx * dir.x + dz * dir.z) / h : 1; if (h > 2.5 && c < .4) continue; const n = d * (1.7 - c); if (m && n >= m.n || !livreAte(x, y, z, a)) continue; m = { n, a, d }; } return m;
  }
  function fisgar(I) { if (P.fisgaCD > 0 || P.st === 'gancho') return false; const m = argola(W.mira || { x: Math.sin(P.face), z: Math.cos(P.face) }); if (!m) { emit('semArgola'); P.fisgaCD = .4; return false; } if (P.st === 'desliza' || P.st === 'rola') { if (any(P.p.x, P.p.y + .05, P.p.z, HS)) return false; } if (!TR[P.st].includes('gancho')) return false; if (P.g) P.v.y = 4.5; go('gancho', { a: m.a, t: 0, len: m.d, d0: m.d, par: 0 }); P.g = false; P.gbox = null; P.coyote = 0; P.buf = 0; P.ajuda = true; P.cut = true; P.flip = -1; P.reach = null; P.wrB = null; emit('gancho', { a: m.a }); return true; }
  const S = {
    /* corda do gancho: recolhe puxando o corpo para a argola; gravidade, embalo e paredes continuam valendo */
    gancho(dt, I, il) {
      const c = P.sd, a = c.a, p = P.p, v = P.v; c.t += dt; if (il > .1) { v.x += I.x * 7 * dt; v.z += I.z * 7 * dt; } grav(dt); let dx = a.x - p.x, dy = a.y - (p.y + 1.7), dz = a.z - p.z, d = Math.hypot(dx, dy, dz) || 1; const ux = dx / d, uy = dy / d, uz = dz / d;
      if (c.t > .13) c.len = Math.max(.5, Math.min(c.len, d) - 14 * dt); const vr = v.x * ux + v.y * uy + v.z * uz, q = clamp((d - c.len) / dt, 0, 15.5); if (vr < q) { const k = q - vr; v.x += ux * k; v.y += uy * k; v.z += uz * k; } const l = Math.hypot(v.x, v.y, v.z); if (l > 17) { v.x *= 17 / l; v.y *= 17 / l; v.z *= 17 / l; }
      integrar(dt); P.hs = Math.hypot(v.x, v.z); P.airT = .2; if (Math.hypot(dx, dz) > 1) P.face = lerpA(P.face, Math.atan2(dx, dz), Math.min(1, dt * 10)); dx = a.x - p.x; dy = a.y - (p.y + 1.7); dz = a.z - p.z; d = Math.hypot(dx, dy, dz);
      const solta = vy => { P.fisgaCD = .35; v.y = vy; P.cut = true; P.tk = { ...p }; P.tkb = null; P.buf = 0; go('ar'); emit('soltou'); };
      if (hit && c.t > .1) { const e = borda(hit); if (e && e.rel > .5) { P.fisgaCD = .35; agarrar(e, true); return; } } if (P.g && c.t > .25 && uy < .35) { P.fisgaCD = .3; P.landed = .3; go('chao'); return; }
      c.par = d < c.d0 - .02 ? 0 : c.par + dt; c.d0 = Math.min(c.d0, d);
      if (P.buf > 0) { somar(il > .1 ? I.x / il * 2.5 : 0, il > .1 ? I.z / il * 2.5 : 0, 12); solta(Math.max(v.y, 0) * .4 + 8); } else if (I.slide) { P.slideBuf = 0; solta(Math.min(v.y, 2)); }
      else if (d < 1.5) { const h = Math.hypot(ux, uz), s = Math.max(5.5, Math.min(8.5, P.hs)); if (h > .15) { v.x = ux / h * s; v.z = uz / h * s; } solta(7.6); } else if (c.par > .45 || c.t > 4) solta(Math.min(v.y, 3)); // preso em alguma coisa: larga em vez de ficar tremendo
    },
    /* asa-delta: plana sempre à frente e troca altura por velocidade; paraquedas: desce devagar e anda para onde se aponta */
    planar(dt, I, il) {
      const c = P.sd, v = P.v, p = P.p, sobe = vento();
      if (c.k === 'par') { const alvo = -W.eq.par + sobe * .8, m = 6.6 * il, dx = il > .1 ? I.x / il * m : v.x * .4, dz = il > .1 ? I.z / il * m : v.z * .4, ax = dx - v.x, az = dz - v.z, l = Math.hypot(ax, az), a = 8.5 * dt; v.y += (alvo - v.y) * Math.min(1, dt * (v.y < alvo ? 4.6 : 2.2)); if (l <= a) { v.x = dx; v.z = dz; } else { v.x += ax / l * a; v.z += az / l * a; } }
      else { const s = Math.sin(c.rumo), k = Math.cos(c.rumo), fr = il > .1 ? I.x * s + I.z * k : 0, la = il > .1 ? I.x * k - I.z * s : 0, q = W.eq.asa; c.inc += (la - c.inc) * Math.min(1, dt * 4); c.rumo += c.inc * 1.75 * dt; const segura = fr < -.3, merg = fr > .45 && Math.abs(la) < .8, alvo = segura ? 8.2 : merg ? 15.5 : 11.6; c.sp += clamp(alvo - c.sp, -5.5 * dt, 4.5 * dt); const desce = segura && c.sp > alvo + 1 ? -1.6 : (segura ? q * .8 : merg ? q * 1.9 + 1.4 : q) * (1 + Math.abs(c.inc) * .3); v.y += (sobe - desce - v.y) * Math.min(1, dt * (v.y < -desce ? 3.2 : 2)); v.x = Math.sin(c.rumo) * c.sp; v.z = Math.cos(c.rumo) * c.sp; }
      const hs0 = Math.hypot(v.x, v.z); integrar(dt); P.airT += dt * 0; P.hs = Math.hypot(v.x, v.z); if (c.k === 'asa') P.face = lerpA(P.face, c.rumo, Math.min(1, dt * 12)); else if (P.hs > .6) P.face = lerpA(P.face, Math.atan2(v.x, v.z), Math.min(1, dt * 3)); if (P.g) { if (c.k === 'asa') { const h = Math.hypot(v.x, v.z), m = Math.min(h, 9.6); if (h > m) { v.x *= m / h; v.z *= m / h; } } P.pre = Math.min(hs0, 9.6); P.vy0 = Math.max(P.vy0, -8); emit('fechou', { de: 'chão' }); pousar(I, il); return; }
      if (hit) { const h = hit, into = il > .1 ? I[h.ax] * h.s : 0; if (c.k === 'asa' || into > .45 && borda(h)) { fechar('parede'); if (c.k === 'asa') { v.x *= .5; v.z *= .5; v.y = Math.min(v.y, 0); } contato(I, il); return; } }
      if (P.stT > .22 && (I.eqP || P.buf > 0 || I.slide)) { const j = P.buf > 0; P.buf = 0; P.slideBuf = 0; fechar('comando'); if (j) v.y = Math.max(v.y, 2.5); return; } if (pegar(il)) return;
    },
    /* voo com destino: mesma parábola de um salto comum, com a chegada já decidida */
    lance(dt, I, il) {
      const c = P.sd, p = P.p, t = c.t = Math.min(c.T, c.t + dt); p.x = c.a.x + P.v.x * t; p.z = c.a.z + P.v.z * t; p.y = c.a.y + c.vy * t - G * t * t / 2; P.v.y = c.vy - G * t; P.airT += dt; near = perto(p.z); if (P.flip >= 0) { P.flip += dt / (c.T * .92); if (P.flip >= 1) P.flip = -1; }
      const dx = c.b.x - c.a.x, dz = c.b.z - c.a.z; if (c.tipo === 'agarra') { P.face = lerpA(P.face, virar(c.alvo.n.ax, c.alvo.n.s), Math.min(1, dt * (c.T - t < .3 ? 16 : 5))); P.reach = c.esc ? { t: (c.T - t) * .3, edge: c.alvo.maxy } : c.T - t < .42 ? { t: c.T - t, edge: c.alvo.maxy } : null; } else { if (Math.hypot(dx, dz) > .4) P.face = lerpA(P.face, Math.atan2(dx, dz), Math.min(1, dt * 14)); if (c.tipo !== 'chao' && c.T - t < .3) P.reach = { t: c.T - t, edge: c.tipo === 'barra' ? c.alvo.y : p.y + 1.7 }; }
      if (t < c.T) return; const q = c.alvo; Object.assign(p, c.b); P.reach = null; P.flip = -1;
      if (c.tipo === 'agarra') { const { ax, s } = q.n, wall = s > 0 ? q['min' + ax] : q['max' + ax], top = { ...p, y: q.maxy + .01 }; top[ax] = wall + s * Math.min(.45, (q['max' + ax] - q['min' + ax]) / 2); P.tk = { ...c.a }; agarrar({ ax, s, b: q, top, edge: q.maxy, wall, rel: REACH }, false); }
      else if (c.tipo === 'coluna') noPoste(q, Math.atan2(p.x - q.x, p.z - q.z));
      else if (c.tipo === 'barra') { const u = eixoB(q); naBarra(q, Math.sign(P.v[u]) || 1, -.1, Math.abs(P.v[u])); }
      else { P.v.y = 0; P.g = true; P.coyote = .13; P.landed = .3; if (W.foco && W.guarda) { const f = W.foco(null, 'vira'); P.v.x *= .25; P.v.z *= .25; if (f) P.face = Math.atan2(f.x - p.x, f.z - p.z); } go('chao'); }
    },
    /* coluna: sobe, desce e gira abraçado; o salto procura o próximo apoio na direção pedida */
    coluna(dt, I, il) {
      const h = P.sd, c = h.c, p = P.p, sa = Math.sin(h.a), ca = Math.cos(h.a), f = il > .1 ? -(I.x * sa + I.z * ca) : 0, l = il > .1 ? I.x * ca - I.z * sa : 0, ps = P.stT > .14;
      h.w += ((ps && Math.abs(l) > .3 ? l * 2.7 : 0) - h.w) * Math.min(1, dt * (ps ? 9 : 4)); h.vy += ((ps ? f > .45 ? 2.2 * f : f < -.55 ? 3.4 * f : 0 : 0) - h.vy) * Math.min(1, dt * 11); if (I.slideHold && ps) h.vy = -5.2;
      const ny = clamp(p.y + h.vy * dt, c.y0, c.y1 - 1.85), na = h.a + h.w * dt, q = { x: c.x + Math.sin(na) * BRACO, z: c.z + Math.cos(na) * BRACO }; near = perto(q.z); if (!any(q.x, ny + .1, q.z, 1.5)) h.a = na; else { q.x = c.x + sa * BRACO; q.z = c.z + ca * BRACO; h.w = 0; } h.sob = (ny - p.y) / dt; p.y = ny; const m = Math.min(1, P.stT / .1); p.x += (q.x - p.x) * m; p.z += (q.z - p.z) * m; P.face = lerpA(P.face, h.a + Math.PI, Math.min(1, dt * 18)); P.airT = .2; P.hs = 0; P.phase += (Math.abs(h.sob) * .55 + Math.abs(h.w) * .22) * dt;
      if (P.buf > 0 && P.stT > .08) { const d = dirI(I, il) || W.frente || { x: sa, z: ca }, t = achar(d, { fora: c, cone: .62 }); P.buf = 0; P.cordaCD = .3; if (t) { lancar(t); return; } P.v.x = d.x * 6.2; P.v.z = d.z * 6.2; P.v.y = 8; P.cut = true; P.tk = { ...p }; P.tkb = null; p.x += d.x * .05; go('ar'); emit('pulo', { tipo: 'coluna' }); return; }
      const g = apoio(p.x, p.y + .2, p.z); if (f > .45 && g > p.y) { p.y = g; h.vy = Math.max(h.vy, .5); } /* quem pega o cano no chão e segura para cima sobe, em vez de voltar a pisar */ if (g > p.y - .04 && h.vy < -.2 && f <= .45) { p.y = g; P.g = true; P.coyote = .1; P.cordaCD = .35; go('chao'); return; } if (I.slide && P.stT > .15 && il < .1 && ny <= c.y0 + .01) { P.cordaCD = .5; P.cut = true; go('ar'); }
    },
    luta(dt, I, il) {
      const c = P.sd, v = P.v, p = P.p; c.t += dt; const u = c.t / c.T; if (c.alvo && c.alvo.vivo && u < c.hit) { const f = c.alvo.pos ? c.alvo.pos() : c.alvo; c.alvo.x = f.x; c.alvo.z = f.z; c.fim = Math.atan2(f.x - p.x, f.z - p.z); } P.face = lerpA(P.face, c.fim, Math.min(1, dt * 20));
      if (c.noAr) { if (c.alvo && u < c.hit) { const dx = c.alvo.x - p.x, dz = c.alvo.z - p.z, d = Math.hypot(dx, dz) || 1, k = clamp((d - c.dist) / Math.max(.05, c.hit * c.T - c.t), c.fluxo ? c.fluxo * .7 : 0, c.fluxo ? 12.5 : 10); v.x = dx / d * k; v.z = dz / d * k; } }
      else if (u < c.hit) { const s = Math.sin(P.face), k = Math.cos(P.face); let w = 1.6; if (c.alvo) { const d = Math.hypot(c.alvo.x - p.x, c.alvo.z - p.z); w = clamp((d - c.dist) / Math.max(.03, c.hit * c.T - c.t), -2.5, 15); } const m = Math.min(1, dt * 45); v.x += (s * w - v.x) * m; v.z += (k * w - v.z) * m; } else { const m = Math.exp(-dt * 13); v.x *= m; v.z *= m; }
      if (!c.feito && u >= c.hit) { c.feito = true; emit('golpe', { k: c.k, ...GOLPE[c.k], alvo: c.alvo }); }
      const ant = P.g; grav(dt); integrar(dt); P.hs = Math.hypot(v.x, v.z); if (c.noAr ? P.g && c.feito : !P.g && P.coyote <= 0) { if (c.noAr && c.fluxo) { P.landed = .2; const s = Math.max(c.fluxo, Math.hypot(v.x, v.z)); v.x = Math.sin(P.face) * s; v.z = Math.cos(P.face) * s; go('chao'); } else if (c.noAr) { P.landed = .35; v.x *= .4; v.z *= .4; go('chao'); } else { P.cut = true; P.tk = { ...p }; go('ar'); } return; }
      if (P.g && !c.noAr) { const dep = c.t - c.hit * c.T, pesado = GOLPE[c.k].forte ? .10 : 0; if (P.slideBuf > 0 && esquivar(I, il)) return; if (dep > .05 && I.def && W.guarda) { go('defesa'); return; } if ((P.atqBuf > 0 || P.forBuf > 0) && dep > .10 + pesado && lutar(dt, I, il)) return; if (dep > .15 + pesado && il > .5) { go('chao'); return; } } // a esquiva corta tudo; o golpe seguinte sai logo depois da pancada
      if (u >= 1) { if (P.g) go('chao'); else { P.cut = true; go('ar'); } }
    },
    defesa(dt, I, il) { const v = P.v, m = Math.exp(-dt * 12), f = W.foco && W.foco(null, 'vira'); v.x *= m; v.z *= m; if (f) P.face = lerpA(P.face, Math.atan2(f.x - P.p.x, f.z - P.p.z), Math.min(1, dt * 14)); grav(dt); integrar(dt); P.hs = Math.hypot(v.x, v.z); if (!P.g && P.coyote <= 0) { P.cut = true; go('ar'); return; } if (P.slideBuf > 0 && esquivar(I, il)) return; if ((P.atqBuf > 0 || P.forBuf > 0) && lutar(dt, I, il)) return; if (!I.def && P.stT > .16) go('chao'); },
    apanha(dt, I, il) { const v = P.v, m = Math.exp(-dt * (P.sd.forte ? 4.5 : 8)); if (P.g) { v.x *= m; v.z *= m; } grav(dt); integrar(dt); P.hs = Math.hypot(v.x, v.z); if (P.stT > .12 && P.slideBuf > 0 && P.g && esquivar(I, il)) return; if (P.stT > P.sd.T) { if (P.g) go('chao'); else { P.cut = true; go('ar'); } } },
    cabo(dt, I) {
      if (P.sd.c.solto) { descerCabo(dt, I); return; } const h = P.sd, c = h.c, L = Math.hypot(c.b.z - c.a.z, c.b.y - c.a.y), k = (c.a.y - c.b.y) / L; h.v = Math.min(15, h.v + (G * k * .62 - h.v * .07) * dt); h.u += h.v * dt / L; const p = P.p, u = h.u, m = Math.min(1, P.stT / .16), dz = Math.sign(c.b.z - c.a.z);
      p.x += (mix(c.a.x, c.b.x, u) - p.x) * m; p.y += (mix(c.a.y, c.b.y, u) - MAO - p.y) * m; p.z = mix(c.a.z, c.b.z, u); P.hs = h.v; P.face = lerpA(P.face, dz > 0 ? 0 : Math.PI, Math.min(1, dt * 12)); P.airT = .2; near = perto(p.z);
      const f = apoio(p.x, p.y + .3, p.z);
      if (u >= 1 || P.buf > 0 || I.slide || f > p.y - .02) { const j = P.buf > 0; P.buf = 0; P.cordaCD = .5; P.v.x = 0; P.v.z = dz * Math.min(h.v, 10.5); P.v.y = j ? 8.4 : -h.v * k; P.cut = true; P.tk = { ...p }; P.tkb = null; P.slideBuf = 0; go('ar'); emit('soltacabo'); }
    },
    barra(dt, I, il) { // pêndulo: o corpo balança e o salto aproveita o embalo
      const h = P.sd, b = h.b, p = P.p, U = h.u || 'z', O = outro(U), into = il > .1 ? I[U] * h.s : 0; if (W.av && il > .3 && Math.abs(I[O]) > .6 && P.stT > .2) p[O] = clamp(p[O] + Math.sign(I[O]) * 1.3 * dt, b[O + '0'] + .3, b[O + '1'] - .3); h.om += (-G * .5 * Math.sin(h.th) + into * 3.2 * Math.sign(h.om || 1)) * dt; h.om *= 1 - .35 * dt; h.om = clamp(h.om, -4.6, 4.6); h.th += h.om * dt; if (Math.abs(h.th) > 1.25) { h.th = Math.sign(h.th) * 1.25; h.om *= -.2; }
      const m = Math.min(1, P.stT / .12), ty = b.y - MAO * Math.cos(h.th), tz = b[U] + h.s * MAO * Math.sin(h.th); p.y += (ty - p.y) * m; p[U] += (tz - p[U]) * m; P.hs = Math.abs(h.om) * MAO; P.airT = .2; near = perto(p.z);
      if (I.slide) { P.cordaCD = .4; P.slideBuf = 0; P.cut = true; P.tk = { ...p }; P.tkb = null; go('ar'); return; }
      if (P.buf > 0 && P.stT > .1) { P.buf = 0; P.cordaCD = .26; const tr = into < -.4 ? -1 : 1; if (W.av) { const d = { x: 0, z: 0 }, e = il > .3 ? clamp(I[O], -.5, .5) : 0, l = Math.hypot(1, e); d[U] = h.s * tr / l; d[O] = e / l; const t = achar(d, { fora: b, cone: .74, max: 7.2 }); if (t) { lancar(t); emit('balanco'); return; } } if (U === 'x') { P.v.x = h.s * tr * 7.2; P.v.y = 7.8; P.v.z = il > .1 ? I.z * 2.2 : 0; P.cut = true; P.tk = { ...p }; P.tkb = null; go('ar'); emit('balanco'); return; } P.v.z = h.s * tr * Math.max(7.4, Math.abs(h.om * MAO * Math.cos(h.th))); P.v.y = 8.2 + clamp(h.om * Math.sin(h.th), 0, 3) * .8; P.v.x = il > .1 ? I.x * 2.2 : 0; P.cut = true; P.tk = { ...p }; P.tkb = null; go('ar'); emit('balanco'); }
    },
    chao(dt, I, il) {
      if (P.g && P.gbox && P.gbox.tobo && P.stumbleT <= 0 && P.buf <= 0 && (P.ant !== 'desliza' || P.stT > .3) && go('desliza', { T: .3 })) { emit('desliza'); return S.desliza(dt, I, il); }
      P.fino = P.gbox && P.gbox.fino ? .3 : Math.max(0, P.fino - dt);
      if (P.prepT >= 0) { P.prepT += dt; if (P.prepT > .065) { pular(I, il); integrar(dt); return; } } // agacha antes do salto parado
      correr(dt, I, il); const hs = P.hs = Math.hypot(P.v.x, P.v.z), base = P.g || P.coyote > 0; if (W.fluxo && emCorrida(I, il)) return;
      if (W.eq.jato && I.eq && P.comb > .12 && base) { P.ajuda = true; decolar(5.2, 'jato'); P.ajuda = true; P.cut = true; return; }
      if (W.av) { if (lutar(dt, I, il)) return; if (P.slideBuf > 0 && P.g && hs < 3.6 && descer()) return; if (P.buf > 0 && base && !W.guarda && paredeDoChao(I, il)) return; }
      if (I.flip && !W.av && P.g && P.stumbleT <= 0 && P.emendaT > 0 && hs > 2.5 && !W.trilho) { /* mortal emendado: acabou de pousar de um e já sai para o próximo, trocando o lado */ P.emendaT = 0; pular(I, il); P.v.y = Math.max(P.v.y, 9.8); P.flip = 0; P.gira = P.ultG === 'costas' ? 'frente' : 'costas'; P.ultG = P.gira; P.cut = true; emit('giro'); integrar(dt); encarar(dt); return; }
      if (I.flip && !W.av && P.g && P.stumbleT <= 0 && mergulhar(I, il)) return S.mergulha(dt, I, il);
      if (P.slideBuf > 0 && P.g && hs > (il > .3 ? 2 : 3.2)) { // sai deslizando para onde o comando aponta, não só para a frente
        P.slideBuf = 0; if (il > .3) { const dx = I.x / il, dz = I.z / il, cs = (P.v.x * dx + P.v.z * dz) / hs, sp = Math.min(P.ferido ? 6.8 : 9.6, Math.max(hs, P.ferido ? 5 : 6.6) * (cs < .2 ? .96 : 1.13)); if (cs < .94) { P.v.x = dx * sp; P.v.z = dz * sp; } else somar(P.v.x * .13, P.v.z * .13, 9.6); } else somar(P.v.x * .13, P.v.z * .13, 9.6); go('desliza', { T: .75 }); emit('desliza'); return S.desliza(dt, I, il); }
      const o = hs > 2.2 && il > .3 && !(I.walk && P.buf <= 0) ? look(P.v.x / hs, P.v.z / hs, P.buf > 0 ? .5 + hs * .12 : .32 + hs * .075) : null, quer = o && (I[o.ax] / il) * o.s > .5;
      if (quer && P.g && P.stumbleT <= 0 && (P.buf > 0 || o.d < .12 + hs * .06) && tryVault(o, hs, P.buf > 0, false)) return;
      if (P.buf > 0 && base) {
        if (W.av && quer && o.rel > 2 && o.d < 1.6) { const t = achar({ x: I.x / il, z: I.z / il }, { cone: .5, max: 3.4 }); if (t) { lancar(t); return; } }
        if (quer && o.rel > 2.5 && o.d < .5 && o.into > .75 && o.b.grab && hs > 3.5 && o.vao < .5) { P.tk = { ...P.p }; P.tkb = P.gbox; P.v.y = 0; P.g = false; P.buf = 0; if (go('sobe', { ax: o.ax, s: o.s, b: o.b, sp: hs })) { P.p[o.ax] = (o.s > 0 ? o.b['min' + o.ax] : o.b['max' + o.ax]) - o.s * (R + .001); emit('sobe'); return; } }
        if (hs < 1.4) { if (P.prepT < 0) P.prepT = 0; P.buf = 0; } else { pular(I, il); integrar(dt); encarar(dt); return; }
      }
      // corpo se prepara ao chegar perto da borda
      P.prep += ((hs > 5 && P.g && apoio(P.p.x + P.v.x * .2, P.p.y, P.p.z + P.v.z * .2) < P.p.y - .8 ? 1 : 0) - P.prep) * Math.min(1, dt * 16);
      grav(dt); integrar(dt); encarar(dt, mix(14, 9, hs / RUN)); passo(dt, P.hs);
      if (contatoChao()) return; if (ajudar(dt, I, il)) return;
      if (!P.g && P.coyote <= 0) { P.tk = { ...P.p }; P.tkb = b0(); P.tkv = hs; P.cut = true; P.semPulo = true; go('ar'); }
    },
    /* mergulho: salto baixo e comprido com o corpo deitado, em qualquer direção, que termina rolando */
    mergulha(dt, I, il) {
      const v = P.v, p = P.p; if (il > .1) somar(I.x * 3 * dt, I.z * 3 * dt, 9); grav(dt); integrar(dt); encarar(dt, 20); if (hit && P.hs < .6 && P.g) { if (!any(p.x, p.y + .05, p.z, HS)) go('chao'); return; }
      if (P.g && P.stT > .1) { P.tk = { ...p }; P.tkb = P.gbox; go('rola', { T: .56, merg: 1 }); emit('mergulhou'); return; }
      if (P.stT > .62 && !P.g && !any(p.x, p.y, p.z, HS)) { P.cut = true; P.tk = { ...p }; P.tkb = null; go('ar'); }
    },
    desliza(dt, I, il) {
      const tb = P.gbox && P.gbox.tobo; /* fachada inclinada: a gravidade leva, o corpo só escolhe o lado e freia um pouco com o calcanhar */
      if (I.flip && !W.av && P.g && P.stT > .05 && !any(P.p.x, P.p.y + .05, P.p.z, HS) && mergulhar(I, il)) return S.mergulha(dt, I, il);
      const v = P.v, sd = P.sd; let sp = Math.hypot(v.x, v.z); const desce = P.gbox && P.gbox.sl ? -inclinacao(P.gbox, v) : 0, teto = any(P.p.x, P.p.y + .05, P.p.z, HS);
      if (tb) { const s = P.gbox.sl, d = s.b > s.a ? -1 : 1, alvo = d * tb * (il > .1 && I.z * d < -.35 ? .62 : 1), lado = il > .1 ? I.x * 7.8 : 0; v.z += clamp(alvo - v.z, -17 * dt, 17 * dt); v.x += clamp(lado - v.x, -40 * dt, 40 * dt); sp = Math.hypot(v.x, v.z); }
      else { const f = 1 - (.45 - clamp(desce, -.3, .6) * 1.6) * dt; v.x *= f; v.z *= f; sp *= f; if (il > .1) somar(I.x * 5 * dt, I.z * 5 * dt, 8.6); }
      if (teto && !sd.teto) { sd.teto = true; emit('porbaixo'); }
      if (teto && sp < 5.5) { const dx = sp > .2 ? v.x / sp : Math.sin(P.face), dz = sp > .2 ? v.z / sp : Math.cos(P.face); v.x = dx * 5.5; v.z = dz * 5.5; }
      if (P.buf > 0 && !teto && (P.g || P.coyote > 0)) { P.h = HS; { const k = tb ? Math.max(0, desce) * Math.hypot(v.x, v.z) : 0; pular(I, il, true); P.v.y -= k; } emit('saltodeslize'); integrar(dt); return; } /* na ladeira o salto sai da linha do piso, e não da horizontal */
      grav(dt); integrar(dt); encarar(dt); if (contatoChao()) return;
      const fimT = !tb && P.stT > sd.T && !(I.slideHold && sp > 5 && P.stT < 1.6) && desce < .15 || il < .1 && P.stT > .25 && desce < .15;
      if (!P.g && P.coyote <= 0) { P.tk = { ...P.p }; P.tkb = null; P.cut = true; if (!any(P.p.x, P.p.y, P.p.z, HS)) go('ar'); }
      else if (fimT && !any(P.p.x, P.p.y + .05, P.p.z, HS)) go('chao'); else if (hit && P.hs < .5 && !teto) go('chao');
    },
    rola(dt, I, il) {
      const v = P.v, hs = Math.hypot(v.x, v.z), alvo = Math.max(5.2, hs); if (hs > .3) { v.x *= alvo / hs; v.z *= alvo / hs; } if (il > .1) somar(I.x * 6 * dt, I.z * 6 * dt, 8.6);
      if (P.buf > 0 && P.stT > P.sd.T * .5 && P.g && !any(P.p.x, P.p.y + .05, P.p.z, HS)) { P.h = HS; pular(I, il); integrar(dt); return; }
      grav(dt); integrar(dt); encarar(dt); if (contatoChao()) return;
      if (!P.g && P.coyote <= 0) { P.tk = { ...P.p }; P.tkb = null; P.cut = true; if (!any(P.p.x, P.p.y, P.p.z, HS)) go('ar'); } else if (P.stT >= P.sd.T) { if (!any(P.p.x, P.p.y + .05, P.p.z, HS)) go('chao'); }
    },
    vault(dt, I, il) {
      const c = P.sd, p = P.p; c.t += dt / c.T; const s = Math.min(1, c.t);
      if (c.k === 'apoio') { const ty = Math.min(1, s / .6), tx = sm(.25, 1, s); p.y = mix(c.a.y, c.b.y + .01, 1 - (1 - ty) ** 2); p.x = mix(c.a.x, c.b.x, tx); p.z = mix(c.a.z, c.b.z, tx); }
      else if (c.k === 'barreira') { p.x = mix(c.a.x, c.b.x, s); p.z = mix(c.a.z, c.b.z, s); p.y = mix(c.a.y, c.b.y, s) + Math.max(.14, c.rel - .58) * 4 * s * (1 - s); }
      else { p.x = mix(c.a.x, c.b.x, s); p.z = mix(c.a.z, c.b.z, s); const up = sm(0, Math.min(.5, c.inn + .16), s), dn = sm(Math.max(.5, c.out), 1.12, s); p.y = mix(mix(c.a.y, c.top + .05, up), c.b.y, dn); }
      near = perto(p.z);
      if (c.t >= 1) {
        const q = { speed: 1, lateral: .85, dash: 1.03, kong: 1, apoio: .9, barreira: 1.04 }[c.k], sp = Math.max(c.k === 'apoio' ? 3.8 : 4.6, c.sp * q); P.v.x = c.dx * sp; P.v.z = c.dz * sp; P.v.y = 0; P.coyote = .14; P.kong = c.k === 'kong' ? .25 : 0; P.tk = { ...p }; P.tkb = c.k === 'apoio' ? null : c;
        const f = apoio(p.x, p.y + .2, p.z, R); P.cut = true; if (f > p.y - .5) { if (c.k !== 'apoio' && f > p.y - .2) p.y = f; P.g = true; go('chao'); } else { P.v.y = -1; P.coyote = .14; go('ar'); }
      }
    },
    ar(dt, I, il) {
      const v = P.v, p = P.p; voar(dt, I, il);
      // já fora da borda, ainda dá tempo de pular
      if (P.buf > 0 && P.coyote > 0) { pular(I, il); }
      else if (P.buf > 0 && P.wallT > 0 && P.kickCD <= 0) chutar(I, il);
      else if (P.buf > 0 && recuperar(I, il)) return;
      else if (P.buf > 0 && W.hab.duplo && !P.usouD && P.airT > .16 && P.flip < 0 && !quaseChao()) { // segundo impulso: um só por salto, e nunca rouba o pulo de quem já está pousando
        P.usouD = true; P.buf = 0; v.y = Math.max(v.y, 0) * .25 + 8.8 * KJ; if (il > .1) somar(I.x / il * 1.6, I.z / il * 1.6, 9.4); P.cut = true; P.airT = .02; go('ar'); emit('duplo'); }
      if (!P.cut && !I.hold && P.airT > .07) { if (v.y > 3) v.y *= .6; P.cut = true; } // soltar cedo encurta o salto
      if (I.flip && P.flip < 0 && P.airT > .05 && !W.av) { P.flip = 0; P.gira = P.ultG = 'frente'; emit('giro'); }
      if (W.av && (P.atqBuf > 0 || P.forBuf > 0) && P.airT > .1 && golpear('voadora', I, il)) return;
      if (W.fluxo && P.atqBuf > 0 && P.airT > .08 && P.flip < 0) { const sp = Math.max(6, P.hs); if (golpear('voadora', I, il)) { P.sd.fluxo = sp; return; } }
      if (P.flip >= 0) { P.flip += dt / .55; if (P.flip >= 1) { P.flip = -1; P.emendaT = .7; emit('mortal'); } }
      if (I.eqP && abrir(I, il)) return; empuxo(dt, I, il); mirar(dt, I, il); grav(dt); integrar(dt); encarar(dt, P.ticT > 0 ? 14 : 7);
      if (P.g) { pousar(I, il); return; }
      if (pegar(il)) return;
      if (hit) { contato(I, il); if (!NOAR[P.st]) return; }
      if (P.st === 'ar' && v.y < -11) go('queda'); else if (P.st === 'queda' && v.y > -8) go('ar');
    },
    parede(dt, I, il) {
      const w = P.sd, o = outro(w.ax), p = P.p, v = P.v; const q = { ...p }, folga = Math.max(0, ((w.s > 0 ? w.b['min' + w.ax] : w.b['max' + w.ax]) - p[w.ax]) * w.s - R); if (folga > .002 && folga < 1.3) { p[w.ax] += w.s * Math.min(folga - .001, dt * 5); } q[w.ax] = p[w.ax] + w.s * (.1 + (folga < 1.3 ? folga : 0)); if (W.av && P.cordaCD <= 0 && pegarColuna()) return; const on = (() => { for (const b of near) if (b.type === 'solid' && overlap(q.x, p.y + .3, q.z, 1.1, b)) return true; })();
      if (P.buf > 0 && W.av) { const d = { x: 0, z: 0 }, so = Math.sign(w.d); d[w.ax] = -w.s * .6; d[o] = so * .8; const u = dirI(I, il), t = u && u[w.ax] * w.s < -.3 && achar(u, { cone: .75, max: 7 }) || achar(d, { cone: .55, max: 7 }); if (t) { P.wrCD = .28; lancar(t); emit('saltoparede', { t: 0, de: 'parede' }); return; } }
      if (P.buf > 0) { v.y = 10.6 * KJ; v[w.ax] = -w.s * 4.4; v[o] = Math.sign(w.d) * (Math.abs(v[o]) + .8); P.wrCD = .28; P.ticT = .12; const t = P.stT; P.buf = 0; P.cut = true; P.airT = .1; P.tk = { ...p }; P.tkb = null; go('ar'); emit('saltoparede', { t, de: 'parede' }); return; }
      if (!on || P.stT > w.T || il < .1 || (I[o] * Math.sign(w.d)) / (il || 1) < -.2) { P.wrCD = .35; const t = P.stT; P.coyote = 0; P.wallT = .16; P.wallN = { x: w.ax === 'x' ? -w.s : 0, z: w.ax === 'z' ? -w.s : 0 }; P.wallO = v[o]; go('ar'); emit('wallrun', { t }); return; }
      if (!W.av && !P.usou && P.stT > .16 && il > .3 && I[w.ax] * w.s / il > .86 && w.b.grab && w.b.maxy - p.y > 1.2) { P.usou = true; if (go('sobe', { ax: w.ax, s: w.s, b: w.b, sp: 8 })) { emit('sobe'); return; } } // da corrida de lado para cima
      v[w.ax] = w.s * 1.2; const sp = Math.max(W.av ? 7.4 : 8.4, Math.abs(v[o]) - dt); v[o] = Math.sign(w.d) * sp; v.y += G * Math.min(.97, (W.av ? mix(.95, .62, P.stT / w.T) : mix(.82, .5, P.stT / w.T)) + adere(w.b) * .22) * dt; grav(dt); integrar(dt); P.airT = .2; P.hs = sp; P.face = lerpA(P.face, Math.atan2(o === 'x' ? v.x : 0, o === 'z' ? v.z : 0), Math.min(1, dt * 14)); passo(dt, sp);
      if (P.g) { const t = P.stT; go('chao'); if (t > .3) emit('wallrun', { t }); return; }
      if (hit && hit.ax === o) { const e = borda(hit); if (e && e.rel > .9) agarrar(e, true); else if (W.av) { P.wrCD = .35; go('ar'); } }
    },
    sobe(dt, I, il) { // corrida vertical: o impulso acaba em pouco mais de meio segundo
      const w = P.sd, p = P.p, v = P.v, o = outro(w.ax), T = .58 * (1 + adere(w.b)), k = 1 - P.stT / T; v[w.ax] = w.s; v[o] = il > .1 ? I[o] * 3 : 0; v.y = 7.9 * Math.max(0, k) + .4; P.face = virar(w.ax, w.s); P.hs = 0;
      if (P.buf > 0 && P.stT > .08) { P.wallT = .2; P.wallN = { x: w.ax === 'x' ? -w.s : 0, z: w.ax === 'z' ? -w.s : 0 }; P.wallO = 0; go('ar'); chutar(I, il); return; }
      if (il > .3 && Math.abs(I[o]) / il > .66 && P.stT > .09 && k > .22 && P.wrCD <= 0) { const sg = Math.sign(I[o]); P.wrB = w.b; if (go('parede', { ax: w.ax, s: w.s, d: sg * 7, T: .5 + .45 * k, b: w.b })) { v[o] = sg * 6.8; v.y = clamp(v.y * .7, 2.6, 5); emit('parede'); return; } } // da subida para o lado, sem sair da parede
      const e = borda({ b: w.b, ax: w.ax, s: w.s }); if (e && e.rel < 2.12) { agarrar(e, il > .1 && I[w.ax] * w.s > .3); return; }
      integrar(dt); P.airT = .2; P.phase += dt * 3.4;
      if (k <= 0 || !hit || hit.b !== w.b && hit.ax !== w.ax || il > .1 && I[w.ax] * w.s < -.4) { v.y = Math.min(v.y, 1); P.wallT = .28; P.wallN = { x: w.ax === 'x' ? -w.s : 0, z: w.ax === 'z' ? -w.s : 0 }; P.wallO = 0; P.kickCD = 0; P.cut = true; go('ar'); }
    },
    agarra(dt, I, il) {
      const h = P.sd, p = P.p, o = outro(h.ax), y0 = h.edge - REACH; h.t += dt; h.vy += (-(p.y - y0) * 190 - h.vy * 15) * dt; p.y += h.vy * dt; P.v.x = P.v.y = P.v.z = 0; P.face = lerpA(P.face, virar(h.ax, h.s), Math.min(1, dt * 14));
      const into = il > .1 ? I[h.ax] * h.s : 0, lat = il > .1 && Math.abs(into) < .6 && h.busca !== 2 ? I[o] : 0; p[h.ax] += (h.wall - h.s * R - p[h.ax]) * Math.min(1, dt * 12);
      h.lado += (lat - h.lado) * Math.min(1, dt * 9);
      if (Math.abs(lat) > .35 && h.t > .25) { h.vl = Math.min(2.7, (h.vl || 1.2) + 5 * dt); const n = clamp(p[o] + Math.sign(lat) * h.vl * (1 + W.hab.maos) * dt, h.b['min' + o] + .1, h.b['max' + o] - .1), q = { ...p, [o]: n }; if (!any(q.x, q.y + .1, q.z, 1.2)) { p[o] = n; h.top = { ...h.top, [o]: n }; P.phase += dt * (.7 + h.vl * .55); } if (q[o] !== p[o] || Math.abs(n - h.b[(lat > 0 ? 'max' : 'min') + o]) < .11) h.fimL = (h.fimL || 0) + dt; if (h.fimL > .1 && il > .5 && !h.quina && quina(h, Math.sign(lat))) return; } else h.vl = 1.2;
      if (h.quina > 0) { h.quina -= dt; const d = h.vai2 - p[o]; p[o] += clamp(d, -3 * dt, 3 * dt); h.top = { ...h.top, [o]: p[o] }; h.lado = Math.sign(d) * Math.min(1, Math.abs(d) * 6); P.phase += dt * 1.8; return; }
      if (h.trava && (il < .1 || into > -.2)) h.trava = false; else if (h.trava && h.t > 1.05) h.want = true; // dobrou a quina e continua segurando a mesma direção: sobe, em vez de ficar parado
      if (h.pula) { h.pula.t += dt; const n = clamp(p[o] + h.pula.s * 5.6 * (1 - h.pula.t / .5) * dt, h.b['min' + o] + .1, h.b['max' + o] - .1), q = { ...p, [o]: n }; if (!any(q.x, q.y + .1, q.z, 1.2)) { p[o] = n; h.top = { ...h.top, [o]: n }; } h.lado = h.pula.s * 1.6; if (h.pula.t > .3) h.pula = null; else { P.buf = 0; return; } }
      if (P.buf > 0 && !W.av && Math.abs(lat) > .45 && h.t > .12) { const sg = Math.sign(lat), m = vizinha(h, sg); if (m) { lancar(m); return; } const livreL = Math.abs((sg > 0 ? h.b['max' + o] : h.b['min' + o]) - p[o]); if (livreL > .5) { P.buf = 0; h.pula = { s: sg, t: 0 }; h.vy += 1.7; emit('saltoborda'); return; } } // salto de lado pendurado na borda
      if (P.buf > 0 && into < -.35 && !h.trava) { P.buf = 0; P.wallT = .2; P.wallN = { x: h.ax === 'x' ? -h.s : 0, z: h.ax === 'z' ? -h.s : 0 }; P.wallO = 0; P.grabCD = .3; P.kickCD = 0; P.tkb = null; if (W.av) { const t = achar(dirI(I, il), { cone: .7, max: 7 }); if (t) { lancar(t); emit('saltoparede', { t: 0, de: 'frente' }); return; } } go('ar'); chutar(I, il); return; }
      if (W.av && h.t > .12) { // de beiral em beiral: a direção escolhe, o corpo salta
        const pede = P.buf > 0, sobeT = into > .55 && h.t > .42, sg = Math.sign(I[o]); let t = null; if (pede && Math.abs(lat) > .4) t = acharBeiral(h, sg, 0) || acharBeiral(h, sg, 1); else if ((pede || sobeT) && (h.b.beiral || any(h.top.x, h.edge + .01, h.top.z, HS))) t = acharBeiral(h, il > .2 ? I[o] : 0, 1); else if (I.slide) t = acharBeiral(h, 0, -1);
        if (!t && pede && h.b.beiral && Math.abs(lat) < .4 && into > -.35) { const costas = h.ax === 'x' ? { x: -h.s, z: 0 } : { x: 0, z: -h.s }; t = achar(costas, { cone: .7, max: 6, min: .3 }) || achar(costas, { cone: .7, max: 6 }); } if (t) { lancar(t); return; } if (pede && Math.abs(lat) > .4) P.buf = 0; }
      if (P.buf > 0) { h.want = true; P.buf = 0; }
      const livre = () => !any(h.top.x, h.edge + .01, h.top.z, HS);
      if ((h.want || into > .55 || h.fimL > .4) && h.t > .24 && livre()) { escalar({ ax: h.ax, s: h.s, b: h.b, top: h.top, edge: h.edge, wall: h.wall }, 0); return; }
      if ((h.want || into > .55 || h.fimL > .4) && h.t > .4 && !h.busca) { h.busca = 1; for (let k = 1; k < 13 && h.busca === 1; k++) for (const s of [-1, 1]) { const n = p[o] + s * k * .15, q = { ...h.top, [o]: n }; if (n > h.b['min' + o] + .1 && n < h.b['max' + o] - .1 && !any(q.x, h.edge + .01, q.z, HS)) { h.busca = 2; h.vai = n; break; } } }
      if (h.busca === 2 && !livre()) { const d = h.vai - p[o]; p[o] += clamp(d, -1.8 * dt, 1.8 * dt); h.top = { ...h.top, [o]: p[o] }; h.lado = Math.sign(d); P.phase += dt * 1.6; } // topo ocupado: anda de lado até achar espaço
      if (I.slide || into < -.6 && h.t > .3 && !h.trava) { P.grabCD = .45; p[h.ax] -= h.s * .1; P.cut = true; P.tk = { ...p }; P.tkb = h.b; go('ar'); emit('soltou'); }
    },
    escala(dt) {
      const c = P.sd, p = P.p; c.t += dt / .86 * (1 + W.hab.maos * .7); c.age += dt; const k = Math.max(0, 1 - c.age / .22), f = k * k * (3 - 2 * k); p.y = c.edge + curva(PY, c.t) + c.oy * f; p[c.ax] = c.wall + c.s * (curva(PZ, c.t) + c.oz * f);
      if (c.t >= 1) { p.x = c.top.x; p.y = c.top.y; p.z = c.top.z; P.v.x = Math.sin(P.face) * 3.4; P.v.z = Math.cos(P.face) * 3.4; P.v.y = 0; P.g = true; P.coyote = .12; P.cut = true; go('chao'); emit('subiu'); }
    },
  };
  S.queda = S.ar; const b0 = () => P.ultB || null;

  /* ---------- bicicleta ----------
     Montado, o corpo continua nos estados chao e ar, e tudo o que depende deles (moeda, checkpoint, armadilha, câmera) vale igual. O que muda é quem conduz o passo.
     Ela troca agilidade por embalo: corre mais que as pernas, mas arranca devagar, vira com raio maior e não sobe em nada. P.bici guarda o que a pose usa:
     ped volta do pedivela, pe em pé nos pedais, inc inclinação na curva, pit nariz para cima, bx abaixado, mola pancada do pouso */
  const PEDAL = [1.0, .24];
  function montar() {
    if (P.biciCD > 0) return; if (P.bici) { if (P.bici.abaixa && any(P.p.x, P.p.y + .05, P.p.z, HS)) return; desmontar('comando'); return; }
    const por = P.ferido ? 'ferido' : !P.g || P.st !== 'chao' && P.st !== 'desliza' || any(P.p.x, P.p.y + .05, P.p.z, HS) || P.gbox && P.gbox.tobo ? 'chao' : null; if (por) { emit('semBici', { por }); return; }
    P.bici = { ped: 0, pe: 1, py: .30, pz: .02, gui: PEDAL, golpe: 0, inc: 0, pit: 0, bx: 0, mola: 0, t: 0, emp: 0, vS: 0, freia: false, abaixa: false, teto: false }; if (W.eq.moto) Object.assign(P.bici, { moto: true, py: .36, pz: -.02, gui: [1.07, .22] }); /* moto: os dois pés parados na pedaleira */ P.biciCD = .35; P.prepT = -1; P.balT = P.skid = 0; P.slideBuf = 0; if (P.st !== 'chao') go('chao'); emit('montou');
    if (P.bici) Object.assign(P.bici, semTruque());
  }
  /* ---------- manobras da bicicleta ----------
     no ar, MORTAL gira para onde aponta o comando (frente, lado; solto ou para trás, de costas) e DESLIZAR segurado solta o corpo; no chão, MORTAL segurado empina.
     ep: há quanto tempo o botão está preso; emT: tempo empinado; em: quanto a frente subiu; tq: 1 super-homem, 2 sem mãos, 3 sem pés; tt: quanto o corpo já se soltou; tot: tempo solto; sol: DESLIZAR já foi solto desde o chão */
  const semTruque = () => ({ ep: 0, emT: 0, em: 0, tq: 0, tt: 0, tot: 0, sol: true }), EMPINA = 4;
  function mira2(I, il) { const v = P.v, hs = Math.hypot(v.x, v.z), dx = hs > .4 ? v.x / hs : Math.sin(P.face), dz = hs > .4 ? v.z / hs : Math.cos(P.face); return il > .3 ? [I.x / il * dx + I.z / il * dz, I.x / il * dz - I.z / il * dx] : [0, 0]; }
  function giraBici(I, il) { const [f, l] = mira2(I, il); return Math.abs(l) > .72 ? l > 0 ? 'esq' : 'dir' : f > .5 ? 'frente' : 'costas'; }
  function truqueAberto() { const b = P.bici; return !!b && b.tq > 0 && (b.au > 0 ? b.tq !== 6 && b.tt > .5 : b.tt > .4 && b.tot > .35); }
  function fimTruque() { const b = P.bici; if (!b || !b.tq) return; const k = b.tq, t = b.tot;
    if (k === 6) { if (!b.fimE) { b.fimE = 1; emit('truque', { k, t: Math.max(t, .6) }); } return; } /* o especial não cai: completa no pouso e o corpo volta ao banco sozinho (motoX) */
    const inteira = !(b.au > 0) || t >= b.au - .3; /* já voltando para a moto quando pousou: vale */ if (b.au > 0) mxDe(b).r = DESCANSO; b.tq = b.tt = b.tot = b.au = 0; if (t > .28 && inteira) emit('truque', { k, t }); }
  function truqueNoAr(dt, I, il, teto) {
    const b = P.bici; if (b.au) return; if (!I.slideHold) b.sol = true; const quer = I.slideHold && b.sol && !teto && P.flip < 0 && P.airT > .12;
    if (quer && !b.tq && !any(P.p.x, P.p.y + .05, P.p.z, HS)) { const [f, l] = mira2(I, il); b.tq = Math.abs(l) > .72 ? 3 : f < -.45 ? 2 : 1; b.tt = b.tot = 0; emit('estica'); }
    if (b.tq) { b.abaixa = false; if (quer) { b.tt = Math.min(1, b.tt + dt * 4.2); b.tot += dt; } else { b.tt -= dt * 5; if (b.tt <= 0) fimTruque(); } }
  }
  /* ---------- manobras da moto na Cratera GP ----------
     no ar, os toques seguidos no MORTAL escolhem a manobra antes de ela começar: 1 nac-nac, 2 super-homem, 3 can-can, 4 mortal para trás.
     Mais toques valem mais, mas duram mais: pousar no meio derruba. A barra do especial (P.esp, de 0 a 1) é enchida pela fase (cross-vida.js);
     cheia, o primeiro toque no ar já solta o especial (tq 6), que não derruba ninguém: se o chão chegar antes, ele termina no pouso.
     au: duração da manobra de toque */
  const motoX = () => !!(P.bici && P.bici.moto && W.terr && W.terr.cross), MXT = [0, 4, 1, 5], MXD = [0, .52, .85, 1.05], ESPD = 1.5, JANELA = .18, DESCANSO = .22;
  /* os toques escolhem a manobra antes de ela começar: cada toque soma um e, quando eles param (JANELA), sai a manobra daquele número.
     Enquanto uma manobra dura, e um instante depois dela (DESCANSO, o piloto acomodando de volta na moto), os toques não contam. mx: n toques, t desde o último, r descanso */
  const mxDe = b => b.mx || (b.mx = { n: 0, t: 9, r: 0 });
  function toqueMoto() { const b = P.bici, x = mxDe(b); if (P.flip >= 0 || b.tq || x.r > 0) return; if (P.esp >= 1 && !x.n) { especial(); return; } x.n = Math.min(4, x.n + 1); x.t = 0; emit('toque', { n: x.n }); }
  function lancaMoto(n) { const b = P.bici;
    if (n === 4) { P.flip = 0; P.giros = 0; P.gira = 'tras'; P.flipD = 1.1; emit('giro'); return; } /* mortal para trás: mais lento que o da bicicleta, só cabe nos super pulos */
    b.tq = MXT[n]; b.au = MXD[n]; b.tt = b.tot = 0; b.fimE = 0; emit('estica'); }
  function toquesMoto(dt, I) { const b = P.bici, x = mxDe(b); x.t += dt; if (x.r > 0 && !b.tq && P.flip < 0) x.r -= dt; if (I.flip && P.airT > .04) toqueMoto(); if (x.n && x.t >= JANELA) { const n = x.n; x.n = 0; if (!P.g && !b.tq && P.flip < 0) lancaMoto(n); } }
  function especial() { const b = P.bici; P.esp = 0; P.dobro = true; b.tq = 6; b.au = ESPD; b.tt = b.tot = 0; b.fimE = 0; if (b.mx) b.mx.n = 0; P.flip = -1; emit('especial'); }
  /* sobe rápido, segura e volta antes do fim; o especial volta ao banco também depois do pouso */
  function tempoMoto(dt) { const b = P.bici; if (!b.tq) { b.au = 0; return; } b.tot += dt;
    if (b.tq === 6) { if (b.fimE || b.tot >= b.au || P.g) { if (!b.fimE) fimTruque(); b.tt -= dt * 2.4; if (b.tt <= 0) { b.tq = b.tt = b.tot = b.au = 0; b.fimE = 0; mxDe(b).r = DESCANSO; } } else b.tt = Math.min(1, b.tt + dt / .45); return; }
    b.tt = clamp(Math.min(b.tot / .26, (b.au - b.tot) / .3), 0, 1); if (b.tot >= b.au) fimTruque(); }
  function fimEmpina() { const b = P.bici; if (!b) return; const t = b.emT; b.ep = b.emT = 0; if (t > .4) emit('empinou', { t }); }
  /* devolve true quando foi só um toque: aí salta e já gira, como sempre */
  function empinar(dt, I, teto) {
    const b = P.bici; b.sol = !I.slideHold; if (b.tq) fimTruque(); if (I.flip && !b.ep && P.g && P.hs > 4 && !teto && P.stumbleT <= 0) b.ep = 1e-6; if (!b.ep) return false;
    if (!I.flipHold) { const toque = b.ep <= .16; if (toque) { b.ep = 0; return P.g && !teto; } fimEmpina(); return false; }
    b.ep += dt; if (b.ep <= .16) return false; if (teto || b.freia || P.hs < 2.5) { fimEmpina(); return false; } if (!b.emT) emit('empina'); b.emT += dt; b.abaixa = false; P.h = HS; if (b.emT > EMPINA) { const t = b.emT; b.ep = b.emT = 0; cairDeCostas(t); } return false;
  }
  function cairDeCostas(t) { emit('virou', { t }); if (W.terr) { perdeEquilibrio(1, 'empinada'); if (P.bici) desmontar('tombo'); return; } desmontar('tombo'); P.v.x *= .4; P.v.z *= .4; P.stumbleT = 1; P.landed = 1; P.flow = 0; emit('tropeco', { fv: 0 }); }
  function animaTruque(dt) { const b = P.bici; b.em += ((b.emT > 0 ? .66 + .34 * Math.min(1, b.emT / EMPINA) ** 2 : 0) - b.em) * Math.min(1, dt * (b.emT > 0 ? 7 : 11)); if (b.em < .001) b.em = 0; }
  function desmontar(por) {
    const b = P.bici; if (!b) return; P.bici = null; P.biciCD = .35; P.flip = -1; P.h = HS; emit('desceu', { por, p: { ...P.p }, v: { ...P.v }, face: P.face, inc: b.inc, pit: b.pit, ped: b.ped, moto: !!b.moto }); if (P.st === 'chao' && any(P.p.x, P.p.y + .05, P.p.z, HS)) go('desliza', { T: .4 }); /* desceu embaixo de alguma coisa: segue agachado */
  }
  /* DESLIZAR segurado: abaixa sobre o guidão e passa por baixo do que está a 1 m do chão */
  function abaixar(I) { const b = P.bici, p = P.p, teto = b.abaixa && any(p.x, p.y + .05, p.z, HS); if (teto && !b.teto) emit('porbaixo'); b.teto = !!teto; b.abaixa = !!I.slideHold || !!teto; P.h = b.abaixa ? HB : HS; P.slideBuf = 0; return !!teto; }
  function pedalar(dt, I, il) {
    const v = P.v, b = P.bici, gb = P.gbox; let hs = Math.hypot(v.x, v.z), dx = hs > .4 ? v.x / hs : Math.sin(P.face), dz = hs > .4 ? v.z / hs : Math.cos(P.face); const sl = gb && gb.sl ? ((gb.sl.b - gb.sl.a) / (gb['max' + gb.sl.ax] - gb['min' + gb.sl.ax])) * (gb.sl.ax === 'x' ? dx : dz) : 0, liso = gb && gb.surf === 'vidro' ? .7 : gb && gb.surf === 'oleo' ? .3 : 1;
    const max = W.eq.bici * (1 + W.hab.folego) * (I.walk ? .4 : 1 + P.flow * .05 + (I.sprint ? .05 : 0)) * (P.boostT > 0 ? 1.35 : 1) * (P.stumbleT > 0 ? .5 : 1) * (P.preso > 0 ? .34 : 1) * Math.min(1, il * 1.05), ix = il > .1 ? I.x / il : dx, iz = il > .1 ? I.z / il : dz, cs = ix * dx + iz * dz, ang = Math.atan2(ix * dz - iz * dx, cs);
    b.freia = false; b.vS = sl * hs; P.skid = Math.max(0, P.skid - dt * 5);
    if (il > .1 && cs < -.35 && hs > 1.4) { hs = Math.max(0, hs - 21 * liso * dt); b.freia = true; if (hs > 3) P.skid = Math.min(1, P.skid + dt * 14); }
    else if (il < .1) hs = Math.max(0, hs - (1.4 + hs * .14 + (hs < 1.5 ? 4 : 0)) * dt);
    else { /* vira até onde o pneu segura: quanto mais rápido, maior o raio */
      const lim = (hs < 1.6 ? 7 : Math.min(4.8, 32 * liso / Math.max(3, hs))) * dt, g = clamp(ang, -lim, lim), c = Math.cos(g), s = Math.sin(g), nx = dx * c + dz * s; dz = dz * c - dx * s; dx = nx; if (Math.abs(ang) > .7 && hs > 6) hs -= 5 * dt;
      if (hs < max) hs = Math.min(max, hs + (P.boostT > 0 ? 34 : 2 + 9.5 * (1 - (hs / max) ** 1.6)) * Math.max(.2, cs) * liso * dt); else hs = Math.max(max, hs - (I.walk || P.stumbleT > 0 ? 14 : .8 + (hs - max) * .5) * dt); }
    if (hs > .3) hs = Math.max(0, hs - sl * 10.5 * dt); /* a ladeira segura na subida e dá embalo na descida */
    v.x = dx * hs; v.z = dz * hs; P.face = Math.atan2(dx, dz); P.hs = hs; P.mom = 0;
  }
  /* o salto da bicicleta: sai com o embalo que tem e soma a subida da rampa */
  function saltarBici() { if (W.terr) { saltarMorro(false); return; } const b = P.bici; decolar(JUMP * W.eq.biciP * (1 + W.eq.salto) + clamp(b.vS, 0, 7) * .6, 'bici'); }
  /* bater de verdade derruba; encostar devagar só para. Quem continua empurrando desce para seguir a pé */
  function bateu(dt, I, il) {
    const b = P.bici, v = P.v, h = hit; if (!h) { b.emp = 0; return false; } const hs = Math.hypot(v.x, v.z), perda = P.pre - hs, into = il > .1 ? I[h.ax] / il * h.s : 0;
    if (P.pre > 5.5 && perda > 3.2) { const f = P.pre, o = outro(h.ax); emit('bateu', { perda, b: h.b }); desmontar('batida'); v[h.ax] = -h.s * Math.min(3, f * .22); v[o] *= .45; P.stumbleT = f > 9.5 ? 1 : .55; P.landed = Math.min(1, f / 14); P.flow = P.mom = 0; return true; }
    b.emp = into > .6 && hs < 1.5 ? b.emp + dt : 0; if (b.emp > .3) { desmontar('parede'); return true; } return false;
  }
  function pousarBici(I, il) {
    const b = P.bici, fv = P.vy0, p = P.p, gb = P.gbox, ar = P.airT, novo = gb !== P.tkb, d = Math.hypot(p.x - P.tk.x, p.z - P.tk.z), f = P.flip, ajuda = P.ajuda; P.flip = -1; P.usou = P.usouD = P.usouR = false; P.semPulo = false; P.ajuda = P.jato = false;
    if (gb && gb.type === 'spring') { P.v.y = gb.forca || 17.5; P.g = false; P.gbox = null; P.airT = 0; P.cut = true; P.tk = { ...p }; P.tkb = gb; go('ar'); emit('mola'); return; }
    emit('pouso', { fv, surf: gb && gb.surf, y: p.y }); const cai = mt => { desmontar('tombo'); P.v.x *= .4; P.v.z *= .4; P.stumbleT = 1; P.landed = 1; P.flow = 0; go('chao'); emit('tropeco', { fv, mortal: mt }); };
    if (f >= 0 && f < .80 || truqueAberto()) { cai(true); return; } fimTruque(); if (fv < -21 - W.hab.pouso * 4 && segurou(fv)) { P.landed = 1; b.mola = 1; if (f >= .80) emit('mortal', { gira: P.gira }); go('chao'); return; } if (fv < -21 - W.hab.pouso * 4 && !(W.esc > 0 && escudar('queda'))) { cai(false); return; }
    if (f >= .80) emit('mortal', { gira: P.gira }); if (novo && !ajuda && d > 8.5 && ar > .55) emit('longo', { d: d - 2.5 }); P.landed = clamp((-fv - 4) / 14, 0, 1); b.mola = P.landed; if (fv < -14) { P.v.x *= .9; P.v.z *= .9; } go('chao');
  }
  /* a pose acompanha: deita na curva, levanta o nariz na subida e no salto, fica em pé para dar força e no ar */
  function vestirPose(dt, il, face0) {
    const b = P.bici, k = r => Math.min(1, dt * r), hs = P.hs, giro = Math.atan2(Math.sin(P.face - face0), Math.cos(P.face - face0)) / dt, forca = P.g && il > .1 && !b.freia; b.t += dt; b.inc += (clamp(-Math.atan(giro * hs / 24), -.62, .62) - b.inc) * k(P.g ? 9 : 3);
    const dy = P.g ? (W.terr ? P.rampa : hs > .5 ? b.vS / hs : 0) : clamp(P.v.y / Math.max(6, hs), -.55, .7) * .75; b.pit += (Math.atan(clamp(dy, -1.1, 1.1)) - b.pit) * k(P.g ? 14 : 3.5);
    if (b.moto) b.ped = 0; else if (forca && hs < W.eq.bici * 1.12) b.ped = (b.ped + Math.min(12.5, 2 + hs * .95) * dt) % (Math.PI * 2); else { const d = Math.PI / 2 - b.ped, a = Math.atan2(Math.sin(d), Math.cos(d)); b.ped += clamp(a, -6 * dt, 6 * dt); } /* sem força, o pedivela para na horizontal */
    b.pe += ((!P.g || P.boostT > 0 || forca && hs < W.eq.bici * .82 || W.terr && hs > 9 ? b.moto ? .75 : 1 : .12) - b.pe) * k(5); b.bx += ((b.abaixa ? 1 : 0) - b.bx) * k(13); b.mola = Math.max(0, b.mola - dt * 3.2);
    animaTruque(dt); if (b.au) tempoMoto(dt);
  }
  const PEDALA = {
    chao(dt, I, il) {
      const f0 = P.face, teto = abaixar(I), base = P.g || P.coyote > 0; if (P.gbox && P.gbox.tobo) { go('desliza', { T: .3 }); return; } /* fachada inclinada demais para rodar */
      if (P.buf > 0 && base && !teto) { P.h = HS; P.bici.abaixa = false; saltarBici(); integrar(dt); vestirPose(dt, il, f0); return; }
      const toque = empinar(dt, I, teto); if (!P.bici) return;
      if (toque) { saltarBici(); if (motoX()) { P.v.y = Math.max(P.v.y, 9.6); toqueMoto(); } else { P.flip = 0; P.giros = 0; P.gira = giraBici(I, il); P.v.y = Math.max(P.v.y, 9.6); emit('giro'); } integrar(dt); vestirPose(dt, il, f0); return; } /* MORTAL no chão: salta e já gira */
      if (W.terr) {
        P.raspaT -= dt; soprar(dt); if (descerMorro(dt, I, il, P.bici.abaixa)) return; P.hs = Math.hypot(P.v.x, P.v.z); if (P.bici.freia && P.hs > 6) P.skid = Math.min(1, P.skid + dt * 12); else P.skid = Math.max(0, P.skid - dt * 5); const alto = P.h; if (seguirMorro(dt)) { P.h = alto; vestirPose(dt, il, f0); return; } if (!P.bici) return; if (P.st === 'chao' && travou(dt, I, il)) return; if (!P.bici) return; encarar(dt, 12); contatoChao(); vestirPose(dt, il, f0); return;
      }
      if (W.eq.jato && I.eq && P.comb > .12 && base) { P.ajuda = true; decolar(5.2, 'jato'); P.ajuda = true; P.cut = true; return; }
      pedalar(dt, I, il); const g0 = P.g, b0_ = P.gbox, sobe = P.bici.vS; grav(dt); integrar(dt); if (bateu(dt, I, il)) return; const h = Math.hypot(P.v.x, P.v.z); P.hs = h; if (h > .9) P.face = lerpA(P.face, Math.atan2(P.v.x, P.v.z), Math.min(1, dt * 16));
      vestirPose(dt, il, f0); if (contatoChao()) return;
      if (g0 && !P.g && sobe > 1.4) { /* fim da rampa: o embalo continua para cima */ P.v.y = Math.min(8, sobe); P.coyote = 0; P.p.y += .02; }
      if (!P.g && P.coyote <= 0) { P.tk = { ...P.p }; P.tkb = b0(); P.tkv = P.hs; P.cut = true; P.semPulo = true; P.flip = -1; go('ar'); }
    },
    ar(dt, I, il) {
      const f0 = P.face, v = P.v; { const teto = abaixar(I), b = P.bici; if (b.ep && !(I.flipHold && P.airT < .6)) fimEmpina(); if (motoX()) toquesMoto(dt, I); truqueNoAr(dt, I, il, teto); }
      if (W.terr) { MORRO.ar(dt, I, il); if (P.bici) { P.h = P.bici.abaixa ? HB : HS; vestirPose(dt, il, f0); } return; }
      voar(dt, I, il); if (P.buf > 0 && P.coyote > 0) saltarBici(); if (!P.cut && !I.hold && P.airT > .07) { if (v.y > 3) v.y *= .6; P.cut = true; }
      if (I.flip && P.flip < 0 && P.airT > .05 && !P.bici.tq) { P.flip = 0; P.gira = giraBici(I, il); if (P.airT < .35) v.y = Math.max(v.y, 5); emit('giro'); } if (P.flip >= 0) { P.flip += dt / .58; if (P.flip >= 1) { P.flip = -1; emit('mortal', { gira: P.gira }); } }
      if (I.eqP && abrir(I, il)) return; empuxo(dt, I, il); grav(dt); integrar(dt); encarar(dt, 5); vestirPose(dt, il, f0); if (P.g) { pousarBici(I, il); return; } if (pegar(il)) return;
      if (hit) { const h = hit, into = il > .1 ? I[h.ax] * h.s : 0, e = borda(h); if (e && into > .3 && P.v.y < 6.5 || P.pre > 5.5 && P.pre - P.hs > 3.2) { desmontar('parede'); contato(I, il); if (!NOAR[P.st]) return; } }
    },
  }; PEDALA.queda = PEDALA.ar;

  /* parou encostado em alguma coisa e continua empurrando: o corpo resolve sozinho, sem precisar de embalo nem de botão */
  function ajudar(dt, I, il) { if (W.trilho) return false;
    const k = il > .4 && hits.x && hits.z ? (I.x * hits.x.s > I.z * hits.z.s ? 'x' : 'z') : hits.x ? 'x' : 'z', h = hits[k], into = W.assist && h && il > .4 && !I.walk ? I[h.ax] / il * h.s : 0; if (!P.g || into < .78 || P.hs > 3 || P.stumbleT > 0 || h.b.type !== 'solid' || h.b.sl) { P.empT = Math.max(0, P.empT - dt * 2); return false; }
    P.empT += dt; { // encostou perto da beirada de um poste ou parede fina: o ombro desliza para o lado livre mais próximo que tenha chão
      const b = h.b, o = outro(h.ax), p = P.p; if (P.empT > .05 && b.maxy - p.y > 1.5) { let m = null; for (const s of [-1, 1]) { const al = s > 0 ? b['max' + o] + R + .02 : b['min' + o] - R - .02, d = Math.abs(al - p[o]); if (d > .75 || m && d > m.d) continue; const q = { ...p, [o]: al }; if (any(q.x, p.y + .05, q.z, P.h)) continue; q[h.ax] += h.s * .5; if (any(q.x, p.y + .05, q.z, HL) && any(q.x, p.y + 1.1, q.z, .6) || apoio(q.x, p.y + .1, q.z) < p.y - .6) continue; m = { s, d }; } if (m) { const g = P.g, hv = hit, vx = P.v.x, vz = P.v.z; moveAxis(o, m.s * 2.6 * dt); P.g = g; hit = hv; P.v.x = vx; P.v.z = vz; return false; } }
    }
    const b = h.b, p = P.p, rel = b.maxy - p.y, vao = b.miny - p.y, f = P.face;
    if (b.grab && rel > .3 && rel <= 1.5 && vao <= .5 && P.empT > .06) { P.empT = 0; const hs = P.hs; P.face = virar(h.ax, h.s); P.hs = 0; if (tryVault({ b, d: 0, out: b['max' + h.ax] - b['min' + h.ax] + 2 * R, ax: h.ax, s: h.s, rel, vao: 0, into: 1 }, 4.4, false, false)) return true; P.hs = hs; P.face = f; return false; }
    if (vao > .87 && vao < 1.6 && P.empT > .14) { const q = { ...p }; q[h.ax] += h.s * .5; if (!any(q.x, p.y + .03, q.z, HL)) { P.empT = 0; P.face = virar(h.ax, h.s); P.v.x = P.v.z = 0; P.v[h.ax] = h.s * 5.6; go('desliza', { T: .75 }); emit('desliza'); return true; } }
    if (b.grab && rel > 1.5 && rel <= 4.2 && vao < .5 && P.empT > .22) { const q = { ...p }; q[h.ax] += h.s * .5; P.empT = 0; if (any(q.x, b.maxy + .02, q.z, HS)) return false; P.tk = { ...p }; P.tkb = P.gbox; P.v.y = 0; P.g = false; P.buf = 0; if (go('sobe', { ax: h.ax, s: h.s, b, sp: 4 })) { emit('sobe'); return true; } }
    return false;
  }
  /* recuperação: passou da borda sem pular e apertou o salto tarde demais: o corpo gira e se segura na quina que ficou para trás */
  function recuperar(I, il) {
    const p = P.p, v = P.v; if (W.trilho || P.usouR || !P.semPulo || P.grabCD > 0 || P.flip >= 0 || P.airT > .5 || v.y > 0) return false; let m = null;
    for (const b of near) {
      if (b.off || !b.grab || b.type !== 'solid' || b.sl) continue; const rel = b.maxy - p.y; if (rel < .15 || rel > 2.3) continue;
      for (const ax of ['x', 'z']) { const o = outro(ax); if (p[o] < b['min' + o] + .1 || p[o] > b['max' + o] - .1) continue; const s = p[ax] > b['max' + ax] ? -1 : p[ax] < b['min' + ax] ? 1 : 0; if (!s) continue; const wall = s < 0 ? b['max' + ax] : b['min' + ax], d = Math.abs(p[ax] - wall); if (d > 1.7 || m && d >= m.d) continue; const top = { ...p, y: b.maxy + .01 }; top[ax] = wall + s * Math.min(.45, (b['max' + ax] - b['min' + ax]) / 2); if (any(top.x, top.y, top.z, HS)) continue; const pe = { ...p }; pe[ax] = wall - s * R; if (floorY(pe.x, p.y + .1, pe.z) > b.maxy - REACH + .1) continue; /* mureta baixa: há chão logo ali, não é borda de se pendurar */ m = { d, e: { ax, s, b, top, edge: b.maxy, wall, rel } }; }
    }
    if (!m) return false; P.buf = 0; P.usouR = true; P.tk = { ...p }; agarrar(m.e, false); emit('recupera'); return true;
  }
  function chutar(I, il) { // tic tac se vinha de lado; salto na parede se vinha de frente
    const n = P.wallN, v = P.v, lado = Math.abs(P.wallO) > 3.2, nx = n.x !== 0; P.buf = 0; P.kickCD = .22; P.wallT = 0; P.cut = true; P.flip = -1; P.wrB = null; P.usou = false; P.airT = Math.max(P.airT, .1); P.tk = { ...P.p }; P.tkb = null;
    if (W.av) { const i = Math.hypot(I.x, I.z), t = achar(i > .3 && I.x * n.x + I.z * n.z > .2 ? { x: I.x / i, z: I.z / i } : { x: n.x, z: n.z }, { cone: .7, max: 6 }); if (t) { lancar(t); emit('saltoparede', { t: 0, de: 'frente' }); return; } }
    if (lado) { v.y = 10.9 * KJ; const f = P.wallO * 1.0; if (nx) { v.x = n.x * 4.6; v.z = f; } else { v.z = n.z * 4.6; v.x = f; } P.ticT = .2; emit('tictac'); }
    else { v.y = 11.3 * KJ; v.x = n.x * 7.2 + (nx ? 0 : clamp(I.x, -1, 1) * 2.4); v.z = n.z * 7.2 + (nx ? clamp(I.z, -1, 1) * 2.4 : 0); P.ticT = .34; emit('saltoparede', { de: 'frente' }); }
    P.face = Math.atan2(v.x, v.z);
  }
  /* contato com parede no ar: agarrar, correr, subir ou só encostar, conforme altura, ângulo e velocidade */
  function contato(I, il) {
    const h = hit, b = h.b, p = P.p, o = outro(h.ax), rel = b.maxy - p.y, vo = P.v[o], into = il > .1 ? I[h.ax] * h.s : 0; if (b.type !== 'solid') return;
    if (P.grabCD <= 0 && P.v.y < 6.5 && (into > -.2)) {
      if (rel > .3 && rel <= 1.2 && (into > .3 || il < .1 && P.pre > 2) && b.grab && P.stumbleT <= 0) { const ob = { b, d: 0, out: 9, ax: h.ax, s: h.s, rel, vao: 0, into: 1 }, f = P.face; P.face = virar(h.ax, h.s); const hs = P.hs; P.hs = 0; if (tryVault(ob, Math.max(4.2, P.pre), false, true)) return; P.hs = hs; P.face = f; }
      const e = !W.trilho && borda(h); if (e && rel > .8 && !(Math.abs(vo) > 6 && into < .35)) { agarrar(e, into > .3); return; }
    }
    if (W.trilho) return;
    const alta = rel > 1.9 && p.y > b.miny - .3;
    if (alta && P.wrCD <= 0 && P.flip < 0 && Math.abs(vo) > 4.4 && Math.abs(vo) > P.pre * .55 && P.v.y < 8.5 && P.airT > .07 && il > .1 && I[o] * Math.sign(vo) > .3 && P.wrB !== b) { P.wrB = b; if (go('parede', { ax: h.ax, s: h.s, d: vo, T: (W.av ? 1.25 : clamp(.75 + (P.pre - 6) * .12, .7, 1.25)) * (1 + adere(b)), b })) { P.v.y = clamp(P.v.y * .6, 2.4, 4.4); emit('parede'); } return; }
    if (alta && b.grab && !P.usou && into > .72 && P.v.y > -7 && P.pre > 2.5 && rel > 2.4) { P.usou = true; if (go('sobe', { ax: h.ax, s: h.s, b, sp: P.pre })) emit('sobe'); return; }
    if (adere(b) && into > .4 && P.v.y < -2.4) P.v.y = -2.4; // luvas: em metal e vidro o corpo escorrega devagar em vez de cair
    P.wallT = .2; P.wallN = { x: h.ax === 'x' ? -h.s : 0, z: h.ax === 'z' ? -h.s : 0 }; P.wallO = vo;
  }
  /* mira fina: plataformas estreitas puxam de leve o corpo para o centro */
  function mirar(dt, I, il) { if (W.trilho) return ;
    P.reach = null; const p = P.p, v = P.v;
    if (v.y < 4 && P.flip < 0) for (const b of near) if (b.fino && b.maxy < p.y + .2) { const h = p.y - b.maxy, t = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 2 * G * 1.1 * h))) / (G * 1.1); if (t > .7) continue; const fx = p.x + v.x * t, fz = p.z + v.z * t, m = .85; if (fx < b.minx - m || fx > b.maxx + m || fz < b.minz - m || fz > b.maxz + m) continue; const mx = Math.min(.45, (b.maxx - b.minx) / 2), mz = Math.min(.45, (b.maxz - b.minz) / 2), tx = clamp(fx, b.minx + mx, b.maxx - mx), tz = clamp(fz, b.minz + mz, b.maxz - mz), a = 16 * dt, q = Math.max(t, .08); v.x += clamp((tx - fx) / q, -a, a); v.z += clamp((tz - fz) / q, -a, a); break; }
    // borda no caminho: a animação já estica os braços
    if (P.grabCD > 0 || P.flip >= 0) return; const ax = Math.abs(v.x) > Math.abs(v.z) ? 'x' : 'z', o = outro(ax), va = v[ax]; if (Math.abs(va) < 2.5) return; const s = Math.sign(va);
    for (const b of near) { if (!b.grab || b.type !== 'solid' || b.sl || p[o] < b['min' + o] || p[o] > b['max' + o]) continue; const t = ((s > 0 ? b['min' + ax] : b['max' + ax]) - p[ax]) * s / Math.abs(va) - R / Math.abs(va); if (t < 0 || t > .42) continue; const rel = b.maxy - (p.y + v.y * t - G * .5 * t * t); if (rel > .8 && rel < 2.6 && (!P.reach || t < P.reach.t)) P.reach = { t, edge: b.maxy }; }
  }

  /* ---------- armadilhas: cada uma é uma caixa que liga e desliga com o relógio ---------- */
  function atingir(a) {
    if (P.inv > 0 || escudar(a.tipo)) return; if (!(W.terr && a.leve)) desmontar('golpe'); if (W.terr) { emit('dano', { tipo: a.tipo, vx: a.vx }); if (a.leve) perdeEquilibrio(a.leve, a.tipo); else { if (a.vx) P.v.x += Math.sign(a.vx) * 4; tombar(a.tipo); } P.inv = Math.max(P.inv, .8); return; } if (W.fluxo) { P.inv = .9; P.stumbleT = Math.max(P.stumbleT, .3); emit('dano', { tipo: a.tipo, vx: a.vx }); return; } /* na fuga a armadilha tira vida, não para a corrida */ P.inv = 1.4; const salvo = W.letal && W.coletes < W.hab.colete; if (salvo) { W.coletes++; emit('colete', { tipo: a.tipo, resta: W.hab.colete - W.coletes }); } else emit('dano', { tipo: a.tipo, vx: a.vx }); if (W.letal && !salvo) { P.morto = true; return; }
    const v = P.v, h = Math.hypot(v.x, v.z), dx = h > .5 ? v.x / h : Math.sin(P.face), dz = h > .5 ? v.z / h : Math.cos(P.face); P.flow = P.mom = 0; P.stumbleT = .55;
    if (any(P.p.x, P.p.y + .05, P.p.z, HS)) { v.x *= -.4; v.z *= -.4; return; }
    if (a.vx) { v.x = Math.sign(a.vx) * 6.5; v.z = -dz * 2.5; } else { v.x = -dx * 5; v.z = -dz * 5; } v.y = 5.4;
    P.ant = P.st; P.st = 'ar'; P.sd = null; P.stT = 0; P.h = HS; P.g = false; P.gbox = null; P.coyote = 0; P.buf = 0; P.flip = -1; P.airT = .1; P.cut = true; P.grabCD = .25; P.cordaCD = .4; P.tk = { ...P.p }; P.tkb = null; // única troca fora da tabela: a pancada interrompe qualquer manobra
  }
  /* escudo: gasta uma carga, protege por um instante e recarrega com o tempo. Vale antes do colete, que não recarrega */
  function escudar(tipo) { if (!(W.esc > 0)) return false; W.esc--; if (W.escT <= 0) W.escT = W.eq.escV; P.inv = Math.max(P.inv, 1.7); emit('escudo', { tipo, resta: W.esc }); return true; }
  function armadilhas(dt) {
    const p = P.p; P.vento = 0; P.noGas = false; for (const a of W.traps) {
      if (a.tipo === 'gas') { /* gás: não mata no toque; conta quanto a pessoa respira. Vale a altura da cabeça */ if (p.z > a.z - a.raio && p.z < a.z + a.raio && a.on(W.t, p)) { const c = a.caixa(W.t, p), h = p.y + P.h * .9; if (p.x > c[0] && p.x < c[3] && h > c[1] && h < c[4] && p.z > c[2] && p.z < c[5]) { P.noGas = true; P.tox += dt / a.forca; if (P.tox >= 1) { P.tox = .35; atingir(a); } } } continue; }
      if (p.z < a.z - a.raio || p.z > a.z + a.raio || !a.on(W.t, p)) continue; const c = a.caixa(W.t, p); if (p.x + .24 < c[0] || p.x - .24 > c[3] || p.y + P.h * .94 < c[1] || p.y > c[4] || p.z + .24 < c[2] || p.z - .24 > c[5]) continue;
      if (a.tipo === 'vento') { P.vento = a.forca; if (P.st === 'ar' || P.st === 'queda' || P.st === 'chao') P.v.x += a.forca * (P.g ? .45 : 1) * dt; } else atingir(a);
    }
  }
  /* ---------- um passo de 1/120 s ---------- */
  function step(dt, I) {
    W.t += dt; if (P.tox > 0 && !P.noGas) P.tox = Math.max(0, P.tox - dt * .42); setMovers(W.t); if (W.placas.length) { if (P.g && P.gbox && P.gbox.type === 'placa' && P.pl[P.gbox.id] === undefined) { P.pl[P.gbox.id] = W.t; emit('placa'); } setPlacas(); } const p = P.p; near = perto(p.z);
    if (P.g && P.gbox && P.gbox.type === 'move') { const m = W.movers.find(m => m.b === P.gbox); if (m) p[m.ax] += m.d; }
    if (P.g && P.gbox && P.gbox.vel) { hit = null; moveAxis('z', P.gbox.vel * dt); }
    if (P.gbox) P.ultB = P.gbox;
    for (const k of ['emendaT', 'buf', 'slideBuf', 'rollBuf', 'kickCD', 'grabCD', 'wallT', 'wrCD', 'boostT', 'stumbleT', 'balT', 'ticT', 'kong', 'inv', 'cordaCD', 'atqBuf', 'forBuf', 'seqT', 'combT', 'fisgaCD', 'preso', 'runT', 'biciCD']) if (P[k] > 0) P[k] -= dt;
    if (W.esc < W.eq.cargas && (W.escT -= dt) <= 0) { W.esc++; W.escT = W.esc < W.eq.cargas ? W.eq.escV : 0; emit('escudoCheio'); } if (P.comb < 1 && P.combT <= 0 && (P.g || P.st === 'agarra' || P.st === 'coluna' || P.st === 'escala')) P.comb = Math.min(1, P.comb + dt / W.eq.jatoV); if (I.gancho && W.eq.gancho) fisgar(I);
    if (I.jump) P.buf = W.av ? .26 : .16; if (W.av) { if (I.atq) P.atqBuf = .32; if (I.forte) P.forBuf = .32; if (P.seqT <= 0 && P.st !== 'luta') P.seq = 0; } else if (W.fluxo && I.atq) P.atqBuf = .26; if (I.slide) { P.slideBuf = .16; if (!P.g) { P.rollBuf = .34; if (W.trilho) P.v.y = Math.min(P.v.y, -17); } } // no metrô, deslizar no ar desce na hora
    P.corteT -= dt; if (W.ferido !== undefined && p.z < W.ferido) P.ferido = true; P.flow = Math.max(0, P.flow - (P.g ? .06 : 0) * dt); P.stT += dt;
    const il = Math.hypot(I.x, I.z); if (il > 1) { I.x /= il; I.z /= il; } if (P.bici && (!PEDALA[P.st] || P.ferido || !W.eq.bici)) desmontar(P.ferido ? 'ferido' : 'queda'); if (I.bici && W.eq.bici) montar(); (P.bici ? PEDALA[P.st] : W.terr && MORRO[P.st] || S[P.st])(dt, I, Math.min(1, il)); if (W.traps.length) armadilhas(dt);
  }
  /* onde o salto atual vai terminar */
  const GP = { x: 0, z: 0 };
  function prever() {
    if (P.st !== 'ar' && P.st !== 'queda') return null; let { x, y, z } = P.p, vy = P.v.y; const dt = 1 / 30;
    for (let i = 0; i < (P.leve < 1 ? 130 : 60); i++) { vy -= (vy < 0 ? G * 1.15 : G) * P.leve * dt; const ny = y + vy * dt; x += P.v.x * dt; z += P.v.z * dt; if (vy < 0) for (const b of perto(z, x)) if (!b.off && x > b.minx && x < b.maxx && z > b.minz && z < b.maxz) { const t = topo(b, x, z); if (t <= y + .1 && t >= ny) return { x, y: t, z, t: i * dt, imp: -vy }; } if (W.terr && vy < 0) { const t = W.terr.h(x, z); if (ny <= t) { W.terr.g(x, z, GP); const l = Math.sqrt(1 + GP.x * GP.x + GP.z * GP.z); return { x, y: t, z, t: i * dt, gx: GP.x, gz: GP.z, imp: (P.v.x * GP.x + P.v.z * GP.z - vy) / l }; } } y = ny; }
    return null;
  }
  return { montar, desmontar, tombar, perdeEquilibrio, TERRA, tempo, modo, levar, achar, argola, escudar, vento, contra: a => { P.face = Math.atan2(a.x - P.p.x, a.z - P.p.z); P.inv = Math.max(P.inv, .55); P.seq = 0; return golpear('contra', null, 0); }, colide(x, y, z, h) { for (const b of perto(z, x)) if (overlap(x, y, z, h, b)) return b; return null; }, GOLPE, get G() { return G; }, W, P, R, RUN, HS, build, reset, step, snap, restore, setMovers, floor: floorY, look, prever, perto, topo, path: t => [curva(PY, t), curva(PZ, t)] };
};
