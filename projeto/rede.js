/* Rede da corrida com amigo: um canal do Supabase Realtime por sala. Só liga quando alguém cria ou entra numa sala.
   Aqui ficam a conexão, o limite de envio e o relógio comum. As regras da corrida ficam em amigo.js. */
window.Rede = function () {
  /* só a chave publicável (sb_publishable_...) pode ficar aqui: o repositório é público */
  const CONF = { url: 'https://tansaslfxbigmdesbscc.supabase.co', chave: 'sb_publishable_2080Us9l0Ffgeb7YfyMD0A_e-xKm1E2' };
  const conf = () => location.hostname === 'localhost' && window.__rede || CONF; // os testes apontam para um servidor local
  const MAX = 5, TAM = 6000, ESPERA = 9000, ID = /^[a-z0-9]{12}$/;
  const sorteia = (n, abc) => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => abc[x % abc.length]).join('');
  const id = sorteia(12, 'abcdefghijkmnpqrstuvwxyz23456789'), codigo = () => sorteia(5, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), COD = /^[A-HJKMNP-Z2-9]{5}$/;
  let cli = null, canal = null, sala = '', ouve = null, vez = 0, n = 0, janela = [], foraDesde = 0, recebido = 0, vigia = 0;
  const conta = { env: 0, rec: 0, pico: 0, ruins: 0 };

  const ligado = () => !!canal && canal.state === 'joined' && cli.realtime.isConnected();
  function fecharCanal() { const c = cli; canal = null; cli = null; if (c) c.removeAllChannels().catch(() => {}); }
  /* abre o canal; a promessa só se cumpre quando o servidor confirma a entrada */
  function ligar() {
    const eu = ++vez; fecharCanal(); const { url, chave } = conf(); foraDesde = Date.now();
    return new Promise((ok, falha) => {
      if (!url || !chave || !window.supabase) { falha(new Error('sem configuração do Supabase')); return; }
      const t = setTimeout(() => falha(new Error('o Supabase não respondeu')), ESPERA);
      try {
        cli = window.supabase.createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, realtime: { heartbeatIntervalMs: 6000, reconnectAfterMs: k => [500, 1000, 2000, 4000][k - 1] || 5000 } });
        canal = cli.channel('corrida:' + sala, { config: { broadcast: { self: false, ack: false } } });
        canal.on('broadcast', { event: 'm' }, q => { if (eu === vez) chegou(q && q.payload); });
        canal.subscribe((st, erro) => { if (eu !== vez) return; if (st === 'SUBSCRIBED') { foraDesde = 0; clearTimeout(t); ok(); } else { foraDesde ||= Date.now(); if (st === 'CHANNEL_ERROR' && erro) falha(erro); } });
      } catch (e) { clearTimeout(t); falha(e); }
    });
  }
  async function abrir(cod, aoReceber) {
    fechar(); sala = cod; ouve = aoReceber; n = 0; recebido = Date.now();
    try { await ligar(); } catch (e) { fechar(); throw e; }
    vigia = setInterval(() => { if (sala && foraDesde && Date.now() - foraDesde > 7000) religar(); }, 1000);
  }
  /* a conexão morreu (tela bloqueada, troca de rede): começa outra, sem mexer no estado da corrida */
  function religar() { if (sala) ligar().catch(e => console.warn('corrida com amigo: tentando de novo,', e.message)); }
  function acordar() { if (sala && (!ligado() || Date.now() - recebido > 3000)) religar(); }
  function fechar() { vez++; sala = ''; ouve = null; clearInterval(vigia); foraDesde = 0; fecharCanal(); }

  /* nunca mais de 5 envios em qualquer intervalo de 1 segundo */
  function pode() { const a = performance.now(); janela = janela.filter(t => a - t < 1000); return ligado() && janela.length < MAX; }
  function enviar(m) {
    if (!pode()) return false; janela.push(performance.now()); conta.env++; conta.pico = Math.max(conta.pico, janela.length);
    canal.send({ type: 'broadcast', event: 'm', payload: { v: 1, de: id, n: ++n, ...m } }); return true;
  }
  function chegou(m) {
    if (!m || typeof m !== 'object' || m.v !== 1 || typeof m.de !== 'string' || !ID.test(m.de) || m.de === id || !Number.isSafeInteger(m.n) || m.n < 1 || JSON.stringify(m).length > TAM) { conta.ruins++; return; }
    conta.rec++; recebido = Date.now(); if (ouve) ouve(m);
  }
  /* guarda o resultado; a chave pública só consegue inserir */
  async function gravar(linha) {
    const { url, chave } = conf(), r = await fetch(url + '/rest/v1/corridas', { method: 'POST', headers: { apikey: chave, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(linha) });
    if (!r.ok) throw new Error('resultado não guardado: ' + r.status);
  }

  /* relógio: quatro horários por ida e volta (saiu, chegou lá, saiu de lá, voltou). Vale a medida com a volta mais curta */
  function Relogio() {
    let l = [], dif = 0, preso = false; const num = v => typeof v === 'number' && isFinite(v);
    return {
      get dif() { return dif; }, get n() { return l.length; }, get volta() { return l.length ? Math.min(...l.map(q => q[0])) : 0; },
      agora: () => Date.now() + dif, prende() { preso = true; }, solta() { preso = false; },
      mede(a, b, c, d = Date.now()) { if (preso || ![a, b, c].every(num) || a > d || d - a > 15000 || c < b || c - b > 15000) return; const v = d - a - (c - b); if (v < 0) return; l.push([v, (b - a + c - d) / 2]); if (l.length > 16) l.shift(); dif = l.reduce((m, q) => q[0] < m[0] ? q : m)[1]; },
    };
  }
  return { id, codigo, COD, conf, sorteia, abrir, fechar, acordar, religar, pode, enviar, gravar, Relogio, conta, get ligado() { return ligado(); }, get sala() { return sala; } };
};
