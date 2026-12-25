/* Progresso: valida o que foi salvo, atualiza versões antigas, guarda uma cópia de segurança e gera o código para levar a outro aparelho.
   Nada aqui confia no conteúdo gravado: valor fora do esperado volta ao padrão, sem derrubar o jogo. */
window.Progresso = function () {
  const CHAVE = 'saltoUrbano', COPIA = 'saltoUrbano_copia', VERSAO = 5, DIFS = ['facil', 'normal', 'dificil'], FASES = 12, F = '(?:[0-9]|1[01])', SO = new RegExp(`^${F}$`), COM = new RegExp(`^(${F})_(\\w+)$`);
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, num = (v, a, b, p) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : p, um = (v, l, p) => l.includes(v) ? v : p, txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const CFG = { sens: 1, invY: false, dist: 1, tremor: true, fov: 0, segue: 1, assist: true, qual: 'auto', bt: 1, canhoto: false, fps: false, vibra: true, fantasma: true, replay: true, teclas: {}, pad: {} };
  const LIM = { sens: [.3, 2.5], dist: [.7, 1.6], fov: [-6, 14], segue: [0, 1.6], bt: [.75, 1.35] };
  function config(c) { c = obj(c); const o = { ...CFG }; for (const k in CFG) { const p = CFG[k]; if (k === 'qual') o.qual = um(c.qual, ['auto', 'baixo', 'medio', 'alto'], 'auto'); else if (typeof p === 'number') o[k] = num(c[k], ...LIM[k], p); else if (typeof p === 'boolean') o[k] = typeof c[k] === 'boolean' ? c[k] : p; else { o[k] = {}; for (const [a, b] of Object.entries(obj(c[k])).slice(0, 40)) if (/^[\w]{1,20}$/.test(a) && (typeof b === 'string' || typeof b === 'number')) o[k][a] = b; } } return o; }
  /* cada degrau leva da versão n para a n+1 */
  const DEGRAU = {
    0: s => s, 1: s => s,
    2: s => { const b = {}; for (const [k, e] of Object.entries(obj(s.best))) if (obj(e).stars) b[k] = e.stars; return { ...s, antigo: { best: s.best, rank: s.rank }, best: {}, rank: {}, estrelas: { ...b, ...obj(s.estrelas) } }; },
    3: s => ({ ...s, antigo3: { best: s.best, rank: s.rank }, best: {}, rank: {}, amigos: [] }), // os mapas cresceram: tempos antigos não se comparam; estrelas, fases, rotas e moedas ficam
    4: s => ({ ...s, antigo4: { best: s.best, rank: s.rank }, best: {}, rank: {}, amigos: [] }), // os desastres mudaram o percurso das fases: mesma regra
  };
  function atualizar(s) { let v = Number.isInteger(s.v) && s.v >= 0 && s.v <= VERSAO ? s.v : 2; while (v < VERSAO) { s = DEGRAU[v](s); v++; } s.v = VERSAO; return s; }
  function validar(bruto) {
    const s = atualizar({ ...obj(bruto) }), o = { ...s }; o.unlocked = Math.round(num(s.unlocked, 1, FASES, 1)); o.grana = Math.round(num(s.grana, 0, 1e6, -1));
    o.best = {}; for (const [k, e] of Object.entries(obj(s.best))) { const m = COM.exec(k), b = obj(e); if (m && DIFS.includes(m[2])) o.best[k] = { stars: Math.round(num(b.stars, 0, 3, 0)), score: Math.round(num(b.score, 0, 1e7, 0)), time: num(b.time, 0, 3600, 0), combo: Math.round(num(b.combo, 0, 999, 0)) }; }
    o.rank = {}; for (const [k, l] of Object.entries(obj(s.rank))) if (COM.test(k) && DIFS.includes(COM.exec(k)[2]) && Array.isArray(l)) o.rank[k] = l.map(obj).filter(q => num(q.s, 0, 1e7, -1) >= 0 && num(q.t, 0, 3600, -1) >= 0).slice(0, 5).map(q => ({ s: Math.round(q.s), t: q.t, c: num(q.c, 0, 999, 0) | 0, f: num(q.f, 0, 99, 0) | 0 }));
    o.estrelas = {}; for (const [k, v] of Object.entries(obj(s.estrelas))) if (SO.test(k)) o.estrelas[k] = Math.round(num(v, 0, 3, 0));
    for (const k of ['feito', 'fichas', 'treino', 'dicas', 'tem', 'hist']) o[k] = { ...obj(s[k]) };
    for (const k of ['feito', 'fichas']) for (const f in o[k]) if (!SO.test(f)) delete o[k][f]; else o[k][f] = { ...obj(o[k][f]) };
    if (Object.keys(obj(o.feito[8])).length) o.unlocked = Math.max(o.unlocked, 10); // quem já terminou a fase 9 entra direto na 10
    o.dif = um(s.dif, DIFS, 'normal'); o.hora = um(s.hora, ['ciclo', 'dia', 'tarde', 'noite'], 'ciclo'); o.modo = um(s.modo, ['historia', 'livre', 'fuga'], 'historia'); o.pessoa = um(s.pessoa, ['10', '04', '18', 'F2'], '10');
    o.traje = txt(s.traje, 12) || 'original'; o.rastro = txt(s.rastro, 12) || 'fogo'; if (s.apelido) o.apelido = txt(s.apelido, 14);
    { const e = obj(s.est), n = k => num(e[k], 0, 1e7, 0); o.est = { mortal: n('mortal') | 0, barreira: n('barreira') | 0, combo: n('combo') | 0, fantasma: n('fantasma') | 0, dias: n('dias') | 0, km: n('km'), intocavel: !!e.intocavel, rival: !!e.rival }; o.conq = {}; for (const k of Object.keys(obj(s.conq)).slice(0, 40)) if (/^\w{1,16}$/.test(k)) o.conq[k] = 1; const d = obj(s.dia); o.dia = { d: num(d.d, 0, 1e6, 0) | 0, seq: num(d.seq, 0, 9999, 0) | 0 }; }
    o.amigos = (Array.isArray(s.amigos) ? s.amigos : []).map(obj).filter(a => typeof a.n === 'string' && num(a.l, 0, FASES - 1, -1) >= 0 && DIFS.includes(a.d) && num(a.s, 0, 1e7, -1) >= 0 && num(a.t, 0, 3600, -1) > 0).slice(-60);
    { const a = obj(s.av), h = obj(a.feito); o.av = { feito: {}, tempo: a.tempo > 0 ? num(a.tempo, 1, 36000, 0) : 0 }; for (const k of DIFS) if (h[k]) { o.av.feito[k] = 1; (o.feito[11] ||= {})[k] = 1; o.estrelas[11] = Math.max(1, o.estrelas[11] || 0); } } /* o hotel virou a fase 12: quem já venceu continua com ele vencido */
    o.hab = {}; o.habOff = {}; for (const [k, v] of Object.entries(obj(s.hab)).slice(0, 40)) if (/^\w{1,12}$/.test(k) && num(v, 0, 9, 0) >= 1) o.hab[k] = Math.round(num(v, 0, 9, 0)); for (const k of Object.keys(obj(s.habOff)).slice(0, 40)) if (o.hab[k]) o.habOff[k] = 1; o.ac = {}; o.eqp = {}; for (const [k, v] of Object.entries(obj(s.ac)).slice(0, 40)) if (/^\w{1,12}$/.test(k) && num(v, 0, 9, 0) >= 1) o.ac[k] = Math.round(num(v, 0, 9, 0)); for (const e of ['costas', 'maos', 'corpo', 'bolso']) { const q = obj(s.eqp)[e]; if (typeof q === 'string' && o.ac[q]) o.eqp[e] = q; } /* acessórios: níveis comprados e o que está em cada espaço */
    { const m = obj(s.mega), ids = v => { const r = {}; for (const k of Object.keys(obj(v)).slice(0, 200)) if (/^\w{1,16}$/.test(k)) r[k] = 1; return r; }; o.mega = { rel: ids(m.rel), mir: ids(m.mir), topo: {}, tempo: num(m.tempo, 0, 1e6, 0), alto: num(m.alto, 0, 1e4, 0), cp: txt(m.cp, 16), dic: num(m.dic, 0, 99, 0) | 0 }; for (const k of DIFS) if (obj(m.topo)[k]) o.mega.topo[k] = 1; } /* cidade aberta: relíquias, mirantes e último ponto de volta */
    if (o.grana < 0) o.grana = 20 * Object.values(o.estrelas).reduce((a, b) => a + b, 0); o.cfg = config(s.cfg); if (s.vol !== undefined) o.vol = num(s.vol, 0, 1, 1); if (s.volMus !== undefined) o.volMus = num(s.volMus, 0, 1, .6); return o;
  }
  const ler = k => { try { const s = JSON.parse(localStorage.getItem(k) || 'null'); return s && typeof s === 'object' && s.best && typeof s.best === 'object' ? s : null; } catch (e) { return null; } };
  let aviso = '';
  function carregar() { const a = ler(CHAVE); if (a) { const v = validar(a); try { localStorage.setItem(COPIA, JSON.stringify(a)); } catch (e) {} return v; } const b = ler(COPIA); if (b) { aviso = 'O progresso estava danificado. Usei a cópia de segurança.'; return validar(b); } return validar({ best: {}, v: VERSAO, grana: 0 }); }
  let falhou = false; function gravar(s) { try { localStorage.setItem(CHAVE, JSON.stringify(s)); falhou = false; return true; } catch (e) { falhou = true; return false; } }
  const soma = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  function exportar(s) { const { antigo, antigo3, antigo4, ...q } = s, b = btoa(unescape(encodeURIComponent(JSON.stringify(q)))); return `SALTO5-${soma(b)}-${b}`; }
  function importar(t) { const m = /SALTO5-([0-9a-z]+)-([A-Za-z0-9+/=]+)/.exec(String(t || '').replace(/\s/g, '')); if (!m || soma(m[2]) !== m[1]) return null; try { const s = JSON.parse(decodeURIComponent(escape(atob(m[2])))); return s && s.best ? validar(s) : null; } catch (e) { return null; } }
  return { carregar, gravar, validar, exportar, importar, CFG, VERSAO, get aviso() { return aviso; }, get falhou() { return falhou; } };
};
