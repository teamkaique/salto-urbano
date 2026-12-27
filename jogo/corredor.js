/* Corredor: pessoa realista (Microsoft Rocketbox, licença MIT) movida por capturas de atletas reais
   (Rocketbox e Carnegie Mellon Mocap, uso livre). Contatos com parede, borda e obstáculo usam cinemática inversa.
   Caminho de cada quadro: gesto calculado + captura -> mistura com inércia -> pés e mãos corrigidos -> esqueleto da pessoa. */
const BANCO = { p: {}, t: {}, mov: null, mov2: null, mov3: null }; // modelos, roupas e gravações são lidos uma vez e servem para todas as pessoas em cena
const leClipes = u => Carga.json(u).then(j => { const s = atob(j.dados), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const d = new Int16Array(b.buffer); for (const n in j.clipes) j.clipes[n].d = d; return j.clipes; });
window.Corredor = function (T, scene, city, so = {}) { // so.boneco: só mostra poses gravadas, sem carregar capturas
  const D = Math.PI / 180, root = new T.Group(), spin = new T.Group(); root.add(spin); scene.add(root);
  const PI2 = Math.PI, V3 = T.Vector3, Q4 = T.Quaternion, OSSOS = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'], IX = {}; OSSOS.forEach((n, i) => IX[n] = i);
  const PAI = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' }; for (const s of 'LR') Object.assign(PAI, { ['clav' + s]: 'chest', ['arm' + s]: 'clav' + s, ['fore' + s]: 'arm' + s, ['hand' + s]: 'fore' + s, ['thigh' + s]: 'hips', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s, ['toe' + s]: 'foot' + s });

  /* ---------- esqueleto guia (olhando para +z, braços ao lado do corpo), com as medidas da pessoa ---------- */
  const B = {}, POS = { hips: [0, .94, 0], spine: [0, .287, -.009], chest: [0, .160, -.012], neck: [0, .210, .008], head: [0, .069, .022] };
  for (const [k, s] of [['L', 1], ['R', -1]]) Object.assign(POS, { ['clav' + k]: [s * .076, .145, -.004], ['arm' + k]: [s * .130, -.032, -.002], ['fore' + k]: [0, -.300, 0], ['hand' + k]: [0, -.285, 0], ['thigh' + k]: [s * .093, 0, 0], ['shin' + k]: [0, -.418, 0], ['foot' + k]: [0, -.417, 0], ['toe' + k]: [s * .01, -.085, .135] });
  for (const n of OSSOS) { const b = new T.Object3D(); b.position.set(...POS[n]); B[n] = b; root.add(b); }

  /* ---------- a pessoa ---------- */
  const PESSOAS = { '10': 'Rafa', '04': 'Téo', '18': 'Nico', F2: 'Lia' }, corpo = new T.Group(); root.add(corpo); let pessoa = null, fpv = false; const cache = {};
  const LEVE = !!(city && city.leve) || matchMedia('(pointer:coarse)').matches, carTex = (u, srgb) => new Promise(ok => Carga.img(LEVE ? u.replace(/_(body|head)\.webp$/, '_$1_1k.webp') : u).then(i => { const t = new T.Texture(i); t.needsUpdate = true; if (LEVE && t.image.width > 1024) { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(t.image, 0, 0, 1024, 1024); t.image = c; t.needsUpdate = true; } if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = LEVE ? 4 : 8; ok(t); }).catch(() => ok(null)));
  const fantasma = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); fantasma.skinning = true; // em primeira pessoa a cabeça some, mas a sombra fica
  const lerPessoa = id => BANCO.p[id] ||= (async () => {
    const h = await Carga.json(`pessoa${id}.json`), buf = Uint8Array.from(atob(h.dados), c => c.charCodeAt(0)).buffer; h.dados = null;
    const partes = [...new Set(h.grupos.map(g => g[2]))], tx = {}; await Promise.all(partes.map(async p => { tx[p] = p === 'opacity' ? [await carTex(`p${id}_opacity.webp`, true)] : await Promise.all([carTex(`p${id}_${p}.webp`, true), carTex(`p${id}_${p}_n.jpg`), carTex(`p${id}_${p}_s.webp`), p === 'body' ? carTex(`p${id}_masc.png`) : null]); }));
    let o = 0; const n = h.nv, g = new T.BufferGeometry(), pega = (C, k, m) => { const a = new C(buf, o, n * k); o += a.byteLength; if (m) o += (4 - o % 4) % 4; return a; };
    g.setAttribute('position', new T.BufferAttribute(pega(Float32Array, 3), 3)); g.setAttribute('normal', new T.BufferAttribute(pega(Int8Array, 3, true), 3, true)); g.setAttribute('uv', new T.BufferAttribute(pega(Float32Array, 2), 2)); g.setAttribute('skinIndex', new T.BufferAttribute(pega(Uint8Array, 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(pega(Uint8Array, 4), 4, true)); const ind = new Uint16Array(buf, o, h.ni);
    const geos = h.grupos.map(([a, c]) => { const k = new T.BufferGeometry(); for (const x in g.attributes) k.setAttribute(x, g.attributes[x]); k.setIndex(new T.BufferAttribute(ind.subarray(a, a + c), 1)); return k; }); return { h, tx, partes, geos };
  })().catch(e => { delete BANCO.p[id]; throw e; });
  async function carregar(id) {
    if (cache[id]) return cache[id]; const { h, tx, partes, geos } = await lerPessoa(id);
    const grupo = new T.Group(), ossos = h.ossos.map(b => { const k = new T.Bone(); k.name = b.n; k.position.set(...b.x); k.quaternion.set(...b.q); k.updateMatrix(); return k; }), mundo = h.ossos.map(b => new T.Matrix4().compose(new V3(...b.x), new Q4(...b.q), new V3(1, 1, 1)));
    const inv = mundo.map(m => m.clone().invert()); h.ossos.forEach((b, i) => { if (b.p >= 0) { const m = new T.Matrix4().multiplyMatrices(inv[b.p], mundo[i]); m.decompose(ossos[i].position, ossos[i].quaternion, new V3()); ossos[b.p].add(ossos[i]); } else grupo.add(ossos[i]); }); const esq = new T.Skeleton(ossos, inv);
    const mats = {}; for (const p of partes) { const m = p === 'opacity' ? new T.MeshStandardMaterial({ map: tx[p][0], alphaTest: .42, side: T.DoubleSide, roughness: .8, envMapIntensity: 1 }) : new T.MeshStandardMaterial({ map: tx[p][0], normalMap: tx[p][1], roughness: p === 'head' ? .62 : .86, envMapIntensity: 1.2 }); m.skinning = true; mats[p] = m; if (p === 'opacity') cabelo(m); else pele(m, tx[p][2], tx[p][3]); }
    const perto = []; for (const [gi, [, , p, q]] of h.grupos.entries()) { const m = new T.SkinnedMesh(geos[gi], mats[p]); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.bind(esq, new T.Matrix4()); if (p === 'opacity') m.customDepthMaterial = (() => { const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tx[p][0], alphaTest: .42 }); d.skinning = true; return d; })(); grupo.add(m); if (q) { m.userData.mat = mats[p]; perto.push(m); } }
    // ligação: rotação do osso guia x constante = rotação do osso da pessoa
    const acha = n => h.ossos.findIndex(b => b.n === n), lig = []; for (const c in h.can) lig.push({ i: h.can[c][0], g: IX[c], k: new Q4(...h.can[c][1]) });
    const meio = acha('Spine'), dedos = []; h.ossos.forEach((b, i) => { const m = /^([LR]) Finger(\d)(\d?)$/.exec(b.n); if (m) dedos.push({ i, s: m[1], pol: m[2] === '0', n: +m[2], j: +(m[3] || 0), r: ossos[i].quaternion.clone() }); });
    const rest = h.ossos.map((b, i) => ossos[i].quaternion.clone()); grupo.scale.setScalar(h.esc); return cache[id] = { id, matC: mats.body, orig: tx.body[0], trajes: BANCO.t[id] ||= {}, h, grupo, ossos, lig, meio, meioK: new Q4(...h.ossos[meio].q), joe: h.joe ? ['L', 'R'].map(k => ({ i: h.joe[k], a: IX['thigh' + k], b: IX['shin' + k], k: new Q4(...h.ossos[h.joe[k]].q) })) : [], dedos, perto, rest };
  }
  /* pele e roupa: o mapa de brilho diz onde é oleoso, úmido ou metálico. A máscara separa tecido de pele.
     Tecido: trama fina de perto e penugem que clareia na borda. Pele: poros, dois brilhos e a luz que atravessa um pouco na passagem para a sombra */
  function pele(m, brilho, masc) {
    const cabeca = !masc, un = { tBr: { value: brilho }, tMa: { value: masc }, tTr: { value: city && city.vis ? city.vis.tx.trama : null }, uCab: { value: cabeca ? 1 : 0 } }, fino = !LEVE && !!un.tTr.value;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, un); s.fragmentShader = `uniform sampler2D tBr,tMa,tTr;uniform float uCab;\n` + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float pano=${cabeca ? '0.' : 'max(texture2D(tMa,vUv).r,texture2D(tMa,vUv).g)'},br=texture2D(tBr,vUv).r;vec3 dc=diffuseColor.rgb;float ePele=(1.-pano)*smoothstep(.015,.07,dc.r-dc.b)*smoothstep(.02,.10,dc.r);{float lp=dot(dc,vec3(.3,.59,.11));diffuseColor.rgb=mix(dc,mix(vec3(lp),dc,.80)*vec3(1.0,.93,.99),ePele);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.30,smoothstep(.02,.55,br));roughnessFactor=mix(roughnessFactor,clamp(.60-br*.55,.22,.62),ePele);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${fino ? `{float lj=smoothstep(3.2,.9,length(vViewPosition));if(lj>.01){vec2 q=vUv*mix(26.,20.,uCab),e=vec2(1./256.,0.);vec2 g0=texture2D(tTr,q).rg,gx=texture2D(tTr,q+e.xy).rg-g0,gy=texture2D(tTr,q+e.yx).rg-g0;vec2 g=vec2(gx.r,gy.r)*pano*.42+vec2(gx.g,gy.g)*ePele*.55;normal=perturbNormal2Arb(-vViewPosition,normal,normalize(vec3(-g*lj,1.)),faceDirection);diffuseColor.rgb*=1.-.16*pano*lj*(1.-g0.r);}}` : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float nvP=clamp(dot(normal,normalize(vViewPosition)),0.,1.);reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.55+vec3(.012))*pow(1.-nvP,3.2)*irradiance*RECIPROCAL_PI*pano*1.5;
        #if NUM_DIR_LIGHTS > 0
          float nl=dot(normal,directionalLights[0].direction);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.085,.020,.012)*directionalLights[0].color*smoothstep(-.40,.10,nl)*(1.-smoothstep(.05,.55,nl))*ePele;
          {vec3 hP=normalize(directionalLights[0].direction+normalize(vViewPosition));float s2=pow(clamp(dot(normal,hP),0.,1.),18.)*.035*ePele*clamp(nl,0.,1.);reflectedLight.directSpecular+=s2*directionalLights[0].color;}
        #endif`); };
    m.customProgramCacheKey = () => 'pele' + (cabeca ? 1 : 0) + (fino ? 1 : 0);
  }
  /* cabelo: a borda dos fios some aos poucos em vez de serrilhar */
  function cabelo(m) { if (LEVE) return; m.alphaToCoverage = true; m.alphaTest = 0; m.roughness = .58; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a=clamp((diffuseColor.a-.40)/max(fwidth(diffuseColor.a)*1.6,.06)+.5,0.,1.);if(diffuseColor.a<.03)discard;'); }; m.customProgramCacheKey = () => 'cabelo'; }
  async function vestir(id) { if (!PESSOAS[id]) id = '10'; const p = await carregar(id); if (pessoa) corpo.remove(pessoa.grupo); pessoa = p; corpo.add(p.grupo); aplicarFP(); return id; }
  /* pinta a roupa: a máscara separa parte de cima (vermelho) e calça (verde); dobras e costuras continuam */
  async function trajar(nome, cores) {
    const p = pessoa; if (!p) return; if (!cores || nome === 'original') { p.matC.map = p.orig; return; }
    if (!p.trajes[nome]) { const masc = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = (window.arquivo || (u => u))(`p${p.id}_masc.png`); }), n = LEVE ? 1024 : 2048, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n; g.drawImage(masc, 0, 0, n, n); const M = g.getImageData(0, 0, n, n).data; g.drawImage(p.orig.image, 0, 0, n, n); const im = g.getImageData(0, 0, n, n), A = im.data, C = cores.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
      for (let i = 0; i < A.length; i += 4) { const k = M[i] > M[i + 1] ? 0 : 1, a = Math.max(M[i], M[i + 1]) / 255; if (a < .05) continue; const L = (A[i] * .3 + A[i + 1] * .59 + A[i + 2] * .11) / 255 / p.h['m' + k], w = a * Math.max(0, Math.min(1, 1 - (L - 2) / .8)), f = Math.min(1.7, .25 + .75 * L); for (let j = 0; j < 3; j++) A[i + j] += (Math.min(255, C[k][j] * f) - A[i + j]) * w; }
      g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.flipY = p.orig.flipY; p.trajes[nome] = t; }
    p.matC.map = p.trajes[nome];
  }
  function aplicarFP() { if (pessoa) for (const m of pessoa.perto) m.material = fpv ? fantasma : m.userData.mat; }

  /* ---------- capturas ---------- */
  let CL = null, DAD = null; const pronto = so.boneco ? Promise.resolve() : (BANCO.mov ||= leClipes('movimento.json')).then(j => { CL = { ...j }; for (const n in CL) { const r = TIT[n]; if (r) { Object.assign(CL[n], r); (REP[r.g] ||= []).push(n); } }
    (BANCO.mov2 ||= Carga.fim.then(() => leClipes('movimento2.json'))).then(j => { for (const n in j) { const c = j[n]; CL[n] = c; (REP[c.g] ||= []).push(n); } mais = true; }).catch(e => console.warn('repertório extra não carregou', e)); (BANCO.mov3 ||= Carga.fim.then(() => leClipes('movimento3.json'))).then(j => { for (const n in j) CL[n] = j[n]; }).catch(e => console.warn('golpes gravados não carregaram', e)); });
  /* repertório: cada momento do jogo tem um saco de gravações; sorteia sem repetir até o saco acabar */
  let mais = false; const REP = {}, saco = {}, ultimo = {}, usados = new Set(), tit = (g, o) => Object.fromEntries(Object.entries(o).map(([n, t]) => [n, { g, t }]));
  const TIT = { ...tit('andar', { andar: 'Andar' }), ...tit('estilo', { trote: 'Trote', curva: 'Corrida em curva' }), ...tit('salto', { salto: 'Salto correndo', grupado: 'Salto grupado' }), ...tit('parado_salto', { vertical: 'Salto vertical' }), ...tit('acro', { mortal: 'Mortal para a frente' }), ...tit('rolar', { rolar: 'Rolamento' }), ...tit('passo', { passo_alto: 'Passo alto' }), ...tit('arranque', { arranque: 'Arrancada' }), ...tit('saida', { sai_baixo: 'Saída do deslize' }), ...tit('parada', { frear: 'Freada' }), ...tit('pouso', { amortece: 'Pouso pesado' }), ...tit('gesto', { olha: 'Olhar em volta', bracos: 'Alongar os braços', perna: 'Soltar a perna', alonga: 'Alongamento', parado: 'Parado', cansado: 'Recuperar o ar' }), ...tit('outros', { viga: 'Equilíbrio na viga', balanco: 'Balanço na barra', mergulho: 'Mergulho do kong' }) };
  const VELOZ = new Set(['salto', 'sl0', 'sl1', 'sl4', 'sl6', 'sl7', 'sl8', 'sl9', 'sl10', 'sl11']);
  const FRENTE = new Set(['sp2', 'sp5', 'sp10', 'sp11', 'sl12', 'sl13', 'sl14', 'grupado']), BASE = new Set(['tempo', 'tiro', 'trote', 'corrida', 'sprint', 'curva', 'andar', 'parado', 'cansado', 'frear']);
  function tira(g, chave, serve) { const k = g + chave; let s = saco[k]; if (!s || !s.length || s.mais !== mais) { s = saco[k] = (g === 'medio' ? [...REP.salto, ...REP.parado_salto] : REP[g] || []).filter(n => !BASE.has(n) && (!serve || serve(CL[n], n))); s.mais = mais; for (let i = s.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [s[i], s[j]] = [s[j], s[i]]; } if (s.length > 1 && s[s.length - 1] === ultimo[k]) s.reverse(); } const n = s.pop() || null; if (n) { usados.add(n); ultimo[k] = n; } return n; }
  const novaPose = () => ({ q: OSSOS.map(() => new Q4()), h: new V3() }), ESP = OSSOS.map(n => IX[/[LR]$/.test(n) ? n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L') : n]), qa = new Q4(), qb = new Q4(), qc = new Q4(), va = new V3(), vb = new V3(), vc = new V3(), vd = new V3(), ve = new V3();
  /* lê a captura no instante u (0..1); espelhar troca esquerda e direita */
  function ler(nome, u, esp, out) {
    const c = CL[nome], DAD = c.d, N = c.n, f = Math.max(0, Math.min(.99999, c.ciclo ? u - Math.floor(u) : u)) * (N - 1), a = f | 0, t = f - a, p0 = c.ini + a * 87, p1 = c.ini + Math.min(N - 1, a + 1) * 87;
    for (let i = 0; i < 21; i++) { const k = esp ? ESP[i] : i; qa.set(DAD[p0 + k * 4], DAD[p0 + k * 4 + 1], DAD[p0 + k * 4 + 2], DAD[p0 + k * 4 + 3]).normalize(); qb.set(DAD[p1 + k * 4], DAD[p1 + k * 4 + 1], DAD[p1 + k * 4 + 2], DAD[p1 + k * 4 + 3]).normalize(); qa.slerp(qb, t); if (esp) { qa.y *= -1; qa.z *= -1; } out.q[i].copy(qa); }
    const e = 2 / 32767; out.h.set((DAD[p0 + 84] * (1 - t) + DAD[p1 + 84] * t) * e * (esp ? -1 : 1), (DAD[p0 + 85] * (1 - t) + DAD[p1 + 85] * t) * e, (DAD[p0 + 86] * (1 - t) + DAD[p1 + 86] * t) * e); return out;
  }
  function misturar(a, b, t, out) { for (let i = 0; i < 21; i++) out.q[i].copy(a.q[i]).slerp(b.q[i], t); out.h.copy(a.h).lerp(b.h, t); return out; }
  const shadow = new T.Mesh(new T.CircleGeometry(.34, 20), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: .25, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.visible = false; scene.add(shadow);

  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  /* ---------- ciclos de marcha: ângulos ao longo da passada (0 = pé toca o chão) ---------- */
  const RUNC = { hip: [40, 32, 14, -6, -20, -10, 14, 42, 58, 52], kn: [18, 38, 36, 22, 16, 50, 96, 114, 86, 38], an: [2, 14, 20, 0, -26, -18, -6, 0, 4, 4] };
  const WALK = { hip: [28, 24, 14, 4, -6, -10, 0, 18, 30, 30], kn: [4, 16, 12, 6, 8, 32, 58, 54, 26, 5], an: [0, -4, 4, 8, 8, -14, -10, 0, 2, 0] };
  const SPR = { hip: [46, 32, 12, -12, -28, -14, 20, 56, 76, 64], kn: [20, 40, 36, 20, 12, 62, 112, 128, 94, 42], an: [6, 16, 20, -4, -34, -24, -8, 2, 8, 8] };
  const cyc = (a, p) => { p = ((p % 1) + 1) % 1 * a.length; const i = p | 0, n = a.length; return cr(a[(i + n - 1) % n], a[i], a[(i + 1) % n], a[(i + 2) % n], p - i); };
  const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  const ZERO = { h: .95, zf: 0, plant: 0, pitch: 0, roll: 0, yaw: 0, sx: 0, sy: 0, sz: 0, hx: 0, hy: 0, sfL: 0, sfR: 0, saL: 8, saR: 8, elL: 15, elR: 15, hfL: 0, hfR: 0, haL: 3, haR: 3, knL: 0, knR: 0, anL: 0, anR: 0 };
  const cur = { ...ZERO }, A1 = .30, A2 = .345, L1 = .418, L2 = .417, OMB = .56, mao = { n: 0, L: null, R: null };
  /* camada física por cima das gravações. y: mola do quadril no pouso; bx, bz: braços e tronco que seguem o embalo; pes: passo de ajuste de cada pé; toca: mão na parede */
  const bio = { y: 0, vy: 0, bx: 0, bz: 0, vbx: 0, vbz: 0, ax: 0, az: 0, pel: 0, hsA: 0, toca: { L: 0, R: 0 }, alvoM: { L: new V3(), R: new V3() }, nM: { L: 0, R: 0 }, frente: 0 };
  let gre = 0, greT = 0, manca = 0, last = 'idle', since = 1, land = 0, lead = 'L', time = 0, pvx = 0, pvz = 0, pface = 0, lean = 0, bank = 0, stepSide = 0;
  /* mão numa posição do mundo (y,z relativos ao pé do corpo): cinemática inversa de dois ossos */
  /* manobra solta na bicicleta: 1 super-homem, corpo deitado atrás das mãos; 2 sem mãos, peito aberto; 3 sem pés, pernas abertas para os lados */
  let solto_ = 0; function soltaCorpo(q, tq, k) {
    const vai = (o, w = k) => { for (const c in o) q[c] = (q[c] || 0) + (o[c] - (q[c] || 0)) * w; };
    if (tq === 1) vai({ h: 1.19, zf: -.74, pitch: 86, sx: -8, hx: -56, roll: 0, sy: 0, hfL: 3, hfR: -5, knL: 7, knR: 13, anL: -36, anR: -36, haL: 5, haR: 6 });
    else if (tq === 2) vai({ h: 1.02, zf: -.20, pitch: 4, sx: 0, hx: -6, roll: 0, sy: 0 });
    else vai({ h: 1.12, zf: -.24, pitch: 20, hx: -18, roll: 0, sy: 0, hfL: 62, hfR: 62, knL: 12, knR: 12, anL: -28, anR: -28, haL: 52, haR: 52 });
  }
  function reach(q, k, y, z) {
    mao[k] = [y, z]; mao.n++;
    const ph = (q.pitch + q.sx) * D, sy = q.h + OMB * Math.cos(ph), sz = q.zf + OMB * Math.sin(ph), dy = y - sy, dz = z - sz, d = clamp(Math.hypot(dy, dz), .12, A1 + A2 - .004);
    const el = Math.PI - Math.acos(clamp((A1 * A1 + A2 * A2 - d * d) / (2 * A1 * A2), -1, 1)), up = Math.atan2(dz, -dy) - Math.acos(clamp((A1 * A1 + d * d - A2 * A2) / (2 * A1 * d), -1, 1));
    let f = (up + ph) / D; if (f < -90) f += 360; q['sf' + k] = f; q['el' + k] = el / D;
  }
  /* pé numa posição do mundo (tornozelo); fa = ângulo da sola */
  function plantFoot(q, k, y, z, fa) {
    const ph = q.pitch * D, dy = y - q.h, dz = z - q.zf, d = clamp(Math.hypot(dy, dz), .2, L1 + L2 - .006);
    const kn = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), h = Math.atan2(dz, -dy) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    let f = (h + ph) / D; if (f > 200) f -= 360; q['hf' + k] = f; q['kn' + k] = kn / D; q['an' + k] = clamp(fa - (h - kn) / D, -48, 36);
  }
  /* Subida medida em vídeo de atleta (câmera lenta, de lado): afunda, puxa com o pé na parede, vira o apoio,
     sustenta com os braços esticados, recolhe as pernas e pisa agachado. Tudo relativo à borda (y) e à parede (z). */
  const UP = {
    py: [-1.95, -1.98, -1.79, -1.51, -1.22, -.87, -.50, -.17, .01], pz: [-.36, -.36, -.36, -.36, -.35, -.33, -.24, .04, .45],
    hy: [-1.11, -1.15, -.93, -.56, -.27, .07, .35, .52, .78], hz: [-.50, -.53, -.46, -.39, -.35, -.30, -.20, .04, .40],
    pitch: [8, 2, 14, 27, 42, 50, 60, 46, 16], sx: [4, 6, 14, 22, 29, 18, 26, 26, 12], hx: [-22, -30, -34, -38, -42, -28, -34, -30, -10],
    ay: [-1.56, -1.56, -1.42, -1.16, -1.00, -.68, -.12, .11, .09], az: [-.18, -.18, -.18, -.18, -.25, -.34, -.32, .02, .20], af: [25, 28, 22, 10, -22, -48, -30, 0, 0],
    by: [-1.75, -1.75, -1.68, -1.36, -1.06, -.70, -.12, .20, .15], bz: [-.18, -.18, -.19, -.23, -.36, -.60, -.70, -.16, .62], bf: [18, 20, 0, -20, -46, -52, -54, -20, 6],
    ha: [20, 23, 18, 12, 6, 4, 13, 13, 5]
  };
  const at = (n, t) => { const a = UP[n], x = clamp(t, 0, 1) * 8, i = Math.min(7, x | 0); return cr(a[Math.max(0, i - 1)], a[i], a[i + 1], a[Math.min(8, i + 2)], x - i); };
  /* ---------- luta: guarda, golpes e reações em quadros-chave [instante, ângulos]; o que não é dito vem da guarda ---------- */
  const GUARDA = { plant: 1, h: .9, pitch: 6, yaw: -26, sx: 10, sy: -6, hx: -3, hfL: 34, knL: 36, hfR: -6, knR: 34, haL: 7, haR: 9, sfL: 50, elL: 100, saL: 10, sfR: 38, elR: 120, saR: 15, w: 0, wp: 0 };
  const LUTA = {
    jab: [[0, {}], [.2, { sy: 4, sfL: 40, elL: 124 }], [.40, { sy: -34, sfL: 86, elL: 5, saL: 3, pitch: 11, hfL: 42, knL: 36, w: 1 }], [.52, { sy: -30, sfL: 84, elL: 14, w: .5 }], [1, {}]],
    direto: [[0, {}], [.18, { sy: -22, sfR: 18, elR: 132, sfL: 60 }], [.42, { sy: 46, yaw: -6, sfR: 88, elR: 4, saR: 2, pitch: 15, hfR: -24, knR: 22, hfL: 46, knL: 46, sfL: 46, elL: 124, w: 1 }], [.55, { sy: 40, yaw: -8, sfR: 84, elR: 16, pitch: 13, w: .4 }], [1, {}]],
    gancho: [[0, {}], [.2, { sy: 26, yaw: -14, sfL: 34, saL: 52, elL: 92, pitch: 4 }], [.42, { sy: -50, yaw: -34, sfL: 82, saL: 40, elL: 74, pitch: 12, knL: 26, hfL: 28, w: 1 }], [.6, { sy: -56, sfL: 74, saL: 20, elL: 88 }], [1, {}]],
    chute: [[0, {}], [.2, { yaw: 4, hfR: 78, knR: 112, pitch: -4, hfL: 6, knL: 16, sfL: 40, sfR: 26, elR: 90 }], [.42, { yaw: 14, hfR: 104, knR: 6, anR: -4, pitch: -26, sx: 26, hfL: -14, knL: 14, sfL: 20, elL: 70, saL: 38, sfR: -18, elR: 48, saR: 34, wp: 1 }], [.56, { yaw: 10, hfR: 88, knR: 62, pitch: -14, sx: 16, hfL: -4, knL: 18, saL: 26, saR: 22, wp: .2 }], [.76, { hfR: 34, knR: 52, pitch: 2 }], [1, {}]],
    giro: [[0, {}], [.18, { yaw: -10, pitch: 2, hfR: 34, knR: 76, hfL: 6, knL: 26, sfL: 34, saL: 30, elL: 84, sfR: 22, saR: 30, elR: 84 }], [.38, { yaw: 0, hfR: 84, knR: 108, pitch: -8, hfL: 2, knL: 20, saL: 36, saR: 34, sfL: 30, sfR: 10, elL: 70, elR: 70 }], [.50, { yaw: 24, hfR: 106, knR: 4, anR: -4, haR: 16, pitch: -30, sx: 26, hfL: -16, knL: 14, sfL: 14, elL: 50, saL: 48, sfR: -20, elR: 40, saR: 42, wp: 1 }], [.62, { yaw: 14, hfR: 88, knR: 58, pitch: -16, sx: 16, hfL: -4, knL: 18, saL: 32, saR: 28 }], [.8, { hfR: 34, knR: 52, pitch: 2 }], [1, {}]],
    voadora: [[0, { plant: 0, hfR: 60, knR: 100, hfL: 70, knL: 96, pitch: -6 }], [.4, { plant: 0, yaw: 18, hfR: 98, knR: 4, anR: 0, hfL: 74, knL: 118, pitch: -34, sx: 30, sfL: 46, saL: 34, elL: 60, sfR: -28, elR: 36, saR: 30, wp: 1 }], [.7, { plant: 0, hfR: 74, knR: 24, hfL: 50, knL: 80, pitch: -16, sx: 20 }], [1, { plant: 0, hfR: 40, knR: 40, hfL: 34, knL: 50 }]],
    bastao: [[0, {}], [.30, { sy: -44, yaw: -36, sfR: 150, elR: 84, saR: 34, pitch: -5, sfL: 62, elL: 60 }], [.50, { sy: -48, yaw: -36, sfR: 158, elR: 92, saR: 34, pitch: -7, sfL: 66, elL: 56 }], [.62, { sy: 40, yaw: -4, sfR: 72, elR: 10, saR: 6, pitch: 24, hfL: 48, knL: 50, hfR: -20, sfL: 20, elL: 80 }], [.74, { sy: 50, sfR: 34, elR: 14, saR: -4, pitch: 26, hfL: 48, knL: 50, hfR: -20 }], [1, {}]],
    soco: [[0, {}], [.32, { sy: -36, yaw: -34, sfR: 6, elR: 126, saR: 26, pitch: 0 }], [.48, { sy: -40, yaw: -34, sfR: 4, elR: 128, saR: 28, pitch: -2 }], [.62, { sy: 46, yaw: -4, sfR: 90, elR: 6, saR: 4, pitch: 18, hfL: 48, knL: 46, hfR: -24, knR: 20, w: 1 }], [.76, { sy: 38, sfR: 78, elR: 30, pitch: 15 }], [1, {}]],
    marreta: [[0, {}], [.34, { sy: -20, yaw: -24, sfR: 168, sfL: 164, elR: 52, elL: 62, saR: 8, saL: -4, pitch: -14, sx: -12, hx: 12 }], [.56, { sy: -20, yaw: -24, sfR: 176, sfL: 172, elR: 60, elL: 70, saR: 8, saL: -4, pitch: -17, sx: -15, hx: 14 }], [.66, { sy: 8, yaw: -10, sfR: 62, sfL: 60, elR: 8, elL: 12, saR: -6, saL: -10, pitch: 40, sx: 26, hfL: 74, knL: 74, hfR: 16, knR: 58 }], [.82, { sfR: 54, sfL: 52, elR: 14, elL: 16, saR: -6, saL: -10, pitch: 42, sx: 26, hfL: 74, knL: 74, hfR: 16, knR: 58 }], [1, {}]],
    investe: [[0, {}], [.2, { pitch: 34, sx: 14, hx: -26, sfR: 30, elR: 96, sfL: 40, elL: 110, sy: 24 }], [1, { pitch: 36, sx: 14, hx: -26, sfR: 30, elR: 96, sfL: 40, elL: 110, sy: 24 }]],
    apara: [[0, { sfL: 84, elL: 104, saL: 2, sfR: 78, elR: 112, saR: 4, pitch: 10, hx: 12 }], [.3, { sy: 30, sfL: 96, elL: 60, saL: 40, sfR: 50, elR: 110 }], [1, {}]],
    rosto: [[0, {}], [.16, { hx: -34, hyx: 34, sx: -14, sy: 22, pitch: -9, sfL: 26, elL: 74, saL: 30, sfR: 16, elR: 80, saR: 32, knR: 46 }], [.5, { hx: -10, sx: 2, sy: 10, pitch: -4, sfL: 40 }], [1, {}]],
    corpo: [[0, {}], [.2, { pitch: 26, sx: 38, hx: 16, sfL: 30, elL: 96, saL: 4, sfR: 28, elR: 104, saR: 4, hfL: 48, knL: 56, hfR: 16, knR: 52 }], [.6, { pitch: 18, sx: 26, hx: 6, hfL: 42, knL: 48 }], [1, {}]],
    voa: [[0, {}], [.2, { pitch: -26, sx: 30, hx: 14, sfL: 70, elL: 30, saL: 40, sfR: 66, elR: 34, saR: 44, hfL: 54, knL: 40, hfR: 26, knR: 60 }], [.6, { pitch: -10, sx: 14, hfL: 40, knL: 52, hfR: -10, knR: 50, saL: 40, saR: 44, sfL: 36, elL: 40 }], [1, {}]],
    defesa: [[0, { sfL: 82, elL: 112, saL: 0, sfR: 76, elR: 118, saR: 2, pitch: 12, sx: 14, hx: 14, hfL: 42, knL: 50, hfR: 0, knR: 46 }]],
  };
  function quadroLuta(q, nome, t, esp) {
    const K = LUTA[nome] || LUTA.jab; let i = 0; while (i < K.length - 1 && t > K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], u = b === a ? 0 : sm(0, 1, (t - a[0]) / (b[0] - a[0])), r = {};
    for (const k in GUARDA) r[k] = mix(a[1][k] ?? GUARDA[k], b[1][k] ?? GUARDA[k], u); for (const k of ['anL', 'anR']) { const x = a[1][k], y = b[1][k], s = k[2], f = clamp(r['kn' + s] - r['hf' + s] + r.pitch, -30, 30); r[k] = x === undefined && y === undefined ? f : mix(x ?? f, y ?? f, u); }
    r.hy = -(r.yaw + r.sy) + mix(a[1].hyx || 0, b[1].hyx || 0, u); if (esp) { for (const k of ['sf', 'el', 'sa', 'hf', 'kn', 'an', 'ha']) { const x = r[k + 'L']; r[k + 'L'] = r[k + 'R']; r[k + 'R'] = x; } r.yaw *= -1; r.sy *= -1; r.hy *= -1; } mira.w = r.w; mira.p = r.wp; mira.m = nome === 'direto' || nome === 'soco' ? 'R' : 'L'; if (esp) mira.m = mira.m === 'L' ? 'R' : 'L'; mira.e = esp ? 'L' : 'R'; delete r.w; delete r.wp; Object.assign(q, r);
  }
  /* golpes gravados com lutadores: [gravação, punho que acerta, pé que acerta]; a pose desenhada acima só entra se a gravação faltar */
  const GRAV = { jab: ['gk_jab', 'L'], direto: ['gk_dir', 'R'], gancho: ['gk_gan', 'R'], upper: ['gk_upp', 'R'], contra: ['gk_ovr', 'R'], chute: ['gk_chf', '', 'R'], rodado: ['gk_chr', '', 'R'], voadora: ['gk_chf', '', 'R'], soco: ['gk_ovr', 'R'], soco2: ['gk_gan', 'R'], bastao: ['gk_bas'], varre: ['gk_bas'], marreta: ['gk_mar'] };
  /* tranco: o corpo dobra na direção da pancada e volta como mola, somado a qualquer movimento */
  const trA = new V3(), trV = new V3(); function sacode(dx, dz, f, giro = 0) { const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y), l = Math.hypot(dx, dz) || 1, lx = (dx * c - dz * s) / l, lz = (dx * s + dz * c) / l; trV.x += lz * f; trV.z -= lx * f; trV.y += giro; }
  const mira = { w: 0, p: 0, m: 'L', e: 'R' }, poseG = OSSOS.map(() => new Q4()); let gua = 0, tor = 0;
  const vel = {}, off = {}; for (const k in cur) vel[k] = off[k] = 0;
  const ARM = /^(sf|sa|el)/, LEG = /^(hf|kn|an|ha)/, TRUNK = /^(sx|sy|sz|hx|hy|roll|yaw)/;
  let grip = 0, last2 = 'free', cAge = 9; const hooks = { step: () => {} };

  let lastRoot = 0; const hv3 = new V3(), hAnt = new V3(), rapido = OSSOS.map(() => new V3()), E_chao = P => P.st === 'chao' && !(P.stumbleT > 0);
  function update(dt, P, g) {
    mao.n = 0; mao.L = mao.R = null;
    time += dt; since += dt;
    const hs = Math.hypot(P.v.x, P.v.z), RUN = g.run, q = { ...ZERO };
    // inércia do corpo: inclina ao acelerar, frear e fazer curva
    const fx = Math.sin(P.face), fz = Math.cos(P.face), id = Math.max(dt, .004);
    bio.ax += (clamp((P.v.x - pvx) / id, -70, 70) - bio.ax) * Math.min(1, dt * 22); bio.az += (clamp((P.v.z - pvz) / id, -70, 70) - bio.az) * Math.min(1, dt * 22);
    const acc = clamp(((P.v.x - pvx) * fx + (P.v.z - pvz) * fz) / id, -30, 30); let df = P.face - pface; df = Math.atan2(Math.sin(df), Math.cos(df)); pvx = P.v.x; pvz = P.v.z; pface = P.face;
    const s1 = 1 - Math.exp(-dt * 7); lean += ((P.g ? acc * .75 : 0) - lean) * s1; bank += (clamp(-df / id * hs * .55, -16, 16) - bank) * s1;
    giroS += (clamp(df / id, -7, 7) - giroS) * (1 - Math.exp(-dt * 9)); // quanto o corpo está virando
    folego = clamp(folego + dt * (hs > 8.9 ? .11 : hs > 6.5 ? .05 : P.st === 'escala' || P.st === 'sobe' ? .16 : hs > 2 ? -.03 : -.075), 0, 1); ar_ += dt * (1.7 + 4.6 * folego); // esforço e respiração
    const E = P.bici ? 'bike' : P.st, chao = E === 'chao';
    let st = { mergulha: 'dive', vault: 'vault', escala: 'climb', agarra: 'hang', rola: 'roll', cabo: 'corda', barra: 'corda', parede: 'wallrun', sobe: 'wallclimb', desliza: 'slide', coluna: 'poste', luta: 'luta', defesa: 'defesa', apanha: 'apanha', gancho: 'fisga', bike: 'bike', planar: P.sd && P.sd.k === 'asa' ? 'planA' : 'planP' }[E] || (P.flip >= 0 ? 'flip' : P.truque ? 'estica' : P.jato && !chao ? 'jato' : !chao && P.airT > .05 ? 'air' : P.prepT >= 0 ? 'prep' : P.balT > .05 ? 'equil' : P.skid > .4 && hs > 1.2 && !(P.guarda > .3) ? 'skid' : hs > .35 ? 'run' : P.guarda > .3 ? 'guarda' : 'idle'); mira.w = mira.p = 0;
    if (st !== last) { if (st === 'air' || st === 'vault') lead = (P.phase % 1) < .5 ? 'L' : 'R'; last = st; since = 0; }
    /* corre, desliza e mergulha de costas: o corpo continua virado para onde a pessoa olha e só as pernas invertem. A física não muda, só a direção do corpo */
    { let quer = 0, d = 0; if (P.olhaY !== undefined && P.olhaY !== null && !fpv) { d = (hs > 1 && (st === 'slide' || st === 'dive') ? Math.atan2(P.v.x, P.v.z) : P.face) - P.olhaY; d = Math.atan2(Math.sin(d), Math.cos(d)); if (st === 'run' && hs > .9 && P.balT <= 0 || st === 'skid' && greT || st === 'slide' || st === 'dive' || st === 'roll' && greT) quer = Math.abs(d) > (greT ? 1.75 : 2.15) ? 1 : 0; if (st === 'roll' || (st === 'slide' || st === 'dive') && since > .05) quer = greT; }
      greT = quer; const alvo = quer ? (Math.abs(gre) > 2.2 ? Math.sign(gre) : -Math.sign(d || 1)) * Math.PI : 0; gre += clamp(alvo - gre, -17 * dt, 17 * dt); if (Math.abs(gre) > .001) { const R = P; P = Object.create(R); P.real = R; P.face = R.face + gre; P.re = Math.abs(gre) > 1.57; if (P.re) lean = Math.abs(lean) < 40 ? lean : 0; } }
    if (P.landed) { if (P.landed > .02 && E_chao(P)) { const v = P.landed * 14 + 4; bio.vy = Math.min(bio.vy, -v * (Math.hypot(P.v.x, P.v.z) > 3 ? .86 : .96)); bio.vbx += .12 * v; } land = Math.max(land, P.landed); abre = Math.max(abre, Math.min(1, P.landed * 2.2)); (P.real || P).landed = 0; } abre *= Math.exp(-dt * (hs > 2 ? 6 : 1.6));
    land *= Math.exp(-dt * 6.5);
    let ang = 0, cy = .9, rate = 26; grip = 0;
    const a = lead, b = a === 'L' ? 'R' : 'L', br = Math.sin(time * 1.9);

    if (st === 'idle') {
      Object.assign(q, { plant: 1, pitch: 2, sx: 2 + br * .8, sy: Math.sin(time * .5) * 3, hx: -2, hy: Math.sin(time * .37) * 14, roll: Math.sin(time * .6) * 1.2, saL: 9 + br, saR: 9 + br, sfL: 3, sfR: 1, elL: 20, elR: 17, hfL: 7, hfR: 3, knL: 9, knR: 6, anL: 2, anR: 1, haL: 5, haR: 5 }); rate = 9;
    } else if (st === 'run' || st === 'wallrun') {
      const w = sm(1.6, 5.2, hs), sp = sm(8.1, 9.8, hs), big = clamp(hs / RUN, .75, 1.18), p = P.phase;
      for (const [k, o] of [['L', 0], ['R', .5]]) {
        const amp = mix(clamp(hs / 1.6, .35, 1), big, w), f = p + o;
        q['hf' + k] = mix(cyc(WALK.hip, f), mix(cyc(RUNC.hip, f), cyc(SPR.hip, f), sp), w) * amp; q['kn' + k] = mix(cyc(WALK.kn, f), mix(cyc(RUNC.kn, f), cyc(SPR.kn, f), sp), w) * Math.min(1, amp); q['an' + k] = mix(cyc(WALK.an, f), mix(cyc(RUNC.an, f), cyc(SPR.an, f), sp), w);
        const sw = -Math.cos((f - .04) * Math.PI * 2);
        q['sf' + k] = mix(sw * 20, sw * (44 + 14 * sp) - 8, w); q['el' + k] = mix(16 + sw * 8, 88 + sw * 20, w); q['sa' + k] = mix(7, 13, w); q['ha' + k] = mix(3, 1, w);
      }
      if (fpv) for (const k of 'LR') { q['sf' + k] = q['sf' + k] * .8 + 34 * w; q['el' + k] += 14 * w; }
      const c = Math.cos(p * Math.PI * 2);
      Object.assign(q, { plant: 1, pitch: mix(2, 7 + 5 * sp, w) + lean * .6, sx: mix(1, 6, w) + lean * .3, yaw: -c * mix(4, 9, w), sy: c * mix(7, 19, w), hy: -c * mix(3, 10, w), roll: Math.sin(p * Math.PI * 2) * mix(2, 4, w) - bank * .7, sz: -Math.sin(p * Math.PI * 2) * mix(2, 4, w) - bank * .3, hx: -mix(2, 9, w) - lean * .5 });
      if (P.prep > .05 && st === 'run') { const k = P.prep; q.pitch += 9 * k; q.sx += 7 * k; for (const s of 'LR') { q['hf' + s] += 12 * k; q['kn' + s] += 20 * k; q['an' + s] += 7 * k; q['sf' + s] -= 16 * k; } } // abaixa antes da borda
      if (P.stumbleT > 0) { q.pitch += 26; q.sx += 16; q.saL = 55; q.saR = 45; q.sfL += 20; }
      q.h = mix(0, .055, w) * Math.max(0, Math.cos((p * 2 - .92) * Math.PI * 2)); rate = 42;
      
      if (st === 'wallrun') { const left = P.sd.ax === 'x' ? Math.cos(P.face) * P.sd.s : -Math.sin(P.face) * P.sd.s, d = left > 0 ? 1 : -1, near = d > 0 ? 'L' : 'R', off = d > 0 ? 'R' : 'L'; Object.assign(q, { plant: 0, h: .93, roll: d * 25, sz: -d * 9, hx: -6, hy: 0 }); q['sa' + near] = 62; q['el' + near] = 30; q['sf' + near] = 26; q['sa' + off] = 38; }
    } else if (st === 'air') {
      const u = sm(-6, 6, P.v.y), t = sm(0, .16, P.airT), far = sm(-9, -20, P.v.y), gyA = g.floor(P.p.x, P.p.y, P.p.z), dy = P.p.y - gyA, tl = P.v.y < 0 && gyA > -900 ? (P.v.y + Math.sqrt(P.v.y * P.v.y + 2 * 30 * dy)) / 30 : 9, prep = 1 - sm(.06, .30, tl);
      // passada no ar: perna de impulso estica atrás, a da frente sobe e depois busca o chão
      q['hf' + a] = mix(mix(60, 84, u), 44, prep); q['kn' + a] = mix(mix(30, 86, u), 20, prep); q['an' + a] = mix(mix(6, -6, u), 14, prep);
      q['hf' + b] = mix(mix(-16, -30, u), 26, prep); q['kn' + b] = mix(mix(58, 12, u), 38, prep); q['an' + b] = mix(-32, 6, prep);
      q['sf' + b] = mix(mix(66, 118, u) * t, 52, prep); q['el' + b] = mix(mix(34, 58, u), 34, prep); q['sa' + b] = mix(mix(40, 16, u), 38, prep) + far * 32;
      q['sf' + a] = mix(mix(-22, -46, u) * t, 40, prep); q['el' + a] = mix(mix(34, 46, u), 38, prep); q['sa' + a] = mix(mix(56, 30, u), 44, prep) + far * 32;
      Object.assign(q, { h: .95 - .05 * prep, pitch: mix(mix(10, 9, u), 15, prep), sx: mix(mix(12, -5, u), 16, prep), hx: mix(mix(-6, -4, u), 4, prep), sy: (a === 'L' ? 1 : -1) * mix(8, 17, u) * (1 - prep), hy: (a === 'L' ? -1 : 1) * 10 * u * (1 - prep), roll: -bank * .4 }); rate = mix(21, 15, t);
      if (fpv) for (const k of 'LR') { q['sf' + k] = clamp(q['sf' + k], 22, 52); q['el' + k] = Math.max(q['el' + k], 58); q['sa' + k] = Math.min(q['sa' + k], 26); } // braços no campo de visão, sem tapar a câmera
      if (P.kickCD > 0) q.sy = Math.sin(time * 9) * 12;
      if (P.reach) { // vai agarrar: braços buscam a borda, pé da frente sobe para encontrar a parede
        const e = P.reach, r = 1 - sm(.05, .42, e.t), m = { ...q }, ey = clamp(e.edge - P.p.y, .9, 2.1);
        Object.assign(m, { pitch: -7, sx: 4, hx: -12, sy: 0, hy: 0, h: .95 }); { const n = 1 - sm(.02, .20, e.t); m['hf' + a] = mix(74, 46, n); m['kn' + a] = mix(52, 92, n); m['ha' + a] = 16 * n; } m['an' + a] = 24; m['hf' + b] = 6; m['kn' + b] = 40; m['an' + b] = -18; m.saL = m.saR = 10;
        for (const s of 'LR') reach(m, s, ey, .62); mao.n = 0; mao.L = mao.R = null; for (const k in q) q[k] = mix(q[k], m[k], r); rate = 19;
      }
    } else if (st === 'flip') {
      const t = P.flip, k = Math.sin(clamp(t * 1.12, 0, 1) * Math.PI) ** .6; ang = (t * t * (3 - 2 * t) * .5 + t * .5) * 360; cy = .98;
      for (const s of 'LR') { q['hf' + s] = mix(22, 118, k); q['kn' + s] = mix(28, 132, k); q['sf' + s] = mix(120, 52, k); q['el' + s] = mix(20, 78, k); q['sa' + s] = 14; q['an' + s] = -20; }
      Object.assign(q, { h: .97, pitch: 5, sx: 34 * k, hx: 26 * k }); rate = 22;
    } else if (st === 'roll') { // rolamento por cima do ombro
      const t = clamp(P.stT / P.sd.T, 0, 1), k = sm(0, .16, t) * (1 - sm(.74, 1, t)); ang = sm(.04, .92, t) * 360; cy = mix(.6, .36, k);
      for (const s of 'LR') { q['hf' + s] = mix(50, 122, k) - (s === a ? 0 : 12); q['kn' + s] = mix(70, 128, k); q['sf' + s] = mix(60, 84, k); q['el' + s] = mix(40, 92, k); q['sa' + s] = 16; }
      Object.assign(q, { h: mix(.74, .30, k), zf: -.04 * k, sx: 46 * k + 12, hx: 38 * k, sy: 18 * k, roll: 12 * k }); rate = 24;
    } else if (st === 'slide') {
      // desce de lado, a mão de trás apoia e raspa no chão, o quadril trepida e o tronco se ergue conforme perde velocidade
      const s = since, r = clamp(hs / 9, 0, 1), d = a === 'L' ? 1 : -1, desce = sm(0, .20, s), tr = (ruido(time * 7, 3) * .6 + Math.sin(time * 47) * .4) * r, on = ruido(time * 1.6, 5), fim = 1 - sm(.35, .75, r);
      q['hf' + a] = mix(66, 42, desce) + on * 5 + tr * 1.5; q['kn' + a] = mix(58, 9, desce) + 5 * Math.abs(on) + 14 * fim; q['an' + a] = 14 + tr * 4; q['ha' + a] = 5; q['hf' + b] = mix(40, 84, desce) + tr * 1.2; q['kn' + b] = mix(96, 116, desce) - 10 * fim; q['an' + b] = -14; q['ha' + b] = 22 + on * 3;
      q['sf' + a] = mix(18, 56, desce) + on * 13; q['el' + a] = 50 - on * 12; q['sa' + a] = 34 + on * 9 + 10 * (1 - desce);
      Object.assign(q, { h: .150 + .006 * tr, zf: -.12, pitch: mix(-14, -(36 + 14 * r), desce) + tr * 1.1 + on * 2, sx: 18 + 8 * fim - on * 3, hx: 26 + 6 * r, hy: d * (10 - on * 8), sy: -d * (16 + on * 6), roll: -d * (7 + on * 3), yaw: d * 7 }); q['sa' + b] = 30; if (desce > .3) reach(q, b, .05, -.74); else { q['sf' + b] = -48; q['el' + b] = 18; } rate = 21;
    } else if (st === 'guarda' || st === 'defesa') { quadroLuta(q, st === 'defesa' ? 'defesa' : 'guarda_', 0, P.canhota); if (st === 'guarda') { Object.assign(q, GUARDA, { anL: 8, anR: 26, hy: 30 }); delete q.w; delete q.wp; if (P.canhota) { for (const k of ['sf', 'el', 'sa', 'hf', 'kn', 'an', 'ha']) { const x = q[k + 'L']; q[k + 'L'] = q[k + 'R']; q[k + 'R'] = x; } q.yaw *= -1; q.sy *= -1; q.hy *= -1; } const b = Math.sin(time * 4.6 + semente), s = ruido(time * .8, 3 + semente); q.knL += 5 * b; q.knR += 5 * b; q.hfL += 2.5 * b; q.hfR += 2.5 * b; q.sfL += 5 * s; q.sfR -= 4 * s; q.elL += 6 * b; q.sy += 5 * s; q.roll = 2.5 * s; } mira.w = mira.p = 0; rate = st === 'defesa' ? 34 : 16;
    } else if (st === 'luta') { const c = P.sd; quadroLuta(q, c.pose || c.k, clamp(P.stT / c.T, 0, 1), c.esp); rate = 50;
    } else if (st === 'apanha') { const c = P.sd; quadroLuta(q, c.forte ? 'voa' : c.corpo ? 'corpo' : 'rosto', clamp(P.stT / c.T, 0, 1), c.lado < 0); rate = 40;
    } else if (st === 'poste') { // abraçado à coluna: joelhos prendem, mãos se revezam ao subir, corpo pende para fora ao girar
      const h = P.sd, w = Math.sin(P.phase * Math.PI * 2), mv = clamp(Math.abs(h.sob || 0) / 1.6, 0, 1), desl = (h.sob || 0) < -3.6 ? 1 : 0, sb = mv * (1 - desl), g = clamp(h.w / 2.7, -1, 1), cheg = Math.exp(-since * 7), F = .345; poste.w = w * sb; poste.d = desl; poste.g = g;
      Object.assign(q, { h: .95 + .05 * w * sb, zf: -.06 - .05 * cheg, pitch: 7 - 5 * cheg, sx: 12 + 4 * desl, hx: -12 + (h.sob > .3 ? -14 : 0), hy: g * 26 + ruido(time * .5, 4) * 12 * (1 - mv), roll: -g * 9 + 5 * w * sb, sy: 9 * w * sb, haL: 17, haR: 17, saL: 14, saR: 14 });
      const yj = (s, o) => .54 + (s === 'L' ? 1 : -1) * (.05 + .15 * w * sb) + o; for (const s of 'LR') { plantFoot(q, s, yj(s, 0) - .10 * cheg, F - .10, 20); reach(q, s, 1.56 + (s === 'L' ? 1 : -1) * (.10 - .24 * w * sb), F - .05); } rate = 24;
    } else if (st === 'jato') { // jetpack: o peito puxa, as pernas ficam para trás e os braços equilibram ao lado
      const f = clamp(hs / 11, 0, 1), t = ruido(time * 6, 5) * 2; Object.assign(q, { h: .95, pitch: 6 + 30 * f + t, sx: 6, hx: -14 - 18 * f, roll: -bank * .8 + t, sfL: -8 - 26 * f, sfR: -6 - 24 * f, saL: 30 + t, saR: 31 - t, elL: 26, elR: 24, hfL: 14 - 26 * f, hfR: 6 - 24 * f, knL: 34 + 10 * f, knR: 46 + 8 * f, anL: -26, anR: -24, haL: 5, haR: 6 }); rate = 14;
    } else if (st === 'planP') { // paraquedas: mãos nos comandos, corpo pendurado pelo cinto, pernas soltas que balançam
      const w = Math.sin(time * 1.7), v = ruido(time * .8, 3); Object.assign(q, { h: .95, zf: .02, pitch: 4 + 5 * clamp(hs / 7, 0, 1) + 2 * w, sx: 2, hx: 6, roll: 3 * v - bank * .5, sy: 4 * v, hfL: 16 + 5 * w, hfR: 10 - 5 * w, knL: 20 + 4 * w, knR: 26 - 4 * w, anL: -20, anR: -18, haL: 5, haR: 6, saL: 15, saR: 15 }); for (const s of 'LR') reach(q, s, 1.98 + (s === 'L' ? .03 : -.03) * w, .10); mao.n = 0; mao.L = mao.R = null; rate = 12;
    } else if (st === 'planA') { // asa-delta: corpo deitado no cinto, braços na barra, pernas esticadas juntas
      const c = P.sd, m = clamp((c.sp - 8) / 7, 0, 1), w = Math.sin(time * 1.3) * 1.5; Object.assign(q, { h: .62, zf: -.10, pitch: mix(62, 84, m) + w, sx: -6, hx: mix(-40, -52, m), roll: -c.inc * 26, sz: -c.inc * 8, hfL: 2, hfR: -3, knL: 9, knR: 13, anL: -34, anR: -34, haL: 3, haR: 4, sfL: mix(84, 68, m) - c.inc * 9, sfR: mix(84, 68, m) + c.inc * 9, elL: mix(46, 70, m), elR: mix(46, 70, m), saL: 13, saR: 13 }); rate = 11;
    } else if (st === 'fisga') { // gancho: os dois braços na corda, corpo alinhado com ela e pernas recolhidas para trás
      const A = P.sd.a, dy = A.y - P.p.y - 1.5, dh = Math.hypot(A.x - P.p.x, A.z - P.p.z), el = Math.atan2(dy, Math.max(.3, dh)), k = sm(0, .16, since), w = Math.sin(time * 5) * 3; Object.assign(q, { h: .95, pitch: mix(8, 52 * Math.cos(el), k), sx: 4, hx: -18 * Math.cos(el) - 8, roll: w * .5, hfL: 34 * (1 - k) + 6 + w, hfR: 30 * (1 - k) - 10 - w, knL: 48 + w, knR: 66 - w, anL: -24, anR: -26, haL: 6, haR: 7, saL: 6, saR: 6 }); reach(q, 'R', q.h + .48 + .60 * Math.sin(el), .14 + .56 * Math.cos(el)); reach(q, 'L', q.h + .44 + .40 * Math.sin(el), .10 + .42 * Math.cos(el)); mao.n = 0; mao.L = mao.R = null; rate = 22;
    } else if (st === 'estica') { // manobra no ar: o corpo deita esticado, braços abertos, e recolhe antes do chão
      const k = sm(0, .28, P.truque.t), w = Math.sin(time * 7) * 2; Object.assign(q, { h: mix(.95, .82, k), zf: -.06 * k, pitch: mix(14, 76, k) + w, sx: mix(10, -10, k), hx: mix(-8, -48, k), roll: -clamp(P.incl, -1, 1) * 24, sz: 0, hfL: mix(60, 4, k), hfR: mix(50, -4, k), knL: mix(80, 8, k), knR: mix(86, 12, k), anL: -34 * k, anR: -34 * k, haL: 4, haR: 5, sfL: mix(30, 96, k) + w, sfR: mix(30, 96, k) - w, elL: mix(60, 8, k), elR: mix(60, 8, k), saL: mix(30, 62, k), saR: mix(30, 62, k) }); rate = 15;
    } else if (st === 'bike') { // pedalando: quadril no selim (ou de pé nos pedais), sola em cada pedal e mãos no guidão. sd: ped = volta do pedivela, pe = de pé, sel, gui [y, z]
      const b = P.bici || P.sd, a0 = b.ped, pe_ = b.pe || 0, bal = Math.sin(a0) * pe_; Object.assign(q, { h: mix(.93, 1.10, pe_) + .015 * Math.abs(Math.cos(a0)), zf: mix(-.22, .02, pe_), pitch: mix(30, 36, pe_), sx: mix(16, 12, pe_), hx: mix(-34, -36, pe_), roll: bal * 5, sy: -bal * 6, hy: b.olha || 0, haL: 6, haR: 6, saL: 13, saR: 13 });
      if (P.bici) { /* quem joga também abaixa sobre o guidão, amortece o pouso e joga o quadril para trás na descida */ const x = b.bx, de = clamp(-b.pit, 0, .6) * (1 - x); q.h += (.90 - q.h) * x - .13 * b.mola - .10 * de; q.zf += (-.36 - q.zf) * x - .20 * de; q.pitch += (62 - q.pitch) * x + 8 * b.mola + 10 * de; q.sx += (14 - q.sx) * x; q.hx += (-56 - q.hx) * x - 10 * de; }
      const tq = P.bici && b.tq || 0, tk = tq ? sm(0, 1, b.tt) : 0; solto_ = tq === 2 && b.tt > .1 ? 16 : tq && b.tt > .2 ? 8 : 0; if (P.bici && b.em) { q.pitch += 16 * b.em; q.zf -= .10 * b.em; q.hx += 14 * b.em; }
      for (const [s, d] of [['L', 0], ['R', PI2]]) { const rp = b.moto ? 0 : .17, y = b.py + rp * Math.cos(a0 + d) + .10, z = b.pz + rp * Math.sin(a0 + d) - .05; plantFoot(q, s, y, z, 8 + (b.moto ? 0 : 14) * Math.sin(a0 + d)); }
      if (tk > 0) soltaCorpo(q, tq, tk);
      reach(q, 'L', b.gui[0], b.gui[1]); if (b.golpe > 0) { const g = Math.sin(Math.PI * clamp(b.golpe, 0, 1)); q.sfR = mix(40, 118, g); q.elR = mix(30, 12, g); q.saR = mix(20, 74, g); q.yaw = -18 * g; } else reach(q, 'R', b.gui[0], b.gui[1]); if (tq === 2) { q.sfL += (18 - q.sfL) * tk; q.sfR += (18 - q.sfR) * tk; q.saL += (84 - q.saL) * tk; q.saR += (84 - q.saR) * tk; q.elL += (10 - q.elL) * tk; q.elR += (10 - q.elR) * tk; } mao.n = 0; mao.L = mao.R = null; rate = 40;
    } else if (st === 'corda') { // mãos presas no cabo ou na barra, corpo pendurado acompanha o balanço
      const H = P.sd, bar = E === 'barra', py = 2.03, bal = Math.cos(since * 4.4) * Math.exp(-since * 1.1), ang2 = bar ? H.th : -(.10 + clamp(H.v / 15, 0, 1) * .24) + Math.sin(time * 5) * .02 - .34 * bal * sm(0, .12, since) + ruido(time * .9, 2) * .05, hy = bar ? H.b.y - P.p.y : py - .17, hz = bar ? (H.b[H.u || 'z'] - P.p[H.u || 'z']) * H.s : .10, k = bar ? clamp(H.om / 4, -1, 1) : .5, f = bar ? -ang2 : -ang2 * .5;
      pega.y = hy; pega.z = hz; pega.phi = f; const est = bar ? 1.22 : 1.20;
      Object.assign(q, { h: hy - est * Math.cos(f), zf: hz - est * Math.sin(f), pitch: f / D, sx: bar ? -10 * k : 6, hx: -14, roll: bar ? 0 : Math.sin(time * 2.3) * 5 + ruido(time * .8, 6) * 4, yaw: bar ? 0 : ruido(time * .55, 7) * 13, sy: bar ? 0 : -ruido(time * .55, 7) * 9, hy: bar ? 0 : ruido(time * .4, 8) * 16 });
      for (const s of 'LR') { const o = s === a ? 0 : 1; q['hf' + s] = bar ? 14 + 46 * Math.max(0, k) - 22 * Math.max(0, -k) + o * 6 : 40 - o * 24 + 34 * bal + ruido(time * 1.1, 10 + o) * 9; q['kn' + s] = bar ? 22 + 30 * Math.max(0, -k) + o * 8 : 58 - o * 26 + 20 * Math.abs(bal) + ruido(time * 1.3, 12 + o) * 12; q['an' + s] = -20 + ruido(time, 14 + o) * 6; q['ha' + s] = bar ? 3 : 5 + o * 3; q['sa' + s] = 9; reach(q, s, hy + .02, hz + (bar ? 0 : (o ? -.06 : .06))); }
      grip = 1;
    } else if (st === 'hang' || st === 'climb') {
      const H = P.sd, tt = st === 'climb' ? H.t : 0, ey = H.edge - P.p.y, wz = (H.wall - P.p[H.ax]) * H.s, n = k => at(k, tt);
      let hy0 = n('hy'), hz0 = n('hz'), p0 = n('pitch');
      if (st === 'hang') { // o corpo afunda com o impacto, encosta e balança até parar
        const s = H.t || 0, w = Math.exp(-s * 4.2), sw = Math.cos(s * 9.5) * w; hy0 += clamp(-ey + 1.95, -.09, .7); hz0 += .10 * sw + Math.sin(time * 1.7) * .008; p0 += -9 * sw + br * .6; q.roll = Math.sin(s * 7) * w * 5; q.sz = -q.roll * .6; q.hy = Math.sin(time * .8) * 15 * (1 - w); q.roll += Math.sin(time * 1.25) * 2.2 * (1 - w); hz0 += Math.sin(time * 1.25) * .012 * (1 - w);
      } else { const m = Math.sin(clamp(tt / .62, 0, 1) * Math.PI); q.roll = (a === 'L' ? 1 : -1) * 5 * m; q.sy = (a === 'L' ? -1 : 1) * 9 * m; q.yaw = -q.sy * .5; }
      Object.assign(q, { h: hy0 + ey, zf: hz0 + wz, pitch: p0, sx: n('sx'), hx: n('hx'), haL: n('ha'), haR: n('ha') });
      { // os pés batem na parede um depois do outro, escorregam um pouco, firmam em alturas diferentes e se reajeitam durante a espera
        let ya = 0, za = 0, yb = 0, zb = 0; if (st === 'hang') { const s = H.t || 0, ba = 1 - sm(.02, .13, s), bb = 1 - sm(.10, .27, s), esc = (1 - sm(.27, .55, s)) * (1 - bb), pa_ = Math.max(0, Math.sin(time * 1.1)) ** 10, pb = Math.max(0, Math.sin(time * 1.1 + 2.4)) ** 10; za = -.20 * ba - .07 * pa_; ya = .10 - .06 * ba + .06 * pa_; zb = -.34 * bb - .08 * pb; yb = -.12 * bb + .10 * esc - .05 + .07 * pb; } else { const k = 1 - sm(0, .16, tt); ya = .10 * k; yb = -.05 * k; }
        const lt_ = st === 'hang' && H.lado ? Math.min(1, Math.abs(H.lado)) : 0, fl = Math.sin(P.phase * Math.PI * 4); if (lt_ > .02) { /* andando de lado, um pé sai da parede e avança enquanto o outro segura */ ya += .10 * lt_ * Math.max(0, fl); za -= .08 * lt_ * Math.max(0, fl); yb += .10 * lt_ * Math.max(0, -fl); zb -= .08 * lt_ * Math.max(0, -fl); }
        const rec = st === 'hang' && H.b && H.b.rec || 0; plantFoot(q, a, n('ay') + ey + ya, n('az') + wz + za + rec, n('af')); plantFoot(q, b, n('by') + ey + yb, n('bz') + wz + zb + rec, n('bf')); }
      if (st === 'hang' && H.lado) { // anda de lado: mãos e quadril alternam
        const d = H.lado * (H.ax === 'z' ? Math.cos(P.face) : -Math.sin(P.face)), w = Math.sin(P.phase * Math.PI * 4), k = Math.min(1, Math.abs(d)); xp = -Math.cos(P.phase * Math.PI * 4) * 15 * k * Math.sign(d); q.roll += -clamp(d, -1.6, 1.6) * 9 + w * 4 * k; q.hy = clamp(d, -1, 1) * 38; q.sz += w * 5 * k; q['ha' + a] += a === 'L' ? xp : -xp; q['ha' + b] += b === 'L' ? -xp : xp; q.haL = Math.max(-9, q.haL + 4 * k); q.haR = Math.max(-9, q.haR + 4 * k); q.lt = d * 9 * w; }
      const el = 14 * sm(.3, .5, tt) * (1 - sm(.55, .7, tt)); q.saL = 7 + el + (q.lt || 0); q.saR = 7 + el - (q.lt || 0); delete q.lt;
      const tz = mix(-.05, .03, sm(.3, .52, tt)); for (const s of 'LR') reach(q, s, ey + .025, wz + tz);
      const rel = sm(.77, .92, tt); if (rel > 0) { q['sf' + a] = mix(q['sf' + a], 18, rel); q['sf' + b] = mix(q['sf' + b], 58, rel); for (const s of 'LR') { q['el' + s] = mix(q['el' + s], 52, rel); q['sa' + s] = mix(q['sa' + s], 20, rel); } }
      pega.y = ey; pega.z = wz; pega.tt = tt; pega.vira = sm(.34, .54, tt); pega.solta = tt > .80 ? 1 : 0; pega.lado = st === 'hang' && H.lado ? H.lado * (H.ax === 'z' ? Math.cos(P.face) : -Math.sin(P.face)) : 0; grip = 1 - rel; if (rel > .2) { mao.n = 0; mao.L = mao.R = null; }
    } else if (st === 'vault') { // cada ultrapassagem tem seu gesto: apoio lateral, mergulho com as duas mãos ou pernas à frente
      const c = P.sd, t = clamp(c.t, 0, 1), k = Math.sin(t * Math.PI), Lc = Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z), up = c.top - P.p.y + .02, face = c.inn * Lc + .33, d = a === 'L' ? 1 : -1;
      const mao = (s, pd, ate) => { const z = pd - t * Lc; if (t < ate && z > -.62 && z < .75) { reach(q, s, up, z); return true; } };
      if (c.k === 'barreira') Object.assign(q, { h: .95, pitch: 30, hfL: 60, hfR: 20, knL: 40, knR: 80 });
      else if (c.k === 'kong') {
        const v = sm(0, .28, t), e = sm(.5, .95, t), tuck = sm(.3, .55, t) * (1 - sm(.8, 1, t));
        Object.assign(q, { h: mix(mix(.92, .43, v), .93, e), pitch: mix(mix(16, 78, v), 8, e), sx: mix(8 + 10 * v, 20 * tuck, e), hx: -34 * v * (1 - e) });
        for (const s of 'LR') { const o = s === a ? 0 : 8; q['hf' + s] = mix(mix(20, -6, v) + o, 122, tuck) * (1 - e * .45); q['kn' + s] = mix(mix(40, 26, v), 124, tuck) - 70 * sm(.8, 1, t); q['an' + s] = mix(-30, 6, tuck); q['ha' + s] = 7; q['sf' + s] = mix(130, -28, e); q['el' + s] = 22; q['sa' + s] = 13; mao(s, face + Math.min(.9, Math.max(.2, (c.out - c.inn) * Lc * .5)), .72); }
      } else if (c.k === 'dash') {
        const v = sm(0, .38, t), e = sm(.72, 1, t); Object.assign(q, { h: .95 - .56 * k, zf: -.10 * k, pitch: mix(mix(14, -38, sm(.28, .66, t)), 6, e), sx: mix(20 * v, 6, e), hx: 16 * v * (1 - e) });
        for (const s of 'LR') { q['hf' + s] = mix(mix(56, 64 + 42 * (1 - sm(.28, .66, t)), v) - (s === a ? 0 : 7), 40, e); q['kn' + s] = mix(mix(70, 10, sm(.1, .5, t)), 28, e); q['an' + s] = 10; q['sf' + s] = -52 * v * (1 - e) + 20 * e; q['el' + s] = 14; q['sa' + s] = 24; if (t > .12) mao(s, face + .02, .76); }
      } else if (c.k === 'speed' || c.k === 'lateral') {
        const m = c.k === 'speed' ? 1 : .72, e = sm(.68, 1, t); Object.assign(q, { h: .95 - .43 * k, pitch: 12 + 14 * k, roll: d * 51 * k * m, sz: -d * 16 * k, sy: -d * 14 * k, hx: -14 * k, hy: d * 10 * k });
        q['hf' + a] = mix(56 + 44 * k, 44, e); q['kn' + a] = mix(40 + 30 * k, 18, e); q['hf' + b] = mix(-14 + 118 * sm(.08, .46, t), 8, e); q['kn' + b] = mix(34 + 52 * k, 34, e); q['ha' + a] = 3 + 26 * k * m; q['ha' + b] = 3 - 20 * k * m; q['an' + a] = q['an' + b] = -8;
        q['sf' + a] = 16 - 8 * k; q['sa' + a] = 22 + 34 * k; q['el' + a] = 74; q['sf' + b] = 10; q['el' + b] = 20; mao(b, face + .12, .74); q['sa' + b] = 12;
      } else {
        const uq = c.b.y - P.p.y; Object.assign(q, { h: .95 - .12 * k, pitch: 12 + 28 * k, sx: 14 * k, hx: -20 * k, sz: d * 10 * k, roll: d * 12 * k });
        q['hf' + a] = 54 + 58 * k; q['kn' + a] = 58 + 56 * k; q['hf' + b] = -8 + 96 * sm(.3, .8, t); q['kn' + b] = 40 + 70 * k; q['sf' + a] = 20; q['sa' + a] = 45 * k + 10; q['el' + a] = 60; if (t < .75) { reach(q, b, uq + .02, mix(.42, -.16, t)); if (c.noAr) reach(q, a, uq + .02, mix(.42, -.16, t)); } q['sa' + b] = 14;
      }
      rate = 32;
    } else if (st === 'wallclimb') { // pés correm na parede, mãos sobem alternadas
      const e = clamp(P.stT / .58, 0, 1), f0 = since * 3.3, gira = Math.cos(f0 * Math.PI * 2) * (1 - e * .6); Object.assign(q, { h: .95, zf: -.17, pitch: mix(-3, 9, e), sx: 5, sy: gira * 13 * (a === 'L' ? 1 : -1), hy: -gira * 9 * (a === 'L' ? 1 : -1), roll: gira * 4, hx: -30 });
      for (const [s, o] of [[a, 0], [b, .5]]) { // cada pé pisa na parede, empurra para baixo e volta por fora
        const f = (f0 + o) % 1, w = Math.cos((f0 + o) * Math.PI * 2); if (f < .56) { const u = f / .56; plantFoot(q, s, mix(.74, .16, u), .13 - .03 * u, mix(44, 62, u)); } else { const u = (f - .56) / .44, i = u * u * (3 - 2 * u); plantFoot(q, s, mix(.16, .74, i), .10 - .24 * Math.sin(u * Math.PI), mix(-20, 44, i)); }
        q['ha' + s] = 7; q['sf' + s] = mix(122, 168, e) - 26 * w * (1 - e); q['el' + s] = 38 - 28 * e + 24 * w * (1 - e); q['sa' + s] = 12; } rate = 36;
    } else if (st === 'skid') { // freia com o pé da frente, quadril baixo e braços abertos
      const k = P.skid; q['hf' + a] = 46 * k; q['kn' + a] = 14 + 8 * k; q['an' + a] = 16; q['hf' + b] = 30 * k; q['kn' + b] = 78 * k; q['an' + b] = 10; q['ha' + a] = 7; q['ha' + b] = 12;
      Object.assign(q, { plant: 1, pitch: -17 * k, sx: 20 * k, sy: (a === 'L' ? -1 : 1) * 18 * k, hx: 2, saL: 42 * k + 8, saR: 34 * k + 8, sfL: a === 'L' ? -20 : 40, sfR: a === 'L' ? 40 : -20, elL: 40, elR: 46 }); rate = 22;
    } else if (st === 'equil') { // braços giram para recuperar o equilíbrio
      const k = clamp(P.balT / .55, 0, 1), w = Math.sin(time * 15), v = Math.cos(time * 15); Object.assign(q, { plant: 1, pitch: 14 * k + 5 * w * k, roll: P.balS * 9 * k * v, sz: -P.balS * 12 * k * v, sx: 10, hx: 12, saL: 70 + 28 * w * k, saR: 70 - 28 * w * k, sfL: 24 * v, sfR: -24 * v, elL: 16, elR: 16, hfL: 24 + 14 * k, hfR: 14, knL: 42, knR: 30, anL: 14, anR: 12, haL: 7, haR: 7 }); rate = 24;
    } else if (st === 'dive') { // corpo deitado no ar, braços à frente; de costas, cai olhando para onde estava virado
      const u = clamp(P.stT / .3, 0, 1), F = !P.re; Object.assign(q, { h: .60, zf: 0, pitch: F ? mix(44, 82, u) : mix(-30, -66, u), sx: F ? -8 : 16, hx: F ? -44 : 38, hfL: F ? mix(24, -4, u) : 36, hfR: F ? mix(-12, 8, u) : 48, knL: F ? mix(64, 24, u) : 56, knR: F ? mix(20, 42, u) : 72, anL: -32, anR: -32, haL: 7, haR: 9, sfL: F ? mix(90, 160, u) : 60, sfR: F ? mix(80, 150, u) : 70, elL: F ? mix(60, 22, u) : 54, elR: F ? mix(70, 28, u) : 46, saL: 20, saR: 22 }); rate = 34;
    } else if (st === 'prep') { Object.assign(q, { plant: 1, pitch: 30, sx: 14, hx: -16, hfL: 70, hfR: 66, knL: 104, knR: 100, anL: 30, anR: 30, sfL: -52, sfR: -52, elL: 18, elR: 18, saL: 14, saR: 14 }); rate = 40;
    }
    // absorção do impacto: agacha e volta
    if (land > .02 && (st === 'run' || st === 'idle' || st === 'skid')) { const l = land; q.hfL += 52 * l; q.hfR += 46 * l; q.knL += 84 * l; q.knR += 78 * l; q.anL += 26 * l; q.anR += 26 * l; q.pitch += 20 * l; q.sx += 16 * l; q.hx -= 16 * l; q.saL += 28 * l; q.saR += 28 * l; }

    const contact = st === 'hang' || st === 'climb' || st === 'corda' || st === 'poste';
    if (contact) { // mãos e pés presos: segue a pose exata e só dissolve a diferença da entrada
      if (last2 !== 'contact') { last2 = 'contact'; cAge = 0; for (const k in cur) off[k] = cur[k] - q[k]; }
      cAge += dt; const fa = 1 - sm(0, .10, cAge), fb = 1 - sm(0, .24, cAge), fl = 1 - sm(0, .13, cAge);
      for (const k in cur) { const n = q[k] + off[k] * (ARM.test(k) ? fa : LEG.test(k) ? fl : fb); vel[k] = clamp((n - cur[k]) / Math.max(dt, .004), -900, 900); cur[k] = n; }
    } else { // molas: braços e tronco chegam um pouco depois e passam do ponto, como num corpo de verdade
      last2 = 'free'; const w0 = mix(Math.min(rate, 17), rate, sm(0, .2, since)), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      for (const k in cur) { const arm = ARM.test(k), tr = TRUNK.test(k), w = w0 * (st === 'run' || st === 'wallrun' ? 1.35 : arm ? 1.0 : tr ? 1.05 : 1.35), z = st === 'run' ? .85 : arm ? .6 : tr ? .68 : .9; for (let i = 0; i < n; i++) { vel[k] += ((q[k] - cur[k]) * w * w - 2 * z * w * vel[k]) * h; cur[k] += vel[k] * h; } }
      for (const s of 'LR') { cur['kn' + s] = Math.max(0, cur['kn' + s]); cur['el' + s] = Math.max(2, cur['el' + s]); }
    }
    /* ---------- pose calculada, em rotações ---------- */
    const c = cur, E3 = (o, x, y, z) => o.setFromEuler(eu.set(x * D, y * D, z * D)), pr = proc;
    let lowY = 9; for (const s of 'LR') { const h = c['hf' + s] * D - c.pitch * D, n = h - c['kn' + s] * D, f = n + c['an' + s] * D, y = -L1 * Math.cos(h) - L2 * Math.cos(n); lowY = Math.min(lowY, y - .105 * Math.cos(f) - .06 * Math.sin(f), y - .105 * Math.cos(f) + .15 * Math.sin(f)); }
    pr.h.set(0, mix(c.h, -lowY, c.plant), c.zf); E3(pr.q[0], c.pitch, c.yaw, c.roll); E3(pr.q[1], c.sx * .5, c.sy * .45, c.sz * .5); E3(pr.q[2], c.sx * .5, c.sy * .55, c.sz * .5); E3(pr.q[3], c.hx * .4, c.hy * .4, 0); E3(pr.q[4], c.hx * .6, c.hy * .6, 0);
    if (ang) { qa.setFromAxisAngle(EX, ang * D); pr.q[0].premultiply(qa); pr.h.y -= cy; pr.h.applyQuaternion(qa); pr.h.y += cy; }
    for (const [k, s] of [['L', 1], ['R', -1]]) {
      const sf = c['sf' + k], sa = c['sa' + k], el = c['el' + k], sobe = clamp((Math.max(Math.abs(sf), sa) - 65) / 115, 0, 1) * 24, q = n => pr.q[IX[n + k]]; E3(q('clav'), 0, 0, s * sobe); E3(q('arm'), -sf, 0, s * sa); q('arm').premultiply(qa.copy(q('clav')).conjugate()); E3(q('fore'), -el, 0, -s * Math.min(18, el * .16));
      E3(q('hand'), mix(-6, clamp(sf + el - c.pitch - c.sx - 96, -74, 77), grip), 0, 0); E3(q('thigh'), -c['hf' + k], 0, s * c['ha' + k]); E3(q('shin'), c['kn' + k], 0, 0); E3(q('foot'), -c['an' + k], 0, -s * c['ha' + k]); E3(q('toe'), -clamp(-c['an' + k] - 6, 0, 28) * c.plant, 0, 0);
    }
    /* ---------- pose capturada ---------- */
    const out = alvo, corre = st === 'run' || st === 'wallrun'; let usa = 1, amort = 13, warp = 1, pe = 0; const novo = st !== lastM; let chave = st;
    if (CL) {
      if (novo && (lastM === 'air' || lastM === 'vault') && (corre || st === 'idle' || st === 'skid')) { fase = Math.floor(fase) + 1 + (esp !== (lastM === 'air' && pcG) ? .02 : .52); stepSide = Math.floor(fase * 2 + .02); }
      if (corre) {
        const v = st === 'wallrun' ? Math.max(8, P.hs) : hs, w0 = st === 'wallrun' ? 1 : sm(.25, 1.1, v), w1 = sm(1.7, 3.0, v), w2 = sm(3.9, 5.8, v), wV = sm(6.1, 7.9, v), wT = sm(8.75, 9.35, v), pj = v < 1.4 ? Math.max(.7, .7 + v * .6) : v < 3.2 ? mix(1.54, 2.47, (v - 1.4) / 1.8) : v < 6 ? mix(2.47, 3.62, (v - 3.2) / 2.8) : 3.62 + (v - 6) * .23;
        if (novo && lastM === 'idle') andN = tira('andar', '') || 'andar'; // cada saída tem um jeito de andar
        if (mais) { if (!est.n || est.t <= 0) { est.w = Math.max(0, est.w - dt * 2.5); if (est.w === 0) { est.n = tira('estilo', '', c => !c.calc); est.a = tira('estilo', 'atl', (c, n) => c.calc && n !== 'tempo' && n !== 'tiro') || 'veloc'; est.t = 6 + Math.random() * 4; } } else { est.t -= dt; est.w = Math.min(1, est.w + dt * 2.5); } } // e a corrida muda de estilo a cada trecho
        const ew = est.n ? est.w : 0, ec = ew ? CL[est.n] : null, larga = ec && ec.passada > 3.2, pc2 = mix(mix(CL[andN].passada, ec && !larga ? mix(CL.trote.passada, ec.passada, ew) : CL.trote.passada, w1), mix(mix(CL.tempo.passada, CL.veloc.passada, wV), CL.tiro.passada, wT), w2);
        fase += (P.re && st === 'run' ? -1 : 1) * v * dt / pj; /* de costas a passada corre ao contrário */ warp = clamp(pj / pc2, .55, 1.28); ler(andN, fase, false, m1); ler('trote', fase, false, m2); if (ec) { ler(est.n, fase, false, m3); if (!larga) misturar(m2, m3, ew, m2); } misturar(m1, m2, w1, m1); ler('tempo', fase, false, m2); if (ec && wV < 1) parte(m2, m3, 0, 0, ew * .45 * (1 - wV)); misturar(m1, m2, w2, out);
        if (wV > 0) { ler('veloc', fase, false, m2); if (est.a !== 'veloc' && ew > 0) { ler(est.a, fase, false, m3); misturar(m2, m3, ew, m2); } if (wT > 0) { ler('tiro', fase, false, m3); misturar(m2, m3, wT, m2); } misturar(out, m2, wV, out); } // passada de atletismo: joelho alto, calcanhar no glúteo, pé debaixo do quadril
        const w3 = sm(6.6, 8.9, v); if (w3 > 0) { ler('sprint', fase, false, m2); parte(out, m2, w3 * .12, w3 * .12, w3 * (.85 - .5 * ew)); qa.setFromEuler(eu.set(w3 * .15, 0, 0)); out.q[1].premultiply(qa); } // velocidade alta: tronco à frente e braçada de velocista
        const cv = st === 'run' ? clamp(Math.abs(giroS) / 2.6, 0, 1) * sm(2.5, 5, v) : 0; if (cv > .02) { ler('curva', fase, giroS < 0, m2); parte(out, m2, cv * .12, 0, cv * .22); }
        if (P.fino > 0 && st === 'run' && v < 6.5) { const q = Math.min(1, P.fino * 4) * (1 - sm(4.5, 6.5, v)); ler('viga', time * .5, false, m2); parte(out, m2, q * .25, 0, q * .8); } /* viga: braços abertos e passo medido */ if (w0 < 1) { ler('parado', time / CL.parado.dur, false, m2); misturar(m2, out, w0, out); } pe = 1;
        const lado = Math.floor(fase * 2 + .02); if (lado !== stepSide) { stepSide = lado; hooks.step(v); }
      } else if (st === 'idle') {
        ler('parado', time / CL.parado.dur, false, out); pe = 1; amort = 9; parT = novo ? 0 : parT + dt; const c = sm(.32, .62, folego) * sm(.2, 1.1, parT); joelho = c;
        if (P.fino > 0) { ler('viga', .1 + .04 * ruido(time, 1), false, m1); parte(out, m1, .3, .3, .85); gesto1 = null; parT = 0; }
        else if (c > .01) { ler('cansado', .42 + .06 * Math.sin(ar_), false, m1); parte(out, m1, c * .8, c * .8, c * .9); out.h.y = mix(out.h.y, m1.h.y, c * .8); gesto1 = null; parT = Math.min(parT, 1.2); } // mãos nos joelhos até recuperar o ar
        else if (!gesto1 && parT > 3.2) { gesto1 = { n: tira('gesto', ''), t: 0, esp: Math.random() < .5 }; }
        if (gesto1) { const g1 = gesto1, D1 = CL[g1.n].dur; g1.t += dt; const w = sm(0, .45, g1.t) * (1 - sm(D1 - .5, D1, g1.t)); ler(g1.n, g1.t / D1, g1.esp, m1); misturar(out, m1, w, out); if (g1.t >= D1) { gesto1 = null; parT = 0; } }
      }
      else if (st === 'flip') { const t = clamp(P.flip, 0, 1); if (novo) { const gira = Math.abs(giroS) > .9 && P.gira === 'frente' || P.gira === 'esq' || P.gira === 'dir'; if (P.gira === 'costas' && !gira) flipN = tira('acro', 'b', c => c.s === 'tras') || 'mortal'; else flipN = tira('acro', hs < 3 ? 'p' : gira ? 'g' : 'c', c => hs < 3 ? c.s === 'tras' || c.s === 'giro' : gira ? c.s === 'lado' || c.s === 'giro' : true) || 'mortal'; flipE = P.gira === 'esq' || P.gira === 'dir' ? P.gira === 'dir' : gira ? giroS < 0 : Math.random() < .5; }
        ler(flipN, flipN === 'mortal' ? clamp((t - .10) / .90, 0, 1) : mix(.10, 1, t), flipN !== 'mortal' && flipE, m1); ler('grupado', .10, esp, out); misturar(out, m1, sm(0, .20, t), out); out.h.set(0, .97, 0); amort = 26; }
      else if (st === 'air') {
        if (novo) { const f = fase - Math.floor(fase), v = P.tkv || hs, deParede = lastM === 'wallrun' || lastM === 'wallclimb'; esp = f >= .3 && f < .8; if (deParede && P.sd === null) esp = Math.random() < .5; gesto = v < 2.2 && !deParede ? tira('parado_salto', '', (c, n) => !FRENTE.has(n)) : v < 5 ? tira('medio', '', (c, n) => FRENTE.has(n)) : v > 7 ? tira('salto', 'v', (c, n) => c.calc || VELOZ.has(n)) : tira('salto', '', (c, n) => !c.calc && !FRENTE.has(n) || n === 'grupado'); pcG = !!CL[gesto].pc; tau = P.airT < .15 ? 0 : .22; [u0, u1] = { salto: [.03, .78], grupado: [.02, .94], vertical: [.19, .62] }[gesto] || [CL[gesto].u0 !== undefined ? CL[gesto].u0 : (CL[gesto].g === 'salto' ? .07 : .12) / CL[gesto].dur, CL[gesto].pouso]; }
        const gy = Math.max(g.floor(P.p.x + P.v.x * .12, P.p.y, P.p.z + P.v.z * .12), g.floor(P.p.x + P.v.x * .03, P.p.y, P.p.z + P.v.z * .03)), dy = P.p.y - gy, tl = gy > -900 ? (P.v.y + Math.sqrt(Math.max(0, P.v.y * P.v.y + 66 * dy))) / 33 : 1.4; tlAr = tl; const t0 = tau; tau += (1 - tau) * Math.min(1, dt / Math.max(tl, .02)) * (tl > .9 ? .55 : 1); tau = Math.min(tau, tl > .35 ? Math.max(.74, t0) : 1, t0 + dt * 3.2);
        ler(gesto, mix(u0, u1, tau), esp, out); out.h.y = mix(.92, .90, tau); out.h.x = out.h.z = 0; amort = 15; if (st === 'air' && !CL[gesto].calc && (CL[gesto].g !== 'parado_salto' || hs > 3)) { const f = Math.min(1, hs / 8.5); out.q[0].premultiply(qa.setFromEuler(eu.set((mix(13, 1, sm(.1, .85, tau))) * f * Math.PI / 180, 0, -bank * .6 * Math.PI / 180))); } // o tronco vai à frente na decolagem e se ergue para pousar
        /* pernas abertas para receber o chão: correndo, uma bem à frente e a outra atrás; parado, base larga */
        if (P.v.y < 0 && CL.po_corre) { const w = (1 - sm(.03, hs > 3.2 ? .20 : .26, tl)) * sm(.05, .16, P.airT); poE = !(esp !== pcG); if (w > 0) { if (hs > 3.2) { ler('po_corre', 0, poE, m1); m1.h.copy(out.h); misturar(out, m1, w, out); } else { ler('po_parado', 0, poE, m1); m1.h.copy(out.h); misturar(out, m1, w, out); } } }
        // o corpo inteiro já sobe e desce com a física
        const longe = sm(-10, -19, P.v.y), rr = busca = novo ? 0 : Math.min(P.reach ? 1 - sm(.05, .42, P.reach.t) : 0, busca + dt * 9); if (longe > 0) for (const n of BRACOS) out.q[IX[n]].slerp(pr.q[IX[n]], longe * .75); if (rr > 0) misturar(out, pr, rr, out);
      } else if (st === 'roll') { if (novo) rolN = tira('rolar', '') || 'rolar'; const t = clamp(P.stT / P.sd.T, 0, 1); if (P.re) { ler(rolN, .98 - .84 * t, esp, out); out.h.x = 0; amort = 18; } /* rolamento para trás */ else if (P.sd.merg) { ler(rolN, .11 + .89 * t ** .92, esp, out); out.h.x = 0; amort = 17; } /* do mergulho entra já no meio do giro */ else if (t < .13) { ler('vertical', .66, false, out); out.h.x = out.h.z = 0; chave = 'agacha'; amort = 24; } else { const a0 = rolN === 'rolar' ? .03 : .12; ler(rolN, a0 + (1 - a0) * ((t - .13) / .87) ** 1.12, esp, out); out.h.x = 0; amort = 15; } pe = 0; } // agacha, apoia e vira por cima do ombro
      else if (st === 'skid') { if (novo) esp = fase - Math.floor(fase) >= .5; ler('frear', Math.min(.62, .08 + since * .62), esp, out); pe = 1; amort = 15; }
      else if (st === 'prep') { ler('vertical', .05 + .14 * clamp(P.prepT / .065, 0, 1), false, out); pe = 1; amort = 44; }
      else if (st === 'vault') { // impulso e chegada vêm de um atleta; no meio, as mãos mandam no gesto
        const c = P.sd, t = clamp(c.t, 0, 1); if (novo) { const f = fase - Math.floor(fase); esp = f >= .3 && f < .8; } copiar(pr, out); let w = 0;
        if (c.k === 'barreira' && CL.barreira) { if (novo) usados.add('barreira'); ler('barreira', t, !esp, out); out.h.set(0, mix(.90, .93, Math.sin(t * Math.PI)), 0); amort = 24; usa = 1; } else {
        if (c.k === 'kong') { w = (1 - sm(.30, .50, t)) * .9; if (w > 0) ler('mergulho', .12 + t * 1.55, esp, m1); }
        else if (c.k === 'apoio') { w = c.noAr ? .25 : .62 * (1 - sm(.80, 1, t)); if (novo) pasN = tira('passo', '') || 'passo_alto'; ler(pasN, t, esp, m1); }
        else { w = 1 - sm(.12, .40, t); if (w > 0) ler('grupado', .02 + t * .75, esp, m1); }
        if (w > 0) for (let i = 0; i < 21; i++) out.q[i].slerp(m1.q[i], w * (i === 0 && c.k !== 'kong' ? .55 : 1));
        const s1 = c.k === 'apoio' ? 0 : sm(.66, .98, t); if (s1 > 0) { ler('grupado', .72 + .22 * t, esp, m1); for (let i = 0; i < 21; i++) out.q[i].slerp(m1.q[i], s1 * .85); }
        amort = 18; usa = 2; }
      }
      else if (st === 'slide' && CL.desliza) { if (novo) { usados.add('desliza'); espD = lead === 'R'; } const u = sm(0, .34, since) * .97 + .015 * Math.sin(time * 7); ler('desliza', u, espD, out); amort = 17; usa = 1; { /* rápido, o tronco deita para trás e o corpo trepida no piso; perdendo velocidade, ele se ergue */ const r = clamp(hs / 9, 0, 1), k = sm(.08, .3, since), tr = (ruido(time * 7, 3) * .6 + Math.sin(time * 47) * .4) * r, on = ruido(time * 1.7, 5); qa.setFromEuler(eu.set((-.30 * r + .10 * (1 - r)) * k + tr * .014, on * .09, on * .05)); out.q[1].premultiply(qa); qa.setFromEuler(eu.set((.16 * r) * k, -on * .06, 0)); out.q[3].premultiply(qa); out.h.y += .005 * tr; const f = espD ? 'L' : 'R'; qa.setFromEuler(eu.set((-.32 * r + .12 * on) * k, 0, (f === 'L' ? 1 : -1) * (.22 * r + .08 * on) * k)); out.q[IX['arm' + f]].premultiply(qa); if (P.rampa) { qa.setFromEuler(eu.set(Math.atan(-clamp(P.rampa, -.9, .4)), 0, -clamp(P.incl || 0, -1, 1) * .30)); out.q[0].premultiply(qa); out.h.applyQuaternion(qa); } } }
      else if (st === 'corda') { // no balanço, pernas e quadril fazem o que um ginasta faz: chutam na subida e soltam na volta
        copiar(pr, out); const H = P.sd; if (E === 'barra') { const f = Math.atan2(-H.om / 2.7, H.th), u = .6 + f / Math.PI * (f > 0 ? .4 : .6), w = .75 * Math.min(1, since * 5); ler('balanco', u, false, m1); parte(out, m1, 0, w, 0); for (const i of [1, 2, 3, 4]) out.q[i].slerp(m1.q[i], w * .5); } else if (CL.pendura) { // tirolesa: gravação de alguém balançando pendurado; o embalo joga as pernas à frente e depois assenta
          if (novo) { balU = .12; balV = 1.5 + H.v * .12; usados.add('pendura'); } const alvoU = .60 + clamp(H.v / 15, 0, 1) * .10 + .035 * Math.sin(time * 1.7); balV += ((alvoU - balU) * 15 - balV * 1.5) * dt; balU = clamp(balU + balV * dt, 0, 1); ler('pendura', balU, false, m1); m1.h.set(0, 0, 0); fk(m1);
          va.copy(gp[IX.armL]).add(gp[IX.armR]).multiplyScalar(.5); vb.copy(gp[IX.handL]).add(gp[IX.handR]).multiplyScalar(.5).sub(va); vb.x = 0; vb.setLength(.575); for (let i = 0; i < 21; i++) out.q[i].copy(m1.q[i]); const k = clamp(since / .16, 0, 1); out.h.set(-va.x * k, mix(pr.h.y, pega.y - vb.y - va.y, k), mix(pr.h.z, pega.z - vb.z - va.z, k)); }
        else { ler('balanco', .22 + .05 * Math.sin(time * 3.1), false, m1); parte(out, m1, 0, .45, 0); } amort = 18; usa = 2;
      }
      else if (st === 'luta' && GRAV[P.sd.k] && CL[GRAV[P.sd.k][0]]) { // a gravação é esticada para o contato cair no instante exato da pancada
        const c = P.sd, K = GRAV[c.k], cc = CL[K[0]].c, h = c.hit || .5, u = clamp(P.stT / c.T, 0, 1), y = u / h, x = u >= h ? mix(cc, 1, (u - h) / (1 - h)) : c.lento ? cc * (y < .72 ? .52 * sm(0, .72, y) : mix(.52, 1, (y - .72) / .28)) : cc * mix(.3, 1, y);
        ler(K[0], x, c.esp, out); const w = sm(h * .45, h, u) * (1 - sm(h + .03, h + .22, u)), troca = s => c.esp ? s === 'L' ? 'R' : 'L' : s; mira.w = K[1] ? w : 0; mira.p = K[2] ? w : 0; mira.m = troca(K[1] || 'L'); mira.e = troca(K[2] || 'R'); pe = c.noAr ? 0 : 1; amort = c.lento ? 17 : 34; chave = 'luta' + c.n; if (c.noAr) { const l = troca('L'); for (const o of ['thigh', 'shin', 'foot']) out.q[IX[o + l]].slerp(pr.q[IX[o + l]], .85); }
      }
      else if (st === 'defesa' && CL.gk_blk) { ler('gk_blk', time / CL.gk_blk.dur, P.canhota, out); pe = 1; amort = 30; chave = 'defesa'; }
      else if (st === 'guarda' && CL.gk_grd) { ler('gk_grd', time / CL.gk_grd.dur + semente, P.canhota, out); pe = 1; amort = 13; chave = 'guarda'; }
      else if (st === 'apanha' && CL.gk_esq) { const c = P.sd, u = clamp(P.stT / c.T, 0, 1), tonto = c.T > .85; if (c.corpo || tonto) ler('gk_esq', tonto ? .32 + .16 * Math.sin(time * 5) * (1 - u) + .5 * sm(.7, 1, u) : mix(.22, 1, u), c.lado < 0, out); else { ler('gk_grd', time / CL.gk_grd.dur, c.lado < 0, out); const w = .75 * (1 - sm(.35, 1, u)); for (const n of BRACOS) out.q[IX[n]].slerp(pr.q[IX[n]], w); } pe = P.g ? 1 : 0; amort = 24; chave = 'apanha' + (c.n || ''); }
      else { usa = 0; if (st === 'luta' || st === 'apanha' || st === 'defesa' || st === 'guarda') { pe = P.g && !(P.sd && P.sd.noAr) ? 1 : 0; chave = st + (P.sd && P.sd.n || ''); } }
      /* ponte: arrancada, saída de deslize e pouso pesado usam a gravação de quem fez aquilo e entregam o corpo na passada certa */
      if (novo) { ponte = null; const parado = lastM === 'idle' || lastM === 'prep'; if (st !== 'idle') { gesto1 = null; }
        if (st === 'run' && parado) { const n = tira('arranque', '') || 'arranque', v = n === 'arranque'; ponte = { n, k: 'arr', t: 0, d: v ? .62 : .66, a: v ? .08 : 0, b: v ? .92 : 1, esp: Math.random() < .5, f: v ? .44 : CL[n].f }; } else if (st === 'run' && lastM === 'slide') { const n = tira('saida', '') || 'sai_baixo', v = n === 'sai_baixo'; ponte = { n, t: 0, d: v ? .30 : .36, a: v ? .1 : 0, b: 1, esp: lead === 'R', f: v ? .44 : CL[n].f }; }
        else if (st === 'run' && lastM === 'air' && hs > 3.2 && CL.po_corre) { usados.add('po_corre'); ponte = { n: 'po_corre', k: 'cai', t: 0, d: clamp(1.84 / hs, .2, .44), a: 0, b: 1, esp: poE, f: CL.po_corre.f }; }
        else if (st === 'run' && lastM === 'air' && land > .3 && hs < 6.5 && CL.am2) { usados.add('am2'); ponte = { n: 'am2', t: 0, d: .42, a: .06, b: 1, esp, f: CL.am2.f }; }
        else if (st === 'idle' && (lastM === 'run' || lastM === 'skid') && parV > 1.6) { const n = tira('parada', ''); if (n) ponte = { n, k: 'para', t: 0, d: CL[n].dur * .6, a: .4, b: 1, esp: fase - Math.floor(fase) >= .5 }; }
        else if (st === 'idle' && (lastM === 'air') && land > .2) { const f = land > .42, n = tira('pouso', f ? 'f' : 'l', (c, n) => f ? n === 'amortece' || n === 'am1' || n === 'po_parado' : n === 'am0' || n === 'am3' || n === 'po_parado'); if (n) ponte = { n, k: 'pouso', t: 0, d: n === 'amortece' ? 1.25 : n === 'po_parado' ? .72 : CL[n].dur * .7, a: n === 'amortece' ? .1 : n === 'po_parado' ? 0 : .04, b: n === 'amortece' ? .72 : n === 'po_parado' ? 1 : .85, esp, f: 0 }; } if (ponte && ponte.f) { const alvoF = ponte.f + (ponte.esp ? .5 : 0); ponte.f0 = alvoF; } }
      if (ponte) { const p = ponte; p.t += dt * (p.k === 'arr' ? mix(.8, 1.5, clamp(hs / 6, 0, 1)) : 1); const u = p.t / p.d; if (u >= 1 || st === 'run' && (p.k === 'pouso' || p.k === 'para')) ponte = null; else { if (p.f0 !== undefined && st === 'run') { const v = hs, pj = v < 1.4 ? Math.max(.7, .7 + v * .6) : v < 3.2 ? mix(1.54, 2.47, (v - 1.4) / 1.8) : v < 6 ? mix(2.47, 3.62, (v - 3.2) / 2.8) : 3.62 + (v - 6) * .23; if (u < .62) fase = Math.floor(fase) + p.f0 - (.9 - u) * p.d * v / pj * .55; } ler(p.n, mix(p.a, p.b, u), p.esp, m1); const w = 1 - sm(.62, 1, u); misturar(out, m1, w, out); if (p.k !== 'pouso') warp = mix(warp, 1, w); if (p.k === 'pouso') land *= .9; else if (p.k === 'cai') land *= .94; } }
      if (st === 'run') parV = Math.max(hs, parV - dt * 8); else if (st !== 'skid') parV = 0;
      /* cena: comemoração, lamento, levantar do chão ou um movimento escolhido na lista; qualquer comando encerra */
      if (cena && st !== 'idle' && (cena.t > 0 || st === 'run')) cena = null;
      if (cena && st === 'idle') { const c = cena, dur = CL[c.n].dur * (c.lento || 1); c.t += dt; if (!c.laco && c.t >= dur) cena = null; else { ler(c.n, c.laco ? c.t / dur % 1 : c.t / dur, false, m1); misturar(out, m1, c.laco ? 1 : 1 - sm(dur - .4, dur, c.t), out); chave = 'cena' + c.n + (CL[c.n].ciclo ? '' : Math.floor(c.t / dur)); pe = c.chao ? 1 : 0; if (!c.chao) solo = 0; usa = 1; amort = 12; gesto1 = ponte = null; parT = joelho = 0; } }
      if (st === 'air' && P.v.y < -11) { const f = sm(-11, -20, P.v.y); bat += dt * 9; for (const [i, s] of [[6, 1], [10, -1]]) { qa.setFromEuler(eu.set(Math.sin(bat + s) * .7 * f, 0, s * (.5 + .35 * Math.cos(bat * 1.1 + s)) * f)); out.q[i].premultiply(qa); } } // queda longa: os braços procuram equilíbrio
    } else usa = 0;
    if (!usa) { copiar(pr, out); if (E === 'bike' && P.bici) { /* corpo e bicicleta giram juntos: curva, ladeira e mortal */ bcG().giro(P.bici, P.flip, P.gira, bcQ, bcP); out.q[0].premultiply(bcQ); out.h.applyQuaternion(bcQ).add(bcP); } amort = st === 'luta' || st === 'apanha' ? 48 : st === 'hang' || st === 'climb' || st === 'corda' || st === 'poste' ? 20 : 17; }
    else if (corre || st === 'idle' || st === 'skid') { // inclinações do corpo inteiro, com o pé de apoio como eixo
      let rx = clamp(P.re ? -lean : lean, -14, 24) * (lean > 0 ? 1.15 : .55), rz = -bank * .8 * (P.re ? -1 : 1); if (P.incl) rz -= clamp(P.incl, -1, 1) * 11; if (P.corteT > 0 && st === 'run') { /* corte: o quadril baixa e o corpo cai para dentro da curva enquanto o pé de fora empurra */ const k = Math.sin(Math.PI * clamp(1 - P.corteT / .34, 0, 1)) * (P.re ? -1 : 1), fora = P.corteS * (P.re ? -1 : 1) > 0 ? 'R' : 'L'; rz += -P.corteS * 13 * k; out.h.y -= .055 * Math.abs(k); qa.setFromEuler(eu.set(0, 0, (fora === 'L' ? 1 : -1) * .30 * Math.abs(k))); out.q[IX['thigh' + fora]].premultiply(qa); } if (st === 'wallrun') { const d = (P.sd.ax === 'x' ? Math.cos(P.face) * P.sd.s : -Math.sin(P.face) * P.sd.s) > 0 ? 1 : -1; rz = d * 19; rx = 3; pega.lado = d; const n = d > 0 ? 'L' : 'R'; for (const o of ['arm', 'fore', 'hand']) out.q[IX[o + n]].slerp(pr.q[IX[o + n]], .72); }
      if (P.stumbleT > 0) rx += 20 * Math.min(1, P.stumbleT * 2); if (P.prep > .05) rx += 5 * P.prep; qa.setFromEuler(eu.set(rx * D, 0, rz * D)); out.q[0].premultiply(qa); out.h.applyQuaternion(qa); qb.setFromEuler(eu.set(-rx * .35 * D, 0, -rz * .45 * D)); out.q[3].multiply(qb); if (st === 'wallrun') out.h.y += .02;
    }
    { // em combate o corpo anda para um lado e o peito continua virado para o adversário, com os braços na guarda
      const quer = (P.guarda || 0) * (st === 'run' || st === 'idle' ? 1 - sm(4.6, 6.4, hs) : 0); gua += (quer - gua) * Math.min(1, dt * 9); let tw = 0; if (P.mira !== undefined && P.mira !== null && (st === 'run' || st === 'skid')) { tw = P.mira - P.face; tw = Math.atan2(Math.sin(tw), Math.cos(tw)); tw = clamp(tw, -1.75, 1.75) * quer; } if (!quer && P.olhaY !== undefined && P.olhaY !== null && !fpv) { // corrida solta: as pernas vão para o lado e o peito continua para onde a pessoa olha
        const peso = { run: .86, skid: .7, slide: .62, dive: .5, air: .42, idle: 0 }[st] || 0; if (peso) { tw = P.olhaY - P.face; tw = Math.atan2(Math.sin(tw), Math.cos(tw)); tw = clamp(tw, -1.35, 1.35) * sm(.22, .7, Math.abs(tw)) * peso * (Math.abs(gre) > .3 && Math.abs(gre) < 2.8 ? .4 : 1); } }
      tor += (tw - tor) * Math.min(1, dt * 11);
      if (Math.abs(tor) > .01) { for (const [i, k] of [[0, .28], [1, .27], [2, .25], [3, .1], [4, .1]]) { qa.setFromAxisAngle(EY, tor * k); if (i) out.q[i].premultiply(qa); else { qb.setFromAxisAngle(EY, -tor * k); out.q[0].premultiply(qa); out.q[IX.thighL].premultiply(qb); out.q[IX.thighR].premultiply(qb); } } }
      if (gua > .01 && CL && CL.gk_grd && (st === 'run' || st === 'idle' || st === 'skid')) { ler('gk_grd', time / CL.gk_grd.dur + semente, P.canhota, m3); for (const n of BRACOS) out.q[IX[n]].slerp(m3.q[IX[n]], gua * .92); }
      else if (gua > .01 && !(CL && CL.gk_grd) && st !== 'guarda') { for (const [k, s] of [['L', 1], ['R', -1]]) { const e = P.canhota ? (k === 'L' ? 'R' : 'L') : k, bal = 5 * Math.sin(fase * 12.57) * s; qa.setFromEuler(eu.set(-(GUARDA['sf' + e] + bal) * D, 0, s * GUARDA['sa' + e] * D)); out.q[IX['arm' + k]].slerp(qa, gua * .9); qa.setFromEuler(eu.set(-(GUARDA['el' + e] + bal) * D, 0, -s * 16 * D)); out.q[IX['fore' + k]].slerp(qa, gua * .9); } }
    }
    if (P.runT > 0 && CL && GRAV[P.runK] && CL[GRAV[P.runK][0]]) { // soco sem parar de correr: as pernas seguem a corrida e o tronco e os braços fazem o golpe gravado
      const G = GRAV[P.runK], cc = CL[G[0]].c, u = 1 - P.runT / .38, h = .34, x = u < h ? cc * mix(.35, 1, u / h) : mix(cc, 1, (u - h) / (1 - h) * .8), w = sm(0, .16, u) * (1 - sm(.62, 1, u)); ler(G[0], x, false, m3); for (const n of BRACOS) out.q[IX[n]].slerp(m3.q[IX[n]], w * .96); for (const [n, k] of [['spine', .7], ['chest', .8]]) out.q[IX[n]].slerp(m3.q[IX[n]], w * k); mira.w = mira.p = 0;
    }
    { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { trV.addScaledVector(trA, -210 * h).multiplyScalar(Math.exp(-13 * h)); trA.addScaledVector(trV, h); } trA.clampLength(0, 1.25);
      if (trA.lengthSq() > 1e-5) { va.copy(trA).applyQuaternion(qb.copy(out.q[0]).conjugate()); for (const [i, k] of [[1, .26], [2, .30], [3, .22], [4, .42]]) out.q[i].premultiply(expq(vb.copy(va).multiplyScalar(k), qa)); vb.copy(trA).multiplyScalar(-.12); out.q[0].premultiply(expq(vb, qa)); for (const [i, s] of [[6, 1], [10, -1]]) { qa.setFromEuler(eu.set(-trA.length() * .35, 0, s * trA.length() * .45)); out.q[i].premultiply(qa); } } }
    manca += ((P.ferido ? 1 : 0) - manca) * Math.min(1, dt * 2.4); if (manca > .02 && usa && (st === 'run' || st === 'idle' || st === 'skid')) { // ferido: poupa a perna direita, tronco caído e a mão esquerda segurando as costelas
      const r = st === 'run' ? 1 : .25, f = fase * Math.PI * 2, apoio_ = .5 - .5 * Math.cos(f), k = manca; out.h.y -= .085 * k * apoio_ * r + .02 * k; out.h.x += .035 * k * Math.sin(f) * r; qa.setFromEuler(eu.set((14 + 9 * apoio_ * r) * D * k, 0, (-5 - 12 * apoio_ * r) * D * k)); out.q[1].premultiply(qa); qa.setFromEuler(eu.set((4 + 5 * apoio_ * r) * D * k, 0, (3 + 7 * apoio_ * r) * D * k)); out.q[3].premultiply(qa);
      qa.setFromEuler(eu.set(-14 * D, 0, -4 * D)); out.q[IX.thighR].slerp(qa, .52 * k * r); qa.setFromEuler(eu.set(24 * D, 0, 0)); out.q[IX.shinR].slerp(qa, .55 * k * r); const cost = k * (st === 'idle' ? 1 : .92); qa.setFromEuler(eu.set(-6 * D, -58 * D, 15 * D)); out.q[IX.armL].slerp(qa, cost); qa.setFromEuler(eu.set(-104 * D, 0, -6 * D)); out.q[IX.foreL].slerp(qa, cost); qa.setFromEuler(eu.set(-8 * D, 0, 0)); out.q[IX.handL].slerp(qa, cost); }
    { // ninguém repete o gesto igual: pequenas variações, e o peito sobe e desce com a respiração
      const viva = usa && (st === 'run' || st === 'idle' || st === 'skid' || st === 'air') ? 1 : .35, r = Math.sin(ar_) * mix(.012, .055, folego) * viva; for (const [i, k] of [[1, .5], [2, 1]]) { qa.setFromEuler(eu.set(-r * k + ruido(time, i) * .012 * viva, ruido(time * .8, i + 4) * .018 * viva, ruido(time * .7, i + 9) * .012 * viva)); out.q[i].multiply(qa); }
      for (const [i, s] of [[5, 1], [9, -1]]) { qa.setFromEuler(eu.set(0, 0, s * r * .9)); out.q[i].multiply(qa); } if (st === 'run' || st === 'air') for (const i of [6, 7, 10, 11]) { qa.setFromEuler(eu.set(ruido(time * 1.3, i) * .06, 0, ruido(time, i + 2) * .04)); out.q[i].multiply(qa); }
    }
    if (GE && CL && usa && !fpv && !cena && !P.ferido && st !== 'guarda' && !(gua > .3)) GE.corpo({ st, antes: lastM, novo, P, hs, dt, tl: tlAr, land, lead, fino: !!(P.gbox && P.gbox.fino), out, bio }); else if (GE) GE.mao.L = GE.mao.R = 0;
    /* ---------- física do corpo inteiro ---------- */
    { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, c0 = Math.cos(P.face), s0 = Math.sin(P.face), af = bio.ax * s0 + bio.az * c0, al = bio.ax * c0 - bio.az * s0, livre = usa && (st === 'run' || st === 'idle' || st === 'skid' || st === 'air' || st === 'prep') && !(P.guarda > .3);
      for (let i = 0; i < n; i++) { { /* desce segurando forte, sobe devagar */ const de = bio.vy < 0, w = de ? 23 : 10.5; bio.vy += (-w * w * bio.y - 2 * w * (de ? .72 : .95) * bio.vy) * h; if (bio.y < -.26 && de) bio.vy *= Math.exp(-h * 60); bio.y = Math.max(-.33, bio.y + bio.vy * h); } bio.vbx += (-150 * bio.bx - 8.4 * bio.vbx - (livre ? af : 0) * 1.25) * h; bio.bx += bio.vbx * h; bio.vbz += (-150 * bio.bz - 8.4 * bio.vbz - (livre ? al : 0) * 1.0) * h; bio.bz += bio.vbz * h; } if (bio.y > .012) { bio.y = .012; bio.vy = Math.min(0, bio.vy); } bio.bx = clamp(bio.bx, -.55, .75); bio.bz = clamp(bio.bz, -.5, .5);
      if (st === 'roll' && novo && lastRoot < -4 && !P.sd.merg) { bio.vy = lastRoot * .8; bio.y += bio.vy * dt * .8; } /* o embalo da queda entra no rolamento */ if (P.st !== 'chao' && !(st === 'roll' && P.stT < .3)) { bio.y *= Math.exp(-dt * 14); bio.vy *= Math.exp(-dt * 14); } if (st === 'roll' && !P.sd.merg) out.h.y += bio.y * (1 - sm(.10, .34, P.stT / P.sd.T)); lastRoot = P.g ? 0 : P.v.y;
      if (corre && st === 'run' && !P.re) { // a braçada e o giro dos ombros respondem às pernas, na medida da velocidade; o tronco cai à frente quando dispara
        const px = q => 2 * Math.atan2(q.x, q.w), d = clamp(px(out.q[IX.thighR]) - px(out.q[IX.thighL]), -1.7, 1.7), v1 = sm(4.6, 8.4, hs), v2 = sm(8.75, 9.7, hs), k = (.05 + .13 * v1 + .09 * v2) * (1 - (P.guarda || 0));
        for (const [o, m] of [['L', 1], ['R', -1]]) { const a = k * d * m; qa.setFromAxisAngle(EX, a); out.q[IX['arm' + o]].premultiply(qa); qa.setFromAxisAngle(EX, a < 0 ? a * 1.15 - .10 * v2 : a * .55); out.q[IX['fore' + o]].multiply(qa); }
        qa.setFromAxisAngle(EY, d * (.045 + .05 * v1 + .03 * v2)); out.q[2].multiply(qa); qa.conjugate(); out.q[3].multiply(qa);
        const cai = (3.2 * v1 + 6.5 * v2) * D; qa.setFromAxisAngle(EX, cai); out.q[0].premultiply(qa); out.h.applyQuaternion(qa); qa.setFromAxisAngle(EX, cai * .35); out.q[1].multiply(qa); qa.setFromAxisAngle(EX, -cai * .95); out.q[3].multiply(qa);
      }
      if (st === 'air' && gesto && CL && CL[gesto] && !CL[gesto].calc && P.flip < 0) { // no ar: quanto mais longe o salto, mais o joelho sobe e os braços lançam; perto do chão volta à gravação de pouso
        const w = .42 * sm(4.5, 8.8, hs) * sm(.02, .12, P.airT) * (1 - sm(-3, -7.5, P.v.y)); if (w > .01) for (const n of BRACOS) out.q[IX[n]].slerp(pr.q[IX[n]], w); if (w > .01) for (const n of ['thigh', 'shin']) for (const o of 'LR') out.q[IX[n + o]].slerp(pr.q[IX[n + o]], w * .7); }
      if (livre) { const pq = st === 'skid' ? .3 : st === 'air' ? .6 : 1, b = bio.bx * pq, z = bio.bz * pq; if (Math.abs(b) + Math.abs(z) > .004) { for (const o of ['L', 'R']) { const m = o === 'L' ? 1 : -1; qa.setFromEuler(eu.set(-b * .95, 0, clamp(z * .9 + m * Math.max(0, b) * .22, -.6, .6))); out.q[IX['arm' + o]].premultiply(qa); qa.setFromAxisAngle(EX, -Math.max(0, b) * .55 + Math.min(0, b) * -.25); out.q[IX['fore' + o]].multiply(qa); } qa.setFromEuler(eu.set(b * .20, 0, z * .16)); out.q[1].premultiply(qa); qa.setFromEuler(eu.set(b * .16, 0, z * .12)); out.q[4].premultiply(qa); }
        const dob = clamp(-bio.y, 0, .3); if (dob > .004) { qa.setFromAxisAngle(EX, dob * 1.5); out.q[1].premultiply(qa); qa.setFromAxisAngle(EX, -dob * .9); out.q[3].premultiply(qa); } } // quem absorve o pouso dobra o tronco junto com o quadril
    }
    /* ---------- troca de movimento com inércia: a diferença entre as poses se dissolve levando a velocidade junto ---------- */
    const id2 = Math.max(dt, .004); if (chave !== lastK || primeiro) { lastK = chave; for (let i = 0; i < 21; i++) { if (primeiro) { off3[i].set(0, 0, 0); vel3[i].set(0, 0, 0); continue; } logq(qa.copy(saida.q[i]).multiply(qb.copy(out.q[i]).conjugate()), off3[i]); vel3[i].copy(wq3[i]).clampLength(0, 9).multiplyScalar(.6); } offH.copy(saida.h).sub(out.h); if (primeiro) offH.set(0, 0, 0); velH.copy(hv3).clampLength(0, 5).multiplyScalar(.75); if (primeiro) velH.set(0, 0, 0); } lastM = st; const hA_ = hAnt.copy(saida.h);
    const passoI = (x, v, k) => { const e = Math.exp(-k * dt); va.copy(v).addScaledVector(x, k); v.addScaledVector(va, -k * dt).multiplyScalar(e); x.addScaledVector(va, dt).multiplyScalar(e); };
    for (let i = 0; i < 21; i++) { const k = amort * (i >= 5 && i < 13 && usa ? .8 : 1.1); passoI(off3[i], vel3[i], k); expq(off3[i], qa); qb.copy(out.q[i]).premultiply(qa).normalize(); if (!primeiro) { qc.copy(qb).multiply(qa.copy(saida.q[i]).conjugate()); logq(qc, vb); vb.multiplyScalar(1 / id2);
      /* músculo nenhum muda a velocidade de um braço ou perna de uma vez: passa disso, a pose chega um ou dois quadros depois */ if (st !== 'luta' && st !== 'apanha' && !P.bici && dt > .002) { va.copy(vb).sub(rapido[i]); const lim = (i < 5 ? 520 : 1050) * id2, a = va.length(); if (a > lim) { va.multiplyScalar(lim / a); vb.copy(rapido[i]).add(va); expq(va.copy(vb).multiplyScalar(id2), qa); qb.copy(saida.q[i]).premultiply(qa).normalize(); } } rapido[i].copy(vb); wq3[i].lerp(vb, .5); } saida.q[i].copy(qb); } passoI(offH, velH, amort * 1.1); saida.h.copy(out.h).add(offH); hv3.lerp(hA_.subVectors(saida.h, hA_).multiplyScalar(1 / id2), .6); primeiro = false;
    /* ---------- posições das juntas; depois pés no chão e mãos no apoio ---------- */
    root.position.copy(P.p); root.rotation.y = P.face + (P.bici && P.flip > 0 && (P.gira === 'esq' || P.gira === 'dir') ? (P.gira === 'esq' ? 1 : -1) * P.flip * 2 * Math.PI : 0); if (P.bici) { const b = P.bici; minhaBici(b.moto).visible = true; BC.poe(bk, bcQ, bcP, b.ped, hs * dt, .35 + .65 * sm(0, .2, b.t)); } else if (bk) bk.visible = false; const S = saida; for (const i of [14, 18]) { limita(S.q[i], .02, 2.62, .26); limita(S.q[i + 1], -.56, .98, .44); limita(S.q[i + 2], -.86, .42, .14); } fk(S);
    if (pe && P.g) {
      const cosF = Math.cos(P.face), sinF = Math.sin(P.face), luta = st === 'luta' || st === 'apanha' || st === 'defesa' || st === 'guarda', firme = st === 'idle' || st === 'skid' || st === 'prep' || luta, tz = [0, 0], ty = [0, 0]; let baixo = 9;
      [['L', 0], ['R', 1]].forEach(([k, i]) => { const a = gp[IX['foot' + k]], t = gp[IX['toe' + k]]; baixo = Math.min(baixo, a.y - .100, t.y - .018); tz[i] = a.z; ty[i] = a.y; });
      const corr = firme ? -baixo : Math.max(0, -baixo), desce = -bio.y + (st === 'run' ? P.prep * .05 : 0); solo += (corr - solo) * Math.min(1, dt * 18); { const b = Math.min(0, terr[0], terr[1]); bio.pel += (b * .8 - bio.pel) * Math.min(1, dt * 11); } gp[0].y += solo - desce + bio.pel; /* na descida o quadril baixa para o pé de baixo alcançar */ S.hy = gp[0].y; fkDe(S);
      [['L', 0], ['R', 1]].forEach(([k, i]) => { const a = IX['foot' + k], h = gp[IX['thigh' + k]]; 
        /* pé no chão: a sola assenta plana, sem tombar para o lado */ if (!luta) { const t = IX['toe' + k], q = gq[a], w = 1 - sm(.035, .13, gp[t].y); if (w > 0) { va.set(1, 0, 0).applyQuaternion(q); vb.set(0, 1, 0).applyQuaternion(q); if (vb.y > .2) { qa.setFromAxisAngle(EZ, -Math.atan2(va.y, vb.y) * w); q.multiply(qa); gq[t].copy(q).multiply(S.q[t]); gp[t].copy(PV[t]).applyQuaternion(q).add(gp[a]); } } }
        vd.copy(gp[a]); vd.y = ty[i] + solo; if (st === 'run') vd.z = h.z + (vd.z - h.z) * warp; if (abre > .05) vd.x += (i ? -1 : 1) * abre * (ponte && (ponte.n === 'po_parado' || ponte.n === 'po_corre') ? .02 : hs > 2 ? .05 : .09); // terreno: rampa ou degrau sob cada pé
        if (luta && ty[i] + solo > .34) return; const wx = P.p.x + vd.x * cosF + vd.z * sinF, wz = P.p.z - vd.x * sinF + vd.z * cosF, f = g.floor(wx, P.p.y + .3, wz) - P.p.y; terr[i] += ((Math.abs(f) < .4 ? f : 0) - terr[i]) * Math.min(1, dt * 16); vd.y += terr[i]; { // pé de apoio: marca onde pisou e fica ali até a hora de sair
          const t = trava[k], pisa = (luta || (st === 'run' || st === 'idle' || st === 'skid') && !P.sd) && gp[IX['toe' + k]].y < .055, tx = vd.x + gp[IX['toe' + k]].x - gp[a].x, tzz = vd.z + gp[IX['toe' + k]].z - gp[a].z, wx2 = P.p.x + tx * cosF + tzz * sinF, wz2 = P.p.z - tx * sinF + tzz * cosF; if (pisa && !t.on && !(t.p > 0)) { t.on = 1; t.x = wx2; t.z = wz2; t.w = 1; } if (!pisa) { t.on = 0; t.p = 0; } const outroP = trava[k === 'L' ? 'R' : 'L'].p || 0; let ex = t.x - wx2, ez = t.z - wz2, d = Math.hypot(ex, ez);
          /* o corpo andou e o pé ficou para trás: em vez de arrastar, ele levanta e dá um passo curto até o lugar novo. Um pé de cada vez */
          if (t.on && d > (outroP > 0 && outroP < .55 ? .30 : .15)) { t.on = 0; if (hs < 7.4 && !luta) { t.p = .001; t.x0 = t.x; t.z0 = t.z; t.T = clamp(.21 - hs * .014, .11, .2); } }
          if (t.p > 0) { t.p = Math.min(1, t.p + dt / t.T); const e = t.p * t.p * (3 - 2 * t.p); t.x = t.x0 + (wx2 - t.x0) * e; t.z = t.z0 + (wz2 - t.z0) * e; vd.y += (.045 + Math.min(.05, d * .12)) * Math.sin(Math.PI * t.p); t.w = 1; ex = t.x - wx2; ez = t.z - wz2; d = Math.hypot(ex, ez); if (t.p >= 1) { t.p = 0; t.on = 1; } } if (!(t.p > 0)) t.w += ((t.on ? 1 : 0) - t.w) * Math.min(1, dt * (t.on ? 40 : 16)); if (t.w > .01 && d > 1e-5) { const m = Math.min(1, (t.p > 0 ? .42 : .13) / d) * t.w, lx = ex * m, lz = ez * m; vd.x += lx * cosF - lz * sinF; vd.z += lx * sinF + lz * cosF; } }
        ik('thigh' + k, 'shin' + k, 'foot' + k, vd);
        { // sola acompanha rampa e degrau, e nenhum pé atravessa o piso, venha a pose de onde vier
          const p = gp[a], t = gp[IX['toe' + k]], noMundo = q => g.floor(P.p.x + q.x * cosF + q.z * sinF, P.p.y + .45, P.p.z - q.x * sinF + q.z * cosF) - P.p.y; let fa = noMundo(p), ft = noMundo(t); if (fa < -.6) fa = ft; if (ft < -.6) ft = fa;
          if (fa > -.6) { const w = 1 - sm(.03, .14, t.y - ft), l = Math.max(.08, Math.hypot(t.x - p.x, t.z - p.z)), inc = Math.atan2(ft - fa, l); if (Math.abs(inc) > .015 && Math.abs(inc) < .7 && w > 0) { va.set(t.z - p.z, 0, -(t.x - p.x)).normalize(); qa.setFromAxisAngle(va, -inc * w); gq[a].premultiply(qa); gq[IX['toe' + k]].premultiply(qa); t.sub(p).applyQuaternion(qa).add(p); }
            const falta = Math.max(0, fa + .092 - p.y, ft + .016 - t.y); if (falta > .003) { vd.copy(p); vd.y += falta; ik('thigh' + k, 'shin' + k, 'foot' + k, vd); } } } });
    }
    { // correndo rente a uma parede, ou chegando nela, a mão procura o apoio
      const pode = (st === 'run' || st === 'skid') && !P.sd && !P.re && !(P.guarda > .2) && hs > .8 && !fpv, c0 = Math.cos(P.face), s0 = Math.sin(P.face); let perto = null; if (pode) perto = g.perto(P.p.z, P.p.x);
      for (const [k, m] of [['L', 1], ['R', -1]]) { let quer = 0, nx = m, dist = 9; if (perto) { const ox = P.p.x + m * .17 * c0, oz = P.p.z - m * .17 * s0, y = P.p.y + 1.2; for (const b of perto) { if (b.off || b.type !== 'solid' || b.miny > y - .25 || b.maxy < y + .2) continue;
          for (const [dx, dz, fr] of [[m * c0 + .35 * s0, -m * s0 + .35 * c0, 0], [s0 + m * .1 * c0, c0 - m * .1 * s0, 1]]) { const h = raio(b, ox, oz, dx, dz); if (h > 0 && h < (fr ? .72 : .66) && h < dist) { dist = h; quer = 1 - sm(fr ? .55 : .46, fr ? .72 : .64, h); bio.alvoM[k].set(P.p.x + (ox - P.p.x) + dx * h, y + (fr ? .10 : .04) + .03 * Math.sin(fase * 6.28 + m), oz + dz * h); bio.nM[k] = fr; } } } }
        bio.toca[k] += (quer - bio.toca[k]) * Math.min(1, dt * 12); }
    }
    encosta += ((st === 'wallrun' ? pega.lado : 0) - encosta) * Math.min(1, dt * 14); if (Math.abs(encosta) > .02) { // na parede, o corpo chega perto e o pé que empurra pisa nela de verdade
      const w0 = Math.abs(encosta), m = Math.sign(encosta); for (const p of gp) p.x += encosta * .10; const fy = Math.min(gp[IX.footL].y, gp[IX.footR].y); for (const k of 'LR') { const f = gp[IX['foot' + k]], w = (1 - sm(.06, .26, f.y - fy)) * w0; if (w > .01) { vd.copy(f); vd.x += (m * .215 - f.x) * w; ik('thigh' + k, 'shin' + k, 'foot' + k, vd); qa.setFromEuler(eu.set(0, 0, m * .62 * w)); gq[IX['foot' + k]].premultiply(qa); gq[IX['toe' + k]].premultiply(qa); gp[IX['toe' + k]].sub(gp[IX['foot' + k]]).applyQuaternion(qa).add(gp[IX['foot' + k]]); } } }
    if (st === 'vault' && P.sd.k !== 'apoio') { // o pé passa por cima do obstáculo, nunca por dentro
      const c = P.sd, Lc = Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z), t = clamp(c.t, 0, 1), y0 = c.top - P.p.y + .11, zi = (c.inn - t) * Lc + .26, zo = (c.out - t) * Lc - .26; if (y0 > .2) for (const k of 'LR') { const f = gp[IX['foot' + k]], p = gp[IX['toe' + k]], w = sm(zi - .30, zi + .04, Math.max(f.z, p.z)) * (1 - sm(zo - .04, zo + .30, Math.min(f.z, p.z))), falta = Math.max(0, y0 - f.y, y0 - .06 - p.y) * w; if (falta > .004) { vd.copy(f); vd.y += falta; ik('thigh' + k, 'shin' + k, 'foot' + k, vd); } }
    }
    if (st === 'slide' || pcD > .01) { pcD = st === 'slide' ? 1 : pcD * Math.exp(-dt * 14); for (const k of 'LR') { const f = gp[IX['foot' + k]], t = gp[IX['toe' + k]], falta = Math.max(0, .055 - f.y, .026 - t.y) * pcD; if (falta > .002) { vd.copy(f); vd.y += falta; ik('thigh' + k, 'shin' + k, 'foot' + k, vd); } } } // no deslize nenhum pé atravessa o piso
    if (st === 'roll') { const b = Math.max(0, .125 - gp[4].y, .10 - gp[3].y, .115 - gp[0].y); subiu += (b - subiu) * Math.min(1, dt * 30); for (const p of gp) p.y += subiu; for (const k of 'LR') { const p = gp[IX['foot' + k]], q = gp[IX['toe' + k]], falta = Math.max(0, .092 - p.y, .016 - q.y); if (falta > .003) { vd.copy(p); vd.y += falta; ik('thigh' + k, 'shin' + k, 'foot' + k, vd); } } } else subiu = 0;
    { // a cabeça fica nivelada enquanto o corpo balança e se volta para onde a pessoa vai
      const livreC = st === 'run' || st === 'idle' || st === 'skid' || st === 'air' || st === 'wallrun' || st === 'prep' || st === 'equil', alvoO = livreC && g.olhar ? g.olhar() : null; let yv = clamp(giroS * .16, -.6, .6), pv = st === 'run' ? .07 : .02;
      if (alvoO) { const dx = alvoO.x - P.p.x, dz = alvoO.z - P.p.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - P.face, y = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(y) < 1.6 && l > .6) { yv += clamp(y, -1, 1) * .75; pv = clamp(Math.atan2(P.p.y + 1.6 - alvoO.y - 1.1, l) * .7, -.35, .6); } }
      if (gesto1 || cena || folego > .6 && st === 'idle') { yv = pv = 0; } yv = clamp(yv, -1.05, 1.05); olhoY += (yv - olhoY) * (1 - Math.exp(-dt * 7)); olhoP += (pv - olhoP) * (1 - Math.exp(-dt * 7)); const w = livreC && !gesto1 && !cena ? st === 'idle' ? .45 * (1 - sm(.4, .7, folego)) : .62 : 0; nivel += (w - nivel) * Math.min(1, dt * 9);
      if (nivel > .01 && !cai) { qa.setFromEuler(eu.set(olhoP, olhoY, 0, 'YXZ')); eu.order = 'XYZ'; qb.copy(gq[3]); gq[3].slerp(qa, nivel * .4); gp[4].copy(PV[4]).applyQuaternion(gq[3]).add(gp[3]); gq[4].slerp(qa, nivel); }
    }
    /* ---------- mãos: cada pegada tem posição do punho, direção da palma e fechamento dos dedos ---------- */
    for (const [k, s] of [['L', 1], ['R', -1]]) {
      const a = IX['hand' + k], p = pegada[k]; let tipo = null;
      if (P.bici && !(P.bici.tq === 2 && P.bici.tt > .1)) { tipo = 'barra'; base(qAlvo, s, s * .10, -.18, .98, 0, -1, -.18); qAlvo.premultiply(bcQ); (P.bici.moto ? vd.set(s * .335, 1.06, .26) : vd.set(s * .262, .98, .28)).applyQuaternion(bcQ).add(bcP); punho(vd, qAlvo, s, .034, .083); }
      else if (st === 'corda') { tipo = 'barra'; const f = E === 'barra' ? .032 : .019; base(qAlvo, s, 0, 1, 0, 0, 0, 1); qa.setFromAxisAngle(EX, pega.phi); qAlvo.premultiply(qa); vd.set(s * (E === 'barra' ? .27 : .22), pega.y, pega.z); punho(vd, qAlvo, s, .021 + f, .083); }
      else if ((st === 'hang' || st === 'climb') && pega.solta < .5) { // dedos engancham a quina; na subida a mão vira e empurra
        const vr = st === 'climb' ? (k === lead ? sm(.28, .45, pega.tt) : sm(.40, .58, pega.tt)) : 0, arco = Math.sin(vr * Math.PI) * .07; tipo = vr > .5 ? 'plano' : 'borda'; const lat = pega.lado * s, anda = Math.max(0, Math.sin(P.phase * Math.PI * 4 + (s > 0 ? 0 : Math.PI))) * Math.min(1, Math.abs(pega.lado)); base(qAlvo, s, 0, .86, .5, 0, -.5, .86); vd.set(s * .25 - Math.cos(P.phase * Math.PI * 4 + (s > 0 ? 0 : Math.PI)) * clamp(pega.lado, -1.2, 1.2) * .125, pega.y - .006 + anda * .07, pega.z + .004); punho(vd, qAlvo, s, .024, .094);
        if (vr > 0) { base(qB, s, -s * .25, 0, .97, 0, -1, 0); ve.set(s * .25, pega.y + .040, pega.z + .055); vd.lerp(ve, vr); vd.y += arco; qAlvo.slerp(qB, vr); } }
      else if (st === 'vault' && mao[k] && !(GE && GE.solta)) { const tras = P.sd.k === 'dash'; tipo = tras ? 'corrimao' : 'plano'; base(qAlvo, s, s * (tras ? .55 : .18), tras ? -.1 : 0, .97, 0, -1, -.05); vd.set(s * (tras ? .26 : P.sd.k === 'kong' ? .17 : .23), mao[k][0] + .022, mao[k][1] - .055); }
      else if (st === 'wallrun' && (pega.lado > 0) === (s > 0)) { tipo = 'plano'; base(qAlvo, s, 0, .80, .60, s, 0, 0); vd.set(s * .285, 1.24 + .05 * Math.sin(fase * 12.6), .20); }
      else if (st === 'idle' && joelho > .3 && !P.fino) { tipo = 'corrimao'; qAlvo.copy(gq[a]); vd.copy(gp[IX['shin' + k]]); vd.y += .11; vd.z += .035; vd.x += s * .012; }
      else if (st === 'poste') { tipo = 'barra'; const y = 1.56 + s * (.10 - .24 * poste.w), an = s * (.55 + .25 * poste.w * s); base(qAlvo, s, -s * .72, .38, .5, -s * .35, 0, .94); vd.set(-Math.sin(an) * -.115, y, .36 - Math.cos(an) * .02); punho(vd, qAlvo, s, .075, .06); }
      else if (st === 'slide' && k !== lead && since > .10 && !(GE && GE.livre)) { tipo = 'plano'; base(qAlvo, s, s * .62, 0, -.78, 0, -1, 0); vd.copy(gp[IX['arm' + k]]); vd.x += s * (.17 + .02 * ruido(time * 2, 4)); vd.z -= .13; vd.y = .034; }
      else if (bio.toca[k] > .45 && (st === 'run' || st === 'skid')) { const w = bio.alvoM[k], c0 = Math.cos(P.face), s0 = Math.sin(P.face), dx = w.x - P.p.x, dz = w.z - P.p.z; tipo = 'plano'; vd.set(dx * c0 - dz * s0, w.y - P.p.y, dx * s0 + dz * c0); if (bio.nM[k]) { base(qAlvo, s, s * .12, .95, .1, 0, 0, 1); vd.z -= .045; vd.y -= .05; } else { base(qAlvo, s, 0, .55, .83, s, 0, 0); vd.x -= s * .045; vd.z -= .05; } }
      else if (GE && GE.mao[k]) { tipo = 'plano'; const al = GE.alvo[k]; base(qAlvo, s, s * .22, 0, .97, 0, -1, 0); vd.set(al[0], al[1], al[2]); }
      else if (st === 'wallclimb') { tipo = 'plano'; base(qAlvo, s, -s * .10, 1, 0, 0, 0, 1); vd.copy(gp[a]); vd.z = .285; vd.x = s * .20; }
      if (tipo) { if (p.w > .1 && (p.troca > 0 || p.v.distanceTo(vd) > .16)) { if (!(p.troca > 0)) p.troca = .14; p.troca -= dt; p.v.lerp(vd, Math.min(1, dt / Math.max(.012, p.troca))); } else { p.troca = 0; p.v.copy(vd); } p.q.copy(qAlvo); p.tipo = tipo; } p.w += ((tipo ? 1 : 0) - p.w) * Math.min(1, dt * (tipo ? (st === 'vault' ? 20 : 16) : 15)); const w = p.w * p.w * (3 - 2 * p.w);
      if (w > .02) { vd.copy(gp[a]).lerp(p.v, w); if (window.__dbg) p.falta = vd.distanceTo(gp[IX['arm' + k]]) - .585; ik('arm' + k, 'fore' + k, 'hand' + k, vd); gq[a].slerp(p.q, w); const f = IX['fore' + k]; qa.copy(gq[f]).conjugate().multiply(gq[a]); qa.x = qa.z = 0; if (qa.w * qa.w + qa.y * qa.y > .02) { qa.normalize(); if (qa.w < 0) qa.set(0, -qa.y, 0, -qa.w); qb.identity().slerp(qa, .6); gq[f].multiply(qb); } }
      const alvoD = DEDOS[tipo || (gua > .4 || st === 'luta' || st === 'defesa' || st === 'guarda' || st === 'apanha' || P.punho ? 'punho' : corre ? (st === 'run' && hs < 3 ? 'solto' : 'corrida') : st === 'fisga' || st === 'planP' || st === 'planA' || P.bici ? 'punho' : st === 'air' ? (P.reach ? 'plano' : 'voo') : st === 'flip' ? 'corrida' : 'solto')], d = dedos[k]; for (let i = 0; i < 6; i++) d[i] += (alvoD[i] - d[i]) * Math.min(1, dt * 18);
    }
    if (P.bici) for (const [k, s, d] of [['L', 1, 0], ['R', -1, PI2]]) { /* o tornozelo fica em cima do pedal, com a bicicleta deitada, empinada ou de cabeça para baixo */ const b = P.bici, a = b.ped + d; vd.set(s * (b.moto ? .19 : .135), b.py + (b.moto ? 0 : .17) * Math.cos(a) + .10, b.pz + (b.moto ? 0 : .17) * Math.sin(a) - .05).applyQuaternion(bcQ).add(bcP); if (b.tq === 1 || b.tq === 3) { const w = sm(0, .7, b.tt); if (w > .98) continue; vd.lerp(gp[IX['foot' + k]], w); } ik('thigh' + k, 'shin' + k, 'foot' + k, vd); }
    if (st === 'poste') for (const [k, s] of [['L', 1], ['R', -1]]) { // panturrilhas e pés abraçam a coluna
      const y = .54 + s * (.05 + .15 * poste.w) - .10 * poste.d; vd.set(s * .085, y, .36 + .02 * s); ik('thigh' + k, 'shin' + k, 'foot' + k, vd); qa.setFromEuler(eu.set(.55, -s * .5, -s * .30)); gq[IX['foot' + k]].copy(qa); gp[IX['toe' + k]].copy(PV[IX['toe' + k]]).applyQuaternion(qa).add(gp[IX['foot' + k]]); }
    if (st === 'luta' && P.sd.alvo && (mira.w > .02 || mira.p > .02)) { // o punho ou a sola chega de verdade no corpo do outro
      const A = P.sd.alvo, dx = A.x - P.p.x, dz = A.z - P.p.z, c0 = Math.cos(P.face), s0 = Math.sin(P.face), lx = dx * c0 - dz * s0, lz = dx * s0 + dz * c0; if (lz > .3 && lz < 1.7 && Math.abs(lx) < .7) {
        if (mira.w > .02) { const k = mira.m, h = IX['hand' + k]; vd.set(lx + (k === 'L' ? .03 : -.03), (A.y || P.p.y) - P.p.y + (P.sd.k === 'direto' ? 1.34 : 1.50), lz - .17); vd.lerpVectors(gp[h], vd, mira.w * .8); ik('arm' + k, 'fore' + k, 'hand' + k, vd); gq[h].copy(gq[IX['fore' + k]]); }
        else { const k = mira.e, f = IX['foot' + k]; vd.set(lx, (A.y || P.p.y) - P.p.y + (P.sd.k === 'rodado' ? 1.42 : 1.14), lz - .24); vd.lerpVectors(gp[f], vd, mira.p * .75); ik('thigh' + k, 'shin' + k, 'foot' + k, vd); } } }
    if (st === 'corda' || st === 'hang' || st === 'climb' || st === 'vault' || st === 'wallrun' || st === 'wallclimb') lastC = st;
    if (!cai) for (const k of 'LR') { const h = IX['shin' + k], f = IX['foot' + k], t = IX['toe' + k]; wqP.copy(gq[h]).conjugate().multiply(gq[f]); limita(wqP, -.66, 1.05, .6); gq[f].copy(gq[h]).multiply(wqP); gp[t].copy(PV[t]).applyQuaternion(gq[f]).add(gp[f]); } // depois de tudo, o tornozelo ainda respeita o alcance de um pé
    if (cai) cair(dt, P, g);
    pinta();
    const gy = g.floor(P.p.x, P.p.y, P.p.z), dd = P.p.y - gy; shadow.visible = gy > -900 && dd > .15; shadow.position.set(P.p.x, gy + .025, P.p.z); shadow.material.opacity = clamp(.42 - dd * .03, .12, .4);
  }
  /* leva a pose para o esqueleto da pessoa */
  function pinta() {
    for (let i = 0; i < 21; i++) { const b = B[OSSOS[i]]; b.position.copy(gp[i]); b.quaternion.copy(gq[i]); }
    if (pessoa) {
      const p = pessoa, o = p.ossos, H = p.h.ossos; for (let i = 0; i < o.length; i++) feito[i] = 0; for (const l of p.lig) { wq[l.i].copy(gq[l.g]).multiply(l.k); feito[l.i] = 1; } wq[p.meio].copy(gq[0]).slerp(gq[1], .5).multiply(p.meioK); feito[p.meio] = 1; for (const j of p.joe) { wq[j.i].copy(gq[j.a]).slerp(gq[j.b], .5).multiply(j.k); feito[j.i] = 1; } // a rótula gira metade da dobra
for (const d of p.dedos) { const v = dedos[d.s]; o[d.i].quaternion.copy(d.r).multiply(qa.setFromAxisAngle(EZ, d.pol ? v[3 + d.j] : v[d.j] * (d.j === 0 ? 1 + (d.n - 2) * .06 : 1))); }
      for (let i = 0; i < o.length; i++) { const q = H[i].p; if (!feito[i]) wq[i].copy(wq[q]).multiply(o[i].quaternion); else if (q >= 0) o[i].quaternion.copy(wq[q]).conjugate().multiply(wq[i]); else o[i].quaternion.copy(wq[i]); } o[0].position.copy(gp[0]).multiplyScalar(1 / p.h.esc);
    }
  }
  /* fotografa a pose (104 números) e depois a mostra de novo, entre duas fotos: serve ao replay, ao fantasma e ao rival */
  function foto(o, i) { o[i] = root.position.x; o[i + 1] = root.position.y; o[i + 2] = root.position.z; o[i + 3] = root.rotation.y; o[i + 4] = gp[0].x; o[i + 5] = gp[0].y; o[i + 6] = gp[0].z; for (let k = 0; k < 21; k++) { if (k) qa.copy(gq[PI[k]]).conjugate().multiply(gq[k]); else qa.copy(gq[0]); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); const j = i + 7 + k * 4; o[j] = qa.x; o[j + 1] = qa.y; o[j + 2] = qa.z; o[j + 3] = qa.w; } for (let k = 0; k < 6; k++) { o[i + 91 + k] = dedos.L[k]; o[i + 97 + k] = dedos.R[k]; } o[i + 103] = ['run', 'idle', 'skid', 'prep'].includes(lastM) ? 1 : lastM === 'air' || lastM === 'flip' ? 2 : lastM === 'bike' ? 4 + solto_ + (bk && bk.moto ? 32 : 0) : 3; /* 4: de bicicleta; +8, pés fora do pedal; +16, mãos fora do guidão; +32: de moto. Cabe no mesmo byte de sempre do fantasma e da corrida com amigo */ }
  /* ---------- bicicleta: filha do corpo, então aparece e some com ele. Só existe em quem já pedalou ---------- */
  let BC = null, bk = null, bkT = null; const bcQ = new Q4(), bcP = new V3(), bcA = new V3(); const bcG = () => BC ||= window.Bicicleta(T); const bks = [null, null]; function minhaBici(moto) { const i = moto ? 1 : 0; if (!bks[i]) { bks[i] = bcG().minha(moto); root.add(bks[i]); } if (bk && bk !== bks[i]) bk.visible = false; return bk = bks[i]; }
  /* pose gravada ou recebida: a bicicleta sai das mãos e dos pés; numa manobra, de quem ficou no lugar */
  const bcD = new V3(); function biciDaFita(v) { const on = (v & 7) === 4, solta = v >> 3 & 3, moto = (v & 32) > 0;
    if (!on) { if (bk) bk.visible = false; return; } const novo = !bk || !bk.visible; minhaBici(moto); const d = novo ? 0 : Math.min(2, bcA.distanceTo(root.position)); bcD.subVectors(root.position, bcA); bcA.copy(root.position); if (solta) { const l = Math.hypot(bcD.x, bcD.z); BC.daManobra(bk, gp[IX.footL], gp[IX.footR], gp[IX.handL], gp[IX.handR], solta === 2, novo || l < .01 ? null : bcD.y / l, d); } else BC.daPose(bk, gp[IX.footL], gp[IX.footR], gp[IX.handL], gp[IX.handR], d);
    if (tinta) { if (!bkT) { bkT = tinta.clone(); bkT.skinning = false; } bkT.opacity = tinta.opacity; bkT.color.copy(tinta.color); } for (const m of bk.malhas) { m.material = tinta ? bkT : bk.mat; m.castShadow = !tinta; m.renderOrder = tinta ? 3 : 0; }
  }
  function posarFita(o, a, b, u) { const m = k => o[a + k] + (o[b + k] - o[a + k]) * u, longe = Math.abs(o[b] - o[a]) + Math.abs(o[b + 1] - o[a + 1]) + Math.abs(o[b + 2] - o[a + 2]) > 4; if (longe) { b = a; } root.position.set(m(0), m(1), m(2)); const d = Math.atan2(Math.sin(o[b + 3] - o[a + 3]), Math.cos(o[b + 3] - o[a + 3])); root.rotation.y = o[a + 3] + d * u; saida.h.set(m(4), m(5), m(6)); for (let k = 0; k < 21; k++) { const j = 7 + k * 4; qa.set(o[a + j], o[a + j + 1], o[a + j + 2], o[a + j + 3]).normalize(); qb.set(o[b + j], o[b + j + 1], o[b + j + 2], o[b + j + 3]).normalize(); saida.q[k].copy(qa.slerp(qb, u)); } for (let k = 0; k < 6; k++) { dedos.L[k] = m(91 + k); dedos.R[k] = m(97 + k); } fk(saida); pinta(); biciDaFita(o[(u < .5 ? a : b) + 103]); shadow.visible = false; primeiro = true; return root.position; }
  let tinta = null; function tingir(cor, op) { if (!tinta) { tinta = new T.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: .7, roughness: .4, transparent: true, opacity: op, depthWrite: false }); tinta.skinning = true; } tinta.opacity = op; if (pessoa) for (const m of [...pessoa.grupo.children]) if (m.isSkinnedMesh && m.material !== tinta) { m.material = tinta; m.castShadow = m.receiveShadow = false; m.renderOrder = 3; } }
  /* ---------- corpo solto: na morte, cada junta vira um ponto com peso, ligado aos vizinhos, que cai e bate nas coisas ---------- */
  let cai = null; const cP = arr0(), cA = arr0(), rG = arr0(), rQ = OSSOS.map(() => new Q4()), RAIOJ = OSSOS.map(n => /head/.test(n) ? .12 : /hips|spine|chest/.test(n) ? .13 : /thigh|arm|clav/.test(n) ? .08 : .055);
  function arr0() { return OSSOS.map(() => new V3()); }
  const liga = [], L_ = (a, b, min) => liga.push([IX[a], IX[b], 0, min || 0]); for (const n of OSSOS) if (PAI[n]) L_(n, PAI[n]);
  for (const [a, b] of [['hips', 'chest'], ['spine', 'neck'], ['chest', 'head'], ['armL', 'armR'], ['thighL', 'thighR'], ['armL', 'hips'], ['armR', 'hips'], ['chest', 'thighL'], ['chest', 'thighR'], ['armL', 'thighR'], ['armR', 'thighL'], ['clavL', 'clavR'], ['armL', 'neck'], ['armR', 'neck'], ['armL', 'spine'], ['armR', 'spine'], ['shinL', 'toeL'], ['shinR', 'toeR']]) L_(a, b);
  for (const [a, b, m] of [['handL', 'armL', .22], ['handR', 'armR', .22], ['footL', 'thighL', .34], ['footR', 'thighR', .34], ['shinL', 'chest', .42], ['shinR', 'chest', .42], ['shinL', 'shinR', .13], ['footL', 'footR', .11], ['head', 'armL', .17], ['head', 'armR', .17], ['handL', 'hips', .16], ['handR', 'hips', .16]]) L_(a, b, m);
  const vT = new V3(), vU = new V3(), vW = new V3(), qT = new Q4(), mR = new T.Matrix4(), qR0 = new Q4(), FILHO = { neck: 'head', clavL: 'armL', armL: 'foreL', foreL: 'handL', clavR: 'armR', armR: 'foreR', foreR: 'handR', thighL: 'shinL', shinL: 'footL', footL: 'toeL', thighR: 'shinR', shinR: 'footR', footR: 'toeR' };
  function quadro3(p, a, b, c, out) { vT.copy(p[a]).sub(p[b]).normalize(); vU.copy(p[c]); vW.crossVectors(vT, vU).normalize(); vU.crossVectors(vW, vT); mR.makeBasis(vT, vU, vW); return out.setFromRotationMatrix(mR); }
  const emT = (p, out) => { const t = arrT; t[0].copy(p[IX.thighL]); t[1].copy(p[IX.thighR]); t[2].copy(p[IX.chest]).sub(p[IX.hips]); return quadro3(t, 0, 1, 2, out); }, emC = (p, out) => { const t = arrT; t[0].copy(p[IX.armL]); t[1].copy(p[IX.armR]); t[2].copy(p[IX.neck]).sub(p[IX.spine]); return quadro3(t, 0, 1, 2, out); }, arrT = [new V3(), new V3(), new V3()], q0T = new Q4(), q0C = new Q4();
  function derrubar(imp) { cai = { imp, novo: true, t: 0 }; }
  function levantar() { if (cai) { cai = null; primeiro = true; lastK = ''; } }
  /* do chão para de pé sem salto na imagem: o corpo real passa a ser a pose de partida da gravação de quem se levanta */
  function erguer(P, lento = .62) {
    if (!cai || !CL || !CL.le2) { levantar(); return 0; } const qy = new Q4().setFromAxisAngle(EY, P.face), wp = gp.map(p => p.clone().applyQuaternion(qy).add(P.p)), wr = gq.map(q => qy.clone().multiply(q)), costas = new V3(0, 0, 1).applyQuaternion(gq[2]).y > 0, n = costas ? 'le2' : 'le0';
    ler(n, 0, false, m1); fk(m1); const a0 = Math.atan2(gp[4].x - gp[0].x, gp[4].z - gp[0].z), aw = Math.atan2(wp[4].x - wp[0].x, wp[4].z - wp[0].z); P.face = aw - a0; qy.setFromAxisAngle(EY, P.face); va.set(m1.h.x, 0, m1.h.z).applyQuaternion(qy); P.p.x = wp[0].x - va.x; P.p.z = wp[0].z - va.z; const qi = qy.clone().conjugate(); for (const q of wr) q.premultiply(qi);
    for (let i = 0; i < 21; i++) { saida.q[i].copy(wr[i]); if (i) saida.q[i].premultiply(qa.copy(wr[PI[i]]).conjugate()); wq3[i].set(0, 0, 0); } saida.h.copy(wp[0]).sub(P.p).applyQuaternion(qi); cai = null; primeiro = false; lastK = ''; cena = { n, t: 0, chao: false, lento }; return CL[n].dur * lento;
  }
  function cair(dt, P, g) {
    const mundo = qR0.setFromAxisAngle(vT.set(0, 1, 0), P.face); // as juntas passam do corpo para o mundo
    if (cai.novo) { cai.novo = false; cai.base = P.p.y; for (let i = 0; i < 21; i++) { cP[i].copy(gp[i]).applyQuaternion(mundo).add(P.p); const h = gp[i].y / 1.7, m = cai.imp; cA[i].set(m.x * (.55 + h * .75) + (Math.random() - .5) * .8, m.y * (.7 + h * .4), m.z * (.55 + h * .75) + (Math.random() - .5) * .8).multiplyScalar(-1 / 120).add(cP[i]); rG[i].copy(cP[i]); rQ[i].copy(mundo).multiply(gq[i]); } for (const l of liga) l[2] = l[3] ? 0 : cP[l[0]].distanceTo(cP[l[1]]); emT(rG, q0T).invert(); emC(rG, q0C).invert(); }
    cai.t += dt; cai.ac = Math.min(.05, (cai.ac || 0) + dt);
    while (cai.ac >= 1 / 120) { cai.ac -= 1 / 120;
      for (let i = 0; i < 21; i++) { const p = cP[i], a = cA[i], x = p.x, y = p.y, z = p.z; p.x += (x - a.x) * .998; p.y += (y - a.y) * .998 - 22 / 14400; p.z += (z - a.z) * .998; a.set(x, y, z); }
      for (let n = 0; n < 7; n++) {
        for (const [a, b, d, m] of liga) { const A = cP[a], C = cP[b]; vT.copy(A).sub(C); const q = vT.length() || 1e-4, al = m || d; if (m && q >= m) continue; vT.multiplyScalar((q - al) / q * .5); A.sub(vT); C.add(vT); }
        for (let i = 0; i < 21; i++) { const p = cP[i], a = cA[i], r = RAIOJ[i]; for (const b of g.perto(p.z)) { if (b.off || p.x + r <= b.minx || p.x - r >= b.maxx || p.z + r <= b.minz || p.z - r >= b.maxz || p.y - r >= g.topo(b, p.x, p.z) || p.y + r <= b.miny) continue; const tp = g.topo(b, p.x, p.z), dY = tp - (p.y - r), l = [p.x + r - b.minx, b.maxx - p.x + r, p.z + r - b.minz, b.maxz - p.z + r]; let k = 0; for (let j = 1; j < 4; j++) if (l[j] < l[k]) k = j; if (dY < .3 || dY < l[k]) { p.y = tp + r; a.x += (p.x - a.x) * .32; a.z += (p.z - a.z) * .32; if (a.y > p.y) a.y = p.y + (a.y - p.y) * .2; if (n === 0 && !cai.bateu && i < 5) { cai.bateu = true; if (hooks.tombo) hooks.tombo(p); } } else if (k === 0) p.x = b.minx - r; else if (k === 1) p.x = b.maxx + r; else if (k === 2) p.z = b.minz - r; else p.z = b.maxz + r; } }
      }
    }
    qT.copy(mundo).invert(); const gT = emT(cP, new Q4()).multiply(q0T), gC = emC(cP, new Q4()).multiply(q0C);
    for (let i = 0; i < 21; i++) { const n = OSSOS[i], f = FILHO[n]; if (n === 'hips') gq[i].copy(gT).multiply(rQ[i]); else if (n === 'spine') gq[i].copy(gT).slerp(gC, .5).multiply(rQ[i]); else if (n === 'chest') gq[i].copy(gC).multiply(rQ[i]); else if (f) { const bs = /neck|clav|arm/.test(n) ? gC : /thigh/.test(n) ? gT : null, pai = IX[PAI[n]]; vU.copy(rG[IX[f]]).sub(rG[i]); const giro = bs || cai['g' + pai]; if (giro) vU.applyQuaternion(giro); vU.normalize(); vW.copy(cP[IX[f]]).sub(cP[i]).normalize(); const q = (cai['g' + i] ||= new Q4()).setFromUnitVectors(vU, vW); if (giro) q.multiply(giro); gq[i].copy(q).multiply(rQ[i]); } else { const q = cai['g' + IX[PAI[n]]] || gC; gq[i].copy(q).multiply(rQ[i]); } gp[i].copy(cP[i]); }
    for (let i = 0; i < 21; i++) { gp[i].sub(P.p).applyQuaternion(qT); gq[i].premultiply(qT); }
  }
  /* distância até a lateral de uma caixa, andando no plano; -1 se não bate */
  function raio(b, x, z, dx, dz) { let a = 0, c = 9; for (const [o, d, i, j] of [[x, dx, b.minx, b.maxx], [z, dz, b.minz, b.maxz]]) { if (Math.abs(d) < 1e-5) { if (o < i || o > j) return -1; continue; } let p = (i - o) / d, q = (j - o) / d; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); c = Math.min(c, q); } return a > .001 && a < c ? a : -1; }
  /* ---------- contas do esqueleto ---------- */
  const eu = new T.Euler(), EX = new V3(1, 0, 0), EY = new V3(0, 1, 0), poste = { w: 0, d: 0, g: 0 }, semente = Math.random() * 9, EZ = new V3(0, 0, 1), proc = novaPose(), alvo = novaPose(), saida = novaPose(), m1 = novaPose(), m2 = novaPose(), m3 = novaPose(), arr = C => OSSOS.map(() => new C()), off3 = arr(V3), vel3 = arr(V3), wq3 = arr(V3), offH = new V3(), velH = new V3(), gp = arr(V3), gq = arr(Q4), wq = Array.from({ length: 90 }, () => new Q4()), feito = new Uint8Array(90), terr = [0, 0], BRACOS = ['clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR'];
  const PI = OSSOS.map(n => PAI[n] ? IX[PAI[n]] : -1), PV = OSSOS.map(n => new V3(...POS[n])); let fase = 0, lastM = '', esp = false, gesto = 'salto', tau = 0, u0 = 0, u1 = 1, pcG = false, primeiro = true, lastC = '', lastK = '', solo = 0, subiu = 0;
  let tlAr = 1.4; const GE = window.Gestos ? window.Gestos(T, { IX, misturar, novaPose }) : null;
  let encosta = 0, pcD = 0, giroS = 0, folego = 0, ar_ = 0, ponte = null, parT = 0, gesto1 = null, cena = null, parV = 0, busca = 0, espD = false, balU = 0, balV = 0, flipN = 'mortal', flipE = false, rolN = 'rolar', pasN = 'passo_alto', andN = 'andar', olhoY = 0, olhoP = 0, nivel = 0, joelho = 0, bat = 0; const trava = { L: { w: 0, x: 0, z: 0 }, R: { w: 0, x: 0, z: 0 } }, PERNA = i => i >= 13, ruido = (t, s) => Math.sin(t * 1.13 + s * 7.1) * .5 + Math.sin(t * 2.71 + s * 3.7) * .3 + Math.sin(t * .47 + s * 5.3) * .4;
  const est = { n: null, a: 'veloc', w: 0, t: 0 }, parte = (o, a, q, l, b) => { for (let i = 0; i < 21; i++) { const w = i === 0 ? q : PERNA(i) ? l : b; if (w > 0) o.q[i].slerp(a.q[i], w); } }; // mistura com peso próprio para quadril, pernas e tronco com braços
  const pega = { tt: 0, y: 0, z: 0, phi: 0, vira: 0, solta: 0, lado: 0 }, pegada = { L: { v: new V3(), q: new Q4(), w: 0 }, R: { v: new V3(), q: new Q4(), w: 0 } }, dedos = { L: [.2, .3, .2, 0, 0, 0], R: [.2, .3, .2, 0, 0, 0] }, qAlvo = new Q4(), qB = new Q4(), mB = new T.Matrix4(), bx = new V3(), by = new V3(), bz = new V3();
  /* fechamento em radianos: [base, meio, ponta dos dedos, base, meio, ponta do polegar] */
  const DEDOS = { solto: [.16, .26, .14, .05, .1, .1], voo: [.12, .22, .15, -.1, .05, .05], corrida: [.48, .72, .38, .3, .35, .3], barra: [1.12, 1.30, .75, .45, .5, .45], borda: [.92, .26, .12, .1, .05, 0], plano: [-.12, -.18, -.12, -.15, 0, 0], corrimao: [.55, .8, .45, .1, .2, .2], punho: [1.38, 1.60, .95, .62, .7, .6] };
  /* orientação da mão a partir de para onde apontam os dedos (f) e a palma (n); s = 1 esquerda, -1 direita */
  function base(o, s, fx, fy, fz, nx, ny, nz) { by.set(-fx, -fy, -fz).normalize(); bx.set(nx, ny, nz); bx.addScaledVector(by, -bx.dot(by)).normalize().multiplyScalar(-s); bz.crossVectors(bx, by); mB.makeBasis(bx, by, bz); return o.setFromRotationMatrix(mB); }
  /* do ponto de contato para o punho: o objeto fica 'prof' à frente da palma e 'alt' acima do punho */
  function punho(v, q, s, prof, alt) { ve.set(-s * prof, -alt, 0).applyQuaternion(q); return v.sub(ve); }
  /* trava de anatomia: separa a dobra (eixo x) do giro; o joelho só dobra para trás e o tornozelo não passa do que um pé alcança */
  function limita(q, lo, hi, giro) {
    if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const n = Math.hypot(q.x, q.w); if (n < 1e-4) return; const a = 2 * Math.atan2(q.x, q.w), b = clamp(a, lo, hi); qa.set(-q.x / n, 0, 0, q.w / n); qb.copy(q).multiply(qa); const g = 2 * Math.acos(Math.min(1, Math.abs(qb.w)));
    if (b === a && g <= giro) return; if (g > giro) { qc.set(0, 0, 0, 1); qb.copy(qc.slerp(qb, giro / g)); } q.copy(qb).multiply(qa.setFromAxisAngle(EX, b)).normalize();
  }
  const copiar = (a, b) => { for (let i = 0; i < 21; i++) b.q[i].copy(a.q[i]); b.h.copy(a.h); };
  function logq(q, o) { const s = q.w < 0 ? -1 : 1, w = Math.min(1, q.w * s), a = 2 * Math.acos(w), n = Math.sqrt(Math.max(1e-12, 1 - w * w)); return o.set(q.x, q.y, q.z).multiplyScalar(s * (a < 1e-4 ? 2 : a / n)); }
  function expq(v, o) { const a = v.length(); if (a < 1e-6) return o.set(0, 0, 0, 1); const s = Math.sin(a / 2) / a; return o.set(v.x * s, v.y * s, v.z * s, Math.cos(a / 2)); }
  function fk(S) { gp[0].copy(S.h); gq[0].copy(S.q[0]); fkDe(S); }
  function fkDe(S) { for (let i = 1; i < 21; i++) { const p = PI[i]; gp[i].copy(PV[i]).applyQuaternion(gq[p]).add(gp[p]); gq[i].copy(gq[p]).multiply(S.q[i]); } }
  /* dois ossos até o alvo, dobrando no mesmo plano em que já estavam; a ponta mantém a orientação */
  const vd2 = new V3(), wqP = new Q4(); let abre = 0, poE = false; // base aberta depois do pouso; lado que toca primeiro
  function ik(a, b, cc, alvoP) {
    const A = IX[a], Bk = IX[b], Ck = IX[cc], pA = gp[A], l1 = PV[Bk].length(), l2 = PV[Ck].length(); va.copy(alvoP).sub(pA); const d = clamp(va.length(), a[0] === 't' ? Math.sqrt(l1 * l1 + l2 * l2 - 1.7976 * l1 * l2) : .12, l1 + l2 - .002); va.normalize(); vb.copy(gp[Bk]).sub(pA); vc.copy(vb).addScaledVector(va, -vb.dot(va)); if (a[0] === 't') { vd2.set(0, 0, 1).applyQuaternion(gq[A]); vd2.addScaledVector(va, -vd2.dot(va)).normalize(); const f = vc.dot(vd2); if (f < .025) vc.addScaledVector(vd2, .025 - f); } else if (vc.lengthSq() < 1e-5) vc.set(0, 0, -1).addScaledVector(va, va.z); vc.normalize();
    const x = (d * d + l1 * l1 - l2 * l2) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); ve.copy(va).multiplyScalar(x).addScaledVector(vc, y); const nB = ve; qa.setFromUnitVectors(vb.normalize(), vc.copy(nB).normalize()); gq[A].premultiply(qa); vb.copy(gp[Ck]).sub(gp[Bk]).applyQuaternion(qa).normalize(); gp[Bk].copy(pA).add(nB); gp[Ck].copy(pA).addScaledVector(va, d); vc.copy(gp[Ck]).sub(gp[Bk]).normalize(); qb.setFromUnitVectors(vb, vc); gq[Bk].premultiply(qa).premultiply(qb);
    if (a[0] === 't') { // joelho é dobradiça: coxa e canela giram no próprio eixo até a dobra ficar no plano da perna, sem torcer para o lado
      va.copy(gp[Bk]).sub(pA).normalize(); vb.copy(gp[Ck]).sub(gp[Bk]).normalize(); ve.crossVectors(va, vb); const sn = ve.length(), w = sm(.25, .6, sn); if (w > 0) { ve.divideScalar(sn); for (const [j, u] of [[A, va], [Bk, vb]]) { vd2.set(1, 0, 0).applyQuaternion(gq[j]); vc.crossVectors(vd2, ve); const an = Math.atan2(vc.dot(u), vd2.dot(ve)); if (Math.abs(an) > .01 && Math.abs(an) < 1.9) { qa.setFromAxisAngle(u, an * w); gq[j].premultiply(qa); } } } }
    if (a[0] === 't') { const t = IX['toe' + cc.slice(-1)]; gp[t].copy(PV[t]).applyQuaternion(gq[Ck]).add(gp[Ck]); }
  }
  const hv = [new V3(), new V3()]; root.updateMatrixWorld(true);
  /* chamadas do jogo: mostrar(nome, {laco, chao, lento}); sortear(grupo) */
  const CHAO = new Set(['gesto', 'vitoria', 'derrota', 'parada', 'pouso']);
  function mostrar(n, o = {}) { if (!CL || !CL[n]) return null; usados.add(n); cena = { n, t: 0, chao: CHAO.has(CL[n].g), ...o }; if (CL[n].g === 'levanta' && !o.laco) primeiro = true; return CL[n].t; }
  function sortear(g) { if (!CL) return null; const n = tira(g, ''); return n && mostrar(n); }
  const lista = () => CL ? Object.keys(CL).filter(n => CL[n].t).map(n => ({ n, t: CL[n].t, g: CL[n].g, dur: CL[n].dur })) : [];
  function posar(n, u, esp) { cena = { n, t: u * CL[n].dur, laco: true, chao: true, esp }; primeiro = true; lastK = ''; } // um instante exato da gravação, para conferência
  /* medidas para os testes: onde cada junta está no mundo e quão rápido gira */
  function juntasMundo() { const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y), o = { hy: gp[0].y + root.position.y, w: 0, wv: [] }; for (let i = 0; i < 21; i++) { const p = gp[i]; o[OSSOS[i]] = { x: root.position.x + p.x * c + p.z * s, y: root.position.y + p.y, z: root.position.z - p.x * s + p.z * c }; o.wv.push(wq3[i].x, wq3[i].y, wq3[i].z); o.w = Math.max(o.w, wq3[i].length()); } return o; }
  return { gestos: GE, juntasMundo, foto, posarFita, tingir, sacode, erguer, posar, clipe(n, c) { if (c) CL[n] = c; return CL[n]; }, shadow, mostrar, sortear, lista, usados, para() { cena = null; }, get acro() { return CL && CL[flipN].t; }, get cena() { return cena && cena.n; }, pegada, root, update, hooks, B, cur, PESSOAS, vestir, trajar, derrubar, levantar, get solto() { return cai && cP[0]; }, pronto, path: t => [at('py', t), at('pz', t)], setFP(v) { fpv = v; aplicarFP(); }, hands() { B.handL.getWorldPosition(hv[0]); B.handR.getWorldPosition(hv[1]); return hv; } };
};
