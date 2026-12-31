/* Base do teste do motor: abre uma das versões (a, b, c ou d) com o mesmo sorteio, a mesma hora e a mesma câmera, para as fotos poderem ser comparadas ponto a ponto.
   O sorteio só é travado aqui: o jogo de verdade continua sorteando a cidade de fundo. */
const { chromium, webkit } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const J = path.join(__dirname, '..', '..') + '/', TIPO = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream' };
/* os quatro pontos: z onde a corrida começa, segundos correndo, e para onde a câmera olha (yaw, pitch, distância) */
const PONTOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'pontos.json')));
const TELA = { width: 844, height: 390 }; /* celular deitado */
async function abre(motor, o = {}) {
  const pedidos = [], srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = J + (u === '/' ? 'index.html' : u.slice(1)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    let b = fs.readFileSync(f); pedidos.push([u, b.length]);
    if (/three[\w.-]*\.js$/.test(u)) b = Buffer.from(b.toString().replace(/Math\.random\(\)/g, '(self.__r3||Math.random)()').replace(/Math\.random(?!\()/g, 'Math.random')); /* o motor usa o próprio sorteio nos nomes internos: não pode mexer na conta do jogo */
    r.writeHead(200, { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b);
  }).listen(0);
  const wk = o.webkit || process.env.MOTOR === 'webkit', b = wk ? await webkit.launch() : await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') && fs.statSync('/opt/pw-browsers/chromium').isFile() ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: o.tela || TELA, deviceScaleFactor: o.dpr || 1, hasTouch: !o.pc, isMobile: !o.pc }), p = await c.newPage(), erros = [], avisos = [];
  p.on('pageerror', e => { erros.push('ERRO ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }); p.on('console', m => { const t = m.text(); if (m.type() === 'error') erros.push(t.slice(0, o.longo ? 6000 : 700)); else if (m.type() === 'warning') avisos.push(t.slice(0, 400)); });
  p.on('response', r => { if (r.status() >= 400) erros.push(r.status() + ' ' + r.url()); });
  const save = { v: 5, hotel: 1, modo: 'livre', unlocked: 12, dif: o.dif || 'normal', best: {}, rank: {}, grana: 100, pessoa: '10', cfg: { qual: o.qual || 'auto', fantasma: false, tremor: false } };
  await p.addInitScript(([s, vivo]) => {
    if (!vivo) window.__parado = true; localStorage.setItem('saltoUrbano', s); window.__r3 = Math.random.bind(Math);
    let a = 1; const g = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; Math.random = g; window.__semente = n => { a = n | 0; };
    /* fiscal das trocas: qualquer replace() num desenho do motor que não encontra o texto procurado fica anotado, em qualquer arquivo do jogo */
    { const f = String.prototype.replace; window.__furos = new Set(); window.__trocas = 0; String.prototype.replace = function (a, b) { if (typeof a === 'string' && this.length > 300 && /#include <|void main/.test(this)) { window.__trocas++; if (!this.includes(a)) window.__furos.add(a.slice(0, 90)); } return f.call(this, a, b); }; }
    /* a cidade é montada depois de várias esperas: o sorteio recomeça na hora exata em que ela nasce */
    let cid; Object.defineProperty(window, 'Cidade', { configurable: true, get: () => cid, set(f) { cid = (...x) => { window.__semente(77); return f(...x); }; } });
  }, [JSON.stringify(save), !!o.vivo]);
  if (o.antes) await p.addInitScript(o.antes); const t0 = Date.now(); await p.goto(`http://localhost:${srv.address().port}/testes/motor/abre.html?motor=${motor}`, { waitUntil: 'commit' });
  const fim = async () => { await b.close(); srv.close(); };
  try { await p.waitForFunction(() => window.__dbg && !document.getElementById('loading') && __dbg.hero.lista().length > 100, null, { timeout: o.espera || 180000 }); } catch (e) { console.log(motor, 'não abriu', erros.slice(0, 6).join('\n')); await fim(); throw e; }
  const abriu = Date.now() - t0;
  async function comeca(f = 0) { await p.evaluate(async f => { const d = __dbg; await d.vida.pronto; await window.Carga.fim; try { await d.transito.carregar(); } catch (e) {} await new Promise(r => setTimeout(r, 300)); window.__semente(4242); window.__sorte = 0; const La = d.L; d.start(f); for (let i = 0; i < 2400 && (d.L === La || d.mode !== 'play'); i++) await new Promise(r => setTimeout(r, 50)); }, f); await p.waitForTimeout(800); }
  /* leva o corredor até o ponto pela própria física do jogo, sem desenhar no caminho, e deixa a câmera onde se pediu */
  async function vai(q) {
    return p.evaluate(async q => {
      const d = __dbg, P = d.P, pt = d.L.pontos.filter(w => !w.ar); window.__semente(99); let i = pt.findIndex(w => w.z <= q.z); if (i < 0) i = pt.length - 1; const a = q.z > pt[0].z ? { x: 0, y: d.L.y0 || 0, z: -1.5 } : pt[i];
      d.fis.reset({ x: a.x, y: a.y + .05, z: a.z }, Math.PI); d.cam.yaw = 0; d.cam.pitch = .2; d.cam.atualizar(0, true); P.inv = 1e9; d.W.letal = false; const fr0 = d.fx.render; d.fx.render = () => {}; let t = 0, k = 0; const T = d.L.pontos; let wi = T.indexOf(a) + 1; d.city.U.t.value = 40;
      while (t < q.s) { while (wi < T.length - 1 && T[wi].z > P.p.z - .8) wi++; const w = T[wi], dx = w.x - P.p.x, dz = w.z - P.p.z, l = Math.hypot(dx, dz) || 1, o = d.fis.look(P.v.x / (P.hs || 1), P.v.z / (P.hs || 1), 1.6), fl = P.g && d.fis.floor(P.p.x, P.p.y + .3, P.p.z - .7) < P.p.y - 1; d.passo({ x: dx / l, z: dz / l, hold: true, sprint: true, jump: fl || !!o && o.vao < .5 && k % 30 === 0, slide: !!o && o.vao > .5, slideHold: !!o && o.vao > .5 }); P.inv = 1e9; if (++k % 4 === 0) d.mostrar(1 / 30); t += 1 / 120; if (P.p.y < a.y - 12) break; }
      P.inv = 0; d.fx.render = fr0; if (q.yaw !== undefined) d.cam.yaw = q.yaw; if (q.pitch !== undefined) d.cam.pitch = q.pitch; if (q.dist !== undefined) d.cam.dist = q.dist; if (q.yaw !== undefined || q.dist !== undefined || q.pitch !== undefined) { d.cam.last = 1e9; for (let i = 0; i < 40; i++) d.cam.atualizar(1 / 30); }
      if (q.cam) { /* câmera posta à mão: o ponto e o alvo, sem depender do corredor */ const c = d.camera; c.position.set(...q.cam); c.lookAt(...q.olha); c.updateMatrixWorld(true); }
      d.renderer.shadowMap.needsUpdate = true; if (!q.cam) d.mostrar(1 / 60); else d.city.update(1 / 60, P.p, d.camera.position, 0); d.camera.updateMatrixWorld(true); d.desenha(); d.desenha(); d.desenha(); const g = d.desenha(), c = d.camera;
      return { corredor: [P.p.x, P.p.y, P.p.z].map(v => +v.toFixed(3)), estado: P.st, cam: [c.position.x, c.position.y, c.position.z].map(v => +v.toFixed(3)), chamadas: g.calls, tri: g.triangles, programas: g.prog };
    }, q);
  }
  const foto = async (tipo = 'image/png', q) => Buffer.from(await p.evaluate(([t, q]) => { __dbg.desenha(); return document.querySelector('#game canvas').toDataURL(t, q).split(',')[1]; }, [tipo, q]), 'base64');
  return { p, b, erros, avisos, pedidos, abriu, comeca, vai, foto, fim };
}
module.exports = { abre, PONTOS, TELA, J };
