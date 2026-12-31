/* Gestos: camada por cima das gravações. Só muda a imagem do corpo, nunca a física.
   Pouso com impacto, corpo no ar e um jeito diferente de passar cada obstáculo, sem repetir o anterior.
   Lado "a" é a perna que vai à frente; "b" é a mão que apoia. */
window.Gestos = function (T, { IX, misturar, novaPose }) {
  const Q4 = T.Quaternion, D = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const eu = new T.Euler(0, 0, 0, 'YXZ'), qa = new Q4(), qb = new Q4(), EX = new T.Vector3(1, 0, 0), EY = new T.Vector3(0, 1, 0), m = novaPose(), E3 = (o, x, y, z) => o.setFromEuler(eu.set(x * D, y * D, z * D));
  const BRACOS = [5, 6, 7, 8, 9, 10, 11, 12], TRONCO = [1, 2, 3, 4], PERNAS = [13, 14, 15, 16, 17, 18, 19, 20];
  const G = { vistos: {}, atual: '', mao: { L: 0, R: 0 }, alvo: { L: [0, 0, 0], R: [0, 0, 0] }, forca: null };
  /* sorteio sem repetir: cada saco esvazia antes de voltar ao começo */
  const saco = {}, ult = {};
  function tira(k, l) { let s = saco[k]; if (!s || !s.length) { s = saco[k] = l.slice(); for (let i = s.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [s[i], s[j]] = [s[j], s[i]]; } if (s.length > 1 && s[s.length - 1] === ult[k]) s.reverse(); } const n = G.forca && l.includes(G.forca) ? G.forca : s.pop(); ult[k] = n; G.atual = k + ':' + n; G.vistos[G.atual] = (G.vistos[G.atual] || 0) + 1; return n; }

  /* pose escrita em graus -> rotações das juntas */
  function monta(c, a, o) {
    const g = (n, k) => c[n + (k === a ? 'a' : 'b')] ?? c[n] ?? 0, d = a === 'L' ? 1 : -1;
    E3(o.q[0], c.pitch || 0, (c.yaw || 0) * d, (c.roll || 0) * d); E3(o.q[1], (c.sx || 0) * .5, (c.sy || 0) * .45 * d, (c.sz || 0) * .5 * d); E3(o.q[2], (c.sx || 0) * .5, (c.sy || 0) * .55 * d, (c.sz || 0) * .5 * d); E3(o.q[3], (c.hx || 0) * .4, (c.hy || 0) * .4 * d, 0); E3(o.q[4], (c.hx || 0) * .6, (c.hy || 0) * .6 * d, 0);
    for (const [k, s] of [['L', 1], ['R', -1]]) { const q = n => o.q[IX[n + k]], sf = g('sf', k), sa = g('sa', k), el = g('el', k), sobe = clamp((Math.max(Math.abs(sf), sa) - 65) / 115, 0, 1) * 24;
      E3(q('clav'), 0, 0, s * sobe); E3(q('arm'), -sf, 0, s * sa); q('arm').premultiply(qa.copy(q('clav')).conjugate()); E3(q('fore'), -el, 0, -s * Math.min(18, el * .16)); E3(q('hand'), g('pu', k) || -6, 0, 0);
      E3(q('thigh'), -g('hf', k), 0, s * g('ha', k)); E3(q('shin'), g('kn', k), 0, 0); E3(q('foot'), -g('an', k), 0, 0); E3(q('toe'), 0, 0, 0); }
    return o;
  }
  /* um gesto tem três momentos: preparo (ini), auge e saída (fim). A cabeça vai na frente, o tronco puxa, as pernas seguem e os braços chegam por último */
  const LADOS = ['hf', 'kn', 'an', 'ha', 'sf', 'sa', 'el'], ATRASO = { hx: .06, hy: .06, hf: -.02, kn: -.04, an: -.05, ha: -.02, sf: -.05, sa: -.06, el: -.08 }, qd = {};
  function abre(g) { for (const o of [g, g.ini, g.fim]) if (o) for (const n of LADOS) if (o[n] !== undefined) { o[n + 'a'] ??= o[n]; o[n + 'b'] ??= o[n]; delete o[n]; } g.ks = [...new Set([...Object.keys(g), ...Object.keys(g.ini || {}), ...Object.keys(g.fim || {})])].filter(k => k !== 'ini' && k !== 'fim' && k !== 'ks' && typeof (g[k] ?? g.ini?.[k] ?? g.fim?.[k]) === 'number'); return g; }
  function quadro(g, u, u0, u1, u2) { for (const k in qd) delete qd[k]; for (const k of g.ks) { const t = u + (ATRASO[k] ?? ATRASO[k.slice(0, -1)] ?? 0), v = g[k] ?? 0, a = g.ini && g.ini[k] !== undefined ? g.ini[k] : v, b = g.fim && g.fim[k] !== undefined ? g.fim[k] : v; qd[k] = t < u1 ? mix(a, v, sm(u0, u1, t)) : mix(v, b, sm(u1, u2, t)); } return qd; }
  const poe = (out, l, w) => { if (w > 0) for (const i of l) out.q[i].slerp(m.q[i], w); };

  /* ---------- no ar: braços abertos e joelhos encolhidos, um jeito por salto ---------- */
  const AR = {
    encolhe: { pitch: 10, sx: 20, hx: -16, hfa: 112, hfb: 98, kna: 122, knb: 114, ha: 9, an: -4, sf: 18, sa: 84, el: 26 },
    passada: { pitch: 9, sx: 6, hx: -8, hfa: 88, hfb: -12, kna: 78, knb: 62, ha: 5, an: -10, sfa: -30, sfb: 42, sa: 80, el: 22 },
    estrela: { pitch: -5, sx: -10, hx: 6, hfa: 34, hfb: 14, kna: 42, knb: 56, ha: 30, an: -18, sf: 6, sa: 104, el: 12 },
    asa: { pitch: 20, sx: 10, hx: -26, hfa: 58, hfb: 46, kna: 88, knb: 98, ha: 12, an: -14, sf: -26, sa: 74, el: 18 },
    guarda: { pitch: 6, sx: 20, hx: -10, hfa: 114, hfb: 60, kna: 112, knb: 74, ha: 7, an: 0, sfa: 58, sfb: 34, saa: 62, sab: 88, el: 48 }
  };
  AR.pirueta = { pitch: 2, sx: -4, hx: 2, hfa: 46, hfb: 26, kna: 74, knb: 66, ha: 7, an: -20, sf: 34, sa: 118, el: 30, volta: 360 };
  /* a subida do salto: joelho e braço contrário lançam o corpo para cima */
  const SOBE = {
    joelho: { pitch: 6, sx: -4, hx: -8, hfa: 104, hfb: -16, kna: 98, knb: 18, ha: 4, ana: 0, anb: -34, sfa: -40, saa: 26, ela: 34, sfb: 148, sab: 18, elb: 24 },
    bracos: { pitch: 4, sx: -12, hx: -14, hfa: 62, hfb: -20, kna: 74, knb: 26, ha: 5, ana: -8, anb: -34, sf: 142, sa: 34, el: 18 }
  };
  let ar = null, arA = 'L', arW = 0, arT = 0, arD = 1, sobeN = '', saiuY = 0, pisou = 9;
  /* ---------- mortal: o corpo gira igual; braços e pernas mudam ---------- */
  const MORTAL = {
    aberto: { sx: -4, hx: 8, hfa: 34, hfb: -4, kna: 34, knb: 46, ha: 30, an: -20, sf: 4, sa: 98, el: 14 },
    esticado: { sx: -10, hx: 14, hf: 2, kn: 6, ha: 3, an: -34, sf: 6, sa: 88, el: 8 },
    tesoura: { sx: 4, hx: 6, hfa: 94, hfb: -26, kna: 8, knb: 18, ha: 6, an: -30, sf: 20, sa: 78, el: 18 },
    chute: { sx: 8, sz: 10, hx: 4, hfa: 88, hfb: 46, kna: 4, knb: 112, haa: 26, hab: 6, an: -10, sfa: -20, saa: 72, sfb: 54, sab: 40, el: 40 }
  };
  let mo = '', moA = 'L';
  /* ---------- deslize ---------- */
  const DESL = {
    sentado: { h: .20, pitch: -18, sx: 30, hx: 6, hfa: 72, hfb: 82, kna: 14, knb: 42, ha: 7, an: 6, sf: -42, sa: 30, el: 10 },
    joelhos: { h: .47, pitch: -26, sx: -8, hx: 16, hfa: -20, hfb: -26, kna: 92, knb: 96, ha: 11, an: -46, sf: -6, sa: 82, el: 16 }
  };
  let de = '', deA = 'L', tr = 0, trT = 0;
  /* ---------- pouso ---------- */
  const CHAO = { // parado: o corpo inteiro. h é a altura do quadril
    umaMao: { d: .82, h: .44, pitch: 38, roll: 14, sx: 92, sz: 28, sy: 20, hx: -68, hfa: 134, hfb: 122, kna: 117, knb: 140, ha: 13, ana: 14, anb: 8, sfa: 22, saa: 66, ela: 38, sfb: 78, sab: 10, elb: 4, mao: 'b' },
    duasMaos: { d: 1, h: .42, pitch: 48, sx: 80, hx: -74, hfa: 142, hfb: 132, kna: 112, knb: 122, ha: 17, ana: 12, anb: -14, sf: 88, sa: 10, el: 6, mao: 'ab' },
    joelho: { d: 1.18, h: .41, pitch: 28, roll: 12, sx: 92, sz: 28, sy: 22, hx: -56, hfa: 134, hfb: 40, kna: 118, knb: 116, ha: 8, ana: 10, anb: -18, sfa: -48, saa: 40, ela: 14, sfb: 70, sab: 8, elb: 4, mao: 'b' },
    aberto: { d: .76, h: .47, pitch: 30, sx: 30, hx: -36, hfa: 126, hfb: 116, kna: 112, knb: 114, ha: 20, an: 6, sf: 14, sa: 92, el: 14, mao: '' },
    precisao: { d: .92, h: .47, pitch: 34, sx: 30, hx: -40, hfa: 128, hfb: 124, kna: 114, knb: 112, ha: 2, an: 8, sf: 58, sa: 46, el: 12, mao: '', roda: 1 }
  };
  const CORRE = { // correndo: as pernas seguem na passada; o tronco desce e a mão bate no chão
    toque: { d: .60, dobra: 46, tilt: 44, rola: 16, sx: 74, sz: 20, sy: 20, hx: -54, sfa: -34, saa: 58, ela: 34, sfb: 88, sab: 6, elb: 4, mao: 'b' },
    empurra: { d: .66, dobra: 46, tilt: 48, sx: 74, hx: -62, sf: 92, sa: 8, el: 6, mao: 'ab' },
    abre: { d: .56, dobra: 34, tilt: 24, sx: 30, hx: -36, sf: 24, sa: 84, el: 18, mao: '' }
  };
  let po = null, vk = '', va_ = 'L';
  function pousar(f, corre, fino) {
    const n = corre ? tira('corre', ['toque', 'empurra', 'abre']) : fino ? tira('fino', ['precisao']) : tira('parado', f > .5 ? ['duasMaos', 'joelho'] : ['umaMao', 'aberto']);
    po = { n, c: (corre ? CORRE : CHAO)[n], corre, t: 0, a: Math.random() < .5 ? 'L' : 'R', f: clamp(.62 + f * .6, 0, 1), k: corre ? 1 : mix(1.15, .92, f) };
  }

  /* ---------- obstáculos: o meio do gesto muda; a gravação de impulso e chegada continua ---------- */
  const OB = {
    umaMao: { roll: 58, pitch: 12, sz: -18, hx: -8, hy: 16, hfa: 78, hfb: 90, kna: 34, knb: 56, haa: 14, hab: -6, an: -14, sfa: 18, saa: 92, ela: 26, sfb: 16, sab: 10, elb: 8, ini: { roll: 20, pitch: 20, hfa: 96, hfb: 6, kna: 78, knb: 52, saa: 48, ela: 52 }, fim: { roll: 18, pitch: 14, hfa: 34, hfb: 74, kna: 18, knb: 62, saa: 70, ela: 44, sz: -6 } },
    tesoura: { pitch: -8, sx: 16, roll: 12, hx: -8, hfa: 92, hfb: 40, kna: 14, knb: 26, ha: 7, an: -16, sfa: 36, saa: 66, ela: 34, sfb: -14, sab: 20, elb: 12, ini: { pitch: 14, hfa: 104, hfb: -12, kna: 74, knb: 34, saa: 34 }, fim: { pitch: 8, hfa: 16, hfb: 84, kna: 20, knb: 30, saa: 50, roll: 4 } },
    giro: { pitch: 10, sx: 16, hx: -8, hfa: 84, hfb: 70, kna: 88, knb: 96, ha: 8, an: -8, sf: 30, sa: 56, el: 62, volta: 360, ini: { hfa: 90, hfb: 4, kna: 72, knb: 44, sa: 40, el: 40 }, fim: { hfa: 52, hfb: 20, kna: 38, knb: 56, sa: 66, el: 34, pitch: 14 } },
    estica: { roll: 34, pitch: -2, sx: 10, sz: -12, hx: -4, hy: 16, hfa: 82, hfb: 76, kna: 18, knb: 24, ha: 4, an: -18, sfa: 26, saa: 80, ela: 24, sfb: 6, sab: 16, elb: 10, ini: { roll: 14, pitch: 16, hfa: 98, hfb: 0, kna: 76, knb: 46, saa: 44, ela: 50 }, fim: { roll: 10, pitch: 10, hfa: 40, hfb: 66, kna: 20, knb: 48, saa: 62, ela: 42 } },
    abertas: { pitch: 36, sx: 14, hx: -36, hf: 88, kn: 24, ha: 36, an: -18, sf: 60, sa: 14, el: 10, ini: { pitch: 58, hfa: 34, hfb: 14, kn: 62, ha: 8 }, fim: { pitch: 16, hfa: 70, hfb: 40, kna: 38, knb: 50, ha: 10, sf: 10, sa: 46, el: 34 } },
    ladoLado: { pitch: 40, sx: 14, yaw: -20, hx: -30, hfa: 102, hfb: 92, kna: 108, knb: 112, ha: 4, an: -6, sf: 66, sa: 14, el: 12, ini: { pitch: 60, yaw: 0, hfa: 40, hfb: 16, kna: 66, knb: 56 }, fim: { pitch: 16, yaw: -4, hfa: 78, hfb: 24, kna: 50, knb: 60, sf: 6, sa: 44, el: 40 } },
    asas: { pitch: 18, sx: 12, hx: -20, hfa: 100, hfb: 4, kna: 98, knb: 44, ha: 6, an: -6, sf: 8, sa: 68, el: 32, ini: { sa: 34, el: 46, pitch: 12 }, fim: { hfa: 30, hfb: 52, kna: 30, knb: 78, sa: 46, el: 48, pitch: 12 } },
    sobeDuas: { pitch: 32, sx: 26, hx: -34, hfa: 108, hfb: 18, kna: 110, knb: 60, ha: 10, an: -4, sf: 56, sa: 16, el: 20, ini: { hfa: 80, sf: 70 }, fim: { hfa: 40, hfb: 46, kna: 46, knb: 78, pitch: 16, sx: 12, sf: 10, sa: 26, el: 44 } }
  };
  const QUAIS = { lateral: ['padrao', 'umaMao', 'tesoura', 'estica'], speed: ['padrao', 'umaMao', 'giro', 'estica'], dash: ['padrao', 'giro', 'tesoura'], kong: ['padrao', 'abertas', 'ladoLado'], apoio: ['padrao', 'asas', 'sobeDuas'] };

  /* c: { st, antes, novo, P, hs, dt, tl, land, lead, fino, out, bio } */
  G.corpo = function (c) {
    const { st, P, hs, dt, out } = c; G.mao.L = G.mao.R = 0; G.livre = st === 'slide' && de === 'joelhos'; if (P.bici) { po = ar = null; arW = 0; mo = de = vk = ''; return; }
    /* ar: o pulo comum fica com a gravação do atleta. Estes gestos só entram em queda longa ou no salto dado de cima de um obstáculo */
    const saiuAr = saiuY; pisou = st === 'vault' && P.sd && P.sd.k === 'apoio' ? 0 : pisou + dt; if (st !== 'air' && st !== 'flip') saiuY = P.p.y;
    if (st === 'air') { if (c.novo) { ar = null; arW = 0; po = null; sobeN = P.v.y > 4 && hs > 2.5 && pisou < .5 ? tira('sobe', ['joelho', 'bracos']) : ''; arA = c.lead === 'L' ? 'R' : 'L'; }
      if (SOBE[sobeN] && P.flip < 0 && !P.reach) { const w = .62 * sm(0, .08, P.airT) * (1 - sm(.26, .46, P.airT)); monta(SOBE[sobeN], arA, m); poe(out, TRONCO, w); poe(out, BRACOS, w); poe(out, PERNAS, w); }
      const total = P.airT + c.tl, alto = total > .98 && P.airT > (SOBE[sobeN] ? .40 : .14) && P.flip < 0 && !P.reach; if (!ar && alto) { const g = total > 1.1 && c.tl > .56; ar = tira(g ? 'arAlto' : 'ar', Object.keys(AR).filter(n => n !== 'pirueta' || g)); arT = 0; arD = clamp(c.tl - .14, .42, .72); }
      if (ar) { const some = Math.min(1 - sm(.36, .08, c.tl), P.reach || P.flip >= 0 ? 0 : 1), q = .80 * some; arW += clamp(q - arW, -dt * 7, dt * 5); if (arW > .01) { const v = P.airT * 7; monta(quadro(AR[ar], P.airT / (P.airT + c.tl), .10, .48, .90), arA, m); /* o ar mexe os braços */ for (const [i, s] of [[6, 1], [10, -1]]) { E3(qa, Math.sin(v + s) * 7, 0, Math.cos(v * 1.3 + s) * 6); m.q[i].premultiply(qa); } m.h.copy(out.h); poe(out, TRONCO, arW); poe(out, BRACOS, arW); poe(out, PERNAS, arW); qa.identity().slerp(m.q[0], arW * .6); out.q[0].slerp(m.q[0], arW * .6); if (AR[ar].volta) { arT += dt; qa.setFromAxisAngle(EY, AR[ar].volta * D * sm(0, 1, arT / arD) * (arA === 'L' ? 1 : -1)); out.q[0].premultiply(qa); } } }
    } else { ar = null; arW = 0; }
    /* mortal */
    if (st === 'flip') { if (c.novo || !mo) { mo = tira(P.gira === 'esq' || P.gira === 'dir' ? 'mortalLado' : 'mortal', P.gira === 'esq' || P.gira === 'dir' ? ['chute', 'aberto', 'tesoura'] : ['padrao', 'aberto', 'esticado', 'tesoura', 'chute']); moA = Math.random() < .5 ? 'L' : 'R'; }
      if (MORTAL[mo]) { const t = clamp(P.flip, 0, 1), w = .88 * sm(.04, .24, t) * (1 - sm(.76, .98, t)); monta(quadro(MORTAL[mo], t, .16, .48, .82), moA, m); poe(out, TRONCO, w); poe(out, BRACOS, w); poe(out, PERNAS, w); } } else mo = '';
    /* deslize: rampa íngreme pede sentado; no plano alterna */
    if (st === 'slide') { const rampa = !!(P.gbox && (P.gbox.sl || P.gbox.tobo)); if (c.novo || !de) { de = rampa ? tira('rampa', ['sentado']) : tira('desliza', ['padrao', 'sentado', 'joelhos']); deA = c.lead; } if (de === 'joelhos' && (P.vao || P.sd && P.sd.teto)) de = 'sentado'; /* de joelhos o corpo é alto demais para um teto de 1 m */ if (DESL[de]) { const w = sm(0, .16, P.stT) * .95; monta(DESL[de], deA, m); m.h.set(0, DESL[de].h, 0); const v = P.stT * 9; for (const [i, s] of [[6, 1], [10, -1]]) { E3(qa, Math.sin(v + s) * 4, 0, Math.cos(v * 1.2) * 4); m.q[i].premultiply(qa); } misturar(out, m, w, out); } } else de = '';
    /* agarrou o cabo caindo: o corpo dá o tranco e as pernas balançam até acalmar */
    if (st === 'corda') { if (c.novo) { tr = clamp((P.tranco || 0) / 16, 0, 1); trT = 0; (P.real || P).tranco = 0; if (tr > .2) { G.atual = 'cabo:tranco'; G.vistos[G.atual] = (G.vistos[G.atual] || 0) + 1; } } trT += dt; if (tr > .05) { const o = tr * Math.exp(-trT * 1.7) * Math.cos(trT * 6.2) * sm(0, .12, trT); for (const [i, k] of [[13, 62], [17, 54], [1, 12], [2, 12]]) out.q[i].premultiply(qa.setFromAxisAngle(EX, -o * k * D)); for (const i of [14, 18]) out.q[i].multiply(qa.setFromAxisAngle(EX, Math.max(0, tr * Math.exp(-trT * 2.2)) * 46 * D)); } } else tr = 0;
    /* pouso */
    if (c.novo && c.antes === 'air' && (st === 'run' || st === 'idle' || st === 'skid')) { const caiu = saiuAr - P.p.y, corre = st !== 'idle' && hs > 2.6; if (c.fino ? !corre && c.land > .3 : caiu > (corre ? 2 : 1.7) && c.land > .40) pousar(c.land, corre, c.fino); }
    if (po && st !== 'run' && st !== 'idle' && st !== 'skid') po = null;
    if (po) { const p = po, g = p.c; p.t += dt * p.k * (!p.corre && hs > 1.2 ? 2.4 : 1); const u = p.t / g.d; if (u >= 1) po = null; else {
      const w = sm(0, p.corre ? .20 : .13, u) * (1 - sm(p.corre ? .42 : .50, 1, u)) * p.f;
      if (p.corre) { monta(quadro(g, u, .02, .24, .60), p.a, m); poe(out, TRONCO, w); poe(out, BRACOS, w); E3(qa, g.tilt * w, 0, (g.rola || 0) * w * (p.a === 'L' ? 1 : -1)); out.q[0].premultiply(qa); qb.copy(out.q[0]).conjugate().multiply(qa.conjugate()).multiply(out.q[0]); const x = g.dobra * D * w; for (const i of [13, 17]) { out.q[i].premultiply(qb).multiply(qa.setFromAxisAngle(EX, -x)); out.q[i + 1].multiply(qa.setFromAxisAngle(EX, 2 * x * (1 - .25 * w))); out.q[i + 2].multiply(qa.setFromAxisAngle(EX, -x * .5)); } /* a perna dobra e continua na passada */ out.h.y -= .8 * (1 - Math.cos(x)); }
      else { monta(quadro(g, u, 0, .16, .74), p.a, m); if (g.roda) for (const [i, s] of [[6, 1], [10, -1]]) { E3(qa, Math.sin(p.t * 11 + s) * 26, 0, Math.cos(p.t * 11) * 16); m.q[i].premultiply(qa); } m.h.set(0, qd.h, 0); misturar(out, m, w, out); c.bio.y *= 1 - w * .8; }
      const chega = sm(.10, .20, u) * (1 - sm(.40, p.corre ? .56 : .62, u)); for (const k of 'LR') if (g.mao.includes(k === p.a ? 'a' : 'b') && chega > .3 && w > .3) { G.mao[k] = chega; const s = k === 'L' ? 1 : -1, z0 = p.corre ? .52 : .50; G.alvo[k] = [s * (g.mao === 'ab' ? .20 : .16), .03, p.corre ? Math.max(.02, z0 + .12 - hs * Math.max(0, p.t - g.d * .16) * .55) : z0]; }
    } }
    /* obstáculo */
    if (st === 'vault') { const s = P.sd, l = QUAIS[s.k]; if (c.novo || !vk) { vk = l ? tira(s.k, s.noAr ? l.filter(n => n !== 'giro') : l) : 'padrao'; va_ = c.lead; }
      const g = OB[vk]; if (g) { const t = clamp(s.t, 0, 1), w = sm(.02, .26, t) * (1 - sm(.70, 1, t)); monta(quadro(g, t, .10, .46, .86), va_, m); poe(out, TRONCO, w * .84); poe(out, BRACOS, w * .86); poe(out, PERNAS, w * .92); out.q[0].slerp(m.q[0], w * .92); if (g.volta) { qa.setFromAxisAngle(EY, g.volta * D * sm(.14, .92, t) * (va_ === 'L' ? 1 : -1)); out.q[0].premultiply(qa); } G.solta = g.volta && t > .24; } else G.solta = false;
    } else { vk = ''; G.solta = false; }
  };
  const junta = (o, ini, fim) => { for (const n in o) { o[n].ini ??= ini(o[n]); o[n].fim ??= fim(o[n]); abre(o[n]); } }, vale = (g, k) => g[k] ?? g[k.slice(0, -1)] ?? 0;
  junta(AR, g => ({ hfa: vale(g, 'hfa') * .5, hfb: vale(g, 'hfb') * .4 - 6, kna: vale(g, 'kna') * .55, knb: vale(g, 'knb') * .7, saa: vale(g, 'saa') * .6, sab: vale(g, 'sab') * .6, el: 44 }), g => ({ hfa: vale(g, 'hfa') * .55 + 8, hfb: vale(g, 'hfb') * .5 + 4, kna: vale(g, 'kna') * .42, knb: vale(g, 'knb') * .5, sa: 62, el: 30, pitch: 12 }));
  junta(MORTAL, () => ({ hf: 88, kn: 98, ha: 6, sf: 44, sa: 26, el: 62, sx: 22, hx: 14 }), () => ({ hfa: 74, hfb: 50, kn: 70, ha: 7, sf: 26, sa: 46, el: 40, sx: 14, hx: -8 }));
  junta(CHAO, g => ({ pitch: g.pitch * .5, sx: g.sx * .4, hx: 0, h: g.h + .2 }), g => ({ pitch: g.pitch * .92, sx: g.sx * .92, hx: g.hx * .8, h: g.h + .02 }));
  junta(CORRE, g => ({ sx: g.sx * .5, hx: -8 }), g => ({ sx: g.sx * .5, hx: -20, sf: 10, el: 60 }));
  junta(SOBE, () => ({}), () => ({})); junta(DESL, () => ({}), () => ({})); for (const n in OB) abre(OB[n]);
  Object.defineProperty(G, 'po', { get: () => po });
  G.lista = () => ({ ar: Object.keys(AR), corre: Object.keys(CORRE), parado: Object.keys(CHAO), obstaculo: QUAIS, mortal: Object.keys(MORTAL), sobe: Object.keys(SOBE), desliza: Object.keys(DESL) });
  return G;
};
