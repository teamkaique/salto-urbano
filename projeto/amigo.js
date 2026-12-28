/* Corrida com amigo: sala, largada combinada, o corpo do amigo na tela, placar e revanche.
   Cada aparelho repete o seu estado inteiro em toda mensagem. Perder uma não trava nada: a próxima traz tudo de novo.
   Quem cria a sala é o dono: ele guarda o lugar do convidado, marca a hora da largada e o relógio dele vale para os dois. */
{
const HZ = 12, NF = 104, NB = 95, POR_MSG = 8, SEM_SINAL = 20000, CARGA = 60000, NA_SALA = 90000, PARADA = 9e5;
const cria = (tag, html, pai, id) => { const e = document.createElement(tag); e.innerHTML = html; if (id) e.id = id; pai.appendChild(e); return e; };
cria('style', `
#amigo .panel{max-width:600px}#amigo label{display:block;text-align:left;font-size:17px;font-weight:700;margin:12px 0 4px;color:#ffe3c2}
#amigo input,#amigo select{width:100%;height:50px;padding:0 14px;border-radius:10px;border:2px solid rgba(255,255,255,.3);background:#11142a;color:#fff;font:600 19px "Barlow Condensed",sans-serif;user-select:text;-webkit-user-select:text}
#amigo input:focus-visible,#amigo select:focus-visible{outline:3px solid #fff;outline-offset:2px}#amCod{text-transform:uppercase;letter-spacing:5px}
#amigo .cx{background:rgba(20,24,52,.92);border:2px solid rgba(255,255,255,.14);border-radius:12px;padding:6px 16px 14px;margin:0 0 12px}#amigo .cx h3{font:19px/1.1 Bungee,sans-serif;margin:12px 0 0;text-align:left}
#amM{min-height:26px;margin:4px 0 10px;font-size:18px;font-weight:700;color:#ff9b8c}#amigo .cod{font:clamp(40px,12vw,64px)/1 Bungee,sans-serif;letter-spacing:6px;color:#ffd23f;margin:8px 0;user-select:text;-webkit-user-select:text}
#amigo .vs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}#amigo .vs div{min-height:76px;padding:12px 8px;border-radius:12px;background:rgba(20,24,52,.92);border:2px solid rgba(255,255,255,.14);font-size:22px;font-weight:700;overflow-wrap:anywhere}#amigo .vs div.on{border-color:var(--teal)}#amigo .vs small{display:block;font-size:15px;font-weight:600;opacity:.85}
#amigo .vs .g{border-color:#ffd23f}#amigo .vs b{display:block;font:26px/1.2 Bungee,sans-serif}#amigo .btn:disabled{opacity:.45;cursor:not-allowed}
#amN{position:fixed;left:0;top:0;pointer-events:none;display:none;padding:1px 9px;border-radius:7px;background:rgba(13,16,36,.72);color:#9fe0ff;font-size:16px;font-weight:700;white-space:nowrap}
#amP{position:absolute;top:50%;left:0;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#59c8ff;box-shadow:0 0 0 2px #0d1024;display:none}
#amH{display:none;font-size:18px;font-weight:700;line-height:1.1;text-align:center;text-shadow:0 1px 3px #000}#amH b{font:22px/1 Bungee,sans-serif;color:#ffd23f}body.amigo #amH,body.amigo #amP{display:block}
#amC{position:fixed;inset:0;display:none;align-items:center;justify-content:center;pointer-events:none;z-index:3;font:clamp(90px,30vw,190px)/1 Bungee,sans-serif;text-shadow:0 7px 0 var(--acc),0 0 30px rgba(0,0,0,.6)}#amC.on{display:flex}
body:has(#amigo.on) #hud{visibility:hidden}#pAmigo{display:none}body.amigo #pAmigo{display:block}body.amigo #bRestart,body.amigo #bAfina,body.amigo #bExp,body.amigo #bImp,body.amigo #ajCod{display:none}
body:has(.ov.on) #amN,body.fim #amN,body:has(.ov.on) #amC{display:none!important}
@media(max-width:600px){#amH{font-size:16px;max-width:92px;margin:0 auto}#amH b{display:block}}.dst #bAmigo{background:linear-gradient(115deg,#3b63d8,#27398f)}`, document.head);
cria('div', '<div class="panel" id="amT"></div>', document.body, 'amigo').className = 'ov';
document.body.insertBefore(cria('div', '', document.body, 'amN'), document.getElementById('hud')); /* o nome passa por trás do painel */ cria('div', '', document.body, 'amC').setAttribute('role', 'status');

/* g: o que o modo precisa do jogo (a ponte fica no fim de jogo.js) */
window.Amigo = function (T, g) {
  const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rede = Rede(), { MOD, LEVELS, DIF, LOJA, escapa, camera, P } = g, DIFS = Object.keys(DIF);
  const pode = l => Number.isInteger(l) && l >= 0 && l < LEVELS.length && !LEVELS[l].rival && !LEVELS[l].aventura /* perseguição do rival e luta não entram */, FASES = LEVELS.map((f, i) => i).filter(pode), JOGO = 'saltoUrbano_amigo';
  const nomeOk = s => String(s || '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14), tempo = ms => `${Math.floor(ms / 60000)}:${(ms % 60000 / 1000).toFixed(2).padStart(5, '0').replace('.', ',')}`;
  { const h = $('hudC'); cria('div', '', h, 'amH'); cria('i', '', $('prog'), 'amP'); const p = cria('p', '', $('pause').firstElementChild, 'pAmigo'); p.className = 'sub'; $('bResume').before(p); }

  /* onde: fora, inicio, ligando, sala, carrega, conta, corre, fim */
  let onde = 'fora', dono = false, cod = '', eu = null, ele = null, lugar = '', R = null, rel = rede.Relogio(), msg = '', tique = 0, ultEnv = 0, ultTique = 0, pressa = false, tentativa = 0;
  let mexeu = 0, ecos = [], corpo = null, corpoOk = false, desde = 0, copiado = '';
  const nome = () => escapa(ele && ele.nome || 'seu amigo');
  /* tudo o que vale para uma corrida só; a revanche começa com outra destas */
  const nova = (rod, l, d) => ({ rod, l, d, t0: 0, mapa: '', pronto: false, meu: null, rev: 0, ultP: 0, poses: new Map(), meus: new Map(), prox: 0, ultPose: null, novo: -1, idades: [], vaos: [], chegou: 0, atraso: .3, vis: null, alvo: null, erro: [0, 0, 0], corte: 0, saiu: false, sumiu: false, gravou: false, seg: null, hudT: 0 });
  const passado = () => R && R.t0 ? (rel.agora() - R.t0) / 1000 : -99;

  /* ---------- mensagens ---------- */
  const estado = () => ({ nome: eu.nome, pes: eu.pes, tra: eu.tra, dono, com: dono ? lugar : '', sinc: dono || rel.n >= 5, l: R ? R.l : eu.l, d: R ? R.d : eu.d, rod: R ? R.rod : 0, pronto: !!(R && R.pronto), mapa: R ? R.mapa : '', t0: dono && R ? R.t0 : 0, res: R && R.meu, rev: R ? R.rev : 0, pausa: onde === 'corre' && (g.modo === 'pause' || document.hidden) });
  function mandar(sai) {
    if (!rede.pode()) return false; const m = { e: estado() }; if (sai) m.e.sai = true;
    if (onde === 'sala' || onde === 'carrega') m.p = Date.now(); if (ecos.length) { const q = ecos.pop(); ecos = []; m.q = [q[0], q[1], Date.now()]; }
    if ((onde === 'conta' || onde === 'corre' || onde === 'fim') && R && R.prox) { const c = pacote(); if (c) m.c = c; } pressa = false; ultEnv = performance.now(); return rede.enviar(m);
  }
  const num = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  /* só passa o que tem o tipo, o tamanho e a faixa certos */
  function lerEstado(e) {
    if (!e || typeof e !== 'object' || typeof e.nome !== 'string' || typeof e.com !== 'string' || typeof e.mapa !== 'string' || e.mapa.length > 60 || !pode(e.l) || !DIFS.includes(e.d) || !int(e.rod, 0, 9999) || !int(e.rev, 0, 9999) || !num(e.t0, 0, 1e14)) return null;
    let res = null; if (e.res) { const q = e.res; if (typeof q !== 'object' || !int(q.r, 1, 9999) || !(q.t === null || int(q.t, 1000, 36e5)) || !int(q.p, 0, 100)) return null; res = { r: q.r, t: q.t, p: q.p }; }
    return { nome: nomeOk(e.nome) || 'Amigo', pes: ['10', '04', '18', 'F2'].includes(e.pes) ? e.pes : '10', tra: LOJA.traje.i.some(x => x[0] === e.tra) ? e.tra : 'original', dono: e.dono === true, com: e.com.slice(0, 12), sinc: e.sinc === true, l: e.l, d: e.d, rod: e.rod, pronto: e.pronto === true, mapa: e.mapa, t0: e.t0, res, rev: e.rev, pausa: e.pausa === true, sai: e.sai === true };
  }
  function receber(m) {
    if (onde === 'fora' || onde === 'inicio') return; const e = lerEstado(m.e); if (!e) { rede.conta.ruins++; return; }
    if (dono) { if (e.dono) return; if (!lugar) { if (e.sai || onde !== 'sala') return; lugar = m.de; ele = null; } if (m.de !== lugar) { pressa = true; return; } } // o terceiro só recebe a lista de quem está na sala
    else { if (!e.dono) return; if (!lugar) { if (e.sai) return; lugar = m.de; } if (m.de !== lugar) return; if (e.com && e.com !== rede.id) { encerrar('Esta sala já está cheia. Peça um código novo ou crie outra sala.'); return; } }
    const antes = ele, velho = antes && m.n < antes.n; if (m.p !== undefined && num(m.p, 0, 1e14)) { ecos.push([m.p, Date.now()]); if (onde === 'sala' || onde === 'carrega') pressa = true; }
    if (Array.isArray(m.q) && m.q.length === 3 && !dono) rel.mede(m.q[0], m.q[1], m.q[2]);
    if (!velho) { ele = Object.assign(e, { n: m.n, visto: Date.now() }); if (R && R.sumiu) { R.sumiu = false; if (onde === 'corre') g.toast(`${nome()} voltou`); } }
    if (m.c && R) guardarPoses(m.c); if (velho) return; if (e.sai) { foiEmbora(); return; }
    if (!dono && onde === 'ligando') { if (e.com !== rede.id) { pressa = true; return; } ir('sala'); }
    if (!antes || antes.rod !== e.rod || antes.pronto !== e.pronto || antes.sinc !== e.sinc || antes.rev !== e.rev || !antes.res !== !e.res || antes.t0 !== e.t0) { pressa = true; andar(); desenhar(); }
  }
  /* o amigo saiu por vontade própria */
  function foiEmbora() {
    if (onde === 'sala' || onde === 'ligando') { if (dono) { lugar = ''; ele = null; msg = 'Seu amigo saiu da sala. O código continua valendo.'; desenhar(); } else encerrar('Quem criou a sala saiu.'); return; }
    if (!R || R.saiu) return; R.saiu = true; if (onde === 'carrega') { encerrar(`${ele.nome} saiu antes da largada.`); return; } if (onde !== 'fim') g.toast(`${nome()} saiu`, 'termine a sua corrida'); andar(); desenhar();
  }

  /* ---------- a sala anda sozinha conforme o estado dos dois ---------- */
  function andar() {
    if (!ele) return;
    if (dono && R && onde === 'fim' && !R.saiu && R.rev > R.rod && ele.rev > R.rod) { carregar(R.rod + 1, R.l, R.d); return; }
    if (!dono && ele.rod > (R ? R.rod : 0) && ['sala', 'fim'].includes(onde)) { carregar(ele.rod, ele.l, ele.d); return; }
    if (onde === 'carrega' && R.pronto && ele.pronto && ele.rod === R.rod) {
      if (ele.mapa !== R.mapa) { encerrar('Os dois jogos estão em versões diferentes. Recarreguem a página nos dois aparelhos.'); return; }
      if (dono) { if (ele.sinc && !R.t0) { R.t0 = Math.round(rel.agora() + 4000); rel.prende(); largada(); } } else if (ele.t0) { R.t0 = ele.t0; rel.prende(); largada(); }
    }
    if (onde === 'fim') fechar();
  }
  async function carregar(rod, l, d) {
    R = nova(rod, l, d); const r = R; rel.solta(); desde = Date.now(); ir('carrega'); mandar(); await new Promise(ok => setTimeout(ok, 80)); if (R !== r || onde !== 'carrega') return;
    try { r.mapa = g.montar(l, d); $('pAmigo').textContent = `A corrida continua para ${ele ? ele.nome : 'seu amigo'} e o relógio não para.`; } catch (e) { console.error(e); encerrar('A fase não carregou neste aparelho.'); return; }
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
  function terminou(ok, p) { if (!R || R.meu) return; mexeu = Date.now(); R.meu = { r: R.rod, t: ok ? Math.max(1000, Math.round(passado() * 1000)) : null, p: ok ? 100 : clamp(Math.floor(p * 100), 0, 99) }; onde = 'fim'; pressa = true; mandar(); fechar(); }
  const dele = () => ele && R && ele.res && ele.res.r === R.rod ? ele.res : null, acabou = () => !!(R && R.meu && (dele() || R.saiu || R.sumiu));
  /* o dono guarda uma linha por corrida, sem nomes */
  function fechar() { if (!dono || !acabou() || R.gravou) return; R.gravou = true; const q = dele(); rede.gravar({ fase: R.l + 1, dificuldade: R.d, tempo_a_ms: R.meu.t, tempo_b_ms: q ? q.t : null }).catch(e => console.warn('corrida com amigo:', e.message)); }

  /* ---------- poses: as minhas vão, as dele chegam ---------- */
  const fita = MOD.Fita(HZ), umaPose = { p: null, foto(b, o) { b.set(this.p, o); } };
  function fotografar() {
    const q = Math.floor((passado() + 1) * HZ); if (q < R.prox || q < 0) return; let p = R.ultPose; if (!p || !g.solto()) { p = new Float32Array(NF); g.foto(p); R.ultPose = p; }
    for (let i = Math.max(R.prox, q - 60); i <= q; i++) { R.meus.set(i, p); R.meus.delete(i - 100); } R.prox = q + 1;
  }
  const escala = () => Math.abs(g.fimZ()) > 640 ? 18 : 50;
  function pacote() { const b = R.prox - 1, a = b - POR_MSG + 1; if (a < 0 || !R.meus.has(a) || !R.meus.has(b)) return null; fita.limpa(); for (let i = a; i <= b; i++) { umaPose.p = R.meus.get(i); fita.grava((i - a + .5) / HZ, umaPose); } return { r: R.rod, i: a, d: fita.compacta(escala()) }; }
  const abre = MOD.Fita(HZ), LETRAS = Math.ceil(POR_MSG * NB / 3) * 4;
  function guardarPoses(c) {
    if (!c || typeof c !== 'object' || c.r !== R.rod || !int(c.i, 0, 60000) || typeof c.d !== 'string' || c.d.length !== LETRAS || !R.t0) return; const e = passado(); let ok = false; try { ok = abre.abre(c.d, escala()); } catch (x) {} if (!ok || abre.n !== POR_MSG || c.i > (e + 6) * HZ) { rede.conta.ruins++; return; }
    const b = abre.dados, fz = g.fimZ(); for (let i = 0; i < POR_MSG; i++) if (Math.abs(b[i * NF]) > 300 || Math.abs(b[i * NF + 1]) > 400 || b[i * NF + 2] > 60 || b[i * NF + 2] < fz - 80) { rede.conta.ruins++; return; }
    for (let i = 0; i < POR_MSG; i++) if (!R.poses.has(c.i + i)) R.poses.set(c.i + i, b.slice(i * NF, (i + 1) * NF)); const u = c.i + POR_MSG - 1; if (u <= R.novo) return;
    /* idade da pose mais nova ao chegar e tempo entre chegadas: daí sai o atraso que cobre a rede deste momento */
    const a = performance.now(); if (R.chegou) { R.vaos.push((a - R.chegou) / 1000); if (R.vaos.length > 24) R.vaos.shift(); } R.chegou = a; R.idades.push(clamp(e + 1 - u / HZ, 0, 3)); if (R.idades.length > 24) R.idades.shift(); R.novo = u;
  }
  const p90 = l => l.length ? [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * .9)] : 0;
  const par = new Float32Array(NF * 2), VMAX = 30; const v3 = new T.Vector3();
  function mostrarAmigo() {
    const agora = passado(), dt = clamp(agora - (R.quando ?? agora), .001, 1); R.quando = agora; // tempo de verdade: num quadro lento o amigo anda mais, e isso não é salto
    const quer = clamp(p90(R.idades) + p90(R.vaos) - .04, .3, 1.8); R.atraso += (quer - R.atraso) * Math.min(1, dt * (quer > R.atraso ? 1.2 : .25));
    const f = (passado() - R.atraso + 1) * HZ, i = Math.floor(f); let a = -1, b = -1; for (let k = i; k > i - 40 && k >= 0; k--) if (R.poses.has(k)) { a = k; break; } for (let k = i + 1; k < i + 40; k++) if (R.poses.has(k)) { b = k; break; } if (a < 0 && R.novo >= 0 && b < 0) a = R.novo; if (a < 0) a = b; if (a < 0) return;
    for (const k of R.poses.keys()) if (k < a - 6) R.poses.delete(k); else break; const A = R.poses.get(a), Bp = b > 0 ? R.poses.get(b) : A; if (!A) return; let u = b > a ? clamp((f - a) / (b - a), 0, 1) : 0, x, y, z;
    const longe = Math.hypot(Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]) > Math.max(4, VMAX * Math.max(1, b - a) / HZ); if (longe) u = 0; x = A[0] + (Bp[0] - A[0]) * u; y = A[1] + (Bp[1] - A[1]) * u; z = A[2] + (Bp[2] - A[2]) * u;
    if (b < 0) { const c = R.poses.get(a - 2); if (c) { const q = .3 * (1 - Math.exp(-Math.max(0, f - a) / HZ / .3)) * HZ / 2, vx = (A[0] - c[0]) * q, vz = (A[2] - c[2]) * q; if (Math.hypot(vx, vz) < 5) { x += vx; z += vz; } } } // faltou sinal: segue no embalo e para em 0,3 s
    /* o que saltaria na tela vira um resto que some aos poucos; volta ao checkpoint é longe de verdade: some e aparece lá */
    if (R.alvo) { const dx = x - R.alvo[0], dy = y - R.alvo[1], dz = z - R.alvo[2], d = Math.hypot(dx, dy, dz); if (d > 9 + VMAX * dt) { R.erro = [0, 0, 0]; R.corte = .3; } else if (d > 14 * dt + .12 && !(dy < 0 && Math.hypot(dx, dz) < 14 * dt + .12 && -dy < VMAX * dt + .12)) { R.erro[0] -= dx; R.erro[1] -= dy; R.erro[2] -= dz; } }
    R.alvo = [x, y, z]; const er = Math.hypot(...R.erro), k = er > 0 ? Math.max(0, 1 - Math.min(1 - Math.exp(-dt * 5), 7 * dt / er)) : 0; for (let j = 0; j < 3; j++) R.erro[j] *= k; /* no máximo 7 m/s a mais: alcança o lugar certo correndo, sem disparar */ const s = [x + R.erro[0], y + R.erro[1], z + R.erro[2]]; R.vis = s; R.corte = Math.max(0, R.corte - dt); R.f = f;
    if (corpoOk) { par.set(A, 0); par.set(Bp, NF); for (let j = 0; j < 3; j++) par[j] = par[NF + j] = s[j]; corpo.posarFita(par, 0, NF, u); const c = camera.position; corpo.root.visible = R.corte <= 0 && !R.saiu && Math.hypot(c.x - s[0], c.y - s[1] - 1, c.z - s[2]) > 1.1; }
  }
  const minhaZ = f => { const a = R.meus.get(Math.floor(f)), b = R.meus.get(Math.floor(f) + 1); return a ? a[2] + ((b || a)[2] - a[2]) * (f % 1) : P.p.z; };
  /* posição: compara os dois no mesmo instante da corrida, o que está na tela */
  function painel(dt) {
    const n = $('amN'), v = R.vis; if (v && !R.saiu && R.corte <= 0) { camera.updateMatrixWorld(); v3.set(v[0], v[1] + 2.05, v[2]).project(camera); const on = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; n.style.display = on ? 'block' : 'none'; if (on) n.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; } else n.style.display = 'none';
    if ((R.hudT -= dt) > 0) return; R.hudT = .2; const no = ele ? ele.nome : 'Amigo', q = dele(); if (n.textContent !== no) n.textContent = no; let h = '';
    if (q && q.t !== null) h = `<b>2º</b> ${nome()} já chegou`; else if (q || R.saiu) h = `<b>1º</b> ${nome()} ${R.saiu ? 'saiu' : 'parou'}`; else if (!v) h = `esperando ${nome()}`;
    else { const d = v[2] - minhaZ(R.f), m = Math.round(Math.abs(d)); R.lider = Math.abs(d) < .3 && R.lider !== undefined ? R.lider : d >= 0; h = `<b>${R.lider ? 1 : 2}º</b> ${m ? `${m} m ${R.lider ? 'à frente' : 'atrás'}` : 'lado a lado'}${R.sumiu ? ' · sem sinal' : ele && ele.pausa ? ' · pausou' : ''}`; }
    if ($('amH').innerHTML !== h) $('amH').innerHTML = h; if (v) $('amP').style.left = (q && q.t !== null ? 100 : clamp((-1.5 - v[2]) / (-1.5 - g.fimZ()), 0, 1) * 100).toFixed(1) + '%';
  }
  /* chamado pelo jogo no fim de cada quadro */
  function quadro(dt) { if (!R || !R.t0) return; if (onde === 'conta') contagem(); fotografar(); mostrarAmigo(); if (onde === 'conta' || onde === 'corre') painel(dt); }

  /* ---------- batida: roda mesmo sem imagem na tela ---------- */
  function bater() {
    const a = Date.now(), vao = a - ultTique; ultTique = a; if (ele && vao > 2000) ele.visto += vao; // quem dormiu fui eu
    if (onde === 'fora' || onde === 'inicio') return; const corre = onde === 'conta' || onde === 'corre' || onde === 'fim' && !(R.meu && dele()) || onde === 'fim' && passado() * 1000 - (R.meu.t || 0) < 3000;
    const cada = corre || pressa || !dono && rel.n < 6 ? 250 : 2000; if (performance.now() - ultEnv >= cada - 5) mandar();
    if ((onde === 'sala' || onde === 'fim') && a - mexeu > PARADA) { encerrar('A sala fechou por falta de uso.'); return; }
    if (ele && lugar && a - ele.visto > (onde === 'carrega' ? CARGA : onde === 'sala' ? NA_SALA : SEM_SINAL)) {
      if (onde === 'sala') { if (dono) { lugar = ''; ele = null; msg = 'Seu amigo ficou sem sinal. O código continua valendo.'; desenhar(); } else encerrar('A sala ficou sem sinal.'); return; }
      if (onde === 'carrega') { encerrar(`${ele.nome} ficou sem sinal antes da largada.`); return; }
      if (R && !R.sumiu && !R.saiu) { R.sumiu = true; if (onde === 'corre') g.toast(`${nome()} ficou sem sinal`, 'termine a sua corrida'); andar(); desenhar(); }
    }
    if (onde === 'carrega' && a - desde > CARGA + 30000) { encerrar('A largada não aconteceu. Tentem de novo.'); return; }
    if (onde === 'corre' && g.modo === 'pause' && g.resta() - (passado() - R.ultP) <= 0) g.esgotar();
    andar(); if (onde === 'fim' && $('amigo').classList.contains('on') && !acabou()) desenhar();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && onde !== 'fora' && onde !== 'inicio') { bater(); rede.acordar(); } });
  addEventListener('pagehide', () => { if (onde !== 'fora' && onde !== 'inicio') mandar(true); });

  /* ---------- entrar, criar e sair ---------- */
  const leMeu = () => { try { return JSON.parse(localStorage.getItem(JOGO)) || {}; } catch (e) { return {}; } };
  function eusou() { const n = nomeOk($('amNome').value); if (!n) { msg = 'Escreva o seu nome primeiro.'; $('amM').textContent = msg; $('amNome').focus(); return false; } const l = +$('amFase').value, d = $('amDif').value; eu = { nome: n, pes: g.save.pessoa, tra: g.save.traje, l, d }; try { localStorage.setItem(JOGO, JSON.stringify({ nome: n, l, d })); } catch (e) {} return true; }
  async function conectar(c, d) {
    dono = d; cod = c; lugar = ''; ele = null; R = null; rel = rede.Relogio(); ecos = []; msg = ''; copiado = ''; ultEnv = 0; pressa = true; const vez = ++tentativa; ir('ligando');
    try { await rede.abrir(c, receber); } catch (e) { if (vez !== tentativa) return; console.warn('corrida com amigo:', e.message); encerrar('Corrida com amigo indisponível agora. O resto do jogo funciona normalmente.'); return; }
    if (vez !== tentativa || onde !== 'ligando') return; ultTique = Date.now(); clearInterval(tique); tique = setInterval(bater, 50); if (d) { ir('sala'); return; }
    /* quem criou pode estar no aplicativo de mensagens, com o jogo dormindo: avisa cedo, mas continua procurando */
    setTimeout(() => { if (vez === tentativa && onde === 'ligando') { msg = 'Ainda não achei essa sala. Confira o código e peça para o seu amigo deixar o jogo aberto na tela.'; desenhar(); } }, 7000);
    setTimeout(() => { if (vez === tentativa && onde === 'ligando') encerrar('Não achei essa sala. Confira o código ou crie outra.'); }, 60000);
  }
  /* fecha tudo o que é do modo; o jogo repõe o progresso de verdade */
  function sair() {
    if (onde === 'fora') return; const rodando = onde !== 'inicio', adeus = rodando && rede.ligado ? { e: { ...estado(), sai: true } } : null; onde = 'fora'; tentativa++; clearInterval(tique); if (corpo) corpo.root.visible = false; $('amN').style.display = 'none'; $('amC').classList.remove('on'); $('amH').textContent = ''; R = null; ele = null; lugar = ''; g.repor(); const v = tentativa; let k = 0, foi = 0; const parte = () => { if (v !== tentativa) return; if (adeus && rede.enviar(adeus)) foi++; if (adeus && foi < 3 && ++k < 12) setTimeout(parte, 150); else setTimeout(() => { if (v === tentativa) rede.fechar(); }, 150); }; if (rodando) parte(); // o aviso de saída vai três vezes, porque uma pode se perder, e só então a conexão fecha
  }
  function encerrar(m) { const c = dono ? '' : cod; sair(); g.menu(); msg = m; ir('inicio', c); }
  function ir(o, c) { onde = o; mexeu = Date.now(); if (o === 'inicio' || o === 'ligando' || o === 'sala' || o === 'carrega') g.abrir('amigo'); desenhar(c); }
  const link = () => `${location.origin}${location.pathname}?corrida=${cod}`;

  /* ---------- telas ---------- */
  function desenhar(c) {
    const t = $('amT'), M = `<p id="amM" role="status">${escapa(msg)}</p>`, faseN = (l, d) => `Fase ${l + 1} · ${LEVELS[l].name} · ${DIF[d].n}`; if (onde === 'inicio') {
      const s = leMeu(), l0 = pode(s.l) ? s.l : 0, d0 = DIFS.includes(s.d) ? s.d : 'normal';
      t.innerHTML = `<h2>Correr com amigo</h2>${M}<label for="amNome">Seu nome</label><input id="amNome" maxlength="14" autocomplete="off" value="${escapa(nomeOk(s.nome || g.save.apelido))}">
<div class="cx" style="margin-top:14px"><h3>Entrar com código</h3><label for="amCod">Código da sala</label><input id="amCod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${escapa(c || '')}"><button class="btn${c ? '' : ' alt'}" id="amEntra">Entrar na sala</button></div>
<div class="cx"><h3>Criar uma sala</h3><label for="amFase">Fase</label><select id="amFase">${FASES.map(i => `<option value="${i}"${i === l0 ? ' selected' : ''}>${i + 1} · ${LEVELS[i].name}</option>`).join('')}</select><label for="amDif">Dificuldade</label><select id="amDif">${DIFS.map(k => `<option value="${k}"${k === d0 ? ' selected' : ''}>${DIF[k].n}</option>`).join('')}</select><button class="btn${c ? ' alt' : ''}" id="amCria">Criar sala</button></div>
<p class="sub" style="font-size:17px;margin:6px 0">Habilidades e acessórios ficam desligados para os dois. Esta corrida não muda o seu progresso.</p><button class="btn alt" id="amVolta" data-volta>Voltar</button>`;
      $('amVolta').onclick = () => { g.audio(); limparLink(); sair(); g.menu(); }; $('amCria').onclick = () => { g.audio(); if (eusou()) conectar(rede.codigo(), true); };
      $('amEntra').onclick = () => { g.audio(); const q = $('amCod').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!/^[A-HJKMNP-Z2-9]{5}$/.test(q)) { msg = 'O código tem 5 letras e números. Confira e tente de novo.'; $('amM').textContent = msg; return; } if (eusou()) conectar(q, false); };
      return;
    }
    if (onde === 'ligando') t.innerHTML = `<h2>${dono ? 'Criando a sala…' : 'Entrando na sala…'}</h2><p class="sub">${dono ? 'Um instante.' : `Código ${cod}`}</p>${M}<button class="btn alt" id="amSai" data-volta>Cancelar</button>`;
    else if (onde === 'sala') {
      const l = dono ? eu.l : ele.l, d = dono ? eu.d : ele.d, cheia = !!ele, pronta = cheia && ele.sinc;
      t.innerHTML = `<h2>Sala da corrida</h2><div class="cod" aria-label="Código da sala">${cod}</div><p class="sub" style="margin:2px 0 6px">${faseN(l, d)}</p>${dono && !cheia ? `<div>${navigator.share ? '<button class="btn" id="amShare">Compartilhar convite</button>' : ''}<button class="btn${navigator.share ? ' alt' : ''}" id="amCopia">Copiar link</button></div>` : ''}
<div class="vs"><div class="on">${escapa(eu.nome)}<small>você</small></div><div class="${cheia ? 'on' : ''}">${cheia ? nome() : '…'}<small>${cheia ? 'na sala' : 'esperando seu amigo entrar'}</small></div></div><p id="amM" role="status" style="color:${copiado ? '#8fe08a' : '#ff9b8c'}">${escapa(copiado || msg)}</p>
${dono ? `<button class="btn" id="amLarga" ${pronta ? '' : 'disabled'}>${cheia && !pronta ? 'Acertando os relógios…' : 'Começar corrida'}</button>` : `<p class="sub">${nome()} vai começar a corrida.</p>`}<button class="btn alt" id="amSai" data-volta>Sair da sala</button>`;
      if ($('amShare')) $('amShare').onclick = () => navigator.share({ title: 'Salto Urbano', text: `Corra comigo no Salto Urbano. Código da sala: ${cod}`, url: link() }).catch(e => { if (e.name !== 'AbortError') copiar(); }); if ($('amCopia')) $('amCopia').onclick = copiar;
      if (dono) $('amLarga').onclick = () => { g.audio(); if (onde === 'sala' && ele && ele.sinc) { msg = copiado = ''; carregar(1, eu.l, eu.d); } };
    } else if (onde === 'carrega') t.innerHTML = `<h2>Preparando a corrida</h2><p class="sub">${faseN(R.l, R.d)}</p><div class="vs"><div class="${R.pronto ? 'on' : ''}">${escapa(eu.nome)}<small>${R.pronto ? 'pronto' : 'carregando a fase…'}</small></div><div class="${ele && ele.pronto && ele.rod === R.rod ? 'on' : ''}">${nome()}<small>${ele && ele.pronto && ele.rod === R.rod ? 'pronto' : 'carregando a fase…'}</small></div></div><button class="btn alt" id="amSai" data-volta>Sair</button>`;
    else if (onde === 'fim' && $('amigo').classList.contains('on')) telaPlacar(t, faseN);
    if ($('amSai')) $('amSai').onclick = () => { g.audio(); limparLink(); sair(); g.menu(); };
  }
  /* o mesmo cálculo nos dois aparelhos: menor tempo vence; quem não chegou perde; se ninguém chegou, ninguém vence */
  function placarDe(a, b) { if (!b || a.t === null && b.t === null) return a.t !== null ? 1 : 0; if (a.t === null) return -1; if (b.t === null) return 1; return Math.sign(b.t - a.t); }
  function telaPlacar(t, faseN) {
    const m = R.meu, q = dele(), fim = acabou(), v = fim ? placarDe(m, q) : 0, fora = R.saiu || R.sumiu; let tit, sub = '';
    if (!fim) { tit = m.t !== null ? 'Você chegou!' : 'Fim da sua corrida'; const z = R.vis ? clamp(Math.round((-1.5 - R.vis[2]) / (-1.5 - g.fimZ()) * 100), 0, 99) : 0; sub = `${nome()} ainda está correndo: ${z}% do percurso`; }
    else { tit = v > 0 ? 'Você venceu!' : v < 0 ? `${nome()} venceu!` : q && m.t !== null ? 'Empate!' : 'Ninguém chegou'; sub = q && q.t !== null && m.t !== null && v ? `por ${(Math.abs(q.t - m.t) / 1000).toFixed(2).replace('.', ',')} s` : !q ? `${nome()} ${R.saiu ? 'saiu da corrida' : 'ficou sem sinal'}` : ''; }
    const cx = (n, r, w, cur) => `<div class="${w ? 'g' : ''}">${n}<b>${r ? r.t !== null ? tempo(r.t) : 'Não chegou' : cur}</b><small>${r && r.t === null ? `parou em ${r.p}% do percurso` : r ? 'tempo final' : ''}</small></div>`, quer = R.rev > R.rod, ele2 = ele && ele.rev > R.rod;
    const h = `<h2>${tit}</h2><p class="sub" style="margin:4px 0">${faseN(R.l, R.d)}</p><p class="sub" style="margin:4px 0">${sub}</p><div class="vs" id="amPl">${cx(escapa(eu.nome), m, fim && v > 0, '')}${cx(nome(), q, fim && v < 0, R.saiu ? 'Saiu' : R.sumiu ? 'Sem sinal' : 'Na pista')}</div><p id="amM" role="status" style="color:#8fe08a">${!fora && fim ? quer ? `Esperando ${nome()} aceitar a revanche…` : ele2 ? `${nome()} quer revanche!` : '' : ''}</p>
<button class="btn" id="amRev" ${fim && !fora && !quer ? '' : 'disabled'}>Revanche</button><button class="btn alt" id="amSai" data-volta>Sair da corrida</button>`;
    if (t.dataset.h === h && $('amRev')) return; t.dataset.h = h; t.innerHTML = h; $('amRev').onclick = () => { g.audio(); if (!acabou() || R.saiu || R.sumiu) return; R.rev = R.rod + 1; pressa = true; andar(); desenhar(); };
  }
  function placar() { if (onde !== 'fim') return; $('amT').dataset.h = ''; g.abrir('amigo'); desenhar(); }
  async function copiar() { try { await navigator.clipboard.writeText(link()); copiado = 'Link copiado. Mande para o seu amigo.'; desenhar(); } catch (e) { copiado = ''; msg = 'Não deu para copiar sozinho. Copie o link abaixo:'; desenhar(); const i = document.createElement('input'); i.readOnly = true; i.value = link(); $('amM').after(i); i.select(); } }
  const limparLink = () => { if (/[?&]corrida=/.test(location.search)) try { history.replaceState(null, '', location.pathname); } catch (e) {} };
  $('bAmigo').onclick = () => { g.audio(); msg = ''; ir('inicio'); };
  /* convite aberto por link: já mostra o código, mas só conecta quando a pessoa toca em Entrar */
  function convite() { const m = /[?&]corrida=([A-Za-z0-9]{5})(?:&|$)/.exec(location.search); if (m) { msg = ''; ir('inicio', m[1].toUpperCase()); } }
  return { quadro, passou, terminou, placar, sair, convite, rede, receber, get onde() { return onde; }, get R() { return R; }, get ele() { return ele; }, get rel() { return rel; }, get corpo() { return corpo; }, passado, bater, placarDe, lerEstado };
};
}
