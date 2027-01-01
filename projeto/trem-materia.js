/* Trem Fora de Controle: os materiais da fase. Tudo o que é chapa, vidro, tinta e fachada aqui sabe onde está na rua: o teto do trem reflete os prédios
   que passam, o sol só entra pelas frestas entre eles (faixas de luz que varrem os vagões a 40 m/s) e o vão entre dois trens é escuro.
   As texturas são desenhadas na hora, em três camadas: cor, e outra com relevo (r), aspereza (g) e luz própria (b). Nada é baixado.
   A opacidade do material diz a velocidade da peça para o borrão de movimento: 1 parado em relação ao trem, .5 no ritmo do cenário, .05 na contramão. */
window.TremMateria = function (T, city, low) {
  const im = window.Fotos ? Fotos.im : {}, vis = city.vis, SC = T.ShaderChunk, C = h => new T.Color(h).convertSRGBToLinear();
  const vazia = (() => { const t = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, T.RGBAFormat); t.needsUpdate = true; return t; })();
  /* uS: quanto o mundo já andou (dentro da volta de uPer metros); tRua: altura dos prédios de cada lado, a cada 4 m; uCid, uTun, uPon: quanto se está na cidade, no túnel, na ponte */
  const HL = window.Trem.TUNEL.luz.toFixed(1), KL = '104.';
  const U = { uS: { value: 0 }, uPer: { value: 240 }, tRua: { value: vazia }, uCid: { value: 1 }, uTun: { value: 0 }, uPon: { value: 0 }, uSolD: { value: new T.Vector3(.6, .35, -.72) }, uTp: { value: 0 }, uLuzC: { value: new T.Color(1, .72, .42) }, uCeuC: { value: new T.Color(.42, .55, .78) }, tRui: vis.G.tRu };
  const CAB = `varying vec3 vWP,vWN;varying vec2 vU;uniform sampler2D tRua,tRui;uniform float uS,uPer,uCid,uTun,uPon,uTp;uniform vec3 uSolD,uLuzC,uCeuC,uHor,uZen,uGlo;uniform float uDia;
    float hs1(float n){return fract(sin(n*12.9898)*43758.5453);}float hs2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float altR(float lado,float s){vec2 h=texture2D(tRua,vec2(s/uPer,.5)).rg;return (lado<0.?h.r:h.g)*128.;}
    /* sol entre os prédios: segue a linha até a fachada do lado do sol e vê se passa por cima dela */
    float solRua(vec3 p){float k=1.;if(uCid>.01){float t=(sign(uSolD.x)*16.4-p.x)/uSolD.x;if(t>.4){vec3 q=p+uSolD*t;float h=altR(uSolD.x,uS-q.z);k=mix(1.,smoothstep(-1.2,1.2,q.y-h),uCid);}}return k*(1.-uTun);}
    /* o que o metal reflete: prédios dos dois lados, com janelas acesas; no túnel, as luminárias do teto; na ponte, a treliça */
    vec3 ruaR(vec3 p,vec3 r,float ro,vec3 rad){
      if(uCid>.01){float ax=max(abs(r.x),.02),t=(16.4-sign(r.x)*p.x)/ax;vec3 q=p+r*t;float s=uS-q.z,h=altR(r.x,s),b=.5+ro*t*.55,k=(1.-smoothstep(h-b,h+b,q.y))*smoothstep(330.,150.,t);
        float jan=smoothstep(.35,.65,fract(q.y/3.5))*step(.62,hs2(floor(vec2(s/3.2,q.y/3.5))))*(1.-smoothstep(.12,.45,ro))*step(4.,q.y);
        float lado=r.x*uSolD.x<0.?1.:.0;vec3 par=mix(vec3(.12,.135,.165),vec3(.55,.40,.27),lado*smoothstep(12.,34.,q.y));par*=.65+.7*hs1(floor(s/20.)+sign(r.x)*7.);
        par+=vec3(1.5,.86,.40)*(jan*.55+smoothstep(4.6,3.2,q.y)*.5*(1.-ro));rad=mix(rad,par,k*uCid);}
      if(uTun>.01){float t=(${HL}-p.y)/max(r.y,.03);vec3 q=p+r*t;float s=uS-q.z,l=abs(fract(s/10.)-.5)*10.,w=.5+ro*t*.6;float lz=exp(-l*l/(w*w))*exp(-pow((abs(q.x)-5.)/(1.2+ro*t*.5),2.))*step(.02,r.y);rad=mix(rad,vec3(.012,.014,.017)+vec3(2.6,1.9,1.1)*lz*min(1.,1.4/w),uTun);}
      return rad;}
    /* no túnel, as luminárias do teto passam por cima: cada uma acende e apaga o que está embaixo */
    vec3 lampT(vec3 p,vec3 n){vec3 l=vec3(0.);float s=uS-p.z,k=floor(s/10.);for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec3 d=vec3(i==0?-5.:5.,${HL},uS-(k+(j==0?.5:(fract(s/10.)>.5?1.5:-.5)))*10.)-p;float r=dot(d,d);l+=max(0.,dot(n,d)/sqrt(r)*.85+.15)/(r+1.5)*(.5+1.1*exp(-d.z*d.z*.16));}return l*vec3(1.,.78,.52)*${KL};}
    float vaoT(vec3 p){float d=smoothstep(11.2,10.,abs(p.x));return mix(1.,mix(.16,1.,smoothstep(.1,3.7,p.y)),d);}
    vec3 cor2(sampler2D t,vec2 u){vec3 c=texture2D(t,u).rgb;return c*c*(c*.305306+.682171)+c*.012523;}
    vec3 dobra(vec3 N,vec2 uv,vec2 g){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec2 a=dFdx(uv),b=dFdy(uv);vec3 p1=cross(dy,N),p2=cross(N,dx),t=p1*a.x+p2*b.x,bt=p1*a.y+p2*b.y;float q=max(dot(t,t),dot(bt,bt));q=q>0.?inversesqrt(q):0.;return normalize(N-(t*g.x+bt*g.y)*q);}\n`;
  const LUZ = SC.lights_fragment_begin.replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );', 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight ); directLight.color*=solRua(vWP);');
  if (LUZ === SC.lights_fragment_begin) console.warn('trem: sol entre prédios indisponível');
  /* no celular o céu e as paredes da rua entram por conta, sem ler o reflexo assado: são duas leituras caras a menos em cada ponto da tela. As cores vêm do mesmo céu */
  Object.assign(U, { uHor: city.U.hor, uZen: city.U.zen, uGlo: city.U.glow, uDia: { value: 1 } });
  const CONTA = `#if defined( RE_IndirectSpecular )
    {vec3 nA=inverseTransformDirection(geometry.normal,viewMatrix),lad=mix(vec3(.10),mix(vec3(.22,.155,.105),vec3(.085,.10,.13),nA.x*.5+.5),uCid),cu=mix(uHor,uZen,.55)*mix(1.,.5,uCid)+lad*.5*uCid,am=nA.y>0.?mix(lad,cu,nA.y*nA.y*.5+nA.y*.5):mix(lad,vec3(.15,.125,.11),-nA.y);iblIrradiance+=am*uDia*PI*ENVI;
    vec3 rA=inverseTransformDirection(normalize(mix(reflect(-geometry.viewDir,geometry.normal),geometry.normal,material.specularRoughness*material.specularRoughness)),viewMatrix);float sA=max(dot(rA,uSolD),0.),rg=material.specularRoughness;
    radiance+=(rA.y>0.?mix(uHor,uZen,sqrt(rA.y))+uGlo*(pow(sA,mix(48.,5.,rg))*mix(.5,.2,rg)):vec3(.15,.125,.11)*uDia)*ENVI;}
    #endif`;
  const MAPA = (low ? CONTA : SC.lights_fragment_maps) + `
    #if defined( RE_IndirectSpecular )
    {vec3 rW=inverseTransformDirection(reflect(-geometry.viewDir,geometry.normal),viewMatrix);radiance=ruaR(vWP,rW,material.specularRoughness,radiance);float va=vaoT(vWP)*ao;irradiance*=mix(2.4,.5,uTun)*va;iblIrradiance*=mix(1.,.5,uTun)*va;radiance*=mix(va,1.,.25);if(uTun>.01)irradiance+=lampT(vWP,inverseTransformDirection(geometry.normal,viewMatrix))*uTun*mix(1.,va,.6);}
    #endif`;
  const feitos = {};
  /* corpo: o GLSL que preenche cor, ro (aspereza), me (metal), ao, em (luz própria) e inc (inclinação da superfície em uv) */
  function mat(nome, corpo, o = {}) {
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, vertexColors: !!o.vc, side: o.dois ? T.DoubleSide : T.FrontSide, envMapIntensity: o.env ?? 1, opacity: o.vel ?? 1, polygonOffset: !!o.puxa, polygonOffsetFactor: o.puxa || 0 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U, o.un || {}); s.vertexShader = 'varying vec3 vWP,vWN;varying vec2 vU;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvU=uv;\n#ifdef USE_INSTANCING\nvWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\nvWN=normalize(mat3(modelMatrix)*objectNormal);');
      s.fragmentShader = s.fragmentShader.replace('void main() {', CAB + (o.cab || '') + 'void main() {')
        .replace('#include <color_fragment>', '').replace('#include <map_fragment>', `vec3 tinta=${o.vc ? 'vColor' : 'vec3(1.)'},cor=vec3(.5),em=vec3(0.);float ro=.6,me=0.,ao=1.;vec2 inc=vec2(0.);{${corpo}}diffuseColor.rgb=cor;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ro,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me;').replace('#include <normal_fragment_maps>', o.liso ? '' : 'normal=dobra(normal,vU,inc);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=em;').replace('#include <lights_fragment_begin>', o.sol ? LUZ.replace('*=solRua(vWP)', `*=solRua(vWP)*${o.sol.toFixed(2)}`) : LUZ).replace('#include <lights_fragment_maps>', MAPA.replace(/ENVI/g, (o.env ?? 1).toFixed(2))); };
    m.customProgramCacheKey = () => 'trem_' + nome; m.userData.trem = nome; feitos[nome] = [corpo, o]; return m;
  }
  /* o mesmo material em outra velocidade (para o borrão) */
  const variantes = new Map(); const vel = (m, v) => { const n = m.userData && m.userData.trem; if (!n) return m; const k = n + v; if (!variantes.has(k)) { const [c, o] = feitos[n], q = mat(n, c, { ...o, vel: v }); feitos[n] = [c, o]; variantes.set(k, q); } return variantes.get(k); };

  /* ---------- folhas de desenho ---------- */
  /* a foto de ruído é colorida: aqui só interessa o claro e escuro, senão vira confete */
  let rc; const cinza = () => { const n = im['tx_ruido.png']; if (!n) return null; if (rc) return rc; rc = document.createElement('canvas'); rc.width = rc.height = 512; const x = rc.getContext('2d'); x.drawImage(n, 0, 0, 512, 512); const d = x.getImageData(0, 0, 512, 512), a = d.data; for (let i = 0; i < a.length; i += 4) { const v = Math.max(0, Math.min(255, (a[i] - 128) * 1.5 + 150)); a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; } x.putImageData(d, 0, 0); return rc; };
  let sr = 77; const R = (a = 0, b = 1) => { sr = (sr * 16807) % 2147483647; return a + sr / 2147483647 * (b - a); }, P = l => l[(R() * l.length) | 0];
  function folha(w, h, f, base = {}) { const s0 = sr; let outra = false; const [tc, tm] = Receita(T, 2, () => { const s1 = sr; sr = s0; /* o mesmo desenho sai igual quando é refeito */
    const cv = [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }), g = cv.map(c => c.getContext('2d')), cz = v => { v = Math.max(0, Math.min(255, v * 255 | 0)); return `rgb(${v},${v},${v})`; };
    g[0].fillStyle = base.cor || '#808080'; g[1].fillStyle = cz(base.alt ?? .5); g[2].fillStyle = cz(base.rug ?? .5); g[3].fillStyle = '#000'; for (const x of g) x.fillRect(0, 0, w, h);
    /* q: { c cor, a altura, r aspereza, e luz, al transparência } */
    const cada = (q, d) => { [[q.c, 0], [q.a != null ? cz(q.a) : null, 1], [q.r != null ? cz(q.r) : null, 2], [q.e != null ? cz(q.e) : null, 3]].forEach(([s, i]) => { if (s == null) return; const x = g[i]; x.globalAlpha = q.al ?? 1; x.fillStyle = x.strokeStyle = s; d(x, i); x.globalAlpha = 1; }); };
    const o = { w, h, g, cada, ret: (x, y, a, b, q) => cada(q, c => c.fillRect(x, y, a, b)), bola: (x, y, r, q) => cada(q, c => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }), risco: (x, y, X, Y, l, q) => cada(q, c => { c.lineWidth = l; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); }),
      redondo: (x, y, a, b, r, q) => cada(q, c => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + a, y, x + a, y + b, r); c.arcTo(x + a, y + b, x, y + b, r); c.arcTo(x, y + b, x, y, r); c.arcTo(x, y, x + a, y, r); c.fill(); }),
      texto: (t, x, y, s, q, f2 = 'Barlow Condensed, sans-serif', al = 'center') => cada(q, c => { c.font = `800 ${s}px ${f2}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); }),
      /* sujeira: a foto de ruído do jogo por cima, escurecendo a cor e mexendo na aspereza */
      suja(k, kr, esc = 1, ex = 1) { const n = cinza(); if (!n) return; for (const [i, op, a] of [[0, 'multiply', k], [2, 'overlay', kr]]) { const x = g[i]; x.save(); x.globalCompositeOperation = op; x.globalAlpha = a; x.scale(esc * ex, esc); for (let X = 0; X < w / esc / ex; X += n.width) for (let Y = 0; Y < h / esc; Y += n.height) x.drawImage(n, X, Y); x.restore(); } } };
    f(o); const px = g.map(x => x.getImageData(0, 0, w, h).data), sai = g[1].createImageData(w, h), d = sai.data; for (let i = 0; i < d.length; i += 4) { d[i] = px[1][i]; d[i + 1] = px[2][i]; d[i + 2] = px[3][i]; d[i + 3] = 255; } g[1].putImageData(sai, 0, 0); cv[2].width = cv[2].height = cv[3].width = cv[3].height = 0; if (outra) sr = s1; outra = true; return [cv[0], cv[1]]; });
    for (const t of [tc, tm]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = low ? 4 : 8; } return { c: { value: tc }, m: { value: tm } };
  }
  const LE = (n, uv, f) => `vec2 u_=${uv};vec3 m_=texture2D(t${n}M,u_).rgb;cor=cor2(t${n}C,u_);inc=vec2(texture2D(t${n}M,u_+vec2(e${n}.x,0.)).r-m_.r,texture2D(t${n}M,u_+vec2(0.,e${n}.y)).r-m_.r)*${f.toFixed(2)};ro=m_.g;`;
  const TX = (n, F, w, h) => ({ cab: `uniform sampler2D t${n}C,t${n}M;const vec2 e${n}=vec2(${(1.5 / w).toFixed(6)},${(1.5 / h).toFixed(6)});\n`, un: { [`t${n}C`]: F.c, [`t${n}M`]: F.m } });

  /* teto de inox do metrô: 3,2 m de largura (x) por 6,4 m de comprimento (y). Nervuras ao longo, emendas com parafusos, trilha gasta no meio e fuligem escorrida */
  const teto = folha(1024, 1024, o => {
    const { w, h } = o, M = w / 3.2, L = h / 6.4; for (let i = 0; i < 260; i++) o.ret(R(0, w), R(-200, h), R(1, 7), R(120, 700), { c: P(['#59616b', '#9aa3ad', '#6d6a66', '#828b95']), al: R(.05, .22), r: R(.2, .7) });
    for (let i = 0; i < 26; i++) { const x = R(0, w), y = R(0, h), r = R(20, 90); for (const [k, c] of [[0, 'rgba(38,36,36,'], [2, 'rgba(170,170,170,']]) { const G = o.g[k], d = G.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, c + R(.1, .35) + ')'); d.addColorStop(1, c + '0)'); G.fillStyle = d; G.fillRect(x - r, y - r, r * 2, r * 2); } }
    for (const m of [.34, .52, .70, .88, 1.06, 2.14, 2.32, 2.50, 2.68, 2.86]) { const x = m * M; o.ret(x - 11, 0, 5, h, { a: .62, c: '#5f6872', al: .8 }); o.ret(x - 6, 0, 12, h, { a: .92, c: '#b9c1c9', r: .22 }); o.ret(x + 6, 0, 5, h, { a: .6, c: '#363c44', al: .75 }); }
    for (const m of [1.24, 1.96]) o.ret(m * M - 2, 0, 4, h, { c: '#2c3137', a: .3 });
    for (const y0 of [0, 3.2]) { const y = y0 * L; o.ret(0, y, w, 5, { c: '#20242a', a: .15, r: .8 }); o.ret(0, y + 5, w, 26, { c: '#7d8690', a: .66, r: .42 }); for (let x = 14; x < w; x += 34) { o.bola(x + 1.5, y + 19.5, 5, { c: '#2a2e34' }); o.bola(x, y + 18, 4.2, { c: '#b8c0c8', a: .95 }); } for (let i = 0; i < 46; i++) o.ret(R(0, w), y + 28, R(2, 9), R(30, 200), { c: '#2b2a2a', al: R(.06, .28), r: .72 }); }
    o.redondo(1.3 * M, 1.1 * L, .6 * M, .95 * L, 10, { c: '#3a4048', a: .3 }); o.redondo(1.32 * M, 1.13 * L, .56 * M, .89 * L, 8, { c: '#8a939d', a: .72, r: .5 }); for (const [a, b] of [[1.36, 1.18], [1.84, 1.18], [1.36, 1.96], [1.84, 1.96]]) o.bola(a * M, b * L, 5, { c: '#41474f', a: .9 }); o.ret(1.5 * M, 1.5 * L, .2 * M, 8, { c: '#23272c', a: 1 });
    for (let i = 0; i < 90; i++) { const x = R(1.2, 2.0) * M, y = R(0, h); o.risco(x, y, x + R(-14, 14), y + R(10, 90), R(.6, 1.6), { c: P(['#c9d0d6', '#3c4249']), al: R(.2, .5), r: .25 }); } o.suja(.35, .8, 1, .45);
  }, { cor: '#79828c', alt: .5, rug: .36 });
  /* lateral do metrô: 22 m por 2,6 m. Portas duplas, janelas acesas com gente dentro, frisos, faixa laranja, sujeira embaixo */
  const lado = folha(2048, 256, o => {
    const { w, h } = o, X = w / 22, Y = h / 2.6, y = v => h - v * Y; for (let i = 0; i < 9; i++) o.ret(0, y(.12 + i * .085), w, 3, { c: i % 2 ? '#b9bfc4' : '#5e656c', a: i % 2 ? .8 : .3 }); for (let i = 0; i < 4; i++) o.ret(0, y(2.32 + i * .07), w, 3, { c: i % 2 ? '#aab1b7' : '#555c63', a: i % 2 ? .75 : .3 });
    o.ret(0, y(1.02), w, 13, { c: '#d9611c', r: .4 }); o.ret(0, y(.94), w, 4, { c: '#e9e4d8', r: .4 });
    const vidro = (x, a, b, c, lit) => { o.redondo(x, a, b, c, 7, { c: '#14181c', a: .2, r: .5 }); o.redondo(x + 4, a + 4, b - 8, c - 8, 5, { c: lit, a: .4, r: .08, e: .85 }); const G = o.g[0], d = G.createLinearGradient(0, a, 0, a + c); d.addColorStop(0, 'rgba(255,238,200,.55)'); d.addColorStop(.35, 'rgba(120,90,60,.25)'); d.addColorStop(1, 'rgba(20,20,26,.75)'); G.fillStyle = d; G.fillRect(x + 4, a + 4, b - 8, c - 8); for (let k = 0; k < b / 26; k++) if (R() < .62) { const px = x + 10 + R(0, b - 22), py = a + c * R(.42, .56), cc = P(['#1c1a20', '#2b2430', '#3b2a22', '#20303a']); o.bola(px, py, 6.2, { c: cc, e: .12 }); o.ret(px - 8, py + 5, 16, c - (py - a) - 9, { c: cc, e: .12 }); } o.risco(x + b * .3, a + 4, x + b * .3 - 14, a + c - 6, 7, { c: '#dfe8ee', al: .16 }); };
    const portas = [2.1, 7.7, 13.3, 18.9]; let ant = .5; for (const p of [...portas, 22.6]) { const a = ant + .15, b = p - .95; if (b - a > .8) { const n = b - a > 3 ? 2 : 1, l = (b - a - (n - 1) * .22) / n; for (let k = 0; k < n; k++) vidro((a + k * (l + .22)) * X, y(2.12), l * X, .95 * Y, P(['#ffe2b0', '#ffd9a0', '#fff0d2'])); } ant = p + .8; }
    for (const p of portas) { o.ret((p - .78) * X, y(2.25), 1.56 * X, 2.18 * Y, { c: '#24282d', a: .15 }); for (const s of [-1, 1]) { const x0 = (p + (s < 0 ? -.75 : .02)) * X; o.ret(x0, y(2.22), .73 * X, 2.13 * Y, { c: '#9aa2a9', a: .45, r: .3 }); o.redondo(x0 + .12 * X, y(2.05), .5 * X, .98 * Y, 6, { c: '#15191d', a: .2 }); o.redondo(x0 + .15 * X, y(2.02), .44 * X, .92 * Y, 5, { c: '#ffdca4', a: .35, r: .08, e: .8 }); } o.ret((p - .3) * X, y(2.36), .6 * X, 5, { c: '#ffb43a', e: 1 }); }
    o.ret(9.7 * X, y(2.34), 2.2 * X, .16 * Y, { c: '#0c0d0f', r: .2 }); o.texto('EXPRESSO 7', 10.8 * X, y(2.255), 14, { c: '#ffab2e', e: 1 }); o.texto('4071', 5.2 * X, y(.62), 22, { c: '#23272b' }); o.texto('4071', 16.4 * X, y(.62), 22, { c: '#23272b' });
    for (let i = 0; i < 170; i++) o.ret(R(0, w), y(R(.2, 1.1)), R(1, 5), R(20, 90), { c: '#241d18', al: R(.04, .2), r: .8 }); { const G = o.g[0], d = G.createLinearGradient(0, h, 0, h * .45); d.addColorStop(0, 'rgba(22,18,15,.72)'); d.addColorStop(1, 'rgba(22,18,15,0)'); G.fillStyle = d; G.fillRect(0, h * .45, w, h); } o.suja(.4, .6, 1);
  }, { cor: '#949ca3', alt: .5, rug: .3 });
  /* frente do trem de passageiros: para-brisa, faróis, letreiro, para-choque listrado. 3,1 por 3,1 m */
  const frente = folha(512, 512, o => {
    const k = 512 / 3.1, y = v => 512 - v * k; o.redondo(20, y(2.92), 472, 1.2 * k, 40, { c: '#15181b', a: .4, r: .35 }); for (const [a, b] of [[.22, 1.0], [1.88, 1.0]]) { o.redondo(a * k, y(2.55), b * k, .82 * k, 16, { c: '#2a3a44', a: .3, r: .06, e: .10 }); o.risco((a + .75) * k, y(2.5), (a + .35) * k, y(1.8), 16, { c: '#a9c0cc', al: .22 }); o.risco((a + .5) * k, y(1.75), (a + .72) * k, y(2.45), 3, { c: '#050607' }); }
    o.redondo(1.28 * k, y(2.55), .54 * k, 1.9 * k, 8, { c: '#8a9198', a: .4 }); o.redondo(1.35 * k, y(2.45), .4 * k, .7 * k, 8, { c: '#26343d', r: .08, e: .1 }); o.ret(.75 * k, y(2.88), 1.6 * k, .22 * k, { c: '#0a0b0c', r: .2 }); o.texto('EXPRESSO', 1.55 * k, y(2.77), 32, { c: '#ffb236', e: 1 });
    for (const x of [.45, 2.65]) { o.redondo((x - .26) * k, y(1.42), .52 * k, .3 * k, 14, { c: '#1a1d20', a: .3 }); o.bola((x - .11) * k, y(1.27), 17, { c: '#fffbe8', e: 1 }); o.bola((x + .13) * k, y(1.27), 13, { c: '#ff3a22', e: .7 }); } o.ret(0, y(.98), 512, 24, { c: '#d9611c' }); for (let i = -1; i < 14; i++) o.cada({ c: i % 2 ? '#15171a' : '#e3a91f', r: .5 }, g => { g.beginPath(); g.moveTo(i * 44, 512); g.lineTo(i * 44 + 44, 512); g.lineTo(i * 44 + 84, y(.36)); g.lineTo(i * 44 + 40, y(.36)); g.fill(); }); o.ret(0, y(.36), 512, 5, { c: '#0d0e10', a: .2 }); o.suja(.5, .5);
  }, { cor: '#a2a9af', alt: .5, rug: .35 });
  /* chapa ondulada de carga (contêiner e vagão fechado): 6 m por 2,6 m, em cinza claro para receber a tinta. Ferrugem, riscos, emendas e pichação */
  const carga = folha(1024, 512, o => {
    const { w, h } = o; for (let x = 0; x < w; x += 42.6667) { const G = o.g[1], d = G.createLinearGradient(x, 0, x + 42.67, 0); d.addColorStop(0, '#404040'); d.addColorStop(.18, '#404040'); d.addColorStop(.34, '#d0d0d0'); d.addColorStop(.68, '#d0d0d0'); d.addColorStop(.84, '#404040'); d.addColorStop(1, '#404040'); G.fillStyle = d; G.fillRect(x, 0, 42.7, h); o.ret(x, 0, 9, h, { c: '#8a8a8a', al: .55 }); }
    for (const y of [0, h - 26]) { o.ret(0, y, w, 26, { c: '#b4b4b4', a: .85 }); o.ret(0, y ? y - 4 : 26, w, 4, { c: '#4a4a4a', a: .2 }); }
    for (let i = 0; i < 80; i++) { const x = R(0, w), y = R() < .6 ? R(h * .6, h) : R(0, h), s = R(2, 12); o.cada({ c: P(['#6b3a20', '#7d4727', '#52301e']), r: .9, al: R(.35, .85) }, g => { g.beginPath(); for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k * .7) * s * R(.4, 1), y + Math.sin(k * .7) * s * R(.4, 1)); g.fill(); }); o.ret(x - 2, y, R(2, 6), R(20, 110), { c: '#6e3f25', al: R(.12, .4), r: .85 }); }
    o.texto('LGU 4417 2', 170, 92, 40, { c: '#f2f0ea', al: .9 }); o.texto('45G1', 170, 128, 24, { c: '#f2f0ea', al: .85 }); for (let i = 0; i < 6; i++) o.risco(R(560, 900), R(220, 420), R(560, 940), R(200, 440), R(8, 20), { c: P(['#e8e8e8', '#4a90c0', '#d05a8a', '#222']), al: .5 }); o.suja(.5, .7, 1);
  }, { cor: '#d6d6d6', alt: .5, rug: .52 });
  /* tampo de vagão de carga: chapas soldadas, remendos, ferrugem e passadiço antiderrapante no meio. 3 m por 6 m, para receber tinta */
  const tampo = folha(1024, 1024, o => {
    const { w, h } = o, M = w / 3; for (let i = 0; i < 8; i++) { const y = i * h / 8; o.ret(0, y, w, 10, { c: '#9c9c9c', a: .85 }); o.ret(0, y + 10, w, 4, { c: '#4c4c4c', a: .2 }); for (let x = 12; x < w; x += 30) o.bola(x, y + 5, 3.4, { c: '#d6d6d6', a: 1 }); }
    for (let i = 0; i < 9; i++) { const x = R(0, w - 160), y = R(0, h - 160); o.ret(x, y, R(60, 200), R(60, 170), { c: P(['#b4b4b4', '#8c8c8c', '#a2a2a2']), a: R(.5, .62), al: .8, r: R(.35, .7) }); }
    for (let i = 0; i < 150; i++) { const x = R(0, w), y = R(0, h), s = R(3, 17); o.cada({ c: P(['#6b3a20', '#804a29', '#4e2e1d']), r: .92, al: R(.25, .8) }, g => { g.beginPath(); for (let k = 0; k < 10; k++) g.lineTo(x + Math.cos(k * .63) * s * R(.35, 1), y + Math.sin(k * .63) * s * R(.35, 1.3)); g.fill(); }); } for (let i = 0; i < 120; i++) o.ret(R(0, w), R(0, h), R(1, 5), R(40, 260), { c: P(['#3a2c22', '#cfcfcf', '#4a4038']), al: R(.08, .3) });
    o.ret(1.12 * M, 0, .76 * M, h, { c: '#4a4d50', a: .66, r: .6 }); for (let y = 0; y < h; y += 16) for (let x = 0; x < 12; x++) { const q = (x + (y / 16 | 0)) % 2 ? .6 : -.6; o.risco(1.15 * M + x * 21, y + 3, 1.15 * M + x * 21 + 12, y + 8 + q * 5, 3, { c: '#7c8185', a: 1 }); } for (const x of [1.12, 1.86]) o.ret(x * M, 0, 7, h, { c: '#c99a1e', r: .5, al: .8 }); o.suja(.6, .8, 1);
  }, { cor: '#c2c2c2', alt: .5, rug: .5 });
  /* anúncios e letreiros da rua: 4 painéis largos (em cima) e 6 letreiros em pé (embaixo). Marcas inventadas do jogo */
  const placas = (() => { const t = Receita(T, 1, () => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), F = (t, x, y, s, k, f = 'Bungee, Impact, sans-serif') => { g.fillStyle = k; g.font = `900 ${s}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
    [['#0b4a6e', '#19b5d8', '#fff', 'VOE ALTO', 'Andorinha Linhas Aéreas'], ['#5a1408', '#ff7a1c', '#fff2d8', 'CAFÉ 24H', 'acorde a cidade'], ['#2a0f55', '#ff3f8e', '#fff', 'RÁDIO 98', 'a voz dos telhados'], ['#06281f', '#1fd59a', '#fff', 'PULSO', 'tênis para quem não para']].forEach(([a, b, t, l1, l2], i) => { const x = i % 2 * 512, y = (i >> 1) * 256, d = g.createLinearGradient(x, y, x + 512, y + 256); d.addColorStop(0, a); d.addColorStop(1, b); g.save(); g.beginPath(); g.rect(x, y, 512, 256); g.clip(); g.fillStyle = d; g.fillRect(x, y, 512, 256); g.globalAlpha = .25; g.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + 260 + k * 50, y); g.lineTo(x + 290 + k * 50, y); g.lineTo(x + 130 + k * 50, y + 256); g.lineTo(x + 100 + k * 50, y + 256); g.fill(); } g.globalAlpha = 1; F(l1, x + 256, y + 106, 80, t); F(l2, x + 256, y + 192, 36, t, 'Barlow Condensed, sans-serif'); g.restore(); });
    ['HOTEL', 'BAR', 'CINE', 'SOM', 'FLORA', 'PIZZA'].forEach((q, i) => { const x = i * 170.6, k = ['#ff4a2c', '#ffd166', '#3ae0d2', '#ff6fa6', '#7df07a', '#ffa53a'][i]; g.fillStyle = '#0a0b0f'; g.fillRect(x, 512, 170.6, 512); g.strokeStyle = k; g.lineWidth = 8; g.strokeRect(x + 14, 526, 142, 484); const st = 440 / q.length; [...q].forEach((l, j) => F(l, x + 85, 548 + st * (j + .5), Math.min(96, st * .95), k)); });
    return c; }); t.anisotropy = 4; return { value: t }; })();

  const M = {};
  /* vU em metros nos tetos e laterais; cada material diz quantos metros tem a folha */
  M.trTeto = mat('teto', `${LE('Te', 'vU/vec2(3.2,6.4)', 2.4)}float g=texture2D(tRui,vU*vec2(.31,.043)+3.7).r;cor=mix(cor,vec3(dot(cor,vec3(.33))),.5)*mix(1.05,1.75,g)*tinta;ro=clamp(ro+.06+(g-.5)*.34,.22,.85);me=.42;`, { vc: 1, ...TX('Te', teto, 1024, 1024) });
  M.trLado = mat('lado', `${LE('La', 'vec2(vU.x/22.,vU.y/2.6)', 1.6)}float e=m_.b;me=.85*(1.-step(.05,e));float vz=hs1(floor(vU.x/1.63)+floor(vWP.x*.24)*13.);em=cor*e*mix(1.25,2.2,uTun)*mix(.10,1.,step(.52,vz));cor*=mix(tinta,vec3(.35),step(.05,e));`, { vc: 1, ...TX('La', lado, 2048, 256) });
  M.trFrente = mat('frente', `${LE('Fr', 'vU', 1.4)}float e=m_.b;me=.6*(1.-step(.05,e));em=cor*e*e*7.;`, TX('Fr', frente, 512, 512));
  M.trCarga = mat('carga', `${LE('Ca', 'vU/vec2(6.,2.6)', 2.6)}float fe=smoothstep(.10,.30,(cor.r-cor.b)/max(cor.r,.01));float g=texture2D(tRui,vU*.07+tinta.rg*7.).r;cor=mix(cor*tinta*(.85+.9*g),cor*vec3(.75,.7,.65),fe);ro=mix(ro*.85+.12*(g-.5),.9,fe);me=mix(.25,.1,fe);ao=mix(.75,1.,m_.r);`, { vc: 1, ...TX('Ca', carga, 1024, 512) });
  M.trTampo = mat('tampo', `${LE('Tp', 'vU/vec2(3.,6.)', 2.2)}float fe=smoothstep(.10,.30,(cor.r-cor.b)/max(cor.r,.01));float g=texture2D(tRui,vU*vec2(.13,.05)+tinta.gb*5.).r;cor=mix(cor*tinta*(.85+.9*g),cor*vec3(.8,.72,.66),fe);ro=clamp(mix(ro+(g-.5)*.4,.88,fe),.2,1.);me=mix(.55,.15,fe);`, { vc: 1, ...TX('Tp', tampo, 1024, 1024) });
  /* peças miúdas: a cor vem em cada ponto. Tinta, metal e borracha */
  const SUJO = 'float g=texture2D(tRui,vU*.21).r*.6+texture2D(tRui,vU*.83+.3).g*.4;';
  M.trPecaT = mat('pecaT', `${SUJO}cor=tinta*(.55+.85*g);ro=clamp(.42+(g-.5)*.7,.2,.95);me=.12;`, { vc: 1, liso: 1 });
  /* dentro do vagão: a luz do salão é própria, vem do teto e não depende do sol nem do túnel */
  M.trPecaI = mat('dentro', `${SUJO}cor=tinta*(.7+.5*g);ro=.5;me=0.;float al=clamp((vWP.y-1.1)/2.4,0.,1.);em=cor*vec3(1.,.88,.70)*(.20+.45*al)*(.75+.35*max(0.,abs(vWN.x)+max(vWN.y,0.)));`, { vc: 1, liso: 1 });
  /* janela vista de dentro: lá fora a rua e as luminárias do túnel passam de verdade, no ritmo do cenário */
  M.trJanV = mat('janv', `float s=uS-vWP.z,q=fract(vWP.z/1.72),mo=step(.05,q)*step(q,.95)*step(2.06,vWP.y)*step(vWP.y,3.06);float a=texture2D(tRui,vec2(s*.011,vWP.y*.16+sign(vWN.x)*.3)).r,b=texture2D(tRui,vec2(s*.047,vWP.y*.41)).g,l=abs(fract(s/10.)-.5)*10.,po=smoothstep(.16,.04,abs(fract(s/8.)-.5));
    vec3 ru=mix(vec3(.10,.13,.19),vec3(.95,.74,.48),smoothstep(.48,.70,a))*(.35+1.1*b)*(1.-.75*po),tu=vec3(.030,.028,.026)*(.6+b)+vec3(2.6,1.7,.9)*exp(-l*l*1.3)*smoothstep(2.3,3.,vWP.y);cor=mix(vec3(.20,.21,.22),vec3(.02),mo);em=mix(ru,tu,uTun)*mo*.85;ro=mix(.5,.12,mo);`, { liso: 1 });
  M.trPecaM = mat('pecaM', `${SUJO}cor=tinta*(.5+.9*g);ro=clamp(.34+(g-.5)*.8,.16,.9);me=.9;`, { vc: 1, liso: 1 });
  M.trPecaB = mat('pecaB', `${SUJO}cor=tinta*(.6+.7*g);ro=.82;me=0.;`, { vc: 1, liso: 1 });
  M.trLuzV = mat('luzV', 'cor=vec3(.02);ro=.4;em=tinta*6.;', { vc: 1, liso: 1 });
  M.trVidro = mat('vidro', 'cor=vec3(.30,.34,.38);ro=.07;me=1.;', { liso: 1 });
  M.trListra = mat('listra', `${SUJO}float l=step(.5,fract((vU.x+vU.y)*.9));cor=mix(vec3(.72,.42,.02),vec3(.018),l)*(.6+.7*g);ro=.5;me=.05;`, { liso: 1 });
  /* as miudezas todas num material só (cada material a mais é um desenho a mais por vagão e por quarteirão): o vermelho guarda o tipo, de 2 em 2. 0 tinta, 1 metal, 2 borracha, 3 luz, 4 listra */
  M.trPeca = mat('peca', `${SUJO}float tk=floor(tinta.r*.5+.01);vec3 tc=vec3(max(0.,tinta.r-tk*2.),tinta.gb);
    if(tk<.5){cor=tc*(.55+.85*g);ro=clamp(.42+(g-.5)*.7,.2,.95);me=.12;}else if(tk<1.5){cor=tc*(.5+.9*g);ro=clamp(.34+(g-.5)*.8,.16,.9);me=.9;}else if(tk<2.5){cor=tc*(.6+.7*g);ro=.82;}
    else if(tk<3.5){cor=vec3(.02);ro=.4;em=tc*6.;}else{float l=step(.5,fract((vU.x+vU.y)*.9));cor=mix(vec3(.72,.42,.02),vec3(.018),l)*(.6+.7*g);ro=.5;me=.05;}`, { vc: 1, liso: 1 });
  /* fachada: uma cor por prédio diz o tipo (r), a semente (g) e o tom (b). Janelas com vidro que espelha a rua, salas acesas e loja no térreo */
  M.trFach = mat('fach', `float tp=floor(tinta.r*8.+.5),sd=tinta.g*97.,tom=tinta.b;vec2 ce=tp<.5?vec2(1.7,3.6):tp<1.5?vec2(2.6,3.2):tp<2.5?vec2(3.4,3.5):vec2(2.1,3.7);vec4 ja=tp<.5?vec4(.04,.96,.10,.93):tp<1.5?vec4(.24,.76,.22,.80):tp<2.5?vec4(.10,.90,.24,.88):vec4(.26,.74,.16,.84);
    vec2 q=vec2(vU.x,vU.y-4.6)/ce,id=floor(q),f=q-id,d=max(fwidth(q),vec2(.004));vec2 a=smoothstep(ja.xz-d,ja.xz+d,f)*(1.-smoothstep(ja.yw-d,ja.yw+d,f));float jn=a.x*a.y,an=vU.y>4.6?1.:0.;
    float g=texture2D(tRui,vU*vec2(.05,.018)+sd).r,g2=texture2D(tRui,vU*.31+sd).g;vec3 pa=tp<.5?mix(vec3(.05,.06,.075),vec3(.13,.13,.14),tom):tp<1.5?mix(vec3(.27,.085,.045),vec3(.36,.18,.10),tom):tp<2.5?mix(vec3(.30,.28,.25),vec3(.44,.38,.31),tom):mix(vec3(.36,.29,.21),vec3(.46,.40,.33),tom);
    if(tp>.5&&tp<1.5){vec2 t=vU*vec2(4.,12.);t.x+=.5*step(1.,mod(t.y,2.));vec2 k=fract(t);float ju=step(.94,k.x)+step(.86,k.y);pa*=mix(1.,1.45,min(ju,1.)*(1.-smoothstep(.1,.5,d.y*12.)))*(.8+.4*hs2(floor(t)));}
    pa*=(.55+.75*g+.25*(g2-.5))*.82;pa*=1.-.45*smoothstep(ja.z,ja.z-.30,f.y)*step(ja.x,f.x)*step(f.x,ja.y)*g;
    float h=hs2(id+sd),ac=step(tp<.5?.74:.70,h)*an;float som=smoothstep(ja.w-.28,ja.w,f.y)*.75+smoothstep(ja.x+.14,ja.x,f.x)*.4;
    cor=mix(pa,vec3(.34,.38,.42),jn*(1.-ac));ro=mix(.82,.06,jn*(1.-ac));me=jn*(1.-ac);ao=1.-.6*jn*som;
    float cx=abs(f.x-.5);float mo=step(cx,.018+d.x*.3)*step(.5,tp);cor=mix(cor,vec3(.05),mo*jn);me*=1.-mo*jn;
    vec3 lz=mix(vec3(1.,.55,.22),vec3(1.,.82,.58),fract(h*17.));em=lz*jn*ac*(.35+1.1*fract(h*31.))*(1.-.6*som)*(.6+.6*smoothstep(.1,.9,f.y));
    if(an<.5){float lo=floor(vU.x/6.5),lx=fract(vU.x/6.5),h3=hs1(lo+sd*3.1);vec3 cl=.5+.5*cos(6.283*(h3+vec3(0.,.33,.67)));float vi=step(.05,lx)*step(lx,.95)*step(.45,vU.y)*step(vU.y,3.1),le=step(.05,lx)*step(lx,.95)*step(3.25,vU.y)*step(vU.y,4.25);float mv=texture2D(tRui,vec2(vU.x*.35+sd,vU.y*.2)).r;
      cor=mix(vec3(.10,.095,.09),cl*.25,le);ro=mix(.7,.12,vi);me=0.;ao=1.;float lt=step(.42,texture2D(tRui,vec2(vU.x*.9+h3*9.,vU.y*.16)).g)*step(.18,lx)*step(lx,.82)*step(3.5,vU.y)*step(vU.y,4.0);
      em=vi*mix(vec3(1.,.62,.30),vec3(1.,.88,.70),h3)*(.35+1.5*smoothstep(.35,.7,mv))*(.5+.5*step(.5,fract(lx*4.)+.42))+le*(cl*cl*.55+lt*vec3(2.2))*step(.25,h3);}
    `, { vc: 1, liso: 1 });
  M.trPlaca = mat('placa', 'vec3 c=cor2(tPl,vU);cor=c*.2;ro=.35;em=c*2.3;', { liso: 1, dois: 1, cab: 'uniform sampler2D tPl;\n', un: { tPl: placas } });
  /* chão: leito de brita com dormentes, laje de concreto, calçada e asfalto. x é a posição real; y corre com o mundo */
  M.trLeito = mat('leito', `float s=vU.y,x=vU.x;float br=texture2D(tRui,vec2(x,s)*.9).g*.6+texture2D(tRui,vec2(x,s)*2.3+.4).g*.4,ma=texture2D(tRui,vec2(x*.09,s*.025)).r;cor=mix(vec3(.085,.078,.070),vec3(.21,.19,.165),smoothstep(.25,.75,br))*(.55+.8*ma);
    float lx=abs(fract((x+2.1)/4.2)-.5)*4.2,dm=step(lx,1.28)*step(fract(s*1.55),.42)*step(abs(x),10.2);cor=mix(cor,vec3(.17,.16,.15)*(.6+.7*ma),dm*.85);cor*=1.-.55*smoothstep(.5,.0,abs(lx-.0))*ma;ro=.92;me=0.;ao=mix(.6,1.,br);`, { liso: 1 });
  M.trRua = mat('rua', `float x=abs(vU.x),s=vU.y;float g=texture2D(tRui,vec2(vU.x,s)*.12).r,g2=texture2D(tRui,vec2(vU.x,s)*.9).g;float ca=step(13.2,x);vec2 pd=fract(vec2(x,s)/.6);float ju=1.-step(.035,pd.x)*step(.035,pd.y);cor=mix(vec3(.050,.052,.056)*(.7+.6*g2),vec3(.30,.27,.24)*(.6+.6*g)*(1.-.5*ju),ca);ro=mix(.55+.3*g,.8,ca);me=0.;`, { liso: 1 });
  /* folhagem: cachos de folhas recortados no próprio desenho */
  const folhas = folha(256, 256, o => { for (let i = 0; i < 230; i++) { const a = R(0, 6.28), r = Math.sqrt(R()) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, s = R(5, 11), t = R(0, 6.28), v = R(.55, 1); o.cada({ c: `rgb(${255 * v | 0},${255 * v | 0},${255 * v | 0})`, e: 1 }, g => { g.save(); g.translate(x, y); g.rotate(t); g.beginPath(); g.ellipse(0, 0, s, s * .48, 0, 0, 7); g.fill(); g.restore(); }); } }, { cor: '#6a6a6a', alt: .5, rug: .8 });
  M.trFolhas = mat('folhas', 'vec3 m=texture2D(tFoM,vU).rgb;if(m.b<.42)discard;vec3 c=texture2D(tFoC,vU).rgb;cor=tinta*c*c*1.25;ro=.75;me=0.;em=cor*.10*uCeuC+cor*uLuzC*.55*solRua(vWP)*(1.-uTun);', { vc: 1, liso: 1, dois: 1, ...TX('Fo', folhas, 256, 256) });
  /* nomes de peça -> material e cor */
  const PAL = {}; for (const [n, m, c] of [['tPrata', 'M', '#b4bcc3'], ['tPrataE', 'M', '#868e96'], ['tAzul', 'T', '#1c4f98'], ['tVerm', 'T', '#a8281f'], ['tAmar', 'T', '#dd9c12'], ['tGraf', 'T', '#3a4047'], ['tEsc', 'B', '#17191c'], ['tRoda', 'M', '#6b7076'], ['tBorr', 'B', '#0c0d0e'], ['tInt', 'I', '#cfc6b4'], ['tBanco', 'I', '#284b7f'], ['tCabo', 'B', '#161616'], ['tFerr', 'T', '#5e3825'], ['tMarrom', 'T', '#7a3a26'], ['tVerde', 'T', '#2f6348'], ['tCinza', 'T', '#8b9298'], ['tPreto', 'T', '#1b1d20'], ['tBranco', 'T', '#dcdcd6'], ['tMad', 'B', '#8a6a48'], ['tPisoI', 'I', '#55585c'], ['tC1', 'T', '#a83c28'], ['tC2', 'T', '#22588f'], ['tC3', 'T', '#cf9420'], ['tC4', 'T', '#2f7a48'], ['tC5', 'T', '#7a7f86'], ['trConc', 'B', '#8d8a84'], ['trConcE', 'B', '#5f5d5a'], ['trAco', 'T', '#39424c'], ['trAcoV', 'T', '#2b4a66'], ['trTrilho', 'M', '#9a9da0'], ['trFio', 'B', '#141414'], ['trTronco', 'B', '#3d3025']]) PAL[n] = [M['trPeca' + m], C(c)];
  for (const [n, c, k] of [['tJan', '#ffd08a', .3], ['tLuz', '#fff1d0', 1.6], ['tLanterna', '#ff2412', 1], ['tTeto', '#ffeccc', .5], ['tAmbar', '#ffa21a', .9], ['trLamp', '#ffe2b0', 1.2], ['trSinalV', '#ff2a14', 1.1], ['trSinalG', '#25ff70', .7]]) PAL[n] = [M.trLuzV, C(c).multiplyScalar(k)];
  PAL.tVid = [M.trVidro, null]; PAL.tJanV = [M.trJanV, null];
  const cinz = new T.Color(1, 1, 1), TIPO = new Map([[M.trPecaT, 0], [M.trPecaM, 1], [M.trPecaB, 2], [M.trLuzV, 3], [M.trListra, 4]]), acha = (n, cor) => { const p = PAL[n], m = p ? p[0] : M[n], c = cor || p && p[1] || cinz, k = TIPO.get(m); if (k === undefined) return [m, c]; const q = c.clone(); q.r = Math.min(1.98, q.r) + k * 2; return [M.trPeca, q]; };
  /* veste: quem corre recebe a mesma luz do cenário (sol entre os prédios, luminárias do túnel) e um contorno de luz, só nesta fase */
  const vestidos = new Set();
  function veste(raiz) { raiz.traverse(o => { if (!o.isSkinnedMesh) return; const m = o.material; if (!m.isMeshStandardMaterial || vestidos.has(m)) return; vestidos.add(m); const f0 = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null, c0 = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null, e0 = m.envMapIntensity, n0 = m.normalScale && m.normalScale.x; m.userData.f0 = [f0, c0, e0, n0]; if (n0) m.normalScale.multiplyScalar(1.7); /* dobras da roupa mais fundas */
      m.onBeforeCompile = s => { if (f0) f0.call(m, s); Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vWP,vWN;varying vec2 vU;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvU=vec2(0.);vWN=vec3(0.,1.,0.);vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', CAB + 'void main() {\nfloat ao=1.;').replace('#include <lights_fragment_begin>', LUZ).replace('#include <lights_fragment_maps>', MAPA.replace('vaoT(vWP)', '1.').replace(/ENVI/g, '1.25')).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {vec3 nW=inverseTransformDirection(geometry.normal,viewMatrix),vW=inverseTransformDirection(geometry.viewDir,viewMatrix);float bo=pow(1.-clamp(dot(nW,vW),0.,1.),2.6);reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.8+.03)*bo*(uLuzC*1.5*smoothstep(-.2,.7,dot(nW,uSolD))+uCeuC*.8*smoothstep(-.1,.8,nW.y))*(1.6-1.1*uTun);
        /* luz de recorte vinda de trás e da esquerda: dá volume às costas, que é o que se vê a fase inteira */ float ch=pow(max(dot(nW,normalize(vec3(-.62,.5,.52))),0.),1.8);reflectedLight.indirectDiffuse+=diffuseColor.rgb*ch*mix(vec3(.85,.72,.58),vec3(.35,.28,.2),uTun);
        #ifdef USE_MAP
        float tr=texture2D(tRui,vUv*7.).g*.6+texture2D(tRui,vUv*23.).r*.4;reflectedLight.indirectDiffuse*=mix(.74,1.26,tr);
        #endif
        }`); };
      m.customProgramCacheKey = () => 'tremV' + (c0 ? c0.call(m) : ''); m.envMapIntensity = e0 * 1.25; m.needsUpdate = true; }); }
  function despe() { for (const m of vestidos) { const [f, c, e, n] = m.userData.f0; if (n) m.normalScale.multiplyScalar(1 / 1.7); if (f) m.onBeforeCompile = f; else delete m.onBeforeCompile; if (c) m.customProgramCacheKey = c; else delete m.customProgramCacheKey; m.envMapIntensity = e; m.needsUpdate = true; } vestidos.clear(); }
  return { veste, despe, PAL, acha, U, M, mat, vel, folha, R, C, CAB, LUZ, vazia };
};
