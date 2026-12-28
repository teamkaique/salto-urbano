/* Ranking online: a aba "Todos" da tela de Ranking. Só aparece com LIGADO = true, depois de rodar supabase/ranking.sql no projeto do jogo.
   Gasta pouco de propósito: lê uma lista só quando a pessoa olha para ela (e guarda por 5 minutos), e manda só recorde novo, de uma vez, sem abrir conexão.
   Nada sai do aparelho antes de a pessoa escolher aparecer. Fica em save.rk: id (número secreto, que prova que o registro é dela), on (quer aparecer),
   ap (apelido que o servidor já tem) e ok (pontos já enviados de cada fase). O que falta enviar é a diferença entre save.rank e ok: por isso não há fila para se perder. */
window.Ranking = function (g) {
  const LIGADO = true;
  /* a mesma chave publicável de rede.js: ela pode aparecer aqui, a secreta nunca */
  const CONF = { url: 'https://tansaslfxbigmdesbscc.supabase.co', chave: 'sb_publishable_2080Us9l0Ffgeb7YfyMD0A_e-xKm1E2' };
  const teste = location.hostname === 'localhost' && window.__ranking || null, conf = teste || CONF, ligado = LIGADO && location.hostname !== 'localhost' || !!teste; /* teste nunca fala com o banco de verdade */
  const { LEVELS, DIF, escapa, tempo } = g, DS = ['facil', 'normal', 'dificil'], GUARDA = 5 * 60e3, ESPERA = teste && teste.espera || 12e3, NOME = /^[A-Za-z0-9ÀÁÂÃÄÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜàáâãäçèéêëìíîïñòóôõöùúûü _.-]{2,14}$/;
  const $ = id => document.getElementById(id), limpa = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim(), meu = () => g.save.rk || {};
  const lido = new Map(), conta = { ler: 0, enviar: 0, sair: 0 }; let quadro = null, msg = '', modo = '', mandando = null, depois = 0, falhas = 0, tela = '', vez = 0;

  /* erro.rede: o pedido não chegou lá ou a resposta não chegou aqui */
  async function chama(f, corpo) {
    conta[f]++; const c = new AbortController(), t = setTimeout(() => c.abort(), ESPERA); let r;
    try { r = await fetch(conf.url + '/rest/v1/rpc/ranking_' + f, { method: 'POST', signal: c.signal, headers: { apikey: conf.chave, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }); if (!r.ok) throw new Error('ranking: resposta ' + r.status); return await r.json(); }
    catch (e) { if (!r) e.rede = true; throw e; } finally { clearTimeout(t); }
  }

  /* ---------- enviar ---------- */
  function falta() {
    const s = g.save, ok = meu().ok || {}, l = []; for (const [ch, v] of Object.entries(s.rank)) { const m = /^(\d+)_(\w+)$/.exec(ch), b = v[0]; if (!m || !b || +m[1] >= LEVELS.length || !DS.includes(m[2]) || !(b.s > (ok[ch] || 0)) || !(b.t > 0)) continue; l.push({ ch, f: +m[1] + 1, d: DS.indexOf(m[2]), s: Math.round(b.s), t: Math.round(b.t * 100), c: b.c | 0 }); }
    return l.slice(0, 60);
  }
  const TEXTO = { nome: 'Esse apelido não pode ser usado. Escolha outro.', calma: 'Muitos envios em pouco tempo. Tente de novo mais tarde.', cheio: 'O ranking está cheio agora. Tente de novo mais tarde.' };
  /* devolve '' quando deu certo, ou o motivo */
  function envia() { return mandando ||= vai().finally(() => { mandando = null; }); }
  async function vai() {
    const l = falta(), k = meu(), nome = g.save.apelido; let r; try { r = await chama('enviar', { p_id: k.id, p_nome: nome, p_lista: l.map(({ ch, ...q }) => q) }); } catch (e) { falhas++; depois = Date.now() + Math.min(30, 2 ** (falhas - 1)) * 60e3; return e.rede ? 'rede' : 'erro'; }
    if (!r || !r.ok) { const e = r && r.erro || 'erro'; depois = Date.now() + 20 * 60e3; if (e === 'nome') { k.on = 0; delete k.ap; g.persist(); } return e; }
    falhas = 0; depois = 0; k.ap = nome; for (const q of l) { k.ok[q.ch] = q.s; lido.delete(q.f - 1 + '_' + DS[q.d]); } g.persist(); return '';
  }
  /* chamada depois de cada corrida, ao abrir o jogo, ao voltar a internet e ao abrir a aba: só faz pedido se houver recorde novo */
  async function tenta(ja) {
    const k = meu(); if (!ligado || !k.on || !k.id || !g.save.apelido || mandando || !ja && Date.now() < depois || navigator.onLine === false || !falta().length && k.ap === g.save.apelido) return;
    const e = await envia(); if (e === 'nome') msg = TEXTO.nome; pinta();
  }

  /* ---------- ler ---------- */
  function busca(i, d) {
    const ch = i + '_' + d, q = lido.get(ch); if (q && (!q.v || Date.now() - q.em < GUARDA)) return q;
    const n = { em: Date.now(), v: null, erro: '' }, eu = ++vez; lido.set(ch, n);
    /* passar depressa pelas fases não faz um pedido para cada uma */
    setTimeout(async () => {
      if (eu !== vez) { if (lido.get(ch) === n) lido.delete(ch); pinta(); return; } if (mandando) await mandando; const k = meu();
      try { n.v = await chama('ler', { p_fase: i + 1, p_dif: DS.indexOf(d), p_id: k.on && k.id || null }); if (!n.v || !Array.isArray(n.v.l)) throw new Error('ranking: resposta estranha'); n.em = Date.now(); } catch (e) { n.v = null; n.erro = e.rede ? 'rede' : 'erro'; } pinta();
    }, 260); return n;
  }
  function lista(i, d) {
    const q = busca(i, d), k = meu(), b = (g.save.rank[i + '_' + d] || [])[0];
    if (q.erro) return `<p class="sub">${q.erro === 'rede' ? 'Sem internet. O ranking de todos precisa de conexão.' : 'O ranking não respondeu. Tente de novo daqui a pouco.'}</p><p><button class="btn" data-rk="denovo">Tentar de novo</button></p>`;
    if (!q.v) return '<p class="sub">Buscando os melhores…</p>';
    const { l, t, eu } = q.v, linha = (p, n, s, c, e) => `<tr class="${e ? 'eu' : ''}"><td>${p}º</td><td>${escapa(n)}</td><td>${+s | 0}</td><td>${tempo((+c || 0) / 100)}</td></tr>`, longe = eu && eu[0] > l.length;
    if (!l.length) return `<p class="sub">Ninguém nesta lista ainda. ${b && k.on ? 'Seu recorde entra assim que for enviado.' : 'O primeiro lugar está livre!'}</p>`;
    return `<table class="rk"><tr><th>Posição</th><th>Nome</th><th>Pontos</th><th>Tempo</th></tr>${l.map((x, n) => linha(n + 1, x[0], x[1], x[2], eu && eu[0] === n + 1)).join('')}${longe ? linha(eu[0], eu[4], eu[1], eu[2], true) : ''}</table><p class="sub">${t >= 1000 ? 'Mais de mil jogadores nesta lista' : t === 1 ? '1 jogador nesta lista' : t + ' jogadores nesta lista'}${eu ? '' : !k.on ? '. Entre no ranking para ver o seu lugar' : !b ? `. Termine esta fase no ${DIF[d].n} para entrar` : falta().length ? '. Seu recorde ainda vai ser enviado' : '. Seu recorde ficou fora dos primeiros mil'}.</p>`;
  }

  /* ---------- aparecer, trocar o apelido e sair ---------- */
  const campo = (b, t) => `<input id="rkAp" maxlength="14" placeholder="Seu apelido" aria-label="Seu apelido" autocomplete="off" value="${escapa(limpa(g.save.apelido).slice(0, 14))}"><button class="btn" data-rk="${b}">${t}</button>`;
  const nota = '<small style="font-size:17px;opacity:1">';
  function cartao() {
    const k = meu(), n = escapa(g.save.apelido || ''); if (!k.on) return campo('entrar', 'Entrar no ranking') + nota + 'Seu apelido, seus pontos e seus tempos ficam à vista de todos. Você pode sair quando quiser.</small>';
    if (modo === 'troca') return campo('salvar', 'Salvar') + '<button class="btn alt" data-rk="nada">Cancelar</button>';
    if (modo === 'sair') return nota + 'Apagar seu apelido e seus recordes do ranking? Os recordes deste aparelho continuam.</small><button class="btn" data-rk="apagar">Apagar</button><button class="btn alt" data-rk="nada">Voltar</button>';
    return `${nota}Você aparece como <b>${n}</b>. Recorde novo entra sozinho.</small><button class="btn alt" data-rk="trocar">Trocar apelido</button><button class="btn alt" data-rk="sair">Sair do ranking</button>`;
  }
  /* o cartão só é refeito quando muda de estado, para não apagar o que a pessoa está escrevendo */
  function mostra(vendo) {
    if (!quadro) { if (!vendo) return; quadro = document.createElement('div'); quadro.id = 'rkTd'; quadro.className = 'cp'; quadro.innerHTML = '<div class="cp" style="flex-basis:100%;margin:0"></div><small role="status" style="font-size:17px;min-height:22px;opacity:1"></small>'; $('rkNet').before(quadro); $('rank').addEventListener('click', clica); quadro.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rkAp') { e.preventDefault(); const b = quadro.querySelector('.btn'); if (b) b.click(); } }); }
    quadro.hidden = !vendo; if (!vendo) { tela = msg = modo = ''; return; } const c = cartao(); if (c !== tela) { tela = c; quadro.firstChild.innerHTML = c; } quadro.lastChild.textContent = msg;
  }
  const pinta = () => { if ($('rank').classList.contains('on')) g.pinta(); };
  async function clica(e) {
    const b = e.target.closest('[data-rk]'); if (!b) return; const a = b.dataset.rk, s = g.save;
    if (a === 'denovo') { for (const [c, q] of lido) if (q.erro) lido.delete(c); tenta(true); pinta(); return; }
    if (a === 'trocar' || a === 'sair' || a === 'nada') { modo = a === 'trocar' ? 'troca' : a === 'sair' ? 'sair' : ''; msg = ''; pinta(); if (modo === 'troca') $('rkAp').focus(); return; }
    if (a === 'apagar') {
      msg = 'Apagando…'; b.disabled = true; pinta(); if (mandando) await mandando; let r = null; try { r = await chama('sair', { p_id: meu().id }); } catch (x) {}
      if (r && r.ok) { s.rk = { id: meu().id, on: 0, ok: {} }; lido.clear(); g.persist(); modo = ''; msg = 'Pronto. Seu nome saiu do ranking.'; } else msg = 'Não deu para apagar agora: seu nome continua no ranking. Confira a internet e tente de novo.'; tela = ''; pinta(); return;
    }
    const n = limpa($('rkAp').value); if (!NOME.test(n) || !/[^\W_]|[À-ü]/.test(n)) { msg = 'Use de 2 a 14 letras, números, espaço, ponto ou traço.'; pinta(); return; }
    const antes = s.apelido, novo = !meu().on; if (novo) s.rk = { id: meu().id || Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join(''), on: 1, ok: {} }; s.apelido = n; msg = 'Enviando…'; b.disabled = true; quadro.lastChild.textContent = msg; if (mandando) await mandando;
    const r = await envia(); tela = ''; if (!r) { modo = ''; lido.clear(); msg = novo ? 'Pronto! Seus recordes estão no ranking.' : 'Apelido trocado.'; }
    else if (r === 'rede') { modo = ''; msg = novo ? 'Sem internet agora. Seus recordes entram quando a conexão voltar.' : 'Sem internet agora. O apelido troca quando a conexão voltar.'; }
    else { msg = TEXTO[r] || 'O ranking não respondeu. Tente de novo daqui a pouco.'; if (novo) g.save.rk.on = 0; else { s.apelido = antes; if (r === 'nome') { g.save.rk.on = 1; g.save.rk.ap = antes; } } }
    g.persist(); pinta(); if (r && r !== 'rede' && $('rkAp')) $('rkAp').value = n;
  }

  if (ligado) { addEventListener('online', () => { falhas = depois = 0; for (const [c, q] of lido) if (q.erro) lido.delete(c); tenta(); pinta(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) tenta(); }); setTimeout(tenta, teste && teste.inicio || 8000); }
  const r = { ligado, conta, lista, mostra, tenta, falta, CONF }; if (teste) window.__rk = r; return r;
};
