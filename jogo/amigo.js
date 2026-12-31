/* Corrida com amigo: sala, largada combinada, o corpo do amigo na tela, placar, revanche e troca de fase sem desfazer a sala.
   Cada aparelho repete o seu estado inteiro em toda mensagem. Perder uma não trava nada: a próxima traz tudo de novo.
   Quem cria a sala é o dono: ele guarda o lugar do convidado, marca a hora da largada e o relógio dele vale para os dois. */
{
/* O gasto do Supabase é contado por mensagem. Cada aparelho diz quanto precisa saber do outro: 2, está vendo (corpo inteiro); 1, está perto, fora da tela; 0, está longe (só a posição).
   CADA: segundos entre mensagens em cada caso. PASSO: na posição sozinha, uma a cada 3 fotos */
const HZ = 12, NF = 104, NB = 75, CADA = [2, .8, .5], PASSO = 3, VERSAO = '3.', SEM_SINAL = 20000, CARGA = 60000, NA_SALA = 90000, PARADA = 9e5;
const cria = (tag, html, pai, id) => { const e = document.createElement(tag); e.innerHTML = html; if (id) e.id = id; pai.appendChild(e); return e; };
cria('style', `
#amigo .panel{max-width:600px}#amigo label{display:block;text-align:left;font-size:17px;font-weight:700;margin:12px 0 4px;color:#ffe3c2}
#amigo input,#amigo select{width:100%;height:50px;padding:0 14px;border-radius:10px;border:2px solid rgba(255,255,255,.3);background:#11142a;color:#fff;font:600 19px "Barlow Condensed",sans-serif;user-select:text;-webkit-user-select:text}
#amigo input:focus-visible,#amigo select:focus-visible{outline:3px solid #fff;outline-offset:2px}
#amigo .duo{display:grid;grid-template-columns:3fr 2fr;gap:0 10px}#amigo .gr{width:100%;margin:14px 0 4px;font-size:22px;min-height:60px}#amigo .nota{font-size:17px;font-weight:600;color:#ffe3c2;margin:6px 0 14px}#amigo .nota,#amigo .sub,#amigo label,#amigo summary,#amM{text-shadow:0 1px 2px #0d1024,0 0 8px #0d1024}
#amigo details{text-align:left;margin:4px 0 12px}#amigo summary{min-height:44px;display:flex;align-items:center;font-size:18px;font-weight:700;color:#ffe3c2;text-decoration:underline;cursor:pointer}
#amigo .am{display:grid;grid-template-columns:12px 1fr auto 44px;gap:10px;align-items:center;text-align:left;padding:8px 0;border-top:2px solid rgba(255,255,255,.1)}#amigo .am:first-child{border:0}#amigo .am i{width:12px;height:12px;border-radius:50%;border:2px solid #8b91bd;box-sizing:border-box}#amigo .am i.on{background:#6fe08a;border-color:#6fe08a}#amigo .am div{font-size:20px;font-weight:700;overflow-wrap:anywhere;line-height:1.15}#amigo .am small{display:block;font-size:15px;font-weight:600;opacity:.85}#amigo .am .btn{margin:0 0 5px;padding:8px 14px;font-size:16px;min-height:44px}
#amigo .tira{height:44px;border:0;background:none;color:#e3e6ff;font:700 34px/1 "Barlow Condensed",sans-serif;cursor:pointer;border-radius:8px}#amigo .tira:focus-visible{outline:3px solid #fff}
#amV{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);width:min(460px,calc(100% - 20px));box-sizing:border-box;padding:14px 16px 12px;border-radius:14px;background:#17204a;border:2px solid #59c8ff;box-shadow:0 10px 30px rgba(0,0,0,.55);z-index:7;display:none;text-align:center}#amV.on{display:block}#amV b{display:block;font:21px/1.15 Bungee,sans-serif;overflow-wrap:anywhere}#amV span{display:block;font-size:18px;font-weight:600;margin:4px 0 6px;color:#ffe3c2}
#amigo .cx{background:rgba(20,24,52,.92);border:2px solid rgba(255,255,255,.14);border-radius:12px;padding:6px 16px 14px;margin:0 0 12px}#amigo .cx h3{font:19px/1.1 Bungee,sans-serif;margin:12px 0 0;text-align:left}
#amM{min-height:26px;margin:4px 0 10px;font-size:18px;font-weight:700;color:#ff9b8c}#amigo .cod{font:clamp(40px,12vw,64px)/1 Bungee,sans-serif;letter-spacing:6px;color:#ffd23f;margin:8px 0;user-select:text;-webkit-user-select:text}
#amigo .vs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}#amigo .vs div{min-height:76px;padding:12px 8px;border-radius:12px;background:rgba(20,24,52,.92);border:2px solid rgba(255,255,255,.14);font-size:22px;font-weight:700;overflow-wrap:anywhere}#amigo .vs div.on{border-color:var(--teal)}#amigo .vs small{display:block;font-size:15px;font-weight:600;opacity:.85}
#amigo .vs .g{border-color:#ffd23f}#amigo .vs b{display:block;font:26px/1.2 Bungee,sans-serif}#amigo .btn:disabled{opacity:.45;cursor:not-allowed}
#amN{position:fixed;left:0;top:0;pointer-events:none;display:none;padding:1px 9px;border-radius:7px;background:rgba(13,16,36,.72);color:#9fe0ff;font-size:16px;font-weight:700;white-space:nowrap}
#amP{position:absolute;top:50%;left:0;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#59c8ff;box-shadow:0 0 0 2px #0d1024;display:none}
#amH{display:none;font-size:18px;font-weight:700;line-height:1.1;text-align:center;text-shadow:0 1px 3px #000}#amH b{font:22px/1 Bungee,sans-serif;color:#ffd23f}body.amigo #amH,body.amigo #amP{display:block}
#amC{position:fixed;inset:0;display:none;align-items:center;justify-content:center;pointer-events:none;z-index:3;font:clamp(90px,30vw,190px)/1 Bungee,sans-serif;text-shadow:0 7px 0 var(--acc),0 0 30px rgba(0,0,0,.6)}#amC.on{display:flex}
body:has(#amigo.on) #hud{visibility:hidden}#pAmigo{display:none}body.amigo #pAmigo{display:block}#pAmB{display:none}body.amigo #pAmB{display:block}#pAmB p{margin:6px 0}
#amQ{position:fixed;left:50%;top:calc(104px + env(safe-area-inset-top));transform:translateX(-50%);width:min(340px,calc(100% - 24px));box-sizing:border-box;padding:9px 12px 8px;border-radius:12px;background:rgba(23,32,74,.94);border:2px solid #59c8ff;z-index:4;display:none;text-align:center;font-size:18px;font-weight:700;line-height:1.15}#amQ.on{display:block}#amQ .btn{margin:7px 4px 2px;padding:8px 16px;font-size:16px;min-height:44px}#amQ small{display:block;font-size:15px;font-weight:600;color:#ffe3c2;margin-top:3px}body:has(.ov.on) #amQ{display:none}
#amigo .marca{display:flex;align-items:center;gap:12px;min-height:48px;margin:8px 0 0;font-size:18px;cursor:pointer}#amigo .marca input{width:28px;height:28px;flex:none;accent-color:var(--teal);margin:0}#amigo .par{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px}#amigo .par .btn{margin:6px 0;padding:10px 8px;font-size:17px;line-height:1.1}#amigo .par small{display:block;font:600 15px/1.15 "Barlow Condensed",sans-serif;margin-top:2px}body.amigo #bRestart,body.amigo #bAfina,body.amigo #bExp,body.amigo #bImp,body.amigo #ajCod{display:none}
body:has(.ov.on) #amN,body.fim #amN,body:has(.ov.on) #amC{display:none!important}
body.av.amigo:not(:has(.ov.on)):not(.fim) #hudC{display:flex!important;top:11px;left:auto;right:14px;transform:none}body.av.amigo #hudC>:not(#amH){display:none!important}body.av.amigo #amH{max-width:none!important}body.av.amigo #amH b{display:inline!important}
@media(max-width:600px){#amQ{top:calc(190px + env(safe-area-inset-top))}#amH{font-size:16px;max-width:92px;margin:0 auto}#amH b{display:block}}.dst #bAmigo{background:linear-gradient(115deg,#3b63d8,#27398f)}`, document.head);
cria('div', '<div class="panel" id="amT"></div>', document.body, 'amigo').className = 'ov';
document.body.insertBefore(cria('div', '', document.body, 'amN'), document.getElementById('hud')); /* o nome passa por trás do painel */ cria('div', '', document.body, 'amC').setAttribute('role', 'status'); cria('div', '', document.body, 'amV').setAttribute('role', 'alert'); cria('div', '', document.body, 'amQ').setAttribute('role', 'alert');

/* g: o que o modo precisa do jogo (a ponte fica no fim de jogo.js) */
window.Amigo = function (T, g) {
  const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rede = Rede(), { MOD, LEVELS, DIF, LOJA, escapa, camera, P } = g, DIFS = Object.keys(DIF);
  const pode = l => Number.isInteger(l) && l >= 0 && l < LEVELS.length /* todas: na 10 cada um persegue o seu Saulo, na 12 cada um enfrenta os seus guardas; vence quem termina antes */, FASES = LEVELS.map((f, i) => i).filter(pode), JOGO = 'saltoUrbano_amigo';
  const nomeOk = s => String(s || '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14), tempo = ms => `${Math.floor(ms / 60000)}:${(ms % 60000 / 1000).toFixed(2).padStart(5, '0').replace('.', ',')}`;
  { const h = $('hudC'); cria('div', '', h, 'amH'); cria('i', '', $('prog'), 'amP'); const p = cria('p', '', $('pause').firstElementChild, 'pAmigo'); p.className = 'sub'; $('bResume').before(p); $('bResume').after(cria('div', '', $('pause').firstElementChild, 'pAmB')); }

  /* onde: fora, inicio, ligando, sala, carrega, conta, corre, fim */
  let onde = 'fora', dono = false, cod = '', eu = null, ele = null, lugar = '', R = null, rel = rede.Relogio(), msg = '', tique = 0, ultEnv = 0, ultTique = 0, pressa = false, tentativa = 0;
  let mexeu = 0, ecos = [], corpo = null, corpoOk = false, desde = 0, copiado = '', ultEst = '', ultEstT = 0, pausado = false, quer = '', casado = false, alvo = '', recusa = false, verCod = false, chamado = null, pedido = null, saindo = '';
  /* esc: o que está escolhido na sala. Os dois podem mudar; n conta as mudanças de cada campo (fase, dificuldade, equipamentos) e vale a mais nova, então mexer em coisas diferentes ao mesmo tempo não apaga a escolha do outro. ultRod: última corrida desta sala. ped: pedido no meio da corrida (1 recomeçar, 2 trocar de fase), que só vale se o outro aceitar */
  let esc = { l: 0, d: 'normal', eq: false, n: [0, 0, 0] }, ultRod = 0, ini = 0, ped = 0, pedN = 0, negN = 0, verPes = false;
  const turma = Turma({ rede, nomeOk, nome: () => nomeOk(turma.le().nome || g.save.apelido), vale: (l, d) => pode(l) && DIFS.includes(d), pode: () => livre(),
    novo: a => { if (onde === 'fora') g.toast(`${escapa(a.n || 'Seu amigo')} entrou na sua lista`); else if (onde === 'inicio') { copiado = `${a.n || 'Seu amigo'} entrou na sua lista de amigos.`; recado(); } }, mudou: () => { mostrarTurma(); }, chamou: receberChamada, desistiu: c => { if (chamado && chamado.cod === c) largarChamada(); }, recusou: (a, sumiu) => { recusa = sumiu ? 'não respondeu' : 'não pode agora'; desenhar(); }, tela: () => onde === 'inicio' });
  const nome = () => escapa(ele && ele.nome || 'seu amigo');
  /* tudo o que vale para uma corrida só; a revanche começa com outra destas */
  const nova = (rod, l, d, eq) => ({ rod, l, d, eq, dele: null, pl: l, pd: d, viu: 0, t0: 0, mapa: '', pronto: false, meu: null, rev: 0, ultP: 0, poses: new Map(), meus: new Map(), prox: 0, foi: -1, pede: 2, tela: true, vistoAte: 0, ultPose: null, novo: -1, idades: [], vaos: [], chegou: 0, atraso: .3, vis: null, alvo: null, erro: [0, 0, 0], corte: 0, saiu: false, sumiu: false, gravou: false, seg: null, hudT: 0 });
  const passado = () => R && R.t0 ? (rel.agora() - R.t0) / 1000 : -99;

  /* ---------- mensagens ---------- */
  const estado = () => ({ nome: eu.nome, pid: turma.eu, am: quer, pes: eu.pes, tra: eu.tra, dono, com: dono ? lugar : '', sinc: dono || rel.n >= 5, l: R ? R.l : esc.l, d: R ? R.d : esc.d, eq: R ? R.eq : esc.eq, rod: R ? R.rod : 0, pronto: !!(R && R.pronto), mapa: R ? R.mapa : '', t0: dono && R ? R.t0 : 0, res: R && R.meu, rev: R ? R.rev : 0, pausa: onde === 'corre' && (g.modo === 'pause' || document.hidden),
    ...(R ? {} : { ne: esc.n, sl: onde === 'sala' ? ultRod : 0 }), ...(ini ? { ini } : {}), ...(R && R.rev > R.rod ? { pl: R.pl, pd: R.pd } : {}), ...(ped ? { pq: ped, pn: pedN } : {}), ...(negN ? { ng: negN } : {}) });
  /* durante a corrida o estado só vai quando muda, ou a cada 6 s; nas outras telas vai sempre */
  function mandar(sai) {
    if (!rede.pode()) return false; const m = {}, e = estado(), tx = JSON.stringify(e), a = Date.now(); if (sai) e.sai = true; if (sai || onde !== 'corre' || tx !== ultEst || a - ultEstT > 6000) { m.e = e; ultEst = tx; ultEstT = a; }
    if (!dono && (onde === 'ligando' || onde === 'sala' || onde === 'carrega')) m.p = a; if (ecos.length) { const q = ecos.pop(); ecos = []; m.q = [q[0], q[1], Date.now()]; }
    if (R && R.prox && (onde === 'conta' || onde === 'corre' || onde === 'fim' && recemChegado())) { m.s = document.hidden ? 0 : R.pede; const c = ele && ele.s < 2 ? pontos() : pacote(); if (c) m.c = c; } else if (R && onde === 'fim') m.s = document.hidden ? 0 : R.pede; pressa = false; ultEnv = performance.now(); return rede.enviar(m);
  }
  const recemChegado = () => !!(R && (!R.meu || Date.now() - R.meuEm < 2500));
  const num = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  /* só passa o que tem o tipo, o tamanho e a faixa certos */
  function lerEstado(e) {
    if (!e || typeof e !== 'object' || typeof e.nome !== 'string' || typeof e.com !== 'string' || typeof e.mapa !== 'string' || e.mapa.length > 60 || !pode(e.l) || !DIFS.includes(e.d) || !int(e.rod, 0, 9999) || !int(e.rev, 0, 9999) || !num(e.t0, 0, 1e14)) return null;
    let res = null; if (e.res) { const q = e.res; if (typeof q !== 'object' || !int(q.r, 1, 9999) || !(q.t === null || int(q.t, 1000, 36e5)) || !int(q.p, 0, 100)) return null; res = { r: q.r, t: q.t, p: q.p }; }
    return { pid: turma.PES.test(e.pid) ? e.pid : '', am: turma.LACO.test(e.am) ? e.am : '', nome: nomeOk(e.nome) || 'Amigo', pes: ['10', '04', '18', 'F2'].includes(e.pes) ? e.pes : '10', tra: LOJA.traje.i.some(x => x[0] === e.tra) ? e.tra : 'original', dono: e.dono === true, com: e.com.slice(0, 12), sinc: e.sinc === true, l: e.l, d: e.d, rod: e.rod, pronto: e.pronto === true, mapa: e.mapa, t0: e.t0, res, rev: e.rev, pausa: e.pausa === true, sai: e.sai === true,
      eq: e.eq === true, ne: Array.isArray(e.ne) && e.ne.length === 3 && e.ne.every(x => int(x, 0, 1e6)) ? e.ne : null, sl: int(e.sl, 0, 9999) ? e.sl : 0, ini: int(e.ini, 0, 9999) ? e.ini : 0, pl: pode(e.pl) ? e.pl : e.l, pd: DIFS.includes(e.pd) ? e.pd : e.d, pq: int(e.pq, 1, 2) ? e.pq : 0, pn: int(e.pn, 0, 9999) ? e.pn : 0, ng: int(e.ng, 0, 9999) ? e.ng : 0 };
  }
  function receber(m) {
    if (onde === 'fora' || onde === 'inicio') return; const nv = int(m.s, 0, 2) ? m.s : 2;
    if (m.e === undefined) { /* só poses: vale apenas de quem já está na corrida */ if (!ele || !R || m.de !== lugar || !['conta', 'corre', 'fim'].includes(onde)) return; if (m.n > ele.n) { if (nv > ele.s) pressa = true; ele.s = nv; ele.n = m.n; ele.visto = Date.now(); voltou(); } if (m.c) guardarPoses(m.c); return; }
    const e = lerEstado(m.e); if (!e) { rede.conta.ruins++; return; }
    if (dono) { if (e.dono) return; if (!lugar) { if (e.sai || onde !== 'sala') return; lugar = m.de; ele = null; zeraSala(); } if (m.de !== lugar) { pressa = true; return; } } // o terceiro só recebe a lista de quem está na sala
    else { if (!e.dono) return; if (!lugar) { if (e.sai) return; lugar = m.de; } if (m.de !== lugar) return; if (e.com && e.com !== rede.id) { encerrar('Esta sala já está cheia. Peça outro convite ou convide você.'); return; } }
    const antes = ele, velho = antes && m.n < antes.n; if (m.p !== undefined && num(m.p, 0, 1e14)) { ecos.push([m.p, Date.now()]); if (dono && (onde === 'sala' || onde === 'carrega')) pressa = true; }
    if (Array.isArray(m.q) && m.q.length === 3 && !dono) rel.mede(m.q[0], m.q[1], m.q[2]);
    if (!velho) { if (antes && nv > antes.s) pressa = true; ele = Object.assign(e, { n: m.n, visto: Date.now(), s: nv }); voltou(); if (R && e.res && e.res.r === R.rod) R.dele = e.res; /* o resultado fica guardado: quem volta para a sala deixa de mandar */
      if (ped && e.ng === pedN) { ped = 0; pressa = true; g.toast(`${nome()} quer continuar`, 'esta corrida segue'); pedidos(); }
      if ((onde === 'sala' || onde === 'ligando') && !e.rod && e.ne) ['l', 'd', 'eq'].forEach((k, i) => { if (e.ne[i] > esc.n[i] || e.ne[i] === esc.n[i] && !dono) { esc[k] = e[k]; esc.n[i] = e.ne[i]; } }); if (onde === 'sala' && ultRod && e.sl < ultRod) pressa = true; }
    if (m.c && R) guardarPoses(m.c); if (velho) return; if (!antes) turma.parar(); casar(); if (e.sai) { foiEmbora(); return; }
    if (!dono && onde === 'ligando') { if (e.com !== rede.id) { pressa = true; return; } ir('sala'); }
    if (!antes || !antes.res !== !e.res || MUDA.some(k => String(antes[k]) !== String(e[k]))) { pressa = true; andar(); desenhar(); }
  }
  const MUDA = ['rod', 'pronto', 'sinc', 'rev', 'am', 't0', 'l', 'd', 'eq', 'ne', 'sl', 'ini', 'pl', 'pd', 'pq', 'pn', 'ng'];
  const voltou = () => { if (R && R.sumiu) { R.sumiu = false; if (onde === 'corre') g.toast(`${nome()} voltou`); } };
  /* o amigo saiu por vontade própria */
  function foiEmbora() {
    if (onde === 'sala' || onde === 'ligando') { if (dono) { lugar = ''; ele = null; zeraSala(); msg = 'Seu amigo saiu da sala. O convite continua valendo.'; desenhar(); } else encerrar('Quem criou a sala saiu.'); return; }
    if (!R || R.saiu) return; R.saiu = true; if (onde === 'carrega') { encerrar(`${ele.nome} saiu antes da largada.`); return; } if (onde !== 'fim') g.toast(`${nome()} saiu`, 'termine a sua corrida'); andar(); desenhar();
  }

  /* ---------- a sala anda sozinha conforme o estado dos dois ---------- */
  function andar() {
    if (!ele) return;
    const junto = R && ele.rod === R.rod;
    if (dono && onde === 'fim' && !R.saiu && R.rev > R.rod && ele.rev > R.rod && ele.pl === R.pl && ele.pd === R.pd) { carregar(ultRod + 1, R.pl, R.pd, R.eq); return; }
    if (dono && onde === 'sala' && ele.ini === ultRod + 1 && podeLargar()) { carregar(ultRod + 1, esc.l, esc.d, esc.eq); return; }
    if (dono && (onde === 'corre' || onde === 'fim') && junto && ped === 1 && ele.pq === 1) { carregar(ultRod + 1, R.l, R.d, R.eq); return; }
    if (!dono && ele.rod > ultRod && ['sala', 'fim', 'corre'].includes(onde)) { carregar(ele.rod, ele.l, ele.d, ele.eq); return; }
    if ((onde === 'corre' || onde === 'fim') && ped === 2 && (junto && ele.pq === 2 || ele.sl >= R.rod)) { voltarSala(); return; }
    /* ele já voltou para a sala: vou também, mas só depois de ver o placar */
    if (onde === 'fim' && acabou() && ele.sl >= R.rod && R.viu && Date.now() - R.viu > 4000) { voltarSala(`${ele.nome} quer escolher outra fase.`); return; }
    pedidos();
    if (onde === 'carrega' && R.pronto && ele.pronto && ele.rod === R.rod) {
      if (ele.mapa !== R.mapa) { encerrar('Os dois jogos estão em versões diferentes. Recarreguem a página nos dois aparelhos.'); return; }
      if (dono) { if (ele.sinc && !R.t0) { R.t0 = Math.round(rel.agora() + 4000); rel.prende(); largada(); } } else if (ele.t0) { R.t0 = ele.t0; rel.prende(); largada(); }
    }
    if (onde === 'fim') fechar();
  }
  /* quem chega depois começa uma conta nova */
  const zeraSala = () => { ultRod = ini = ped = pedN = negN = 0; };
  const podeLargar = () => !!(ele && ele.sinc && ele.sl >= ultRod && !ele.rod);
  /* os dois na mesma sala, com a conexão de pé: a corrida acaba e dá para escolher de novo */
  function voltarSala(m) { R = null; ped = ini = 0; if (corpo) corpo.root.visible = false; $('amN').style.display = 'none'; $('amC').classList.remove('on'); $('amH').textContent = ''; $('amP').style.left = 0; rel.solta(); pedidos(); g.sala(); copiado = ''; msg = m || ''; pressa = true; ir('sala'); }
  /* pedido no meio da corrida: aparece por cima do jogo e também na pausa, e nada muda sem o aceite */
  function pedir(q) { if (!R || onde !== 'corre' && onde !== 'fim') return; if (ped === q) ped = 0; else { pedN++; ped = q; } pressa = true; andar(); if (R) { pedidos(); if (onde === 'fim') desenhar(); } }
  function negar() { if (!ele || !ele.pq) return; negN = ele.pn; ped = 0; pressa = true; pedidos(); if (onde === 'fim') desenhar(); }
  const QUER = ['', 'quer recomeçar esta corrida', 'quer parar e trocar de fase'], pedeEle = () => ele && R && (onde === 'corre' || onde === 'fim') && !acabou() && ele.rod === R.rod && ele.pq && ele.pn !== negN && ped !== ele.pq ? ele.pq : 0;
  function pedidos() {
    const q = pedeEle(), v = $('amQ'), b = $('pAmB'), vivo = onde === 'corre' && R && !R.saiu, h = vivo && q ? `${nome()} ${QUER[q]}${matchMedia('(pointer:coarse)').matches ? '' : '<small>Esc abre a pausa para responder</small>'}<div><button class="btn" data-ac="${q}">Aceitar</button><button class="btn alt" data-ng="1">Agora não</button></div>` : '';
    if (v.dataset.h !== h) { v.dataset.h = h; v.innerHTML = h; v.classList.toggle('on', !!h); if (h) try { g.som.cp(); } catch (e) {} }
    const p = !vivo ? '' : q ? `<p class="sub">${nome()} ${QUER[q]}.</p><button class="btn" data-ac="${q}">Aceitar</button><button class="btn alt" data-ng="1">Agora não</button>` : [1, 2].map(k => `<button class="btn alt" data-ac="${k}">${ped === k ? 'Cancelar pedido' : k === 1 ? 'Recomeçar os dois' : 'Trocar de fase'}</button>`).join('') + (ped ? `<p class="sub">Esperando ${nome()} aceitar.</p>` : '');
    if (b.dataset.h !== p) { b.dataset.h = p; b.innerHTML = p; }
  }
  for (const id of ['amQ', 'pAmB']) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; g.audio(); if (b.dataset.ng) negar(); else pedir(+b.dataset.ac); });
  async function carregar(rod, l, d, eq) {
    R = nova(rod, l, d, eq); ultRod = rod; esc.l = l; esc.d = d; esc.eq = eq; ped = ini = 0; $('amC').classList.remove('on'); $('amN').style.display = 'none'; pedidos(); const r = R; rel.solta(); desde = Date.now(); ir('carrega'); mandar(); await new Promise(ok => setTimeout(ok, 80)); if (R !== r || onde !== 'carrega') return;
    try { await g.preparar(l); if (R !== r || onde !== 'carrega') return; r.mapa = VERSAO + g.montar(l, d, eq, [cod, rod]); $('pAmigo').textContent = `A corrida continua para ${ele ? ele.nome : 'seu amigo'} e o relógio não para.`; } catch (e) { console.error(e); encerrar('A fase não carregou neste aparelho.'); return; }
    try { corpo ||= g.corpo(); corpo.root.visible = false; await Promise.race([corpo.vestir(ele.pes).then(() => corpo.trajar(ele.tra, LOJA.traje.i.find(x => x[0] === ele.tra)[3])), new Promise((_, no) => setTimeout(() => no(new Error('demorou')), 20000))]); corpoOk = true; } catch (e) { console.warn('corpo do amigo', e); corpoOk = false; msg = 'O corpo do seu amigo não carregou. A corrida segue com o nome e a posição dele.'; }
    if (R !== r || onde !== 'carrega') return; r.pronto = true; pressa = true; ele.visto = Date.now(); andar(); desenhar();
  }
  function largada() { ir('conta'); g.abrir(null); g.largada(); pressa = true; }
  function contagem() {
    const e = passado(), s = e >= 0 ? 0 : Math.ceil(-e); if (R.seg !== s && s <= 3) { R.seg = s; $('amC').textContent = s || 'JÁ!'; $('amC').classList.add('on'); if (s) g.som.cp(); else { g.som.perfeito(); const r = R; setTimeout(() => { if (R === r || !R) $('amC').classList.remove('on'); }, 700); } }
    if (e >= 0) { R.ultP = 0; onde = 'corre'; g.correr(); if (!corpoOk) g.toast('Corpo do amigo não carregou', 'a posição dele aparece na barra'); }
  }
  /* segundos de verdade desde a última chamada: pausa, tela bloqueada e aparelho lento não param o relógio da corrida */
  function passou() { const e = passado(), d = Math.max(0, e - R.ultP); R.ultP = Math.max(e, R.ultP); return d; }
  function terminou(ok, p, ganho) { if (!R || R.meu) return; R.ganho = ganho; /* só para a própria tela: não vai para a rede */ mexeu = Date.now(); R.meuEm = Date.now(); R.meu = { r: R.rod, t: ok ? Math.max(1000, Math.round(passado() * 1000)) : null, p: ok ? 100 : clamp(Math.floor(p * 100), 0, 99) }; onde = 'fim'; pressa = true; mandar(); fechar(); }
  const dele = () => R && R.dele, acabou = () => !!(R && R.meu && (dele() || R.saiu || R.sumiu));
  /* o dono guarda uma linha por corrida, sem nomes */
  function fechar() { if (!dono || !acabou() || R.gravou) return; R.gravou = true; const q = dele(); rede.gravar({ fase: R.l + 1, dificuldade: R.d, tempo_a_ms: R.meu.t, tempo_b_ms: q ? q.t : null }).catch(e => console.warn('corrida com amigo:', e.message)); }

  /* ---------- poses: as minhas vão, as dele chegam ---------- */
  function fotografar() {
    const q = Math.floor((passado() + 1) * HZ); if (q < R.prox || q < 0) return; let p = R.ultPose; if (!p || !g.solto()) { p = new Float32Array(NF); g.foto(p); R.ultPose = p; }
    for (let i = Math.max(R.prox, q - 60); i <= q; i++) { R.meus.set(i, p); R.meus.delete(i - 100); } R.prox = q + 1;
  }
  /* metros viram inteiros de 16 bits: a montanha tem 2,8 km de comprimento e lá se desce a mais de 90 km/h */
  const serra = () => Math.abs(g.fimZ()) > 1800, escala = () => serra() ? [40, 40, 11.5] : Math.abs(g.fimZ()) > 640 ? [18, 18, 18] : [50, 50, 50];
  /* corpo inteiro: 75 bytes por foto, só as que ainda não foram (no mínimo 3 e no máximo 10). O quarto número de cada junta se refaz dos outros três */
  const i8 = x => clamp(Math.round(x), -127, 127), MINF = 3, MAXF = 10, letras = n => Math.ceil(n * NB / 3) * 4;
  function pacote() {
    const b = R.prox - 1, n = clamp(b - R.foi, MINF, MAXF), a = b - n + 1, es = escala(); if (a < 0 || !R.meus.has(a) || !R.meus.has(b)) return null; R.foi = b; const l = []; for (let i = a; i <= b; i++) l.push(R.meus.get(i)); return { r: R.rod, i: a, d: embrulha(l, es) };
  }
  function embrulha(l, es) {
    const v = new DataView(new ArrayBuffer(l.length * NB)); let o = 0; for (const p of l) { for (let k = 0; k < 3; k++, o += 2) v.setInt16(o, clamp(Math.round(p[k] * es[k]), -32767, 32767)); v.setUint8(o++, Math.round(((p[3] / 6.2831853) % 1 + 1) % 1 * 256) & 255); for (let k = 0; k < 3; k++) v.setInt8(o++, i8(p[4 + k] * 80)); for (let j = 0; j < 21; j++) for (let k = 0; k < (j ? 3 : 4); k++) v.setInt8(o++, i8(p[7 + j * 4 + k] * 127)); v.setUint8(o++, p[103]); }
    return btoa(String.fromCharCode.apply(null, new Uint8Array(v.buffer)));
  }
  /* só a posição, quatro por segundo, repetindo um pouco do que já foi: se uma mensagem se perder, a próxima cobre */
  function pontos() { const b = R.prox - 1, u = b - b % PASSO, q = Math.ceil((CADA[ele.s] + .8) * HZ / PASSO), l = []; let a = Math.max(0, u - (q - 1) * PASSO), w = [0, 0, 0]; while (a <= u && !R.meus.has(a)) a += PASSO; if (a > u) return null; for (let i = a; i <= u; i += PASSO) { const p = R.meus.get(i) || R.ultPose; for (let k = 0; k < 3; k++) { const x = Math.round(p[k] * 20); l.push(x - w[k]); w[k] = x; } } R.foi = b; return { r: R.rod, i: a, l }; }
  const cabe = p => Math.abs(p[0]) <= 300 && Math.abs(p[1]) <= 700 && p[2] <= 60 && p[2] >= g.fimZ() - 80;
  function abrirPoses(c) {
    const l = []; if (Array.isArray(c.l)) { if (!c.l.length || c.l.length % 3 || c.l.length > 60 || !c.l.every(x => int(x, -200000, 200000))) return null; const w = [0, 0, 0]; for (let i = 0; i < c.l.length; i += 3) { const p = new Float32Array(3); for (let k = 0; k < 3; k++) p[k] = (w[k] += c.l[i + k]) / 20; p.leve = true; l.push(p); } return l; }
    if (typeof c.d !== 'string') return null; let v; try { const t = atob(c.d); v = new DataView(Uint8Array.from(t, x => x.charCodeAt(0)).buffer); } catch (x) { return null; } const n = v.byteLength / NB, es = escala(); if (!int(n, MINF, MAXF) || c.d.length !== letras(n)) return null; let o = 0;
    for (let i = 0; i < n; i++) { const p = new Float32Array(NF); for (let k = 0; k < 3; k++, o += 2) p[k] = v.getInt16(o) / es[k]; p[3] = v.getUint8(o++) / 256 * 6.2831853; for (let k = 0; k < 3; k++) p[4 + k] = v.getInt8(o++) / 80; for (let j = 0; j < 21; j++) { const a = 7 + j * 4; let q = 0; for (let k = 0; k < 3; k++) { p[a + k] = v.getInt8(o++) / 127; q += p[a + k] ** 2; } p[a + 3] = j ? Math.sqrt(Math.max(0, 1 - q)) : v.getInt8(o++) / 127; } for (let k = 0; k < 12; k++) p[91 + k] = [.3, .5, .3, .2, .2, .2][k % 6]; p[103] = v.getUint8(o++); l.push(p); } return l;
  }
  function guardarPoses(c) {
    if (!c || typeof c !== 'object' || c.r !== R.rod || !int(c.i, 0, 60000) || !R.t0) return; const e = passado(), l = c.i > (e + 6) * HZ ? null : abrirPoses(c); if (!l || !l.every(cabe)) { rede.conta.ruins++; return; }
    const ps = l[0].leve ? PASSO : 1; for (let i = 0; i < l.length; i++) { const k = c.i + i * ps, q = R.poses.get(k); if (!q || q.leve && !l[i].leve) R.poses.set(k, l[i]); } const u = c.i + (l.length - 1) * ps; if (u <= R.novo) return;
    /* idade da pose mais nova ao chegar e tempo entre chegadas: daí sai o atraso que cobre a rede deste momento */
    const a = performance.now(); if (R.chegou && !(ele && ele.pausa)) { R.vaos.push((a - R.chegou) / 1000); if (R.vaos.length > 24) R.vaos.shift(); } R.chegou = a; R.idades.push(clamp(e + 1 - u / HZ, 0, 3)); if (R.idades.length > 24) R.idades.shift(); R.novo = u;
  }
  const p90 = l => l.length ? [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * .9)] : 0;
  const par = new Float32Array(NF * 2), V30 = 30; const v3 = new T.Vector3();
  const atrasoBom = () => clamp(p90(R.idades) + Math.max(p90(R.vaos), CADA[R.pede]) - .04, .3, 3);
  function mostrarAmigo() {
    const VMAX = serra() ? 50 : V30, ANDA = serra() ? 36 : 14, agora = passado(), dt = clamp(agora - (R.quando ?? agora), .001, 1); R.quando = agora; // tempo de verdade: num quadro lento o amigo anda mais, e isso não é salto
    const bom = atrasoBom(); if (R.leve) { /* sem corpo na tela, o atraso muda de uma vez; subindo para corpo inteiro, espera as poses chegarem */ if (R.pede < 2 || (R.poses.get(Math.floor((agora - bom + 1) * HZ)) || { leve: true }).leve !== true) { if (Math.abs(bom - R.atraso) > .15) R.alvo = null; R.atraso = bom; } } else R.atraso += clamp((bom - R.atraso) * dt * 1.2, -.15 * dt, .5 * dt);
    const f = (agora - R.atraso + 1) * HZ, i = Math.floor(f); let a = -1, b = -1; for (let k = i; k > i - 40 && k >= 0; k--) if (R.poses.has(k)) { a = k; break; } for (let k = i + 1; k < i + 40; k++) if (R.poses.has(k)) { b = k; break; } if (a < 0 && R.novo >= 0 && b < 0) a = R.novo; if (a < 0) a = b; if (a < 0) return;
    if (R.poses.size > 90) for (const k of R.poses.keys()) if (k < a - 40) R.poses.delete(k); /* guarda 3 s para trás: o atraso pode crescer */ const A = R.poses.get(a), Bp = b > 0 ? R.poses.get(b) : A; if (!A) return; let u = b > a ? clamp((f - a) / (b - a), 0, 1) : 0, x, y, z;
    const longe = Math.hypot(Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]) > Math.max(4, VMAX * Math.max(1, b - a) / HZ); if (longe) u = 0; x = A[0] + (Bp[0] - A[0]) * u; y = A[1] + (Bp[1] - A[1]) * u; z = A[2] + (Bp[2] - A[2]) * u;
    const lv = !!A.leve, Bc = Bp.leve ? A : Bp; R.leve = lv; if (b < 0) { const pp = lv ? PASSO * 3 : 2, c = R.poses.get(a - pp), dep = Math.max(0, f - a) / HZ; if (c) { const q = (lv ? Math.min(dep, 2.5) : .3 * (1 - Math.exp(-dep / .3))) * HZ / pp, vx = (A[0] - c[0]) * q, vz = (A[2] - c[2]) * q; if (Math.hypot(vx, vz) < (lv ? 25 : 5)) { x += vx; z += vz; } } } // faltou sinal: segue no embalo e para em 0,3 s; fora da tela, segue no mesmo ritmo por até 2,5 s, para a distância do painel não errar
    /* o que saltaria na tela vira um resto que some aos poucos; volta ao checkpoint é longe de verdade: some e aparece lá */
    if (R.alvo) { const dx = x - R.alvo[0], dy = y - R.alvo[1], dz = z - R.alvo[2], d = Math.hypot(dx, dy, dz); if (d > 9 + VMAX * dt) { R.erro = [0, 0, 0]; R.corte = .3; } else if (d > ANDA * dt + .12 && !(dy < 0 && Math.hypot(dx, dz) < ANDA * dt + .12 && -dy < VMAX * dt + .12)) { R.erro[0] -= dx; R.erro[1] -= dy; R.erro[2] -= dz; } }
    R.alvo = [x, y, z]; if (lv) R.erro = [0, 0, 0]; const er = Math.hypot(...R.erro), k = er > 0 ? Math.max(0, 1 - Math.min(1 - Math.exp(-dt * 5), 7 * dt / er)) : 0; for (let j = 0; j < 3; j++) R.erro[j] *= k; /* no máximo 7 m/s a mais: alcança o lugar certo correndo, sem disparar */ const s = [x + R.erro[0], y + R.erro[1], z + R.erro[2]]; R.vis = s; R.corte = Math.max(0, R.corte - dt); R.f = f;
    if (corpoOk && lv) corpo.root.visible = false; else if (corpoOk) { par.set(A, 0); par.set(Bc, NF); for (let j = 0; j < 3; j++) par[j] = par[NF + j] = s[j]; corpo.posarFita(par, 0, NF, u); const c = camera.position; corpo.root.visible = R.corte <= 0 && !R.saiu && Math.hypot(c.x - s[0], c.y - s[1] - 1, c.z - s[2]) > 1.1; }
  }
  /* quanto preciso saber dele agora. Desce só depois de 2,5 s sem precisar, para não ficar trocando */
  function precisar() {
    const a = performance.now(), v = R.vis, p = P.p, d = v ? Math.hypot(v[0] - p.x, v[1] - p.y, v[2] - p.z) : 0, painelAberto = onde === 'fim' && $('amigo').classList.contains('on') || g.modo === 'pause'; let n = !v || onde === 'conta' || passado() < 3 ? 2 : painelAberto ? 0 : R.tela && d < 90 || d < 10 ? 2 : d < 30 ? 1 : 0;
    if (n >= R.pede) R.vistoAte = a + 2500; if (n > R.pede) { R.pede = n; R.vaos = []; pressa = true; } else if (n < R.pede && (a > R.vistoAte || painelAberto)) { R.pede = n; R.vaos = []; R.vistoAte = a + 2500; R.atraso = Math.max(R.atraso, atrasoBom()); R.alvo = null; R.corte = Math.max(R.corte, .1); /* fora da tela: o atraso cresce de uma vez, antes de as mensagens rarearem */ }
  }
  const minhaZ = f => { const a = R.meus.get(Math.floor(f)), b = R.meus.get(Math.floor(f) + 1); return a ? a[2] + ((b || a)[2] - a[2]) * (f % 1) : P.p.z; };
  /* posição: compara os dois no mesmo instante da corrida, o que está na tela */
  function painel(dt) {
    const n = $('amN'), v = R.vis; if (v && !R.saiu && R.corte <= 0) { camera.updateMatrixWorld(); v3.set(v[0], v[1] + 2.05, v[2]).project(camera); const on = R.tela = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; n.style.display = on ? 'block' : 'none'; if (on) n.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; } else n.style.display = 'none';
    if ((R.hudT -= dt) > 0) return; R.hudT = .2; const no = ele ? ele.nome : 'Amigo', q = dele(); if (n.textContent !== no) n.textContent = no; let h = '';
    if (q && q.t !== null) h = `<b>2º</b> ${nome()} já chegou`; else if (q || R.saiu) h = `<b>1º</b> ${nome()} ${R.saiu ? 'saiu' : 'parou'}`; else if (!v) h = `esperando ${nome()}`;
    else { const d = v[2] - minhaZ(R.f), m = Math.round(Math.abs(d)); R.lider = Math.abs(d) < .3 && R.lider !== undefined ? R.lider : d >= 0; h = `<b>${R.lider ? 1 : 2}º</b> ${m ? `${m} m ${R.lider ? 'à frente' : 'atrás'}` : 'lado a lado'}${R.sumiu ? ' · sem sinal' : ele && ele.pausa ? ' · pausou' : ''}`; }
    if ($('amH').innerHTML !== h) $('amH').innerHTML = h; if (v) $('amP').style.left = (q && q.t !== null ? 100 : clamp((-1.5 - v[2]) / (-1.5 - g.fimZ()), 0, 1) * 100).toFixed(1) + '%';
  }
  /* chamado pelo jogo no fim de cada quadro */
  function quadro(dt) { if (!R || !R.t0) return; if (onde === 'conta') contagem(); fotografar(); mostrarAmigo(); if (onde === 'conta' || onde === 'corre') painel(dt); precisar(); }

  /* ---------- batida: roda mesmo sem imagem na tela ---------- */
  function bater() {
    const a = Date.now(), vao = a - ultTique; ultTique = a; if (ele && vao > 2000) ele.visto += vao; // quem dormiu fui eu
    if (onde === 'fora' || onde === 'inicio') return; const pz = onde === 'corre' && g.modo === 'pause'; if (pz !== pausado) { pausado = pz; pressa = true; }
    /* de quanto em quanto tempo falar. Sozinho na sala: nada, só responde a quem chega */
    const cada = pressa ? 250 : onde === 'ligando' ? 1500 : onde === 'sala' ? dono ? lugar ? 10000 : Infinity : rel.n < 6 ? 250 : 6000 : onde === 'carrega' ? !dono && rel.n < 6 ? 250 : 2000 : onde === 'conta' ? 500 : onde === 'corre' && g.modo === 'pause' ? 3000 : recemChegado() ? CADA[ele ? ele.s : 2] * 1000 : acabou() ? 6000 : 3000;
    if (performance.now() - ultEnv >= cada - 5) mandar();
    if ((onde === 'sala' || onde === 'fim') && a - mexeu > PARADA) { encerrar('A sala fechou por falta de uso.'); return; }
    if (ele && lugar && a - ele.visto > (onde === 'carrega' ? CARGA : onde === 'sala' ? NA_SALA : SEM_SINAL)) {
      if (onde === 'sala') { if (dono) { lugar = ''; ele = null; zeraSala(); msg = 'Seu amigo ficou sem sinal. O convite continua valendo.'; desenhar(); } else encerrar('A sala ficou sem sinal.'); return; }
      if (onde === 'carrega') { encerrar(`${ele.nome} ficou sem sinal antes da largada.`); return; }
      if (R && !R.sumiu && !R.saiu) { R.sumiu = true; if (onde === 'corre') g.toast(`${nome()} ficou sem sinal`, 'termine a sua corrida'); andar(); desenhar(); }
    }
    if (onde === 'carrega' && a - desde > CARGA + 30000) { encerrar('A largada não aconteceu. Tentem de novo.'); return; }
    if (onde === 'corre' && g.modo === 'pause' && g.resta() - (passado() - R.ultP) <= 0) g.esgotar();
    andar(); if (onde === 'fim' && $('amigo').classList.contains('on') && !acabou()) desenhar();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && (onde === 'conta' || onde === 'corre' || onde === 'fim')) mandar(); /* avisa que parou de olhar */ if (!document.hidden && onde !== 'fora' && onde !== 'inicio') { bater(); rede.acordar(); } });
  addEventListener('pagehide', () => { if (onde !== 'fora' && onde !== 'inicio') mandar(true); });

  /* ---------- entrar, criar e sair ---------- */
  const leMeu = turma.le, euFase = s => ({ l: pode(s.l) ? s.l : 0, d: DIFS.includes(s.d) ? s.d : 'normal' });
  /* quem convida precisa de nome; quem foi convidado pode entrar sem escrever nada */
  function eusou(convidado) {
    const c = $('amNome'), n = nomeOk(c ? c.value : leMeu().nome || g.save.apelido); if (!n && !convidado) { copiado = ''; msg = 'Escreva o seu nome primeiro.'; recado(); if (c) c.focus(); return false; }
    const f = $('amFase') ? { l: +$('amFase').value, d: $('amDif').value } : euFase(leMeu()); eu = { nome: n || 'Convidado', pes: g.save.pessoa, tra: g.save.traje, ...f }; turma.grava(n ? { nome: n, ...f } : f); return true;
  }
  const recado = () => { const e = $('amM'); if (e) { e.textContent = copiado || msg; e.style.color = copiado ? '#8fe08a' : '#ff9b8c'; } };
  async function conectar(c, d) {
    dono = d; cod = c; lugar = ''; ele = null; R = null; rel = rede.Relogio(); ecos = []; ultEst = ''; msg = ''; copiado = ''; quer = ''; casado = recusa = verCod = verPes = false; esc = { l: eu.l, d: eu.d, eq: false, n: d ? [1, 1, 1] : [0, 0, 0] }; ultRod = ini = ped = pedN = negN = 0; if (!d) alvo = ''; largarChamada(); ultEnv = 0; pressa = true; const vez = ++tentativa; ir('ligando');
    try { await rede.abrir(c, receber); } catch (e) { if (vez !== tentativa) return; console.warn('corrida com amigo:', e.message); encerrar('Corrida com amigo indisponível agora. O resto do jogo funciona normalmente.', true); return; }
    if (vez !== tentativa || onde !== 'ligando') return; ultTique = Date.now(); clearInterval(tique); tique = setInterval(bater, 50); if (d) { ir('sala'); if (alvo && turma.online(alvo)) turma.chamar(alvo, { cod, l: eu.l, d: eu.d }); else { if (alvo) turma.chamar(alvo, { cod, l: eu.l, d: eu.d }); convidar(true); } return; }
    /* quem criou pode estar no aplicativo de mensagens, com o jogo dormindo: avisa cedo, mas continua procurando */
    setTimeout(() => { if (vez === tentativa && onde === 'ligando') { msg = 'Ainda não achei a sala. Peça para o seu amigo voltar para o jogo e deixar ele aberto na tela.'; desenhar(); } }, 7000);
    setTimeout(() => { if (vez === tentativa && onde === 'ligando') encerrar('Não achei a sala deste convite. Peça para o seu amigo abrir o jogo e tente de novo.', true); }, 60000);
  }
  /* fecha tudo o que é do modo; o jogo repõe o progresso de verdade */
  function sair() {
    if (onde === 'fora') return; const rodando = onde !== 'inicio', adeus = rodando && rede.ligado ? { e: { ...estado(), sai: true } } : null; onde = 'fora'; turma.parar(); alvo = ''; tentativa++; clearInterval(tique); if (corpo) corpo.root.visible = false; $('amN').style.display = 'none'; $('amC').classList.remove('on'); $('amH').textContent = ''; R = null; ele = null; lugar = ''; ped = ini = 0; pedidos(); g.repor(); const v = tentativa; let k = 0, foi = 0; const parte = () => { if (v !== tentativa) return; if (adeus && rede.enviar(adeus)) foi++; if (adeus && foi < 3 && ++k < 12) setTimeout(parte, 150); else setTimeout(() => { if (v === tentativa) rede.fechar(); }, 150); }; if (rodando) parte(); // o aviso de saída vai três vezes, porque uma pode se perder, e só então a conexão fecha
  }
  function encerrar(m, denovo) { const c = denovo && !dono ? cod : ''; sair(); g.menu(); msg = m; ir('inicio', c); }
  function ir(o, c) { onde = o; saindo = ''; mexeu = Date.now(); if (o === 'inicio') turma.ver(); if (o === 'inicio' || o === 'ligando' || o === 'sala' || o === 'carrega') g.abrir('amigo'); desenhar(c); }
  const base = () => location.origin + location.pathname, link = () => `${base()}?corrida=${cod}`;

  /* ---------- convites ---------- */
  /* o convite de amizade vai depois do #, que não é mandado para o servidor da página */
  const linkAmizade = k => `${base()}#amigo=${k}.${turma.eu}.${encodeURIComponent(turma.le().nome || '').replace(/[!'()*.~]/g, x => '%' + x.charCodeAt(0).toString(16))}`;
  /* entende o link inteiro ou só o código */
  function lerConvite(q) {
    q = String(q || '').trim(); let m = /[?&]corrida=([A-Za-z0-9]{5})(?![A-Za-z0-9])/.exec(q); if (m && rede.COD.test(m[1].toUpperCase())) return { cod: m[1].toUpperCase() };
    m = /#amigo=([a-z0-9]{24})\.([a-z0-9]{16})\.?([^\s]*)/.exec(q); if (m) { let n = ''; try { n = nomeOk(decodeURIComponent(m[3])); } catch (e) {} return { k: m[1], p: m[2], n }; }
    m = q.toUpperCase().replace(/[^A-Z0-9]/g, ''); return !/[/:#]/.test(q) && rede.COD.test(m) ? { cod: m } : null;
  }
  /* compartilha pelo celular; sem essa opção, copia. Devolve se o link saiu daqui */
  async function mandarLink(texto, url) {
    if (navigator.share) try { await navigator.share({ title: 'Salto Urbano', text: texto, url }); return 'mandou'; } catch (e) { if (e.name === 'AbortError') return ''; }
    try { await navigator.clipboard.writeText(url); return 'copiou'; } catch (e) { return 'falhou'; }
  }
  const mostrarLink = url => { copiado = ''; msg = 'Não deu para copiar sozinho. Copie o link abaixo:'; recado(); const i = document.createElement('input'); i.readOnly = true; i.value = url; $('amM').after(i); i.select(); };
  /* sozinho: logo depois de criar a sala, se o navegador ainda aceitar o toque no botão Convidar */
  async function convidar(sozinho) {
    if (sozinho && !(navigator.share && navigator.userActivation && navigator.userActivation.isActive)) return; const c = cod, r = await mandarLink(`${eu.nome} te chamou para uma corrida no Salto Urbano. Toque no link e entre.`, link()); if (onde !== 'sala' || cod !== c || !r) return;
    if (r === 'falhou') { mostrarLink(link()); return; } msg = ''; copiado = r === 'copiou' ? 'Link copiado. Mande para o seu amigo.' : 'Convite enviado. Deixe o jogo aberto aqui.'; desenhar();
  }
  async function convidarAmizade() {
    if (!eusou()) return; const k = turma.laco(), url = linkAmizade(k), r = await mandarLink(`${eu.nome} quer te adicionar no Salto Urbano, para vocês correrem juntos. Toque no link e aceite.`, url); if (!r) return; const e = turma.guarda({ k, p: '', n: '' }); if (onde !== 'inicio') return;
    if (e) { copiado = ''; msg = e; recado(); return; } if (r === 'falhou') { mostrarLink(url); return; } msg = ''; copiado = r === 'copiou' ? 'Link copiado. Mande para o seu amigo.' : 'Convite enviado. Ele entra na lista quando vocês dois estiverem com o jogo aberto.'; recado();
  }
  /* amizade feita dentro da sala: os dois tocam, e vale o laço de quem criou a sala */
  function casar() { if (casado || !quer || !ele || !ele.am || !ele.pid) return; casado = true; const e = turma.guarda({ k: dono ? quer : ele.am, p: ele.pid, n: ele.nome }); if (e) { copiado = ''; msg = e; } pressa = true; desenhar(); }
  const amizade = () => {
    if (!ele || !ele.pid || R && (R.saiu || R.sumiu)) return ''; if (casado) return `<p class="nota">${nome()} está na sua lista de amigos.</p>`; if (quer) return `<p class="nota">Pedido enviado. Falta ${nome()} aceitar.</p>`;
    return ele.am ? `<button class="btn" id="amAdd">Aceitar amizade de ${nome()}</button>` : turma.tem(ele.pid) ? '' : `<button class="btn alt" id="amAdd">Adicionar aos amigos</button>`;
  };
  const ligarAmizade = () => { if ($('amAdd')) $('amAdd').onclick = () => { g.audio(); if (!ele || quer) return; quer = ele.am || turma.laco(); pressa = true; casar(); desenhar(); }; };

  /* ---------- chamada de um amigo, que chega pelo jogo ---------- */
  const livre = () => onde === 'fora' ? g.modo === 'menu' : onde === 'inicio' || (onde === 'sala' || onde === 'ligando') && dono && !ele;
  function receberChamada(a, q) {
    if (!livre() || recusados.has(q.cod) || q.cod === cod && onde !== 'fora' && onde !== 'inicio') return; const nova = !chamado || chamado.cod !== q.cod; chamado = { ...q, k: a.k, visto: Date.now() }; if (!nova) return;
    const v = $('amV'); v.innerHTML = `<b>${escapa(a.n || 'Seu amigo')} te chamou</b><span>Fase ${q.l + 1} · ${LEVELS[q.l].name} · ${DIF[q.d].n}</span><button class="btn" id="amSim">Entrar</button><button class="btn alt" id="amNao">Agora não</button>`; v.classList.add('on'); try { g.som.cp(); } catch (e) {}
    $('amSim').onclick = () => { g.audio(); const c = chamado; if (!c) return; largarChamada(); sair(); g.menu(); $('amT').textContent = ''; pedido = null; eusou(true); conectar(c.cod, false); }; $('amNao').onclick = () => { g.audio(); const c = chamado; if (c) { recusados.add(c.cod); turma.negar(c.k, c.cod); } largarChamada(); };
    clearInterval(espia); espia = setInterval(() => { if (!chamado || !livre() || Date.now() - chamado.visto > 30000) largarChamada(); }, 500);
  }
  const recusados = new Set(); let espia = 0; function largarChamada() { chamado = null; clearInterval(espia); $('amV').classList.remove('on'); }

  /* ---------- lista de amigos ---------- */
  function mostrarTurma() {
    const l = turma.lista, on = l.filter(a => a.on), s = $('bAmigo').querySelector('span'), tx = on.length ? on.length > 1 ? `${on.length} amigos no jogo agora` : `${on[0].n || 'Um amigo'} está no jogo agora` : 'Ao vivo, cada um no seu celular'; if (s.textContent !== tx) s.textContent = tx;
    if (onde === 'sala' && dono && !ele) { desenhar(); return; } const c = $('amL'); if (!c || onde !== 'inicio') return;
    const h = l.length ? l.sort((a, b) => b.on - a.on || !a.p - !b.p).map(a => `<div class="am"><i class="${a.on ? 'on' : ''}"></i><div>${escapa(a.n || (a.p ? 'Amigo' : 'Convite enviado'))}<small>${a.p ? a.on ? 'no jogo agora' : 'fora do jogo' : 'falta abrir o link'}</small></div>${a.p ? `<button class="btn${a.on ? '' : ' alt'}" data-ch="${a.k}">Chamar</button>` : '<span></span>'}<button class="tira" data-ti="${a.k}" aria-label="Tirar ${escapa(a.n || 'convite')} da lista">${saindo === a.k ? '' : '×'}</button>${saindo === a.k ? `<button class="btn alt" style="grid-column:1/-1;margin:0 0 6px" data-sim="${a.k}">Tirar ${escapa(a.n || 'este convite')} da lista</button>` : ''}</div>`).join('') : '<p class="nota" style="margin:10px 0">Ninguém ainda. Adicione por aqui ou depois de uma corrida juntos.</p>';
    if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
  }
  function toqueNaLista(e) {
    const b = e.target.closest('button'); if (!b) return; g.audio(); const { ch, ti, sim } = b.dataset;
    if (ti) { saindo = saindo === ti ? '' : ti; mostrarTurma(); } if (sim) { saindo = ''; turma.tira(sim); mostrarTurma(); } if (ch && eusou()) { alvo = ch; conectar(rede.codigo(), true); }
  }

  /* ---------- telas ---------- */
  function desenhar(c) {
    const t = $('amT'), M = `<p id="amM" role="status">${escapa(msg)}</p>`, faseN = (l, d) => `Fase ${l + 1} · ${LEVELS[l].name} · ${DIF[d].n}`; if (onde === 'inicio') {
      const s = leMeu(), f = euFase(s), nomeC = `<label for="amNome">Seu nome</label><input id="amNome" maxlength="14" autocomplete="off" value="${escapa(nomeOk(s.nome || g.save.apelido))}">`, volta = '<button class="btn alt" id="amVolta" data-volta>Voltar</button>', aviso = '<p class="nota">A fase pode ser trocada depois, na sala. Correr com amigo não muda o seu progresso.</p>';
      /* no iPhone, o link abre no navegador, e não no jogo da tela de início: dá para levar o convite */
      const leva = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone ? '<details><summary>Joga pelo ícone na tela de início?</summary><p class="nota" style="margin:0">Copie o convite, abra o jogo pelo ícone e cole em Correr com amigo, Tenho um convite.</p><button class="btn alt" id="amLeva">Copiar convite</button></details>' : '', deLink = c || pedido;
      if (pedido) t.innerHTML = `<h2>Pedido de amizade</h2>${M}<p class="sub" style="margin:4px 0 8px">${escapa(pedido.n || 'Um amigo')} quer te adicionar para vocês correrem juntos.</p>${nomeC}<button class="btn gr" id="amAceita">Aceitar</button>${leva}<button class="btn alt" id="amVolta" data-volta>Agora não</button>`;
      else if (c) t.innerHTML = `<h2>Convite para correr</h2>${M}${msg ? '' : '<p class="sub" style="margin:4px 0 8px">Seu amigo está te esperando na sala.</p>'}${nomeC}<button class="btn gr" id="amEntra">Entrar na corrida</button>${aviso}${leva}${volta}`;
      else t.innerHTML = `<h2>Correr com amigo</h2>${M}${nomeC}<div class="duo"><div><label for="amFase">Fase</label><select id="amFase">${FASES.map(i => `<option value="${i}"${i === f.l ? ' selected' : ''}>${i + 1} · ${LEVELS[i].name}</option>`).join('')}</select></div><div><label for="amDif">Dificuldade</label><select id="amDif">${DIFS.map(k => `<option value="${k}"${k === f.d ? ' selected' : ''}>${DIF[k].n}</option>`).join('')}</select></div></div>
<button class="btn gr" id="amCria">Convidar amigo</button><p class="nota">Manda um link. Seu amigo toca nele e entra, sem código.</p>
<div class="cx"><h3>Meus amigos</h3><div id="amL"></div><button class="btn alt" id="amMais">Adicionar amigo</button></div>
<details id="amD"><summary>Tenho um convite</summary><label for="amCod">Link ou código</label><input id="amCod" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cole aqui"><button class="btn alt" id="amEntra">Usar convite</button></details>${aviso}${volta}`;
      t.dataset.h = ''; recado(); mostrarTurma(); if ($('amL')) $('amL').onclick = toqueNaLista;
      $('amVolta').onclick = () => { g.audio(); pedido = null; limparLink(); sair(); g.menu(); }; if ($('amCria')) $('amCria').onclick = () => { g.audio(); alvo = ''; if (eusou()) conectar(rede.codigo(), true); }; if ($('amMais')) $('amMais').onclick = () => { g.audio(); convidarAmizade(); };
      if ($('amEntra')) $('amEntra').onclick = () => { g.audio(); const q = c ? { cod: c } : lerConvite($('amCod').value); if (!q) { copiado = ''; msg = 'Cole o link do convite inteiro ou escreva as 5 letras e números do código.'; recado(); return; } if (q.cod) { if (eusou(true)) conectar(q.cod, false); return; } eusou(true); pedido = q; msg = copiado = ''; desenhar(); };
      if ($('amAceita')) $('amAceita').onclick = () => { g.audio(); eusou(true); const q = pedido, e = turma.guarda(q); pedido = null; limparLink(); msg = e; copiado = e ? '' : `${q.n || 'Seu amigo'} está na sua lista de amigos.`; desenhar(); };
      if ($('amLeva')) $('amLeva').onclick = async () => { const u = pedido ? location.href : `${base()}?corrida=${c}`; try { await navigator.clipboard.writeText(u); msg = ''; copiado = 'Convite copiado. Agora abra o jogo pelo ícone e cole.'; recado(); } catch (e) { mostrarLink(u); } };
      return;
    }
    if (onde !== 'sala' && onde !== 'fim') t.dataset.h = '';
    if (onde === 'ligando') t.innerHTML = `<h2>${dono ? 'Criando a sala…' : 'Entrando na sala…'}</h2><p class="sub">${dono ? 'Um instante.' : 'Procurando o seu amigo.'}</p>${M}<button class="btn alt" id="amSai" data-volta>Cancelar</button>`;
    else if (onde === 'sala') {
      const cheia = !!ele, longe = cheia && (ele.sl < ultRod || ele.rod), pronta = podeLargar();
      const am = alvo && turma.lista.find(a => a.k === alvo), na = am ? escapa(am.n || 'seu amigo') : '', espera = am ? recusa ? `${na} ${recusa}` : am.on ? `chamando ${na}…` : `${na} está fora do jogo` : 'esperando seu amigo entrar', forte = !am || recusa || !am.on, op = (l, v) => l.map(([i, n]) => `<option value="${i}"${i === v ? ' selected' : ''}>${escapa(n)}</option>`).join(''), gr = g.guardaRoupa();
      const h = `<h2>Sala da corrida</h2><div class="vs"><div class="on">${escapa(eu.nome)}<small>você</small></div><div class="${cheia && !longe ? 'on' : ''}">${cheia ? nome() : '…'}<small>${cheia ? longe ? 'vendo o placar' : 'na sala' : espera}</small></div></div><p id="amM" role="status"></p>
<div class="duo"><div><label for="amFase" style="margin-top:0">Fase</label><select id="amFase">${op(FASES.map(i => [i, `${i + 1} · ${LEVELS[i].name}`]), esc.l)}</select></div><div><label for="amDif" style="margin-top:0">Dificuldade</label><select id="amDif">${op(DIFS.map(k => [k, DIF[k].n]), esc.d)}</select></div></div><label class="marca"><input type="checkbox" id="amEq"${esc.eq ? ' checked' : ''}><span>Valer habilidades e acessórios de cada um</span></label>
${dono && !cheia ? `<button class="btn gr${forte ? '' : ' alt'}" id="amShare">${navigator.share ? 'Mandar convite' : 'Copiar convite'}</button><p class="nota">Deixe o jogo aberto. Seu amigo toca no link e entra.</p><details id="amD"${verCod ? ' open' : ''}><summary>Seu amigo não consegue abrir o link?</summary><p class="nota" style="margin:0">No jogo dele: Correr com amigo, Tenho um convite. O código é</p><div class="cod" aria-label="Código da sala">${cod}</div></details>` : ''}
${cheia ? `<button class="btn gr" id="amLarga" ${pronta && !ini ? '' : 'disabled'}>${longe ? `Esperando ${nome()} voltar…` : ini ? 'Começando…' : pronta ? 'Começar corrida' : 'Acertando os relógios…'}</button><p class="nota">Os dois podem trocar a fase e começar.</p>` : ''}${amizade()}
<details id="amPes"${verPes ? ' open' : ''}><summary>Meu personagem</summary><div class="duo" style="grid-template-columns:1fr 1fr"><div><label for="amP1" style="margin-top:0">Quem</label><select id="amP1">${op(gr.pessoa, eu.pes)}</select></div><div><label for="amP2" style="margin-top:0">Roupa</label><select id="amP2">${op(gr.traje, eu.tra)}</select></div></div></details><button class="btn alt" id="amSai" data-volta>Sair da sala</button>`;
      if (t.dataset.h !== h || !$('amEq')) { const f = document.activeElement && document.activeElement.id; t.innerHTML = h; t.dataset.h = h; if (f && /^am/.test(f) && $(f) && matchMedia('(pointer:fine)').matches) $(f).focus({ preventScroll: true }); } recado(); ligarAmizade(); if ($('amShare')) $('amShare').onclick = () => { g.audio(); convidar(); }; if ($('amD')) $('amD').ontoggle = () => { verCod = $('amD').open; }; $('amPes').ontoggle = () => { verPes = $('amPes').open; };
      const muda = () => { mexeu = Date.now(); const l = +$('amFase').value, d = $('amDif').value; if (!pode(l) || !DIFS.includes(d)) return; [l, d, $('amEq').checked].forEach((v, i) => { const k = ['l', 'd', 'eq'][i]; if (esc[k] !== v) { esc[k] = v; esc.n[i]++; } }); eu.l = l; eu.d = d; turma.grava({ l, d }); msg = copiado = ''; pressa = true; desenhar(); }; for (const i of ['amFase', 'amDif', 'amEq']) $(i).onchange = muda;
      for (const i of ['amP1', 'amP2']) $(i).onchange = () => { mexeu = Date.now(); eu.pes = $('amP1').value; eu.tra = $('amP2').value; g.vestir(eu.pes, eu.tra); pressa = true; };
      if ($('amLarga')) $('amLarga').onclick = () => { g.audio(); if (onde !== 'sala' || !podeLargar()) return; msg = copiado = ''; if (dono) carregar(ultRod + 1, esc.l, esc.d, esc.eq); else { ini = ultRod + 1; pressa = true; desenhar(); setTimeout(() => { if (onde === 'sala' && ini) { ini = 0; desenhar(); } }, 9000); } };
    } else if (onde === 'carrega') t.innerHTML = `<h2>Preparando a corrida</h2><p class="sub">${faseN(R.l, R.d)}</p><div class="vs"><div class="${R.pronto ? 'on' : ''}">${escapa(eu.nome)}<small>${R.pronto ? 'pronto' : 'carregando a fase…'}</small></div><div class="${ele && ele.pronto && ele.rod === R.rod ? 'on' : ''}">${nome()}<small>${ele && ele.pronto && ele.rod === R.rod ? 'pronto' : 'carregando a fase…'}</small></div></div><button class="btn alt" id="amSai" data-volta>Sair</button>`;
    else if (onde === 'fim' && $('amigo').classList.contains('on')) telaPlacar(t, faseN);
    if ($('amSai')) $('amSai').onclick = () => { g.audio(); limparLink(); sair(); g.menu(); };
  }
  /* o mesmo cálculo nos dois aparelhos: menor tempo vence; quem não chegou perde; se ninguém chegou, ninguém vence */
  function placarDe(a, b) { if (!b || a.t === null && b.t === null) return a.t !== null ? 1 : 0; if (a.t === null) return -1; if (b.t === null) return 1; return Math.sign(b.t - a.t); }
  const moedas = (m, k) => !k || !k.de && !k.ganho ? '' : `<p class="sub" id="amMo" style="margin:4px 0;color:#ffd23f">${m.t !== null ? `+${k.ganho} moedas no seu saldo <small>(${k.got} de ${k.de} na pista)</small>` : `Sem moedas: elas só contam para quem chega ao fim`}${k.fichas ? `<br>+${k.fichas} ${k.fichas > 1 ? 'fichas novas' : 'ficha nova'} para a loja` : ''}</p>`;
  function telaPlacar(t, faseN) {
    const m = R.meu, q = dele(), fim = acabou(), v = fim ? placarDe(m, q) : 0, fora = R.saiu || R.sumiu; let tit, sub = '';
    if (!fim) { tit = m.t !== null ? 'Você chegou!' : 'Fim da sua corrida'; const z = R.vis ? clamp(Math.round((-1.5 - R.vis[2]) / (-1.5 - g.fimZ()) * 100), 0, 99) : 0; sub = `${nome()} ainda está correndo: ${z}% do percurso`; }
    else { tit = v > 0 ? 'Você venceu!' : v < 0 ? `${nome()} venceu!` : q && m.t !== null ? 'Empate!' : 'Ninguém chegou'; sub = q && q.t !== null && m.t !== null && v ? `por ${(Math.abs(q.t - m.t) / 1000).toFixed(2).replace('.', ',')} s` : !q ? `${nome()} ${R.saiu ? 'saiu da corrida' : 'ficou sem sinal'}` : ''; }
    if (fim && !R.viu) R.viu = Date.now();
    const cx = (n, r, w, cur) => `<div class="${w ? 'g' : ''}">${n}<b>${r ? r.t !== null ? tempo(r.t) : 'Não chegou' : cur}</b><small>${r && r.t === null ? `parou em ${r.p}% do percurso` : r ? 'tempo final' : ''}</small></div>`, prox = FASES[(FASES.indexOf(R.l) + 1) % FASES.length], livre2 = fim && !fora;
    /* revanche e próxima fase valem quando os dois escolhem a mesma coisa */
    const meuQ = R.rev > R.rod, eleQ = ele && ele.rev > R.rod, nq = (l, d) => l === R.l && d === R.d ? 'quer revanche' : `quer correr a fase ${l + 1}, ${escapa(LEVELS[l].name)}`, igual = meuQ && eleQ && ele.pl === R.pl && ele.pd === R.pd, q2 = pedeEle(), foiSala = fim && ele && ele.sl >= R.rod;
    const rec = foiSala ? `${nome()} voltou para a sala.` : livre2 ? eleQ && !igual ? `${nome()} ${nq(ele.pl, ele.pd)}!` : meuQ ? `Esperando ${nome()} aceitar…` : '' : q2 ? `${nome()} ${QUER[q2]}.` : ped ? `Esperando ${nome()} aceitar…` : '', aceita = livre2 && !foiSala && eleQ && !igual || q2;
    const bt = (id, l, tx, sub) => `<button class="btn" id="${id}" ${livre2 && !foiSala && !(meuQ && R.pl === l && R.pd === R.d) ? '' : 'disabled'}>${tx}${sub ? `<small>${sub}</small>` : ''}</button>`;
    const h = `<h2>${tit}</h2><p class="sub" style="margin:4px 0">${faseN(R.l, R.d)}</p><p class="sub" style="margin:4px 0">${sub}</p><div class="vs" id="amPl">${cx(escapa(eu.nome), m, fim && v > 0, '')}${cx(nome(), q, fim && v < 0, R.saiu ? 'Saiu' : R.sumiu ? 'Sem sinal' : 'Na pista')}</div>${moedas(m, R.ganho)}<p id="amM" role="status" style="color:#8fe08a">${rec}</p>${aceita ? '<button class="btn gr" id="amAc">Aceitar</button>' : ''}
<div class="par">${bt('amRev', R.l, 'Revanche', 'mesma fase')}${bt('amProx', prox, prox > R.l ? 'Próxima fase' : 'Fase 1', escapa(LEVELS[prox].name))}</div>${!R.saiu || dono ? `<button class="btn alt" id="amTroca">${R.saiu ? 'Voltar para a sala' : ped === 2 ? 'Cancelar pedido' : 'Escolher outra fase'}</button>` : ''}${amizade()}<button class="btn alt" id="amSai" data-volta>Sair da corrida</button>`;
    if (t.dataset.h === h && $('amRev')) return; t.dataset.h = h; t.innerHTML = h; ligarAmizade();
    const propor = (l, d) => { g.audio(); if (!acabou() || R.saiu || R.sumiu) return; R.rev = R.rod + 1; R.pl = l; R.pd = d; pressa = true; andar(); desenhar(); }; $('amRev').onclick = () => propor(R.l, R.d); $('amProx').onclick = () => propor(prox, R.d);
    if ($('amAc')) $('amAc').onclick = () => { if (acabou()) propor(ele.pl, ele.pd); else { g.audio(); pedir(ele.pq); } };
    if ($('amTroca')) $('amTroca').onclick = () => { g.audio(); if (R.saiu) { lugar = ''; ele = null; zeraSala(); voltarSala('Seu amigo saiu. O convite continua valendo.'); } else if (acabou()) voltarSala(); else pedir(2); };
  }
  function placar() { if (onde !== 'fim') return; $('amT').dataset.h = ''; g.abrir('amigo'); desenhar(); }
  const limparLink = () => { if (/[?&]corrida=|#amigo=/.test(location.href)) try { history.replaceState(null, '', location.pathname); } catch (e) {} };
  $('bAmigo').onclick = () => { g.audio(); msg = copiado = ''; pedido = null; ir('inicio'); };
  /* convite aberto por link: mostra um botão só, e nada conecta antes do toque. Quem já tem amigos na lista passa a ser visto por eles */
  function convite() { const q = lerConvite(location.href); if (q) { msg = copiado = ''; pedido = q.k ? q : null; ir('inicio', q.cod); } turma.vigiar(); }
  addEventListener('hashchange', () => { if (/#amigo=/.test(location.hash) && (onde === 'inicio' || onde === 'fora' && g.modo === 'menu')) convite(); });
  return { quadro, passou, terminou, placar, sair, convite, rede, receber, get onde() { return onde; }, get esc() { return esc; }, get R() { return R; }, get ele() { return ele; }, get rel() { return rel; }, get corpo() { return corpo; }, passado, bater, placarDe, lerEstado, lerConvite, turma, livre, vaiVolta: p => abrirPoses({ d: embrulha([p, p, p], escala()) })[1] };
};
}
