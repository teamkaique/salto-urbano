/* As versões do motor no WebKit (o motor do Safari): abre, monta a fase 1, confere erro da placa e quadro preto, mede e fotografa. Roda no GitHub com [so: motor-webkit]; as fotos saem em base64 no registro.
   uso: MOTOR=webkit node webkit.js [a,b,c]   ATENÇÃO: é o WebKit do Linux, com placa imitada. Não é um iPhone. */
process.env.MOTOR ||= 'webkit'; const { abre, PONTOS } = require('./cena.js'), fs = require('fs'); let ruim = 0; const LOG = !!process.env.LOG, pasta = process.env.PASTA || '/tmp/motor/wk';
const manda = (n, b) => { if (!LOG) { fs.mkdirSync(pasta, { recursive: true }); return fs.writeFileSync(`${pasta}/${n}.jpg`, b); } const t = b.toString('base64'); for (let i = 0, k = 0; i < t.length; i += 6000, k++) console.log(`@@${n}@${k}@${t.slice(i, i + 6000)}`); console.log(`@@${n}@fim@`); };
(async () => {
  for (const m of (process.argv[2] || 'a,b,c').split(',')) {
    const x = await abre(m, { espera: 400000 }), p = x.p; await x.comeca(0); const g = await p.evaluate(() => { const r = __dbg.renderer, e = r.getContext(), k = e.getExtension('WEBGL_debug_renderer_info'); return { celular: Carga.low, imagem: !!__dbg.fx.imagem, placa: k ? e.getParameter(k.UNMASKED_RENDERER_WEBGL) : '?', nav: navigator.userAgent.replace(/.*AppleWebKit/, 'AppleWebKit') }; });
    console.log(m, 'abriu em', x.abriu, 'ms', JSON.stringify(g));
    for (const n of Object.keys(PONTOS)) {
      const v = await x.vai(PONTOS[n]), r = await p.evaluate(() => { const g = __dbg.renderer.getContext(), er = g.getError(), l = [], b = new Uint8Array(4); for (let i = 0; i < 7; i++) { const t = performance.now(); __dbg.desenha(); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); l.push(performance.now() - t); } const c = document.createElement('canvas'); c.width = 84; c.height = 39; const q = c.getContext('2d'); __dbg.desenha(); q.drawImage(document.querySelector('#game canvas'), 0, 0, 84, 39); const a = q.getImageData(0, 0, 84, 39).data; let s = 0, preto = 0; for (let i = 0; i < a.length; i += 4) { const L = a[i] + a[i + 1] + a[i + 2]; s += L / 3; if (L < 6) preto++; } return { er, ms: +l.sort((a, b) => a - b)[2].toFixed(1), luz: Math.round(s / (a.length / 4)), preto: +(preto / (a.length / 4)).toFixed(3) }; });
      const ok = !r.er && r.luz > 30 && r.preto < .2; if (!ok) ruim++; console.log(ok ? 'ok    ' : 'FALHA ', m, n, JSON.stringify(r), 'chamadas', v.chamadas); manda(`${m}_${n}`, await x.foto('image/jpeg', .86));
    }
    const e = [...new Set(x.erros.filter(t => !/404/.test(t)))]; if (e.length) { ruim++; console.log('FALHA  erros', e.slice(0, 5).join('\n   ')); } console.log(m, 'luz', await p.evaluate(() => window.MotorLuz ? JSON.stringify(MotorLuz.medida) : 'a de hoje')); await x.fim();
  }
  process.exit(ruim ? 1 : 0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 2500)); process.exit(1); });
