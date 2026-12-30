/* Tela inicial: barra de recursos, cartões, destaques, página de desafios e o palco do personagem.
   Aqui não há dado próprio: tudo sai do progresso salvo e dos sistemas que já existem (fases, desafio do dia, conquistas, loja, fichas). */
window.Inicio = function (g) {
  const $ = id => document.getElementById(id), { LEVELS, DIF, ROTAS, AC, MOD, som } = g, FASES = LEVELS.length, NOVA = LEVELS.findIndex(l => l.cross);
  const ki = n => `<svg class="ki" aria-hidden="true"><use href="#k-${n}"/></svg>`, num = v => Math.round(v).toLocaleString('pt-BR'), conta = o => Object.keys(o || {}).length;
  const capa = i => { const f = `capa_${i + 1}.webp`; return window.arquivo ? window.arquivo(f) : f; };

  /* ---------- números do jogador ---------- */
  function dados() {
    const s = g.save, por = {}; let pontos = 0, melhor = null, combo = (s.est || {}).combo || 0;
    for (const [k, b] of Object.entries(s.best)) { const f = +k.split('_')[0]; if (b.score) { por[f] = Math.max(por[f] || 0, b.score); if (!melhor || b.score > melhor.s) melhor = { s: b.score, f }; } combo = Math.max(combo, b.combo || 0); }
    for (const f in por) pontos += por[f];
    return { pontos, por, melhor, combo, km: (s.est || {}).km || 0, estrelas: Object.values(s.estrelas).reduce((a, b) => a + b, 0), feitas: LEVELS.filter((l, i) => conta(s.feito[i])).length };
  }
  /* o número sobe até o valor novo quando muda */
  const ja = {}; function sobe(id, v, f = num) { const e = $(id); if (!e) return; const de = ja[id]; ja[id] = v; e.dataset.v = v; if (de === undefined || de === v || matchMedia('(prefers-reduced-motion:reduce)').matches) { e.textContent = f(v); return; } const t0 = performance.now(), passo = t => { if (e.dataset.v !== String(v)) return; const k = Math.min(1, Math.max(0, (t - t0) / 600)); e.textContent = f(k < 1 ? de + (v - de) * (1 - (1 - k) ** 3) : v); if (k < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); }

  /* ---------- barra de cima ---------- */
  function topo() { const s = g.save, f = AC.saldoF(s); sobe('grana', s.grana); $('fxA').textContent = f.a; $('fxL').textContent = f.l; $('fxR').textContent = f.r; $('topE').textContent = `${dados().estrelas}/${FASES * 3}`; }

  /* ---------- cartões ---------- */
  function cartoes() {
    const d = dados(), c = g.parada(), i = c ? c.l : g.proxima(), tudo = d.feitas >= FASES;
    $('cartoes').innerHTML = `<div class="kc"><h3>Pontuação total</h3><div><b id="kP" style="font-weight:400"></b></div></div>
      <div class="kc"><h3>Estrelas</h3><div>${ki('estrela')}<span>${d.estrelas}</span><small>de ${FASES * 3}</small></div></div>
      <div class="kc"><h3>Campanha</h3><div><span>${d.feitas}</span><small>de ${FASES} fases</small></div><span class="bar" role="img" aria-label="${d.feitas} de ${FASES} fases completas"><u style="transform:scaleX(${d.feitas / FASES})"></u></span><p>${tudo ? 'Todas completas' : `Fase atual: ${i + 1}, ${LEVELS[i].name}`}</p></div>
      <div class="kc rec"><h3>Recordes</h3><dl><dt>Maior pontuação</dt><dd>${d.melhor ? num(d.melhor.s) : '0'}</dd><dt>Maior combo</dt><dd>${d.combo}</dd><dt>Distância</dt><dd>${d.km.toFixed(1).replace('.', ',')} km</dd></dl></div>`;
    sobe('kP', d.pontos);
  }

  /* ---------- destaques ---------- */
  const aberta = i => i < g.save.unlocked || LEVELS[i].livre, dia = () => MOD.diaDe(new Date());
  /* a fase mais nova fica em destaque até ser vencida; depois, uma fase aberta por dia */
  function emDestaque() { const s = g.save; if (NOVA >= 0 && !conta(s.feito[NOVA])) return { i: NOVA, tag: 'Novidade' }; const l = LEVELS.map((x, i) => i).filter(aberta); return { i: l[dia() * 7 % l.length], tag: 'Mapa do dia' }; }
  /* a conquista que falta com o maior avanço */
  function metas(n) { return MOD.CONQ.filter(c => !g.save.conq[c.id]).map(c => { const [v, m] = g.valorConq(c); return { c, v, m, k: Math.min(1, v / m) }; }).sort((a, b) => b.k - a.k).slice(0, n); }
  const premio = c => c.p ? `${c.p} moedas` : `roupa ${MOD.TRAJES.find(x => x[0] === c.traje)[1]}`, vale = v => String(v).replace('.', ',');
  let at = 0, tmp = 0, imgI = -1;
  function destaques() {
    const s = g.save, q = emDestaque(), l = LEVELS[q.i], b = Math.max(0, ...Object.keys(DIF).map(k => (s.best[`${q.i}_${k}`] || {}).score || 0)), d = g.desafio(), ok = s.dia.d === d.dia, m = metas(1)[0], f = AC.saldoF(s), tf = f.a + f.l + f.r;
    const h = [`<article class="sl mp"><img src="${capa(q.i)}" alt=""><em>${q.tag}</em><b>${l.name}</b><p>${l.hab}</p><p><i>${DIF[s.dif].n}</i> · ${b ? `Recorde <i>${num(b)}</i>` : 'Ainda sem recorde'}</p><button data-fase="${q.i}">Jogar</button></article>`,
      `<article class="sl dd">${ok ? '' : `<span class="gi">${ki('presente')}</span>`}<em>Desafio do dia</em><b>${ok ? 'Cumprido!' : `+${g.premio(d)} moedas`}</b><p>${d.texto}<br>Fase ${d.fase + 1}, ${LEVELS[d.fase].name}</p><button data-dia>${ok ? 'De novo' : 'Correr'}</button></article>`];
    if (AC.de('moto') && !AC.nivel(s, 'moto')) h.splice(1, 0, `<article class="sl nv"><span class="gi"><svg class="ki" aria-hidden="true"><use href="#i-moto"/></svg></span><em>Novidade</em><b>Moto na Serra Abaixo</b><p>Manobras enchem o turbo. Bicicleta e moto estão na loja, em Veículo.</p><button data-ir="loja">Ver</button></article>`); /* some quando a moto é comprada */
    if (g.devolvido()) h.splice(1, 0, `<article class="sl nv"><span class="gi"><svg class="ki" aria-hidden="true"><use href="#i-loja"/></svg></span><em>Loja</em><b>+${num(g.devolvido())} moedas de volta</b><p>Gancho, asa-delta e paraquedas saíram do jogo. O que você pagou por eles voltou inteiro para o seu saldo.</p><button data-ir="loja">Ver</button></article>`);
    if (m) h.push(`<article class="sl cq_"><span class="gi">${ki('podio')}</span><em>Conquista</em><b>${m.c.n}</b><p>${m.c.d}<br>${vale(Math.min(m.v, m.m))} de ${m.m} · prêmio: ${premio(m.c)}</p><span class="bar"><u style="transform:scaleX(${m.k})"></u></span><button data-ir="desafios">Ver</button></article>`);
    h.push(`<article class="sl fx"><span class="gi fr">${ki('ficha')}</span><em>Fichas</em><b>${tf ? `Você tem ${tf} ${tf > 1 ? 'fichas' : 'ficha'}` : 'Ache as fichas'}</b><p>Azul vale ${AC.FICHA.a.p}, laranja ${AC.FICHA.l.p} e roxa ${AC.FICHA.r.p} moedas de desconto em itens épicos e lendários.</p><button data-ir="${tf ? 'loja' : 'fases'}">${tf ? 'Loja' : 'Buscar'}</button></article>`);
    $('slides').innerHTML = h.join(''); $('pts').innerHTML = h.map((x, i) => `<button data-n="${i}" aria-label="Destaque ${i + 1} de ${h.length}"></button>`).join(''); vai(Math.min(at, h.length - 1));
  }
  /* no computador o mapa fica sempre à vista e só os outros giram */
  const fixo = () => innerWidth > innerHeight && innerHeight > 520;
  function vai(n) { const l = $('slides').children, t = l.length; if (!t) return; at = (n % t + t) % t; if (fixo() && at === 0) at = n < 0 ? t - 1 : 1; for (let i = 0; i < t; i++) { const on = i === at || fixo() && i === 0; l[i].classList.toggle('on', i === at); l[i].inert = !on; $('pts').children[i].setAttribute('aria-current', i === at); } tmp = 0; }
  let gx = null; $('faixa').addEventListener('pointerdown', e => { gx = e.clientX; }); $('faixa').addEventListener('pointerup', e => { if (gx !== null && Math.abs(e.clientX - gx) > 40) { vai(at + (e.clientX < gx ? 1 : -1)); arr = performance.now(); } gx = null; }); let arr = 0;
  $('pts').addEventListener('click', e => { const b = e.target.closest('button'); if (b) vai(+b.dataset.n); });
  $('slides').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || performance.now() - arr < 350) return; som.audio(); if (b.dataset.fase) g.jogar(+b.dataset.fase); else if (b.dataset.dia !== undefined) g.jogarDia(); else g.ir(b.dataset.ir); });

  /* ---------- página de fases ---------- */
  function fichasDe(i) { const r = AC.ROTA[i]; if (!r) return ''; const tem = g.save.fichas[i] || {}; return `<span class="fch">${['a', 'l', 'r'].filter(t => r[t]).map(t => { const n = r[t].split('|'); return `<span class="f${t}" title="Fichas ${AC.FICHA[t].ns}">${ki('ficha')}<b>${n.filter(x => tem[x]).length}/${n.length}</b></span>`; }).join('')}</span>`; }
  function fases() {
    const s = g.save, c = g.parada(), cart = i => { const l = LEVELS[i], b = s.best[i + '_' + s.dif], tr = !aberta(i); return `<button class="lv" data-i="${i}" ${tr ? 'disabled' : ''}><span class="cp"><img src="${capa(i)}" alt="" loading="lazy"><b>${i + 1}</b>${tr ? ki('cadeado') : ''}${c && c.l === i ? `<u>Parou em ${c.p}%</u>` : i === NOVA && !conta(s.feito[i]) ? '<u>Nova</u>' : ''}</span><strong>${l.name}</strong><em>${l.hab}</em><span class="stars">${g.estrelas(s.estrelas[i] || 0)}</span><small>${Object.entries(DIF).map(([k, v]) => `<span class="${(s.feito[i] || {})[k] ? 'ok' : ''}">${v.n}</span>`).join('')}</small><i>${tr ? `Vença a fase ${i} para abrir` : b && b.score ? `${num(b.score)} pontos em ${g.tempoD(b.time)}` : l.hotel ? 'Sem limite de tempo' : `Limite ${g.tempo(l.time * DIF[s.dif].t)}`}</i>${fichasDe(i)}</button>`; };
    const l = LEVELS.map((x, i) => i), gr = l.filter(i => i >= 11), te = l.filter(i => i < 11); $('levels').innerHTML = `<h3>Telhados da cidade</h3>${te.map(cart).join('')}<h3>Grandes fugas</h3>${gr.map(cart).join('')}`;
  }

  /* ---------- página de desafios ---------- */
  function desafios() {
    const s = g.save, d = g.desafio(), ok = s.dia.d === d.dia, sq = g.seguidos(), est = (s.est || {}).dias || 0;
    $('dia').innerHTML = `${ki(ok ? 'estrela' : 'presente')}<b>Desafio do dia</b><span>${d.texto}</span><small>Fase ${d.fase + 1}, ${LEVELS[d.fase].name}${d.hora ? ', à noite' : ''} · ${ok ? 'cumprido hoje' : `vale ${g.premio(d)} moedas`}</small><button class="btn" id="bDia">${ok ? 'Correr de novo' : 'Correr'}</button>`;
    /* a semana mostra a sequência de dias seguidos, que já aumenta o prêmio do desafio do dia */
    const n = Math.min(7, sq); $('semana').innerHTML = `<b>Sequência da semana: ${sq} ${sq === 1 ? 'dia' : 'dias'}</b><ol>${[0, 1, 2, 3, 4, 5, 6].map(i => `<li class="${i < n ? 'ok' : ''}">${ki('fogo')}${i ? `+${i * 10}` : 'Dia 1'}</li>`).join('')}</ol><p>Cada dia seguido soma 10 moedas ao prêmio do desafio, até +60.${s.conq.semana ? '' : ` Faltam ${Math.max(0, 7 - est)} desafios para a conquista Sete dias, que vale ${MOD.CONQ.find(c => c.id === 'semana').p} moedas.`}</p>`;
    const m = metas(3); $('metas').innerHTML = m.length ? m.map(({ c, v, m, k }) => `<div class="cq"><b>${c.n}</b><span>${c.d}</span><i><u style="transform:scaleX(${k})"></u></i><small>${vale(Math.min(v, m))} de ${m} · ${premio(c)}</small></div>`).join('') : '<p>Todas as conquistas estão completas.</p>'; $('nConq').textContent = `${conta(s.conq)} de ${MOD.CONQ.length}`;
  }

  /* ---------- palco: onde o personagem aparece na tela e o giro com o dedo ---------- */
  const Q = { x: .5, y: .5, h: .5, yaw: 0 }; let giro = 0, vg = 0, solto = 9, px = null, tela = 'inicio', primeira = true;
  const P0 = $('palco'); P0.addEventListener('pointerdown', e => { px = e.clientX; vg = 0; try { P0.setPointerCapture(e.pointerId); } catch (x) {} }); P0.addEventListener('pointermove', e => { if (px === null) return; const d = (e.clientX - px) * .0125; px = e.clientX; giro += d; vg = d * 60; solto = 0; }); for (const t of ['pointerup', 'pointercancel']) P0.addEventListener(t, () => { px = null; });
  function medir() { const r = P0.getBoundingClientRect(); if (r.width > 40 && r.height > 60) { Q.x = (r.left + r.width / 2) / innerWidth; Q.y = (r.top + r.height / 2) / innerHeight; Q.h = r.height / innerHeight; } return Q; }
  /* devolve para onde o corpo olha, somado à direção da câmera: três quartos de perfil, mais o giro da pessoa */
  function passo(dt) { solto += dt; if (px === null) { giro += vg * dt; vg *= Math.exp(-dt * 3.4); if (solto > 3.5) { giro = Math.atan2(Math.sin(giro), Math.cos(giro)); giro *= Math.exp(-dt * 2.2); } } if ((tmp += dt) > 7 && tela === 'inicio' && document.body.classList.contains('lob') && gx === null) vai(at + 1); return .26 + giro; }

  /* ---------- troca de tela ---------- */
  function ver(t) { document.body.classList.toggle('lob', !!t); if (!t) return; if (t !== tela) { giro = vg = 0; } tela = t; document.body.dataset.tela = t; for (const b of $('abas').children) if (b.dataset.a === (t === 'fases' ? 'inicio' : t === 'conq' ? 'desafios' : t)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); vai(at); }
  function render() { topo(); cartoes(); destaques(); fases(); desafios(); const c = g.parada(), i = c ? c.l : g.proxima(); $('bJogar').textContent = c ? 'Continuar' : 'Jogar agora'; $('jogarI').textContent = `Fase ${i + 1}, ${LEVELS[i].name} · ${DIF[c ? c.d : g.save.dif].n}${c ? ` · parou em ${c.p}%` : ''}`; }
  addEventListener('resize', () => vai(at));
  return { render, topo, ver, medir, passo, dados, get tela() { return tela; } };
};
