/* Amigos salvos: a lista fica neste aparelho, sem conta e sem senha. Cada amizade tem um canal só dela, com um nome sorteado que só os dois conhecem.
   A conexão existe só para quem tem amigo na lista, e só no menu ou na sala: fecha durante as corridas e com o jogo escondido.
   Parado no menu não manda nada. Pergunta quem está no jogo só com a lista aberta na tela.
   Aqui ficam a lista, quem está no jogo e a chamada. O que aparece na tela fica em amigo.js. */
window.Turma = function (o) {
  const JOGO = 'saltoUrbano_amigo', MAX = 30, VIVO = 180000, PERGUNTA = 60000, ESPERA = 6000, CHAMA = 12000, VEZES = 10, abc = 'abcdefghijkmnpqrstuvwxyz23456789', PES = /^[a-z0-9]{16}$/, LACO = /^[a-z0-9]{24}$/;
  const { rede, nomeOk } = o, le = () => { try { return JSON.parse(localStorage.getItem(JOGO)) || {}; } catch (e) { return {}; } };
  /* grava por cima só do que mudou: nome, fase e lista moram no mesmo lugar */
  const grava = p => { try { localStorage.setItem(JOGO, JSON.stringify({ ...le(), ...p })); return true; } catch (e) { return false; } };
  let eu = le().eu; if (!PES.test(eu)) { eu = rede.sorteia(16, abc); }
  let lista = (Array.isArray(le().amigos) ? le().amigos : []).filter(a => a && LACO.test(a.k) && (a.p === '' || PES.test(a.p))).slice(0, MAX).map(a => ({ k: a.k, p: a.p, n: nomeOk(a.n) }));
  let cli = null, canais = new Map(), vivos = new Map(), chamada = null, batendo = 0, sumiu = 0, pronto = 0; const saudou = new Set(), perguntei = new Map();
  const salvar = () => grava({ eu, amigos: lista }), online = k => Date.now() - (vivos.get(k) || 0) < VIVO, de = k => lista.find(a => a.k === k);

  /* ---------- conexão ---------- */
  function abrir() {
    if (cli) return; const { url, chave } = rede.conf(); if (!url || !chave || !window.supabase) return;
    try { cli = window.supabase.createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'su-turma' }, realtime: { heartbeatIntervalMs: 30000, reconnectAfterMs: k => [1000, 3000, 8000][k - 1] || 20000 } }); } catch (e) { cli = null; return; }
    for (const a of lista) entrar(a.k);
  }
  function entrar(k) {
    if (!cli || canais.has(k)) return; const c = cli.channel('amizade:' + k, { config: { broadcast: { self: false, ack: false } } }); canais.set(k, c); const meu = () => canais.get(k) === c;
    c.on('broadcast', { event: 'm' }, q => { if (meu()) chegou(k, q && q.payload); }); c.subscribe(st => { if (!meu() || st !== 'SUBSCRIBED') return; if (chamada && chamada.k === k) chamar(); else if (o.tela() || !saudou.has(k)) perguntar(k); });
  }
  /* 'oi' pede resposta. A primeira vez que o jogo abre ele também avisa que cheguei */
  function perguntar(k) { if (mandar(k, 'oi')) { saudou.add(k); perguntei.set(k, Date.now()); } }
  /* a lista apareceu na tela: vê de novo quem está no jogo, sem repetir pergunta recente */
  function ver() { const a = Date.now(); for (const k of canais.keys()) if (a - (perguntei.get(k) || 0) > 10000) perguntar(k); }
  function fechar() { pronto = 0; if (!cli) return; for (const k of canais.keys()) if (online(k)) mandar(k, 'tchau'); const c = cli; cli = null; canais = new Map(); vivos = new Map(); setTimeout(() => c.removeAllChannels().catch(() => {}), 150); o.mudou(); }
  function mandar(k, t, x) {
    const c = canais.get(k), a = de(k); if (!c || !a || c.state !== 'joined' || !cli.realtime.isConnected()) return false;
    c.send({ type: 'broadcast', event: 'm', payload: { v: 1, de: eu, para: a.p, t, nome: o.nome(), ...x } }); return true;
  }
  function chegou(k, m) {
    if (document.hidden) return; const a = de(k); if (!a || !m || typeof m !== 'object' || m.v !== 1 || typeof m.de !== 'string' || !PES.test(m.de) || m.de === eu || m.para !== '' && m.para !== eu || typeof m.nome !== 'string' || !['oi', 'aqui', 'tchau', 'chama', 'nao', 'fim'].includes(m.t) || JSON.stringify(m).length > 500) return;
    if (a.p && a.p !== m.de) return; // o link foi parar em mais de uma pessoa: vale a primeira
    const n = nomeOk(m.nome); let novo = false; if (!a.p) { a.p = m.de; lista = lista.filter(x => x === a || x.p !== a.p); novo = true; } if (n && n !== a.n) { a.n = n; novo ||= null; } if (novo !== false) salvar(); if (novo) o.novo(a);
    const antes = online(k); if (m.t === 'tchau') vivos.delete(k); else vivos.set(k, Date.now());
    if (m.t === 'oi') { mandar(k, 'aqui'); if (chamada && chamada.k === k) chamar(); }
    if (m.t === 'chama' && rede.COD.test(m.cod) && o.vale(m.l, m.d)) o.chamou(a, { cod: m.cod, l: m.l, d: m.d });
    if (m.t === 'fim' && rede.COD.test(m.cod)) o.desistiu(m.cod);
    if (m.t === 'nao' && chamada && chamada.k === k && chamada.cod === m.cod) { chamada = null; o.recusou(a); }
    if (antes !== online(k) || novo !== false) o.mudou();
  }
  /* repete enquanto a sala espera: quem abrir o jogo no meio também recebe */
  function chamar() { const c = chamada; if (c.vezes++ >= VEZES) { chamada = null; o.recusou(de(c.k), true); return; } c.t = Date.now(); mandar(chamada.k, 'chama', { cod: chamada.cod, l: chamada.l, d: chamada.d }); }
  function bater() {
    const a = Date.now(); if (document.hidden) { sumiu ||= a; if (a - sumiu > 15000) fechar(); return; } sumiu = 0;
    if (!lista.length || !o.pode()) { fechar(); if (!lista.length) { clearInterval(batendo); batendo = 0; } return; }
    pronto ||= a; if (!cli && a - pronto < 1500 && !o.tela()) return; /* passagem rápida pelo menu, entre duas corridas, não liga nada */ abrir(); let foi = false;
    for (const [k, t] of vivos) if (a - t >= VIVO || perguntei.get(k) > t && a - perguntei.get(k) > ESPERA) { vivos.delete(k); foi = true; }
    if (o.tela()) for (const k of canais.keys()) if (a - (perguntei.get(k) || 0) > PERGUNTA) perguntar(k); if (chamada && a - chamada.t > CHAMA) chamar(); if (foi) o.mudou();
  }
  function vigiar() { if (lista.length && !batendo) { batendo = setInterval(bater, 1000); bater(); } }
  document.addEventListener('visibilitychange', () => { if (!batendo) return; if (document.hidden) { sumiu = Date.now(); for (const k of [...vivos.keys()]) { mandar(k, 'tchau'); vivos.delete(k); } return; } if (sumiu && Date.now() - sumiu > 5000) fechar(); /* o celular pode ter matado a conexão sem avisar */ sumiu = 0; bater(); if (o.tela()) ver(); });
  addEventListener('pagehide', () => { for (const k of canais.keys()) if (online(k)) mandar(k, 'tchau'); });

  /* ---------- lista ---------- */
  /* devolve '' quando deu certo ou o motivo de não ter dado */
  function guarda(a) {
    if (a.p === eu) return 'Este convite é seu. Mande para o seu amigo.'; const velha = de(a.k); if (velha) { if (!velha.p && a.p) velha.p = a.p; return ''; }
    const l = lista.filter(x => !a.p || x.p !== a.p); if (l.length >= MAX) return `A lista tem lugar para ${MAX} amigos. Tire um para pôr outro.`;
    for (const x of lista) if (!l.includes(x)) soltar(x.k); lista = [...l, { k: a.k, p: a.p || '', n: nomeOk(a.n) }]; const ok = salvar(); entrar(a.k); vigiar(); o.mudou(); return ok ? '' : 'O navegador bloqueou o armazenamento. O amigo só fica até fechar o jogo.';
  }
  function soltar(k) { const c = canais.get(k); if (online(k)) mandar(k, 'tchau'); canais.delete(k); vivos.delete(k); if (chamada && chamada.k === k) chamada = null; if (c) { const q = cli; setTimeout(() => { if (q) q.removeChannel(c).catch(() => {}); }, 150); } }
  function tira(k) { soltar(k); lista = lista.filter(a => a.k !== k); salvar(); o.mudou(); }
  return {
    eu, PES, LACO, le, grava, vigiar, guarda, tira, laco: () => rede.sorteia(24, abc), get lista() { return lista.map(a => ({ ...a, on: !!a.p && online(a.k) })); }, tem: p => !!p && lista.some(a => a.p === p), online, get ligado() { return !!cli; }, get chamada() { return chamada; },
    ver, chamar(k, q) { chamada = { k, ...q, t: 0, vezes: 0 }; chamar(); }, parar() { if (!chamada) return; mandar(chamada.k, 'fim', { cod: chamada.cod }); chamada = null; }, negar(k, cod) { mandar(k, 'nao', { cod }); },
  };
};
