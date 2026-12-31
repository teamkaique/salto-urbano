/* Peso de cada fase no perfil que o celular usa, sem depender de placa de vídeo: conta o que o jogo manda desenhar e quanto trabalho ele dá ao processador.
   uso: node medidas/medir.js [fases a partir de 0, com vírgula | todas]   JOGO=<pasta/> mede outra versão; Q=auto|baixo|medio|alto; SAIDA=arquivo.json; NIVEL=0|2|5 mede num nível do celular (forte, médio, fraco); TRANCOS=1 lista os desenhos preparados no meio da corrida
   Aqui a placa é imitada por software, então NÃO existe FPS neste relatório. O que vale: chamadas, triângulos, memória de textura, tempo de processador por quadro e desenhos preparados com a corrida andando (cada um é um tranco no celular). */
const nav = require('../nav.js'), fs = require('fs'), quais = process.argv[2] && process.argv[2] !== 'todas' ? process.argv[2].split(',').map(Number) : null;
/* entra antes do jogo: anota toda textura, alvo de desenho e malha que vai para a placa */
const antes = () => {
  const gc = HTMLCanvasElement.prototype.getContext, B = window.__peso = { tex: new Map(), alvo: new Map(), buf: new Map(), links: 0, sobe: 0, sobeB: 0, nomes: [], calado: false, telas: [] }; /* telas 2D: o iPhone tem um teto para a soma delas */ const cria = Document.prototype.createElement; Document.prototype.createElement = function (n, o) { const e = cria.call(this, n, o); if (/^canvas$/i.test(n)) B.telas.push(new WeakRef(e)); return e; };
  const bpp = f => ({ 0x881A: 8, 0x8814: 16, 0x8C3A: 4, 0x8229: 1, 0x822B: 2, 0x81A6: 4, 0x81A5: 2, 0x88F0: 4, 0x8D62: 2, 0x8C41: 3, 0x1907: 4, 0x1903: 1, 0x1909: 1 })[f] || 4;
  HTMLCanvasElement.prototype.getContext = function (t, o) {
    const g = gc.call(this, t, o); if (!g || !/webgl/.test(t) || g.__visto) return g; g.__visto = true; let unid = 0; const lig = {}, F = k => g[k].bind(g), alvo = a => a >= 0x8515 && a <= 0x851A ? 0x8513 : a;
    const at = F('activeTexture'), bt = F('bindTexture'), dt = F('deleteTexture'), ti = F('texImage2D'), ts = F('texSubImage2D'), st = F('texStorage2D'), gm = F('generateMipmap'), ct = F('compressedTexImage2D'), lp = F('linkProgram'), br = F('bindRenderbuffer'), dr = F('deleteRenderbuffer'), rs = F('renderbufferStorage'), rm = F('renderbufferStorageMultisample'), bb = F('bindBuffer'), bd = F('bufferData'), db = F('deleteBuffer'); let rb = null; const bl = {};
    const poe = (a, l, n) => { const x = lig[unid + '_' + alvo(a)]; if (!x) return; const m = B.tex.get(x) || {}; m[(a === alvo(a) ? 0 : a) + '_' + l] = n; B.tex.set(x, m); B.sobe++; B.sobeB += n; };
    g.activeTexture = u => { unid = u; at(u); }; g.bindTexture = (a, x) => { lig[unid + '_' + a] = x; bt(a, x); }; g.deleteTexture = x => { B.tex.delete(x); dt(x); };
    g.texImage2D = (...a) => { const im = a.length === 6 ? a[5] : null, w = im ? im.width || im.videoWidth : a[3], h = im ? im.height || im.videoHeight : a[4]; poe(a[0], a[1], w * h * bpp(a[2])); return ti(...a); };
    g.texSubImage2D = (...a) => { B.sobe++; return ts(...a); }; g.compressedTexImage2D = (...a) => { const d = a[6]; poe(a[0], a[1], d.byteLength || d); return ct(...a); };
    g.texStorage2D = (a, n, f, w, h) => { let s = 0; for (let i = 0; i < n; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i); poe(a, 0, s * bpp(f) * (a === 0x8513 ? 6 : 1)); return st(a, n, f, w, h); };
    g.generateMipmap = a => { const x = lig[unid + '_' + a], m = x && B.tex.get(x); if (m) m.mip = 1; return gm(a); };
    g.bindRenderbuffer = (a, x) => { rb = x; br(a, x); }; g.deleteRenderbuffer = x => { B.alvo.delete(x); dr(x); }; g.renderbufferStorage = (a, f, w, h) => { B.alvo.set(rb, w * h * bpp(f)); return rs(a, f, w, h); }; g.renderbufferStorageMultisample = (a, n, f, w, h) => { B.alvo.set(rb, w * h * bpp(f) * Math.max(1, n)); return rm(a, n, f, w, h); };
    g.bindBuffer = (a, x) => { bl[a] = x; bb(a, x); }; g.bufferData = (a, d, ...r) => { B.buf.set(bl[a], d.byteLength || +d || 0); return bd(a, d, ...r); }; g.deleteBuffer = x => { B.buf.delete(x); db(x); };
    g.linkProgram = p => { B.links++; return lp(p); };
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = F(k); g[k] = (...a) => { if (!B.calado) f(...a); }; }
    B.soma = () => { let s = 0; for (const m of B.tex.values()) { let q = 0; for (const k in m) if (k !== 'mip') q += m[k]; s += q * (m.mip ? 1.333 : 1); } let r = 0, v = 0; for (const n of B.alvo.values()) r += n; for (const n of B.buf.values()) v += n; const M = n => +(n / 1048576).toFixed(1); let te = 0, nT = 0; for (const w of B.telas) { const c = w.deref(); if (c && c.width * c.height > 300 && !(c.parentNode)) { te += c.width * c.height * 4; nT++; } } return { telas: M(te), nTelas: nT, tex: M(s), nTex: B.tex.size, alvo: M(r), malha: M(v) }; };
    return g;
  };
};
(async () => {
  const x = await nav({ v: { width: 390, height: 844 }, d: 3, t: true, antes, args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'], save: { v: 5, hotel: 1, modo: 'livre', unlocked: 12, dif: 'normal', best: {}, rank: {}, grana: 100, pessoa: '10', cfg: { qual: process.env.Q || 'auto', fantasma: false } } }), p = x.p;
  await p.waitForFunction(() => window.__dbg && __dbg.hero.lista().length > 100, null, { timeout: 180000 });
  const n = await p.evaluate(async nivel => { window.__aquece = true; __peso.calado = true; await __dbg.vida.pronto; if (nivel) __dbg.degrau(nivel); /* a plateia chega depois: sem ela, os desenhos dela contam como tranco no meio da corrida */ return __dbg.LEVELS.length; }, +process.env.NIVEL || 0), R = [];
  for (const f of quais || Array.from({ length: n }, (_, i) => i)) {
    const r = await p.evaluate(async f => {
      const d = __dbg, B = __peso, pr = () => d.renderer.info.programs, L0 = B.links, s0 = B.sobe; gc(); await 0; const abre = async () => { const La = d.L; d.start(f); for (let i = 0; i < 1200 && (d.L === La || d.mode !== 'play' || !d.L); i++) await new Promise(r => setTimeout(r, 25)); }; const t0 = performance.now(); await abre(); const carga = performance.now() - t0;
      const ligC = B.links - L0, subC = B.sobe - s0, L = d.L, pts = L.pontos.filter(w => !w.ar), N = 12, cs = [], tr = [], js = [], ds = [], nomes = []; let morto = 0; const antesP = new Set(pr().map(q => q.id)); let sobeU = 0, sobeMax = 0;
      const quadro = () => { d.P.inv = 1e9; d.W.letal = false; const s1 = B.sobe, a = performance.now(); d.quadro(1 / 60); const b = performance.now(), i = d.desenha(), c = performance.now(); cs.push(i.calls); tr.push(i.triangles); js.push(b - a); ds.push(c - b); const u = B.sobe - s1; sobeU += u; sobeMax = Math.max(sobeMax, u); for (const q of pr()) if (!antesP.has(q.id)) { antesP.add(q.id); nomes.push((q.name || '?') + '@' + d.P.p.z.toFixed(0)); } };
      for (let k = 0; k < N; k++) {
        if (d.mode !== 'play') { morto++; await abre(); for (const q of pr()) antesP.add(q.id); }
        const w = pts[Math.max(0, Math.min(pts.length - 2, Math.floor(k / N * pts.length)))]; if (k && w) { d.fis.reset({ x: w.x, y: w.y + .05, z: w.z }, Math.PI); if (d.fr && d.fr.reset) d.fr.reset(w.z); if (d.tri) { d.tri.reset(d.P.p); d.vis.reset(); } d.cam.atualizar(0, true); }
        for (let i = 0; i < 40 && d.mode === 'play'; i++) { d.K.f = true; quadro(); if (i % 20 === 19) await new Promise(r => setTimeout(r)); }
      }
      d.K.f = false; const md = (v, q) => { const o = [...v].sort((a, b) => a - b); return o[Math.min(o.length - 1, Math.floor(o.length * q))]; }, me = v => v.reduce((a, b) => a + b, 0) / v.length; gc(); const m = d.renderer.info.memory;
      return { fase: f + 1, nome: d.LEVELS[f].name, cha: Math.round(me(cs)), chaMax: Math.max(...cs), tri: Math.round(me(tr) / 1000), triMax: Math.round(Math.max(...tr) / 1000), geo: m.geometries, ...B.soma(), jsM: +md(js, .5).toFixed(2), jsP: +md(js, .95).toFixed(2), deM: +md(ds, .5).toFixed(2), deP: +md(ds, .95).toFixed(2), carga: Math.round(carga), progC: ligC, trancos: nomes.length, sobe: +(sobeU / cs.length).toFixed(2), sobeMax, heap: Math.round(performance.memory.usedJSHeapSize / 1048576), quadros: cs.length, morto, nomes };
    }, f).catch(e => ({ fase: f + 1, erro: String(e).slice(0, 300) }));
    const { nomes, ...q } = r; console.log(JSON.stringify(q)); if (process.env.TRANCOS && nomes) console.log('   preparados na corrida:', nomes.join(' ')); R.push(r); if (process.env.SAIDA) fs.writeFileSync(process.env.SAIDA, JSON.stringify(R));
  }
  console.log('erros', JSON.stringify(x.erros.slice(0, 5))); await x.fim(); process.exit(0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 1500)); process.exit(1); });
