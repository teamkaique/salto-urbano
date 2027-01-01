/* O jogo no motor do Safari: abre, troca de fase e desenha, sem erro da placa de vídeo e sem nada preto. MOTOR=webkit node webkit.test.js [fases a partir de 0] */
process.env.MOTOR ||= 'webkit'; const nav = require('./nav.js'), LISTA = (process.argv[2] || '0,5,9,11,18,1,19,17,11,4,19').split(',').map(Number); let n = 0, ruim = 0; const ok = (t, c, d = '') => { n++; if (!c) ruim++; console.log((c ? 'ok    ' : 'FALHA ') + t + (d !== '' ? ' — ' + d : '')); };
(async () => {
  const x = await nav({ v: { width: 390, height: 700 }, d: 1, t: true, save: { v: 5, hotel: 1, modo: 'livre', unlocked: 12, dif: 'normal', best: {}, rank: {}, grana: 100, pessoa: '10', cfg: { qual: 'auto', fantasma: false } } }), p = x.p;
  await p.waitForFunction(() => window.__dbg && __dbg.hero.lista().length > 100, null, { timeout: 240000 }); await p.evaluate(() => __dbg.vida.pronto.then(() => 0));
  const g = await p.evaluate(() => { const r = __dbg.renderer, e = r.getContext(), k = e.getExtension('WEBGL_debug_renderer_info'); return { w2: r.capabilities.isWebGL2, imagem: !!__dbg.fx.imagem, placa: k ? e.getParameter(k.UNMASKED_RENDERER_WEBGL) : '?', astc: !!e.getExtension('WEBGL_compressed_texture_astc'), etc: !!e.getExtension('WEBGL_compressed_texture_etc') }; }); console.log(JSON.stringify(g)); ok('Abre com WebGL 2', g.w2);
  for (const f of LISTA) {
    const r = await p.evaluate(async f => {
      const d = __dbg, La = d.L; d.start(f); for (let i = 0; i < 2400 && (d.L === La || d.mode !== 'play'); i++) await new Promise(r => setTimeout(r, 50)); d.K.f = true; for (let i = 0; i < 12; i++) { d.P.inv = 1e9; d.quadro(1 / 60); } d.K.f = false; d.desenha(); d.desenha();
      const e = d.renderer.getContext(), er = e.getError(), c = document.createElement('canvas'); c.width = 39; c.height = 70; const q = c.getContext('2d'); d.desenha(); q.drawImage(document.querySelector('canvas'), 0, 0, 39, 70); const a = q.getImageData(0, 0, 39, 70).data; let s = 0, preto = 0; const cores = new Set(); for (let i = 0; i < a.length; i += 4) { const l = a[i] + a[i + 1] + a[i + 2]; s += l / 3; if (l < 6) preto++; cores.add((a[i] >> 4) + '.' + (a[i + 1] >> 4) + '.' + (a[i + 2] >> 4)); }
      return { modo: d.mode, er, luz: Math.round(s / (a.length / 4)), preto: +(preto / (a.length / 4)).toFixed(3), cores: cores.size, nome: d.LEVELS[f].name };
    }, f);
    ok(`Fase ${f + 1}, ${r.nome}: desenha sem erro da placa`, r.modo === 'play' && r.er === 0, `erro ${r.er}`); ok(`Fase ${f + 1}: imagem de verdade, sem bloco preto`, r.luz > 14 && r.preto < .35 && r.cores > 24, `luz ${r.luz}, preto ${(r.preto * 100).toFixed(0)}%, ${r.cores} cores`);
  }
  await x.fim(); console.log(`\n${n - ruim} de ${n} testes passaram`); process.exit(ruim ? 1 : 0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 1500)); process.exit(1); });
