/* Cratera GP: os quatro rivais. Correm a mesma pista, com a mesma gravidade e as mesmas rampas, em passos fixos de 1/60 s e com sorte de semente fixa: a mesma corrida em todo aparelho.
   O ritmo se ajusta de leve à distância da pessoa, para a disputa ficar apertada sem ninguém ser puxado por um elástico. */
window.Cross.EQUIPE = [{ n: 'Bia', cor: '#ff8a1f', hab: .030, ousa: .55 }, { n: 'Ferrugem', cor: '#1fb35c', hab: .012, ousa: .75 }, { n: 'Dr. Lama', cor: '#8a4fe0', hab: -.012, ousa: .40 }, { n: 'Vespa', cor: '#ffd21f', hab: -.030, ousa: .65 }];
window.Cross.PREMIO = [150, 90, 60, 25, 15];
/* as poses de quem pilota, tiradas da própria corrida: normal, agachado, no ar e super-homem. [nariz da moto, foto do corpo] */
window.Cross.POSES = {corre:[-.037,[0,0,0,0,0,1.07,-.009,.317,0,0,.948,.058,0,-.001,.998,.059,.003,0,.998,-.125,0,0,.992,-.187,0,0,.982,0,0,-.003,1,.071,-.06,.139,.986,-.593,-.195,.3,.721,-.133,-.208,.4,.883,0,0,.003,1,.076,.059,-.14,.986,-.594,.192,-.301,.721,-.132,.206,-.403,.882,-.607,-.015,.078,.79,.674,.003,.003,.739,-.267,-.001,-.106,.958,0,0,0,1,-.607,.015,-.078,.79,.674,-.003,-.003,.739,-.267,.001,.106,.958,0,0,0,1,1.12,1.3,.75,.45,.5,.45,1.12,1.3,.75,.45,.5,.45,36]],baixo:[-.004,[0,0,0,0,0,.901,-.356,.517,0,0,.856,.059,.002,-.002,.998,.058,.002,0,.998,-.194,0,0,.981,-.289,0,0,.957,0,0,.079,.997,-.809,.029,-.07,.583,-.645,.147,.734,.157,-.137,-.251,-.871,.4,0,0,-.079,.997,-.809,-.049,.055,.583,-.653,-.152,-.726,.154,-.118,.243,.878,.394,-.951,.029,.087,.297,.767,0,0,.642,-.21,-.009,-.126,.969,0,0,0,1,-.951,-.029,-.087,.297,.767,0,0,.642,-.21,.009,.126,.969,0,0,0,1,1.12,1.3,.75,.45,.5,.45,1.12,1.3,.75,.45,.5,.45,36]],ar:[-.295,[0,0,0,0,0,1.027,.211,.456,0,0,.89,.059,.002,-.001,.998,.062,.002,-.001,.998,-.134,0,0,.991,-.2,0,0,.98,0,0,-.004,1,.077,-.067,.151,.983,-.658,-.147,.342,.655,-.102,-.222,.333,.911,0,0,.004,1,.085,.066,-.15,.983,-.658,.143,-.342,.655,-.1,.22,-.338,.91,-.671,-.011,.082,.736,.705,0,0,.71,-.268,0,-.111,.957,0,0,0,1,-.671,.011,-.082,.736,.705,0,0,.71,-.268,0,.111,.957,0,0,0,1,1.12,1.3,.75,.45,.5,.45,1.12,1.3,.75,.45,.5,.45,36]],super:[-.375,[0,0,0,0,0,1.378,-.253,.806,0,0,.591,-.035,0,-.001,.999,-.035,.002,0,.999,-.194,0,0,.981,-.289,0,0,.957,0,0,.05,.999,-.739,.12,.056,.661,-.609,-.232,.34,.678,.036,-.265,-.259,.928,0,0,-.05,.999,-.739,-.12,-.057,.661,-.608,.228,-.348,.677,.032,.267,.265,.926,-.026,.001,.044,.999,.061,0,0,.998,.309,.013,-.042,.95,0,0,0,1,.044,.002,-.052,.998,.113,0,0,.994,.309,-.016,.05,.95,0,0,0,1,1.12,1.3,.75,.45,.5,.45,1.12,1.3,.75,.45,.5,.45,44]]};
window.Cross.Rivais = function (T, g, SE) {
  const { world, city, som, W, P, burst, hero, low } = g, { R0, h, FIM } = SE, X = window.Cross, EQ = X.EQUIPE, N = EQ.length, D = g.D, real = !!SE.real, V3 = T.Vector3, PI = Math.PI, G = 25, H = 1 / 60, clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
  const RITMO = [21.0, 23.2, 25.0][D], ELAST = [.11, .085, .07][D], ERRO = [.075, .04, .02][D]; let sem = 1; const rn = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + sem / 2147483647 * (b - a); };
  let t = 0, conta = 0, acc = 0, corre = false, largou = false, chegada = [], eu = null; const R = EQ.map((e, i) => ({ i, ...e }));
  /* por onde cada um quer passar: linha própria, um pouco por dentro da curva, longe do que está caído na pista */
  function alvo(r) {
    const z = r.z - Math.max(8, r.v * .5), c = R0.curva(z), w = R0.w(z); let u = (SE.vn(r.i * 13.7 + 2.3, z * .011) - .5) * 1.5 + (r.i - 1.5) * .16 + clamp(c * 9, -.24, .24); if (z < -990 && z > -1130) u = r.i % 2 ? Math.min(u, -.56) : Math.max(u, .5);
    for (const b of SE.obst) { const d = r.z - b.z; if (d < -2 || d > 42 || b.e && b.e.t0 === -1) continue; const k = (b.x - R0.x(b.z)) / w, m = (b.w / 2 + 1.1) / w; if (Math.abs(u - k) < m) u = k > 0 ? k - m : k + m; } return clamp(u, -.80, .80);
  }
  function grade(z) { /* z: onde a pessoa está. Na largada, todos lado a lado; continuando do meio, dois à frente e dois atrás */
    sem = 9301 + D * 77; const ini = z > -5; t = 0; acc = 0; chegada = []; eu = null; fita.n = 0; conta = ini && !g.amigo() ? 3.2 : 0; bip = 4; corre = !g.amigo(); largou = !ini;
    for (const r of R) { const zz = ini ? -1.5 : z + [-46, -20, 13, 34][r.i], u = ini ? [-.44, -.22, .22, .44][r.i] : (r.i % 2 ? .35 : -.35); Object.assign(r, { z: zz, u, v: ini ? 0 : 20, vy: 0, vS: 0, g: true, leve: 1, ar: 0, yaw: PI, inc: 0, pit: 0, flip: -1, pose: 0, esta: 0, turbo: 0, cai: 0, giroC: 0, fim: 0, empurra: 0, cd: 0, lib: ini ? .05 + .12 * r.i + rn(0, .1) : 0, ult: 1e9, roda: 0, em: 0, dano: 0 }); const x = R0.x(zz) + u * R0.w(zz); r.x = x; r.y = h(x, zz); r.erros = SE.rampas.map(() => rn() < ERRO); r.truques = SE.rampas.map(() => rn()); }
  }
  let bip = 4; const fita = { d: null, n: 0, NF: 1 + N * 8 };
  function derruba(r, forte) { if (r.cai > 0 || r.fim) return false; r.cai = forte ? 2.3 : 1.9; r.flip = -1; r.esta = 0; r.turbo = 0; if (perto(r) < 60) { som.pancada(.5, true); burst(r.x, r.y + .4, r.z, 14, 0xb98a5c, 3, .35); } return true; }
  const perto = r => Math.hypot(r.x - P.p.x, r.z - P.p.z);
  /* um passo de um rival */
  function anda(r) {
    if (r.lib > 0) { r.lib -= H; return; } const dz0 = r.z, w = R0.w(r.z), ru = R0.rumo(r.z), cur = Math.abs(R0.curva(r.z));
    if (r.cai > 0) { r.cai -= H; r.v = Math.max(0, r.v - 17 * H); r.turbo = 0; if (r.cai <= 0) { r.v = 5; r.giroC = 0; } else r.giroC = Math.min(1, r.giroC + H * 3.4) * (r.cai < .5 ? r.cai / .5 : 1); }
    else {
      /* ritmo: habilidade, dificuldade, moto da pessoa e um elástico curto */
      const d = r.z - P.p.z, forca = Math.max(1, W.eq.bici / (18.2 * X.MOTOR)); let vt = RITMO * (1 + r.hab) * (1 + .62 * (forca - 1)) * (1 - Math.min(.10, cur * 3.2)) * (r.fim ? .55 : 1 + clamp(d / 110, -1, 1) * ELAST); if (r.turbo > 0) { vt += 5.5; r.turbo -= H; } if (t < 8) vt *= .94 + .06 * t / 8;
      if (r.g) r.v += clamp(vt - r.v, -6 * H, (r.v < 12 ? 11 : r.turbo > 0 ? 10 : 5.5) * H); const lim = (r.g ? 1.0 : .22) * H * 8 / w, ut = alvo(r); r.lat = clamp((ut - r.u) * .05, -lim, lim); r.u += r.lat;
    }
    if (r.empurra) { r.u += r.empurra * H / w; r.empurra *= 1 - 5 * H; if (Math.abs(r.empurra) < .05) r.empurra = 0; } r.u = clamp(r.u, -.93, .93); r.cd = Math.max(0, r.cd - H);
    const dir = Math.hypot(1, ru), x0 = r.x, y0 = r.y; r.z -= r.v / dir * H; const nz = r.z; r.x = R0.x(nz) + r.u * R0.w(nz); const ch = h(r.x, nz), vx = (r.x - x0) / H, vz = (nz - dz0) / H; if (r.v > .5) { const y = Math.atan2(vx, vz), dy = Math.atan2(Math.sin(y - r.yaw), Math.cos(y - r.yaw)); r.inc += (clamp(-dy / H * r.v / 24, -.55, .55) - r.inc) * .12; r.yaw += dy * .25; }
    if (r.g) {
      const sp = r.v > 2 ? SE.salto({ x: r.x, z: nz }) : null;
      const vs = (ch - y0) / H; r.vS += (vs - r.vS) * .42; const T_ = .2, z1 = nz - r.v / dir * T_, x1 = R0.x(z1) + r.u * R0.w(z1), arco = y0 + r.vS * T_ - .5 * G * T_ * T_; if (sp) { if (nz <= sp.z + .25) { r.g = false; r.v = Math.max(r.v, sp.min); r.vy = sp.vy; r.leve = sp.leve; r.ar = 0; r.y = Math.max(ch, y0) + .05; r.cai = 0; r.turbo = Math.max(r.turbo, 1); salta(r); if (g.lancou && perto(r) < 90) g.lancou(sp); } else r.y = ch; } else if (r.v > 7 && r.cai <= 0 && h(x1, z1) < arco - .36 && ch < y0 + r.vS * H - .03) { r.g = false; r.vy = Math.max(-14, r.vS + .3); r.ar = 0; r.y = y0 + r.vy * H; salta(r); } else r.y = ch;
      const m = r.v > 1 ? r.vS / r.v : 0; r.pit += (Math.atan(clamp(m, -1, 1)) - r.pit) * .22;
    } else {
      r.ar += H; r.vy -= G * r.leve * H; r.y += r.vy * H; r.pit += (Math.atan(clamp(r.vy / Math.max(6, r.v), -.55, .7) * .8) - r.pit) * .07; if (r.flip >= 0) { r.flip += H / r.durF; if (r.flip >= 1) r.flip = -1; } else if (r.esta) { r.esta = r.ar > r.ate ? 0 : r.esta; }
      if (r.y <= ch) { r.y = ch; r.g = true; r.leve = 1; r.vS = 0; const mal = r.flip >= 0 && r.flip < .82 || r.erra; r.flip = -1; r.esta = 0; if (mal) { r.erra = false; derruba(r, true); } else if (r.fez) { r.turbo = Math.max(r.turbo, r.fez); } r.fez = 0; if (perto(r) < 34) { som.toca('macio', .3, .6, 0, 900); if (g.po) g.po(r.x, r.y, r.z, 5); } }
    }
    r.roda += r.v * H / .34; const a = r.cai > 0 ? 0 : r.esta ? 3 : r.g ? r.turbo > 0 ? 1 : 0 : 2; if (r.pose !== a) { r.pose = a; }
    if (!r.fim && r.z < FIM) { r.fim = t; chegada.push(r); }
  }
  /* saiu da rampa: escolhe a manobra pelo tempo de voo que tem pela frente */
  function salta(r) {
    let v = r.vy, y = r.y, z = r.z, a = 0; const cs = r.v / Math.hypot(1, R0.rumo(z)); while (a < 4) { a += .05; v -= G * r.leve * .05; y += v * .05; z -= cs * .05; if (y < h(R0.x(z) + r.u * R0.w(z), z)) break; }
    let k = -1; SE.rampas.forEach((q, i) => { if (Math.abs(q.z - r.z) < 4) k = i; }); const s = k < 0 ? 1 : r.truques[k]; r.erra = k >= 0 && r.erros[k] && Math.abs(r.z - P.p.z) < 160; if (a < .62 || s > r.ousa) return; if (a > .74 && s < r.ousa * .5) { r.flip = 0; r.durF = Math.min(.82, a * .82); r.gira = s < r.ousa * .25 ? -1 : 1; r.fez = 1.5; } else { r.esta = 1; r.ate = a - .24; r.fez = 1.0; }
  }
  /* rodas e guidões se tocam: os dois são empurrados; quem vem com turbo ou cai por cima derruba */
  function encostam() {
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = R[i], b = R[j]; if (a.cai > 0 || b.cai > 0 || Math.abs(a.z - b.z) > 2.2 || Math.abs(a.y - b.y) > 1.2) continue; const d = a.x - b.x; if (Math.abs(d) < 1.15) { const s = d >= 0 ? 1 : -1; a.empurra = clamp(a.empurra + s * .5, -4, 4); b.empurra = clamp(b.empurra - s * .5, -4, 4); } }
    if (!P.bici || P.inv > 0 || !largou) return; const p = P.p; for (const r of R) {
      if (r.cd > 0 || r.cai > 0) continue; const dz = r.z - p.z, dx = r.x - p.x, dy = p.y - r.y; if (Math.abs(dz) > 1.9 || Math.abs(dx) > .98 || Math.abs(dy) > 1.7) continue; r.cd = .45; const s = dx >= 0 ? 1 : -1, porCima = dy > .75 && P.v.y < -1, forte = P.boostT > 0 && Math.abs(P.v.x * s) > .6 || porCima; som.toca('metal', .55, .9 + Math.random() * .3); burst((p.x + r.x) / 2, p.y + .6, (p.z + r.z) / 2, 7, 0xffd27a, 3, .06, 1);
      if (forte && derruba(r, true)) { g.manobra('derrubou'); if (porCima) P.v.y = Math.max(P.v.y, 6); continue; } const f = 3.2; P.v.x -= s * f * .8; r.empurra += s * f * 1.25; if (Math.abs(dz) > 1.2 && Math.abs(dx) < .5) { if (dz < 0) { P.v.x *= .97; P.v.z *= .93; } else r.v *= .92; } P.eq = Math.max(.15, P.eq - .10); if (!g.calmo) g.cam.shake = Math.max(g.cam.shake, .16);
    }
  }
  function grava() { const F = fita; if (!F.d) F.d = new Float32Array(F.NF * 20 * 330); if ((F.n + 1) * F.NF > F.d.length) return; let o = F.n * F.NF; F.d[o++] = W.t; for (const r of R) { F.d[o++] = r.x; F.d[o++] = r.y; F.d[o++] = r.z; F.d[o++] = r.yaw; F.d[o++] = r.pit; F.d[o++] = r.inc; F.d[o++] = r.pose + 10 * r.giroC; F.d[o++] = r.flip < 0 ? 0 : r.flip * r.gira; } F.n++; } let gT = 0;
  /* o tempo da corrida: vale jogando, caído ou já na chegada */
  function avanca(dt) {
    if (!corre) return; acc = Math.min(acc + dt, .25); while (acc >= H) { acc -= H; if (conta > 0) { conta -= H; const n = Math.ceil(conta); if (n < bip) { bip = n; g.conta(n); } if (conta > 0) continue; largou = true; } t += H; for (const r of R) { r.x1 = r.x; r.y1 = r.y; r.z1 = r.z; anda(r); } encostam(); if ((gT -= H) <= 0) { gT = .05; grava(); } }
  }
  /* ---------- colocação ---------- */
  const DEM = z => (z - FIM) / Math.max(12, RITMO * .92); let ordem = [];
  function lugar() { if (g.amigo()) { const z = g.amigo().z; return z === null ? { pos: 1, de: 1 } : { pos: z < P.p.z ? 2 : 1, de: 2, frente: z < P.p.z ? { n: g.amigo().n, d: P.p.z - z } : null, tras: z >= P.p.z ? { n: g.amigo().n, d: z - P.p.z } : null }; }
    let pos = 1, fr = null, tr = null; for (const r of R) { if (r.fim || r.z < P.p.z) { pos++; if (!r.fim && (!fr || r.z > fr.z)) fr = r; } else if (!tr || r.z < tr.z) tr = r; } return { pos, de: N + 1, frente: fr && { n: fr.n, d: P.p.z - fr.z, cor: fr.cor }, tras: tr && { n: tr.n, d: tr.z - P.p.z, cor: tr.cor } }; }
  function chegou(tempo) { const l = lugar(); eu = { pos: l.pos, t: tempo }; const o = R.map(r => ({ n: r.n, cor: r.cor, t: r.fim || t + DEM(r.z) + .3 * r.i })); let q = o.filter(r => r.t).sort((a, b) => a.t - b.t); q.splice(l.pos - 1, 0, { n: 'Você', eu: true, t: tempo, cor: '#1f6fe0' }); let a = 0; for (const r of q) { if (r.t < a) r.t = a + .1; a = r.t; } /* quem já tinha chegado fica à frente; quem ainda corre recebe o tempo que falta */ ordem = q; return { ...eu, tabela: ordem, premio: X.PREMIO[l.pos - 1] }; }

  /* ================= desenho: piloto e moto iguais para os quatro, em lotes ================= */
  const Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), M1 = new T.Matrix4(), M2 = new T.Matrix4(), va = new V3(), vb = new V3(1, 1, 1), EX = new V3(1, 0, 0), EY = new V3(0, 1, 0), EZ = new V3(0, 0, 1), ZERO = new T.Matrix4().makeScale(0, 0, 0); let piloto = null, pecas = null;
  const matT = () => X.mRiv = X.mRiv || (() => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .08, envMapIntensity: 1 }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float aTime;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor.xyz=mix(color,color*instanceColor,aTime);'); }; m.customProgramCacheKey = () => 'rival'; if (city.compart) city.compart.add(m); return m; })();
  /* o corpo da pessoa que está jogando, congelado em cada pose, com macacão e capacete */
  function veste() {
    if (X.pil && X.pil.id === g.pessoa()) return X.pil.g; const out = []; const C = c => city.C(c), COR = { branco: C('#e8eaee'), preto: C('#17181c'), time: C('#ffffff') };
    const antes = hero.root.visible, a = new Float32Array(104); hero.root.updateMatrixWorld(true);
    for (const k of ['corre', 'baixo', 'ar', 'super']) {
      const [pit, f] = X.POSES[k]; a.set(f); hero.posarFita(a, 0, 0, 0); hero.root.updateMatrixWorld(true); const inv = new T.Matrix4().makeRotationX(pit).multiply(new T.Matrix4().copy(hero.root.matrixWorld).invert()), P_ = [], N_ = [], F_ = [], C_ = []; let cab = null; const m = new T.Matrix4(), n3 = new T.Matrix3();
      const poe = (g2, cor, time, mt) => { const q = g2.index ? g2.toNonIndexed() : g2; if (mt) q.applyMatrix4(mt); const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { P_.push(p.getX(i), p.getY(i), p.getZ(i)); N_.push(n.getX(i), n.getY(i), n.getZ(i)); C_.push(cor.r, cor.g, cor.b); F_.push(time); } };
      hero.root.traverse(o => { if (!o.isSkinnedMesh) return; const G_ = o.geometry, mt = o.userData.mat || o.material; if (!G_.index || mt.alphaTest || mt.transparent) return; /* cabelo fica de fora */
        const S = o.skeleton, B = S.bones.map((b, i) => new T.Matrix4().multiplyMatrices(b.matrixWorld, S.boneInverses[i]).premultiply(inv)), nomes = S.bones.map(b => b.name), ps = G_.attributes.position, ns = G_.attributes.normal, si = G_.attributes.skinIndex, sw = G_.attributes.skinWeight, cache = new Map();
        const v = i => { let c = cache.get(i); if (c) return c; m.elements.fill(0); let mp = 0, mb = 0; for (let k2 = 0; k2 < 4; k2++) { const w = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)][k2]; if (!w) continue; const b = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)][k2], e = B[b].elements; for (let j = 0; j < 16; j++) m.elements[j] += e[j] * w; if (w > mp) { mp = w; mb = b; } } va.fromBufferAttribute(ps, i).applyMatrix4(m); const p = [va.x, va.y, va.z]; n3.setFromMatrix4(m); va.fromBufferAttribute(ns, i).applyMatrix3(n3).normalize(); const nm = nomes[mb]; let z = 'time', e = 0; if (/Hand|Finger|Foot|Toe|Calf/.test(nm)) z = 'preto'; else if (/Thigh|Pelvis/.test(nm)) z = 'branco'; else if (/Head/.test(nm)) z = null; if (z === 'time' && /Fore/.test(nm)) z = 'branco'; e = z === 'preto' || z === 'time' ? .008 : .004; c = [p[0] + va.x * e, p[1] + va.y * e, p[2] + va.z * e, va.x, va.y, va.z, z]; cache.set(i, c); return c; };
        const ix = G_.index, dr = G_.drawRange, fimI = Math.min(ix.count, dr.count === Infinity ? ix.count : dr.start + dr.count); for (let i = dr.start; i < fimI; i += 3) { const t3 = [v(ix.getX(i)), v(ix.getX(i + 1)), v(ix.getX(i + 2))], z = t3[0][6]; if (t3.some(c => c[6] === null)) continue; for (const c of t3) { P_.push(c[0], c[1], c[2]); N_.push(c[3], c[4], c[5]); const k3 = COR[c[6]] || COR.time; C_.push(k3.r, k3.g, k3.b); F_.push(z === 'time' ? 1 : 0); } } });
      /* capacete: casco, queixeira, viseira e pala */
      hero.B.head.getWorldPosition(va); va.applyMatrix4(inv); const cq = new T.Quaternion(); hero.B.head.getWorldQuaternion(cq); cq.premultiply(new T.Quaternion().setFromRotationMatrix(inv)); cab = new T.Matrix4().compose(va.clone(), cq, new V3(1, 1, 1)); const em = (x, y, z, rx = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().multiplyMatrices(cab, new T.Matrix4().compose(new V3(x, y, z), new T.Quaternion().setFromAxisAngle(EX, rx), new V3(sx, sy, sz)));
      poe(new T.SphereGeometry(.155, 18, 12), COR.time, 1, em(0, .10, .01, 0, .92, 1, 1.12)); poe(new T.SphereGeometry(.10, 12, 8), COR.time, 1, em(0, .02, .125, 0, .95, .62, .95)); poe(new T.SphereGeometry(.135, 14, 8, 0, 6.3, .9, 1.1), COR.preto, 0, em(0, .10, .045, 0, .90, .80, 1.02)); poe(new T.BoxGeometry(.19, .018, .16), COR.branco, 0, em(0, .215, .17, -.18)); poe(new T.CylinderGeometry(.062, .075, .14, 10), COR.preto, 0, em(0, -.06, -.01));
      const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(P_, 3)); g2.setAttribute('normal', new T.Float32BufferAttribute(N_, 3)); g2.setAttribute('color', new T.Float32BufferAttribute(C_, 3)); g2.setAttribute('aTime', new T.Float32BufferAttribute(F_, 1)); out.push(g2);
    }
    hero.root.visible = antes; X.pil = { id: g.pessoa(), g: out }; return out;
  }
  /* a moto dos rivais é a mesma de quem joga (moto-modelo.js); a pintura da equipe troca de cor no material */
  function moto() { return X.motoG ||= window.MotoModelo(T).geo; }
  const matM = () => X.mMoto = X.mMoto || (() => { const m = window.MotoModelo(T).materialRival(); if (city.compart) city.compart.add(m); return m; })();
  function monta() {
    if (!real || pecas) return; const mt = matT(), faz = (g2, mm = mt) => { const c = new T.BufferGeometry(); for (const k in g2.attributes) c.setAttribute(k, g2.attributes[k]); const m = new T.InstancedMesh(c, mm, N); m.castShadow = true; m.receiveShadow = !low; m.frustumCulled = false; for (let i = 0; i < N; i++) { m.setMatrixAt(i, ZERO); m.setColorAt(i, city.C(EQ[i].cor)); } world.add(m); return m; };
    const mg = moto(); pecas = { q: faz(mg.q, matM()), r0: faz(mg.r0, matM()), r1: faz(mg.r1, matM()), pil: veste().map(g2 => faz(g2)) }; for (const k of [pecas.q, pecas.r0, pecas.r1, ...pecas.pil]) if (city.sonda && city.sonda.oculta) city.sonda.oculta.push(k);
  }
  const V = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, inc: 0, pose: 0, giroC: 0, flip: 0 }, EIXO = [[0, .34, -.66], [0, .34, .74]];
  /* cada piloto entra só na pose que está usando, e quem está fora de vista não entra em nenhuma: antes a placa calculava os quatro pilotos nas quatro poses, 165 mil triângulos, para mostrar um quarto deles */
  const nP = [0, 0, 0, 0], corE = []; let nM = 0; const bota = (m, n, M, i) => { m.setMatrixAt(n, M); m.setColorAt(n, corE[i] ||= city.C(EQ[i].cor)); };
  function fecha() { pecas.pil.forEach((m, k) => { m.count = nP[k]; if (!nP[k]) m.visible = false; }); for (const m of [pecas.q, pecas.r0, pecas.r1]) { m.count = nM; if (!nM) m.visible = false; } for (const m of [pecas.q, pecas.r0, pecas.r1, ...pecas.pil]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } nP.fill(0); nM = 0; }
  function pinta(i, v, roda, ve) {
    if (!ve) return;
    /* corpo e moto giram juntos: rumo, tombo, inclinação na curva, nariz e mortal, em volta do meio */
    Q1.setFromAxisAngle(EY, v.yaw).multiply(Q2.setFromAxisAngle(EZ, v.inc + v.giroC * 1.35)).multiply(Q2.setFromAxisAngle(EX, -v.pit)); va.set(v.x, v.y + .02, v.z); if (v.flip) { const c = new V3(0, .8, 0).applyQuaternion(Q1); Q2.setFromAxisAngle(EX, v.flip * 2 * PI); Q1.multiply(Q2); va.add(c).sub(new V3(0, .8, 0).applyQuaternion(Q1)); } M1.compose(va, Q1, vb); bota(pecas.q, nM, M1, i); bota(pecas.pil[v.pose], nP[v.pose]++, M1, i);
    for (let k = 0; k < 2; k++) { M2.compose(va.set(...EIXO[k]), Q2.setFromAxisAngle(EX, roda), vb); bota(pecas[k ? 'r1' : 'r0'], nM, M2.premultiply(M1), i); } nM++;
  }
  let somM = 0; function desenha(dt, camera, rep) {
    if (!real || !pecas) return; const mostra = corre || rep; for (const k of [pecas.q, pecas.r0, pecas.r1, ...pecas.pil]) k.visible = mostra; if (!mostra) return;
    if (rep) { /* no replay cada um volta para onde estava naquele instante */ const F = fita, w = W.t; let a = 0, b = F.n - 1; if (b < 1) return; while (b - a > 1) { const m = a + b >> 1; if (F.d[m * F.NF] <= w) a = m; else b = m; } const oa = a * F.NF, ob = b * F.NF, u = clamp((w - F.d[oa]) / Math.max(.001, F.d[ob] - F.d[oa]), 0, 1); for (const r of R) { const p = oa + 1 + r.i * 8, q = ob + 1 + r.i * 8, m = j => F.d[p + j] + (F.d[q + j] - F.d[p + j]) * u; V.x = m(0); V.y = m(1); V.z = m(2); V.yaw = F.d[p + 3]; V.pit = m(4); V.inc = m(5); V.pose = Math.round(F.d[p + 6] % 10) & 3; V.giroC = (F.d[p + 6] - V.pose) / 10; V.flip = F.d[p + 7]; pinta(r.i, V, -V.z * 2.9, true); } }
    else { const k = acc / H; let vz = 1e9, vv = null; for (const r of R) { V.x = r.x1 === undefined ? r.x : mix(r.x1, r.x, k); V.y = r.x1 === undefined ? r.y : mix(r.y1, r.y, k); V.z = r.x1 === undefined ? r.z : mix(r.z1, r.z, k); V.yaw = r.yaw; V.pit = r.pit; V.inc = r.inc; V.pose = r.pose; V.giroC = r.giroC; V.flip = r.flip < 0 ? 0 : (r.flip * r.flip * (3 - 2 * r.flip)) * r.gira; const d = Math.hypot(V.x - camera.position.x, V.z - camera.position.z); pinta(r.i, V, r.roda, d < 420); if (d < vz && r.cai <= 0) { vz = d; vv = r; } if (r.g && r.v > 8 && d < 70 && g.rastro && r.cai <= 0) g.rastro(r, dt); if (r.turbo > 0 && g.fogo && d < 90) g.fogo(r, dt); }
      /* o ronco de quem está mais perto, do lado em que ele está */
      if (vv) { const e = camera.matrixWorld.elements, dx = vv.x - camera.position.x, dz = vv.z - camera.position.z, q = Math.max(1, Math.hypot(dx, dz)); som.motoRival(g.vivo() && vz < 46 ? (1 - vz / 46) ** 1.4 : 0, conta > 0 ? 3 + 3 * Math.sin(t * 5 + vv.i) : vv.v, clamp((dx * e[0] + dz * e[2]) / q * .9, -.9, .9), (P.p.z - vv.z) / q * -(P.v.z + vv.v), vv.turbo > 0); } else som.motoRival(0, 0); }
    fecha();
  }
  return { R, monta, grade, avanca, lugar, chegou, desenha, derruba, get t() { return t; }, get conta() { return conta; }, get preso() { return corre && conta > 0; }, get largou() { return largou; }, get tabela() { return ordem; }, get corre() { return corre; }, set corre(v) { corre = v; }, fita, para() { corre = false; }, soltar() { som.motoRival(0, 0); if (pecas) for (const k of [pecas.q, pecas.r0, pecas.r1, ...pecas.pil]) { k.dispose(); if (city.sonda && city.sonda.oculta) { const l = city.sonda.oculta, i = l.indexOf(k); if (i >= 0) l.splice(i, 1); } } pecas = null; } };
};
