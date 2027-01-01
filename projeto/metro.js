/* Último Metrô: fuga por três linhas de trem com um guarda atrás. A corrida é automática; a pessoa troca de linha, pula e desliza.
   Trens parados bloqueiam a linha (ou viram caminho, quando têm rampa) e outros vêm de frente em alta velocidade.
   A posição de um trem que vem depende só de onde a pessoa está, então o encontro é sempre no mesmo ponto, e quem reage a tempo sempre passa.
   Os materiais, a luz dos túneis e as peças ficam em metro-materia.js; o que quebra e desaba, em metro-desastres.js. */
window.Metro = function (T, q) {
  const { M, box, cyl, city, L, addBox, pt, D } = q, PI = Math.PI, X = [-3.4, 0, 3.4], W2 = 6.7, HT = 3.12, VG = 13, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
  let sem = 17; const rn = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + sem / 2147483647 * (b - a); };
  const MT = window.MetroMateria(T, city), { kx, kq, kc } = MT, doc = MT.real, NC = { cast: false };
  /* concreto, peças e trens saem num lote só por trecho, com ou sem sombra conforme o lugar: dentro do túnel e da estação não há sol */
  let C = null, semSombra = false; const put = (m, g, x, y, z, o = {}) => q.put(m, g, x, y, z, m === M.mtKit || m === M.mtTrem ? { ...o, cast: !semSombra && !(C && (C.tipo === 'tunel' || C.tipo === 'estacao')) } : m === M.mtConc ? { ...o, cast: true } : o);
  const novo = (n, f) => { if (!M[n]) { M[n] = f(); if (city.compart) city.compart.add(M[n]); } };
  const placa = (n, txt, cor = '#1f7f86') => novo(n, () => { if (!doc) return M.dark; const t = Receita(T, 1, () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#fff'; g.fillRect(0, 138, 1024, 8); g.font = '700 92px "Barlow Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 512, 76); return c; }); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return new T.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .55 }); });
  const NV = [[8.9, 11.6], [9.9, 13.2], [10.8, 14.6]][D]; L.linhas = { x: X, v: z => mix(NV[0], NV[1], clamp(z / (L.fimZ || -1200), 0, 1)), vindos: [], fechados: [], y: 0,
    /* quem vem de frente espera parado, de farol aceso, logo antes do próximo bloqueio da linha, e só então arranca: nunca atravessa outro trem */
    monta() { for (const V of L.linhas.vindos) { let z = -1e9; for (const b of L.boxes) if (b.minx < V.x + 1.2 && b.maxx > V.x - 1.2 && b.maxy > V.y + .5 && b.miny < V.y + 3 && b.maxz < V.z + 1 && b.maxz > z && b.maxz - b.minz < 90) z = b.maxz; V.livre = V.z - z; V.ini = z + V.len + 1.2; } for (const r of L.roofs) r.semMirante = true; L.cenas.sort((a, b) => b.gat - a.gat); /* as cenas entram na ordem em que a pessoa chega nelas */ } };
  const zAt = m => C.z0 - m, p1 = (n, w, h, d, x, y, z, o = NC) => put(M.mtKit, kx(n, w, h, d), x, y, z, o), quad = (n, w, h, x, y, z, o = {}) => put(M.mtKit, kq(n, w, h), x, y, z, { cast: false, ...o });
  /* as peças que o jogo inteiro usa (bandeira, chegada) ficam numa camada só delas: dentro do túnel a cidade em volta é escondida, e elas não */
  const avulso = f => { if (city.em) city.em('mtAv'); f(); if (city.em) city.em(''); };
  /* repete f de tantos em tantos metros, sempre nos mesmos pontos do mundo: assim luminária, anel e pórtico casam com a conta da luz */
  const cada = (passo, fase, f, folga = .3) => { for (let n = Math.ceil((C.z1 + folga - fase) / passo); n * passo + fase < C.z0 - folga; n++) f(n * passo + fase, n); };
  /* leito, trilhos e passarela de serviço; tudo o que se pisa fica no mesmo nível */
  function leito(len, tipo) {
    const x = q.x, y = q.y, z = q.z, zc = z - len / 2; L.linhas.y = y; C = q.cur = { x, y, z0: z, z1: z - len, w: 12, len, semMirante: true, tipo };
    piso(C.z0, C.z1); L.roofs.push(C); if (tipo === 'tunel' || tipo === 'estacao') L.linhas.fechados.push({ z0: z, z1: z - len, tipo: tipo === 'estacao' ? 1 : 0, y });
    for (const e of [-1, 1]) { put(M.mtConc, box(1.5, .34, len, 4), x + e * (W2 - .72), y + .16, zc, NC); p1('listra', .07, .05, len, x + e * (W2 - 1.42), y + .335, zc); }
    pt(x, y, z - 1.4); pt(x, y, z - len + .9); q.z = z - len; q.B.fimPrep();
  }
  /* pedaço de leito: chão que segura, brita com dormentes e os seis trilhos. fs: só essas linhas (o resto é buraco) */
  function piso(z0, z1, fs) {
    const { x, y } = C, len = z0 - z1, zc = (z0 + z1) / 2; if (!fs) { addBox(x - W2 - .6, y - 1.5, z1, x + W2 + .6, y, z0, null, { surf: 'terra', grab: false }); put(M.mtConc, box(W2 * 2 + 1.4, .5, len, 4), x, y - .27, zc, NC); } const lados = fs ? fs.map(f => [X[f], 1.7]) : [[0, 7.2]];
    for (const [u, w] of lados) { const g = new T.PlaneGeometry(w * 2, len), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (u + (uv.getX(i) - .5) * w * 2) / 3.4 + .5, (uv.getY(i) * len - z0) / 2.72); put(M.mtLeito, g, x + u, y + .012, zc, { rx: -PI / 2, cast: false }); }
    for (const u of fs ? fs.map(f => X[f]) : X) for (const e of [-1, 1]) put(M.mtTrilho, box(.075, .15, len), x + u + e * .72, y + .075, zc, NC);
  }
  const parede = (e, h = 6.8) => addBox(C.x + e * (W2 + .3) - .3, C.y, C.z1, C.x + e * (W2 + .3) + .3, C.y + h, C.z0, null, { grab: false });
  /* vagão: uma malha só, com a pintura da linha. y é o leito; mat: parado ou andando */
  const vagao = (x, y, z, linha, frente = 0, mat = M.mtTrem, o = {}) => put(mat, MT.vagao(linha, frente), x, y, z, o), sanfona = (x, y, z, mat = M.mtTrem) => { const g = new T.BoxGeometry(2.1, 2.3, .95), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (776 + uv.getX(i) * 240) / 1024, 1 - (776 + uv.getY(i) * 240) / 1024); put(mat, g, x, y + 1.72, z, NC); };
  const luz = (cor, g, x, y, z, o = NC) => put(M.mtKit, MT.lz(cor, g), x, y, z, o);
  const picha = (i, w, h, x, y, z, ry) => put(M.mtArte, MT.arte(i % 8, w, h), x, y, z, { ry, cast: false });
  let nTr = 0, nPi = 0, fimEstacao = null; const colQ = [];
  /* ---------- miudezas que passam rente a quem corre ---------- */
  function tralha(e, z, k) {
    const { x, y } = C, X0 = x + e * (W2 - .75), y0 = y + .33; k %= 9;
    if (k === 0) { p1('metal', .62, 1.35, .9, X0, y0 + .67, z, {}); quad('armario', .86, 1.28, X0 - e * .32, y0 + .67, z, { ry: -e * PI / 2 }); }
    else if (k === 1) { for (const [a, b] of [[0, 0], [0, .62], [.02, 0]]) put(M.mtKit, kc(a ? 'preto' : 'ferro', .29, .88, 12), X0 + (b ? 0 : a), y0 + .44, z + b, {}); }
    else if (k === 2) for (let i = 0; i < 5; i++) p1(i % 2 ? 'conc' : 'mad', .24, .18, 2.3, X0 - .2 + (i % 3) * .27, y0 + .09 + (i > 2 ? .19 : 0), z + (i % 2) * .12, {});
    else if (k === 3) { put(M.mtKit, kc('mad', .62, .5, 16), X0, y0 + .62, z, { rz: PI / 2 }); put(M.mtKit, kc('preto', .44, .56, 14), X0, y0 + .62, z, { rz: PI / 2, cast: false }); }
    else if (k === 4) { p1('metal', .07, 2.2, .07, X0, y0 + 1.1, z, {}); quad('km', .8, .62, X0, y0 + 2.0, z + .05); }
    else if (k === 5) { p1('listra', .5, .9, .5, X0, y0 + .45, z, {}); luz('amb', box(.18, .16, .18), X0, y0 + 1.0, z, NC); }
    else if (k === 6) { for (let i = 0; i < 4; i++) p1('ferro', .09, .14, 5.2, X0 - .3 + i * .2, y0 + .07 + (i % 2) * .02, z, NC); }
    else if (k === 7) { p1('verde', .7, .62, 1.2, X0, y0 + .31, z, {}); quad('perigo', .56, .46, X0 - e * .36, y0 + .33, z, { ry: -e * PI / 2 }); }
    else { p1('metal', .06, 1.5, .06, X0, y0 + .75, z, {}); p1('preto', .3, .7, .22, X0, y0 + 1.6, z, {}); luz(k % 2 ? 'verm' : 'verde', box(.14, .14, .05), X0, y0 + 1.75, z + .13, NC); }
  }
  const DS = window.Metro.Desastres(T, { ...q, put, get x() { return q.x; }, get y() { return q.y; } }, { MT, X, W2, p1, luz, vagao, sanfona, sombra: v => { semSombra = !v; } });
  const B = {
    fase(n) { L.regioes.push({ z: q.z, n }); return q.B; },
    /* ---------- cenários ---------- */
    patio(len, o = {}) {
      leito(len, 'patio'); const { x, y, z0 } = C, zc = z0 - len / 2;
      for (const e of [-1, 1]) { parede(e, 5); const xm = x + e * (W2 + .28); put(M.mtConc, box(.5, 2.1, len, 3), xm, y + 1.05, zc); p1('conc', .7, .16, len, xm, y + 2.16, zc);
        cada(3.25, 0, z => { p1('preto', .07, 2.1, .07, xm, y + 3.2, z); }); for (const h of [2.7, 3.4, 4.15]) p1('metal', .04, .04, len, xm, y + h, zc); for (const [i, r] of [[0, .05], [1, .035]]) put(M.mtKit, kc('preto', r, len, 6), x + e * (W2 - .02), y + 1.5 + i * .16, zc, { rx: PI / 2, cast: false });
        cada(13, 6.5, (z, n) => { if ((n + (e > 0)) % 2) picha(nPi++, 4.6, 2.0, x + e * (W2 + .02), y + 1.12, z + 2, -e * PI / 2); });
        let k = rn(0, 9) | 0; cada(6.5, e > 0 ? 3.2 : .4, z => { if (rn() < .82) tralha(e, z, k += 4); }, 2); }
      /* fios de contato por cima de cada linha, até o fim do trecho */ for (const u of X) { p1('preto', .03, .03, len, x + u, y + 5.55, zc); p1('preto', .03, .03, len, x + u, y + 6.15, zc); }
      cada(13, 0, (z, n) => { if (Math.abs(z - (o.cai || 1)) > 1) return q.B.portal(z, n); const xc = x - W2 + .28; for (const a of [-.16, .16]) p1('metal', .09, 6.9, .09, xc + a, y + 3.45, z); p1('conc', .7, .5, .7, xc, y + .4, z); p1('conc', .7, .5, .7, x + W2 - .28, y + .4, z); DS.porticoCai(C, z, 'metal'); }, 1); return q.B;
    },
    /* pórtico da rede elétrica: colunas de treliça junto da linha, viga, isoladores e a lâmpada */
    portal(z, n) { const { x, y } = C; for (const e of [-1, 1]) { for (const a of [-.16, .16]) p1('metal', .09, 6.9, .09, x + e * (W2 - .28) + a, y + 3.45, z, {}); for (let k = 0; k < 7; k++) p1('metal', .44, .05, .05, x + e * (W2 - .28), y + .7 + k * .92, z, { rz: k % 2 ? .85 : -.85, cast: false }); p1('conc', .7, .5, .7, x + e * (W2 - .28), y + .4, z, {}); }
      p1('metal', W2 * 2 - .3, .2, .16, x, y + 6.85, z, {}); p1('metal', W2 * 2 - .3, .09, .09, x, y + 6.3, z); for (let k = 0; k < 11; k++) p1('metal', .05, .72, .05, x - 5.6 + k * 1.12, y + 6.55, z, { rz: k % 2 ? .95 : -.95, cast: false });
      for (const u of X) { put(M.mtKit, kc('conc', .07, .5, 8), x + u, y + 5.95, z, NC); } if (n % 2 === 0) { p1('preto', .5, .1, .3, x, y + 6.2, z); luz('luz', box(.42, .05, .24), x, y + 6.13, z, NC); } return q.B; },
    /* túnel: abóbada de concreto com anéis, luminárias de 8 em 8 metros, tubos, cabos, balizas no chão e pichação. tj: tijolo antigo no lugar do concreto */
    tunel(len, o = {}) {
      leito(len, 'tunel'); const { x, y, z0 } = C, zc = z0 - len / 2, H = 7, F = L.linhas.fechados[L.linhas.fechados.length - 1]; F.cor = o.cor; addBox(x - W2 - .6, y + H, C.z1, x + W2 + .6, y + H + .6, z0, null, { grab: false });
      put(o.tj ? M.mtTijolo : M.mtTunel, MT.arco(len), x, y, zc, NC); put(M.mtConc, box(W2 * 2 + 1.9, .5, len, 4), x, y + 8.5, zc); for (const e of [-1, 1]) { parede(e, H); put(M.mtConc, box(.5, 8.4, len, 4), x + e * (W2 + .66), y + 4.2, zc); }
      cada(8, 4, (z, n) => { put(M.mtKit, MT.anel(), x, y, z, NC); for (const e of [-1, 1]) p1('preto', .16, 1.1, .1, x + e * (W2 - .06), y + 1.95, z + .5); });
      for (const e of [-1, 1]) for (const h of [1.55, 1.8, 2.05, 2.3]) put(M.mtKit, kc(h > 2.2 ? 'verde' : 'preto', .045, len, 5), x + e * (W2 - .17), y + h, zc, { rx: PI / 2, cast: false });
      put(M.mtKit, kc(o.tubo || 'verm', .11, len, 8), x + W2 - .42, y + 5.0, zc, { rx: PI / 2, cast: false }); put(M.mtKit, kc('metal', .24, len, 10), x - W2 + .62, y + 5.2, zc, { rx: PI / 2, cast: false });
      cada(8, 0, (z, n) => { const li = MT.luzes(z); for (const e of [-1, 1]) { p1('metal', .22, .13, 2.0, x + e * (W2 - .28), y + 4.06, z); luz(li ? 'luz' : 'apag', box(.15, .07, 1.75), x + e * (W2 - .30), y + 3.96, z, NC); } if (city.luz && li) { const v = new T.Vector3(x + (n % 2 ? 4.6 : -4.6), y + 3.9, z); v.v = .62; v.raio = 15; city.luz(v); } });
      /* balizas rente ao chão, de quatro em quatro metros: são elas que contam a velocidade */ cada(4, 2, (z, n) => { for (const e of [-1, 1]) { p1('preto', .16, .3, .16, x + e * (W2 - 1.3), y + .5, z); luz(n % 4 === 0 ? 'amb' : e < 0 ? 'fria' : 'verde', box(.09, .09, .17), x + e * (W2 - 1.38), y + .58, z, NC); } });
      let k = rn(0, 9) | 0; cada(16, 8 + 4 * rn(), (z, n) => { const e = rn() < .5 ? -1 : 1, wx = x + e * (W2 - .015); if (rn() < .75) picha(nPi++, 4.4, 2.1, x - e * (W2 - .02), y + 2.0 + .7, z + rn(-1, 1), e * PI / 2); if (n % 2) { p1('metal', .1, 2.5, 1.5, wx, y + 1.55, z); quad('porta', 1.35, 2.3, wx - e * .07, y + 1.5, z, { ry: -e * PI / 2 }); quad('saida', .9, .7, wx - e * .3, y + 3.2, z); } else { p1('metal', .3, 1.5, 1.2, wx - e * .1, y + 1.4, z); quad('armario', 1.15, 1.42, wx - e * .27, y + 1.4, z, { ry: -e * PI / 2 }); quad('km', .7, .55, wx - e * .4, y + 2.9, z); } });
      cada(13, 2, z => { if (rn() < .55) tralha(rn() < .5 ? -1 : 1, z, k += 4); }, 3); return q.B;
    },
    /* boca: a frente do túnel, com alas de concreto, faixa zebrada, letreiro e refletores */
    boca(txt) { const { x, y, z0 } = C, z = z0 + .7, cena = fimEstacao; for (const e of [-1, 1]) { const inteira = !(cena && e === cena.lado); if (inteira) put(M.mtConc, box(6.7, 11.4, 1.4, 4), x + e * (W2 + 3.3), y + 5.7, z); p1('conc', 1.0, 9.2, .5, x + e * (W2 + .4), y + 4.6, z + .8, {}); if (inteira) picha(nPi++, 4.4, 2.2, x + e * (W2 + 3.6), y + 2.0, z + .72, 0); quad(e < 0 ? 'perigo' : 'saida', 1.0, .8, x + e * (W2 + .42), y + 3.5, z + 1.07); for (const h of [2.6, 4.5]) luz(e < 0 ? 'verm' : 'verde', box(.2, .2, .1), x + e * (W2 + .42), y + h, z + 1.1, NC); }
      put(M.mtConc, box(W2 * 2 + .4, 3.4, 1.4, 4), x, y + 9.7, z); p1('listra', W2 * 2, .5, .2, x, y + 8.1, z + .72); p1('conc', W2 * 2 + 13.6, .4, 1.9, x, y + 11.5, z, {}); placa('pl' + txt, txt); put(M['pl' + txt], new T.PlaneGeometry(9, 1.4), x, y + 9.7, z + .72, NC); for (const e of [-1, 1]) { p1('preto', .7, .24, .5, x + e * 3.2, y + 10.75, z + 1.0); luz('luz', box(.6, .06, .4), x + e * 3.2, y + 10.62, z + 1.0, NC); } return q.B; },
    estacao(len, nome, o = {}) {
      leito(len, 'estacao'); const { x, y, z0 } = C, zc = z0 - len / 2, H = 7.6, hp = 1.15; addBox(x - 13, y + H, C.z1, x + 13, y + H + .5, z0, null, { grab: false }); put(M.mtConc, box(27, .6, len, 5), x, y + H + .3, zc); placa('es' + nome, nome); const pp = M['es' + nome];
      for (const e of [-1, 1]) {
        parede(e, 6); put(M.mtConc, box(6.4, hp - .1, len, 3), x + e * (W2 + 3.1), y + (hp - .1) / 2, zc, NC); put(M.mtPiso, box(6.5, .1, len, 2), x + e * (W2 + 3.05), y + hp - .05, zc, NC); luz('amar', box(.42, .03, len), x + e * (W2 + .55), y + hp + .012, zc); p1('listra', .06, .2, len, x + e * (W2 - .12), y + hp - .12, zc);
        { const g = new T.PlaneGeometry(len, H - hp), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * len / 4.8); put(M.mtAzul, g, x + e * (W2 + 6.15), y + (H + hp) / 2, zc, { ry: -e * PI / 2, cast: false }); put(M.mtConc, box(.4, H + .6, len, 4), x + e * (W2 + 6.4), y + H / 2 + .3, zc); }
        /* a parede que fecha a estação de cada lado do túnel */ put(M.mtConc, box(6.6, H, .4, 4), x + e * (W2 + 3.3), y + H / 2, z0 - .2, NC);
        const cai = o.quebra === e ? z => z < z0 - 9 : () => false; /* deste lado quem desenha as colunas é a cena que as derruba */
        cada(10, 5, (z, n) => { const xc = x + e * (W2 + 2.2), some = cai(z); if (some) colQ.push(z); else put(M.mtKit, kc('conc', .36, H - hp, 14), xc, y + (H + hp) / 2, z, NC), put(M.mtKit, kc('verde', .39, .5, 14), xc, y + hp + 2.6, z, NC); put(M.mtKit, kc('preto', .42, .3, 14), xc, y + hp + .15, z, NC); if (some && n % 2) return;
          if (n % 2) { p1('metal', 4.7, .86, .1, x + e * (W2 + 2.6), y + H - 1.6, z - 2); if (pp) put(pp, new T.PlaneGeometry(4.5, .7), x + e * (W2 + 2.6), y + H - 1.6, z - 1.88, NC); for (const k of [-2, 2]) p1('metal', .05, 1.1, .05, x + e * (W2 + 2.6) + k, y + H - .7, z - 2); }
          else if (!some) { /* banco, lixeira e máquina iluminada */ p1('mad', .5, .09, 2.4, x + e * (W2 + 4.9), y + hp + .5, z - 3); p1('mad', .08, .5, 2.4, x + e * (W2 + 5.18), y + hp + .85, z - 3); for (const k of [-.9, .9]) p1('preto', .5, .5, .09, x + e * (W2 + 4.9), y + hp + .25, z - 3 + k); put(M.mtKit, kc('metal', .24, .8, 10), xc + e * .1, y + hp + .4, z - 1.1, NC); p1(n % 4 ? 'verm' : 'verde', .8, 2.0, 1.1, x + e * (W2 + 5.6), y + hp + 1.0, z + 1.6); luz('fria', new T.PlaneGeometry(.8, .5), x + e * (W2 + 5.19), y + hp + 1.55, z + 1.6, { ry: -e * PI / 2, cast: false }); }
          { const g = new T.PlaneGeometry(3.6, 1.8), uv = g.attributes.uv, i = (n * 3 + (e > 0 ? 1 : 0)) & 3; for (let k = 0; k < 4; k++) uv.setXY(k, (i % 2) * .5 + uv.getX(k) * .5, 1 - (i >> 1) * .25 - (1 - uv.getY(k)) * .25); p1('metal', .07, 2.0, 3.8, x + e * (W2 + 6.1), y + hp + 2.0, z); put(M.mtCartaz, g, x + e * (W2 + 6.05), y + hp + 2.0, z, { ry: -e * PI / 2, cast: false }); } });
        for (let k = 3; k < len - 2; k += 4.6) if (rn() < .62 && !cai(z0 - k)) L.lugares.push({ x: x + e * (W2 + rn(2.9, 5)), y: y + hp, z: z0 - k, ry: -e * PI / 2 }); }
      cada(5, 2.5, (z, n) => { p1('preto', 25.6, .34, .3, x, y + H - .18, z); for (const u of [-9.2, 0, 9.2]) { p1('metal', .4, .1, 3.5, x + u, y + H - .34, z + 2.5); luz('luz', box(.28, .05, 3.3), x + u, y + H - .40, z + 2.5, NC); } if (city.luz && n % 2) { const v = new T.Vector3(x, y + H - .8, z); v.v = .5; v.raio = 16; city.luz(v); } });
      for (const u of X) p1('preto', .03, .03, len, x + u, y + 5.7, zc); if (o.quebra) fimEstacao = { st: C, col: colQ.splice(0), lado: o.quebra }; return q.B;
    },
    ponte(len, o = {}) {
      leito(len, 'ponte'); const { x, y, z0 } = C, zc = z0 - len / 2;
      for (const e of [-1, 1]) { parede(e, 5); const xt = x + e * (W2 + .2); const R = o.carreta && e > 0 ? [o.carreta + 26, o.carreta + 13] : null, fora = z => !(R && z < R[0] - .5 && z > R[1] + .5); for (const [h, l] of [[.55, .6], [4.7, .5]]) for (const [a, b] of R ? [[z0, R[0]], [R[1], C.z1]] : [[z0, C.z1]]) p1('verde', .4, l, a - b, xt, y + h, (a + b) / 2, {}); for (const h of [1.2, 1.75]) put(M.mtKit, kc('ferro', .05, len, 6), xt - e * .22, y + h, zc, { rx: PI / 2, cast: false });
        cada(6.5, 0, (z, n) => { if (!fora(z)) return; p1('verde', .34, 4.3, .34, xt, y + 2.6, z, {}); p1('verde', .5, .7, .9, xt, y + 4.4, z); p1('verde', .5, .7, .9, xt, y + .95, z); }, .1); cada(6.5, 3.25, (z, n) => fora(z) && p1('verde', .2, 7.4, .2, xt, y + 2.65, z, { rx: n % 2 ? .98 : -.98, cast: false }), .1);
        let k = rn(0, 9) | 0; cada(13, 3 + rn(0, 2), z => { if (rn() < .6) tralha(e, z, k += 4); }, 3); }
      cada(13, 0, (z, n) => { if (o.carreta && Math.abs(z - o.carreta) < 1) { p1('verde', .34, 2.4, .36, x - W2 - .2, y + 5.85, z, {}); DS.carretaNaPonte(C, z, [z + 26, z + 13]); return; } p1('verde', W2 * 2 + .7, .42, .4, x, y + 6.95, z, {}); p1('verde', W2 * 2 + .3, .16, .2, x, y + 5.95, z); for (let k = 0; k < 9; k++) p1('verde', .1, 1.2, .1, x - 5.9 + k * 1.475, y + 6.45, z, { rz: k % 2 ? .9 : -.9, cast: false }); for (const e of [-1, 1]) { p1('verde', .34, 2.4, .36, x + e * (W2 + .2), y + 5.85, z, {}); p1('verde', .18, 2.3, .18, x + e * (W2 - .8), y + 5.7, z, { rz: e * .8, cast: false }); } p1('preto', .5, .1, .3, x, y + 5.82, z); luz('luz', box(.42, .05, .24), x, y + 5.76, z, NC); }, .3);
      for (const u of X) p1('preto', .03, .03, len, x + u, y + 5.6, zc); return q.B;
    },
    /* ---------- na linha ---------- f: 0 esquerda, 1 meio, 2 direita; m: metros desde o começo do trecho */
    barreira(m, ...fs) { for (const f of fs) { const x = C.x + X[f], y = C.y, z = zAt(m); addBox(x - 1.3, y, z - .12, x + 1.3, y + .95, z + .12, null, { surf: 'madeira' }); p1('listra', 2.6, .26, .07, x, y + .80, z + .05, {}); p1('verm', 2.6, .22, .07, x, y + .42, z + .05, {}); for (const e of [-1, 1]) { for (const s of [-1, 1]) p1('metal', .07, 1.0, .07, x + e * 1.05, y + .47, z + s * .2, { rx: s * -.36 }); p1('conc', .3, .16, .9, x + e * 1.05, y + .08, z, NC); luz('amb', box(.15, .17, .12), x + e * 1.05, y + 1.03, z + .03, NC); } } return q.B; },
    cancela(m, ...fs) { for (const f of fs) { const x = C.x + X[f], y = C.y, z = zAt(m); addBox(x - 1.35, y + 1.12, z - .14, x + 1.35, y + 3.0, z + .14, null, { grab: false, surf: 'metal' }); for (const e of [-1, 1]) { p1('metal', .13, 3.1, .16, x + e * 1.4, y + 1.55, z, {}); p1('conc', .4, .2, .8, x + e * 1.4, y + .1, z); luz('verm', box(.13, .13, .08), x + e * 1.4, y + 3.18, z + .05, NC); }
        p1('listra', 2.7, .28, .24, x, y + 1.26, z, {}); p1('metal', 2.7, .12, .16, x, y + 2.95, z, {}); for (let k = 0; k < 6; k++) p1('metal', .05, 1.5, .05, x - 1.1 + k * .44, y + 2.15, z - .05, { rz: k % 2 ? .28 : -.28 }); quad('desce', 1.5, 1.2, x, y + 2.1, z + .1); for (const e of [-1, 1]) quad('grade', .5, 1.35, x + e * 1.05, y + 2.12, z + .06); } return q.B; },
    /* trem parado: n vagões; com rampa, o teto vira caminho */
    trem(m, f, n = 1, o = {}) { const x = C.x + X[f], y = C.y, z = zAt(m), len = n * VG - .3, li = nTr++ % 3, b = addBox(x - 1.33, y, z - len, x + 1.33, y + HT, z, null, { grab: false, surf: 'metal' }); b.trem = b.vaz = true;
      for (let i = 0; i < n; i++) { const zv = z - i * VG - VG / 2 + .15; vagao(x, y, zv, li, i === 0 ? 1 : i === n - 1 ? -1 : 0); if (i) sanfona(x, y, z - i * VG + .15); for (const s of f === 0 ? [1] : f === 2 ? [-1] : [-1, 1]) if ((nPi++ + i) % 3 === 0) picha(nPi, 4.2, 1.45, x + s * 1.35, y + 1.35, zv + rn(-3, 3), s * PI / 2); }
      if (o.rampa) { const R = 6.2, r = addBox(x - 1.25, y, z, x + 1.25, y + HT, z + R, null, { grab: false, surf: 'metal' }); r.sl = { ax: 'z', a: y + HT, b: y }; r.vaz = r.trem = true; const S = Math.hypot(R, HT), a = Math.atan(HT / R); for (let i = 0; i < 5; i++) p1('mad', .47, .09, S, x - 1 + i * .5, y + HT / 2 - .04 - (i % 2) * .012, z + R / 2, { rx: a }); for (let i = 1; i < 8; i++) p1('mad', 2.3, .05, .09, x, y + HT * i / 8 + .03, z + R * (1 - i / 8), { rx: a, cast: false }); for (const e of [-1, 1]) p1('listra', .1, .2, S, x + e * 1.24, y + HT / 2 + .02, z + R / 2, { rx: a, cast: false }); for (const k of [.35, .7]) for (const e of [-1, 0, 1]) p1('metal', .12, HT * k, .12, x + e * 1.05, y + HT * k / 2, z + R * (1 - k)); }
      if (o.moedas) for (let i = 0; i < o.moedas; i++) q.B.coin(x, y + HT + 1, z - 2 - i * (len - 4) / Math.max(1, o.moedas - 1)); return q.B; },
    /* trem que vem de frente: cruza com a pessoa no metro m */
    vindo(m, f, o = {}) { const zc = zAt(m), x = C.x + X[f], y = C.y, u = (o.u || 1.5) + [0, .1, .2][D], n = o.n || 3, len = n * VG, V = { ini: -1e9, frente: pz => Math.max(V.ini, zc - (pz - zc) * u),  z: zc, x, y, f, u, n, len, linha: nTr++ % 3 }; L.linhas.vindos.push(V);
      const a = q.trap('trem', zc, 200, (t, p) => !!p && V.frente(p.z) - len < p.z + 2 && V.frente(p.z) > p.z - 60, (t, p) => { const zf = V.frente(p.z); return [x - 1.3, y, zf - len, x + 1.3, y + HT - .1, zf]; }, {}); a.vindo = V; if (city.em) { V.k = 'tv' + (L.linhas.vindos.length - 1); city.em(V.k); for (let i = 0; i < n; i++) { vagao(x, y, zc - i * VG - VG / 2, V.linha, i === 0 ? 1 : 0, M.mtTremV); if (i) sanfona(x, y, zc - i * VG, M.mtTremV); } city.em(''); } return q.B; },
    /* pórtico de sinais: vermelho na linha por onde vem trem */
    sinal(m, ...vivas) { const z = zAt(m), { x, y } = C, h = C.tipo === 'tunel' ? 5.5 : 5.75; p1('metal', W2 * 2 - .2, .22, .22, x, y + h, z); X.forEach((u, i) => { p1('preto', .62, 1.2, .2, x + u, y + h - .72, z); for (const [d, on, m1] of [[.44, vivas.includes(i), 'verm'], [.98, !vivas.includes(i), 'verde']]) { luz(on ? m1 : 'apag', new T.CylinderGeometry(.18, .18, .06, 14).rotateX(PI / 2), x + u, y + h - d, z + .12, NC); p1('preto', .46, .05, .26, x + u, y + h - d + .22, z + .2); } }); return q.B; },
    linha(m0, m1, f, n, h = 1) { for (let i = 0; i < n; i++) q.B.coin(C.x + X[f], C.y + h, zAt(mix(m0, m1, n > 1 ? i / (n - 1) : 0))); return q.B; },
    salto(m, f, n = 3) { for (let i = 0; i < n; i++) q.B.coin(C.x + X[f], C.y + 1.5 + .9 * Math.sin(PI * (i + .5) / n), zAt(m - 2.4 + i * 4.8 / (n - 1))); return q.B; },
    passe(m, f, nome, h = 0, dif = 2) { return q.B.ficha(C.x + X[f], C.y + h, zAt(m), nome, false, dif); },
    posto(m) { avulso(() => q.B.cp(m / C.len)); const c = L.cps[L.cps.length - 1]; if (c && Math.abs(c.z - zAt(m)) < .1) c.x = C.x; return q.B; },
    chegada(m) { avulso(() => q.B.finish(m / C.len)); return q.B; },
    tetoCai(m, f) { DS.tetoCai(C, zAt(m), f); return q.B; }, gas(m, s) { DS.gasEstoura(C, zAt(m), s); return q.B; }, apagao() { L.linhas.fechados[L.linhas.fechados.length - 1].apagao = true; return q.B; },
    /* depois de montados a estação e o túnel seguinte: o trem que sobe na plataforma */
    plataformaCai() { if (fimEstacao) { const at = C; C = { ...fimEstacao.st }; DS.tremNaPlataforma(fimEstacao.st, fimEstacao.col, fimEstacao.lado); C = at; fimEstacao = null; } return q.B; },
    dica3(t) { q.dica(t); return q.B; }, nivel: D,
  };
  /* palmeira, poste e carro da avenida não entram na estação */ city.evita = (x, z) => Math.abs(x) < 14.6 && L.linhas.fechados.some(s => s.tipo && z < s.z0 + 4 && z > s.z1 - 4);
  window.Metro.medidas = { VG, HT }; return B;
};

