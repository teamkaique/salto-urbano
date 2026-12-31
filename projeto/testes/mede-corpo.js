/* Mede a movimentação com números, sempre na mesma sequência de comandos, para comparar antes e depois.
   uso: node mede-corpo.js resposta | folga | corridas [fases, ex.: 1,5,8,treino]   (JOGO=pasta mede outra versão; JSON=arquivo guarda tudo)
   resposta: quadros de 1/60 s entre o comando e a primeira mudança visível (3 px na tela do celular), comparando com a mesma corrida sem o comando
   folga: quanto antes do pouso e depois da beirada o pulo ainda vale
   corridas: percorre a fase com os comandos gravados (g*.json). Pé: cm que a ponta anda enquanto está apoiada, por passo; raspando é o pé que passa para a frente (mais de 3,2 m/s) encostado no chão. Mão: cm entre o punho e onde ele deveria estar na quina ou na parede.
             Pose: graus que a junta gira num quadro na troca de movimento e o estalo (quanto esse quadro destoa dos vizinhos). Câmera: solavanco e lente dentro de parede */
const abre = require('./mede-base.js'), EST = abre.EST, fs = require('fs'), modo = process.argv[2] || 'corridas';
const pc = (l, q) => { l = [...l].sort((a, b) => a - b); return l.length ? l[Math.min(l.length - 1, l.length * q | 0)] : 0; }, f1 = v => (+v).toFixed(1), rot = f => String(f)[0] === 'e' ? f : 'f' + (+f + 1), med = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const lim = process.argv.includes('limite'), ruins = [], teto = (n, v, m) => { if (lim) { console.log((v <= m ? 'ok   ' : 'FALHA') + ` ${n}: ${(+v).toFixed(1)} (até ${m})`); if (!(v <= m)) ruins.push(n); } };
(async () => {
  const x = await abre(), p = x.p;
  const out = {};
  if (modo === 'resposta') {
    const R = await p.evaluate(() => {
      const d = __dbg, P = d.P, res = {}; const corre = { x: 0, z: -1 }, sp = { x: 0, z: -1, sprint: true };
      const cenas = {
        'arrancar parado': [6, { }, 60, { x: 0, z: -1 }], 'frear correndo': [6, corre, 170, {}], 'virar 90 graus': [6, corre, 170, { x: 1, z: 0 }], 'dar meia-volta': [6, corre, 170, { x: 0, z: 1 }], 'pular correndo': [6, corre, 170, { x: 0, z: -1, jump: 1, hold: true }], 'pular parado': [6, {}, 90, { jump: 1, hold: true }],
        'deslizar': [6, corre, 170, { x: 0, z: -1, slide: 1, slideHold: true }], 'mortal no chão (mergulho)': [6, corre, 170, { x: 0, z: -1, flip: 1 }], 'mudar de rumo no ar': [6, corre, 200, { x: 1, z: 0 }, 170], 'andar pendurado': [9, null, 0, { x: 1, z: 0 }], 'subir pendurado': [9, null, 0, { x: 0, z: -1 }] };
      for (const [nome, [e, base, n, cmd, pulo]] of Object.entries(cenas)) {
        const l = [], cam = [];
        for (let r = 0; r < 5; r++) {
          const roda = com => { semear(77 + r); d.startTreino(); d.irEst(e); d.cam.last = -10; const S = [];
            let k = 0; if (!base) { /* pendurado: corre, pula na parede e fica */ for (; k < 900 && P.st !== 'agarra'; k++) { const m = P.g && P.p.z < d.L.est[e].z - 10.2 + 0 && k > 40; d.passo({ ...vazio, x: 0, z: -1, jump: m && P.hs > 3, hold: true }); if (k % 2) d.mostrar(1 / 60); } for (let i = 0; i < 90; i++) { d.passo({ ...vazio }); if (i % 2) d.mostrar(1 / 60); } if (P.st !== 'agarra') return null; k = 0; }
            else for (; k < n + r * 7; k++) { d.passo({ ...vazio, ...base, jump: pulo === k, hold: pulo !== undefined && k >= pulo }); if (k % 2) d.mostrar(1 / 60); }
            if (k % 2) { d.passo({ ...vazio, ...(base || {}) }); }
            for (let i = 0; i < 40; i++) { const c = com ? { ...vazio, ...cmd, jump: !!cmd.jump && i === 0, slide: !!cmd.slide && i === 0, flip: !!cmd.flip && i === 0 } : { ...vazio, ...(base || {}), hold: pulo !== undefined }; d.passo(c); if (i % 2) { d.mostrar(1 / 60); S.push(tela(pose())); } } return S; };
          const A = roda(false), B = roda(true); if (!A || !B) continue; let q = 0; for (let i = 0; i < A.length && !q; i++) { let m = 0; for (let j = 0; j < A[i].length; j += 2) m = Math.max(m, Math.hypot(A[i][j] - B[i][j], A[i][j + 1] - B[i][j + 1])); if (m > 3) q = i + 1; } l.push(q || 99);
        }
        res[nome] = l;
      } return res; });
    out.resposta = R; console.log('quadros (1/60 s) até a mudança aparecer: 5 tentativas'); for (const [n, l] of Object.entries(R)) console.log(n.padEnd(28), l.join(' ') || 'não montou a cena'); for (const [n, l] of Object.entries(R)) if (l.length) teto('resposta em quadros, ' + n, pc(l, .5), n === 'arrancar parado' ? 3 : 2);
  }
  if (modo === 'folga') {
    const R = await p.evaluate(() => {
      const caixa = (x0, y0, z0, x1, y1, z1) => ({ minx: x0, miny: y0, minz: z0, maxx: x1, maxy: y1, maxz: z1, type: 'solid', grab: true, surf: 'conc' }), I = o => ({ ...vazio, ...o }), H = 1 / 120, novo = (b, p0) => { const Y = window.Fisica(); Y.build(b, [], {}); Y.reset(p0, 0); Y.W.log = {}; Y.W.mute = true; Y.W.letal = false; return Y; }, o = {};
      /* antes do pouso: cai de 2,2 m; o toque vem t antes de encostar */
      for (const [n, z] of [['parado', 0], ['correndo', -1]]) { const cai = at => { const Y = novo([caixa(-40, -20, -400, 40, 0, 40)], { x: 0, y: 0.01, z: 0 }); for (let i = 0; i < 200; i++) Y.step(H, I({ z })); Y.step(H, I({ z, jump: true, hold: true })); let k = 0; while (Y.P.g || Y.P.st !== 'ar' || Y.P.airT < .1) { Y.step(H, I({ z, hold: true })); if (++k > 60) break; } let i = 0; for (; i < 400 && !Y.P.g; i++) { Y.step(H, I({ z, jump: i === at, hold: at !== undefined && i >= at })); } if (at === undefined) return i; for (let j = 0; j < 14; j++) { Y.step(H, I({ z, hold: true })); if (Y.P.v.y > 4) return true; } return false; };
        const t = cai(); let m = 0; for (let k = 1; k < 60; k++) if (cai(t - k)) m = k; else break; o['antes do pouso, ' + n] = Math.round(m * 1000 / 120); }
      for (const [n, z] of [['andando', -.45], ['correndo', -1]]) { const sai = at => { const Y = novo([caixa(-5, -20, -14, 5, 0, 10)], { x: 0, y: .01, z: 0 }); let s = -1; for (let i = 0; i < 900; i++) { Y.step(H, I({ z, jump: s >= 0 && i === s + at, hold: true })); if (s < 0 && !Y.P.g && Y.P.p.z < -13) s = i; if (s >= 0 && i > s + at + 3) return Y.P.v.y > 3; } return false; }; let m = 0; for (let k = 1; k < 60; k++) if (sai(k)) m = k; else break; o['depois da beirada, ' + n] = Math.round(m * 1000 / 120); }
      return o; });
    out.folga = R; for (const [n, v] of Object.entries(R)) console.log(n.padEnd(30), v + ' ms', '(' + f1(v * .06) + ' quadros)'); if (lim) for (const [n, v] of Object.entries(R)) teto('folga curta demais (ms que faltam para 120), ' + n, Math.max(0, 120 - v), 0);
  }
  if (modo === 'corridas') {
    const FS = (process.argv[3] || '1,5,8,9').split(','), passos = {}, trocas = {}, maos = {}, cam = { tremor: [], giro: [], dentro: 0, tapado: 0, n: 0, onde: {}, solav: [] }, geral = { estalo: [], pos: [] };
    for (const f of FS.flatMap(q => q === 'treino' ? Object.keys(EST).map(e => 'e' + e) : [q])) { const treino = f[0] === 'e', g = treino ? null : JSON.parse(fs.readFileSync(`${__dirname}/g${f}.json`));
      const r = treino ? await p.evaluate(([e, o]) => { let c; return mede(e, d => { d.startTreino(); d.irEst(e); c = guia(e, o); }, k => c(k), 1100); }, [parseInt(f.slice(1)), EST[f.slice(1)]]) : await p.evaluate(([f, g]) => mede(f, d => d.start(f), k => { const i = g[k]; return { x: i[0], z: i[1], jump: !!i[2], hold: !!i[3], slide: !!i[4], slideHold: !!i[5], walk: !!i[6] }; }, g.length), [+f, g]);
      for (const [d, hs, dy, ac, n, k, vm] of r.passos) { const c = vm > 3.2 ? 'raspando' : dy > 2.2 && hs > 2 ? 'em curva' : ac < -14 && hs > 2 ? 'freando' : hs < 2.6 ? 'andando' : hs < 8 ? 'correndo' : 'disparada'; (passos[c] ||= []).push([d, n, f, k, hs]); }
      for (const t of r.trocas) (trocas[t.de + ' > ' + t.pa] ||= []).push({ ...t, f }); for (const [n, d, k] of r.maos) (maos[n] ||= []).push([d, f, k]); for (const k of ['tremor', 'giro']) cam[k].push(...r.cam[k]); cam.dentro += r.cam.dentro; cam.tapado += r.cam.tapado; cam.n += r.cam.n; (cam.lista ||= []).push({ f, tremor: r.cam.onde.slice(0, 30), dentro: r.cam.onde2, tapado: r.cam.onde3 }); geral.estalo.push(...r.estalo); (geral.forte ||= []).push(...(r.forte || []).map(q => [...q, f])); if (r.fim && !treino && r.fim < g.length - 60) console.log(`${rot(f)}: saiu do jogo no passo ${r.fim}`); }
    Object.assign(out, { passos, trocas, maos, cam, geral });
    console.log('PÉ APOIADO, cm que anda por passo:   passos  mediana  p90  pior'); for (const c of ['andando', 'correndo', 'disparada', 'freando', 'em curva', 'raspando']) { const l = (passos[c] || []).map(q => q[0]); console.log('  ' + c.padEnd(12), String(l.length).padStart(5), f1(pc(l, .5)).padStart(7), f1(pc(l, .9)).padStart(7), f1(pc(l, 1)).padStart(7)); }
    console.log('MÃO, cm fora do lugar:                 n  mediana  p90  pior'); for (const [n, l0] of Object.entries(maos)) { const l = l0.map(q => q[0]); console.log('  ' + n.padEnd(16), String(l.length).padStart(5), f1(pc(l, .5)).padStart(7), f1(pc(l, .9)).padStart(7), f1(pc(l, 1)).padStart(7)); }
    console.log('TROCAS DE MOVIMENTO, graus num quadro: n  giro p50/pior (junta)   estalo p50/pior (junta)'); for (const [n, l] of Object.entries(trocas).sort((a, b) => pc(b[1].map(t => t.e), 1) - pc(a[1].map(t => t.e), 1))) { const a = l.map(t => t.m), e = l.map(t => t.e), pm = l.reduce((x, y) => y.m > x.m ? y : x), pe = l.reduce((x, y) => y.e > x.e ? y : x); console.log('  ' + n.padEnd(26), String(l.length).padStart(4), `${f1(pc(a, .5))}/${f1(pm.m)} (${pm.q})`.padEnd(24), `${f1(pc(e, .5))}/${f1(pe.e)} (${pe.eq}) ${rot(pe.f)}:${pe.k}`); }
    if (process.env.TOPO) { const m = {}; for (const [e, j, st, k, f] of geral.forte) { const c = st + ' ' + j; (m[c] ||= []).push([e, f, k]); } console.log('ONDE ESTALA (acima de 22 graus):'); for (const [c, l] of Object.entries(m).sort((a, b) => b[1].length - a[1].length).slice(0, +process.env.TOPO)) console.log('  ' + c.padEnd(44), l.length, 'pior', Math.max(...l.map(q => q[0])), 'ex. ' + rot(l[0][1]) + ':' + l[0][2]); }
    console.log(`GERAL ${geral.estalo.filter(e => e > 30).length} estalos acima de 30 graus em ${geral.estalo.length} quadros; estalo p95 ${f1(pc(geral.estalo, .95))}  p99 ${f1(pc(geral.estalo, .99))}  pior ${f1(pc(geral.estalo, 1))} graus`);
    console.log(`CÂMERA solavanco p50 ${f1(pc(cam.tremor, .5))} p95 ${f1(pc(cam.tremor, .95))} p99 ${f1(pc(cam.tremor, .99))} pior ${f1(pc(cam.tremor, 1))} cm/quadro²; giro p95 ${pc(cam.giro, .95).toFixed(2)} p99 ${pc(cam.giro, .99).toFixed(2)} pior ${f1(pc(cam.giro, 1))} graus/quadro²; lente dentro de parede ${cam.dentro} e pessoa tapada ${cam.tapado} de ${cam.n} quadros`);
  }
  if (modo === 'corridas') { const e = out.geral.estalo, P_ = c => (out.passos[c] || []).map(q => q[0]), M_ = c => (out.maos[c] || []).map(q => q[0]); teto('estalos acima de 30 graus a cada mil quadros', e.filter(v => v > 30).length / e.length * 1000, 6); teto('pior estalo em graus', Math.max(...e), 105); teto('pé que escorrega, mediana em cm', pc([...P_('correndo'), ...P_('disparada')], .5), 3); teto('pé que escorrega, 90% dos passos em cm', pc([...P_('correndo'), ...P_('disparada')], .9), 22); if (M_('agarra').length) teto('mão pendurada, cm fora da borda', pc(M_('agarra'), .5), 3); const v = [...M_('vault:speed'), ...M_('vault:kong')]; if (v.length) { teto('mão no obstáculo, mediana em cm', pc(v, .5), 24); teto('a mão deixou de apoiar no obstáculo (quadros que faltam)', Math.max(0, 15 - v.length), 0); } }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(out)); if (x.erros.length) console.log('erros', x.erros.slice(0, 3)); await x.fim(); if (ruins.length) { console.log('Fora do limite: ' + ruins.join('; ')); process.exit(1); } process.exit(0);
})().catch(e => { console.log('PAROU', String(e.stack || e).slice(0, 900)); process.exit(1); });
