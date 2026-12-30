/* Trem Fora de Controle: as regras, sem nada de desenho (rodam igual no jogo e no robô de teste).
   O mundo anda S = 40 m/s × tempo. Um ponto parado do mundo, na coordenada s, está em z = S - s no ritmo do trem.
   Cada acontecimento dispara quando a pessoa passa pelo seu ponto (gat) e depois segue o relógio: túnel e ponte ganham lugar no mundo à frente dela,
   o descarrilamento e a batida avançam pelos vagões numa velocidade fixa. Voltar a um posto antes do ponto rearma tudo. */
window.Trem.Regras = function ({ L, W, P, D }) {
  const E = L.trem, V = E.V, est = E.est, EV = E.ev, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = t => (t = clamp(t, 0, 1)) * t * (3 - 2 * t), VN = 7 * E.RITMO, R = E.RITMO, K = E.K;
  /* as distâncias do percurso foram desenhadas para o mundo a 26 m/s e quem corre a 8,3: K leva cada uma para o ritmo de agora, e tudo chega no mesmo lugar do trem */
  const S = () => V * W.t, LONGE = 1e7, TT = 1.25; /* TT: tempo que um vagão balança antes de sair do trilho */
  let disp = {}, morte = null, causa = 'trilhos', avisos = [];
  const fora = (c, v) => { for (const b of c.boxes) b.off = v; };
  const pisa = c => !!(P.gbox && P.gbox.carro === c) || P.p.x > c.x - 1.7 && P.p.x < c.x + 1.7 && P.p.z < c.z0 + (c.desl || 0) + .5 && P.p.z > c.z1 + (c.desl || 0) - .5 && P.p.y > 1;
  const derruba = (c, por, t) => { if (c.ev.off) return; c.ev.off = true; c.ev.tF = t; if (pisa(c)) causa = por; fora(c, true); };
  const desloc = c => c.mov ? c.mov[0].q - c.mov[0].c0 : 0;
  function avisa(k, a, b) { avisos.push([k, a, b]); }
  /* ---------- disparos ---------- */
  const DISPARA = {
    descarrila(e, t) { est.descarrila = { t0: t, v: e.v * R, z0: e.comp.z0 + (e.folga || 0) }; avisa('descarrila'); },
    separa(e, t) { est.separa = { t0: t }; avisa('separa'); },
    tunel(e, t) { const sp = S() - P.p.z, s0 = sp + e.lead * K, s1 = sp + (P.p.z - e.fim) * (V + VN) / VN + 60 * K; est.tunel = { t0: t, s0, s1, v0: s0 + 90 * K, v1: s1 - 60 * K, passo: e.passo * K, y0: e.y0, y1: e.y1 }; avisa('tunel'); },
    estreito(e, t) { const s0 = S() - P.p.z + e.lead * K; est.estreito = { t0: t, s0, s1: s0 + e.len * K, x: e.x }; avisa('estreito'); },
    ponte(e, t) { const sp = S() - P.p.z, s0 = sp + e.lead * K, s1 = sp + (P.p.z - e.fim) * (V + VN) / VN + 80 * K; est.ponte = { t0: t, s0, s1, rajada: 0, aviso: 0, n: -1 }; avisa('ponte'); },
    desaba(e, t) { est.desaba = { t0: t, s: S() - P.p.z + e.lead * K, x: e.x }; avisa('desaba'); },
    obst(e, t, k) { est[k] = { obst: 1, t0: t, s: S() - P.p.z + e.lead * K, forma: e.forma, y0: e.y0, y1: e.y1, yt: e.yt, xa: e.xa, xb: e.xb, dz: e.dz }; avisa(k); },
    tomba(e, t, k) { est[k] = { tomba: 1, t0: t }; avisa(k); },
    batida(e, t) { const f = e.comp.cars[e.comp.cars.length - 1]; est.batida = { t0: t, tI: t + e.antes / R, zF: f.z1, onda: e.onda * R, caindo: [], bateu: false }; avisa('batida'); },
  };
  const lista = () => { const l = []; for (const k in EV) { l.push([k, EV[k]]); if (EV[k].separa) l.push(['separa', EV[k].separa]); } return l; };
  /* ---------- passo de 1/120 s ---------- */
  /* pouso em trem que anda: a velocidade que se trouxe do ar vira velocidade em relação ao trem de baixo (a física soma a do trem ao pular dele) */
  let antG = false, antB = null;
  function pousa(dt) { if (P.g && !antG && P.gbox && P.gbox.type === 'move' && P.gbox.carro) { const m = E.movers.find(q => q.b === P.gbox); if (m && m.ax !== 'y' && dt > 0) P.v[m.ax] -= m.d / dt; } antG = P.g; antB = P.gbox; }
  /* paredes do túnel e do ramal: cada caixa vai para o trecho em que o túnel está agora; fora dele fica longe (também para a câmera) */
  function solidos() { const s = S(); for (const b of E.solidos || []) { const u = b.solido === 'tunel' ? est.tunel : b.solido === 'ponte' ? est.ponte : est.estreito; if (u) { b.off = false; b.minx = b.x0; b.maxx = b.x1; b.minz = s - u.s1; b.maxz = s - u.s0; } else { b.off = true; b.minx = b.maxx = 1e5; } } }
  function passo(dt) {
    const t = W.t, p = P.p, s = S(); pousa(dt); solidos();
    if (!P.morto && !morte) for (const [k, e] of lista()) if (!disp[k] && p.z < e.gat) { disp[k] = true; (DISPARA[k] || DISPARA[e.tipo])(e, t, k); }
    /* descarrilamento: a frente anda pelos vagões; cada vagão balança, inclina e sai do trilho */
    const dr = est.descarrila; if (dr) { const zf = dr.z0 - dr.v * (t - dr.t0); for (const c of EV.descarrila.comp.cars) { const z0 = c.z0 + desloc(c); if (c.ev.tA == null && zf <= z0) c.ev.tA = t; if (c.ev.tA != null) { const u = (t - c.ev.tA) / TT; c.ev.inc = sm(u) * .16; if (u >= 1) derruba(c, 'descarrilou', t); } else c.ev.inc = z0 - zf < 70 ? .012 : 0; } dr.zf = zf; }
    /* composição vizinha que capota à vista de quem corre: cada vagão sai do trilho quando a pessoa chega a 'perto' metros dele, um atrás do outro */
    for (const k in est) { const u = est[k]; if (!u || !u.tomba) continue; const e = EV[k]; for (const c of e.comp.cars) { if (c.ev.off) continue; if (c.ev.tA == null && p.z - c.z0 < e.perto) c.ev.tA = t; if (c.ev.tA != null) { const q = (t - c.ev.tA) / .8; c.ev.lado = e.lado; c.ev.inc = sm(q) * .2; if (q >= 1) derruba(c, 'descarrilou', t); } } }
    /* engate que arrebenta: a parte da frente toma distância */
    const sp = est.separa; if (sp) { const e = EV.descarrila.separa, u = sm((t - sp.t0) / e.t * R), o = -e.max * u; for (const c of EV.descarrila.comp.cars.slice(e.k)) for (const m of c.mov) m.amp = o; for (const c of EV.descarrila.comp.cars) c.desl = desloc(c); }
    /* túnel: as vigas passam no ritmo do mundo; a armadilha só chega perto da pessoa quando uma viga está a menos de 12 m */
    const tu = est.tunel; E.tViga.z = LONGE; if (tu) { const sp2 = s - p.z, k = Math.round((sp2 - tu.v0) / tu.passo), sv = tu.v0 + k * tu.passo; if (sv >= tu.v0 - 1 && sv <= tu.v1 && Math.abs(sv - sp2) < 14) E.tViga.z = p.z; }
    E.tObst.z = LONGE; for (const k in est) { const u = est[k]; if (u && u.obst && Math.abs(s - u.s - p.z) < 14) E.tObst.z = p.z; }
    const es = est.estreito; E.tEstreito.z = LONGE; if (es && Math.abs(p.x - es.x) < 3) { const zA = s - es.s0, zB = s - es.s1; if (p.z < zA + 12 && p.z > zB - 12) E.tEstreito.z = p.z; }
    /* ponte: rajadas de vento de lado, de tempos em tempos, com aviso antes */
    const po = est.ponte; E.tVento.z = LONGE; if (po) { const e = EV.ponte.rajada, q = (t - po.t0) / e.per, n = Math.floor(q), f = (q - n) * e.per, dentro = s - p.z > po.s0 && s - p.z < po.s1; if (n !== po.n) po.n = n; const dir = n % 2 ? 1 : -1; po.rajada = dentro && f > e.per - e.dura ? dir : 0; po.aviso = dentro && f > e.per - e.dura - 1 && !po.rajada ? dir : 0; E.tVento.forca = po.rajada * e.forca; if (po.rajada) E.tVento.z = p.z; }
    /* ponte cedendo: cada vagão da linha cai quando a frente dele passa pelo vão */
    const ds = est.desaba; if (ds) for (const c of EV.desaba.comp.cars) { const f = s - c.z1 - ds.s; c.ev.inc = f > -V * .7 ? sm((f + V * .7) / (V * .7)) * .1 : 0; if (f >= 0) derruba(c, 'ponte', t); }
    /* batida de frente: o trem da contramão chega, a onda amassa os vagões de trás para a frente da pessoa e alguns tombam na linha ao lado */
    const bt = est.batida; E.tTomba.z = LONGE; if (bt) { if (!bt.bateu && t >= bt.tI) { bt.bateu = true; avisa('bateu'); } if (bt.bateu) { const zw = bt.zF + bt.onda * (t - bt.tI), e = EV.batida, cs = e.comp.cars, n = cs.length; bt.zw = zw; bt.caindo.length = 0;
      for (let i = n - 1; i >= 0; i--) { const c = cs[i], lado = e.lados[(n - 1 - i) % e.lados.length]; if (c.ev.tA == null && zw >= c.z1) c.ev.tA = t; if (c.ev.tA == null) continue; const u = t - c.ev.tA; c.ev.lado = lado; c.ev.inc = sm(u / .45) * .2; if (u > .35) derruba(c, 'colisao', t); const r = recua(u); if (lado < 0 && u > .45 && u < 1.35) bt.caindo.push({ z0: c.z0 + r, z1: c.z1 + r, xa: e.vaoL - 1.7, xb: e.vaoL + 1.7 }); }
      for (const k of bt.caindo) if (p.z < k.z0 + 14 && p.z > k.z1 - 14) E.tTomba.z = p.z; } }
    /* vagão inclinado: o corpo escorrega para o lado da queda */
    if (P.g && P.gbox && P.gbox.carro && P.gbox.carro.ev && P.gbox.carro.ev.inc > .02) { const c = P.gbox.carro, l = c.ev.lado || -1; P.v.x += l * 16 * Math.sin(c.ev.inc) * dt; P.balT = Math.max(P.balT || 0, .2); }
    if (p.y < E.chaoY && !morte && !P.morto) morte = causa;
  }
  /* depois de um vagão sair do trilho, o desenho dele freia e fica para trás */
  const recua = u => u > 0 ? .5 * 9 * u * u : 0;
  /* ---------- voltar a um posto ---------- */
  function reset(z, inicio) {
    morte = null; causa = 'trilhos'; avisos.length = 0; antG = true; antB = null; for (const m of E.movers) m.w = m.w0; /* as dificuldades do jogo mudam o ritmo das plataformas; aqui o ritmo é desenhado à mão */
    for (const [k, e] of lista()) {
      if (z > e.gat - .1) { disp[k] = false; est[k] = null; if (k === 'separa') for (const c of EV.descarrila.comp.cars) { for (const m of c.mov || []) m.amp = 0; c.desl = 0; } const C = e.comp; if (C && k !== 'estreito') for (const c of C.cars) { c.ev = {}; fora(c, false); } }
      else if (!disp[k]) { disp[k] = true; (DISPARA[k] || DISPARA[e.tipo])(e, W.t, k); }
      if (e.tipo === 'obst' && est[k] && z < e.gat - 90) est[k].s = S() - z - 3000; /* viaduto que já ficou para trás não aparece de novo mais à frente */
    }
    /* acidentes que já passaram ficam passados: os vagões caídos não voltam */
    for (const k of ['descarrila', 'desaba', 'batida', ...Object.keys(EV).filter(k => EV[k].tipo === 'tomba')]) if (disp[k] && EV[k]) for (const c of EV[k].comp.cars) { if (!c.ev.off) { c.ev.off = true; c.ev.tF = W.t - 30; c.ev.tA = W.t - 31; } fora(c, true); }
    if (est.batida) { est.batida.bateu = true; est.batida.caindo = []; est.batida.tI = Math.min(est.batida.tI, W.t - 30); }
    if (est.separa) { est.separa.t0 = W.t - 30; passo(0); }
    /* túnel e ponte: quem volta no meio deles continua dentro, com as vigas longe por um instante */
    const sp = S() - z;
    for (const k of ['tunel', 'ponte']) { const u = est[k], e = EV[k]; if (!u) continue; if (z <= e.fim) { u.s1 = Math.min(u.s1, sp - 160 * K); u.s0 = Math.min(u.s0, u.s1 - 40 * K); if (k === 'tunel') u.v1 = Math.min(u.v1, u.s1 - 60 * K); } else if (sp < u.s0 || sp > u.s1 - 30 * K) { const s0 = sp - 60 * K, s1 = sp + (z - e.fim) * (V + VN) / VN + 60 * K; Object.assign(u, { s0, s1 }); if (k === 'tunel') Object.assign(u, { v0: s0 + 30 * K, v1: s1 - 60 * K }); } }
    if (est.desaba && !est.desaba.s) est.desaba.s = sp;
    est.graca = { s: sp, t: W.t + 2.4 };
    /* quem volta num posto depois do ramal não pode encontrá-lo de novo mais à frente, na ponte */
    if (est.estreito && z <= EV.estreito.comp.z1) { est.estreito.s0 = sp - 3000; est.estreito.s1 = sp - 2900; }
    if (est.estreito && z > (EV.estreito.comp.z1)) { const u = est.estreito, zA = S() - u.s0, zB = S() - u.s1; if (z < zA + 30 && z > zB - 30) { u.s0 = sp + 300 * K; u.s1 = u.s0 + EV.estreito.len * K; } }
    if (inicio) { P.v.z = -8.6; P.face = Math.PI; } solidos();
  }
  /* ---------- fotografia do estado, para o robô voltar no tempo ---------- */
  const carrosEv = () => { const l = []; for (const k in EV) if (EV[k].comp && k !== 'estreito') l.push(...EV[k].comp.cars); return l; };
  function foto() { return JSON.stringify({ est, disp, morte, causa, c: carrosEv().map(c => [c.ev, c.desl || 0]), m: E.movers.map(m => [m.amp, m.q, m.d]), vf: E.tVento.forca, z: [E.tViga.z, E.tEstreito.z, E.tVento.z, E.tTomba.z, E.tObst.z], g: antG, b: antB ? L.boxes.indexOf(antB) : -1 }); }
  function volta(j) { const o = JSON.parse(j); for (const k in est) delete est[k]; Object.assign(est, o.est); disp = o.disp; morte = o.morte; causa = o.causa; carrosEv().forEach((c, i) => { c.ev = o.c[i][0]; c.desl = o.c[i][1]; fora(c, !!c.ev.off); }); E.movers.forEach((m, i) => { [m.amp, m.q, m.d] = o.m[i]; m.b['min' + m.ax] = m.q + m.lo; m.b['max' + m.ax] = m.q + m.hi; }); E.tVento.forca = o.vf; [E.tViga.z, E.tEstreito.z, E.tVento.z, E.tTomba.z, E.tObst.z] = o.z; antG = o.g; antB = o.b >= 0 ? L.boxes[o.b] : null;  solidos(); }
  for (const c of E.carros) c.ev = {};
  return { passo, reset, foto, volta, recua, S, get morte() { return morte; }, get avisos() { return avisos; }, est, TT };
};
