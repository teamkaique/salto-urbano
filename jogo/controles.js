/* Controles: teclado e gamepad com comandos trocáveis. Cada ação tem uma letra curta, a mesma que o jogo lê em K e pressed. */
window.Controles = function (o) { // o: { cfg, aperta(acao), solta(acao), usa() }
  const ACOES = [['f', 'Correr para a frente'], ['b', 'Correr para trás'], ['l', 'Esquerda'], ['r', 'Direita'], ['j', 'Pular, subir, chutar a parede'], ['s', 'Deslizar, rolar, soltar'], ['x', 'Golpe forte (nas corridas: mortal no ar, mergulho no chão)'], ['at', 'Golpe'], ['df', 'Defesa'], ['sp', 'Sprint'], ['w', 'Andar devagar'], ['hb', 'Tempo lento'], ['eq', 'Equipamento das costas (jetpack, paraquedas, asa-delta)'], ['gn', 'Gancho'], ['bc', 'Bicicleta: montar e descer'], ['cam', 'Trocar câmera'], ['reset', 'Voltar ao checkpoint'], ['pause', 'Pausar']];
  const PADRAO = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'j', KeyC: 's', ControlLeft: 's', KeyE: 'x', KeyF: 'x', KeyK: 'x', KeyJ: 'at', KeyL: 'df', ShiftLeft: 'sp', ShiftRight: 'sp', KeyQ: 'w', KeyT: 'hb', KeyX: 'eq', KeyG: 'gn', KeyB: 'bc', KeyV: 'cam', KeyR: 'reset', KeyP: 'pause' };
  const PAD = { 0: 'j', 1: 's', 2: 'at', 3: 'x', 4: 'df', 11: 'cam', 5: 'eq', 13: 'gn', 6: 's', 7: 'sp', 8: 'reset', 9: 'pause', 10: 'sp', 12: 'hb', 14: 'bc' }, NB = ['A / ✕', 'B / ○', 'X / □', 'Y / △', 'LB / L1', 'RB / R1', 'LT / L2', 'RT / R2', 'Select', 'Start', 'L3', 'R3', 'Cima', 'Baixo', 'Esquerda', 'Direita', 'Home'];
  const NT = { Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl dir.', AltLeft: 'Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Tab: 'Tab', Backspace: 'Apagar' };
  const nome = c => NT[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');
  const valida = a => ACOES.some(x => x[0] === a), mapa = () => { const m = { ...PADRAO }; for (const [c, a] of Object.entries(o.cfg().teclas)) if (a === '-') delete m[c]; else if (valida(a)) m[c] = a; return m; }, mapaPad = () => { const m = { ...PAD }; for (const [b, a] of Object.entries(o.cfg().pad)) if (a === '-') delete m[b]; else if (valida(a)) m[b] = a; return m; };
  let teclas = mapa(), pad = mapaPad(), espera = null; const reler = () => { teclas = mapa(); pad = mapaPad(); };
  const de = (a, p) => Object.entries(p ? pad : teclas).filter(x => x[1] === a).map(x => p ? NB[x[0]] || 'Botão ' + x[0] : nome(x[0]));
  /* trocar: a tecla nova passa a fazer a ação e as antigas dela são soltas; Esc sempre pausa */
  function trocar(a, cod, p) { const c = o.cfg(), al = p ? c.pad : c.teclas, at = p ? pad : teclas; for (const k in at) if (at[k] === a) al[k] = '-'; al[cod] = a; reler(); }
  const perdidas = () => ['f', 'b', 'l', 'r', 'j', 's'].filter(a => !de(a).length).map(a => ACOES.find(x => x[0] === a)[1]);
  function capturar(a, p, fim) { espera = { a, p, fim, solto: false }; }
  addEventListener('keydown', e => {
    if (espera && !espera.p) { e.preventDefault(); const q = espera; espera = null; if (e.code !== 'Escape') trocar(q.a, e.code, false); q.fim(); return; }
    if (espera && e.code === 'Escape') { const q = espera; espera = null; q.fim(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const a = e.code === 'Escape' ? 'pause' : teclas[e.code]; if (!a || !o.usa(a)) return; e.preventDefault(); o.aperta(a, 'tecla');
  });
  addEventListener('keyup', e => { const a = teclas[e.code]; if (a) o.solta(a); });

  /* ---------- gamepad ---------- */
  const eixo = v => { const a = Math.abs(v); return a < .16 ? 0 : Math.sign(v) * Math.min(1, (a - .16) / .8); }, E = { on: false, x: 0, y: 0, cx: 0, cy: 0, nome: '' }; let antes = [], navT = 0;
  function pegar() { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g && g.connected && g.buttons.length) || null; } catch (e) { return null; } }
  function ler(dt, menu) { // chamado a cada quadro
    const g = pegar(); if (!g) { if (E.on) { E.on = false; E.x = E.y = E.cx = E.cy = 0; antes.forEach((v, i) => { if (v && pad[i]) o.solta(pad[i]); }); antes = []; if (o.sumiu) o.sumiu(); } return E; }
    if (!E.on) { E.on = true; E.nome = String(g.id || 'Controle').slice(0, 40); if (o.chegou) o.chegou(E.nome); antes = g.buttons.map(b => b.pressed); }
    let x = eixo(g.axes[0] || 0), y = eixo(g.axes[1] || 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } E.cx = eixo(g.axes[2] || 0); E.cy = eixo(g.axes[3] || 0); const agora = g.buttons.map(b => b.pressed || b.value > .5);
    if (espera && espera.p) { const i = agora.findIndex((v, i) => v && !antes[i]); if (i >= 0) { const q = espera; espera = null; trocar(q.a, i, true); q.fim(); } antes = agora; return E; }
    if (menu) { E.x = E.y = 0; navegar(dt, g, agora, x, y); antes.forEach((v, i) => { if (v && !agora[i] && pad[i]) o.solta(pad[i]); }); }
    else { E.x = x; E.y = y; agora.forEach((v, i) => { const a = pad[i]; if (!a || v === !!antes[i]) return; if (v) { if (o.usa(a)) o.aperta(a, 'pad'); } else o.solta(a); }); }
    antes = agora; return E;
  }
  /* nos menus: direcional move o foco para o botão mais próximo naquela direção, A confirma, B volta */
  function navegar(dt, g, b, x, y) {
    const ov = document.querySelector('.ov.on'); navT -= dt; if (!ov) return; const dx = (b[15] ? 1 : 0) - (b[14] ? 1 : 0) || (Math.abs(x) > .5 ? Math.sign(x) : 0), dy = (b[13] ? 1 : 0) - (b[12] ? 1 : 0) || (Math.abs(y) > .5 ? Math.sign(y) : 0);
    const l = [...ov.querySelectorAll('button:not(:disabled),input'), ...(document.body.classList.contains('lob') ? document.querySelectorAll('#topo button,#base button') : [])].filter(e => e.getClientRects().length && !e.closest('[inert]')), at = l.includes(document.activeElement) ? document.activeElement : null;
    if (b[0] && !antes[0] && at) { at.click(); return; } if (b[1] && !antes[1]) { const v = ov.querySelector('[data-volta]'); if (v) v.click(); return; } if (b[9] && !antes[9] && o.usa('pause')) { o.aperta('pause', 'pad'); return; }
    if (!dx && !dy) { navT = 0; return; } if (navT > 0) return; navT = .22; if (!at) { l[0] && l[0].focus(); return; }
    if (dx && at.type === 'range') { at.value = +at.value + dx * (+at.step || 1) * 2; at.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const r = at.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let m = null; for (const e of l) { if (e === at) continue; const q = e.getBoundingClientRect(), ex = q.left + q.width / 2 - cx, ey = q.top + q.height / 2 - cy, f = dx ? ex * dx : ey * dy, s = Math.abs(dx ? ey : ex); if (f < 6) continue; const d = f + s * 2.2; if (!m || d < m.d) m = { e, d }; } if (m) { m.e.focus(); m.e.scrollIntoView({ block: 'nearest' }); }
  }
  function vibrar(ms, f) { const g = pegar(); try { g && g.vibrationActuator && g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f * .7 }); } catch (e) {} }
  return { ACOES, de, capturar, ler, vibrar, perdidas, estado: E, padrao(p) { if (p) o.cfg().pad = {}; else o.cfg().teclas = {}; reler(); }, reler, get esperando() { return !!espera; }, cancelar() { espera = null; } };
};
