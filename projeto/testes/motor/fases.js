/* Passa por todas as fases numa versão do motor: desenha alguns quadros, conta erro da placa, desenho que não compila e troca que não encaixou. uso: node fases.js <a|b|c|d> [fases a partir de 0] [pasta das fotos] */
const { abre } = require('./cena.js'), fs = require('fs'), [, , motor = 'd', lista = '', pasta = ''] = process.argv;
(async () => {
  const x = await abre(motor, { longo: true, espera: 240000 }), p = x.p, n = await p.evaluate(() => __dbg.LEVELS.length), L = lista ? lista.split(',').map(Number) : Array.from({ length: n }, (_, i) => i); let vistos = 0; if (pasta) fs.mkdirSync(pasta, { recursive: true });
  await p.evaluate(async () => { await __dbg.vida.pronto; await window.Carga.fim; });
  for (const f of L) {
    let r; try { r = await p.evaluate(async f => { const d = __dbg, La = d.L; window.__semente(4242); window.__sorte = 0; d.start(f); for (let i = 0; i < 2400 && (d.L === La || d.mode !== 'play'); i++) await new Promise(r => setTimeout(r, 50)); d.K.f = true; for (let i = 0; i < 40; i++) { d.P.inv = 1e9; d.quadro(1 / 30); } d.K.f = false; d.desenha(); d.desenha(); const g = d.renderer.getContext(), er = g.getError(), q = d.desenha(); return { nome: d.LEVELS[f].name, modo: d.mode, erroPlaca: er, chamadas: q.calls, tri: q.triangles, prog: q.prog, img: document.querySelector('#game canvas').toDataURL('image/jpeg', .85).split(',')[1] }; }, f); } catch (e) { r = { nome: '?', caiu: String(e).slice(0, 200) }; }
    const e = x.erros.slice(vistos).filter(t => !/404/.test(t)); vistos = x.erros.length; if (pasta && r.img) fs.writeFileSync(`${pasta}/${motor}_f${String(f + 1).padStart(2, '0')}.jpg`, Buffer.from(r.img, 'base64')); delete r.img;
    console.log(f + 1, JSON.stringify(r), e.length ? '\n   ERROS ' + [...new Set(e.map(t => { const m = /ERROR: [^\n]*/.exec(t); return (m ? m[0] : t.slice(0, 260)); }))].slice(0, 6).join('\n         ') : 'sem erro'); if (r.caiu) break;
  }
  console.log('trocas', await p.evaluate(() => JSON.stringify({ feitas: window.__trocas, furos: [...window.__furos] })).catch(e => String(e))); await x.fim(); process.exit(0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 2000)); process.exit(1); });