window.Metro.FASE = { name: 'Último Metrô', lema: 'Três linhas e um guarda atrás', hab: 'Troque de linha, pule e deslize: os trens vêm de frente', time: 165, hour: 16.9, dia: .012, fach: [1, 4, 0], ceu: 'limpo', semente: 83, livre: true, trilhos: true, build: B => {
  const D = B.nivel, dif = (n, f) => { if (D >= n) f(); return B; };
  /* cada linha "viva" fica sem nada parado por uns 90 metros depois do cruzamento: é de lá que o trem vem, já em velocidade */
  /* ---- 1. pátio de manobras: aprender os quatro gestos ---- */
  B.fase('Pátio de manobras').patio(118, { cai: -39 }).dica3('linhas').linha(14, 24, 1, 4).trem(30, 1, 1).linha(28, 42, 0, 4).barreira(54, 0).trem(50, 2, 2).salto(54, 0).linha(62, 72, 1, 4).barreira(67, 1).cancela(80, 1).trem(76, 0, 2).linha(86, 98, 1, 4).barreira(102, 1).salto(102, 1).cancela(102, 2).barreira(114, 0);
  B.patio(124).posto(4).sinal(6, 2).trem(18, 0, 3, { rampa: true, moedas: 8 }).vindo(34, 2).barreira(26, 1).linha(30, 50, 1, 5).cancela(42, 1).cancela(56, 1).passe(52, 0, 'Teto do vagão', 3.12).vindo(80, 2).barreira(74, 0).linha(64, 78, 1, 4).trem(84, 1, 2).linha(84, 96, 0, 3).barreira(100, 0).salto(100, 0).linha(110, 120, 0, 3);
  /* ---- 2. túnel: sempre há uma linha com trem vindo ---- */
  B.fase('Túnel da Linha 3').tunel(132).boca('LINHA 3').posto(5).sinal(4, 0).vindo(38, 0).linha(16, 34, 1, 4).barreira(40, 1).salto(40, 1).cancela(56, 1).linha(44, 58, 2, 3).trem(66, 1, 2, { rampa: true, moedas: 6 }).barreira(74, 2).vindo(84, 0, { n: 2 }).linha(80, 92, 2, 4).trem(100, 2, 1).linha(98, 112, 1, 4).barreira(118, 1).salto(118, 1);
  B.gas(62, 1); dif(1, () => B.barreira(26, 2).cancela(90, 2).barreira(16, 0, 1).cancela(16, 2)); dif(2, () => B.barreira(106, 1));
  B.tunel(128).posto(6).sinal(5, 1).linha(12, 30, 2, 5).vindo(40, 1).barreira(34, 2).salto(34, 2).trem(50, 2, 2, { rampa: true, moedas: 6 }).barreira(56, 0).salto(56, 0).cancela(72, 0).vindo(84, 1, { n: 2 }).linha(74, 88, 0, 4).trem(94, 0, 2).linha(90, 104, 2, 4).cancela(112, 2).tetoCai(42, 0).barreira(102, 2).salto(102, 2);
  dif(1, () => B.barreira(28, 0).barreira(92, 2).cancela(18, 2)); dif(2, () => B.barreira(84, 0));
  /* ---- 3. estação: gente na plataforma olhando ---- */
  B.fase('Estação Mirante').estacao(120, 'ESTAÇÃO MIRANTE', { quebra: -1 }).posto(4).trem(14, 2, 2).linha(12, 32, 0, 5).cancela(26, 0).trem(48, 0, 3, { rampa: true, moedas: 7 }).linha(44, 58, 1, 4).trem(60, 2, 2).barreira(66, 1).salto(66, 1).cancela(82, 1).passe(80, 0, 'Teto da estação', 3.12, 3).barreira(100, 0, 1).salto(100, 1).linha(106, 118, 1, 4);
  if (D < 2) B.cancela(110, 1); dif(1, () => B.cancela(100, 2).barreira(32, 1).cancela(114, 0).barreira(114, 2)); dif(2, () => B.cancela(50, 1).barreira(114, 1));
  /* ---- 4. o trecho mais rápido: duas linhas vivas ---- */
  B.fase('Linha expressa').tunel(136).boca('EXPRESSO').plataformaCai().posto(5).sinal(4, 0, 2).linha(12, 28, 1, 4).vindo(34, 0).barreira(36, 1).salto(36, 1).vindo(54, 2).cancela(56, 1).linha(62, 70, 1, 3).trem(76, 1, 1).linha(74, 88, 0, 4).vindo(74, 0, { n: 2 }).vindo(101, 2, { n: 2 }).barreira(104, 1).salto(104, 1).vindo(118, 0, { n: 2 }).linha(108, 130, 1, 5).cancela(124, 1).apagao().barreira(114, 1);
  B.tunel(126).posto(6).sinal(5, 1).linha(14, 30, 2, 4).vindo(42, 1, { n: 4 }).trem(44, 2, 3, { rampa: true, moedas: 8 }).passe(66, 2, 'Por cima do expresso', 3.12, 3).linha(30, 46, 0, 4).barreira(74, 0).salto(74, 0).vindo(88, 1, { n: 2 }).cancela(92, 0).linha(96, 110, 0, 4).cancela(104, 0).barreira(100, 2).barreira(114, 0).cancela(116, 2).vindo(120, 1, { n: 2 });
  dif(1, () => B.cancela(26, 2).barreira(22, 0)); dif(2, () => B.barreira(56, 0));
  /* ---- 5. ponte: tudo junto, até a plataforma final ---- */
  B.fase('Ponte do Mirante').ponte(136).posto(5).sinal(4, 2).linha(14, 26, 0, 4).vindo(36, 2, { n: 4 }).barreira(28, 0).salto(28, 0).cancela(44, 0).trem(50, 1, 2, { rampa: true, moedas: 6 }).trem(66, 0, 1).vindo(76, 2).linha(84, 96, 0, 4).barreira(98, 0).cancela(94, 1).linha(100, 112, 1, 4).vindo(114, 2, { n: 2 }).trem(116, 0, 1).barreira(118, 1).salto(118, 1);
  dif(1, () => B.cancela(130, 1).barreira(12, 0));
  B.ponte(96, { carreta: -1079 }).posto(4).sinal(3, 0, 2).vindo(24, 2, { n: 1 }).linha(10, 30, 1, 5).barreira(20, 1).vindo(40, 0).cancela(36, 1).linha(42, 54, 1, 4).trem(60, 1, 1).linha(56, 70, 2, 4).barreira(74, 2).salto(74, 2).cancela(86, 1, 2).vindo(80, 0, { n: 2 });
  dif(1, () => B.barreira(50, 1));
  B.fase('Terminal').estacao(84, 'TERMINAL NORTE').linha(8, 46, 1, 8).trem(16, 2, 3).trem(66, 0, 1).chegada(56);
} };

