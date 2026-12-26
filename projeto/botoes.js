/* Botões da tela no lugar que a pessoa quiser. Só guarda o que foi movido; o resto segue o lugar de fábrica de cada fase.
   Cada posição é medida a partir da borda mais perto (lado da ação ou do direcional, em cima ou embaixo), então continua valendo se a barra do navegador some, se os lados são trocados ou se a tela é outra.
   Em pé e deitado são duas arrumações separadas. */
window.Botoes = function (g) {
  const $ = id => document.getElementById(id), corpo = document.body, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const NOME = { tJump: 'PULAR', tSlide: 'DESLIZAR', tFlip: 'MORTAL', tAtk: 'GOLPE', tDef: 'DEFESA', tHab: 'LENTO', tEq: 'COSTAS', tGn: 'GANCHO', tBi: 'VEÍCULO', tTu: 'TURBO', tPause: 'PAUSA', tCam: 'CÂMERA' }, IDS = Object.keys(NOME);
  const lado = () => innerWidth > innerHeight ? 'l' : 'p', tam = id => id === 'tPause' || id === 'tCam' ? 48 : (id === 'tJump' ? 92 : 74) * (g.cfg().bt || 1), guardadas = () => (g.cfg().pos || {})[lado()] || {};
  /* de medida guardada para o centro na tela, e de volta */
  const centro = (id, [h, dx, v, dy]) => { const direita = !!h !== !!g.cfg().canhoto, r = tam(id) / 2 + 2; return [clamp(direita ? innerWidth - dx : dx, r, innerWidth - r), clamp(v ? dy : innerHeight - dy, r, innerHeight - r)]; };
  const medida = (x, y) => { const direita = x > innerWidth / 2, h = direita !== !!g.cfg().canhoto ? 1 : 0, v = y < innerHeight / 2 ? 1 : 0; return [h, Math.round(direita ? innerWidth - x : x), v, Math.round(v ? y : innerHeight - y)]; };
  const limpa = e => { for (const k of ['left', 'right', 'top', 'bottom', 'transformOrigin', 'marginBottom']) e.style[k] = ''; };
  let sujo = false;
  function poe(id, x, y) { const e = $(id), w = tam(id) / (id === 'tPause' || id === 'tCam' ? 1 : g.cfg().bt || 1); Object.assign(e.style, { left: x - w / 2 + 'px', top: y - w / 2 + 'px', right: 'auto', bottom: 'auto', transformOrigin: 'center', marginBottom: '' }); }
  function aplicar() { const q = guardadas(); for (const id of IDS) if (q[id]) poe(id, ...centro(id, q[id])); else limpa($(id)); sujo = Object.keys(q).length > 0; }
  const caixa = id => { const r = $(id).getBoundingClientRect(); return r.width ? { id, x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 } : null; }, bate = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 6;
  /* um botão de fábrica que nasce em cima de um que foi movido sobe até ficar livre: comprar um acessório não pode esconder o pulo */
  function quadro() { if (!sujo || editando) return; sujo = false; const q = guardadas(), v = IDS.map(caixa).filter(Boolean), fixos = v.filter(c => q[c.id]); for (const c of v.filter(c => !q[c.id] && c.id !== 'tPause' && c.id !== 'tCam')) { let sobe = 0; while (sobe < 6 && fixos.some(f => bate({ ...c, y: c.y - sobe * 44 }, f))) sobe++; if (sobe) $(c.id).style.marginBottom = sobe * 44 + 'px'; fixos.push({ ...c, y: c.y - sobe * 44 }); } }

  /* ---------- arrumação ---------- */
  let editando = false, aba = 'corrida', pega = null, tinhaHot = false, fim = null; const B = document.createElement('div'); B.id = 'edB'; B.hidden = true;
  B.innerHTML = '<div id="edP"><p id="edT" role="status"></p><nav><button data-aba="corrida">Corridas</button><button data-aba="hotel">Hotel</button><button data-a="zera">De fábrica</button><button data-a="ok" class="ok">Pronto</button></nav></div>'; corpo.appendChild(B);
  const vistos = () => IDS.map(caixa).filter(Boolean);
  function avisa() {
    const v = vistos(), mau = new Set(); let par = null; for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) if (bate(v[i], v[k])) { mau.add(v[i].id); mau.add(v[k].id); par = par || [v[i].id, v[k].id]; } for (const id of IDS) $(id).classList.toggle('bate', mau.has(id));
    const nome = id => id === 'tPause' || id === 'tCam' ? NOME[id] : $(id).textContent || NOME[id]; $('edT').textContent = par ? `${nome(par[0])} e ${nome(par[1])} estão um em cima do outro.` : `Arraste os botões. Vale para o celular ${lado() === 'p' ? 'em pé; deite para arrumar o outro jeito' : 'deitado; fique em pé para arrumar o outro jeito'}.`; for (const b of B.querySelectorAll('[data-aba]')) b.setAttribute('aria-pressed', b.dataset.aba === aba);
  }
  function mostra(a) { aba = a; corpo.classList.toggle('hot', a === 'hotel'); aplicar(); avisa(); }
  function abrir(depois) { fim = depois; tinhaHot = corpo.classList.contains('hot'); editando = true; corpo.classList.add('edb'); B.hidden = false; mostra(tinhaHot ? 'hotel' : 'corrida'); }
  function fechar() { if (!editando) return; editando = false; pega = null; corpo.classList.remove('edb'); corpo.classList.toggle('hot', tinhaHot); B.hidden = true; for (const id of IDS) $(id).classList.remove('bate', 'pega'); aplicar(); const f = fim; fim = null; if (f) f(); }
  B.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; g.som(); if (b.dataset.aba) mostra(b.dataset.aba); else if (b.dataset.a === 'ok') fechar(); else { const p = g.cfg().pos; if (p) delete p[lado()]; g.gravar(); aplicar(); avisa(); } });
  B.addEventListener('pointerdown', e => { if (e.target.closest('#edP')) return; e.preventDefault(); const l = vistos().map(c => ({ ...c, d: Math.hypot(c.x - e.clientX, c.y - e.clientY) })).filter(c => c.d < c.r + 8).sort((a, b) => a.d - b.d), c = l[0]; if (!c) return; pega = { id: c.id, dx: c.x - e.clientX, dy: c.y - e.clientY, r: c.r }; $(c.id).classList.add('pega'); try { B.setPointerCapture(e.pointerId); } catch (x) {} });
  B.addEventListener('pointermove', e => { if (!pega) return; const teto = $('edP').getBoundingClientRect().bottom + 4; pega.x = clamp(e.clientX + pega.dx, pega.r + 2, innerWidth - pega.r - 2); pega.y = clamp(e.clientY + pega.dy, teto + pega.r, innerHeight - pega.r - 2); poe(pega.id, pega.x, pega.y); avisa(); });
  const solta = () => { if (!pega) return; const q = pega; pega = null; $(q.id).classList.remove('pega'); if (q.x === undefined) return; const c = g.cfg(); c.pos = c.pos || {}; (c.pos[lado()] = c.pos[lado()] || {})[q.id] = medida(q.x, q.y); g.gravar(); aplicar(); avisa(); };
  B.addEventListener('pointerup', solta); B.addEventListener('pointercancel', solta);
  addEventListener('resize', () => { pega = null; aplicar(); if (editando) avisa(); });
  return { aplicar, quadro, abrir, fechar, get editando() { return editando; }, NOME, vistos, bate };
};
