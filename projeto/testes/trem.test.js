/* Trem Fora de Controle (fase 19). uso: node trem.test.js robo <0|1|2>  (o robô corre a fase inteira sem tela, numa dificuldade)
                                       node trem.test.js jogo         (o mapa, e o robô correndo a fase dentro do jogo de verdade, até a chegada; 'mapa' e 'corrida' fazem uma parte só)
   O robô só usa os comandos de quem joga, com armadilhas mortais e os acidentes no relógio (descarrilamento, túnel, ramal estreito, ponte, vento e batida). */
const { corre, monta, nucleo } = require('./trem-robo.js'); let n = 0, ruim = 0; const ok = (t, c, d = '') => { n++; if (!c) ruim++; console.log((c ? 'ok   ' : 'FALHA') + ' ' + t + (d !== '' ? ' — ' + d : '')); };
const DIF = ['fácil', 'normal', 'difícil'], [, , modo = 'jogo', dq = '1'] = process.argv;
(async () => {
  if (modo === 'robo') {
    const D = +dq, r = await corre(D, 1, { maxMortes: 4 }); ok(`Percurso completo pelo robô, ${DIF[D]}`, r.fim && r.mortes.length <= 1, JSON.stringify({ t: r.tempo, mortes: r.mortes, z: r.z }));
    ok(`Todos os acontecimentos dispararam, ${DIF[D]}`, ['descarrila', 'separa', 'tunel', 'estreito', 'ponte', 'desaba', 'batida'].every(k => r.disparos.includes(k)), r.disparos.join());
    ok(`Cabe no tempo da fase, ${DIF[D]}`, r.tempo < window.Trem.FASE.time * [1.3, 1, .85][D], r.tempo);
  } else {
    if (modo !== 'corrida') { /* o mapa */
    const L = monta(1), E = L.trem, cps = L.cps.map(c => E.carros.find(k => Math.abs(k.x - c.x) < .1 && c.z <= k.z0 && c.z >= k.z1));
    ok('Seis postos de volta, todos em vagões parados', L.cps.length === 6 && cps.every(c => c && !c.comp.o.mover), L.cps.length);
    ok('Trens que andam: os vizinhos ganham e perdem distância, e todos ficam nos trilhos', Object.values(E.comps).filter(c => c.mov && c.mov.ax === 'z').length >= 6 && !Object.values(E.comps).some(c => c.mov && c.mov.ax !== 'z'));
    { const a = JSON.stringify(monta(1).boxes.map(b => [b.minx, b.miny, b.minz].map(v => +v.toFixed(2)))), m = Math.random; Math.random = () => .5; const b = JSON.stringify(monta(1).boxes.map(q => [q.minx, q.miny, q.minz].map(v => +v.toFixed(2)))); Math.random = m; ok('O mapa é o mesmo em todo aparelho', a === b); }
    ok('Seis partes: começo, troca de trens, descarrilamento, túnel, ponte e batida', ['descarrila', 'tunel', 'estreito', 'ponte', 'desaba', 'batida'].every(k => E.ev[k]) && L.finish && L.finish.z < -1280);
    /* todo teto que se vê segura quem pula, e o chão de cada trem anda junto com o desenho dele (em cada dificuldade, em vários pontos e momentos) */
    { const ruins = []; let n = 0; for (const D of [0, 1, 2]) { const L2 = monta(D), Y = window.Fisica(), { W, P } = Y; Y.build(L2.boxes, L2.movers, L2); Y.modo('trem'); W.letal = false; const RG = window.Trem.Regras({ L: L2, W, P, D });
        for (const m of L2.movers) if (m.trem && m.g0 !== 0) ruins.push(`desenho fora do chão: ${m.carro.comp.nome}`);
        for (const [nome, C] of Object.entries(L2.trem.comps)) C.cars.forEach((c, i) => { for (const f of [.15, .5, .85]) for (const t0 of [0, 2.3, 5.1]) {
          Y.reset({ x: 0, y: L2.y0, z: -1.5 }, Math.PI); RG.reset(-1.5, true); W.t = t0; Y.step(1 / 120, { x: 0, z: 0 }); let top = null, ar = 0; for (const b of c.boxes) { const a = (b.maxx - b.minx) * (b.maxz - b.minz); if (Math.abs(b.maxy - c.top) < .4 && a > ar) { ar = a; top = b; } }
          if (!top) { ruins.push(`${nome}[${i}] sem teto`); return; } for (const dx of [-.9, 0, .9]) { const x = (top.minx + top.maxx) / 2 + dx * (top.maxx - top.minx) / 2 * .8, z = top.maxz + (top.minz - top.maxz) * f; Object.assign(P.p, { x, y: top.maxy + .6, z }); P.v.x = P.v.y = P.v.z = 0; P.g = false; let ok2 = false; for (let k = 0; k < 120; k++) { Y.step(1 / 120, { x: 0, z: 0 }); if (P.g) { ok2 = true; break; } } n++; if (!ok2 || P.p.y < top.maxy - 1.2) ruins.push(`${DIF[D]} ${nome}[${i}] ${c.tipo} x${x.toFixed(1)} z${z.toFixed(0)} t${t0}`); } } }); }
      ok('Todo teto que se vê segura quem pula, com o chão no lugar do desenho', !ruins.length && n > 3000, `${n} pulos; ` + ruins.slice(0, 4).join(' | ')); }
    /* quem continua num posto da frente não reencontra o viaduto e os pórticos que já ficaram para trás */
    { const ruins = []; for (const D of [0, 1, 2]) { const L2 = monta(D), Y = window.Fisica(), { W, P } = Y; Y.build(L2.boxes, L2.movers, L2); Y.modo('trem'); const RG = window.Trem.Regras({ L: L2, W, P, D }); for (const c of L2.cps) { Y.reset({ x: c.x, y: c.y + .05, z: c.z }, Math.PI); RG.reset(c.z, false); for (const [k, e] of Object.entries(L2.trem.ev)) if (e.tipo === 'obst' && c.z < e.gat - 90 && RG.S() - c.z < L2.trem.est[k].s) ruins.push(`${DIF[D]} ${k} no posto z${c.z.toFixed(0)}`); } } ok('Continuar de um posto não traz de volta viaduto que já passou', !ruins.length, ruins.slice(0, 4).join(' | ')); }
    /* paredes e teto do túnel, do ramal estreito e da treliça da ponte: de cima de cada trem, correndo e pulando contra elas, ninguém atravessa */
    { const ruins = [], cx = []; let n = 0; for (const lugar of ['tunel', 'ponte']) { const L2 = monta(1), E2 = L2.trem, Y = window.Fisica(), { W, P } = Y; Y.build(L2.boxes, L2.movers, L2); Y.modo('trem'); W.letal = false; const RG = window.Trem.Regras({ L: L2, W, P, D: 1 }); Y.reset({ x: 0, y: L2.y0, z: -1.5 }, Math.PI); RG.reset(-1.5, true);
        const passo = I => { Y.step(1 / 120, I); RG.passo(1 / 120); }, xr = E2.ev.estreito.x, lim = lugar === 'tunel' ? { x: 12.0, y: 14.02 } : { x: 11.25, y: 9.32 };
        const est0 = lugar === 'tunel' ? { tunel: { t0: 0, s0: -1e5, s1: 1e5, v0: 1e9, v1: 1e9, passo: 80, y0: 5.15, y1: 6.6 }, estreito: { t0: 0, s0: -1e5, s1: 1e5, x: xr } } : { ponte: { t0: 0, s0: -1e5, s1: 1e5, rajada: 0, aviso: 0, n: -1 } };
        for (const [nome, C] of Object.entries(E2.comps)) C.cars.forEach((c, i) => { if (i % 2 || lugar === 'tunel' && Math.abs(c.x - xr) < .5) return; for (const dir of [-1, 1]) for (const k of [0, 1]) {
          for (const q in E2.est) E2.est[q] = null; Object.assign(E2.est, JSON.parse(JSON.stringify(est0))); Y.reset({ x: c.x, y: c.top + .05, z: (c.z0 + c.z1) / 2 }, Math.PI); RG.passo(0); P.inv = 9; for (let j = 0; j < 30; j++) passo({ x: 0, z: 0 });
          for (let j = 0; j < 240; j++) { passo({ x: dir, z: k ? -.4 : 0, jump: j % 70 === 2, hold: true, sprint: true }); if (P.p.y < .5) break; const ax = Math.abs(P.p.x); if (ax > lim.x + .02 || P.p.y + P.h > lim.y || lugar === 'tunel' && P.p.x > xr - 2.32 && P.p.x < xr + 2.32 && Math.abs(P.p.x - xr) > 1.88 && P.p.y < 8.1) { ruins.push(`${lugar} ${nome}[${i}] x${P.p.x.toFixed(2)} y${P.p.y.toFixed(2)}`); break; } } n++; } }); }
      ok('Teto do túnel bem acima dos trens: mais de 8 m livres sobre o teto dos vagões de passageiros', window.Trem.TUNEL.teto - 4.05 > 8, window.Trem.TUNEL.teto);
      ok('Paredes e teto do túnel, do ramal e da ponte seguram quem pula contra eles, de cima de cada trem', !ruins.length && n > 450, `${n} tentativas; ` + ruins.slice(0, 4).join(' | ')); }
    }
    if (modo !== 'mapa') { /* dentro do jogo */
    const nav = require('./nav.js'), x = await nav({ v: { width: 320, height: 200 }, save: { v: 5, modo: 'livre', unlocked: 1, dif: 'normal', best: {}, rank: {}, grana: 100, cfg: { qual: 'baixo' } } }), p = x.p; await p.waitForFunction(() => window.__dbg && __dbg.hero.lista().length > 100, null, { timeout: 120000 });
    const lv = await p.evaluate(() => { const d = __dbg, i = d.LEVELS ? d.LEVELS.length - 1 : 18; d.start(18); return { trem: !!(d.L && d.L.trem), nome: document.getElementById('lvName').textContent, frente: !!window.Trem.ativo, eq: JSON.stringify([d.W.eq.jato, d.W.eq.bici, d.W.eq.gancho]) }; });
    ok('A fase 19 abre pelo menu, aberta desde o começo', lv.trem && /19 · Trem Fora de Controle/.test(lv.nome) && lv.frente, lv.nome);
    await p.evaluate(src => { window.__nucleo = new Function('return ' + src)(); }, nucleo.toString());
    const r = await p.evaluate(async () => { const d = __dbg, P = d.P, W = d.W, L = d.L, Y = d.fis, RG = Trem.ativo.regras, vis = {}; let k = 0;
      const pinta = d.fx.render, nada = () => {}; const c = { Y, W, P, L, RG, sim: I => Y.step(1 / 120, I), real: I => { d.passo(I); if (++k % 6 === 0) { d.fx.render = k % 48 ? nada : pinta; /* a máquina do GitHub pinta no processador: um quadro em cada oito vai até a imagem, os outros só atualizam a cena */ d.mostrar(1 / 20); const a = Trem.ativo; if (a && a.on) vis[a.nome] = 1; if (document.body.classList.contains('fim')) vis.fim = 1; } }, morto: () => d.mode === 'dying' || P.morto || !!RG.morte || P.p.y < L.killY, porque: () => RG.morte || 'queda', vivo: () => d.mode === 'play' || d.mode === 'dying', silencio: v => { W.mute = v; },
        volta: async () => { for (let i = 0; i < 300 && d.mode !== 'play'; i++) await new Promise(q => setTimeout(q, 40)); return null; } };
      const r = await window.__nucleo(c, 3, { n: 34, maxMortes: 3 }); for (let i = 0; i < 400 && d.mode === 'play'; i++) { d.passo({ x: 0, z: 0 }); }
      d.fx.render = pinta; await new Promise(q => setTimeout(q, 400)); const s = d.save; return { ...r, grava: undefined, modo: d.mode, feito: !!(s.feito[18] || {}).normal, rank: (s.rank['18_normal'] || []).length, vis: Object.keys(vis).sort().join(), moedas: d.got, boom: Trem.ativo ? Trem.ativo.explosoes : -1, esm: Trem.ativo ? Trem.ativo.esmagados : -1 };
    });
    ok('O robô termina a fase dentro do jogo (normal)', r.fim && r.mortes.length <= 1, JSON.stringify({ t: r.tempo, mortes: r.mortes, z: r.z, moedas: r.moedas }));
    ok('Chegada: fase salva como feita e recorde no ranking', r.modo === 'end' && r.feito && r.rank === 1, JSON.stringify({ m: r.modo, feito: r.feito, rank: r.rank }));
    ok('Destruição pelo caminho: os dois carros das passagens de nível esmagados, tanques e trens explodindo', r.esm === 2 && r.boom >= 8, JSON.stringify({ esmagados: r.esm, explosoes: r.boom }));
    ok('O medidor de perigo aparece no descarrilamento, na ponte e na batida', ['Batida', 'Descarrilamento', 'Ponte'].every(q => r.vis.includes(q)), r.vis);
    const v = await p.evaluate(async () => { const d = __dbg; d.ir('menu'); await new Promise(q => setTimeout(q, 300)); d.start(0); for (let i = 0; i < 30; i++) { d.passo({ x: 0, z: -1 }); if (i % 2) d.mostrar(1 / 60); } return { trem: !!(d.L && d.L.trem), ativo: !!window.Trem.ativo, breu: d.city ? d.city.breu : 0, passo: d.fis.step.toString().includes('passo0') }; });
    ok('De volta às outras fases, nada do trem sobra', !v.trem && !v.ativo && !v.passo, JSON.stringify(v));
    ok('Nenhum erro no jogo', !x.erros.length, x.erros.slice(0, 3).join(' | ')); await x.fim(); }
  }
  console.log(`\n${n - ruim} de ${n} conferências passaram`); process.exit(ruim ? 1 : 0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