/* As regras da corrida, sem nada de desenho: linha atual, tropeços e a distância do guarda. O primeiro tropeço traz o guarda para perto; outro logo depois, e ele agarra. */
window.Metro.Linhas = function ({ W, P, L, D, avisa = () => {} }) {
  const X = L.linhas.x, PERTO = [3.6, 5, 6.4][D]; let i = 1, ant = 1, tT = 9, rT = 0, perto = 0, pego = null;
  const troca = d => { const n = Math.max(0, Math.min(X.length - 1, i + d)); if (n === i || tT < .11) return; ant = i; i = n; tT = 0; W.trilho.x = X[i]; avisa('troca', d); };
  const tropeca = q => { if (rT > 0 || pego) return; rT = .45; if (perto > 0) { pego = 'guarda'; return; } perto = PERTO; P.stumbleT = .6; avisa('tropeco', q); };
  return {
    get faixa() { return i; }, get perto() { return perto; }, get pego() { return pego; }, foto: () => [i, ant, tT, rT, perto, pego], volta(s) { [i, ant, tT, rT, perto, pego] = s; W.trilho.x = X[i]; },
    reset(p) { i = 0; X.forEach((x, k) => { if (Math.abs(x - p.x) < Math.abs(X[i] - p.x)) i = k; }); ant = i; tT = 9; rT = perto = 0; pego = null; W.trilho = { x: X[i], v: L.linhas.v(p.z) }; },
    passo(dt, I, c) { tT += dt; if (rT > 0) rT -= dt; if (perto > 0) perto -= dt; if (c.l) troca(-1); if (c.r) troca(1); W.trilho.v = L.linhas.v(P.p.z); I.x = 0; I.z = -1; I.jump = !!c.j; I.slide = !!c.s; I.hold = true; I.slideHold = false; I.walk = I.re = I.flip = I.eq = I.atq = I.forte = I.def = false; I.sprint = true; },
    evento(id, d) {
      if (id === 'raspao') { if (rT > 0) return; if (tT < .8) { i = ant; W.trilho.x = X[i]; } tropeca('lado'); }
      else if (id === 'vault') { if (!d.pulou) tropeca('barreira'); }
      else if (id === 'batida') { const rel = d.b.maxy - P.p.y; if (rel <= 1.25 && !d.b.sl) { P.p.y = d.b.maxy + .02; P.v.z = -W.trilho.v * .6; tropeca('barreira'); } else if (!pego) pego = 'batida'; }
    },
    soltar() { W.trilho = null; },
  };
};
