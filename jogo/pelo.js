/* Camadas de volume (shell texturing): grama, mato e musgo com altura de verdade, sem desenhar folha por folha.
   A mesma malha do chão sai várias vezes, cada camada um pouco mais alta que a outra. Uma textura diz a altura de cada fio: a camada só pinta onde o fio ainda chega.
   As camadas saem de cima para baixo: o que a de cima tampa, as de baixo nem calculam. É um desenho por trecho, o vento curva só as pontas, e de longe os fios encolhem até sumir no chão.
   Só enfeita: não há colisão, ninguém enrosca, e a física nem sabe que existe.
   O número de camadas segue o perfil gráfico e cai sozinho (até desligar) se o aparelho não mantiver os 60 quadros: ver mede(). */
window.Pelo = function (T, g) { // g: { city, camera, nivel() → quantas camadas o perfil pede, tremeu }
  const { city } = g, vis = city.vis, CAMADA = 3, C = h => new T.Color(h).convertSRGBToLinear(), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  g.camera.layers.enable(CAMADA); /* a câmera do jogo vê; a sonda que fotografa os reflexos, não */
  /* sorteio próprio, tirado da posição: não mexe no sorteio que monta as fases */
  const sorte = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }, ruido = (x, z) => { const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (sorte(i, k) * (1 - a) + sorte(i + 1, k) * a) * (1 - b) + (sorte(i, k + 1) * (1 - a) + sorte(i + 1, k + 1) * a) * b; };
  /* altura dos fios (vermelho), cor de cada fio (verde) e tufos largos (azul), numa telha que se repete sem emenda. n: fios por lado; gordo: raio do fio */
  function fios(n, gordo, semente) {
    const S = 256, d = new Uint8Array(S * S * 4), cel = S / n; let s = semente; const r = () => (s = s * 16807 % 2147483647) / 2147483647, alt = new Float32Array(S * S);
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const cx = (i + .5 + (r() - .5) * .8) * cel, cz = (k + .5 + (r() - .5) * .8) * cel, h = .42 + .58 * Math.sqrt(r()), tom = r(), R = cel * gordo * (.8 + .4 * r()), q = Math.ceil(R); for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { const x = Math.floor(cx) + a, z = Math.floor(cz) + b, l = Math.hypot(x + .5 - cx, z + .5 - cz) / R; if (l >= 1) continue; const v = h * (1 - l * l), o = ((z + S) % S) * S + (x + S) % S; if (v > alt[o]) { alt[o] = v; d[o * 4] = v * 255; d[o * 4 + 1] = tom * 255; } } }
    for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) d[(z * S + x) * 4 + 2] = 127 + 63 * (Math.sin(x / S * 2 * Math.PI * 2 + 1.3 * Math.sin(z / S * 2 * Math.PI)) + Math.cos(z / S * 2 * Math.PI * 3 + 1.1 * Math.sin(x / S * 2 * Math.PI)));
    const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = city.leve ? 2 : 4; t.needsUpdate = true; return t;
  }
  /* esc: telhas por metro. raiz, ponta e seco: cores do pé do fio, da ponta e dos fios secos */
  const TIPOS = { grama: { n: 44, gordo: .70, esc: .85, raiz: '#2c3a14', ponta: '#8fa24a', seco: '#b3a562', vento: 1 }, gramado: { n: 40, gordo: .80, esc: 1.25, raiz: '#0a1009', ponta: '#2b4623', seco: '#37482a', vento: .4 }, musgo: { n: 44, gordo: .98, esc: 2.4, tufo: 1, raiz: '#20241a', ponta: '#5b6242', seco: '#6e6848', vento: 0 } };
  const uN = { value: 8 }, uLonge = { value: 30 }, mats = {}, tex = {};
  function material(tipo, chao) {
    const k = tipo + (chao ? 'c' : ''); if (mats[k]) { if (chao) mats[k].chao.value = chao; return mats[k]; } const q = TIPOS[tipo], m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 1.2 }), uC = { value: chao || null }; m.defines.SOMBRA_LEVE = ''; m.chao = uC;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uT: vis.G.uT, uN, uLonge, tFio: { value: tex[tipo] ||= fios(q.n, q.gordo, 71 + q.n) }, uRaiz: { value: C(q.raiz) }, uPonta: { value: C(q.ponta) }, uSeco: { value: C(q.seco) }, tCh: uC });
      s.vertexShader = 'attribute vec4 aFio;uniform float uT,uN,uLonge;varying vec4 vFio;varying vec2 vUf;varying float vMa;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        {float k=1.-float(gl_InstanceID)/uN,perto=1.-smoothstep(uLonge*.45,uLonge,distance(cameraPosition,position)),H=aFio.x*perto,w=position.x*.42+position.z*.31;
        transformed+=normal*(H*k+.004);${q.vento ? `vec2 ve=vec2(sin(uT*1.9+w)+.5*sin(uT*4.3+w*2.7),cos(uT*1.5+w*1.3))*.20+vec2(sin(w*3.1),cos(w*2.3))*.22;transformed.xz+=ve*H*k*k*${q.vento.toFixed(1)};` : ''}vFio=vec4(k,aFio.y,perto,aFio.z);vMa=aFio.w;vUf=${chao ? 'position.xz' : '(abs(normal.x)>.7?position.zy:position.xz)'}*${q.esc.toFixed(2)};}`);
      s.fragmentShader = `uniform sampler2D tFio;uniform vec3 uRaiz,uPonta,uSeco;varying vec4 vFio;varying vec2 vUf;varying float vMa;${chao ? 'precision highp sampler2DArray;uniform sampler2DArray tCh;' : ''}\n` + s.fragmentShader.replace('#include <map_fragment>', `
        vec4 fio=texture2D(tFio,vUf);float cob=min(${q.tufo ? 'smoothstep(.0,.42,vFio.y*1.25-.62*(1.-texture2D(tFio,vUf*.17+.31).r)-.30*texture2D(tFio,vUf*.045).g)' : 'vFio.y'},vFio.z*3.),al=fio.r*cob;if(al<vFio.x||al<.04)discard;
        {float k=min(1.,vFio.x/max(cob,.05)),sec=smoothstep(.62,.95,fio.g*.7+vFio.w*.5);vec3 cf=mix(uRaiz,mix(uPonta,uSeco,sec),smoothstep(0.,.85,k))*(.72+.56*fio.g);
        ${chao ? `vec2 ux=vUf/${q.esc.toFixed(2)};vec3 cc=texture(tCh,vec3(ux/5.2,3.)).rgb,c2=texture(tCh,vec3(ux/2.5,4.)).rgb;cc=mix(c2*c2,cc*cc,clamp(vMa,0.,1.))*.92;cf=mix(cf*.55,cc*(.50+1.20*k)*(.74+.52*fio.g),.84);cf=mix(vec3(dot(cf,vec3(.3,.6,.1))),cf,.82)*vec3(.90,1.05,1.04);` : ''}diffuseColor.rgb=mix(cf,${chao ? 'cc' : 'cf'},(1.-vFio.z)*.6);}`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);{float lx=dFdx(fio.r),ly=dFdy(fio.r);normal=normalize(normal-vec3(lx,ly,0.)*.9);}vec3 geometryNormal=normal;')
        .replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace('#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )', '#if 0'))
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS>0
        reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*(.05*vFio.x);
        #endif
        reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;reflectedLight.indirectDiffuse*=mix(.45,1.1,vFio.x);`);
    };
    m.customProgramCacheKey = () => 'pelo' + k; if (city.compart) city.compart.add(m); return mats[k] = m;
  }
  /* trechos em uso: malha, centro e raio, para ligar só o que está perto */
  let l = [], corte = 1, ativos = 0;
  /* p: pontos [x,y,z]; n: normais; f: [altura do fio em metros, quanto cobre (0 a 1), manchas de cor (0 a 1)] por ponto; id: triângulos; mato: 1 = nasce em cima da foto de mato, 0 = da foto de folhas secas */
  function trecho(world, tipo, p, n, f, id, chao, mato) {
    if (!id.length) return null; const ge = new T.InstancedBufferGeometry(), v = p.length / 3, a = new Float32Array(v * 4); for (let i = 0; i < v; i++) { a[i * 4] = f[i * 3]; a[i * 4 + 1] = f[i * 3 + 1]; a[i * 4 + 2] = f[i * 3 + 2]; a[i * 4 + 3] = mato ? mato[i] : 1; }
    ge.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); ge.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); ge.setAttribute('aFio', new T.BufferAttribute(a, 4)); ge.setIndex(v > 65535 ? new T.BufferAttribute(new Uint32Array(id), 1) : new T.BufferAttribute(new Uint16Array(id), 1)); ge.instanceCount = 8; ge._maxInstanceCount = 64; /* sem atributo por cópia, o three não sabe o limite */ ge.computeBoundingSphere(); ge.boundingSphere.radius += .5;
    const m = new T.Mesh(ge, material(tipo, chao)); m.layers.set(CAMADA); m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; m.visible = false; world.add(m); l.push({ m, c: ge.boundingSphere.center, r: ge.boundingSphere.radius }); return m;
  }
  /* malha em quadrados sobre uma face plana. fun(u, v): [altura, cobertura, mancha] a u metros ao longo do primeiro eixo e v do segundo; quadrado sem nada não entra */
  function plano(world, tipo, o, A, B, N, la, lb, passo, fun) {
    const na = Math.max(1, Math.round(la / passo)), nb = Math.max(1, Math.round(lb / passo)), p = [], n = [], f = [], id = [], idx = new Int32Array((na + 1) * (nb + 1)).fill(-1), F = []; for (let i = 0; i <= na; i++) for (let k = 0; k <= nb; k++) F.push(fun(i / na * la, k / nb * lb));
    const pt = (i, k) => { const q = i * (nb + 1) + k; if (idx[q] < 0) { idx[q] = p.length / 3; const a = i / na * la, b = k / nb * lb; for (const e of [0, 1, 2]) { p.push(o[e] + A[e] * a + B[e] * b); n.push(N[e]); } f.push(...F[q]); } return idx[q]; };
    /* sentido dos triângulos: a face olha para N */ const cz = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], dir = cz[0] * N[0] + cz[1] * N[1] + cz[2] * N[2] > 0;
    for (let i = 0; i < na; i++) for (let k = 0; k < nb; k++) { const w = nb + 1, q = i * w + k; if (Math.max(F[q][1], F[q + 1][1], F[q + w][1], F[q + w + 1][1]) < .05) continue; const a = pt(i, k), b = pt(i + 1, k), c = pt(i, k + 1), d = pt(i + 1, k + 1); dir ? id.push(a, b, c, b, d, c) : id.push(a, c, b, b, c, d); }
    return trecho(world, tipo, p, n, f, id);
  }
  const liso = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  /* o que cada fase pediu em L.pelos:
     beira: musgo nos dois cantos de um telhado velho, ao longo da mureta { x, y, z0, z1, w }
     parede: mancha de musgo numa parede { e: lado (1 = parede à direita), x, y, z, a: altura, c: comprimento }
     gramado: campo de esporte { x, y, z0, z1, w } */
  function monta(L, world) {
    for (const q of L.pelos || []) {
      if (q.k === 'beira') for (const e of [-1, 1]) { const la = q.z0 - q.z1 - .3, lb = .85, s = q.x + e * 91; plano(world, 'musgo', [q.x + e * (q.w / 2 - .3), q.y, q.z0 - .15], [0, 0, -1], [-e, 0, 0], [0, 1, 0], la, lb, city.leve ? .34 : .26, (a, b) => { const z = q.z0 - a, v = ruido(s + b * 1.1, z * .33) * .62 + ruido(s * 2 + b * 3.1, z * 1.25) * .38, d = liso(.40, .72, v - b * .42) * liso(0, .5, Math.min(a, la - a)); return [.020 + .034 * v, d, ruido(s, z * .8)]; }); }
      else if (q.k === 'parede') { const s = q.z * 1.7 + q.x; plano(world, 'musgo', [q.x, q.y - q.a / 2, q.z - q.c / 2], [0, 0, 1], [0, 1, 0], [-q.e, 0, 0], q.c, q.a, .2, (a, b) => { const u = a / q.c * 2 - 1, v = b / q.a * 2 - 1, r = Math.hypot(u, v * (v < 0 ? .8 : 1.15)), t = ruido(s + a * 2.6, b * 2.6 + s); return [.022 + .035 * t, liso(1, 0, r + (t - .5) * .9), t]; }); }
      else if (q.k === 'gramado') for (let z = q.z0; z > q.z1 + 1; z -= 18) { const la = Math.min(18, z - q.z1); plano(world, 'gramado', [q.x - q.w / 2, q.y, z], [0, 0, -1], [1, 0, 0], [0, 1, 0], la, q.w, 1, (a, b) => { const zz = z - a, t = ruido(b * .6, zz * .6), faixa = Math.floor((q.z0 - zz) / 5) % 2 ? 1 : 0; return [.030 + .012 * t, 1, faixa * .30 + t * .35]; }); }
    }
  }
  function limpa() { l = []; ativos = 0; }
  /* a cada quadro: liga o que está perto e à vista, com as camadas que cabem no momento */
  function atualiza(cam) {
    const n = Math.round((this.forca ?? g.nivel()) * corte), low = city.leve, longe = low ? 20 : 34; uLonge.value = longe; ativos = 0; if (n >= 3) uN.value = n;
    for (const q of l) { const v = n >= 3 && Math.hypot(q.c.x - cam.x, q.c.y - cam.y, q.c.z - cam.z) < q.r + longe; q.m.visible = v; if (v) { q.m.geometry.instanceCount = n; ativos++; } }
  }
  /* média de um punhado de quadros (ms). Se o jogo não segura 60, tira camadas; se tirar não adiantar (tela de 30 quadros, economia de bateria), devolve e não mexe mais. Devolve true quando mexeu */
  let prova = null, ruim = 0, trava = false; function mede(ms) {
    if (prova) { const p = prova; prova = null; if (ms > p.ms * .94) { corte = p.corte; trava = true; } return true; } if (!ativos || trava || !corte) return false; if (ms < 19) { ruim = 0; return false; } if (++ruim < 2) return false;
    ruim = 0; prova = { ms, corte }; corte = corte > .7 ? .6 : corte > .4 ? .38 : 0; return true;
  }
  return { trecho, plano, monta, limpa, atualiza, mede, ruido, get trechos() { return l; }, get ativos() { return ativos; }, get corte() { return corte; }, set corte(v) { corte = v; trava = false; prova = null; }, get camadas() { return uN.value; }, TIPOS };
};
