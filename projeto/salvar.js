/* Progresso: valida o que foi salvo, atualiza versões antigas, guarda uma cópia de segurança e gera o código para levar a outro aparelho.
   Nada aqui confia no conteúdo gravado: valor fora do esperado volta ao padrão, sem derrubar o jogo. */
window.Progresso = function () {
  const CHAVE = 'saltoUrbano', COPIA = 'saltoUrbano_copia', VERSAO = 5, DIFS = ['facil', 'normal', 'dificil'], FANTASMA = 'saltoUrbano_f_', FASES = 20, F = '(?:[0-9]|1[0-9])', SO = new RegExp(`^${F}$`), COM = new RegExp(`^(${F})_(\\w+)$`);
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, num = (v, a, b, p) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : p, um = (v, l, p) => l.includes(v) ? v : p, txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const CFG = { sens: 1, invY: false, dist: 1, tremor: true, borrao: true, fov: 0, segue: 1, assist: true, qual: 'auto', bt: 1, canhoto: false, fps: false, vibra: true, fantasma: true, replay: true, teclas: {}, pad: {} };
  const LIM = { sens: [.3, 2.5], dist: [.7, 1.6], fov: [-6, 14], segue: [0, 1.6], bt: [.75, 1.35] };
  /* botões que a pessoa mudou de lugar: em pé (p) e deitado (l); cada um com a borda de referência e a distância até ela */
  function posicoes(p) { p = obj(p); const o = {}; for (const q of ['p', 'l']) for (const [k, v] of Object.entries(obj(p[q])).slice(0, 20)) if (/^t[A-Z][a-zA-Z]{1,8}$/.test(k) && Array.isArray(v) && v.length === 4 && v.every(n => Number.isInteger(n) && n >= 0 && n < 4000) && v[0] < 2 && v[2] < 2) (o[q] = o[q] || {})[k] = v.slice(); return Object.keys(o).length ? o : null; }
  function config(c) { c = obj(c); const o = { ...CFG }; for (const k in CFG) { const p = CFG[k]; if (k === 'qual') o.qual = um(c.qual, ['auto', 'baixo', 'medio', 'alto', 'ultra'], 'auto'); else if (typeof p === 'number') o[k] = num(c[k], ...LIM[k], p); else if (typeof p === 'boolean') o[k] = typeof c[k] === 'boolean' ? c[k] : p; else { o[k] = {}; for (const [a, b] of Object.entries(obj(c[k])).slice(0, 40)) if (/^[\w]{1,20}$/.test(a) && (typeof b === 'string' || typeof b === 'number')) o[k][a] = b; } } const ps = posicoes(c.pos); if (ps) o.pos = ps; return o; }
  /* corrida parada no meio: fase, checkpoint, tempo, vidas, pontos e o que já foi pego. Qualquer campo estranho descarta a corrida, nunca o resto */
  function corrida(c) {
    c = obj(c); const s = obj(c.s), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b; if (!int(c.l, 0, FASES - 1) || !DIFS.includes(c.d) || !['historia', 'livre', 'fuga'].includes(c.m) || !int(c.cp, 0, 200) || !(c.t > 0 && c.t < 3600) || typeof c.q !== 'string' || !Array.isArray(c.o) || !Array.isArray(c.f)) return null;
    const conta = {}; for (const [k, v] of Object.entries(obj(s.conta)).slice(0, 80)) if (/^\w{1,20}$/.test(k)) conta[k] = num(v, 0, 9999, 0); const n = (k, m) => num(s[k], 0, m, 0);
    return { l: c.l, d: c.d, m: c.m, cp: c.cp, t: c.t, v: num(c.v, 0, 99, 0) | 0, p: num(c.p, 0, 100, 0) | 0, q: c.q.slice(0, 40), so: num(c.so, 0, 1e6, 0) | 0, o: c.o.filter(i => int(i, 0, 4999)).slice(0, 2000), f: c.f.filter(x => typeof x === 'string').slice(0, 60), s: { score: n('score', 1e7), man: n('man', 1e7), maxC: n('maxC', 999), quedas: n('quedas', 9999), fichas: n('fichas', 99), moedas: n('moedas', 9999), marco: n('marco', 1e7), extra: n('extra', 1e5), conta } };
  }
  /* cada degrau leva da versão n para a n+1 */
  const DEGRAU = {
    0: s => s, 1: s => s,
    2: s => { const b = {}; for (const [k, e] of Object.entries(obj(s.best))) if (obj(e).stars) b[k] = e.stars; return { ...s, antigo: { best: s.best, rank: s.rank }, best: {}, rank: {}, estrelas: { ...b, ...obj(s.estrelas) } }; },
    3: s => ({ ...s, antigo3: { best: s.best, rank: s.rank }, best: {}, rank: {}, amigos: [] }), // os mapas cresceram: tempos antigos não se comparam; estrelas, fases, rotas e moedas ficam
    4: s => ({ ...s, antigo4: { best: s.best, rank: s.rank }, best: {}, rank: {}, amigos: [] }), // os desastres mudaram o percurso das fases: mesma regra
  };
  function atualizar(s) { let v = Number.isInteger(s.v) && s.v >= 0 && s.v <= VERSAO ? s.v : 2; while (v < VERSAO) { s = DEGRAU[v](s); v++; } s.v = VERSAO; return s; }
  /* a fase 12 virou o Hotel Inferno: só o tempo, os pontos e a corrida parada dela recomeçam; estrelas, vitória e moedas ficam. É uma marca, e não uma versão nova,
     para o progresso continuar valendo se um aparelho ainda abrir o jogo anterior */
  function fase12(s) { if (s.hotel === 1) return s; const e = (o, dela) => Object.fromEntries(Object.entries(obj(o)).filter(([k]) => /^11_/.test(k) === dela)); return { ...s, hotel: 1, antigo5: { best: e(s.best, true), rank: e(s.rank, true) }, best: e(s.best, false), rank: e(s.rank, false), amigos: (Array.isArray(s.amigos) ? s.amigos : []).filter(a => obj(a).l !== 11), corrida: obj(s.corrida).l === 11 ? null : s.corrida }; }
  /* acessórios que saíram da loja em 30/12/2026: quem comprou recebe de volta o preço cheio de cada nível, inclusive a parte paga com fichas, que volta em moedas.
     O nível comprado continua em ac, e ac.dv_* diz até que nível já foi devolvido. Assim a devolução acontece uma vez só: a marca passa pela nuvem, por outra aba, pelo código de progresso
     e por um aparelho ainda na versão antiga, e ao juntar dois progressos vale a maior */
  const FORA = { gancho: ['dv_gancho', 320, 480, 700], paraquedas: ['dv_paraq', 160, 260, 380], asa: ['dv_asa', 450, 650, 900] };
  const devido = ac => { let q = 0; for (const [id, [m, ...p]] of Object.entries(FORA)) for (let i = num(obj(ac)[m], 0, 9, 0); i < Math.min(p.length, num(obj(ac)[id], 0, 9, 0)); i++) q += p[i]; return q; };
  function devolve(o) { const q = devido(o.ac); if (!q) return 0; o.grana = Math.min(1e6, (o.grana || 0) + q); for (const [id, [m]] of Object.entries(FORA)) if (o.ac[id]) o.ac[m] = Math.max(o.ac[m] || 0, o.ac[id]); return q; }
  /* os dois lados devolveram a mesma compra antes de se juntar: uma das devoluções sobra. v: como estava antes das duas */
  function devolvidoDuasVezes(v, o, t) { let q = 0; for (const [m, ...p] of Object.values(FORA)) { const n = s => num(obj(obj(s).ac)[m], 0, p.length, 0); for (let i = n(v); i < Math.min(n(o), n(t)); i++) q += p[i]; } return q; }
  function validar(bruto) {
    const s = fase12(atualizar({ ...obj(bruto) })), o = { ...s }; o.unlocked = Math.round(num(s.unlocked, 1, FASES, 1)); o.grana = Math.round(num(s.grana, 0, 1e6, -1));
    o.best = {}; for (const [k, e] of Object.entries(obj(s.best))) { const m = COM.exec(k), b = obj(e); if (m && DIFS.includes(m[2])) o.best[k] = { stars: Math.round(num(b.stars, 0, 3, 0)), score: Math.round(num(b.score, 0, 1e7, 0)), time: num(b.time, 0, 3600, 0), combo: Math.round(num(b.combo, 0, 999, 0)) }; }
    o.rank = {}; for (const [k, l] of Object.entries(obj(s.rank))) if (COM.test(k) && DIFS.includes(COM.exec(k)[2]) && Array.isArray(l)) o.rank[k] = l.map(obj).filter(q => num(q.s, 0, 1e7, -1) >= 0 && num(q.t, 0, 3600, -1) >= 0).slice(0, 5).map(q => ({ s: Math.round(q.s), t: q.t, c: num(q.c, 0, 999, 0) | 0, f: num(q.f, 0, 99, 0) | 0 }));
    o.estrelas = {}; for (const [k, v] of Object.entries(obj(s.estrelas))) if (SO.test(k)) o.estrelas[k] = Math.round(num(v, 0, 3, 0));
    for (const k of ['feito', 'fichas', 'treino', 'dicas', 'tem', 'hist']) o[k] = { ...obj(s[k]) };
    for (const k of ['feito', 'fichas']) for (const f in o[k]) if (!SO.test(f)) delete o[k][f]; else o[k][f] = { ...obj(o[k][f]) };
    if (Object.keys(obj(o.feito[8])).length) o.unlocked = Math.max(o.unlocked, 10); // quem já terminou a fase 9 entra direto na 10
    { const g = obj(s.fxG); o.fxG = {}; for (const t of ['a', 'l', 'r']) o.fxG[t] = Math.round(num(g[t], 0, 99, 0)); } // fichas já gastas na loja, por cor
    o.dif = um(s.dif, DIFS, 'normal'); o.hora = um(s.hora, ['ciclo', 'dia', 'tarde', 'noite'], 'ciclo'); o.modo = um(s.modo, ['historia', 'livre', 'fuga'], 'historia'); o.pessoa = um(s.pessoa, ['10', '04', '18', 'F2'], '10');
    o.traje = txt(s.traje, 12) || 'original'; o.rastro = txt(s.rastro, 12) || 'fogo'; if (s.apelido) o.apelido = txt(s.apelido, 14);
    { const e = obj(s.est), n = k => num(e[k], 0, 1e7, 0); o.est = { mortal: n('mortal') | 0, barreira: n('barreira') | 0, combo: n('combo') | 0, fantasma: n('fantasma') | 0, dias: n('dias') | 0, km: n('km'), intocavel: !!e.intocavel, rival: !!e.rival }; o.conq = {}; for (const k of Object.keys(obj(s.conq)).slice(0, 40)) if (/^\w{1,16}$/.test(k)) o.conq[k] = 1; const d = obj(s.dia); o.dia = { d: num(d.d, 0, 1e6, 0) | 0, seq: num(d.seq, 0, 9999, 0) | 0 }; }
    o.amigos = (Array.isArray(s.amigos) ? s.amigos : []).map(obj).filter(a => typeof a.n === 'string' && num(a.l, 0, FASES - 1, -1) >= 0 && DIFS.includes(a.d) && num(a.s, 0, 1e7, -1) >= 0 && num(a.t, 0, 3600, -1) > 0).slice(-60);
    { const a = obj(s.av), h = obj(a.feito); o.av = { feito: {}, tempo: a.tempo > 0 ? num(a.tempo, 1, 36000, 0) : 0 }; for (const k of DIFS) if (h[k]) { o.av.feito[k] = 1; (o.feito[11] ||= {})[k] = 1; o.estrelas[11] = Math.max(1, o.estrelas[11] || 0); } } /* o hotel virou a fase 12: quem já venceu continua com ele vencido */
    o.hab = {}; o.habOff = {}; for (const [k, v] of Object.entries(obj(s.hab)).slice(0, 40)) if (/^\w{1,12}$/.test(k) && num(v, 0, 9, 0) >= 1) o.hab[k] = Math.round(num(v, 0, 9, 0)); for (const k of Object.keys(obj(s.habOff)).slice(0, 40)) if (o.hab[k]) o.habOff[k] = 1; o.ac = {}; o.eqp = {}; for (const [k, v] of Object.entries(obj(s.ac)).slice(0, 40)) if (/^\w{1,12}$/.test(k) && num(v, 0, 9, 0) >= 1) o.ac[k] = Math.round(num(v, 0, 9, 0)); for (const e of ['costas', 'maos', 'corpo', 'bolso', 'veiculo', 'pes']) { const q = obj(s.eqp)[e]; if (typeof q === 'string' && o.ac[q] && !FORA[q]) o.eqp[e] = q; } /* acessórios: níveis comprados e o que está em cada espaço */
    delete o.rk; { const k = obj(s.rk); if (typeof k.id === 'string' && /^[0-9a-f]{32}$/.test(k.id)) { o.rk = { id: k.id, on: k.on ? 1 : 0, ok: {} }; if (typeof k.ap === 'string') o.rk.ap = txt(k.ap, 14); for (const [c, v] of Object.entries(obj(k.ok))) if (COM.test(c)) o.rk.ok[c] = Math.round(num(v, 0, 1e7, 0)); } } // ranking online: ver ranking.js
    o.rev = Math.round(num(s.rev, 0, 1e9, 0)); // número da gravação: diz qual das cópias é a mais nova
    o.pres = {}; for (const k of Object.keys(obj(s.pres)).slice(0, 60)) if (/^[0-9a-f]{40}$/.test(k)) o.pres[k] = 1; // códigos de presente já usados
    o.fam = {}; for (const k of Object.keys(obj(s.fam)).slice(0, 40)) if (/^[a-z0-9]{8}$/.test(k)) o.fam[k] = 1; // de quais progressos este é feito: a nuvem usa para não somar moedas duas vezes
    o.corrida = corrida(s.corrida);
    if (o.grana < 0) o.grana = 20 * Object.values(o.estrelas).reduce((a, b) => a + b, 0); devolve(o); o.cfg = config(s.cfg); if (s.vol !== undefined) o.vol = num(s.vol, 0, 1, 1); if (s.volMus !== undefined) o.volMus = num(s.volMus, 0, 1, .6); return o;
  }
  const ler = k => { try { const s = JSON.parse(localStorage.getItem(k) || 'null'); return s && typeof s === 'object' && s.best && typeof s.best === 'object' ? s : null; } catch (e) { return null; } };
  let aviso = '', devolvido = 0;
  /* até 25/12/2026 a fase 13 era apagada ao reabrir; se a cópia de segurança ainda tiver a vitória, ela volta */
  function resgatar(a) { const c = ler(COPIA); if (c) for (const k of ['best', 'rank', 'estrelas', 'feito', 'fichas']) for (const [q, v] of Object.entries(obj(c[k]))) if (/^12(_|$)/.test(q) && obj(a[k])[q] === undefined) a[k] = { ...obj(a[k]), [q]: v }; }
  /* O jogo pode estar aberto em duas abas. Cada uma tem o progresso na memória, e a que gravasse por último apagava o que a outra ganhou: uma aba esquecida, ao fechar,
     devolvia o saldo antigo. Agora cada gravação leva só o que mudou nesta aba (visto: como a memória estava na última vez) para cima do que está gravado.
     Moedas e contadores somam a diferença; estrelas, níveis e recordes ficam com o melhor; ajuste e corrida parada só mudam se foi esta aba que mexeu */
  const SOMA = /^(grana|fxG\.\w|est\.(mortal|barreira|fantasma|dias|km))$/, MENOR = /^(best\..+\.time|av\.tempo)$/, MEU = new Set(['cfg', 'corrida', 'eqp', 'habOff', 'treino', 'dif', 'hora', 'modo', 'pessoa', 'traje', 'rastro', 'apelido', 'vol', 'volMus', 'mudo', 'last', 'fp']);
  const clone = v => v === undefined ? v : JSON.parse(JSON.stringify(v)), igual = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b), mapa = v => !!v && typeof v === 'object' && !Array.isArray(v);
  function junta(v, o, t, k = '', soma = true) {
    if (igual(o, t) && !(soma && /^(?:$|grana$|fxG|est)/.test(k)) || igual(t, v)) return o; /* as duas somaram o mesmo tanto: ainda assim são dois ganhos */ if (igual(o, v)) return t; const raiz = k.split('.')[0];
    if (mapa(o) && mapa(t) && raiz !== 'corrida') { const r = {}; for (const q of new Set([...Object.keys(t), ...Object.keys(o)])) { const x = junta(mapa(v) ? v[q] : undefined, o[q], t[q], k ? k + '.' + q : q, soma); if (x !== undefined) r[q] = x; } return r; }
    if (MEU.has(raiz)) return o; if (o === undefined) return t; if (t === undefined) return o;
    if (Array.isArray(o) && Array.isArray(t)) { const l = [...new Map([...t, ...o].map(q => [JSON.stringify(q), q])).values()]; return raiz === 'rank' ? l.sort((a, b) => b.s - a.s).slice(0, 5) : l.slice(-60); }
    if (typeof o === 'number' && typeof t === 'number') { if (SOMA.test(k)) return soma ? Math.max(0, t + o - (typeof v === 'number' ? v : 0)) : o; if (MENOR.test(k)) return Math.min(o || t, t || o); return Math.max(o, t); }
    return o;
  }
  function poe(a, n) { for (const k of Object.keys(a)) if (n[k] === undefined) delete a[k]; for (const k of Object.keys(n)) if (mapa(a[k]) && mapa(n[k])) poe(a[k], n[k]); else if (!igual(a[k], n[k])) a[k] = clone(n[k]); }
  const cru = () => { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }; let visto = null, ultimo = null, rev = 0, limpo = true, veio = false;
  function carregar() {
    const a = ler(CHAVE), c = ler(COPIA), nr = s => Number.isInteger(obj(s).rev) ? s.rev : 0; devolvido = devido(obj(a && c && nr(c) > nr(a) || !a ? c : a).ac); let v; ultimo = cru(); limpo = true;
    /* cópia mais nova que o progresso: uma aba do jogo antigo, sem a regra acima, gravou por cima. Vale a cópia, mais o que a aba antiga tiver vencido */
    if (a && c && nr(c) > nr(a)) v = validar(junta({}, validar(c), validar(a), '', false)); else if (a) { resgatar(a); v = validar(a); try { localStorage.setItem(COPIA, JSON.stringify(a)); } catch (e) {} } else if (c) { aviso = 'O progresso estava danificado. Usei a cópia de segurança.'; v = validar(c); } else v = validar({ best: {}, v: VERSAO, grana: 0 });
    visto = clone(v); rev = v.rev; return v;
  }
  /* sem espaço no navegador, as gravações dos fantasmas saem primeiro, da maior para a menor: o progresso vale mais que elas */
  function abrirEspaco() { try { let m = null, n = -1; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(FANTASMA)) { const l = localStorage.getItem(k).length; if (l > n) { n = l; m = k; } } } if (!m) return false; localStorage.removeItem(m); return true; } catch (e) { return false; } }
  /* tudo: a aba voltou para a frente parada no menu, então também recebe os ajustes, a roupa e a corrida parada que a outra deixou */
  let falhou = false; function gravar(s, tudo) {
    if (!Number.isFinite(s.grana)) s.grana = visto && visto.grana || 0; let r = s; const c = cru(), e = c === ultimo && limpo ? null : ler(CHAVE); veio = veio || c !== ultimo;
    if (e && visto) { const t = validar(e), velha = t.rev < rev; r = velha ? junta({}, s, t, '', false) : junta(visto, s, t); rev = Math.max(rev, t.rev); const m = {}; for (const k of new Set([...Object.keys(s), ...Object.keys(r)])) m[k] = !tudo && MEU.has(k) ? s[k] : r[k]; poe(s, m); }
    s.rev = ++rev; r.rev = rev; const x = JSON.stringify(r); visto = clone(s); limpo = r === s || igual(clone(r), visto); const ok = escreve(x); if (ok) { ultimo = x; try { localStorage.setItem(COPIA, x); } catch (e) {} } return ok;
  }
  function escreve(t) { for (;;) { try { localStorage.setItem(CHAVE, t); falhou = false; return true; } catch (e) { if (!abrirEspaco()) { falhou = true; return false; } } } }
  const soma = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  function exportar(s) { const { antigo, antigo3, antigo4, antigo5, corrida, ...q } = s, b = btoa(unescape(encodeURIComponent(JSON.stringify(q)))); return `SALTO5-${soma(b)}-${b}`; }
  function importar(t) { const m = /SALTO5-([0-9a-z]+)-([A-Za-z0-9+/=]+)/.exec(String(t || '').replace(/\s/g, '')); if (!m || soma(m[2]) !== m[1]) return null; try { const s = JSON.parse(decodeURIComponent(escape(atob(m[2])))); return s && s.best ? validar(s) : null; } catch (e) { return null; } }
  return { devolve(o) { const q = devolve(o); devolvido += q; return q; }, comDevolucao(o) { devolve(o); return o; }, devolvidoDuasVezes, get devolvido() { return devolvido; }, junta, carregar, gravar, validar, exportar, importar, CFG, VERSAO, get aviso() { return aviso; }, get falhou() { return falhou; }, /* chegou coisa de outra aba desde a última pergunta? */ chegou() { const v = veio; veio = false; return v; } };
};
