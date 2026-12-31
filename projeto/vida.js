/* Gente na cidade: pessoas de verdade (Microsoft Rocketbox, licença MIT) com gestos gravados, em malha leve.
   Público nas sacadas e telhados, pedestres nas calçadas, equipes de reportagem ao lado do percurso e bombeiros no desabamento.
   Cada pose é calculada uma vez e guardada numa imagem; a placa de vídeo só lê a linha do quadro. Perto usa a malha detalhada, longe a simples. */
window.Vida = function (T, scene, low) {
  const N = low ? 60 : 150, PERTO = low ? 15 : 27, COR = h => new T.Color(h).convertSRGBToLinear(), pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a), grupo = new T.Group(); scene.add(grupo);
  const FUNCAO = { rep: 1, cin: 1, ope: 1, bom: 1 }, LEVE = new Set(['fa5', 'fa13', 'ma14', 'ma16']); let tipos = [], modos = null, pronta = false, falhou = false;
  const CIMA = ['#c23b34', '#2f5d9b', '#d9d2c2', '#33373d', '#d8a02f', '#3f7f5a', '#7a4b8f', '#d97c9b', '#5b98a8', '#8d3a2a', '#e6e2d6'], BAIXO = ['#2f3c5c', '#26282d', '#75644e', '#535860', '#8d7c62', '#3a5074'];

  /* ---------- carga e preparo das poses ---------- */
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), textura = (u, srgb) => new Promise((ok, no) => new T.TextureLoader().load(u, t => { t.flipY = false; if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = low ? 1 : 4; t.generateMipmaps = true; if (u === 'gente_m.webp') { t.format = T.RGFormat; t.internalFormat = 'RG8'; } /* a máscara só usa dois canais */ ok(t); }, undefined, no));
  const PAI = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 15, 0, 17, 18, 19], Q = T.Quaternion, V3 = T.Vector3;
  const mats = [], half = v => T.DataUtils.toHalfFloat(v);
  /* pano, pele e cabelo não espelham o sol: contra a luz o brilho rasante deixava mechas e golas brancas */
  const FOSCO = ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n float fk=.04+.20*smoothstep(.02,.22,dot(diffuseColor.rgb,vec3(.333)));reflectedLight.directSpecular*=fk;reflectedLight.indirectSpecular*=fk;'], fosco = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace(...FOSCO); }; m.customProgramCacheKey = () => 'fosco'; };
  function material(atlas, masc, tP, tN, w, h) {
    const m = new T.MeshStandardMaterial({ map: atlas, roughness: .82, metalness: 0, alphaTest: .45, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tP: { value: tP }, tN: { value: tN }, tM: { value: masc }, tS: { value: new T.Vector2(w, h) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute float vid;attribute vec4 iQ;attribute vec3 iT,iC;uniform highp sampler2D tP,tN;uniform vec2 tS;varying vec3 vT,vC;varying vec2 vM;
        vec3 le(sampler2D t,float f){return texture2D(t,vec2((vid+.5)/tS.x,(f+.5)/tS.y)).xyz;}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(le(tN,iQ.x),le(tN,iQ.y),iQ.z)*2.-1.);vT=iT;vC=iC;vM=uv;')
        .replace('#include <begin_vertex>', 'vec3 transformed=mix(le(tP,iQ.x),le(tP,iQ.y),iQ.z)*iQ.w;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tM;varying vec3 vT,vC;varying vec2 vM;').replace('#include <map_fragment>', `#include <map_fragment>
        {vec2 k=texture2D(tM,vM).rg;float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));l=sqrt(l);if(vT.r>=0.)diffuseColor.rgb=mix(diffuseColor.rgb,min(vT*l*l*1.0,vec3(.92)),smoothstep(.35,.75,k.r)*.9);if(vC.r>=0.)diffuseColor.rgb=mix(diffuseColor.rgb,min(vC*l*l*1.0,vec3(.92)),smoothstep(.35,.75,k.g)*.9);}`).replace(...FOSCO);
    };
    m.customProgramCacheKey = () => 'gente'; mats.push(m); return m;
  }
  /* pose de cada quadro: rotações das 21 juntas -> posição de cada ponto da malha */
  function assa(g, poses, nq, bin) {
    const nv = g.nv; let o = g.o; const pega = (C, k) => { const a = new C(bin, o, nv * k); o += a.byteLength; return a; }, vp = pega(Int16Array, 3); o += (4 - o % 4) % 4; const vn = pega(Int8Array, 4), uv = pega(Uint16Array, 2), si = pega(Uint8Array, 4), sw = pega(Uint8Array, 4), ind = new Uint16Array(bin, o, g.n1 + g.n0);
    const P = new Uint16Array(nv * nq * 4), Nn = new Uint8Array(nv * nq * 4), RI = g.R.map(r => new Q(...r).conjugate()), J = g.J.map(p => new V3(...p)), off = g.off.map(p => new V3(...p)), gq = PAI.map(() => new Q()), gp = PAI.map(() => new V3()), A = new Float32Array(21 * 12), m4 = new T.Matrix4(), q = new Q(), v = new V3(), e = g.esc, pega_ = {};
    for (let f = 0; f < nq; f++) {
      const b = f * 87, k = 1 / 32767; for (let i = 0; i < 21; i++) { q.set(poses[b + i * 4] * k, poses[b + i * 4 + 1] * k, poses[b + i * 4 + 2] * k, poses[b + i * 4 + 3] * k).normalize(); if (i) { gq[i].copy(gq[PAI[i]]).multiply(q); gp[i].copy(off[i]).applyQuaternion(gq[PAI[i]]).add(gp[PAI[i]]); } else { gq[0].copy(q); gp[0].set(0, poses[b + 85] * k * 2 * g.h, 0); } }
      for (let i = 0; i < 21; i++) { m4.makeRotationFromQuaternion(q.copy(gq[i]).multiply(RI[i])); const t = m4.elements; v.copy(J[i]).applyMatrix4(m4).multiplyScalar(-e).add(gp[i]); const a = i * 12; A[a] = t[0]; A[a + 1] = t[4]; A[a + 2] = t[8]; A[a + 3] = v.x; A[a + 4] = t[1]; A[a + 5] = t[5]; A[a + 6] = t[9]; A[a + 7] = v.y; A[a + 8] = t[2]; A[a + 9] = t[6]; A[a + 10] = t[10]; A[a + 11] = v.z; }
      const s = e / 15000; let w = f * nv * 4, ymin = 9; const tmp = assa.t && assa.t.length >= nv * 3 ? assa.t : assa.t = new Float32Array(nv * 3);
      for (let i = 0; i < nv; i++) { const x = vp[i * 3] * s, y = vp[i * 3 + 1] * s, z = vp[i * 3 + 2] * s, nx = vn[i * 4], ny = vn[i * 4 + 1], nz = vn[i * 4 + 2]; let px = 0, py = 0, pz = 0, ax = 0, ay = 0, az = 0; for (let j = 0; j < 3; j++) { const c = sw[i * 4 + j] / 255; if (!c) continue; const a = si[i * 4 + j] * 12; px += c * (A[a] * x + A[a + 1] * y + A[a + 2] * z + A[a + 3]); py += c * (A[a + 4] * x + A[a + 5] * y + A[a + 6] * z + A[a + 7]); pz += c * (A[a + 8] * x + A[a + 9] * y + A[a + 10] * z + A[a + 11]); ax += c * (A[a] * nx + A[a + 1] * ny + A[a + 2] * nz); ay += c * (A[a + 4] * nx + A[a + 5] * ny + A[a + 6] * nz); az += c * (A[a + 8] * nx + A[a + 9] * ny + A[a + 10] * nz); }
        tmp[i * 3] = px; tmp[i * 3 + 1] = py; tmp[i * 3 + 2] = pz; if (py < ymin) ymin = py; const l = 127 / (Math.hypot(ax, ay, az) || 1); Nn[w + i * 4] = 128 + ax * l; Nn[w + i * 4 + 1] = 128 + ay * l; Nn[w + i * 4 + 2] = 128 + az * l; }
      const sobe = f >= modos.vibra[0] && f < modos.vibra[0] + modos.vibra[1] || f >= modos.corre[0] && f < modos.corre[0] + modos.corre[1] ? Math.min(0, -ymin) * -1 * 0 - Math.min(0, ymin) : -ymin; // os pés encostam no chão; quem pula ou corre pode sair dele
      for (let i = 0; i < nv; i++) { P[w + i * 4] = half(tmp[i * 3]); P[w + i * 4 + 1] = half(tmp[i * 3 + 1] + sobe); P[w + i * 4 + 2] = half(tmp[i * 3 + 2]); P[w + i * 4 + 3] = 15360; }
      if (g.n === 'rep' || g.n === 'cin' || modos.celular && f >= modos.celular[0] && f < modos.celular[0] + modos.celular[1]) pega_[f] = { r: [gp[12].clone().setY(gp[12].y + sobe), gq[12].clone()], l: gp[8].clone().setY(gp[8].y + sobe), c: gp[4].clone().setY(gp[4].y + sobe) };
    }
    const tx = (d, t) => { const x = new T.DataTexture(d, nv, nq, T.RGBAFormat, t); x.minFilter = x.magFilter = T.NearestFilter; x.generateMipmaps = false; x.needsUpdate = true; return x; };
    return { nv, uv, ind, tP: tx(P, T.HalfFloatType), tN: tx(Nn, T.UnsignedByteType), pega: pega_ };
  }
  function malha(g, d, ini, n, cap, mat) {
    const b = new T.InstancedBufferGeometry(), vid = new Float32Array(d.nv); for (let i = 0; i < d.nv; i++) vid[i] = i;
    b.setAttribute('position', new T.BufferAttribute(new Float32Array(d.nv * 3), 3)); b.setAttribute('vid', new T.BufferAttribute(vid, 1)); b.setAttribute('uv', new T.BufferAttribute(d.uv, 2, true)); b.setIndex(new T.BufferAttribute(d.ind.slice(ini, ini + n), 1));
    const inst = (nome, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(cap * k), k); a.setUsage(T.DynamicDrawUsage); b.setAttribute(nome, a); return a; }, m = new T.InstancedMesh(b, mat, cap); m.iQ = inst('iQ', 4); m.iT = inst('iT', 3); m.iC = inst('iC', 3); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.count = 0; m.cap = cap; grupo.add(m); return m;
  }
  async function carregar() {
    const [j, atlas, masc] = await Promise.all([fetch('gente.json').then(r => { if (!r.ok) throw new Error('gente.json ' + r.status); return r.json(); }), low ? textura('gente_leve.webp', true).catch(() => textura('gente.webp', true)) : textura('gente.webp', true) /* no celular a pessoa mais próxima tem uns 150 pontos de altura: a imagem com metade do lado basta, e ocupa 6 MB em vez de 25 */, textura('gente_m.webp')]); modos = j.modos; const poses = new Int16Array(b64(j.poses).buffer), bin = b64(j.dados).buffer;
    for (const g of j.gente) { if (low && LEVE.has(g.n)) continue; const d = assa(g, poses, j.nq, bin), mt = material(atlas, masc, d.tP, d.tN, d.nv, j.nq); tipos.push({ n: g.n, med: g.med, d, perto: malha(g, d, 0, g.n1, FUNCAO[g.n] ? 6 : 8, mt), longe: malha(g, d, g.n1, g.n0, FUNCAO[g.n] ? 10 : 30, mt), lp: [], ll: [] }); await new Promise(r => setTimeout(r, 0)); }
    objetos(); pronta = true; if (ultimo) povoar(...ultimo);
  }
  const pronto = Carga.fim.then(carregar).catch(e => { falhou = true; console.warn('público não carregou', e); });

  /* ---------- objetos: celular, câmera de ombro, microfone e a sombra no pé ---------- */
  let fone, cam, mic, somb, fuz; const caps = low ? 14 : 34;
  function objetos() {
    const std = o => { const m = new T.MeshStandardMaterial({ roughness: .5, ...o }); mats.push(m); return m; }, junta = pecas => { const p = [], n = [], c = [], ix = []; for (const [g, x, y, z, cor, rx = 0, rz = 0] of pecas) { g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); const b = p.length / 3, k = COR(cor); for (let i = 0; i < g.attributes.position.count; i++) { p.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)); n.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); c.push(k.r, k.g, k.b); } for (const i of g.index.array) ix.push(i + b); g.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; };
    const B = (a, b, c) => new T.BoxGeometry(a, b, c), Y = (a, b, h, s = 14) => new T.CylinderGeometry(a, b, h, s), faz = (g, cap) => { const m = new T.InstancedMesh(g, std({ vertexColors: true }), cap); m.frustumCulled = false; m.count = 0; m.castShadow = false; grupo.add(m); return m; };
    fone = faz(junta([[B(.150, .074, .008), 0, 0, 0, '#15171a'], [B(.138, .064, .002), 0, 0, -.0052, '#4a6a88'], [Y(.007, .007, .003, 8), .058, .02, .005, '#2d3238', Math.PI / 2]]), caps);
    /* câmera de TV: corpo, bateria, lente com para-sol, alça, visor, microfone e luz */
    cam = faz(junta([[B(.105, .155, .30), 0, 0, 0, '#1b1d20'], [B(.107, .05, .20), 0, .045, .02, '#2a2d31'], [B(.095, .14, .06), 0, 0, -.18, '#101113'], [Y(.046, .050, .16), 0, .008, .23, '#121315', Math.PI / 2], [B(.125, .098, .05), 0, .008, .325, '#0c0d0e'], [Y(.036, .036, .004), 0, .008, .352, '#3b5a78', Math.PI / 2], [B(.022, .02, .24), 0, .125, .02, '#222529'], [B(.022, .05, .022), 0, .098, .12, '#222529'], [B(.022, .05, .022), 0, .098, -.08, '#222529'], [Y(.022, .022, .11, 10), .085, .062, .12, '#17181a', Math.PI / 2], [Y(.013, .013, .22, 10), -.07, .10, .15, '#2b2b2b', Math.PI / 2], [B(.09, .06, .035), 0, .165, .17, '#2c2f33'], [B(.078, .048, .004), 0, .165, .189, '#fff6df'], [B(.108, .03, .10), 0, -.03, .06, '#c8322b'], [Y(.006, .006, .012, 8), .03, .155, .06, '#ff3a2a']]), low ? 3 : 6);
    mic = faz(junta([[Y(.012, .010, .17, 10), 0, 0, 0, '#191a1c', Math.PI / 2], [new T.SphereGeometry(.026, 12, 9), 0, 0, .105, '#26282b'], [B(.062, .062, .044), 0, 0, .058, '#c8322b'], [B(.0635, .018, .045), 0, 0, .058, '#f2efe6']]), low ? 3 : 6);
    /* fuzil genérico do bando do jogo, sem marca: pendurado na bandoleira, atravessado no peito, com os braços por cima (origem no pé de quem carrega) */
    { const g = junta([[B(.045, .075, .34), 0, .035, .05, '#1c1d1f'], [B(.030, .030, .30), 0, .045, .36, '#26272a'], [B(.040, .050, .20), 0, .040, .30, '#3a2a1c'], [Y(.010, .010, .20, 6), 0, .050, .58, '#141516', Math.PI / 2], [B(.012, .05, .012), 0, .085, .60, '#141516'], [B(.030, .13, .045), 0, -.055, 0, '#2a2018', .3], [B(.030, .19, .055), 0, -.085, .15, '#202124', -.28], [B(.035, .055, .26), 0, .005, -.25, '#3a2a1c', .16], [B(.038, .12, .03), 0, -.02, -.38, '#26201a'], [B(.02, .035, .16), 0, .09, .02, '#141516']]);
      const vz = new V3(.70, -.70, .06).normalize(), vy = new V3(.70, .70, .10), vx = new V3().crossVectors(vy, vz).normalize(); vy.crossVectors(vz, vx); g.applyMatrix4(new T.Matrix4().makeBasis(vx, vy, vz).setPosition(-.03, 1.10, .205));
      const fita = (a, b) => { const p = new V3(...a), q = new V3(...b), h = B(.034, .006, p.distanceTo(q)); h.lookAt(q.clone().sub(p)); p.add(q).multiplyScalar(.5); return [h, p.x, p.y, p.z, '#22241f']; }, f = junta([fita([.20, .93, .20], [.15, 1.36, .155]), fita([.15, 1.36, .155], [.10, 1.50, .02]), fita([-.26, 1.34, .17], [-.15, 1.45, .09]), fita([-.15, 1.45, .09], [-.09, 1.51, -.02])]);
      const u = new T.BufferGeometry(), na = g.attributes.position.count; for (const k of ['position', 'normal', 'color']) u.setAttribute(k, new T.Float32BufferAttribute([...g.attributes[k].array, ...f.attributes[k].array], 3)); u.setIndex([...g.index.array, ...Array.from(f.index.array, i => i + na)]); fuz = faz(u, 8); fuz.material.roughness = .9; fosco(fuz.material); }
    { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(.55, 'rgba(0,0,0,.30)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const mt = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const pl = new T.PlaneGeometry(.95, .95); pl.rotateX(-Math.PI / 2); somb = new T.InstancedMesh(pl, mt, low ? 40 : 90); somb.frustumCulled = false; somb.count = 0; grupo.add(somb); }
  }

  /* ---------- quem está em cena ---------- */
  let gente = [], ultimo = null, relogio = 0, publico = []; const M4 = new T.Matrix4(), QY = new Q(), EY = new V3(0, 1, 0), S1 = new V3(1, 1, 1), PV = new V3(), qa = new Q(), va = new V3(), qv = new V3();
  const novo = (t, o) => { const a = { t, k: 1, f: Math.random() * 9, vis: .92 + Math.random() * .16, h: FUNCAO[t.n] ? 1 : rnd(.96, 1.04), modo: 'espera', de: -1, mx: 1, ate: 0, ...o }; a.cima = FUNCAO[t.n] || Math.random() < .35 ? null : tinge(pick(CIMA), t.med[0]); a.baixo = FUNCAO[t.n] || Math.random() < .5 ? null : tinge(pick(BAIXO), t.med[1]); if (o.cima) a.cima = tinge(o.cima, t.med[0]); if (o.baixo) a.baixo = tinge(o.baixo, t.med[1]); a.base = a.modo; gente.push(a); return a; }, tinge = (h, m) => { const c = COR(h), k = Math.min(5, .30 / Math.pow(Math.max(.10, m), 1.35)); return [c.r * k * 1.9, c.g * k * 1.9, c.b * k * 1.9]; };
  /* pontos: sacadas e telhados que a cidade oferece; ex.equipes: grupos de reportagem; ex.lugares: público bem perto do percurso; ex.bombeiros */
  function povoar(pontos, z0, z1, ex = {}) {
    ultimo = [pontos, z0, z1, ex]; gente = []; if (!pronta) return; const comuns = tipos.filter(t => !FUNCAO[t.n]), um = n => tipos.find(t => t.n === n) || comuns[0], v = pontos.slice(); for (let i = v.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [v[i], v[j]] = [v[j], v[i]]; }
    const parado = () => pick(['espera', 'espera', 'cruza', 'queixo', 'celular', 'celular', 'acena']); for (const q of ex.lugares || []) novo(pick(comuns), { x: q.x, y: q.y, z: q.z, ry: q.ry, modo: parado(), olha: true });
    (ex.equipes || []).forEach((e, i) => { const c = Math.cos(e.ry), s = Math.sin(e.ry), em = (lx, lz) => ({ x: e.x + lx * c + lz * s, y: e.y, z: e.z - lx * s + lz * c }); // a equipe trabalha virada para e.ry
      novo(um('rep'), { ...em(-.52, 0), ry: e.ry + .55, modo: 'reporter', eq: i, fixo: e.ry + .55 }); if (!e.so) novo(um(e.quem || (i % 2 ? 'ope' : 'ma12')), { ...em(.42, .06), ry: e.ry - .55, modo: 'entrevista', eq: i, fixo: e.ry - .55 }); novo(um('cin'), { ...(e.so ? em(.75, .35) : em(0, 2.15)), ry: e.ry + (e.so ? 0 : Math.PI), modo: 'cinegrafista', eq: i, fixo: e.ry + (e.so ? 0 : Math.PI), camera: true }); });
    for (const q of ex.bombeiros || []) novo(um('bom'), { x: q.x, y: q.y, z: q.z, ry: q.ry, modo: q.modo || 'aponta', olha: !q.fixo, bom: true });
    /* cenas prontas da fase (favela.js) e ruas por onde se anda, quando a rua não é a avenida lá embaixo */
    for (const q of pontos.cenas || []) { const { t: tt, ...o } = q; novo(tt ? um(pick(tt)) : pick(comuns), { modo: 'espera', cena: true, ...o }); }
    const cota = pontos.cenas ? gente.length + (low ? 12 : 40) : Math.floor(N * .62); for (const q of v) { if (gente.length >= cota) break; novo(pick(comuns), { x: q.x, y: q.y, z: q.z, ry: q.ry, modo: parado(), olha: true }); }
    if (pontos.vias) for (let i = 0; gente.length < N + (low ? 6 : 0) && i < 300; i++) { const via = pontos.vias[i % pontos.vias.length], d = Math.random() < .5 ? -1 : 1, z = rnd(via.z1, via.z0); novo(pick(comuns), { via, dx: rnd(-via.l, via.l), x: via.x(z), y: via.y(z), z, ry: d > 0 ? 0 : Math.PI, v: d * rnd(1.0, 1.5), modo: 'anda', z0: via.z0, z1: via.z1 }); }
    while (gente.length < N) { const s = Math.random() < .5 ? -1 : 1, d = Math.random() < .5 ? -1 : 1; novo(Math.random() < .06 ? um('ope') : pick(comuns), { x: s * 14 + (Math.random() < .5 ? -1 : 1) * rnd(4.5, 5.7), y: -59.86, z: rnd(z1, z0), ry: d > 0 ? 0 : Math.PI, v: d * rnd(1.1, 1.6), modo: 'anda', z0, z1 }); }
  }
  const troca = (a, m) => { if (a.modo === m) return; a.de = a.fa || 0; a.mx = 0; a.modo = m; a.f = 0; };
  let susto = 0; const BL = [-1, -1, -1];
  function update(dt, p) {
    if (!grupo.visible || !pronta) return; relogio += dt; for (const t of tipos) t.lp.length = t.ll.length = 0; let nf = 0, nc = 0, nm = 0, ns = 0, na = 0; susto = Math.max(0, susto - dt);
    for (const a of gente) {
      if (a.v) { const k = a.foge ? 3.4 : 1; a.z += a.v * k * dt; if (a.ronda) { if (a.z > a.z0 && a.v > 0 || a.z < a.z1 && a.v < 0) a.v = -a.v; const d = Math.atan2(Math.sin((a.v > 0 ? 0 : Math.PI) - a.ry), Math.cos((a.v > 0 ? 0 : Math.PI) - a.ry)); a.ry += d * Math.min(1, dt * 5); } else { if (a.z > a.z0) a.z = a.z1; if (a.z < a.z1) a.z = a.z0; } if (a.via) { a.x = a.via.x(a.z) + a.dx; a.y = a.via.y(a.z); } }
      const dx = p.x - a.x, dz = p.z - a.z, dy = p.y - a.y, d2 = dx * dx + dz * dz + dy * dy * .5; if (a.z > p.z + 34 || a.z < p.z - 115) continue;
      if (a.olha || a.camera && d2 < 700 || a.eq !== undefined && a.modo === 'aponta') { if (d2 < 2500) { const q = Math.atan2(dx, dz), d = Math.atan2(Math.sin(q - a.ry), Math.cos(q - a.ry)); a.ry += d * Math.min(1, dt * (a.camera ? 4 : 2.2)); } } else if (a.fixo !== undefined) { const d = Math.atan2(Math.sin(a.fixo - a.ry), Math.cos(a.fixo - a.ry)); a.ry += d * Math.min(1, dt * 2); }
      if (!a.v) { a.ate -= dt; if (a.eq !== undefined && !a.camera) troca(a, d2 < 90 ? (a.base === 'reporter' ? 'aponta' : 'vibra') : a.base); else if (a.olha || a.bom) troca(a, a.ate > 0 ? a.festa : a.base); }
      const M = modos[a.modo], n = M[1]; let u; a.f += dt * a.vis; if (a.v) u = a.f * Math.abs(a.v) * (a.foge ? 3.4 : 1) / (a.foge ? 3.62 : 1.33); else u = a.f / M[2]; let f; if (M[3]) { u %= 2; f = (u > 1 ? 2 - u : u) * (n - 1); } else f = (u % 1) * (n - 1); const i0 = Math.min(n - 1, f | 0), i1 = Math.min(n - 1, i0 + 1); let A = M[0] + i0, B = M[0] + i1, x = f - i0; if (a.mx < 1) { a.mx = Math.min(1, a.mx + dt * 3.4); B = M[0] + Math.round(f); A = a.de; x = a.mx * a.mx * (3 - 2 * a.mx); if (a.mx >= 1) { A = B; x = 0; } } a.fa = x > .5 ? B : A; a.A = A; a.B = B; a.X = x;
      const cam2 = d2 < PERTO * PERTO * (a.cena ? .36 : 1), l = cam2 && a.t.lp.length < a.t.perto.cap ? a.t.lp : a.t.ll; if (l === a.t.ll && l.length >= a.t.longe.cap) continue; l.push(a);
      if (d2 < 3600 && ns < somb.instanceMatrix.count) somb.setMatrixAt(ns++, M4.makeTranslation(a.x, a.y + .02, a.z));
      if (a.arma && na < 8 && d2 < 9000) fuz.setMatrixAt(na++, M4.compose(PV.set(a.x, a.y, a.z), QY.setFromAxisAngle(EY, a.ry), qv.set(a.h, a.h, a.h)));
      if (d2 < 1600) { const g = a.t.d.pega[a.fa]; if (g) { QY.setFromAxisAngle(EY, a.ry); const poe = (m, i, v, q) => { va.copy(v).multiplyScalar(a.h).applyQuaternion(QY); PV.set(a.x + va.x, a.y + va.y, a.z + va.z); m.setMatrixAt(i, M4.compose(PV, qa.copy(QY).multiply(q), S1)); };
        if (a.modo === 'celular' && nf < fone.instanceMatrix.count) { va.copy(g.r[0]).add(g.l).multiplyScalar(.5); va.y += .075; va.z += .055; poe(fone, nf++, va.clone(), IDQ); }
        else if (a.camera && nc < cam.instanceMatrix.count) { va.copy(g.c); va.x -= .175; va.y -= .02; va.z += .03; poe(cam, nc++, va.clone(), IDQ); }
        else if (a.modo === 'reporter' && nm < mic.instanceMatrix.count) { va.set(.030, -.083, .0).applyQuaternion(g.r[1]).add(g.r[0]); poe(mic, nm++, va.clone(), g.r[1]); } } }
    }
    fone.count = nf; cam.count = nc; mic.count = nm; somb.count = ns; fuz.count = na; fuz.visible = na > 0; for (const m of [fone, cam, mic, somb, fuz]) m.instanceMatrix.needsUpdate = true;
    for (const t of tipos) for (const [m, l] of [[t.perto, t.lp], [t.longe, t.ll]]) { m.count = l.length; m.visible = l.length > 0; if (!l.length) continue; l.forEach((a, i) => { m.iQ.setXYZW(i, a.A, a.B, a.X, a.h); m.iT.setXYZ(i, ...(a.cima || BL)); m.iC.setXYZ(i, ...(a.baixo || BL)); PV.set(a.x, a.y, a.z); m.setMatrixAt(i, M4.compose(PV, QY.setFromAxisAngle(EY, a.ry), S1)); }); m.iQ.needsUpdate = m.iT.needsUpdate = m.iC.needsUpdate = m.instanceMatrix.needsUpdate = true; }
  }
  const IDQ = new Q();
  /* quem está perto comemora quando a pessoa faz bonito */
  function vibrar(p, t = 2.2) { for (const a of gente) if (a.olha && !a.arma && Math.abs(a.z - p.z) < 38 && Math.random() < .75) { a.ate = t + Math.random() * 1.4; a.festa = Math.random() < .5 ? 'aplaude' : 'vibra'; } }
  /* perigo: quem está na calçada corre para longe, quem está no telhado aponta */
  function assustar(z, on = true) { for (const a of gente) if (a.arma) continue; else if (a.v) { a.foge = on; if (on && Math.abs(a.z - z) < 90) { a.v = Math.abs(a.v) * (a.z > z ? 1 : -1); a.ry = a.v > 0 ? 0 : Math.PI; } a.modo = on ? 'corre' : 'anda'; } else if (a.olha && Math.abs(a.z - z) < 120) { a.ate = on ? 14 : 0; a.festa = 'aponta'; } }
  return { povoar, update, vibrar, assustar, mesh: grupo, mats, pronto, get pronta() { return pronta; }, get falhou() { return falhou; }, set ligada(v) { grupo.visible = v; }, get n() { return gente.length; }, get gente() { return gente; }, get tris() { return tipos.reduce((s, t) => s + t.perto.count * t.perto.geometry.index.count / 3 + t.longe.count * t.longe.geometry.index.count / 3, 0) | 0; } };
};
