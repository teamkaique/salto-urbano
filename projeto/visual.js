/* Visual: o que deixa a imagem próxima de uma foto.
   - sombra em duas distâncias (perto, nítida; longe, cobre a cidade)
   - janelas com sala de verdade atrás do vidro, calculada no próprio desenho
   - manchas grandes e poças que quebram a repetição das texturas
   - imagem em alta faixa de luz: oclusão, neblina com sol, raios, brilho, tom de filme e suavização */
window.Visual = function (T, renderer, low) {
  const SC = T.ShaderChunk, toque = matchMedia('(pointer:coarse)').matches;
  /* rugosidade e metal vêm da mesma imagem: lê uma vez só. Se algum material usar imagens diferentes, a leitura separada continua valendo */
  SC.metalnessmap_fragment = 'float metalnessFactor = metalness;\n#ifdef USE_METALNESSMAP\n#if defined( USE_ROUGHNESSMAP ) && ! defined( METAL_SEPARADO )\nmetalnessFactor *= texelRoughness.b;\n#else\nmetalnessFactor *= texture2D( metalnessMap, vUv ).b;\n#endif\n#endif';
  { // sombra em duas distâncias: luz 0 desenha perto, luz 1 (apagada) só empresta a sombra de longe
    const a = SC.lights_fragment_begin, i = a.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = a.indexOf('#endif', a.indexOf('#pragma unroll_loop_end', i)) + 6;
    if (i < 0) console.warn('sombra distante indisponível'); else SC.lights_fragment_begin = a.slice(0, i).replace(/RE_Direct\( directLight, geometry, material, reflectedLight \);/g, 'if ( directLight.visible ) { RE_Direct( directLight, geometry, material, reflectedLight ); }') + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
      DirectionalLight directionalLight = directionalLights[ 0 ];
      getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if ( directLight.visible && receiveShadow ) {
        vec3 sq = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w; vec2 sb = abs( sq.xy - .5 ) * 2.;
        float sk = max( smoothstep( .80, .97, max( sb.x, sb.y ) ), step( .985, sq.z ) ), sh = 1.;
        if ( sk < 1. ) sh = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
        #if NUM_DIR_LIGHT_SHADOWS > 1
        if ( sk > 0. ) sh = mix( sh, getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), sk );
        #endif
        directLight.color *= sh;
      }
      #endif
      RE_Direct( directLight, geometry, material, reflectedLight );
    #endif` + a.slice(j);
  }

  /* ---------- materiais que conhecem a posição no mundo ---------- */
  const G = { uN: { value: 0 }, uT: { value: 0 }, uAmb: { value: new T.Color(.3, .35, .4) }, uMol: { value: 0 } };
  const RUIDO = `varying vec3 vWP,vWN;uniform float uN,uT,uMol;uniform vec3 uAmb;
    float vh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}\n`;
  function mundo(m, chave, frag) {
    m.onBeforeCompile = s => { Object.assign(s.uniforms, G); s.vertexShader = 'varying vec3 vWP,vWN;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);'); let f = s.fragmentShader; for (const [a, b] of frag) f = f.replace(`#include <${a}>`, `#include <${a}>\n${b}`); s.fragmentShader = RUIDO + f; };
    m.customProgramCacheKey = () => chave; return m;
  }
  /* pisos, muros e madeira: variação larga, sujeira e água */
  const superficie = m => mundo(m, 'sup', [
    ['map_fragment', `{float mz=vn(vWP.xz*.10+vWP.y*.07)*.6+vn(vec2(vWP.x+vWP.z*.6,vWP.z-vWP.x*.4+vWP.y*1.7)*.52)*.4;diffuseColor.rgb*=.80+.42*mz;}
      float chao=smoothstep(.7,.95,vWN.y),poca=0.;if(uMol>0.)poca=chao*uMol*smoothstep(.50,.60,vn(vWP.xz*.31+3.1)*.72+vn(vWP.xz*1.4)*.28);diffuseColor.rgb*=1.-.38*max(poca,uMol*.75);`],
    ['roughnessmap_fragment', 'roughnessFactor=mix(roughnessFactor,.035,poca);'], ['normal_fragment_maps', 'normal=normalize(mix(normal,geometryNormal,poca*.96));']]);
  /* fachadas: onde o mapa marca vidro, o raio entra e acha parede, chão e teto da sala */
  const fachada = (m, larga) => { m.vertexColors = true; return mundo(m, 'fach' + larga + low, [
    ['map_fragment', '{float mz=vn(vec2(vWP.x+vWP.z,vWP.y*.35)*.22)*.55+vn(vec2(vWP.x+vWP.z,vWP.y*.12)*1.3)*.45;diffuseColor.rgb*=.86+.26*mz;}'],
    ['metalnessmap_fragment', `float vidro=smoothstep(.55,.95,metalnessFactor);metalnessFactor*=1.-vidro;roughnessFactor=mix(roughnessFactor,.045,vidro);diffuseColor.rgb*=1.-vidro;
      vec2 cu=vUv*vec2(${larga ? '2.' : '4.'},4.),cel=floor(cu),pc=cu-cel;vec2 pz=floor(vUv*8.)+floor(vWP.xz*.02);float hs=vh(cel+floor(vWP.xz*.015)*17.);`],
    ['normal_fragment_maps', 'normal=normalize(mix(normal,geometryNormal,vidro)+(viewMatrix*vec4(vh(pz)-.5,vh(pz+9.)-.5,vh(pz+31.)-.5,0.)).xyz*.009*vidro);'],
    ['emissivemap_fragment', low ? 'totalEmissiveRadiance=vidro*(uAmb*.10+step(.58,hs)*uN*mix(vec3(1.,.62,.30),vec3(1.,.82,.58),fract(hs*7.))*.9);' : `if(vidro>.01){
      vec3 vd=normalize(vWP-cameraPosition),tn=normalize(cross(vec3(0.,1.,0.),vWN));vec3 r=vec3(dot(vd,tn)*${larga ? '.5' : '1.'},vd.y,max(.02,-dot(vd,vWN)));vec3 p=vec3(pc,0.);
      vec3 q=(step(vec3(0.),r)*vec3(1.,1.,1.7)-p)/(abs(r)+1e-4)*sign(r+1e-6);float t=min(q.x,min(q.y,q.z));vec3 w=p+r*t;float h2=fract(hs*13.7),h3=fract(hs*41.3);
      vec3 pare=mix(vec3(.62,.56,.47),mix(vec3(.45,.55,.58),vec3(.72,.66,.60),h3),h2),cr=pare;
      if(t==q.y)cr=r.y>0.?vec3(.78)+step(.35,w.x)*step(w.x,.65)*step(.5,w.z)*step(w.z,1.1)*2.2*step(.5,hs)*uN:mix(vec3(.22,.14,.09),vec3(.32,.30,.28),h2)*(.7+.3*step(.5,fract(w.x*6.)));
      else if(t==q.z){float qd=step(.22+h2*.2,w.x)*step(w.x,.55+h2*.2)*step(.48,w.y)*step(w.y,.78);cr=mix(cr,vec3(h3,.35+.3*h2,.55-.3*h3)*.7,qd);cr*=1.-.65*step(w.y,.30)*step(.12,w.x)*step(w.x,.88-h2*.3);}
      cr*=1.-.30*w.z/1.7;cr*=.55+.45*smoothstep(0.,.25,w.y);
      float cort=step(.45,h3)*(1.-step(.08+.26*h2,pc.x)*step(pc.x,.92-.26*h2));cr=mix(cr,mix(vec3(.80,.76,.68),vec3(.52,.55,.58),h2)*(.75+.25*sin(pc.x*70.)),cort*.9);
      float per=step(h2,.35)*step(1.-.18-h3*.6,pc.y);cr=mix(cr,vec3(.74,.71,.65)*(.72+.28*step(.35,fract(pc.y*26.))),per);
      float acesa=step(.56,hs)*uN;vec3 luz=mix(vec3(1.,.58,.27),mix(vec3(1.,.80,.55),vec3(.70,.84,1.),step(.86,h2)),h3)*(.55+.75*h2);
      float lod=smoothstep(.25,.9,max(fwidth(cu.x),fwidth(cu.y)));cr=mix(cr,pare*.6,lod);
      totalEmissiveRadiance=vidro*cr*(uAmb*(.34-.20*w.z/1.7*(1.-cort))+acesa*luz*1.15);}`],
    ['lights_physical_fragment', 'material.specularColor=mix(material.specularColor,vec3(.115,.128,.138),vidro);'],
  ]); };
  /* mar: duas ondulações cruzadas, raso claro perto da areia e fundo escuro */
  function mar(normal, xAreia) {
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .09, metalness: 0, normalMap: normal, envMapIntensity: 1.25 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, G, { uX: { value: xAreia } }); s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = 'varying vec3 vWP;uniform float uT,uX,uN;\n' + s.fragmentShader.replace('#include <map_fragment>', `float fun=smoothstep(0.,130.,vWP.x-uX);diffuseColor.rgb=mix(vec3(.08,.34,.34),vec3(.004,.050,.085),pow(fun,.5))*(1.-.86*uN);
        float on=sin((vWP.x-uX)*.42+uT*.9+sin(vWP.z*.05)*2.2+sin(vWP.z*.17)*.6);float esp=smoothstep(.86,.99,on)*(1.-smoothstep(4.,34.,vWP.x-uX));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86),esp*.8+.7*(1.-smoothstep(0.,2.2+on,vWP.x-uX)));`)
        .replace('#include <normal_fragment_maps>', `{vec3 a=texture2D(normalMap,vWP.xz*.045+uT*vec2(.012,.007)).xyz*2.-1.,b=texture2D(normalMap,vWP.xz*.013-uT*vec2(.004,.006)).xyz*2.-1.,c=texture2D(normalMap,vWP.xz*.21+uT*vec2(-.03,.024)).xyz*2.-1.;
        float lj=length(vWP-cameraPosition),k=mix(.55,.13,smoothstep(40.,700.,lj));vec2 n=(a.xy+b.xy*1.2+c.xy*.5*(1.-smoothstep(60.,220.,lj)))*k;normal=normalize((viewMatrix*vec4(n.x,1.,n.y,0.)).xyz);}`); };
    m.customProgramCacheKey = () => 'mar'; return m;
  }

  /* ---------- céu ---------- */
  const CEU = `varying vec3 d;uniform vec3 sd,md,hz,zen,hor,glow;uniform float env,t,nt,ld,cob;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.62,1.18,-1.18,1.62)*p+7.1;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sd),0.),m=max(dot(v,md),0.);
      vec3 c=mix(hor,zen,1.-exp(-y*3.1));c+=glow*(pow(s,5.)*.34*(1.-y)+pow(s,42.)*.9)+vec3(.30,.38,.55)*pow(m,90.)*.35*nt;
      float cl=0.;
      if(v.y>.012){vec2 p=v.xz/(v.y+.14)*1.15+t*.004;float w=fbm(p*.7+3.),f=fbm(p+w*.7);cl=smoothstep(cob,cob+.21,f)*smoothstep(.012,.16,v.y);
        float g=fbm(p+w*.7+sd.xz*.16),lit=clamp((f-g)*3.6+.62,0.,1.),gr=smoothstep(cob,cob+.42,f);
        vec3 dark=mix(mix(hor,zen,.35)*.78+glow*.10,vec3(.018,.022,.038),nt),lt=mix(vec3(1.32,1.28,1.24)*mix(vec3(1.),glow+.35,.55)+glow*pow(s,10.)*1.4,vec3(.07,.08,.12),nt);
        if(env<.5&&nt>.05){vec2 q=v.xz/(v.y+.35)*95.;vec2 id=floor(q);float r=h(id);if(r>.965)c+=vec3(.8,.88,1.)*smoothstep(.45,1.,nt)*smoothstep(.45,.0,length(fract(q)-.5))*(r-.965)*26.*(.7+.3*sin(t*3.+r*900.))*smoothstep(.05,.3,v.y);}
        c=mix(c,mix(lt,dark,clamp(gr*.85-lit*.55+.12,0.,1.)),cl*.93);
        float ci=fbm(vec2(p.x*.35+p.y*.2,p.y*1.9)*.8+20.);c=mix(c,lt*.92,smoothstep(.52,.85,ci)*.30*smoothstep(.1,.4,v.y)*(1.-cl));}
      c+=vec3(1.,.90,.74)*smoothstep(.99955,.99985,s)*step(0.,sd.y+.03)*(env>.5?10.:38.)*(1.-cl*.9);
      c+=vec3(.85,.9,1.)*smoothstep(.99955,.9997,m)*nt*(1.-cl*.8)*(.75+.35*n(v.xy*160.))*1.6;
      if(env>.5)c=mix(c,hor*.24+vec3(.16,.125,.115)*nt,smoothstep(.0,-.12,v.y));else c=mix(c,hor,smoothstep(.03,.0,v.y)*.9);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      if(ld>.5&&env<.5)gl_FragColor.rgb=mix(gl_FragColor.rgb,hz,smoothstep(.13,.0,v.y));}`;

  /* ---------- fachadas desenhadas: 4 janelas x 4 andares = 12 m ---------- */
  function pintaFachada(kind, surface, rnd, pick, rm) {
    return surface((c, h, r) => {
      const all = (x, y, w, hh, col, ht, ro) => { c.fillStyle = col; c.fillRect(x, y, w, hh); if (ht) { h.fillStyle = ht; h.fillRect(x, y, w, hh); } if (ro) { r.fillStyle = ro; r.fillRect(x, y, w, hh); } }, vid = (x, y, w, hh) => all(x, y, w, hh, '#20282e', '#3c3c3c', rm(.05, 1)), somb = (x, y, w, hh, a) => { const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, `rgba(10,12,16,${a})`); g.addColorStop(1, 'rgba(10,12,16,0)'); c.fillStyle = g; c.fillRect(x, y, w, hh); };
      const caix = (x, y, w, hh, cor, e = 3, mei = true) => { for (const [a, b, d, f] of [[x, y, w, e], [x, y + hh - e, w, e], [x, y, e, hh], [x + w - e, y, e, hh], ...(mei ? [[x + w / 2 - e / 2, y, e, hh]] : [])]) all(a, b, d, f, cor, '#6a6a6a', rm(.45)); };
      all(0, 0, 512, 512, '#ddd8cf', '#808080', rm(.88));
      if (kind === 'tijolo' || kind === 'tijoloClaro') { const [cr, cg, cb] = kind === 'tijolo' ? [156, 88, 66] : [196, 168, 140]; all(0, 0, 512, 512, kind === 'tijolo' ? '#a3978a' : '#b9ae9f', '#6c6c6c'); for (let y = 0, k = 0; y < 512; y += 4.571, k++) for (let x = -(k % 2) * 5.33; x < 512; x += 10.667) { const v = rnd(.76, 1.12), q = rnd(-8, 8); c.fillStyle = `rgb(${cr * v + q | 0},${cg * v | 0},${cb * v | 0})`; c.fillRect(x, y, 9.8, 3.8); h.fillStyle = `rgb(${118 + v * 14 | 0},0,0)`; h.fillRect(x, y, 9.8, 3.8); } }
      else for (let i = 0; i < 2600; i++) { const x = Math.random() * 512, y = Math.random() * 512; h.fillStyle = `rgba(${Math.random() < .5 ? 0 : 255},128,128,.10)`; h.fillRect(x, y, rnd(1, 5), rnd(1, 4)); }
      for (let f = 0; f < 4; f++) { const y0 = f * 128;
        if (kind === 'faixa') { vid(0, y0 + 30, 512, 66); all(0, y0 + 96, 512, 7, '#c9c4ba', '#c8c8c8', rm(.8)); somb(0, y0 + 103, 512, 16, .35); somb(0, y0 + 30, 512, 12, .5); for (let b = 0; b < 8; b++) all(b * 64 - 2, y0 + 30, 4, 66, '#33383d', '#8a8a8a', rm(.4)); for (let b = 0; b < 4; b++) all(b * 128 - .8, y0, 1.6, 30, '#8f8a82', '#505050'); }
        if (kind === 'deco') { for (const q of [6, 12, 18]) all(0, y0 + q, 512, 2, '#b9b3a8', '#555555'); all(0, y0 + 112, 512, 9, '#f4f1ea', '#c4c4c4', rm(.8)); somb(0, y0 + 121, 512, 7, .3); }
        for (let b = 0; b < 4; b++) { const x0 = b * 128;
          if (kind === 'vidro') { all(x0, y0, 128, 128, '#3a4249', '#808080', rm(.35, .4)); vid(x0 + 2.5, y0 + 2, 60, 88); vid(x0 + 65.5, y0 + 2, 60, 88); vid(x0 + 2.5, y0 + 94, 60, 32); vid(x0 + 65.5, y0 + 94, 60, 32); }
          else if (kind === 'hotel') { const x = x0 + 10, y = y0 + 20; all(x - 4, y - 4, 116, 104, '#cfc9be', '#5c5c5c'); vid(x, y, 108, 88); caix(x, y, 108, 88, '#eceae4', 3); somb(x, y, 108, 34, .75);
            all(x0 + 2, y0 + 108, 124, 11, '#f6f4ee', '#e6e6e6', rm(.8)); somb(x0 + 2, y0 + 119, 124, 9, .5); all(x0 + 2, y0 + 72, 124, 4, '#f2f0ea', '#e0e0e0', rm(.4, .2)); if (f % 2) for (let k = 0; k < 21; k++) all(x0 + 4 + k * 6, y0 + 76, 2, 32, '#efece6', '#dcdcdc', rm(.5)); else { c.fillStyle = 'rgba(150,190,196,.55)'; c.fillRect(x0 + 3, y0 + 76, 122, 32); r.fillStyle = rm(.12, .3); r.fillRect(x0 + 3, y0 + 76, 122, 32); } if (Math.random() < .3) { c.fillStyle = pick(['#3f6b35', '#547d3c', '#2f5a34']); for (let k = 0; k < 16; k++) c.fillRect(x0 + rnd(8, 40), y0 + rnd(58, 78), 5, 12); } }
          else if (kind !== 'faixa') { const deco = kind === 'deco', w = deco ? 74 : 58, hh = deco ? 72 : 80, x = x0 + 64 - w / 2, y = y0 + (deco ? 32 : 24), cor = deco ? '#f7f5ef' : '#e6e0d5';
            all(x - 6, y - 7, w + 12, hh + 13, cor, '#a4a4a4', rm(.8)); if (!deco) all(x - 6, y - 13, w + 12, 7, '#cbbfae', '#bdbdbd'); all(x - 10, y + hh + 4, w + 20, 6, cor, '#e4e4e4', rm(.8)); somb(x - 10, y + hh + 10, w + 20, 10, .42);
            vid(x, y, w, hh); caix(x, y, w, hh, deco ? '#e9f0ee' : pick(['#f0ece4', '#f0ece4', '#3a3d40']), 3); if (!deco) all(x, y + hh * .48, w, 3, '#e8e4dc', '#6a6a6a', rm(.45)); somb(x, y, w, 15, .7);
            if (deco) { all(x - 14, y - 15, w + 28, 7, '#fbf9f4', '#f4f4f4', rm(.8)); somb(x - 14, y - 8, w + 28, 9, .45); }
            for (let s = 0; s < 4; s++) { const sx = x + rnd(-6, w), g = c.createLinearGradient(0, y + hh + 10, 0, y + hh + 38); g.addColorStop(0, 'rgba(50,42,34,.20)'); g.addColorStop(1, 'rgba(50,42,34,0)'); c.fillStyle = g; c.fillRect(sx, y + hh + 10, rnd(2, 6), 28); }
            if (Math.random() < .12) { all(x + 6, y + hh - 22, 32, 22, '#cfcec8', '#f0f0f0', rm(.6)); c.fillStyle = '#7c7c78'; for (let k = 0; k < 5; k++) c.fillRect(x + 9, y + hh - 18 + k * 3.6, 26, 1.4); } }
        } }
    }, { normal: 2.4, dirt: kind === 'vidro' ? .06 : .16, grain: .07, bump: kind === 'vidro' ? 0 : .06, hd: true });
  }

  /* ---------- imagem final ---------- */
  function Imagem(scene, camera, city) {
    const HF = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, SD = { ...HF, depthBuffer: false }, size = new T.Vector2(), gl2 = renderer.capabilities.isWebGL2;
    const main = gl2 ? new T.WebGLMultisampleRenderTarget(4, 4, HF) : new T.WebGLRenderTarget(4, 4, HF); if (gl2) main.samples = low || toque || devicePixelRatio > 1.4 ? 2 : 4; /* telas densas já escondem o serrilhado: duas amostras bastam e custam bem menos memória de vídeo */ main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    const rt = o => new T.WebGLRenderTarget(4, 4, o), aoA = rt({ ...SD, type: T.UnsignedByteType }), aoB = rt({ ...SD, type: T.UnsignedByteType }), raio = rt(SD), ldr = rt({ ...SD, type: T.UnsignedByteType }), B = Array.from({ length: low ? 4 : 6 }, () => rt(SD));
    const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
    const pass = (fs, u, o = {}) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + fs }), v = value => ({ value });
    const iP = v(new T.Matrix4()), PM = v(new T.Matrix4()), iV = v(new T.Matrix4()), px = v(new T.Vector2()), as = v(1), dp = v(main.depthTexture), IGN = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}', POS = 'uniform sampler2D dp;uniform mat4 iP;vec3 pos(vec2 q){vec4 k=iP*vec4(vec3(q,texture2D(dp,q).x)*2.-1.,1.);return k.xyz/k.w;}';
    const ao = pass(`${POS}${IGN}uniform mat4 PM;uniform vec2 px;uniform float as;void main(){if(texture2D(dp,u).x>.9999){gl_FragColor=vec4(1.);return;}
      vec3 p=pos(u),a=pos(u+vec2(px.x,0.))-p,b=p-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-p,e=p-pos(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float R=1.5+.02*-p.z,rs=min(.22,R*PM[1][1]*.5/-p.z),an=ign(gl_FragCoord.xy)*6.2832,o=0.;for(int i=0;i<10;i++){float f=float(i),r=(f+.6)/10.;r*=r;vec2 k=vec2(cos(an+f*2.4),sin(an+f*2.4))*(.03+r)*rs;vec3 w=pos(u+k*vec2(1./as,1.))-p;float l=dot(w,w);o+=max(0.,1.-l/(R*R))*max(0.,dot(w,n)/sqrt(l+1e-5)-.07-.0006*-p.z);}
      gl_FragColor=vec4(vec3(clamp(1.-o*2.3/10.,0.,1.)),1.);}`, { dp, iP, PM, px, as });
    const aoBl = pass(`${POS}uniform sampler2D t;uniform vec2 px;void main(){float z=pos(u).z,s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=u+(vec2(float(x),float(y))+.5)*px;float k=exp(-abs(pos(q).z-z)*6./(1.+.05*-z))+1e-4;s+=texture2D(t,q).x*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`, { dp, iP, t: v(aoA.texture), px });
    const corta = pass('uniform sampler2D t;uniform float th;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(24.));float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th*.6,th*1.8,m),1.);}', { t: v(main.texture), th: v(1.3) });
    const desce = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*4.;for(int i=0;i<4;i++){vec2 q=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=texture2D(t,u+q*px).rgb;}gl_FragColor=vec4(c/8.,1.);}', { t: v(null), px: v(new T.Vector2()) });
    const sobe = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 q=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=texture2D(t,u+q*px).rgb/6.;}c+=(texture2D(t,u+vec2(px.x*2.,0.)).rgb+texture2D(t,u-vec2(px.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,px.y*2.)).rgb+texture2D(t,u-vec2(0.,px.y*2.)).rgb)/12.;gl_FragColor=vec4(c*.85,1.);}', { t: v(null), px: v(new T.Vector2()) }, { transparent: true, blending: T.AdditiveBlending });
    const rays = pass(`uniform sampler2D dp,t;uniform vec2 sol;uniform float as;${IGN}void main(){vec2 dd=(sol-u)/18.,q=u+dd*ign(gl_FragCoord.xy);float s=0.,w=1.;for(int i=0;i<18;i++){vec2 k=(q-sol)*vec2(as,1.);s+=step(.9999999,texture2D(dp,q).x)*w*exp(-dot(k,k)*5.);w*=.936;q+=dd;}gl_FragColor=vec4(vec3(s/12.5),1.);}`, { dp, t: v(null), sol: v(new T.Vector2()), as });
    const fim = pass(`${POS}${IGN}uniform sampler2D t,g,ao,ry;uniform mat4 iV;uniform vec3 sd,hor,zen,glow,cam;uniform float bl,gl,as,ex,den,alt,aoF,ryF,nt,poD,poY;uniform vec3 poC;
      vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
      void main(){vec2 q=u-vec2(.5,.47);float r=length(q*vec2(as,1.)),k=smoothstep(.22,.85,r)*bl;vec3 c=texture2D(t,u).rgb;
        if(k>.002){float j=ign(gl_FragCoord.xy);c=vec3(0.);for(int i=0;i<12;i++)c+=min(texture2D(t,vec2(.5,.47)+q*(1.-k*.16*(float(i)+j)/12.)).rgb,vec3(20.));c/=12.;}
        float d=texture2D(dp,u).x;if(d<.9999999){float o=texture2D(ao,u).x;c*=mix(vec3(1.),mix(vec3(o),vec3(1.),c/(c+1.)*.35),aoF);
          vec3 w=(iV*vec4(pos(u),0.)).xyz;float L=length(w);vec3 e=w/L;float hy=e.y*L*alt;float f=den*L*exp(-max(cam.y+20.,0.)*alt)*(abs(hy)<.001?1.:(1.-exp(-hy))/hy);f=max(1.-exp(-min(f,6.)),smoothstep(700.,2100.,L));
          float s=max(dot(e,sd),0.);vec3 fc=mix(hor,zen,.16)*.92+glow*(pow(s,5.)*.34+pow(s,42.)*.35);c=mix(c,fc,f);}
        if(poD>.0001){vec3 w=(iV*vec4(pos(u),0.)).xyz;float L=length(w);vec3 e=w/L;L=min(L,240.);float an=atan(e.x,e.z),nz=sin(an*9.+cam.z*.13)*.5+sin(an*21.-cam.z*.21+e.y*13.)*.3+sin(an*4.+e.y*17.)*.4;float h=clamp(1.-(cam.y+e.y*L*.5-poY)/42.,.12,1.);float g1=1.-exp(-L*poD*h*(1.+.22*nz));float s1=max(dot(e,sd),0.);c=mix(c,poC*(.60+.75*pow(s1,4.)+.30*max(e.y,0.)),g1);}
        c+=texture2D(ry,u).r*ryF*glow;c+=texture2D(g,u).rgb*gl;c=aces(c*ex/.6);
        float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.11-.04*nt);c=mix(c*vec3(.99,.995,1.015),c*vec3(1.02,1.,.978),smoothstep(.05,.7,l));
        c*=1.-.24*smoothstep(.5,1.2,r);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c=mix(c,c*c*(3.-2.*c),.20);gl_FragColor=vec4(c,1.);}`,
      { dp, iP, iV, t: v(main.texture), g: v(B[0].texture), ao: v(aoB.texture), ry: v(raio.texture), sd: city.U.sd, hor: city.U.hor, zen: city.U.zen, glow: city.U.glow, cam: v(camera.position), bl: v(0), gl: v(.1), as, ex: v(1), den: v(.0016), alt: v(.012), aoF: v(1), ryF: v(0), nt: city.U.nt, poD: v(0), poY: v(0), poC: v(new T.Color()) });
    const suave = pass(`uniform sampler2D t;uniform vec2 px;uniform float s,nit;${IGN}float L(vec3 c){return dot(c,vec3(.299,.587,.114));}void main(){vec3 m=texture2D(t,u).rgb,a=texture2D(t,u+vec2(-1.,-1.)*px).rgb,b=texture2D(t,u+vec2(1.,-1.)*px).rgb,c=texture2D(t,u+vec2(-1.,1.)*px).rgb,e=texture2D(t,u+px).rgb;float lm=L(m),la=L(a),lb=L(b),lc=L(c),le=L(e),mn=min(lm,min(min(la,lb),min(lc,le))),mx=max(lm,max(max(la,lb),max(lc,le)));vec3 o=m;
      if(mx-mn>max(.045,mx*.11)){vec2 d=vec2(-((la+lb)-(lc+le)),(la+lc)-(lb+le));float rd=max((la+lb+lc+le)*.03125,.0078);d=clamp(d/(min(abs(d.x),abs(d.y))+rd),-8.,8.)*px;vec3 A=.5*(texture2D(t,u-d/6.).rgb+texture2D(t,u+d/6.).rgb),Bb=A*.5+.25*(texture2D(t,u-d*.5).rgb+texture2D(t,u+d*.5).rgb);float lB=L(Bb);o=lB<mn||lB>mx?A:Bb;}else o=m+(m*4.-a-b-c-e)*nit;
      o+=(ign(gl_FragCoord.xy+s)-.5)*.014;gl_FragColor=vec4(o,1.);}`, { t: v(ldr.texture), px: v(new T.Vector2()), s: v(0), nit: v(.07) });
    let nivel = 2, qd = 0, escala = 1; /* escala: a cena é desenhada menor que a tela e ampliada no último passo, para manter os 60 quadros */ const draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(qs, oc); }, vs = new T.Vector3();
    function resize() { renderer.getDrawingBufferSize(size); size.x = Math.max(4, Math.round(size.x * escala)); size.y = Math.max(4, Math.round(size.y * escala)); main.setSize(size.x, size.y); ldr.setSize(size.x, size.y); const mw = Math.max(2, size.x >> 1), mh = Math.max(2, size.y >> 1); aoA.setSize(mw, mh); aoB.setSize(mw, mh); raio.setSize(Math.max(2, size.x >> 2), Math.max(2, size.y >> 2)); B.forEach((b, i) => b.setSize(Math.max(2, size.x >> (i + 1)), Math.max(2, size.y >> (i + 1)))); px.value.set(1 / mw, 1 / mh); as.value = size.x / size.y; suave.uniforms.px.value.set(1 / size.x, 1 / size.y); suave.uniforms.nit.value = .07 + (1 - escala) * .14; }
    function render(night, blur) {
      const ac = renderer.autoClear, sa = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(main); renderer.render(scene, camera); const calls = renderer.info.render.calls; renderer.shadowMap.autoUpdate = false;
      iP.value.copy(camera.projectionMatrixInverse); PM.value.copy(camera.projectionMatrix); iV.value.copy(camera.matrixWorld); const F = fim.uniforms;
      if (nivel > 1) { draw(ao, aoA); draw(aoBl, aoB); } F.aoF.value = nivel > 1 ? .92 : 0;
      const e = city.U.sd.value; vs.copy(e).multiplyScalar(500).add(camera.position).project(camera); const fr = camera.getWorldDirection(new T.Vector3()).dot(e), rf = nivel > 1 && fr > .1 && e.y > -.03 ? Math.min(1, (fr - .1) * 2) * city.raios : 0; F.ryF.value = rf; if (rf > .01) { rays.uniforms.sol.value.set(vs.x * .5 + .5, vs.y * .5 + .5); draw(rays, raio); }
      corta.uniforms.th.value = 1.5 - .75 * night; draw(corta, B[0]); for (let i = 1; i < B.length; i++) { desce.uniforms.t.value = B[i - 1].texture; desce.uniforms.px.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); draw(desce, B[i]); }
      renderer.autoClear = false; for (let i = B.length - 1; i > 0; i--) { sobe.uniforms.t.value = B[i].texture; sobe.uniforms.px.value.set(.5 / B[i].width, .5 / B[i].height); draw(sobe, B[i - 1]); } renderer.autoClear = ac;
      F.bl.value = blur; F.gl.value = .055 + .075 * night; F.ex.value = renderer.toneMappingExposure; F.den.value = city.neblina; { const p = city.poeira; F.poD.value = p ? p.d : 0; if (p) { F.poC.value.copy(p.c); F.poY.value = p.y; } } draw(fim, ldr); suave.uniforms.s.value = (qd = (qd + 1) % 64) * 5.6; draw(suave, null); renderer.shadowMap.autoUpdate = sa; return calls;
    }
    return { resize, render, set nivel(n) { nivel = n; }, get nivel() { return nivel; }, get escala() { return escala; }, set escala(v) { v = Math.max(.4, Math.min(1, v)); if (v === escala) return; escala = v; resize(); }, get pixels() { return main.width * main.height; } };
  }
  return { G, superficie, fachada, mar, CEU, pintaFachada, Imagem };
};
