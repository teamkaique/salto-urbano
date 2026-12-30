/* Progresso na nuvem: as mesmas moedas, compras e fases no Safari, no ícone da tela de início e em outro celular.
   Sem senha nem cadastro: o aparelho sorteia um código, e quem tem o código usa o progresso. O banco e as regras dele estão em supabase/progresso.sql.
   LIGADA só vira true depois que esse arquivo tiver rodado no Supabase do jogo. Com false nada aparece na tela e nenhum pedido sai.

   A conta é sempre de três vias: o que estava na última sincronização (base), o que está neste aparelho e o que está na nuvem. Moedas somam só a diferença desde a base;
   estrelas, níveis e recordes ficam com o melhor. Cada gravação leva a versão que o aparelho conhecia e um número de pedido: versão velha volta para juntar de novo, e pedido
   repetido não conta duas vezes. */
window.Nuvem = function (g) {
  const LIGADA = true;
  const teste = location.hostname === 'localhost', on = teste && window.__nuvem !== undefined ? !!window.__nuvem : LIGADA; if (!on) return null;
  const CHAVE = 'saltoUrbano_nuvem', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MAX = 30000, T = teste && window.__nuvemT || { junta: 15000, folga: 45000, parado: 300000, espera: 12000, erro: 30000 };
  const SOBE = ['grana', 'unlocked', 'best', 'rank', 'estrelas', 'feito', 'fichas', 'fxG', 'est', 'conq', 'pres', 'tem', 'hab', 'ac', 'av', 'dia', 'treino', 'hist', 'fam'], GOSTO = ['pessoa', 'traje', 'rastro', 'apelido', 'eqp', 'habOff', 'rk' /* o mesmo jogador no ranking, e não um nome repetido por aparelho */], TUDO = [...SOBE, ...GOSTO];
  const { prog } = g, $ = id => document.getElementById(id), mapa = v => !!v && typeof v === 'object' && !Array.isArray(v), clone = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
  const sorteia = (n, abc) => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => abc[x % abc.length]).join('');
  /* mesma ordem de chaves e duas casas depois da vírgula: o banco devolve as chaves em outra ordem, e isso não pode parecer mudança */
  const canon = v => Array.isArray(v) ? v.map(canon) : mapa(v) ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, canon(v[k])])) : typeof v === 'number' ? Math.round(v * 100) / 100 : v, igual = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

  /* ---------- código: 11 letras sorteadas e a última confere as outras, para erro de digitação nem sair do aparelho ---------- */
  const confere = c => { let h = 7; for (const l of c) h = (h * 33 + ABC.indexOf(l) + 1) % 1000003; return ABC[h % 31]; }, novoCodigo = () => { const c = sorteia(11, ABC); return c + confere(c); };
  const limpa = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), vale = c => /^[A-HJKMNP-Z2-9]{12}$/.test(c) && confere(c.slice(0, 11)) === c[11], mostra = c => c.replace(/(.{4})(?=.)/g, '$1-');

  /* ---------- o que este aparelho sabe da nuvem: código, versão, base e o pedido que ainda não teve resposta ---------- */
  function le() { try { const e = JSON.parse(localStorage.getItem(CHAVE) || 'null'); return e && vale(e.cod) && Number.isInteger(e.n) ? e : null; } catch (e) { return null; } }
  function guarda(e) { try { localStorage.setItem(CHAVE, JSON.stringify(e)); return true; } catch (x) { return false; } }
  /* o que sobe. base: nela pode haver coisa que este jogo não conhece (fase de uma versão mais nova); fica junto, para não ser apagada da nuvem */
  function pacote(s, base) {
    const o = { v: prog.VERSAO, hotel: 1 }; for (const k of TUDO) if (s[k] !== undefined) o[k] = clone(s[k]); if (mapa(base)) for (const k of SOBE) completa(o, base, k);
    for (let q = 5; q >= 1; q -= 2) { if (q < 5) for (const k in o.rank) o.rank[k] = o.rank[k].slice(0, q); const c = canon(o); if (q === 1 || JSON.stringify(c).length <= MAX) return c; }
  }
  function completa(o, v, k) { if (v[k] === undefined) return; if (o[k] === undefined) o[k] = clone(v[k]); else if (mapa(o[k]) && mapa(v[k])) for (const q in v[k]) completa(o[k], v[k], q); }

  /* ---------- pedidos ---------- */
  async function chamar(fn, corpo, keepalive) {
    const { url, chave } = g.conf(), c = new AbortController(), t = setTimeout(() => c.abort(), T.espera);
    try { const r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: chave, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: c.signal, keepalive: !!keepalive }); if (!r.ok) throw new Error('nuvem ' + r.status); return await r.json(); } finally { clearTimeout(t); }
  }
  let indo = null, relogio = 0, ultima = 0, falhas = 0, ate = 0, dentro = false, sumiu = 0, aviso = '', etapa = '', achado = null, leu = 0, aguarda = false;
  const erroDe = r => ({ freio: 'Muitas tentativas hoje. Amanhã volta ao normal.', tamanho: 'O progresso ficou grande demais para enviar.', codigo: 'Esse código não é válido.', nao_existe: 'Nenhum progresso com esse código.' })[r] || 'A nuvem não respondeu direito. Tento de novo depois.';

  /* uma troca por vez, também entre abas. ler: pergunta mesmo sem nada novo para mandar */
  function troca(ler) {
    if (indo) return indo; const faz = () => roda(ler, false).then(() => { falhas = 0; }, e => { falhas++; ate = Date.now() + Math.min(1800000, T.erro * 2 ** (falhas - 1)); aviso = navigator.onLine === false || e.name === 'TypeError' || e.name === 'AbortError' ? 'Sem conexão. O jogo guarda aqui e envia depois.' : 'A nuvem não respondeu. Tento de novo depois.'; });
    indo = (navigator.locks ? navigator.locks.request(CHAVE, { ifAvailable: true }, l => l ? faz() : null) : faz()).catch(() => {}).then(() => { indo = null; ultima = Date.now(); desenha(); }); return indo;
  }
  const quieto = f => { dentro = true; try { return f(); } finally { dentro = false; } };
  /* há o que juntar, mas a pessoa está numa corrida ou na tela de fim: espera o menu, sem pedir de novo */
  const depois = () => { aguarda = true; if (!relogio) relogio = setTimeout(vence, T.junta); };
  async function roda(ler, saindo) {
    aguarda = false;
    for (let i = 0; i < 6; i++) {
      quieto(g.grava); const E = le(); if (!E || E.off) return; const o = pacote(g.save(), E.base); let r;
      if (!E.pend && (E.refaz || !igual(o, E.base))) { E.pend = { id: sorteia(10, 'abcdefghijkmnpqrstuvwxyz23456789'), d: o }; if (!guarda(E)) { aviso = 'O navegador está sem espaço para sincronizar.'; return; } }
      const mandei = E.pend; if (!mandei && !ler) return; if (mandei) r = await chamar('progresso_guardar', { p_cod: E.cod, p_n: E.n, p_id: mandei.id, p_d: mandei.d }, saindo); else { leu = Date.now(); r = await chamar('progresso_ler', { p_cod: E.cod, p_n: E.n }); }
      ler = false; const F = le(); if (!F || F.off || F.cod !== E.cod || F.n !== E.n || (F.pend || {}).id !== (mandei || {}).id) return; /* mudou enquanto a resposta vinha: outra aba cuidou */ aviso = '';
      if (r.ok) {
        if (mandei) { F.base = mandei.d; F.n = E.n + 1; F.pend = null; delete F.refaz; } F.em = Date.now(); if (r.d === undefined) { F.n = r.n; if (!guarda(F)) return; if (saindo || !mandei) return; continue; }
        if (!g.parado()) { guarda(F); depois(); return; } if (!une3(F, F.base, r.d, r.n)) return; continue;
      }
      if (r.erro === 'versao') { if (!g.parado()) { depois(); return; } if (!une3(F, F.base, r.d, r.n)) return; continue; }
      if (r.erro === 'nao_existe') { F.refaz = 1; if (!guarda(F)) return; continue; } /* parado há muito tempo, saiu na faxina: volta com o que está aqui */
      aviso = erroDe(r.erro); if (r.erro !== 'freio') ate = Date.now() + 3600000; else ate = Date.now() + 1800000; return;
    }
  }
  /* só troca o que mudou de fato: tempo arredondado que veio da nuvem não apaga o tempo exato deste aparelho */
  function poe(a, n) { for (const k of Object.keys(a)) if (n[k] === undefined) delete a[k]; for (const k of Object.keys(n)) if (mapa(a[k]) && mapa(n[k])) poe(a[k], n[k]); else if (!igual(a[k], n[k])) a[k] = clone(n[k]); }
  /* junta base, aparelho e nuvem, e grava as duas pontas na mesma tacada */
  function une3(F, base, t, n) {
    if (!mapa(t) || (t.v || 0) > prog.VERSAO) { aviso = 'Há uma versão nova do jogo no outro aparelho. Feche e abra o jogo aqui para atualizar.'; ate = Date.now() + 3600000; return false; }
    if ((t.v || 0) < prog.VERSAO) t = pacote(prog.validar(clone(t))); t = canon(t); const v = canon(base || {}), o = pacote(g.save(), base), r = prog.junta(v, o, t); if (r.grana !== undefined) r.grana = Math.max(0, r.grana - repetidos(v, o, t) - prog.devolvidoDuasVezes(v, o, t)); return fecha(F, r, o, t, n);
  }
  /* o mesmo código de presente usado nos dois lados vale uma vez */
  function repetidos(v, o, t) { let q = 0; for (const h in o.pres || {}) if ((t.pres || {})[h] && !(v.pres || {})[h]) q += g.presentes[h] || 0; return q; }
  function fecha(F, r, o, t, n) {
    const antes = localStorage.getItem(CHAVE); r.grana = Math.min(1e6, r.grana || 0); prog.devolve(r); r = canon(r); F.base = t; F.n = n; F.pend = null; F.em = Date.now(); if (!guarda(F)) { aviso = 'O navegador está sem espaço para sincronizar.'; return false; }
    const s = g.save(), cara = s.traje + s.pessoa, novo = prog.validar({ ...clone(s), ...clone(r) }); let mudou = false; for (const k of TUDO) if (!igual(r[k], o[k])) { mudou = true; if (mapa(s[k]) && mapa(novo[k])) poe(s[k], novo[k]); else s[k] = novo[k]; }
    if (mudou && !quieto(() => g.aplicou(cara !== s.traje + s.pessoa))) { try { antes === null ? localStorage.removeItem(CHAVE) : localStorage.setItem(CHAVE, antes); } catch (e) {} return false; } return true;
  }

  /* ---------- entrar com o código num aparelho que já tem progresso ----------
     Progressos diferentes: as moedas se somam, uma vez só. O mesmo progresso copiado (já esteve no mesmo código, ou veio por "Copiar meu progresso"): somar criaria moeda do nada, então fica o maior saldo.
     fam é a marca de cada progresso: ao juntar, as marcas se juntam também, e por elas se reconhece o que já foi somado */
  function mesmo(o, t) {
    if (Object.keys(o.fam || {}).some(k => (t.fam || {})[k])) return true; const cor = (a, b) => a.t > 0 && a.t === b.t && a.s === b.s;
    for (const k in o.rank || {}) if (((t.rank || {})[k] || []).some(b => o.rank[k].some(a => cor(a, b)))) return true; for (const k in o.best || {}) { const a = o.best[k], b = (t.best || {})[k]; if (b && a.time > 0 && a.time === b.time && a.score === b.score) return true; } return false;
  }
  function une2(o, t) {
    t = prog.comDevolucao(clone(t)); /* a nuvem pode ter sido gravada antes de um acessório sair da loja */
    const r = prog.junta({}, o, t, '', false), irmao = mesmo(o, t), dois = (a, b) => irmao ? Math.max(a || 0, b || 0) : (a || 0) + (b || 0); r.grana = Math.min(1e6, irmao ? dois(o.grana, t.grana) : Math.max(o.grana || 0, t.grana || 0, dois(o.grana, t.grana) - repetidos({}, o, t)));
    for (const k of ['mortal', 'barreira', 'fantasma', 'dias', 'km']) (r.est ||= {})[k] = dois((o.est || {})[k], (t.est || {})[k]); const tem = { a: 0, l: 0, r: 0 }; for (const f in r.fichas || {}) for (const n in r.fichas[f]) { const c = g.AC.corFicha(f, n); if (c) tem[c]++; }
    r.fxG = {}; for (const c in tem) r.fxG[c] = Math.min(tem[c], dois((o.fxG || {})[c], (t.fxG || {})[c])); for (const k of GOSTO) if (t[k] !== undefined) r[k] = clone(t[k]); return { r: canon(r), irmao };
  }
  const fases = s => Object.keys(s.feito || {}).filter(k => Object.keys(s.feito[k]).length).length;
  async function procura(texto) {
    const c = limpa(texto); if (!vale(c)) { aviso = c.length === 12 ? 'Há uma letra errada nesse código. Confira.' : 'O código tem 12 letras e números.'; desenha(); return; }
    const E = le(); if (E && E.cod === c) { delete E.off; guarda(E); etapa = ''; aviso = ''; desenha(); return troca(true); } /* já esteve nele: continua de onde parou, sem somar de novo */
    aviso = 'Procurando…'; desenha(); let r; try { r = await chamar('progresso_ler', { p_cod: c, p_n: 0 }); } catch (e) { aviso = 'Sem conexão. Tente de novo.'; desenha(); return; }
    if (!r.ok || !mapa(r.d)) { aviso = erroDe(r.erro); desenha(); return; } if ((r.d.v || 0) > prog.VERSAO) { aviso = 'O outro aparelho tem uma versão mais nova do jogo. Feche e abra o jogo aqui antes de entrar.'; desenha(); return; }
    achado = { cod: c, t: canon((r.d.v || 0) < prog.VERSAO ? pacote(prog.validar(clone(r.d))) : r.d), n: r.n }; aviso = ''; etapa = 'junta'; desenha();
  }
  function juntar() { if (!achado || !g.parado()) return; marca(); quieto(g.grava); const { cod, t, n } = achado, o = pacote(g.save()), { r } = une2(o, t); if (!fecha({ cod }, r, o, t, n)) { desenha(); return; } achado = null; etapa = ''; g.som.compra(); desenha(); return troca(false); }
  function marca() { const s = g.save(); if (!Object.keys(s.fam || {}).length) { s.fam = { [sorteia(8, 'abcdefghijkmnpqrstuvwxyz23456789')]: 1 }; quieto(g.grava); } }
  function ativar() { marca(); const E = le(); if (E) { delete E.off; guarda(E); } else if (!guarda({ cod: novoCodigo(), n: 0, base: null, pend: null, em: 0 })) { aviso = 'O navegador está sem espaço para sincronizar.'; desenha(); return; } etapa = ''; aviso = ''; g.som.compra(); desenha(); return troca(true); }
  function desligar() { const E = le(); if (E) { E.off = 1; guarda(E); } etapa = ''; aviso = ''; desenha(); }

  /* ---------- tela ---------- */
  const caixa = $('nuvB'); caixa.hidden = false; const quando = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'agora há pouco' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : `há ${Math.floor(m / 1440)} ${m < 2880 ? 'dia' : 'dias'}`; }, num = v => Math.round(v || 0).toLocaleString('pt-BR');
  function desenha() {
    const E = le(), foco = document.activeElement && document.activeElement.id === 'nvCod', campo = $('nvCod') ? $('nvCod').value : ''; let h; const m = `<p id="nvM" role="status">${aviso}</p>`;
    if (etapa === 'junta' && achado) { const o = pacote(g.save()), { r, irmao } = une2(o, achado.t), p = (a, b) => `${b} ${b === 1 ? a : a + 's'}`; h = `<p>Na nuvem: <b>${num(achado.t.grana)} moedas</b> e ${p('fase', fases(achado.t))}.<br>Neste aparelho: <b>${num(o.grana)} moedas</b> e ${p('fase', fases(o))}.</p><p>${irmao ? `É o mesmo progresso, então fica o maior saldo: <b>${num(r.grana)} moedas</b>.` : `Juntando, você fica com <b>${num(r.grana)} moedas</b> nos dois. As moedas daqui entram uma vez só.`} Compras, fases e recordes: vale o melhor de cada.</p><button class="btn" data-n="sim">Juntar</button><button class="btn alt" data-n="nao">Cancelar</button>${m}`; }
    else if (E && !E.off) h = `<p>Digite este código no outro aparelho, em Mais. Quem tem o código usa o seu progresso: guarde como senha.</p><output id="nvC">${mostra(E.cod)}</output><button class="btn" data-n="copia">Copiar código</button><button class="btn alt" data-n="off">Desligar aqui</button><p class="nvS">${indo ? 'Sincronizando…' : E.em ? `Sincronizado ${quando(E.em)}${E.pend ? '. Falta enviar o que mudou depois.' : '.'}` : 'Ainda não enviado.'}</p>${m}`;
    else if (etapa === 'codigo') h = `<input id="nvCod" maxlength="20" placeholder="ABCD-EFGH-JKMN" aria-label="Código do outro aparelho" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn" data-n="entra">Entrar</button><button class="btn alt" data-n="nao">Voltar</button>${m}`;
    else h = `<p>As mesmas moedas, compras e fases no navegador, no ícone da tela de início e em outro celular.</p><button class="btn" data-n="liga">${E ? 'Ligar de novo' : 'Ativar'}</button><button class="btn alt" data-n="tenho">Já tenho um código</button>${m}`;
    const x = `<h3>Progresso na nuvem</h3><div class="cp">${h}</div>`; if (caixa.dataset.h === x) return; caixa.dataset.h = x; caixa.innerHTML = x; if ($('nvCod') && campo) $('nvCod').value = campo; if (foco && $('nvCod')) $('nvCod').focus();
  }
  caixa.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; g.som.audio(); const q = b.dataset.n; if (q === 'liga') ativar(); else if (q === 'tenho') { etapa = 'codigo'; aviso = ''; desenha(); $('nvCod').focus(); } else if (q === 'entra') procura($('nvCod').value); else if (q === 'nao') { etapa = etapa === 'junta' ? 'codigo' : ''; achado = null; aviso = ''; desenha(); } else if (q === 'sim') juntar(); else if (q === 'off') desligar();
    else if (q === 'copia') { const c = mostra(le().cod); try { await navigator.clipboard.writeText(c); aviso = 'Código copiado.'; } catch (x) { aviso = 'Segure o código para copiar.'; } desenha(); }
  });
  caixa.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nvCod') procura(e.target.value); });

  /* ---------- quando conversa com a nuvem: ao abrir, ao voltar depois de um tempo parado, um pouco depois de algo mudar e ao sair. Nunca correndo, nunca de tempo em tempo ---------- */
  const ligado = () => { const E = le(); return !!E && !E.off; };
  function mexeu() { if (dentro || relogio || !ligado()) return; relogio = setTimeout(vence, Math.max(T.junta, ultima + T.folga - Date.now(), ate - Date.now())); }
  function vence() { relogio = 0; if (document.hidden) return; if (g.correndo() || aguarda && !g.parado()) { relogio = setTimeout(vence, T.junta); return; } /* só espera a corrida acabar, sem pedido nenhum */ troca(false); }
  function voltou() { desenha(); if (ligado() && Date.now() >= ate && Date.now() - Math.max(leu, sumiu) >= T.parado) troca(true); }
  /* saindo: o navegador deixa este último pedido terminar sozinho. Se já houver um no ar, o que faltar vai na próxima vez */
  function saiu() { sumiu = Date.now(); if (!indo && ligado() && Date.now() >= ate) { clearTimeout(relogio); relogio = 0; indo = roda(false, true).catch(() => {}).then(() => { indo = null; ultima = Date.now(); }); } }
  addEventListener('visibilitychange', () => { if (document.hidden) saiu(); else voltou(); }); addEventListener('pagehide', saiu); addEventListener('online', () => { ate = 0; falhas = 0; if (ligado() && le().pend) mexeu(); });
  const abre = setInterval(() => { if (!g.pronto()) return; clearInterval(abre); marca(); desenha(); if (ligado()) troca(true); }, 700); desenha();
  const eu = { mexeu, troca, le, pacote, une2, vale, novoCodigo, limpa, desenha, ativar, desligar, procura, juntar, get indo() { return indo; }, get aviso() { return aviso; } }; if (teste) window.__nuv = eu; return eu;
};
