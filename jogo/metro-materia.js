/* Último Metrô: os materiais e as peças da fase. Tudo é desenhado aqui, em cinco folhas: leito, trem, peças, azulejo e pichação.
   As partes fechadas (túneis e estações) têm luz própria, feita por conta em cada ponto: as luminárias ficam de 8 em 8 metros, sempre no mesmo lugar,
   e cada uma ilumina parede, teto, trilho e trem que passa. É a conta que dá o ritmo da corrida, e sai mais barata que a sombra do sol, que ali não é calculada. */
window.MetroMateria = function (T, city) {
  if (city.metroMT) return city.metroMT;
  const vis = city.vis, M = city.M, PI = Math.PI, SC = T.ShaderChunk, C = h => new T.Color(h).convertSRGBToLinear();
  const real = !!vis && typeof document !== 'undefined', nomes = [];
  let sr = 41; const R = (a = 0, b = 1) => { sr = (sr * 16807) % 2147483647; return a + sr / 2147483647 * (b - a); }, P = l => l[(R() * l.length) | 0], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  /* uSec: começo, fim, tipo (0 túnel, 1 estação) e altura do chão das três partes fechadas mais próximas; uSecC: a cor da luz de cada uma */
  const U = { uSec: { value: [0, 1, 2].map(() => new T.Vector4(-1e6, -1e6, 0, 0)) }, uSecC: { value: [0, 1, 2].map(() => new T.Vector3(1, .82, .6)) }, uExT: { value: 1 }, uTt: { value: 0 }, uFuro: { value: new T.Vector4(0, 0, -1e6, 0) } };

  /* ---------- luz das partes fechadas ---------- */
  const CAB = `uniform vec4 uSec[3];uniform vec3 uSecC[3];uniform vec4 uFuro;uniform float uExT,uTt;float tuD=0.,tuT=0.,tuY=0.;vec3 tuC=vec3(0.);
    void secao(vec3 p){for(int i=0;i<3;i++){float d=smoothstep(-.4,3.,min(uSec[i].x-p.z,p.z-uSec[i].y));if(d>tuD){tuD=d;tuT=uSec[i].z;tuY=uSec[i].w;tuC=uSecC[i];}}}
    /* quem está apagada ou piscando é sempre a mesma: a conta sai do número da luminária */
    float acesa(float k){float a=mod(k,11.),b=mod(k,19.);return a>2.5&&a<3.5?.03:b>6.5&&b<7.5?.35+.65*step(.1,sin(uTt*31.)*sin(uTt*7.3+1.)):1.;}
    vec3 luzS(vec3 p,vec3 n,vec3 v,float ro,out vec3 sp){sp=vec3(0.);float so=0.,gl=max(ro*ro,.02),br=2./(gl*gl)-2.;br=min(br,220.);
      if(tuT<.5){float q=p.z*.125,k=floor(q+.5),dk=q>k?1.:-1.;for(int j=0;j<2;j++){float kk=j==0?k:k+dk,li=acesa(kk);for(int i=0;i<2;i++){vec3 l=vec3(i==0?-6.2:6.2,tuY+3.95,kk*8.)-p;l.z=sign(l.z)*max(0.,abs(l.z)-.8);float r2=dot(l,l),r=sqrt(r2);l/=max(r,.01);float a=max(0.,dot(n,l)*.86+.14)/(r2+.7)*li;so+=a;vec3 h=normalize(l+v);sp+=vec3(a*pow(max(dot(n,h),1e-3),br)*(br+8.)*.045);}}
        so*=17.;sp*=13.*tuC*uExT;}
      else{for(int i=0;i<3;i++){vec2 l=vec2((float(i)-1.)*9.2,tuY+7.2)-p.xy;float r=length(l);l/=max(r,.05);float a=max(0.,dot(n.xy,l)*.8+.2)/(r+.6);so+=a;vec3 h=normalize(vec3(l,0.)+vec3(v.xy,0.));sp+=vec3(a*pow(max(dot(n,h),1e-3),br)*(br+8.)*.02);}so*=1.05*(.82+.18*cos(p.z*1.2566));sp*=1.05*tuC*uExT;}
      /* claridade que entra pelo rombo do teto */ {vec3 d=(p-uFuro.xyz)*vec3(1.,.18,1.);so+=uFuro.w*exp(-dot(d,d)*.11)*(.25+.75*max(n.y,0.));}
      return so*tuC*uExT;}\n`;
  let LUZ = SC.lights_fragment_begin.replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );', 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight ); directLight.color*=1.-tuD; directLight.visible=directLight.visible&&tuD<.995;')
    .replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0'); /* as lâmpadas soltas da cidade não entram aqui: a luz da linha é a conta de cima, e é uma volta a menos em cada ponto da tela */
  if (LUZ === SC.lights_fragment_begin) console.warn('metrô: luz do túnel indisponível');
  LUZ += `\n{if(tuD>.002){vec3 nT=inverseTransformDirection(geometry.normal,viewMatrix),vT=inverseTransformDirection(geometry.viewDir,viewMatrix),spT;vec3 lt=luzS(vWP,nT,vT,material.specularRoughness,spT)*tuD;reflectedLight.directDiffuse+=lt*material.diffuseColor;reflectedLight.directSpecular+=min(spT*tuD*material.specularColor,vec3(6.));}
    /* de noite, ao ar livre, os pórticos da rede levam uma lâmpada cada um (de 26 em 26 metros) */
    if(uN>.02&&tuD<.98){vec3 nT=inverseTransformDirection(geometry.normal,viewMatrix);float q=vWP.z/26.,k=floor(q+.5);vec3 so=vec3(0.);for(int j=0;j<2;j++){vec3 l=vec3(0.,-53.3,(j==0?k:k+(q>k?1.:-1.))*26.)-vWP;float r2=dot(l,l);so+=vec3(1.,.74,.46)*max(0.,dot(nT,l)/sqrt(r2)*.8+.2)/(r2*.12+3.);}reflectedLight.directDiffuse+=so*uN*(1.-tuD)*1.5*material.diffuseColor;}}`;
  const MAPA = SC.lights_fragment_maps + `
    #if defined( RE_IndirectDiffuse )
    {vec3 amT=tuC*uExT*mix(.30,.62,step(.5,tuT));irradiance*=1.-tuD;iblIrradiance=mix(iblIrradiance,amT*3.14159,tuD);}
    #endif
    #if defined( RE_IndirectSpecular )
    radiance=mix(radiance,tuC*uExT*mix(.05,.40,step(.5,tuT)),tuD);
    #endif`;
  /* dentro do túnel a distância some numa névoa morna, e não no breu: o que vem de frente aparece com tempo de reagir */
  const NEVOA = `#ifdef USE_FOG
    {float fd=length(vViewPosition),fo=1.-exp(-fogDensity*fogDensity*fd*fd),fi=1.-exp(-fd*fd*mix(.0000300,.0000160,step(.5,tuT)));vec3 cd=tuC*uExT*mix(.075,.46,step(.5,tuT));gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,cd,tuD),mix(fo,fi,tuD));}
    #endif
    #ifdef ALPHATEST
    gl_FragColor.a=1.;
    #endif`;
  const novo = (n, m) => { M[n] = m; nomes.push(n); if (city.compart) city.compart.add(m); return m; };
  /* veste qualquer material da cidade com a luz da fase. o.cor: conta que mexe na cor; o.vel: quanto a peça anda sozinha, para o borrão de movimento (1 parada, menos que .8 vindo de frente) */
  function fecha(n, m, o = {}) {
    const f = m.onBeforeCompile, ch = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; if (o.vel) m.opacity = o.vel;
    m.onBeforeCompile = s => {
      f.call(m, s); Object.assign(s.uniforms, U, o.un || {}); let q = s.fragmentShader;
      q = q.replace('void main() {', CAB + (o.cab || '') + 'void main() {\nsecao(vWP);').replace('#include <lights_fragment_begin>', LUZ).replace('#include <lights_fragment_maps>', MAPA).replace('#include <fog_fragment>', NEVOA);
      if (o.cor) q = q.replace('#include <roughnessmap_fragment>', o.cor + '\n#include <roughnessmap_fragment>').replace('float roughnessFactor=clamp(roughness*nra.b,.03,1.);', o.cor + '\nfloat roughnessFactor=clamp(roughness*nra.b,.03,1.);');
      if (o.luz) q = q.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.luz); s.fragmentShader = q;
    };
    m.customProgramCacheKey = () => 'metro' + ch + (o.chave || (o.cor || o.luz ? n : '')); return novo(n, m);
  }
  const liso = (n, cor, r, me = 0, o = {}) => fecha(n, vis.superficie(new T.MeshStandardMaterial({ color: C(cor), roughness: r, metalness: me })), o);
  const folha = (n, f, de, lado, o = {}) => fecha(n, vis.foto('', { tex: vis.tx.desenho(n, (c, h, S, im) => { const k = S / 1024; c.save(); h.save(); c.scale(k, k); h.scale(k, k); f(c, h, im); c.restore(); h.restore(); }, de, lado), esc: 1, ...o }), o);

  /* ---------- desenho das folhas ---------- */
  const cz = v => { v = clamp(v, 0, 1) * 255 | 0; return `rgb(${v},${v},${v})`; };
  const ret = (g, cor, x, y, w, h) => { g.fillStyle = cor; g.fillRect(x, y, w, h); }, dois = (c, h, cor, alt, x, y, w, l) => { ret(c, cor, x, y, w, l); if (alt != null) ret(h, cz(alt), x, y, w, l); };
  const pedra = (g, cor, x, y, r, a0, n = 6) => { g.fillStyle = cor; g.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, q = r * (.72 + .28 * Math.sin(a0 * 7 + i * 2.3)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .82); } g.fill(); };
  const mancha = (c, x, y, r, cor, a) => { const d = c.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(${cor},${a})`); d.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = d; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const foto = (c, i, a, modo = 'overlay', x = 0, y = 0, w = 1024, h = 1024) => { if (!i) return; c.save(); c.globalAlpha = a; c.globalCompositeOperation = modo; c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(i, x, y, Math.max(w, h), Math.max(w, h)); c.restore(); };

  /* leito: 3,4 m de largura por 2,72 m. Quatro dormentes de concreto, brita e a canaleta de cabos na divisa das linhas */
  function pintaLeito(c, h, im) {
    ret(c, '#4c4740', 0, 0, 1024, 1024); ret(h, '#303030', 0, 0, 1024, 1024);
    const px = [['#6d675e', 1], ['#837b70', 1], ['#575149', 1], ['#968e82', .8], ['#5f564b', 1], ['#726a63', 1], ['#7a6a58', 1]];
    for (let i = 0; i < 5200; i++) { const x = R(0, 1024), y = R(0, 1024), r = R(6, 15), a = R(0, 6), q = P(px); for (const dy of y < 16 ? [0, 1024] : y > 1008 ? [0, -1024] : [0]) { pedra(c, 'rgba(18,15,12,.55)', x + 2, y + dy + 3, r * 1.06, a); pedra(c, q[0], x, y + dy, r, a); pedra(c, 'rgba(255,248,235,.13)', x - r * .2, y + dy - r * .25, r * .55, a); pedra(h, '#5a5a5a', x, y + dy, r, a); pedra(h, '#a8a8a8', x, y + dy, r * .66, a); } }
    mancha(c, 512, 300, 300, '20,14,8', .34); mancha(c, 512, 800, 260, '20,14,8', .28);
    for (let i = 0; i < 4; i++) { const y = 78 + i * 256, H = 100; ret(c, 'rgba(8,6,4,.5)', 122, y + 5, 790, H + 8); dois(c, h, P(['#8a8478', '#7d776c', '#938c80']), .92, 128, y, 768, H); foto(c, im('concreto'), .55, 'overlay', 128, y, 768, H);
      ret(c, 'rgba(255,250,240,.16)', 128, y, 768, 5); ret(c, 'rgba(0,0,0,.3)', 128, y + H - 6, 768, 6); ret(h, '#c4c4c4', 128, y + H - 5, 768, 5);
      for (const x of [295, 729]) { const d = c.createLinearGradient(x - 105, 0, x + 105, 0); d.addColorStop(0, 'rgba(96,48,20,0)'); d.addColorStop(.5, 'rgba(86,42,18,.72)'); d.addColorStop(1, 'rgba(96,48,20,0)'); c.fillStyle = d; c.fillRect(x - 105, y - 14, 210, H + 28); for (const e of [-44, 44]) { dois(c, h, '#3b2a1e', 1, x + e - 13, y + 26, 26, 46); ret(c, '#7c6a58', x + e - 8, y + 34, 10, 12); } }
      mancha(c, 512 + R(-60, 60), y + H / 2, 120, '16,12,8', .5); for (let k = 0; k < 3; k++) { let x = R(150, 880), yy = y + 4; c.strokeStyle = 'rgba(20,16,12,.6)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, yy); for (let m = 0; m < 5; m++) { x += R(-9, 9); yy += R(10, 24); c.lineTo(x, Math.min(yy, y + H)); } c.stroke(); } }
    /* canaleta: tampas de concreto com fresta escura. Cada lado leva meia tampa, e a folha se repete de linha em linha */
    for (const x of [0, 946]) for (let i = 0; i < 6; i++) { const y = i * 170.67; dois(c, h, P(['#8f8a80', '#827d74', '#99938a', '#77726a']), .98, x, y + 3, 78, 164); foto(c, im('concreto'), .5, 'overlay', x, y + 3, 78, 164); dois(c, h, '#17140f', .05, x, y - 2, 78, 6); if (x) ret(c, 'rgba(0,0,0,.45)', x, y, 5, 170); else ret(c, 'rgba(0,0,0,.45)', 73, y, 5, 170); }
    for (let i = 0; i < 26; i++) { const x = R(130, 900), y = R(0, 1000); c.save(); c.translate(x, y); c.rotate(R(0, 6)); ret(c, P(['#b9b2a2', '#c8c2b4', '#5b7a8c', '#a8483a', '#7d8a5a']), 0, 0, R(8, 22), R(5, 14)); c.restore(); }
    for (let i = 0; i < 26; i++) mancha(c, R(0, 1024), R(0, 1024), R(40, 150), P(['14,10,8', '110,96,78']), R(.06, .22));
  }
  /* trem: três laterais (um módulo de 4 m que se repete), teto, três frentes, traseira e o que fica embaixo */
  const TINTA = [['#b8441f', '#e07a2e', '#4a1a0c'], ['#176a72', '#2fa0a4', '#0b3135'], ['#bb8a18', '#e2b23a', '#4f390a']];
  function pintaTrem(c, h, im) {
    ret(c, '#9aa1a6', 0, 0, 1024, 1024); ret(h, '#808080', 0, 0, 1024, 1024);
    TINTA.forEach(([a, b, esc], n) => {
      const y0 = n * 200, H = 196, Y = m => y0 + H - m / 2.18 * H, X = m => m / 4.03 * 1024; /* m: metros a partir da saia */
      ret(c, '#a9b0b4', 0, y0 - 2, 1024, 202); ret(c, a, 0, Y(1.02), 1024, Y(.12) - Y(1.02)); ret(c, b, 0, Y(1.10), 1024, 9); ret(c, '#d7dadb', 0, Y(1.02) - 2, 1024, 3); ret(c, esc, 0, Y(.30), 1024, Y(0) - Y(.30) + 4); ret(c, a, 0, Y(2.18) - 2, 1024, 14);
      for (let i = 0; i < 9; i++) { ret(h, i % 2 ? '#8c8c8c' : '#747474', 0, Y(.36 + i * .07), 1024, 3); }
      for (let i = 0; i < 24; i++) { ret(c, 'rgba(0,0,0,.35)', X(i * .168), Y(1.99), 3, 3); ret(h, '#a0a0a0', X(i * .168), Y(1.99), 3, 3); }
      const vidro = (x, w, y1, y2, r = 10) => { for (const [g, k] of [[c, '#1a1d20'], [h, '#4a4a4a']]) { g.fillStyle = k; g.beginPath(); g.moveTo(X(x) + r, Y(y2)); g.arcTo(X(x + w), Y(y2), X(x + w), Y(y1), r); g.arcTo(X(x + w), Y(y1), X(x), Y(y1), r); g.arcTo(X(x), Y(y1), X(x), Y(y2), r); g.arcTo(X(x), Y(y2), X(x + w), Y(y2), r); g.fill(); } const xx = X(x) + 9, ww = X(w) - 18, yy = Y(y2) + 5, hh = Y(y1) - Y(y2) - 10; ret(c, '#fff0cc', xx, yy, ww, hh); ret(h, '#3c3c3c', xx, yy, ww, hh);
        /* gente lá dentro, contra a luz */ for (let k = 0; k < ww / 74; k++) if (R() < .7) { const px = xx + R(14, ww - 14), ph = R(.35, .62) * hh; c.fillStyle = P(['#2a2228', '#1f2a33', '#3a2a22', '#26322a']); c.beginPath(); c.ellipse(px, yy + hh - ph, 15, 9, 0, 0, 7); c.fill(); c.fillRect(px - 21, yy + hh - ph + 8, 42, ph - 8); } ret(c, 'rgba(30,24,18,.55)', xx, yy + hh * .30, ww, 2.4); };
      /* janelas grandes nas pontas do módulo e a porta dupla no meio */
      vidro(-.02, 1.08, 1.12, 1.92, 2); vidro(2.97, 1.08, 1.12, 1.92, 2); ret(c, '#8e969b', X(3.93), Y(2.0), 24, Y(1.05) - Y(2.0));
      const pa = X(1.27), pw = X(1.49); ret(c, '#22262a', pa - 9, Y(2.08), pw + 18, Y(.08) - Y(2.08)); ret(h, '#383838', pa - 9, Y(2.08), pw + 18, Y(.08) - Y(2.08)); for (const e of [0, 1]) { const x = pa + e * pw / 2 + 2, w = pw / 2 - 4; ret(c, '#aab1b5', x, Y(2.05), w, Y(.10) - Y(2.05)); ret(h, '#707070', x, Y(2.05), w, Y(.10) - Y(2.05)); ret(c, b, x, Y(1.0), w, 12); vidro((x + 26) / 1024 * 4.03, (w - 52) / 1024 * 4.03, 1.12, 1.9, 8); ret(c, '#e5e7e8', x + (e ? 6 : w - 12), Y(1.25), 6, 34); } ret(c, '#ffb648', pa + pw / 2 - 40, Y(2.15), 80, 5);
      /* sujeira: escorre das janelas, sobe do trilho e some no alto */
      for (let i = 0; i < 90; i++) ret(c, `rgba(26,20,14,${R(.05, .2).toFixed(2)})`, R(0, 1024), Y(R(.9, 1.12)), R(2, 9), R(16, 80)); { const d = c.createLinearGradient(0, Y(0), 0, Y(.95)); d.addColorStop(0, 'rgba(24,17,11,.88)'); d.addColorStop(.45, 'rgba(34,25,17,.45)'); d.addColorStop(1, 'rgba(40,30,20,0)'); c.fillStyle = d; c.fillRect(0, Y(.95), 1024, Y(0) - Y(.95) + 4); }
      for (let i = 0; i < 24; i++) { c.strokeStyle = P(['rgba(210,214,216,.4)', 'rgba(20,16,12,.4)', 'rgba(110,64,34,.5)']); c.lineWidth = R(1, 2.4); const x = R(0, 1024), y = Y(R(.2, 1)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + R(-60, 60), y + R(-5, 9)); c.stroke(); }
      foto(c, im('chapa'), .20, 'overlay', 0, Y(1.02), 1024, Y(0) - Y(1.02));
    });
    /* teto: nervuras ao longo, emendas, fuligem do pantógrafo e trilha gasta no meio */
    { const y0 = 600, H = 168; ret(c, '#7f858a', 0, y0, 1024, H); foto(c, im('chapa'), .5, 'overlay', 0, y0, 1024, H); for (let i = 0; i < 13; i++) { const y = y0 + 8 + i * 13; ret(h, '#c0c0c0', 0, y, 1024, 4); ret(h, '#585858', 0, y + 4, 1024, 3); ret(c, 'rgba(230,235,238,.22)', 0, y, 1024, 3); ret(c, 'rgba(12,14,16,.4)', 0, y + 4, 1024, 3); } for (const x of [0, 340, 682]) { ret(c, '#33383c', x, y0, 6, H); ret(c, 'rgba(24,18,12,.25)', x + 6, y0, 60, H); ret(h, '#404040', x, y0, 6, H); } { const d = c.createLinearGradient(0, y0, 0, y0 + H); d.addColorStop(0, 'rgba(24,19,14,.65)'); d.addColorStop(.3, 'rgba(24,19,14,.12)'); d.addColorStop(.5, 'rgba(20,16,13,.38)'); d.addColorStop(.7, 'rgba(24,19,14,.12)'); d.addColorStop(1, 'rgba(24,19,14,.65)'); c.fillStyle = d; c.fillRect(0, y0, 1024, H); }
      for (let i = 0; i < 60; i++) ret(c, `rgba(${P(['14,11,9', '110,62,30', '200,204,206'])},${R(.08, .3).toFixed(2)})`, R(0, 1024), R(y0, y0 + H - 6), R(20, 160), R(1, 4)); dois(c, h, '#23272a', .2, 120, y0 + 54, 210, 60); for (let k = 0; k < 13; k++) dois(c, h, '#5d6468', .85, 128 + k * 15, y0 + 58, 7, 52); }
    /* frentes: 2,66 m por 2,66 m */
    TINTA.forEach(([a, b, esc], n) => { const x0 = n * 256, y0 = 770, S = 252, X = m => x0 + (m + 1.33) / 2.66 * 256, Y = m => y0 + S - m / 2.66 * S; ret(c, a, x0, y0 - 2, 256, 256); ret(c, '#a9b0b4', x0, Y(2.66), 256, Y(2.32) - Y(2.66)); ret(c, '#0d1216', X(-1.16), Y(2.24), X(1.16) - X(-1.16), Y(1.24) - Y(2.24)); ret(h, '#4c4c4c', X(-1.16), Y(2.24), X(1.16) - X(-1.16), Y(1.24) - Y(2.24)); { const d = c.createLinearGradient(X(-1.1), Y(2.2), X(.9), Y(1.2)); d.addColorStop(0, 'rgba(170,205,220,.42)'); d.addColorStop(.42, 'rgba(120,160,180,.10)'); d.addColorStop(.46, 'rgba(180,212,226,.30)'); d.addColorStop(.6, 'rgba(80,110,130,.05)'); c.fillStyle = d; c.fillRect(X(-1.12), Y(2.21), X(1.12) - X(-1.12), Y(1.27) - Y(2.21)); } ret(c, '#1a1e22', X(-.03), Y(2.24), 6, Y(1.24) - Y(2.24)); for (const e of [-1, 1]) { c.strokeStyle = '#050607'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(e * .2), Y(1.26)); c.lineTo(X(e * .72), Y(1.95)); c.stroke(); }
      ret(c, '#101214', X(-.72), Y(2.60), X(.72) - X(-.72), Y(2.34) - Y(2.60)); c.fillStyle = '#ffd98a'; c.font = '800 22px "Barlow Condensed", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['CENTRO', 'NORTE', 'MIRANTE'][n], X(0), Y(2.47)); ret(c, b, x0, Y(1.16), 256, 7); ret(c, '#d7dadb', x0, Y(1.10), 256, 3);
      for (const e of [-1, 1]) { ret(c, '#15181a', X(e * .92) - 27, Y(1.0), 54, 24); ret(h, '#505050', X(e * .92) - 27, Y(1.0), 54, 24); c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(X(e * .92) - 10, Y(.875), 9, 0, 7); c.arc(X(e * .92) + 12, Y(.875), 9, 0, 7); c.fill(); }
      ret(c, esc, x0, Y(.55), 256, Y(0) - Y(.55) + 4); for (let i = -1; i < 9; i++) { c.fillStyle = i % 2 ? '#141619' : '#c9971c'; c.beginPath(); c.moveTo(x0 + clamp(i * 32, 0, 256), Y(.36)); c.lineTo(x0 + clamp(i * 32 + 32, 0, 256), Y(.36)); c.lineTo(x0 + clamp(i * 32 + 50, 0, 256), Y(.14)); c.lineTo(x0 + clamp(i * 32 + 18, 0, 256), Y(.14)); c.fill(); } ret(c, '#0e1012', X(-.24), Y(.5), X(.24) - X(-.24), Y(0) - Y(.5)); { const d = c.createLinearGradient(0, Y(0), 0, Y(1.1)); d.addColorStop(0, 'rgba(20,14,9,.8)'); d.addColorStop(1, 'rgba(20,14,9,0)'); c.fillStyle = d; c.fillRect(x0, Y(1.1), 256, Y(0) - Y(1.1) + 4); } for (let i = 0; i < 30; i++) ret(c, `rgba(26,20,14,${R(.08, .25).toFixed(2)})`, x0 + R(0, 252), Y(R(1.1, 2.3)), R(1, 4), R(10, 46)); });
    /* o que fica embaixo: caixas, tubos e graxa */
    dois(c, h, '#1c1a18', .35, 768, 768, 256, 256); foto(c, im('ferrugem'), .5, 'overlay', 768, 768, 256, 256); for (let i = 0; i < 26; i++) { const x = R(770, 990), y = R(772, 990), w = R(14, 60), l = R(10, 34); dois(c, h, P(['#2b2825', '#35302a', '#23211f', '#3d352c']), R(.5, .85), x, y, Math.min(w, 1022 - x), Math.min(l, 1022 - y)); }
  }
  /* peças: oito faixas que se repetem ao comprido e uma fila de quadros */
  const FX = { listra: 0, verm: 96, metal: 192, preto: 288, ferro: 384, verde: 480, conc: 576, mad: 672 }, MET = 3.2, QD = { porta: [0, 768, 192, 256], armario: [192, 768, 192, 256], seta: [384, 768, 160, 128], perigo: [544, 768, 160, 128], grade: [704, 768, 160, 128], desce: [864, 768, 160, 128], km: [384, 896, 160, 128], saida: [704, 896, 160, 128], cartaz: [864, 896, 160, 128] };
  function pintaKit(c, h, im) {
    const faixa = (n, cor, ft, a, alt = .6) => { const y = FX[n]; dois(c, h, cor, alt, 0, y, 1024, 96); foto(c, im(ft), a, 'overlay', 0, y, 1024, 96); }, gasta = (y, n, cs) => { for (let i = 0; i < n; i++) { const x = R(0, 1000), yy = y + R(4, 88); pedra(c, P(cs), x, yy, R(2, 9), R(0, 6), 7); } };
    for (const [n, a, b] of [['listra', '#d29a12', '#17181a'], ['verm', '#d8d4ca', '#a8231a']]) { faixa(n, a, 'chapa', .3); const y = FX[n]; c.save(); c.beginPath(); c.rect(0, y, 1024, 96); c.clip(); c.fillStyle = b; for (let i = -1; i < 9; i++) { c.beginPath(); c.moveTo(i * 128, y + 96); c.lineTo(i * 128 + 64, y + 96); c.lineTo(i * 128 + 128, y); c.lineTo(i * 128 + 64, y); c.fill(); } c.restore(); gasta(y, 90, ['rgba(96,58,34,.75)', 'rgba(150,148,140,.6)', 'rgba(30,24,18,.6)']); for (let i = 0; i < 40; i++) ret(c, `rgba(22,16,10,${R(.1, .3).toFixed(2)})`, R(0, 1020), y + R(0, 60), R(1, 6), R(14, 40)); }
    faixa('metal', '#8b9196', 'chapa', .55); faixa('preto', '#26282a', 'chapa', .5, .5); faixa('ferro', '#7a4c30', 'ferrugem', .8, .55); faixa('verde', '#3f686b', 'chapa', .5); faixa('conc', '#a29c90', 'concreto', .8); faixa('mad', '#7d5f3e', 'madeira', .75);
    for (const n of ['metal', 'preto', 'verde']) { const y = FX[n]; for (let i = 0; i < 16; i++) for (const q of [10, 84]) { c.fillStyle = 'rgba(0,0,0,.45)'; h.fillStyle = '#e0e0e0'; c.beginPath(); c.arc(i * 64 + 33, y + q + 2, 6, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; for (const g of [c, h]) { g.beginPath(); g.arc(i * 64 + 32, y + q, 4.6, 0, 7); g.fill(); } } ret(c, 'rgba(255,255,255,.10)', 0, y, 1024, 4); ret(c, 'rgba(0,0,0,.35)', 0, y + 90, 1024, 6); }
    gasta(FX.verde, 210, ['rgba(120,62,30,.85)', 'rgba(84,44,22,.8)', 'rgba(190,196,190,.35)']); gasta(FX.metal, 60, ['rgba(120,72,40,.6)', 'rgba(40,40,40,.4)']); for (let i = 0; i < 50; i++) ret(c, `rgba(96,48,22,${R(.15, .5).toFixed(2)})`, R(0, 1020), FX.verde + R(8, 60), R(2, 6), R(12, 34)); for (let i = 1; i < 6; i++) { dois(c, h, 'rgba(20,12,6,.8)', .1, 0, FX.mad + i * 16, 1024, 2); }
    const Q = (n, f) => { const [x, y, w, l] = QD[n]; c.save(); h.save(); for (const g of [c, h]) { g.beginPath(); g.rect(x, y, w, l); g.clip(); g.translate(x, y); } f(w, l); c.restore(); h.restore(); }, txt = (t, x, y, s, cor, f = 'Bungee, Impact, sans-serif') => { c.fillStyle = cor; c.font = `900 ${s}px ${f}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); };
    Q('porta', (w, l) => { dois(c, h, '#5c6660', .5, 0, 0, w, l); dois(c, h, '#2c3230', .2, 14, 16, w - 28, l - 16); dois(c, h, '#6f7f78', .7, 20, 22, w - 40, l - 22); dois(c, h, '#8fa098', .85, 32, 140, w - 64, 12); ret(c, '#fff3c4', 46, 42, w - 92, 50); ret(c, 'rgba(20,14,10,.4)', 20, 190, w - 40, 66); });
    Q('armario', (w, l) => { dois(c, h, '#7b8580', .7, 0, 0, w, l); for (const x of [6, w / 2 + 3]) { dois(c, h, '#8d9892', .85, x, 8, w / 2 - 9, l - 20); for (let k = 0; k < 6; k++) dois(c, h, '#39403c', .2, x + 14, 26 + k * 11, w / 2 - 38, 5); } c.fillStyle = '#d6a21a'; c.beginPath(); c.moveTo(48, 128); c.lineTo(76, 176); c.lineTo(20, 176); c.fill(); txt('!', 48, 160, 34, '#14161a'); for (let i = 0; i < 16; i++) ret(c, 'rgba(70,40,20,.35)', R(0, w), R(90, 240), R(1, 4), R(10, 60)); });
    Q('seta', (w, l) => { ret(c, '#15181b', 0, 0, w, l); c.fillStyle = '#e2a81e'; for (let k = 0; k < 3; k++) { const x = 16 + k * 46; c.beginPath(); c.moveTo(x, 18); c.lineTo(x + 20, 18); c.lineTo(x + 46, l / 2); c.lineTo(x + 20, l - 18); c.lineTo(x, l - 18); c.lineTo(x + 26, l / 2); c.fill(); } });
    Q('perigo', (w, l) => { ret(c, '#d6a21a', 0, 0, w, l); ret(c, '#15181b', 8, 8, w - 16, l - 16); c.fillStyle = '#e6b223'; c.beginPath(); c.moveTo(w / 2, 14); c.lineTo(w / 2 + 52, l - 20); c.lineTo(w / 2 - 52, l - 20); c.fill(); c.fillStyle = '#15181b'; c.beginPath(); c.moveTo(w / 2 + 6, 32); c.lineTo(w / 2 - 16, 74); c.lineTo(w / 2 - 1, 74); c.lineTo(w / 2 - 8, 100); c.lineTo(w / 2 + 18, 62); c.lineTo(w / 2 + 3, 62); c.fill(); });
    Q('grade', (w, l) => { dois(c, h, '#202326', .1, 0, 0, w, l); for (let k = 0; k < 9; k++) { dois(c, h, '#757d82', .9, 0, k * 15, w, 7); } for (const x of [0, w - 8]) dois(c, h, '#868e93', 1, x, 0, 8, l); });
    Q('desce', (w, l) => { ret(c, '#d6a21a', 0, 0, w, l); ret(c, '#15181b', 7, 7, w - 14, l - 14); c.fillStyle = '#ffce3a'; for (const x of [42, 118]) { c.beginPath(); c.moveTo(x - 24, 24); c.lineTo(x + 24, 24); c.lineTo(x, 58); c.fill(); } txt('DESLIZE', w / 2, 90, 28, '#ffce3a'); });
    Q('km', (w, l) => { ret(c, '#1c4f86', 0, 0, w, l); c.strokeStyle = '#e8eaea'; c.lineWidth = 6; c.strokeRect(7, 7, w - 14, l - 14); txt('km 7', w / 2, l / 2 + 4, 44, '#eceeee'); });
    ret(c, '#101010', 544, 896, 160, 128);
    Q('saida', (w, l) => { ret(c, '#0f6b45', 0, 0, w, l); txt('SAÍDA', w / 2, 44, 34, '#e9fff4'); c.fillStyle = '#e9fff4'; c.beginPath(); c.moveTo(30, 84); c.lineTo(94, 84); c.lineTo(94, 70); c.lineTo(130, 94); c.lineTo(94, 118); c.lineTo(94, 104); c.lineTo(30, 104); c.fill(); });
    Q('cartaz', (w, l) => { ret(c, '#ded6c4', 0, 0, w, l); ret(c, '#c8472a', 0, 0, w, 44); txt('PROCURA-SE', w / 2, 24, 21, '#f6efe0'); c.fillStyle = '#4a4238'; c.beginPath(); c.arc(w / 2, 74, 18, 0, 7); c.fill(); c.fillRect(w / 2 - 28, 92, 56, 40); });
  }
  /* parede da estação: 4,8 m de largura pela altura inteira. Azulejo claro encardido, faixa da linha e rodapé escuro */
  function pintaAzulejo(c, h, im) {
    ret(c, '#7a756a', 0, 0, 1024, 1024); ret(h, '#383838', 0, 0, 1024, 1024); const nx = 24, ny = 40, w = 1024 / nx, l = 1024 / ny;
    for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) { const faixa = j >= 19 && j <= 21, rod = j >= 34, v = R(-12, 12), cor = rod ? [44 + v, 62 + v, 62 + v] : faixa ? [26 + v, 112 + v, 116 + v] : [214 + v, 206 + v, 188 + v], x = (i + (j % 2 ? .5 : 0)) * w, y = j * l; if (!rod && !faixa && R() < .012) { pedra(c, '#6d665a', x + w / 2, y + l / 2, 17, R(0, 6)); continue; } c.fillStyle = `rgb(${cor.map(q => clamp(q, 0, 255) | 0)})`; c.fillRect(x + 1.6, y + 1.6, w - 3.2, l - 3.2); ret(c, 'rgba(255,255,255,.16)', x + 2, y + 2, w - 4, 3); ret(c, 'rgba(0,0,0,.14)', x + 2, y + l - 5, w - 4, 3); ret(h, '#a8a8a8', x + 2, y + 2, w - 4, l - 4); ret(h, '#c8c8c8', x + 5, y + 5, w - 10, l - 10); }
    foto(c, im('reboco'), .22, 'multiply'); { const d = c.createLinearGradient(0, 0, 0, 1024); d.addColorStop(0, 'rgba(60,46,30,.50)'); d.addColorStop(.18, 'rgba(60,46,30,.12)'); d.addColorStop(.7, 'rgba(60,46,30,.05)'); d.addColorStop(1, 'rgba(24,18,12,.65)'); c.fillStyle = d; c.fillRect(0, 0, 1024, 1024); }
    for (let i = 0; i < 26; i++) { const x = R(0, 1010), y = R(0, 260), l2 = R(160, 620), d = c.createLinearGradient(0, y, 0, y + l2); d.addColorStop(0, `rgba(70,50,28,${R(.12, .42).toFixed(2)})`); d.addColorStop(1, 'rgba(70,50,28,0)'); c.fillStyle = d; c.fillRect(x, y, R(3, 16), l2); } for (let i = 0; i < 12; i++) mancha(c, R(0, 1024), R(0, 1024), R(50, 160), '50,38,24', R(.08, .22));
  }
  /* pichação: oito desenhos de rua, com o contorno recortado. Nomes do próprio jogo */
  function pintaArte() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'), cs = [['#e8402a', '#ffd23f', '#1a1216'], ['#1fb6c9', '#f6f2e6', '#10222b'], ['#8a3fd0', '#ff8fd0', '#1c1030'], ['#f2a81e', '#d8301f', '#20140a'], ['#48b04a', '#eaf7c8', '#0e2414'], ['#f1efe6', '#2a62c8', '#0c1428'], ['#ff6a9a', '#ffe06a', '#2a0f1e'], ['#c8d0d4', '#e8402a', '#14181c']];
    ['SALTO', 'BIA', 'CORRE', 'VENTO', 'NORTE', '7VIDAS', 'RUA', 'TRILHO'].forEach((t, i) => { const x = i % 2 * 512, y = (i >> 1) * 256, [a, b, k] = cs[i]; g.save(); g.beginPath(); g.rect(x + 2, y + 2, 508, 252); g.clip(); g.translate(x + 256, y + 132); g.rotate(R(-.07, .07)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let s = 170; do { g.font = `900 ${s}px Bungee, Impact, sans-serif`; s -= 6; } while (g.measureText(t).width > 430); /* nuvem de fundo */ g.fillStyle = b; for (let q = 0; q < 16; q++) { g.beginPath(); g.arc(R(-200, 200), R(-50, 50), R(30, 58), 0, 7); g.fill(); }
      g.save(); g.transform(1, R(-.05, .05), R(-.24, .10), 1, 0, 0); g.lineWidth = s * .24; g.strokeStyle = k; g.strokeText(t, 5, 7); g.lineWidth = s * .10; g.strokeStyle = b; g.strokeText(t, 0, 0); g.fillStyle = a; g.fillText(t, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-260, -s * .5, 520, s * .42); g.fillStyle = 'rgba(0,0,0,.20)'; g.fillRect(-260, s * .16, 520, s * .5); g.restore(); g.globalCompositeOperation = 'source-over'; g.fillStyle = a; for (let q = 0; q < 9; q++) { const X = R(-210, 210); g.fillRect(X, R(10, 40), R(3, 6), R(30, 72)); } g.restore(); });
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 2; return t;
  }

  /* ---------- materiais ---------- */
  /* o que é claro e quente na folha do trem é luz: janela, farol e letreiro. No trem parado quase tudo está apagado */
  const JAN = `float lzT=smoothstep(.82,.97,cf.r)*smoothstep(.10,.24,cf.r-cf.b);`;
  const parado = `{${JAN}float ac=step(.80,fract(sin(floor(vWP.z*.248)*12.9898+floor(vWP.x)*4.1)*43758.5453))*.8;vec3 q=diffuseColor.rgb;diffuseColor.rgb=mix(q,vec3(.016,.022,.028)+q*.03,lzT);luzT=lzT*ac;corT=cf.rgb;}`, viva = `{${JAN}luzT=lzT;corT=cf.rgb;diffuseColor.rgb*=1.-.8*lzT;}`, somaL = 'totalEmissiveRadiance+=corT*luzT*uExT*LK;';
  if (real) {
    const leve = !!city.leve, ta = leve ? 512 : 1024;
    folha('mtLeito', pintaLeito, [4.4, .90, -.06, -.10, .26], ta, { rug: 1 });
    const de = [1.5, .46, -.12, .22, .16], tex = vis.tx.desenho('mtTrem', (c, h, S, im) => { const k = S / 1024; c.save(); h.save(); c.scale(k, k); h.scale(k, k); pintaTrem(c, h, im); c.restore(); h.restore(); }, de, 1024), cab = 'float luzT=0.;vec3 corT=vec3(0.);\n';
    fecha('mtTrem', vis.foto('', { tex, metal: .12 }), { cor: parado, luz: somaL.replace('LK', '1.3'), cab, chave: 'tp' }); fecha('mtTremV', vis.foto('', { tex, metal: .12 }), { cor: viva, luz: somaL.replace('LK', '2.1'), cab, chave: 'tv', vel: .3 });
    folha('mtKit', pintaKit, [1.6, .62, -.10, .10, .22], ta, { metal: .1, cor: '', chave: 'kit', luz: `{float lk=smoothstep(.90,.99,cf.r)*smoothstep(.10,.2,cf.r-cf.b)*step(.3,cf.b);totalEmissiveRadiance+=cf.rgb*lk*uExT*.5;/* lâmpadas: a cor sai do lugar na folha, sem ler imagem, e por isso não se mistura com a vizinha à distância */ if(vUv.x>.5313&&vUv.x<.6875&&vUv.y<.125){float ic=floor((vUv.x-.53125)*44.8);vec3 lc=ic<.5?vec3(4.2,3.4,2.3):ic<1.5?vec3(2.6,3.2,3.6):ic<2.5?vec3(5.,.10,.04):ic<3.5?vec3(.05,3.,.75):ic<4.5?vec3(4.6,1.35,.08):vec3(0.);if(ic<.5)lc*=mix(vec3(1.),tuC/max(max(tuC.r,tuC.g),max(tuC.b,.05)),tuD*.7);diffuseColor.rgb=ic>5.5?vec3(.52,.29,.012):vec3(.02);totalEmissiveRadiance+=lc*mix(1.,uExT,tuD);}}` });
    folha('mtAzul', pintaAzulejo, [1.5, .46, -.16, .04, .26], ta, {});
    /* parede do túnel: concreto de foto, com fuligem no alto, barra encardida embaixo, anéis a cada dois metros e água que escorre */
    const sujo = `{float yT=vWP.y-tuY;float an=abs(fract(vWP.z*.5)-.5)*2.;float es=smoothstep(.52,.78,texture2D(tRu,vec2(vWP.z*.11+vWP.x*.02,yT*.010)).r*.7+texture2D(tRu,vec2(vWP.z*.41,yT*.03)).g*.3)*smoothstep(.2,2.,yT);diffuseColor.rgb*=mix(1.,.58,es)*mix(.38,1.,smoothstep(.0,1.7,yT+texture2D(tRu,vWP.zy*.06).r*1.2-.5))*mix(1.,.8,smoothstep(4.6,7.8,yT))*mix(1.,.45,smoothstep(.985,.995,an));}`;
    fecha('mtTunel', vis.foto('concretov', { esc: .5, cor: '#b9b0a0' }), { cor: sujo, chave: 'tun' }); fecha('mtTijolo', vis.foto('tijolo', { esc: .8, cor: '#b7a695' }), { cor: sujo, chave: 'tun' }); fecha('mtConc', vis.foto('concretov', { esc: .5, cor: '#c2bcae' })); fecha('mtPiso', vis.foto('calcada', { esc: .5, cor: '#a9a59b', rug: .8 }));
    /* trilho: o topo é polido pelas rodas; o resto é ferrugem */
    liso('mtTrilho', '#ffffff', .5, 0, { cor: `{float tp=smoothstep(.6,.9,vWN.y);diffuseColor.rgb=mix(vec3(.105,.052,.028),vec3(.60,.61,.62),tp);tpT=tp;}`, cab: 'float tpT=0.;\n', chave: 'tri' });
    { const m = M.mtTrilho, f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor=tpT;roughnessFactor=mix(.85,.26,tpT);'); }; }
    { const t = pintaArte(); const m = vis.superficie(new T.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .75, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); fecha('mtArte', m); t.onUpdate = () => { t.image.width = t.image.height = 0; t.onUpdate = null; }; }
    fecha('mtCartaz', vis.superficie(M.signs.clone()));
  } else for (const n of ['mtLeito', 'mtTrem', 'mtTremV', 'mtKit', 'mtAzul', 'mtTunel', 'mtTijolo', 'mtConc', 'mtPiso', 'mtTrilho', 'mtArte', 'mtCartaz']) M[n] = M.dark;

  /* ---------- peças ---------- */
  /* caixa que recebe uma faixa da folha: o lado comprido anda ao longo da faixa, o curto cobre a altura dela. q: nome de quadro, que cobre a face inteira */
  const uvFaixa = (g, w, h, d, n) => { const uv = g.attributes.uv, y0 = FX[n], dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) { const [a, b] = dims[f], deita = a >= b; for (let i = 0; i < 4; i++) { const k = f * 4 + i, u = uv.getX(k), v = uv.getY(k), l = deita ? u * a : v * b, s = deita ? v : u; uv.setXY(k, l / MET, 1 - (y0 + 3 + (1 - s) * 90) / 1024); } } return g; };
  const kx = (n, w, h, d) => uvFaixa(new T.BoxGeometry(w, h, d), w, h, d, n);
  const quadro = (g, n) => { const [x, y, w, l] = QD[n], uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 2 + uv.getX(i) * (w - 4)) / 1024, 1 - (y + 2 + (1 - uv.getY(i)) * (l - 4)) / 1024); return g; }, kq = (n, w, h) => quadro(new T.PlaneGeometry(w, h), n);
  const LZ = ['luz', 'fria', 'verm', 'verde', 'amb', 'apag', 'amar'], lz = (cor, g) => { const uv = g.attributes.uv, u = .53125 + (LZ.indexOf(cor) + .5) / 44.8; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, .06); return g; };
  const kc = (n, r, h, seg = 8, r2 = r) => { const g = new T.CylinderGeometry(r2, r, h, seg, 1), uv = g.attributes.uv, y0 = FX[n]; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * h / MET, 1 - (y0 + 6 + uv.getX(i) * 84) / 1024); return g; };
  const arte = (i, w, h) => { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv, x = i % 2 * .5, y = 1 - ((i >> 1) + 1) * .25; for (let k = 0; k < 4; k++) uv.setXY(k, x + uv.getX(k) * .5, y + uv.getY(k) * .25); return g; };
  /* junta várias formas numa só, já no lugar */
  function junta(l) { const p = [], n = [], u = [], ix = []; for (const g of l) { const b = p.length / 3, a = g.attributes; for (let i = 0; i < a.position.count; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); u.push(a.uv.getX(i), a.uv.getY(i)); } if (g.index) for (const k of g.index.array) ix.push(k + b); else for (let i = 0; i < a.position.count; i++) ix.push(i + b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }
  /* malha em grade: f(i, j) devolve [x, y, z, u, v] */
  function grade(ni, nj, f, vira) { const p = [], u = [], ix = []; for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const q = f(i / ni, j / nj); p.push(q[0], q[1], q[2]); u.push(q[3], q[4]); } for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * (nj + 1) + j, b = a + nj + 1; vira ? ix.push(a, b, a + 1, b, b + 1, a + 1) : ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
  /* arco do túnel, visto de dentro: paredes retas até 4,2 m e abóbada até 8,1 m. e: quanto o anel avança para dentro */
  const MEIO = 6.72, NASCE = 4.2, ALTO = 3.9, perfilArco = (e = 0) => { const l = [[-MEIO + e, 0], [-MEIO + e, NASCE * .5], [-MEIO + e, NASCE]]; for (let i = 1; i < 12; i++) { const a = PI - i / 12 * PI; l.push([Math.cos(a) * (MEIO - e), NASCE + Math.sin(a) * (ALTO - e)]); } l.push([MEIO - e, NASCE], [MEIO - e, NASCE * .5], [MEIO - e, 0]); return l; };
  function arco(len) { const l = perfilArco(), s = [0]; for (let i = 1; i < l.length; i++) s.push(s[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return grade(l.length - 1, 1, (i, j) => { const k = Math.round(i * (l.length - 1)); return [l[k][0], l[k][1], (j - .5) * len, j * len / 2, s[k] / 2]; }, true); }
  let anelG = null; function anel(larg = .46, e = .24) { if (anelG) return anelG; const a = perfilArco(), b = perfilArco(e), n = a.length - 1, cl = q => 1 - (FX.conc + 6 + q * 84) / 1024, dentro = grade(n, 1, (i, j) => { const k = Math.round(i * n); return [b[k][0], b[k][1], (j - .5) * larg, i * 5, cl(j)]; }, true), lado = s => grade(n, 1, (i, j) => { const k = Math.round(i * n), q = j ? b[k] : a[k]; return [q[0], q[1], s * larg / 2, i * 5, cl(j * .5)]; }, s < 0); return anelG = junta([dentro, lado(1), lado(-1)]); }
  /* vagão: casca curva, cabine arredondada, truques e rodas numa malha só. linha: qual pintura; frente: 1 cabine para +z, -1 para -z, 0 vagão do meio */
  const VG = 13, prontos = {}; function vagao(linha, frente = 0) {
    const k = linha + '_' + frente; if (prontos[k]) return prontos[k]; const L2 = (VG - .7) / 2, zA = -L2 + (frente < 0 ? .55 : 0), zB = L2 - (frente > 0 ? .55 : 0), l = [], y1 = 1 - (linha * 200 + 2) / 1024, y0 = 1 - (linha * 200 + 194) / 1024;
    const LAD = [[1.28, .52], [1.33, .80], [1.335, 1.5], [1.325, 2.2], [1.255, 2.70]], TET = [[1.255, 2.70], [1.13, 2.92], [.86, 3.05], [.45, 3.11], [0, 3.12]], larg = y => { for (let i = 1; i < LAD.length; i++) if (y <= LAD[i][1]) { const a = LAD[i - 1], b = LAD[i], t = clamp((y - a[1]) / (b[1] - a[1]), 0, 1); return a[0] + (b[0] - a[0]) * t; } return LAD[4][0]; };
    for (const e of [-1, 1]) l.push(grade(4, 1, (i, j) => { const p = LAD[Math.round(i * 4)], z = zA + (zB - zA) * j; return [p[0] * e, p[1], z, z / 4.1 + .5, y0 + (y1 - y0) * (p[1] - .52) / 2.18]; }, e > 0));
    { const pf = [...TET.map(p => [-p[0], p[1]]), ...TET.slice(0, 4).reverse()]; l.push(grade(8, 1, (i, j) => { const p = pf[Math.round(i * 8)], z = zA + (zB - zA) * j; return [p[0], p[1], z, z / 4.1, 1 - (604 + (p[0] + 1.26) / 2.52 * 160) / 1024]; })); }
    for (const s of [1, -1]) if (frente === s) { const zf = s > 0 ? zB : zA; /* cabine: o para-brisa deita para trás e as quinas são redondas */ l.push(grade(8, 8, (i, j) => { const y = .5 + 2.62 * j, w = (y > 2.7 ? 1.255 - (y - 2.7) * 1.0 : larg(y)), x = (i * 2 - 1) * w, b = .62 * (1 - Math.pow(Math.abs(i * 2 - 1), 3.2)) - (y > 1.6 ? (y - 1.6) * .26 : 0) * (1 - Math.pow(Math.abs(i * 2 - 1), 4)); return [x, y > 2.95 ? Math.min(y, 3.10 - (i * 2 - 1) ** 2 * .16) : y, zf + s * Math.max(0, b), (linha * 256 + 3 + (s > 0 ? i : 1 - i) * 250) / 1024, 1 - (772 + (1 - j) * 246) / 1024]; }, s > 0)); }
      else { const g = new T.PlaneGeometry(2.6, 2.4), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (780 + uv.getX(i) * 230) / 1024, 1 - (780 + uv.getY(i) * 230) / 1024); if (s < 0) g.rotateY(PI); g.translate(0, 1.78, s > 0 ? zB : zA); l.push(g); }
    const esc = g => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (776 + uv.getX(i) * 240) / 1024, 1 - (776 + uv.getY(i) * 240) / 1024); return g; }, cx = (w, h, d, x, y, z) => l.push(esc(new T.BoxGeometry(w, h, d).translate(x, y, z)));
    cx(2.2, .34, VG - 2.2, 0, .46, 0); for (const z of [-4.2, 4.2]) { cx(1.9, .34, 2.5, 0, .42, z); for (const e of [-1, 1]) { cx(.12, .30, 2.3, e * 1.02, .44, z); for (const d of [-.8, .8]) l.push(esc(new T.CylinderGeometry(.36, .36, .12, 10).rotateZ(PI / 2).translate(e * .74, .38, z + d))); } }
    return prontos[k] = junta(l);
  }
  const API = { U, M, FX, QD, MET, kx, kq, kc, lz, arte, arco, anel, vagao, junta, grade, VG, MEIO, real, nomes, perfilArco, luzes: z => ((Math.round(z / 8) % 11) + 11) % 11 === 3 ? 0 : 1 };
  /* sai da memória quando outra fase entra */
  API.despe = () => { for (const n of nomes) { const m = M[n]; if (!m) continue; if (city.compart) city.compart.delete(m); if (n === 'mtArte' && m.map) m.map.dispose(); m.dispose(); vis.tx.solta(n); delete M[n]; } nomes.length = 0; for (const k in prontos) prontos[k].dispose(); if (anelG) anelG.dispose(); city.metroMT = null; };
  return city.metroMT = API;
};
