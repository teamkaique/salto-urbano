/* Fotografa uma versão nos quatro pontos. uso: node foto.js <a|b|c|d> [pasta] [ponto,ponto]   PNG para poder comparar sem perda */
const { abre, PONTOS } = require('./cena.js'), fs = require('fs'), [, , motor = 'a', pasta = '/tmp/motor/fotos', quais] = process.argv;
(async () => {
  fs.mkdirSync(pasta, { recursive: true }); const x = await abre(motor, { dpr: +(process.env.DPR || 1), pc: !!process.env.PC, qual: process.env.Q, longo: !!process.env.LONGO }); await x.comeca(0);
  for (const n of Object.keys(PONTOS)) { if (quais && !quais.split(',').includes(n)) continue; const r = await x.vai(PONTOS[n]); fs.writeFileSync(`${pasta}/${motor}_${n}.png`, await x.foto()); console.log(motor, n, JSON.stringify(r)); }
  { const m = await x.p.evaluate(() => window.MotorLuz ? JSON.stringify(MotorLuz.medida) : ''); if (m) console.log('luz:', m); } console.log('abriu em', x.abriu, 'ms; erros:', x.erros.length); for (const e of [...new Set(x.erros)].slice(0, +(process.env.N || 8))) console.log('  ', e); const av = {}; for (const a of x.avisos) av[a] = (av[a] || 0) + 1; for (const a in av) if (!/GPU stall|GL Driver/.test(a)) console.log('   aviso x' + av[a], a); await x.fim(); process.exit(0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 2500)); process.exit(1); });
