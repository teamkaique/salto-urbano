/* LUZ NOVA (teste): luz indireta calculada uma vez, quando a fase é montada, e guardada em três texturas 3D pequenas. Vale para o motor de hoje (B) e para o novo (C): a conta é a mesma.
   Por que na abertura, e não num arquivo: a cidade de fundo é sorteada a cada partida, a dificuldade muda o tamanho dos vãos e a sorte troca pedaços do mapa. Um arquivo só serviria para uma dessas combinações.
   Como é feita:
   1. as malhas paradas da fase viram cubinhos (0,5 m perto do caminho, 2 m na cidade), cada um com a cor média do material;
   2. de cada ponto de uma grade (2 m perto, 6 m longe) saem raios. O que chega ao céu conta como céu; o que bate numa parede ou num piso que está no sol volta com a cor dele;
   3. cada ponto guarda o resultado para as seis direções (cima, baixo e os quatro lados): em vermelho, verde e azul a luz que rebateu, em transparência a parte do céu que se vê;
   4. uma terceira textura diz quanto de sólido há em volta de cada lugar: canto fechado escurece e junta sujeira, quina viva fica gasta.
   No desenho são três leituras no lugar das quatro que o reflexo do céu gastava, mais uma do canto. */
window.MotorLuz = (() => {
  const FINO = { h: .5, x0: -14, x1: 14, sobe: 13, desce: 7 }, LONGE = { h: 2, x0: -78, x1: 78, y0: -61, y1: 59 }, PASSO = 2, PASSOL = 6, NR = 96, ESC = .6; /* ESC: teto da luz rebatida guardada */
  let T, U, tP, tC, tO, medida = null, city = null; const eu = o => { o.clone = () => o; return o; }; /* o Three copia os valores de cada material; estes são um só para todos */
  const vazio = () => new Uint8Array(4 * 6);
  function tex3(dado, x, y, z, formato) { const D = T.Data3DTexture || T.DataTexture3D, t = eu(new D(dado, x, y, z)); t.format = formato; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping; t.unpackAlignment = 1; t.generateMipmaps = false; t.needsUpdate = true; return t; }
  function enche(t, dado, x, y, z) { t.dispose(); t.image = { data: dado, width: x, height: y, depth: z }; t.needsUpdate = true; }

  /* ================= desenho ================= */
  const FUNC = `
uniform highp sampler3D lzP,lzC,lzO;uniform vec3 lzP0,lzPi,lzC0,lzCi,lzO0,lzOi,lzHor,lzZen,lzGlw,lzSol,lzCor;uniform vec4 lzN;
/* seis direções empilhadas na altura da textura: lê as três que olham para o lado da superfície */
vec4 lzLe(highp sampler3D t,vec3 u,float ny,vec3 n){/* direção que quase não conta não é lida: parede e piso retos ficam com uma leitura, e o relevo com duas */ vec3 w=max(n*n-.07,0.),f=step(n,vec3(0.));w/=w.x+w.y+w.z;float y=clamp(u.y*ny,.5,ny-.5),k=1./(6.*ny);vec4 s=vec4(0.);
  if(w.x>0.)s+=w.x*texture(t,vec3(u.x,(y+ny*f.x)*k,u.z));if(w.y>0.)s+=w.y*texture(t,vec3(u.x,(y+ny*(2.+f.y))*k,u.z));if(w.z>0.)s+=w.z*texture(t,vec3(u.x,(y+ny*(4.+f.z))*k,u.z));return s;}
float lzDentro(vec3 u,vec3 b){vec3 d=min(u,1.-u)/b;return clamp(min(d.x,min(d.y,d.z)),0.,1.);}
/* p: lugar, g: para onde a face aponta, n: para onde se quer a luz. rgb: luz que rebateu, a: quanto do céu se vê */
vec4 lzTudo(vec3 p,vec3 g,vec3 n){vec4 r=vec4(vec3(.05,.047,.042),(.5+.5*n.y)*(.40+.60*smoothstep(-62.,-8.,p.y)));vec3 u=(p+g*.9-lzP0)*lzPi;float k=lzN.y*lzDentro(u,lzPi*2.);
  if(k<1.&&lzN.y>.5){vec3 v=(p+g*2.6-lzC0)*lzCi;float q=lzDentro(v,lzCi*8.);if(q>0.){vec4 c=lzLe(lzC,v,lzN.w,n);c.rgb*=c.rgb*${ESC};r=mix(r,c,q);}}
  if(k>0.){vec4 c=lzLe(lzP,u,lzN.z,n);c.rgb*=c.rgb*${ESC};r=mix(r,c,k);}return r;}
vec3 lzCeu(float y){return mix(lzHor,lzZen,.36)*(1.-.12*lzN.x)+vec3(.10,.10,.11)*(1.-lzN.x);}
vec3 lzLuz(vec3 p,vec3 g,vec3 n,float canto){vec4 q=lzTudo(p,g,n);q.rgb=mix(vec3(dot(q.rgb,vec3(.3333))),q.rgb,.84);float cheio=max(.5+.5*n.y,.06),v=min(1.,q.a/cheio),s=max(dot(n,lzSol)*.5+.5,0.);vec3 ce=lzCeu(n.y);
  /* céu que se vê, clarão em volta do sol, luz do sol que rebateu e o céu que já bateu em alguma parede */
  return 3.1416*(ce*q.a*1.34+lzGlw*s*s*.24*v+q.rgb*lzCor*1.12+ce*max(cheio-q.a,0.)*.30+mix(lzHor,lzZen,.2)*.075+vec3(.05,.045,.04)*lzN.x)*canto;}
vec3 lzReflexo(vec3 env,vec3 p,vec3 g,vec3 r,float canto){vec4 q=lzTudo(p,g,r);float v=clamp(q.a/max(.5+.5*r.y,.14),0.,1.);v*=v;return mix(q.rgb*lzCor+lzCeu(0.)*.07,env,v)*canto;}
`;
  const novo = () => !!T.NOVO, GN = () => novo() ? 'geometryNormal/**/' : 'geometry.normal', GG = () => novo() ? 'nonPerturbedNormal' : 'geometryNormal', GV = () => novo() ? 'geometryViewDir' : 'geometry.viewDir';
  function troca(t, de, para, onde) { const m = de instanceof RegExp ? de.test(t) : t.includes(de); if (!m) { console.error('[troca] não encaixou: luz nova: ' + onde); return t; } return t.replace(de, typeof para === 'function' ? para : () => para); }
  function visual(T_, SC, low) {
    T = T_; tP = tex3(vazio(), 1, 6, 1, T.RGBAFormat); tC = tex3(vazio(), 1, 6, 1, T.RGBAFormat); tO = tex3(new Uint8Array(4), 1, 1, 1, T.RedFormat); const V = () => eu(new T.Vector3()), C = () => eu(new T.Color());
    U = { lzP: { value: tP }, lzC: { value: tC }, lzO: { value: tO }, lzP0: { value: V() }, lzPi: { value: V() }, lzC0: { value: V() }, lzCi: { value: V() }, lzO0: { value: V() }, lzOi: { value: V() }, lzHor: { value: C() }, lzZen: { value: C() }, lzGlw: { value: C() }, lzSol: { value: V() }, lzCor: { value: C() }, lzN: { value: eu(new T.Vector4(0, 0, 1, 1)) } };
    for (const k of ['physical', 'standard']) Object.assign(T.ShaderLib[k].uniforms, U);
    SC.lights_physical_pars_fragment += FUNC;
    /* antes da conta da luz: lugar no mundo, canto, sujeira e desgaste */
    SC.lights_physical_fragment = `vec3 lzW=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz,lzG=normalize((vec4(${GG()},0.)*viewMatrix).xyz);float lzK=1.;
if(lzN.y>.5){vec3 q=(lzW+lzG*.22-lzO0)*lzOi;float d=lzDentro(q,lzOi*1.5);if(d>0.){float oc=texture(lzO,q).r;lzK=1.-.78*d*smoothstep(.36,.86,oc);
#ifdef MUNDO
if(oc>.30||oc<.27){float a1=texture2D(tRu,vec2(lzW.x+lzW.z*.7,lzW.y+lzW.z*.4)*.37).r,a2=texture2D(tRu,vec2(lzW.z-lzW.y,lzW.x+lzW.y*.6)*1.31+.3).g;
  /* pó e água parada no canto; quina viva com a tinta comida. Vidro não entra */
  float su=d*smoothstep(.42,.78,oc+(a1-.5)*.30),ga=d*smoothstep(.27,.13,oc)*smoothstep(.05,.10,oc)*smoothstep(.50,.62,a1*.55+a2*.45);
  #ifdef FACHADA
  su*=1.-vidro;ga=0.;
  #endif
  diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.50,.44),su*.75);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+vec3(.050,.046,.040),ga*.65);roughnessFactor=mix(roughnessFactor,min(1.,roughnessFactor+.18),max(su,ga));}
#endif
}}
` + SC.lights_physical_fragment;
    /* o sol também entra menos no fundo do canto */ SC.lights_fragment_end += '\nreflectedLight.directDiffuse*=mix(1.,lzK,.30);\n';
    const N = `normalize((vec4(${GN()},0.)*viewMatrix).xyz)`, L = `lzLuz(lzW,lzG,${N},lzK)`;
    if (novo()) {
      SC.lights_fragment_maps = troca(SC.lights_fragment_maps, /#ifdef SEM_REFLEXO\s*ceuL = luzAmb[^\n]*\n#else\s*ceuL = [^\n]*\n#endif/, `ceuL = ${L};`, 'luz indireta');
      SC.lights_fragment_maps = troca(SC.lights_fragment_maps, /iblRadiance \+= (getIBLRadiance\([^;]*\)) \* \( 1\. - fosco \);/, (_, a) => `iblRadiance += lzReflexo( ${a}, lzW, lzG, normalize((vec4(reflect(-${GV()},${GN()}),0.)*viewMatrix).xyz), lzK ) * ( 1. - fosco );`, 'reflexo que respeita as paredes');
    } else {
      SC.lights_fragment_maps = troca(SC.lights_fragment_maps, /#ifdef SEM_REFLEXO\s*iblIrradiance \+= luzAmb[^\n]*\n\s*#else\s*iblIrradiance \+= [^\n]*\n\s*#endif/, `iblIrradiance += ${L};`, 'luz indireta');
      SC.lights_fragment_maps = troca(SC.lights_fragment_maps, /radiance \+= (getLightProbeIndirectRadiance\([^;]*\)) \* \( 1\. - fosco \);/, (_, a) => `radiance += lzReflexo( ${a}, lzW, lzG, normalize((vec4(reflect(-${GV()},${GN()}),0.)*viewMatrix).xyz), lzK ) * ( 1. - fosco );`, 'reflexo que respeita as paredes');
    }
  }
  /* chamado para cada material que conhece o lugar no mundo: marca, e na fachada do celular liga o relevo do reboco, que estava desligado */
  function material(chave, f) {
    f = '#define MUNDO\n' + (/^fach/.test(chave) ? '#define FACHADA\n' : '') + f;
    if (/^fachL\w*d$/.test(chave)) f = troca(f, 'diffuseColor.rgb*=mix(vec3(1.),clamp(cD/uMe,0.,1.9),par);', 'nD=texture2D(tDN,uD);diffuseColor.rgb*=mix(vec3(1.),clamp(cD/uMe,0.,1.9),par);', 'relevo do reboco'); return f;
  }

  /* ================= conta ================= */
  const medias = new WeakMap();
  /* cor média de cada imagem: a placa reduz todas de uma vez para um ponto cada, e o jogo lê uma tira só */
  function mediaCores(renderer, mats) {
    const l = [...new Set(mats.map(m => m.map).filter(t => t && !medias.has(t)))]; if (!l.length) return; const N = l.length, alvo = new T.WebGLRenderTarget(N, 1, { depthBuffer: false }), cena = new T.Scene(), cam = new T.OrthographicCamera(0, N, 1, 0, -1, 1), g = new T.PlaneGeometry(1, 1), soltar = [];
    l.forEach((t, i) => { const m = new T.ShaderMaterial({ uniforms: { t: { value: t } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D t;void main(){vec3 s=vec3(0.);for(int y=0;y<8;y++)for(int x=0;x<8;x++)s+=textureLod(t,(vec2(float(x),float(y))+.5)/8.,5.).rgb;gl_FragColor=vec4(${novo() && t.encoding === T.sRGBEncoding ? 'pow(s/64.,vec3(.4545))' : 's/64.'},1.);}` }), o = new T.Mesh(g, m); o.position.set(i + .5, .5, 0); o.frustumCulled = false; cena.add(o); soltar.push(m); });
    const a = renderer.getRenderTarget(), sm = renderer.shadowMap.autoUpdate, px = new Uint8Array(N * 4); renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(alvo); renderer.render(cena, cam); renderer.readRenderTargetPixels(alvo, 0, 0, N, 1, px); renderer.setRenderTarget(a); renderer.shadowMap.autoUpdate = sm;
    l.forEach((t, i) => { const srgb = t.encoding === T.sRGBEncoding, f = v => srgb ? Math.pow(v / 255, 2.2) : v / 255; medias.set(t, [f(px[i * 4]), f(px[i * 4 + 1]), f(px[i * 4 + 2])]); }); soltar.forEach(m => m.dispose()); g.dispose(); alvo.dispose();
  }
  const grade = (h, x0, x1, y0, y1, z0, z1) => { const nx = Math.ceil((x1 - x0) / h), ny = Math.ceil((y1 - y0) / h), nz = Math.ceil((z1 - z0) / h), n = nx * ny * nz; return { h, x0, y0, z0, nx, ny, nz, n, cheio: new Uint8Array(n), casca: new Uint8Array(n), cor: new Uint8Array(n * 3), sol: new Uint8Array(n) }; };
  /* caixa: quanto de cada cubinho ela ocupa (a borda conta em parte, para o canto não depender de onde a grade caiu). sl: rampa */
  function caixa(G, b) {
    const { h, nx, ny } = G, i0 = Math.max(0, Math.floor((b.minx - G.x0) / h)), i1 = Math.min(nx - 1, Math.floor((b.maxx - G.x0) / h)), k0 = Math.max(0, Math.floor((b.minz - G.z0) / h)), k1 = Math.min(G.nz - 1, Math.floor((b.maxz - G.z0) / h)), fr = (a, c, o, i) => Math.max(0, Math.min(c, o + (i + 1) * h) - Math.max(a, o + i * h)) / h;
    for (let k = k0; k <= k1; k++) { const fz = fr(b.minz, b.maxz, G.z0, k); if (fz <= 0) continue; let topo = b.maxy; if (b.sl && b.sl.ax === 'z') { const u = Math.max(0, Math.min(1, (G.z0 + (k + .5) * h - b.minz) / (b.maxz - b.minz))); topo = b.sl.a + (b.sl.b - b.sl.a) * u; } const j0 = Math.max(0, Math.floor((b.miny - G.y0) / h)), j1 = Math.min(ny - 1, Math.floor((topo - G.y0) / h)); for (let j = j0; j <= j1; j++) { const fy = fr(b.miny, topo, G.y0, j) * fz; if (fy <= 0) continue; let q = (k * ny + j) * nx + i0; for (let i = i0; i <= i1; i++, q++) { const v = 255 * fy * fr(b.minx, b.maxx, G.x0, i) | 0; if (v > G.cheio[q]) G.cheio[q] = v; } } }
  }
  /* malha: cada triângulo pinta os cubinhos por onde passa, olhado pelo lado em que ele é maior */
  function malha(G, o, minimo) {
    const g = o.geometry, P = g.attributes.position; if (!P) return; const p = P.array, ix = g.index ? g.index.array : null, n = ix ? ix.length : P.count, me = o.matrixWorld.elements, c = g.attributes.color, ca = o.material.vertexColors && c ? c.array : null, m = o.material, md = m.map && medias.get(m.map) || [1, 1, 1], b0 = [m.color.r * md[0], m.color.g * md[1], m.color.b * md[2]], { h, nx, ny, nz } = G, D = [nx, ny, nz], O = [G.x0, G.y0, G.z0], S = [1, nx, nx * ny], a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let t = 0; t < n; t += 3) {
      let fora = false; const v0 = ix ? ix[t] : t; for (let k = 0; k < 3; k++) { const v = (ix ? ix[t + k] : t + k) * 3, x = p[v], y = p[v + 1], z = p[v + 2], q = a[k]; q[0] = (me[0] * x + me[4] * y + me[8] * z + me[12] - O[0]) / h; q[1] = (me[1] * x + me[5] * y + me[9] * z + me[13] - O[1]) / h; q[2] = (me[2] * x + me[6] * y + me[10] * z + me[14] - O[2]) / h; }
      for (let e = 0; e < 3 && !fora; e++) if (a[0][e] < 0 && a[1][e] < 0 && a[2][e] < 0 || a[0][e] > D[e] && a[1][e] > D[e] && a[2][e] > D[e]) fora = true; if (fora) continue;
      const ux = a[1][0] - a[0][0], uy = a[1][1] - a[0][1], uz = a[1][2] - a[0][2], wx = a[2][0] - a[0][0], wy = a[2][1] - a[0][1], wz = a[2][2] - a[0][2], N = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], A = [Math.abs(N[0]), Math.abs(N[1]), Math.abs(N[2])], ar = Math.hypot(...N) / 2; if (ar < minimo) continue;
      const e = A[0] > A[1] ? A[0] > A[2] ? 0 : 2 : A[1] > A[2] ? 1 : 2, s = (e + 1) % 3, r = (e + 2) % 3, R = ca ? ca[v0 * 3] * b0[0] : b0[0], Gv = ca ? ca[v0 * 3 + 1] * b0[1] : b0[1], B = ca ? ca[v0 * 3 + 2] * b0[2] : b0[2], cr = Math.min(255, R * 255) | 0, cg = Math.min(255, Gv * 255) | 0, cb = Math.min(255, B * 255) | 0;
      const pinta = (i, j, w) => { const f = Math.floor(w); if (f < 0 || f >= D[e]) return; const q = f * S[e] + i * S[s] + j * S[r]; G.casca[q] = 1; G.cor[q * 3] = cr; G.cor[q * 3 + 1] = cg; G.cor[q * 3 + 2] = cb; };
      const nW = Math.sign(N[e]) * .02, s0 = Math.max(0, Math.floor(Math.min(a[0][s], a[1][s], a[2][s]))), s1 = Math.min(D[s] - 1, Math.floor(Math.max(a[0][s], a[1][s], a[2][s]))), r0_ = Math.max(0, Math.floor(Math.min(a[0][r], a[1][r], a[2][r]))), r1_ = Math.min(D[r] - 1, Math.floor(Math.max(a[0][r], a[1][r], a[2][r]))), inv = 1 / N[e]; let achou = false;
      for (let i = s0; i <= s1; i++) for (let j = r0_; j <= r1_; j++) { const X = i + .5, Y = j + .5, f = (q, w) => (a[w][s] - a[q][s]) * (Y - a[q][r]) - (a[w][r] - a[q][r]) * (X - a[q][s]), k0 = f(1, 2) * inv, k1 = f(2, 0) * inv, k2 = 1 - k0 - k1; if (k0 < -.001 || k1 < -.001 || k2 < -.001) continue; achou = true; pinta(i, j, k0 * a[0][e] + k1 * a[1][e] + k2 * a[2][e] - nW); }
      if (!achou) { const i = Math.floor((a[0][s] + a[1][s] + a[2][s]) / 3), j = Math.floor((a[0][r] + a[1][r] + a[2][r]) / 3); if (i >= 0 && j >= 0 && i < D[s] && j < D[r]) pinta(i, j, (a[0][e] + a[1][e] + a[2][e]) / 3 - nW); }
    }
  }
  /* raio pelos cubinhos. Devolve o cubinho em que bateu, ou -1; deixa em H o eixo da face, o cubinho livre de antes e onde saiu */
  const H = { eixo: 0, antes: 0, x: 0, y: 0, z: 0 };
  function raio(G, X, Y, Z, dx, dy, dz) {
    const { h, nx, ny, nz, bate } = G; let x = (X - G.x0) / h, y = (Y - G.y0) / h, z = (Z - G.z0) / h, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) { H.x = X; H.y = Y; H.z = Z; return -1; }
    const si = dx > 0 ? 1 : -1, sj = dy > 0 ? 1 : -1, sk = dz > 0 ? 1 : -1, ax = Math.abs(1 / (dx || 1e-9)), ay = Math.abs(1 / (dy || 1e-9)), az = Math.abs(1 / (dz || 1e-9)), nxy = nx * ny; let tx = (dx > 0 ? i + 1 - x : x - i) * ax, ty = (dy > 0 ? j + 1 - y : y - j) * ay, tz = (dz > 0 ? k + 1 - z : z - k) * az, q = k * nxy + j * nx + i, t = 0;
    for (;;) { const a = q; let e; if (tx < ty) { if (tx < tz) { t = tx; tx += ax; i += si; q += si; e = 0; } else { t = tz; tz += az; k += sk; q += sk * nxy; e = 2; } } else if (ty < tz) { t = ty; ty += ay; j += sj; q += sj * nx; e = 1; } else { t = tz; tz += az; k += sk; q += sk * nxy; e = 2; }
      if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) { t += .01; H.x = X + dx * t * h; H.y = Y + dy * t * h; H.z = Z + dz * t * h; return -1; } if (bate[q]) { H.eixo = e; H.antes = a; return q; } }
  }
  const centro = (G, q) => { const nxy = G.nx * G.ny, k = q / nxy | 0, r = q - k * nxy, j = r / G.nx | 0; return [G.x0 + (r - j * G.nx + .5) * G.h, G.y0 + (j + .5) * G.h, G.z0 + (k + .5) * G.h]; };
  const DIR = (() => { const d = new Float32Array(NR * 3), g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < NR; i++) { const y = 1 - (i + .5) / NR * 2, r = Math.sqrt(1 - y * y), a = i * g + .3; d[i * 3] = Math.cos(a) * r; d[i * 3 + 1] = y; d[i * 3 + 2] = Math.sin(a) * r; } return d; })(), PES = [0, 1, 2].flatMap(e => [1, -1].map(s => { let t = 0; const w = new Float32Array(NR); for (let i = 0; i < NR; i++) { w[i] = Math.max(0, DIR[i * 3 + e] * s); t += w[i]; } return w.map(v => v / t); }));
  function fase(o) {
    const t0 = performance.now(), { renderer, L, world } = o; city = o.city; const R = L.roofs; if (!R.length) { U.lzN.value.y = 0; return; } let ya = 1e9, yb = -1e9, za = 1e9, zb = -1e9; for (const r of R) { ya = Math.min(ya, r.y); yb = Math.max(yb, r.y); za = Math.min(za, r.z1); zb = Math.max(zb, r.z0); }
    const F = grade(FINO.h, FINO.x0, FINO.x1, ya - FINO.desce, yb + FINO.sobe, za - 12, zb + 8), G = grade(LONGE.h, LONGE.x0, LONGE.x1, LONGE.y0, LONGE.y1, za - 150, zb + 76);
    /* o que é parado: as malhas que a cidade juntou. Peças que se mexem, água, vidro solto e folha ficam de fora */
    world.updateMatrixWorld(true); const fixas = world.children.filter(m => m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && m.visible && m.material && m.material.isMeshStandardMaterial && !m.material.transparent && !m.material.alphaTest && m.material !== city.M.mar); mediaCores(renderer, fixas.map(m => m.material)); const t1 = performance.now();
    for (const m of fixas) { malha(F, m, .015); malha(G, m, .10); } const t2 = performance.now(), sobre = p => R.some(r => p[0] < r.x + r.w / 2 - .5 && p[1] > r.x - r.w / 2 + .5 && p[2] < r.z0 - .5 && p[3] > r.z1 + .5);
    for (const b of L.boxes) if (b.type !== 'agua') { caixa(F, b); caixa(G, b); } for (const p of city.predios()) if (!sobre(p)) { const b = { minx: p[0], maxx: p[1], miny: -60, maxy: p[4], minz: p[2], maxz: p[3] }; caixa(F, b); caixa(G, b); }
    for (const g of [F, G]) { const b = g.bate = new Uint8Array(g.n); for (let i = 0; i < g.n; i++) b[i] = g.casca[i] || g.cheio[i] > 127 ? 1 : 0; } const t3 = performance.now();
    /* cubinho sem cor própria (miolo de caixa): cor de cimento */ const l = city.lightDir, lx = l.x, ly = l.y, lz = l.z, chao = [.075, .070, .062];
    const noSol = (g, q) => { if (!g.sol[q]) { const [x, y, z] = centro(g, q); let r = raio(g, x + lx * g.h * .6, y + ly * g.h * .6, z + lz * g.h * .6, lx, ly, lz); if (r < 0 && g === F) r = raio(G, H.x + lx * 2, H.y + ly * 2, H.z + lz * 2, lx, ly, lz); g.sol[q] = r < 0 ? 1 : 2; } return g.sol[q] === 1; };
    const ac = new Float32Array(4 * 6), vL = new Float32Array(NR * 4); let raios = 0;
    function sonda(X, Y, Z, perto) { let dentro = 0; for (let i = 0; i < NR; i++) { const dx = DIR[i * 3], dy = DIR[i * 3 + 1], dz = DIR[i * 3 + 2], w = i * 4; raios++; let g = perto ? F : G, q = raio(g, X, Y, Z, dx, dy, dz); if (q < 0 && perto) { g = G; q = raio(G, H.x, H.y, H.z, dx, dy, dz); } vL[w] = vL[w + 1] = vL[w + 2] = vL[w + 3] = 0;
        if (q < 0) { if (dy > 0) vL[w + 3] = 1; else for (let c = 0; c < 3; c++) vL[w + c] = chao[c]; continue; } const e = H.eixo, a = H.antes, s = e === 0 ? dx : e === 1 ? dy : dz, nl = Math.max(0, (e === 0 ? lx : e === 1 ? ly : lz) * (s > 0 ? -1 : 1)); if (g.cheio[q] > 200 && !g.casca[q]) dentro++; let k = .028; if (nl > 0 && noSol(g, a)) k += nl; k *= 1.18; const c = g.casca[q]; vL[w] = (c ? g.cor[q * 3] / 255 : .22) * k; vL[w + 1] = (c ? g.cor[q * 3 + 1] / 255 : .20) * k; vL[w + 2] = (c ? g.cor[q * 3 + 2] / 255 : .18) * k; }
      ac.fill(0); for (let d = 0; d < 6; d++) { const p = PES[d]; let a = 0, b = 0, c = 0, e = 0; for (let i = 0; i < NR; i++) { const v = p[i]; if (v) { a += v * vL[i * 4]; b += v * vL[i * 4 + 1]; c += v * vL[i * 4 + 2]; e += v * vL[i * 4 + 3]; } } ac[d * 4] = a; ac[d * 4 + 1] = b; ac[d * 4 + 2] = c; ac[d * 4 + 3] = e; } return dentro; }
    /* grade de pontos: só perto de alguma superfície e do lado de fora dela; o ar em volta recebe a média dos vizinhos */
    function sondas(g, passo, perto) { const f = passo / g.h, nx = Math.ceil(g.nx / f), ny = Math.ceil(g.ny / f), nz = Math.ceil(g.nz / f), n = nx * ny * nz, d = new Float32Array(n * 24), tem = new Uint8Array(n); let feitas = 0; const nxy = g.nx * g.ny;
      for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const ci = (i + .5) * f | 0, cj = (j + .5) * f | 0, ck = (k + .5) * f | 0; let vizinho = false, livre = -1; const al = perto ? 4 : 2; for (let c = -al; c <= al && !vizinho; c += perto ? 2 : 1) for (let b = -al; b <= al && !vizinho; b += perto ? 2 : 1) for (let a = -al; a <= al; a += perto ? 2 : 1) { const x = ci + a, y = cj + b, z = ck + c; if (x >= 0 && y >= 0 && z >= 0 && x < g.nx && y < g.ny && z < g.nz && g.bate[z * nxy + y * g.nx + x]) { vizinho = true; break; } } if (!vizinho) continue;
          /* se o ponto caiu dentro de uma parede, procura o vão mais perto */ for (const [a, b, c] of [[0, 0, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 2, 0], [0, -1, 0]]) { const x = ci + a, y = cj + b, z = ck + c; if (x < 0 || y < 0 || z < 0 || x >= g.nx || y >= g.ny || z >= g.nz) continue; const q = z * nxy + y * g.nx + x; if (!g.bate[q] && g.cheio[q] < 90) { livre = q; break; } } if (livre < 0) continue; const [X, Y, Z] = centro(g, livre); if (sonda(X, Y, Z, perto) > NR * .45) continue; feitas++; const q = (k * ny + j) * nx + i; tem[q] = 1; d.set(ac, q * 24); }
      for (let v = 0; v < 6; v++) { const t2 = tem.slice(); let falta = 0; for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) { if (tem[q]) continue; let s = 0; for (const [a, p] of [[-1, i > 0], [1, i < nx - 1], [-nx, j > 0], [nx, j < ny - 1], [-nx * ny, k > 0], [nx * ny, k < nz - 1]]) if (p && tem[q + a]) { for (let c = 0; c < 24; c++) d[q * 24 + c] += d[(q + a) * 24 + c]; s++; } if (s) { for (let c = 0; c < 24; c++) d[q * 24 + c] /= s; t2[q] = 1; } else falta++; } tem.set(t2); if (!falta) break; }
      const b = new Uint8Array(n * 24); for (let k = 0; k < nz; k++) for (let e = 0; e < 6; e++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = ((k * ny + j) * nx + i), s = ((k * ny * 6 + e * ny + j) * nx + i) * 4, z = tem[q]; for (let c = 0; c < 3; c++) b[s + c] = z ? Math.min(255, Math.sqrt(d[q * 24 + e * 4 + c] / ESC) * 255) : 50; b[s + 3] = z ? d[q * 24 + e * 4 + 3] * 255 : [128, 128, 255, 0, 128, 128][e]; } return { b, nx, ny, nz, feitas, t: passo }; }
    const A = sondas(F, PASSO, true), t4 = performance.now(), B = sondas(G, PASSOL, false), t5 = performance.now();
    /* cantos: o sólido borrado em um metro */
    let a = new Float32Array(F.cheio), b2 = new Float32Array(F.n); for (const s of [1, F.nx, F.nx * F.ny]) { for (let q = 0; q < F.n; q++) b2[q] = (a[q < s ? q : q - s] + 2 * a[q] + a[q + s < F.n ? q + s : q]) * .25; [a, b2] = [b2, a]; } const oc = Uint8Array.from(a), t6 = performance.now();
    enche(tP, A.b, A.nx, A.ny * 6, A.nz); enche(tC, B.b, B.nx, B.ny * 6, B.nz); enche(tO, oc, F.nx, F.ny, F.nz); const pos = (p, i, g, n) => { U[p].value.set(g.x0, g.y0, g.z0); U[i].value.set(1 / (n.nx * n.t), 1 / (n.ny * n.t), 1 / (n.nz * n.t)); }; pos('lzP0', 'lzPi', F, A); pos('lzC0', 'lzCi', G, B); pos('lzO0', 'lzOi', F, { nx: F.nx, ny: F.ny, nz: F.nz, t: F.h }); U.lzN.value.set(0, 1, A.ny, B.ny);
    { const v = city.vis.G.uVao; Object.defineProperty(v, 'value', { configurable: true, get: () => 0, set() {} }); } /* o escurecido fixo da rua dá lugar ao calculado */
    const cena = o.scene, antes = cena.onBeforeRender; if (!cena.userData.luzNova) { cena.userData.luzNova = true; cena.onBeforeRender = function (...x) { segue(); return antes.apply(this, x); }; } segue();
    medida = { total: Math.round(performance.now() - t0), cores: Math.round(t1 - t0), malhas: Math.round(t2 - t1), caixas: Math.round(t3 - t2), perto: Math.round(t4 - t3), longe: Math.round(t5 - t4), cantos: Math.round(t6 - t5), sondas: [A.feitas, B.feitas], raios, bytes: A.b.length + B.b.length + oc.length, tam: [[A.nx, A.ny, A.nz], [B.nx, B.ny, B.nz], [F.nx, F.ny, F.nz]] }; return medida;
  }
  /* a cada quadro: a cor do céu e a força do sol acompanham a hora e a tempestade, sem refazer a conta */
  function segue() { const u = city.U, s = city.sun; const te = 1 + .5 * u.tm.value; /* céu fechado espalha mais luz do que a cor dele sugere */ U.lzHor.value.copy(u.hor.value).multiplyScalar(te); U.lzZen.value.copy(u.zen.value).multiplyScalar(te); U.lzGlw.value.copy(u.glow.value); U.lzSol.value.copy(u.sd.value); U.lzCor.value.copy(s.color).multiplyScalar(s.intensity); U.lzN.value.x = u.nt.value; }
  return { visual, material, fase, get medida() { return medida; }, get U() { return U; } };
})();
