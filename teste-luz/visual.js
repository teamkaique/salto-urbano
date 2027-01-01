/* Visual: o que deixa a imagem próxima de uma foto.
   - sombra em duas distâncias (perto, nítida; longe, cobre a cidade)
   - janelas com sala de verdade atrás do vidro, calculada no próprio desenho
   - manchas grandes e poças que quebram a repetição das texturas
   - imagem em alta faixa de luz: oclusão, neblina com sol, raios, brilho, tom de filme e suavização */
window.Visual = function (T, renderer, low, ultra) {
  const SC = T.ShaderChunk, toque = matchMedia('(pointer:coarse)').matches;
  /* toda troca de texto dentro dos desenhos do Three passa por aqui: se o pedaço procurado não estiver lá, avisa em vez de falhar calada */
  const troca = (t, de, para, onde) => { if (!t.includes(de)) { console.error('[troca] não encaixou: ' + onde); return t; } return t.replace(de, () => para); }, AMB = 'vec3 luzAmb(vec3 nv){vec3 n=(vec4(nv,0.)*viewMatrix).xyz;float s=max(dot(n,uSol)*.5+.5,0.);return 3.1416*(mix(uHor*.24+vec3(.16,.125,.115)*uN,mix(uHor,uZen,.36)*(1.-.12*uN)+vec3(.10,.10,.11)*(1.-uN),.5+.5*n.y)+uGlw*s*s*.22);}\n';
  if (T.NOVO) T.NOVO.pedacos(SC, low, toque, ultra); /* teste do motor novo: as mesmas trocas, escritas para ele (testes/motor) */ else {
  /* superfície fosca (reboco, concreto, asfalto) não mostra reflexo: usa a luz do céu que já foi lida, em vez de buscar o reflexo ponto a ponto. Vidro, metal e piso molhado continuam refletindo */
  { /* o comentário dentro do texto só existe na versão completa do three; na reduzida, que é a do jogo, ele não está lá */ const a = (/radiance \+= getLightProbeIndirectRadiance\([^;]*;/.exec(SC.lights_fragment_maps) || [''])[0]; if (a) SC.lights_fragment_maps = SC.lights_fragment_maps.replace(a, `#if defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV ) && defined( RE_IndirectDiffuse )\n\t{\n\t#ifdef SEM_REFLEXO\n\tfloat fosco = 1.;\n\t#else\n\tfloat fosco = smoothstep( .62, .78, material.specularRoughness );\n\t#endif\n\tif ( fosco < 1. ) radiance += getLightProbeIndirectRadiance( geometry.viewDir, geometry.normal, material.specularRoughness, maxMipLevel ) * ( 1. - fosco ); radiance += iblIrradiance * RECIPROCAL_PI * fosco; }\n\t#else\n\t${a}\n\t#endif`); else console.error('[troca] não encaixou: lights_fragment_maps: reflexo fosco'); }
  /* fachada do celular e mar: a luz que vem do céu inteiro também é conta (luzAmb), no lugar das leituras do ambiente */
  { const a = (/iblIrradiance \+= getLightProbeIndirectIrradiance\([^;]*;/.exec(SC.lights_fragment_maps) || [''])[0]; if (a) SC.lights_fragment_maps = SC.lights_fragment_maps.replace(a, `#ifdef SEM_REFLEXO\n\tiblIrradiance += luzAmb( geometry.normal );\n\t#else\n\t${a}\n\t#endif`); else console.error('[troca] não encaixou: lights_fragment_maps: luz do céu por conta'); }
  /* rugosidade e metal vêm da mesma imagem: lê uma vez só. Se algum material usar imagens diferentes, a leitura separada continua valendo */
  SC.metalnessmap_fragment = 'float metalnessFactor = metalness;\n#ifdef USE_METALNESSMAP\n#if defined( USE_ROUGHNESSMAP ) && ! defined( METAL_SEPARADO )\nmetalnessFactor *= texelRoughness.b;\n#else\nmetalnessFactor *= texture2D( metalnessMap, vUv ).b;\n#endif\n#endif';
  /* perto do objeto a borda é nítida; longe dele, larga. Primeiro acha a altura de quem faz a sombra, depois abre o filtro na mesma medida */
  /* versão leve, para folhagem: três leituras em vez de quarenta. Quem quer usa #define SOMBRA_LEVE no material */
  SC.shadowmap_pars_fragment = troca(SC.shadowmap_pars_fragment, '#ifdef USE_SHADOWMAP', `#ifdef USE_SHADOWMAP
    #ifdef SOMBRA_LEVE
    float sombraLeve( sampler2D mapa, vec2 tam, float vies, vec4 co, float raio ) {
      co.xyz /= co.w; co.z += vies; if ( co.z > 1. || any( lessThan( co.xy, vec2( 0. ) ) ) || any( greaterThan( co.xy, vec2( 1. ) ) ) ) return 1.;
      float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2832, s = 0.; for ( int i = 0; i < 3; i ++ ) { float a = g + float( i ) * 2.0944; s += step( co.z, unpackRGBAToDepth( texture2D( mapa, co.xy + vec2( cos( a ), sin( a ) ) * raio / tam ) ) ); } return s / 3.;
    }
    #endif
    /* sombra de longe no celular: quatro leituras com transição suave, no lugar de vinte e uma */
    float sombraLonge( sampler2D mapa, vec2 tam, float vies, vec4 co ) {
      co.xyz /= co.w; co.z += vies; if ( co.z > 1. || any( lessThan( co.xy, vec2( 0. ) ) ) || any( greaterThan( co.xy, vec2( 1. ) ) ) ) return 1.;
      vec2 p = co.xy * tam - .5, f = fract( p ), t = 1. / tam, b = ( floor( p ) + .5 ) * t; f = f * f * ( 3. - 2. * f );
      return mix( mix( step( co.z, unpackRGBAToDepth( texture2D( mapa, b ) ) ), step( co.z, unpackRGBAToDepth( texture2D( mapa, b + vec2( t.x, 0. ) ) ) ), f.x ), mix( step( co.z, unpackRGBAToDepth( texture2D( mapa, b + vec2( 0., t.y ) ) ) ), step( co.z, unpackRGBAToDepth( texture2D( mapa, b + t ) ) ), f.x ), f.y );
    }`, 'shadowmap_pars_fragment: sombra leve e de longe');
  if (!low) SC.shadowmap_pars_fragment = troca(troca(SC.shadowmap_pars_fragment, '#ifdef USE_SHADOWMAP', `#ifdef USE_SHADOWMAP
    float sombraMacia( sampler2D mapa, vec2 tam, float vies, vec4 co, float luz ) {
      co.xyz /= co.w; co.z += vies; if ( co.z > 1. || any( lessThan( co.xy, vec2( 0. ) ) ) || any( greaterThan( co.xy, vec2( 1. ) ) ) ) return 1.;
      vec2 t = 1. / tam; float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2832, soma = 0., n = 0.;
      /* primeiro bem em volta: a sombra do pé e do corpo fica firme. Só se não houver nada, procura longe, por prédio ou viga lá em cima */
      for ( int i = 0; i < ${toque ? 5 : 6}; i ++ ) { float r = 2.4 * sqrt( ( float( i ) + .5 ) / ${toque ? '5.' : '6.'} ), a = g + float( i ) * 2.399963; float d = unpackRGBAToDepth( texture2D( mapa, co.xy + vec2( cos( a ), sin( a ) ) * r * t ) ); if ( d < co.z - r * 1.6e-4 ) { soma += d; n += 1.; } }
      if ( n < .5 ) for ( int i = 0; i < ${toque ? 6 : 8}; i ++ ) { float r = mix( 4., luz, ( float( i ) + .5 ) / ${toque ? '6.' : '8.'} ), a = g + float( i ) * 2.399963; float d = unpackRGBAToDepth( texture2D( mapa, co.xy + vec2( cos( a ), sin( a ) ) * r * t ) ); if ( d < co.z - r * 2.2e-4 ) { soma += d; n += 1.; } }
      if ( n < .5 ) return 1.; float ab = clamp( ( co.z - soma / n ) * luz * 3.4, 1.25, luz ), s = 0.;
      for ( int i = 0; i < SOMBRAS; i ++ ) { float r = sqrt( ( float( i ) + .5 ) / float( SOMBRAS ) ), a = g + float( i ) * 2.399963; s += step( co.z - r * ab * 1.8e-4, unpackRGBAToDepth( texture2D( mapa, co.xy + vec2( cos( a ), sin( a ) ) * r * t * ab ) ) ); }
      return s / float( SOMBRAS );
    }`, 'shadowmap_pars_fragment: sombra macia'), '#ifdef USE_SHADOWMAP', `#ifndef SOMBRAS\n#define SOMBRAS ${toque ? ultra ? 14 : 10 : ultra ? 26 : 14}\n#endif\n#ifdef USE_SHADOWMAP`, 'shadowmap_pars_fragment: quantidade de leituras');
  { // sombra em duas distâncias: luz 0 desenha perto, luz 1 (apagada) só empresta a sombra de longe
    const a = SC.lights_fragment_begin, i = a.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = a.indexOf('#endif', a.indexOf('#pragma unroll_loop_end', i)) + 6;
    if (i < 0 || !a.includes('RE_Direct( directLight, geometry, material, reflectedLight );')) console.error('[troca] não encaixou: lights_fragment_begin: sombra em duas distâncias'); else SC.lights_fragment_begin = a.slice(0, i).replace('getPointDirectLightIrradiance( pointLight, geometry, directLight );', /* lâmpada apagada: a conta inteira é pulada. O número de luzes não muda nunca, porque mudar obriga a placa a preparar todos os desenhos de novo, e isso trava a corrida */ 'if ( pointLight.color.r + pointLight.color.g + pointLight.color.b <= 0. ) { directLight.color = vec3( 0. ); directLight.visible = false; } else { getPointDirectLightIrradiance( pointLight, geometry, directLight ); }').replace(/RE_Direct\( directLight, geometry, material, reflectedLight \);/g, 'if ( directLight.visible ) { RE_Direct( directLight, geometry, material, reflectedLight ); }') + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
      DirectionalLight directionalLight = directionalLights[ 0 ];
      getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if ( directLight.visible && receiveShadow && dot( geometry.normal, directLight.direction ) > 0. ) { /* de costas para o sol já está no escuro: nem consulta */
        vec3 sq = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w; vec2 sb = abs( sq.xy - .5 ) * 2.;
        float sk = max( smoothstep( .80, .97, max( sb.x, sb.y ) ), step( .985, sq.z ) ), sh = 1.;
        #ifdef SOMBRA_LEVE
        if ( sk < 1. ) sh = sombraLeve( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, vDirectionalShadowCoord[ 0 ], 3.5 );
        #if NUM_DIR_LIGHT_SHADOWS > 1
        if ( sk > 0. ) sh = mix( sh, sombraLeve( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, vDirectionalShadowCoord[ 1 ], 1.2 ), sk );
        #endif
        #else
        if ( sk < 1. ) sh = ${low ? 'getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] )' : 'sombraMacia( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, vDirectionalShadowCoord[ 0 ], 26. )'}; // directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
        #if NUM_DIR_LIGHT_SHADOWS > 1
        ${low ? /* a sombra dos prédios não cai no caminho da corrida (12 m no meio da cidade): ele fica sempre no sol, para se ler bem onde pisar */ 'sh = mix( sh, 1., sk ); float foraR = smoothstep( 9., 14., abs( cameraPosition.x - dot( viewMatrix[ 0 ].xyz, vViewPosition ) ) ); if ( foraR > 0. ) sh = min( sh, mix( 1., sombraLonge( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, vDirectionalShadowCoord[ 1 ] ), foraR ) );' : `if ( sk > 0. ) sh = mix( sh, ${toque ? 'sombraLonge( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, vDirectionalShadowCoord[ 1 ] )' : 'getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] )'}, sk );`}
        #endif
        #endif
        directLight.color *= sh;
      }
      #endif
      RE_Direct( directLight, geometry, material, reflectedLight );
    #endif` + a.slice(j);
  }
  }

  if (window.MotorLuz) MotorLuz.visual(T, SC, low); /* teste da luz nova (testes/motor/luz.js): no jogo normal esse nome não existe */

  /* ---------- materiais que conhecem a posição no mundo ---------- */
  const tx = Texturas(T, renderer, low), G = { uN: { value: 0 }, uT: { value: 0 }, uAmb: { value: new T.Color(.3, .35, .4) }, uVao: { value: 0 }, uPino: { value: 0 }, /* 1: sol a pino, que lava de branco o que é claro e está deitado */ uGas: { value: 0 }, /* desgaste das peças lisas: 0 desligado, .5 sem ler textura (nível fraco), 1 inteiro */ /* 1: cidade vista dos telhados, com a rua escura lá embaixo */ uMol: { value: 0 }, tRu: { value: tx.ruido }, uCubo: { value: null }, uCuP: { value: new T.Vector3() }, uCuK: { value: 0 } };
  /* subsolo: as lâmpadas mais próximas iluminam parede e água dentro do próprio desenho, com brilho na superfície molhada; as três primeiras são luzes de verdade e não entram aqui */
  const NL = low ? 5 : ultra && !toque ? 14 : 10; G.uLamP = { value: Array.from({ length: NL }, () => new T.Vector4(0, -9999, 0, 1)) }; G.uLamC = { value: Array.from({ length: NL }, () => new T.Vector3()) }; G.uAgY = { value: -999 };
  const LAMC = `uniform vec4 uLamP[${NL}];uniform vec3 uLamC[${NL}];uniform float uAgY;\n`, LAM = `#include <lights_fragment_end>
    {vec3 nW=normalize((vec4(geometry.normal,0.)*viewMatrix).xyz),vW=normalize(cameraPosition-vWP),so=vec3(0.),sp=vec3(0.);float gl=max(roughnessFactor*roughnessFactor,.012),br=2./(gl*gl)-2.;
      for(int i=0;i<${NL};i++){vec3 d=uLamP[i].xyz-vWP;float r=length(d),a=1.-r/uLamP[i].w;if(a>0.){d/=r;a=pow(a,1.6)*max(dot(nW,d),0.);so+=uLamC[i]*a;vec3 h=normalize(d+vW);sp+=uLamC[i]*a*pow(max(dot(nW,h),1e-3),br)*(br+8.)*.039;}}
      CAUSTICA
      reflectedLight.directDiffuse+=so*material.diffuseColor;reflectedLight.directSpecular+=min(sp*material.specularColor,vec3(9.));}`;
  /* luz que a água devolve para a parede, tremendo */
  const CAUS = low ? '' : `float cy=vWP.y-uAgY;if(cy>.02&&cy<3.4){vec2 cu=abs(nW.y)>.6?vWP.xz:vec2(vWP.x+vWP.z,vWP.y*.7);float q1=texture2D(tRu,cu*.055+uT*vec2(.011,.007)).r,q2=texture2D(tRu,cu*.071-uT*vec2(.009,.012)).r;float ca=pow(clamp(1.-abs(q1+q2-1.)*3.6,0.,1.),5.);so*=1.+ca*1.5*(1.-cy/3.4);}`;
  const RUIDO = `varying vec3 vWP,vWN;uniform float uN,uT,uMol,uPino;uniform vec3 uAmb;uniform sampler2D tRu;
    float vh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float vn(vec2 p){return texture2D(tRu,p*.03125).g;}
    vec2 anel(vec2 p,float s){vec2 i=floor(p),f=fract(p)-.5;float h=vh(i+s),t=fract(uT*(.8+.5*h)+h*7.);vec2 c=(vec2(vh(i+3.1+s),vh(i+9.7+s))-.5)*.5,d=f-c;float l=length(d);return d/(l+1e-3)*sin((l-t*.42)*62.)*smoothstep(.05,.0,abs(l-t*.42))*(1.-t);}\n`;
  function mundo(m, chave, frag, un) {
    m.onBeforeCompile = s => { Object.assign(s.uniforms, G, un); s.vertexShader = 'varying vec3 vWP,vWN;\n' + troca(s.vertexShader, '#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);', chave + ': posição no mundo'); let f = s.fragmentShader; for (const [a, b, fora] of frag) { const k = `#include <${a}>`; f = troca(f, k, fora ? b : `${k}\n${b}`, chave + ': ' + a); } f = RUIDO + (un && un.cab || '') + f; s.fragmentShader = window.MotorLuz ? MotorLuz.material(chave, f) : f; };
    m.customProgramCacheKey = () => chave; return m;
  }
  /* sol do meio-dia em piso claro: a cor desce um pouco e o desenho da textura ganha contraste, para a laje não virar um branco só. Com o sol baixo não muda nada */
  const PINO = 'if(uPino>0.){float pi=uPino*smoothstep(.55,.95,vWN.y),lu=max(dot(diffuseColor.rgb,vec3(.3,.59,.11)),.02);diffuseColor.rgb*=mix(1.,clamp(pow(lu/.30,.85),.35,1.35)*min(1.,.30/max(lu,.30)*.55+.19),pi);}';
  /* água: poças rasas nos baixios, com anéis das gotas; o que é poroso escurece e o que é liso espelha */
  const MOLHA = `float chao=smoothstep(.7,.95,vWN.y),poca=0.;if(uMol>0.){float pn=texture2D(tRu,vWP.xz*.021+.31).r*.72+texture2D(tRu,vWP.xz*.083).r*.28;poca=chao*uMol*smoothstep(.50,.59,pn);}diffuseColor.rgb*=1.-.46*max(poca,uMol*.75);`, SECA = `roughnessFactor=mix(roughnessFactor*(1.-.42*uMol),.03,poca);`, PLANA = `normal=normalize(mix(normal,geometryNormal,poca*.97));${low ? '' : 'if(poca>.2&&uMol>.9){vec2 an=anel(vWP.xz*2.6,0.)+anel(vWP.xz*1.7+4.,5.);normal=normalize(normal+(viewMatrix*vec4(an.x,0.,an.y,0.)).xyz*.16*poca);}'}`;
  const superficie = m => mundo(m, 'sup', [
    ['map_fragment', `{float mz=texture2D(tRu,vWP.xz*.0061+vWP.y*.004).r*.6+texture2D(tRu,vec2(vWP.x+vWP.z*.6,vWP.z-vWP.x*.4+vWP.y*1.7)*.021).r*.4;diffuseColor.rgb*=.80+.42*mz;}${MOLHA}`],
    ['roughnessmap_fragment', SECA], ['normal_fragment_maps', PLANA]]);

  /* ---------- material de foto: cor, relevo, aspereza e vãos. esc: repetições por unidade de uv (2 m na maioria das peças) ----------
     livre: a textura não tem desenho alinhado, então uma segunda leitura deslocada entra e sai por manchas, e a repetição some */
  function foto(nome, o = {}) {
    const f = o.tex || tx.foto(nome), m = new T.MeshStandardMaterial({ map: f.cor, normalMap: f.nra, roughness: o.rug ?? 1, metalness: o.metal ?? 0, envMapIntensity: o.env ?? 1, color: o.cor ? new T.Color(o.cor).convertSRGBToLinear() : 0xffffff }), n = o.forca ?? 1; m.normalScale.set(n, n);
    return mundo(m, `foto${o.livre && !low ? 1 : 0}${o.ferro ? 1 : 0}${o.nerv ? 1 : 0}${o.lam ? 'L' + (o.dess || '') : ''}${o.limpo ? 'C' : ''}${o.gasto ? 'G' : ''}`, [
      ['map_fragment', `vec2 uF=vUv*uEsc;vec4 nra=texture2D(normalMap,uF),cf=texture2D(map,uF);
        ${o.livre && !low ? 'float tk=smoothstep(.40,.60,texture2D(tRu,uF*.19+.13).r);if(tk>.004){vec2 uB=uF*.93+vec2(.37,.61);vec4 nB=texture2D(normalMap,uB),cB=texture2D(map,uB);cf=mix(cf,cB,tk);nra=mix(nra,nB,tk);}' : ''}
        cf=mapTexelToLinear(cf);diffuseColor.rgb*=cf.rgb;{float mz=texture2D(tRu,vWP.xz*.0061+vWP.y*.004).r*.62+texture2D(tRu,vec2(vWP.x+vWP.z*.6,vWP.z-vWP.x*.4+vWP.y*1.7)*.021).r*.38;diffuseColor.rgb*=.74+.52*mz;}${MOLHA}
        ${o.gasto ? `/* parede de rua: escorrido de chuva, tinta descascada em placas e barro respingado no pé */ {float lat=1.-smoothstep(.35,.6,abs(vWN.y)),ax=abs(vWN.x)>.5?vWP.z:vWP.x,al=vWP.y-uPe,${low ? 'e1,e2,n3,n4;{vec2 qa=texture2D(tRu,vec2(ax*.23,vWP.y*.010)).rg,qb=texture2D(tRu,vec2(ax,vWP.y)*.053+.21).rg;e1=qa.x;e2=.36+.28*qa.y;n4=qb.x;n3=.36+.28*qb.y;}' : 'e1=texture2D(tRu,vec2(ax*.23,vWP.y*.010)).r,e2=texture2D(tRu,vec2(ax*.71+.3,vWP.y*.022)).r,n3=texture2D(tRu,vec2(ax,vWP.y)*.13).r,n4=texture2D(tRu,vec2(ax,vWP.y)*.047+.21).r;'}
        float tin=lat*smoothstep(.62,.66,n4*.62+n3*.38);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.365,.32)*(.75+.5*cf.g),tin*.85);diffuseColor.rgb*=1.-lat*.36*smoothstep(.52,.78,e1*.62+e2*.38);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.50,.40)+vec3(.022,.016,.010),lat*.80*smoothstep(1.35,0.,al+(n3-.5)*1.7)*step(-.6,al));}` : ''}
        ${PINO}
        ${o.lam ? `/* esgoto: escorridos na parede, faixa encharcada perto da água e limo */ float esc=(1.-chao)*smoothstep(.50,.74,texture2D(tRu,vec2((vWP.x+vWP.z)*.21,vWP.y*.012)).r*.72+texture2D(tRu,vec2((vWP.x-vWP.z)*.63,vWP.y*.03)).r*.28),um=smoothstep(1.05,.05,vWP.y-uAgY+(cf.r-.3)*.6)*step(-900.,uAgY),limo=um*smoothstep(.42,.66,texture2D(tRu,vWP.zy*.09+vWP.x*.07).r);float enc=clamp(max(esc*.75,um)+chao*.45*smoothstep(.40,.60,texture2D(tRu,vWP.xz*.045).r),0.,1.);${o.limpo ? 'enc*=.10;limo=0.;' : ''}${o.dess ? `diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,${(1 - o.dess).toFixed(2)});` : ''}diffuseColor.rgb*=1.-.52*enc;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,1.12,.50),limo*.8);` : ''}`, 1],
      ['roughnessmap_fragment', `float roughnessFactor=clamp(roughness*nra.b,.03,1.);${SECA}${o.lam ? 'roughnessFactor*=1.-.62*enc;' : ''}`, 1],
      ['metalnessmap_fragment', o.ferro ? 'float metalnessFactor=metalness*smoothstep(.55,.35,nra.b*roughness+.0);' : 'float metalnessFactor=metalness;', 1],
      ['normal_fragment_maps', `{vec3 mapN=vec3(nra.xy*2.-1.,0.);mapN.xy*=normalScale;${o.nerv ? 'float nv=fract(vUv.x*2.)-.5;mapN.x+=clamp(nv*24.,-1.,1.)*exp(-nv*nv*420.)*1.6;' : ''}mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);}${PLANA}`, 1],
      ['aomap_fragment', 'float vao=mix(nra.a,1.,poca);reflectedLight.indirectDiffuse*=vao;reflectedLight.indirectSpecular*=mix(vao*vao,1.,metalnessFactor*.5);reflectedLight.directDiffuse*=.5+.5*vao;', 1], ...(o.lam ? [['lights_fragment_end', LAM.replace('CAUSTICA', CAUS), 1]] : []),
    ], { uEsc: { value: o.esc ?? 1 }, uPe: { value: o.gasto === true ? -60 : o.gasto || 0 }, cab: 'uniform float uEsc' + (o.gasto ? ',uPe' : '') + ';\n' + (o.lam ? LAMC : '') });
  }
  /* água de canal: escura, com ondulação que corre no sentido da corrente, espuma e brilho de cada lâmpada. onda: a malha traz a quantidade de espuma em cada ponto */
  function canal(o = {}) {
    const m = new T.MeshStandardMaterial({ color: new T.Color(o.cor || '#20271c').convertSRGBToLinear(), roughness: .05, metalness: 0, envMapIntensity: 1.5 }), un = { uFlu: { value: new T.Vector2(...(o.flui || [0, .5])) }, uOnd: { value: o.forca ?? .5 }, uEsp: { value: o.espuma ?? .3 }, cab: 'uniform vec2 uFlu;uniform float uOnd,uEsp;' + (o.onda ? 'varying float vE;' : '') + '\n' + LAMC };
    mundo(m, 'canal' + (o.onda ? 1 : 0), [
      ['map_fragment', `vec2 fl=vWP.xz-uFlu*uT;float e1=texture2D(tRu,fl*.075).r,e2=texture2D(tRu,fl*.19+e1*.12+uT*.01).r,e3=texture2D(tRu,(vWP.xz-uFlu*uT*1.35)*.43).g;float es=smoothstep(.60-uEsp*.22,.82-uEsp*.12,e2*.72+e3*.28);
        ${o.onda ? 'es=clamp(max(es*.5,smoothstep(.12,.70,vE*.95+(e3-.5)*.62+(e2-.5)*.5)),0.,1.);' : 'es*=min(1.,uEsp*2.2)*.75;'}
        diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.7*e1),${o.onda ? 'vec3(.46,.47,.41)' : 'mix(vec3(.050,.055,.036),vec3(.46,.47,.41),smoothstep(.35,.85,uEsp))'},es);`, 1],
      ['roughnessmap_fragment', 'float roughnessFactor=mix(roughness,.62,es);', 1], ...(o.onda ? [['emissivemap_fragment', 'totalEmissiveRadiance+=vec3(.050,.058,.052)*es*(.35+e3);']] : []),
      ['normal_fragment_maps', `{float d=.09;vec2 a=vWP.xz*.34-uFlu*uT*.34,b=vWP.xz*vec2(1.05,.72)-uFlu*uT*.9+.37;
        #define HO(q) (texture2D(tRu,q*.31).r*.75+texture2D(tRu,q*.93).g*.42)
        float h0=HO(a)+HO(b)*.45;vec2 gd=vec2(HO(a+vec2(d,0.))+HO(b+vec2(d,0.))*.45-h0,HO(a+vec2(0.,d))+HO(b+vec2(0.,d))*.45-h0)/d;
        vec3 nw=normalize(${o.onda ? 'vWN' : 'vec3(0.,1.,0.)'}+vec3(-gd.x,0.,-gd.y)*uOnd*(1.+es*.8));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`, 1],
      ['lights_fragment_end', LAM.replace('CAUSTICA', ''), 1],
    ], un);
    if (o.onda) { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = 'attribute float aE;varying float vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aE;'); }; }
    m.un = un; return m;
  }
  /* peça de cor lisa gasta de sol e chuva. Cada ponto da malha traz onde está na face (q: distância do canto e tamanho da face, em metros), e daí sai a quina: tinta comida, com o metal ou a base aparecendo,
     ferrugem e sujeira que escorrem do alto, respingo no pé e cor queimada no topo. Uma leitura de ruído; no nível fraco, nenhuma.
     rm.z diz do que é feita: 1 metal pintado, 2 plástico, 3 madeira, cimento e barro, 4 metal nu; 0 fica como estava */
  const LISO = {
    vert: s => 'attribute vec4 rm,aQ;varying vec4 vRM,vQ;varying vec3 vL,vLn;\n' + s.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM=rm;vQ=aQ;vL=position;vLn=normal;'),
    frag: s => 'varying vec4 vRM,vQ;varying vec3 vL,vLn;uniform float uGas;uniform sampler2D tRu;float hL(float n){return fract(sin(n*12.9898)*43758.5453);}\n' + s.replace('#include <color_fragment>', `#include <color_fragment>
      float tipo=floor(vRM.z*4.+.5),rug=vRM.x,met=vRM.y;
      if(uGas>.1&&tipo>.5){vec3 an=abs(vLn);float deita=smoothstep(.55,.75,an.y),W=vQ.z,H=vQ.w;bool rolo=W>900.&&H<900.;vec2 q=rolo?vec2(vQ.x+W,vQ.y+W*.37):an.y>.6?vL.xz:an.x>an.z?vL.zy:vL.xy;
        vec2 g=vec2(.5);if(uGas>.9)g=texture2D(tRu,mat2(.42,.27,-.27,.42)*q).rg;/* de viés, para a mancha não voltar a cada dois metros ao longo da peça */
        float d=min(min(vQ.x,W-vQ.x),min(vQ.y,H-vQ.y)),mi=min(W,H),e=clamp(mi*(mi<.3&&tipo<1.5?.12:.34),.005,tipo<1.5?.085:.055);/* faixa estreita guarda a cor: a beirada amarela avisa onde a plataforma acaba */
        float k=(1.-clamp(d/e,0.,1.))*.66+(g.r-.5)*.85+(g.g-.5)*.30,fw=min(fwidth(k)*.6+.025,.10),quina=smoothstep(.40-fw,.40+fw,k)*step(d,900.)*clamp(e*1.6/(fwidth(vQ.x)+fwidth(vQ.y)+1e-4),0.,1.);/* de longe, quando a lasca é menor que um ponto da tela, ela some em vez de escurecer a peça */
        float falha=tipo<1.5&&mi>.3?smoothstep(.80,.84,g.r+(g.g-.5)*.12):0.;
        vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));
        /* sol: o que olha para cima perde a cor; no resto, só perto do alto */
        float sol=(vLn.y>.5?.34:.15+.20*(1.-deita)*clamp(vQ.y/max(H,.1),0.,1.))*(.45+1.1*g.r)*(tipo<1.5?.40:.85);c=mix(c,vec3(l)*1.20+vec3(.045,.040,.032),sol);c*=.79+.42*g.r;
        /* escorrido: começa na quina de cima e vai sumindo */
        float x=q.x*13.,ix=floor(x),fx=fract(x);fx=fx*fx*(3.-2.*fx);float n1=mix(hL(ix),hL(ix+1.),fx),desce=H-vQ.y,esc=(1.-deita)*smoothstep(.34,.80,n1)*exp(-desce/(.12+.95*n1*min(H,1.6)*.6))*step(H,900.)*step(.18,H);
        float pe=(1.-deita)*smoothstep(.34,0.,vQ.y)*step(.45,H)*step(H,900.)*(.35+.9*g.r);
        vec3 fer=mix(vec3(.16,.052,.018),vec3(.30,.115,.035),g.g),base=tipo<1.5?mix(fer,vec3(.15,.145,.14),smoothstep(.45,.62,g.g)):tipo<2.5?mix(c,vec3(.50,.49,.46),.05+.27*smoothstep(.01,.10,l)):tipo<3.5?mix(c*.62,vec3(.33,.30,.25),.45):fer;
        bool metal=tipo<1.5||tipo>3.5;c=mix(c,metal?c*vec3(.50,.30,.20)+vec3(.018,.006,.001):c*vec3(.42,.38,.32)+vec3(.012,.010,.007),esc*.92);c=mix(c,vec3(.19,.16,.12),clamp(pe*.72,0.,.8));
        float gst=max(quina*(tipo>3.5?.45:tipo>2.5?.55:tipo>1.5?.80:.95),falha);c=mix(c,base,gst);diffuseColor.rgb=c;
        rug=mix(max(rug,tipo>3.5?.42:.56),.92,clamp(gst+esc*.5+pe*.6,0.,1.));met=mix(met,0.,clamp(gst+esc*.6,0.,1.));}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;') };
  /* bandeira e pano de sinal: desbotado de sol, mancha, bainha, ponta desfiada e a luz que atravessa o tecido quando o sol está atrás */
  function tecido(m) {
    m.defines = { ...m.defines, USE_UV: '' }; /* sem imagem, o three não passa a posição no pano */
    return mundo(m, 'tecido', [['map_fragment', `float sol=1.-vUv.x;vec2 g=vec2(.5);if(uGas>.9)g=texture2D(tRu,vUv*vec2(.50,.32)+fract(floor(vWP.z*.1)*.37)).rg;if(sol>.985-.05*smoothstep(.45,.85,g.g))discard;`],
      ['color_fragment', `{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*1.25+vec3(.04,.037,.03),.16+.34*sol*g.r*1.6);c*=.70+.62*g.r;c*=1.-.35*smoothstep(.30,.0,vUv.y)*g.g;
        float ba=min(vUv.y,1.-vUv.y);c*=1.-.30*smoothstep(.012,.0,abs(ba-.055))-.10*step(ba,.055);c=mix(c,vec3(.46,.44,.38)*(.7+.5*g.r),step(sol,.05));diffuseColor.rgb=c;}`],
      ['lights_fragment_end', `
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*max(0.,-dot(normal,directionalLights[0].direction))*.20;
        #endif`]], { cab: 'uniform float uGas;\n' });
  }
  /* letreiro pintado: chuva escorrida e tinta desbotada. De noite a luz dele continua inteira */
  const placa = m => mundo(m, 'placa', [['map_fragment', `{float ax=abs(vWN.x)>.5?vWP.z:vWP.x;vec2 g=vec2(.5);if(uGas>.9)g=texture2D(tRu,vec2(ax*.19,vWP.y*.028)).rg;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*1.1+.02,.20);diffuseColor.rgb*=(.80+.36*g.g)*(1.-.55*smoothstep(.50,.74,g.r));}`]], { cab: 'uniform float uGas;\n' });
  /* rua vista de cima: calçada, sarjeta, asfalto remendado e pintura gasta, tudo no tamanho certo. uv.x atravessa os 12 m; uv.y anda em trechos de 12 m */
  function rua() {
    const f = tx.foto('asfalto'), k = tx.foto('calcada'), m = new T.MeshStandardMaterial({ map: f.cor, normalMap: f.nra, roughness: 1, metalness: 0 });
    return mundo(m, 'rua', [
      ['map_fragment', `vec2 pm=vUv*12.;float ax=abs(pm.x-6.),cal=smoothstep(4.33,4.36,ax);vec4 cf=mapTexelToLinear(texture2D(map,pm/3.1)),nra=texture2D(normalMap,pm/3.1);
        {vec4 cB=mapTexelToLinear(texture2D(map,pm.yx/4.3+.4));cf=mix(cf,cB,smoothstep(.42,.58,texture2D(tRu,pm*.017).r));}
        vec2 rq=floor(pm/vec2(3.,7.));float rem=step(.84,vh(rq+3.))*step(.12,fract(pm.x/3.))*step(.1,fract(pm.y/7.));cf.rgb*=mix(1.,.62,rem);
        cf.rgb*=1.-.26*(exp(-pow((abs(ax-2.15)-.78)/.30,2.)))*(1.-cal);float ole=smoothstep(.60,.78,texture2D(tRu,pm*.061+.2).r);cf.rgb*=1.-.35*ole*(1.-cal);
        vec4 ck=mapTexelToLinear(texture2D(tC,pm/2.4)),kn=texture2D(tCN,pm/2.4);cf=mix(cf,ck,cal);nra=mix(nra,kn,cal);
        float sar=smoothstep(.16,.0,abs(ax-4.20));cf.rgb=mix(cf.rgb,vec3(.10,.095,.085),sar*.75);float mf=smoothstep(4.33,4.35,ax)*smoothstep(4.52,4.49,ax);cf.rgb=mix(cf.rgb,vec3(.42,.40,.37),mf*.8);
        float ga=smoothstep(.30,.62,texture2D(tRu,pm*.23).g*.6+texture2D(tRu,pm*.05).r*.4+nra.b*.1),tin=0.;vec3 ct=vec3(.62,.60,.56);
        tin+=step(abs(ax-2.2),.06)*step(fract(pm.y/6.),.48);float am=step(abs(ax-.11),.055);tin+=am;ct=mix(ct,vec3(.62,.38,.06),am);
        float fx=mod(pm.y+3.,84.);float fa=step(fx,3.2);tin=mix(tin,step(fract(pm.x/.9),.52)*step(ax,3.9),fa);tin=mix(tin,step(ax,3.9)*step(0.,pm.x-6.),step(abs(fx-4.6),.2));ct=mix(ct,vec3(.62,.60,.56),step(fx,5.2));
        cf.rgb=mix(cf.rgb,ct,clamp(tin,0.,1.)*ga*.86*(1.-cal));vec2 bq=vec2(pm.x-3.4-5.*step(.5,vh(vec2(floor(pm.y/31.),2.))),mod(pm.y,31.)-12.);float bl=length(bq);float bu=smoothstep(.38,.37,bl);cf.rgb=mix(cf.rgb,vec3(.055,.052,.05)*(1.+.6*step(.5,fract(bq.x*9.))*step(.5,fract(bq.y*9.)))*(1.-.6*smoothstep(.02,.0,abs(bl-.33))),bu);
        diffuseColor.rgb*=cf.rgb;{float mz=texture2D(tRu,vWP.xz*.0061).r;diffuseColor.rgb*=.80+.40*mz;}${MOLHA}${PINO}`, 1],
      ['roughnessmap_fragment', `float roughnessFactor=clamp(nra.b*(1.-.25*clamp(tin,0.,1.))*(1.-.35*ole),.03,1.);${SECA}`, 1], ['metalnessmap_fragment', 'float metalnessFactor=0.;', 1],
      ['normal_fragment_maps', `{vec3 mapN=vec3(nra.xy*2.-1.,0.);mapN.x+=(pm.x>6.?-1.:1.)*.8*smoothstep(.03,.0,abs(ax-4.34));mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);}${PLANA}`, 1],
      ['aomap_fragment', 'reflectedLight.indirectDiffuse*=nra.a;reflectedLight.indirectSpecular*=nra.a;', 1],
    ], { tC: { value: k.cor }, tCN: { value: k.nra }, cab: 'uniform sampler2D tC,tCN;\n' });
  }
  /* fachadas: onde o mapa marca vidro, o raio entra e acha parede, chão e teto da sala. Onde marca parede (vermelho), entra a foto do material, no tamanho certo */
  const fachada = (m, larga, det) => { if (low) return fachadaLeve(m, larga, det); m.vertexColors = true; const f = det && !(low && det[0] !== 'tijolo') ? tx.foto(det[0]) : null; return mundo(m, 'fach' + larga + low + (f ? det[2] ? 'x' : 'd' : ''), [
    ['map_fragment', `float par=0.;vec4 nD=vec4(.5,.5,1.,1.);${f ? `{vec2 uD=vUv*uDe;par=texture2D(roughnessMap,vUv).r;nD=texture2D(tDN,uD);vec3 cD=mapTexelToLinear(texture2D(tD,uD)).rgb;${det[2] ? 'diffuseColor.rgb=mix(diffuseColor.rgb,cD,par);' : 'diffuseColor.rgb*=mix(vec3(1.),clamp(cD/uMe,0.,1.9),par);'}}` : ''}
      {float mz=texture2D(tRu,vec2(vWP.x+vWP.z,vWP.y*.35)*.0085).r*.55+texture2D(tRu,vec2(vWP.x+vWP.z,vWP.y*.10)*.045).r*.45;diffuseColor.rgb*=.76+.46*mz;}`],
    ['metalnessmap_fragment', `float vidro=smoothstep(.55,.95,metalnessFactor);metalnessFactor*=1.-vidro;roughnessFactor=mix(mix(roughnessFactor,roughnessFactor*(.55+.5*nD.b),par),.045,vidro);diffuseColor.rgb*=1.-vidro;
      vec2 cu=vUv*vec2(${larga ? '2.' : '4.'},4.),cel=floor(cu),pc=cu-cel;vec2 pz=floor(vUv*8.)+floor(vWP.xz*.02);float hs=vh(cel+floor(vWP.xz*.015)*17.);`],
    ['normal_fragment_maps', `${f ? '{vec3 mD=vec3((nD.xy*2.-1.)*par,1.);mD.z=sqrt(max(.05,1.-dot(mD.xy,mD.xy)));normal=perturbNormal2Arb(-vViewPosition,normal,mD,faceDirection);}' : ''}normal=normalize(mix(normal,geometryNormal,vidro)+(viewMatrix*vec4(vh(pz)-.5,vh(pz+9.)-.5,vh(pz+31.)-.5,0.)).xyz*.009*vidro);`],
    ['emissivemap_fragment', low ? 'totalEmissiveRadiance=vidro*(uAmb*.10+step(.58,hs)*uN*mix(vec3(1.,.62,.30),vec3(1.,.82,.58),fract(hs*7.))*.9);' : `if(vidro>.01){
      vec3 vd=normalize(vWP-cameraPosition),tn=normalize(cross(vec3(0.,1.,0.),vWN));vec3 r=vec3(dot(vd,tn)*${larga ? '.5' : '1.'},vd.y,max(.02,-dot(vd,vWN)));vec3 p=vec3(pc,0.);
      vec3 q=(step(vec3(0.),r)*vec3(1.,1.,1.7)-p)/(abs(r)+1e-4)*sign(r+1e-6);float t=min(q.x,min(q.y,q.z));vec3 w=p+r*t;float h2=fract(hs*13.7),h3=fract(hs*41.3);
      vec3 pare=mix(vec3(.62,.56,.47),mix(vec3(.45,.55,.58),vec3(.72,.66,.60),h3),h2),cr=pare;
      if(t==q.y)cr=r.y>0.?vec3(.78)+step(.35,w.x)*step(w.x,.65)*step(.5,w.z)*step(w.z,1.1)*2.2*step(.5,hs)*uN:mix(vec3(.22,.14,.09),vec3(.32,.30,.28),h2)*(.7+.3*step(.5,fract(w.x*6.)));
      else if(t==q.z){float qd=step(.22+h2*.2,w.x)*step(w.x,.55+h2*.2)*step(.48,w.y)*step(w.y,.78);cr=mix(cr,vec3(h3,.35+.3*h2,.55-.3*h3)*.7,qd);cr*=1.-.65*step(w.y,.30)*step(.12,w.x)*step(w.x,.88-h2*.3);}
      cr*=1.-.30*w.z/1.7;cr*=.55+.45*smoothstep(0.,.25,w.y);
      /* gente e móveis: um plano no meio da sala, com pessoa, luminária ou planta */
      {float tm=(.75+.35*h3)/r.z;vec2 mm=p.xy+r.xy*tm;if(tm<t&&h2>.42){vec2 e=mm-vec2(.30+.4*h3,0.);float f=0.;vec3 fc=vec3(.10,.09,.10);if(h2>.78){f=max(step(length((e-vec2(0.,.52))*vec2(1.25,1.)),.055),step(abs(e.x),.10-.05*smoothstep(.30,.48,e.y))*step(e.y,.47));fc=mix(vec3(.16,.13,.18),vec3(.34,.20,.14),h3);}else if(h2>.6){f=max(step(length((e-vec2(0.,.30))*vec2(1.,.8)),.17)*step(.45,vn(e*150.+h3*50.)),step(abs(e.x),.02)*step(e.y,.25));fc=vec3(.10,.17,.07);}else{f=max(step(abs(e.x),.012)*step(e.y,.46),step(abs(e.x),.11-.5*(e.y-.44))*step(.44,e.y)*step(e.y,.58));fc=mix(vec3(.5,.45,.36),vec3(1.9,1.35,.75),step(.44,e.y)*uN*step(.56,hs));}cr=mix(cr,fc,f);}}
      float cort=step(.45,h3)*(1.-step(.08+.26*h2,pc.x)*step(pc.x,.92-.26*h2));cr=mix(cr,mix(vec3(.80,.76,.68),vec3(.52,.55,.58),h2)*(.75+.25*sin(pc.x*70.)),cort*.9);
      float per=step(h2,.35)*step(1.-.18-h3*.6,pc.y);cr=mix(cr,vec3(.74,.71,.65)*(.72+.28*step(.35,fract(pc.y*26.))),per);
      float acesa=step(.56,hs)*uN;vec3 luz=mix(vec3(1.,.58,.27),mix(vec3(1.,.80,.55),vec3(.70,.84,1.),step(.86,h2)),h3)*(.55+.75*h2);
      float lod=smoothstep(.25,.9,max(fwidth(cu.x),fwidth(cu.y)));cr=mix(cr,pare*.6,lod);
      totalEmissiveRadiance=vidro*cr*(uAmb*(.34-.20*w.z/1.7*(1.-cort))+acesa*luz*1.15);}`],
    ['lights_physical_fragment', 'material.specularColor=mix(material.specularColor,vec3(.115,.128,.138),vidro);'],
    /* o vidro perto reflete a cidade nítida, do lugar certo: o raio sai da janela e volta ao ponto onde a cidade foi fotografada */
    ['lights_fragment_end', low ? '' : `if(vidro>.5&&uCuK>.01){vec3 ve=normalize(vWP-cameraPosition),nw=inverseTransformDirection(normal,viewMatrix),rr=reflect(ve,nw);vec3 o=vWP-uCuP;float raio=90.,bb=dot(o,rr),cc=dot(o,o)-raio*raio,di=bb*bb-cc;vec3 dr=di>0.?o+rr*(-bb+sqrt(di)):rr;float fr=.045+.955*pow(1.-clamp(-dot(ve,nw),0.,1.),5.);vec3 cx=textureCube(uCubo,vec3(-dr.x,dr.yz)).rgb;float pe=uCuK*smoothstep(130.,50.,length(o));reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,min(cx,vec3(12.))*(fr*1.35+.05),pe*vidro);}`],
    ['aomap_fragment', 'float vaoF=mix(1.,nD.a,par);reflectedLight.indirectDiffuse*=vaoF;reflectedLight.indirectSpecular*=vaoF;'],
  ], { ...(f ? { tD: { value: f.cor }, tDN: { value: f.nra }, uDe: { value: det[1] }, uMe: { value: new T.Color(...det[3]) } } : {}), cab: 'uniform samplerCube uCubo;uniform vec3 uCuP;uniform float uCuK;\n' + (f ? 'uniform sampler2D tD,tDN;uniform float uDe;uniform vec3 uMe;\n' : '') }); };
  /* fachada do celular: o mesmo desenho, sem as leituras caras do reflexo do ambiente. A sala atrás do vidro e o que o vidro espelha (céu, nuvem e os prédios do outro lado da rua) são só conta.
     det: a foto que dá grão à parede. No celular os rebocos usam a do concreto, que já está na memória */
  const fachadaLeve = (m, larga, det) => { m.vertexColors = true; const tij = !!det && det[0] === 'tijolo', f = det ? tx.foto(tij ? 'tijolo' : 'concreto') : null, me = tij ? [1, 1, 1] : [.40, .37, .33]; return mundo(m, 'fachL' + larga + (f ? tij ? 'x' : 'd' : ''), [
    ['map_fragment', `vec4 rmx=texture2D(roughnessMap,vUv),nD=vec4(.5,.5,1.,1.);float par=rmx.r,vidro=smoothstep(.55,.95,rmx.b);diffuseColor.rgb*=mapTexelToLinear(texture2D(map,vUv)).rgb;
      ${f ? `{vec2 uD=vUv*uDe;vec3 cD=mapTexelToLinear(texture2D(tD,uD)).rgb;${tij ? 'nD=texture2D(tDN,uD);diffuseColor.rgb=mix(diffuseColor.rgb,cD,par);' : 'diffuseColor.rgb*=mix(vec3(1.),clamp(cD/uMe,0.,1.9),par);'}}` : ''}
      /* manchas grandes, e chuva que escorre do alto do prédio e do parapeito de cada andar */
      {float a1=texture2D(tRu,vec2(vWP.x+vWP.z,vWP.y*.35)*.0085).r,a2=texture2D(tRu,vec2(vWP.x+vWP.z,vWP.y*.10)*.045).r;diffuseColor.rgb*=.76+.46*(a1*.55+a2*.45);diffuseColor.rgb*=1.-par*.62*smoothstep(.44,.66,a2)*(.30+.70*smoothstep(-.8,0.,vUv.y));}`, 1],
    ['roughnessmap_fragment', 'float roughnessFactor=mix(rmx.g*mix(1.,.55+.5*nD.b,par),.045,vidro);', 1],
    ['metalnessmap_fragment', `float metalnessFactor=rmx.b*(1.-vidro);diffuseColor.rgb*=1.-vidro;
      vec2 cu=vUv*vec2(${larga ? '2.' : '4.'},4.),cel=floor(cu),pc=cu-cel;vec2 pz=floor(vUv*8.)+floor(vWP.xz*.02);float hs=vh(cel+floor(vWP.xz*.015)*17.),dj=max(fwidth(cu.x),fwidth(cu.y));`, 1],
    ['normal_fragment_maps', `{vec3 mapN=texture2D(normalMap,vUv).xyz*2.-1.;mapN.xy=mapN.xy*(1.-vidro)+(nD.xy*2.-1.)*par;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);normal=normalize(normal+(viewMatrix*vec4(vh(pz)-.5,vh(pz+9.)-.5,vh(pz+31.)-.5,0.)).xyz*.014*vidro);}`, 1],
    ['emissivemap_fragment', `vec3 refV=vec3(0.);if(vidro>.01){
      vec3 de=vWP-cameraPosition;float L=length(de);vec3 vd=de/L,tn=normalize(cross(vec3(0.,1.,0.),vWN));float fz=max(.16,-dot(vd,vWN)),h2=fract(hs*13.7),h3=fract(hs*41.3),perto=smoothstep(.40,.16,dj);
      /* a sala: parede do fundo com quadro e móvel, lados e teto; no meio dela, gente, planta ou luminária */
      vec2 rr=vec2(dot(vd,tn)*${larga ? '.5' : '1.'},vd.y)/fz,w=pc+rr*(.42+.3*h3);vec3 pare=mix(vec3(.62,.56,.47),mix(vec3(.45,.55,.58),vec3(.72,.66,.60),h3),h2),cr=pare;
      if(perto>.02){float fun=step(0.,w.x)*step(w.x,1.)*step(0.,w.y)*step(w.y,1.);cr*=mix(w.y>1.?1.2:w.y<0.?.34:.60,1.,fun);
      {vec2 qd=abs(w-vec2(.385+h2*.2,.63))-vec2(.165,.15);float mq=max(qd.x,qd.y);cr=mix(cr,mix(vec3(.34,.38,.36),vec3(.52,.36,.22),h3)*(.55+.6*vn(w*vec2(150.,190.)+h3*90.))*(1.-.7*step(-.022,mq)),fun*step(mq,0.));}cr*=1.-.65*fun*step(w.y,.30)*step(.12,w.x)*step(w.x,.88-h2*.3);
      if(h2>.55){vec2 e=pc+rr*.26-vec2(.28+.44*h3,0.);float g1=h2>.78?max(step(length((e-vec2(0.,.52))*vec2(1.25,1.)),.055),step(abs(e.x),.10-.05*smoothstep(.30,.48,e.y))*step(e.y,.47)):max(step(length((e-vec2(0.,.33))*vec2(1.,.75)),.02+.17*vn(e*210.+h3*50.)),step(abs(e.x),.012)*step(e.y,.25));cr=mix(cr,h2>.78?mix(vec3(.16,.13,.18),vec3(.34,.20,.14),h3):vec3(.075,.12,.05),g1);}}
      float cort=step(.45,h3)*(1.-step(.08+.26*h2,pc.x)*step(pc.x,.92-.26*h2));cr=mix(cr,mix(vec3(.80,.76,.68),vec3(.52,.55,.58),h2)*(.75+.25*sin(pc.x*70.)*perto),cort*.9);
      float per=step(h2,.35)*step(1.-.18-h3*.6,pc.y);cr=mix(cr,vec3(.74,.71,.65)*(.86+.14*(step(.35,fract(pc.y*26.))*2.-1.)*perto),per);cr=mix(mix(pare*.6,vec3(.7,.67,.61),max(cort*.6,per)),cr,perto);
      float acesa=step(.56,hs)*uN;vec3 luz=mix(vec3(1.,.58,.27),mix(vec3(1.,.80,.55),vec3(.70,.84,1.),step(.86,h2)),h3)*(.55+.75*h2);
      totalEmissiveRadiance=vidro*cr*(uAmb*(.20+.16*max(cort,per))+acesa*luz*1.15);
      /* o espelho: o raio que bate no vidro sai e acha o céu, ou o prédio em frente, a uma rua de distância */
      vec3 nw=inverseTransformDirection(normal,viewMatrix),rf=reflect(vd,nw);float fr=1.-clamp(-dot(vd,nw),0.,1.);fr=.05+.95*fr*fr*fr*fr*fr;float yr=max(rf.y,0.),so=max(dot(rf,uSol),0.);vec3 c=mix(uHor,uZen,1.-exp(-yr*3.1))+uGlw*so*so*so*so*so*.45;
      #if __VERSION__ >= 300
        c=mix(c,(vec3(1.25,1.22,1.18)*(1.-.95*uN)+uGlw*.3)*(.55+.45*uHor.b),smoothstep(.48,.68,textureLod(tRu,rf.xz/(yr+.30)*.10+.3,1.).r)*.7*smoothstep(.02,.2,rf.y));
      #endif
      float tr=38./max(dot(rf,vWN),.05);vec3 q=vWP+rf*tr;float la=dot(q,tn),qi=floor(la/17.),tp=-24.+36.*vh(vec2(qi,floor(dot(vWP,vWN)*.02)+5.));vec2 gj=vec2(la,q.y)/3.,fj=fract(gj);float jn=mix(.4,smoothstep(.18,.32,fj.x)*smoothstep(.82,.68,fj.x)*smoothstep(.20,.36,fj.y)*smoothstep(.88,.72,fj.y),.75*smoothstep(95.,35.,L));
      vec3 cp=mix(uHor*.42+uGlw*.10,uHor*.20,jn)*(.62+.45*vh(vec2(qi,2.)));cp+=uN*vec3(1.1,.72,.40)*jn*step(.62,vh(floor(gj)))*.35;c=mix(c,cp,smoothstep(-1.2,1.2,tp-q.y)*.80);refV=c*(fr*1.5+.09)*(1.-.8*acesa);}`],
    ['lights_physical_fragment', 'material.specularColor=mix(material.specularColor,vec3(.115,.128,.138),vidro);'],
    ['lights_fragment_end', 'reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,refV,vidro);'],
    ['aomap_fragment', 'float vaoF=mix(1.,nD.a,par)*mix(1.,.34+.66*smoothstep(-62.,-8.,vWP.y),uVao);reflectedLight.indirectDiffuse*=vaoF;reflectedLight.indirectSpecular*=mix(vaoF,1.,vidro);'],
  ], { ...(f ? { tD: { value: f.cor }, tDN: { value: f.nra }, uDe: { value: det[1] }, uMe: { value: new T.Color(...me) } } : {}), cab: '#define SEM_REFLEXO\nuniform vec3 uHor,uZen,uGlw,uSol;uniform float uVao;\n' + AMB + (f ? 'uniform sampler2D tD,tDN;uniform float uDe;uniform vec3 uMe;\n' : '') }); };
  /* relevo da onda, feito por conta: soma de 46 ondas que se repetem sem emenda. rg: inclinação, b: altura */
  let ondaTx = null; function relevoOnda() {
    if (ondaTx) return ondaTx; const N = low ? 128 : 256, d = new Uint8Array(N * N * 4), hx = new Float32Array(N * N), hz = new Float32Array(N * N), hh = new Float32Array(N * N), sen = Float32Array.from({ length: N }, (_, i) => Math.sin(i / N * 2 * Math.PI)); let s = 9, mx = 0; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 46; k++) { const r = 1.5 + Math.pow(rn(), 1.5) * 20, a = (rn() - .5) * 2.5 + (k % 5 ? 0 : 2), fx = Math.round(Math.cos(a) * r), fz = Math.round(Math.sin(a) * r), q = Math.hypot(fx, fz); if (!q) continue; const am = Math.pow(q, -1.15), ph = rn() * N | 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = (fx * x + fz * y + ph) % N, u = t < 0 ? t + N : t, S = sen[u], c = sen[(u + N / 4) % N], sh = 1 + .35 * S, i = y * N + x; hx[i] += am * fx * c * sh; hz[i] += am * fz * c * sh; hh[i] += am * S; } }
    for (let i = 0; i < N * N; i++) mx = Math.max(mx, Math.abs(hh[i])); for (let i = 0; i < N * N; i++) { const nx = -hx[i] * .115, nz = -hz[i] * .115, l = 1 / Math.hypot(nx, nz, 1); d[i * 4] = 128 + nx * l * 127; d[i * 4 + 1] = 128 + nz * l * 127; d[i * 4 + 2] = 128 + hh[i] / mx * 127; d[i * 4 + 3] = 255; }
    ondaTx = new T.DataTexture(d, N, N, T.RGBAFormat); ondaTx.wrapS = ondaTx.wrapT = T.RepeatWrapping; ondaTx.magFilter = T.LinearFilter; ondaTx.minFilter = T.LinearMipmapLinearFilter; ondaTx.generateMipmaps = true; ondaTx.anisotropy = low ? 4 : 8; ondaTx.needsUpdate = true; return ondaTx;
  }
  /* mar visto dos telhados: onda em três tamanhos, manchas de vento, raso claro na beira, linhas de espuma que quebram na areia e o brilho do sol na água.
     O céu espelhado é conta, e não leitura do reflexo do ambiente: sai mais nítido e custa menos */
  function mar(xAreia) {
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, G, { uX: { value: xAreia }, tOn: { value: relevoOnda() } }); s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = '#define SEM_REFLEXO\nvarying vec3 vWP;uniform float uT,uX,uN,uMol;uniform sampler2D tRu,tOn;uniform vec3 uHor,uZen,uGlw,uSol;\n' + AMB + s.fragmentShader.replace('#include <map_fragment>', `vec3 vd=vWP-cameraPosition;float di=length(vd);vd/=di;vec2 p=vWP.xz;float b0=vWP.x-uX;if(b0<-60.)b0=-b0-60.;
          vec3 a1=texture2D(tOn,p*.041+uT*vec2(-.010,.006)).xyz,a2=texture2D(tOn,p*vec2(.131,-.117)+uT*vec2(-.022,-.017)).xyz,a3=texture2D(tOn,p*.0093+uT*vec2(-.0024,.0012)).xyz;vec4 ven=texture2D(tRu,p*vec2(.0011,.0017)+uT*.0006),ru=texture2D(tRu,p*.045+uT*.006);
          float vt=smoothstep(.36,.64,ven.r),k1=smoothstep(900.,90.,di),k2=smoothstep(330.,40.,di);vec2 g=((a1.xy-.5)*(.35+.65*k1)+(a2.xy-.5)*.62*k2)*(.55+.75*vt)+(a3.xy-.5)*.9;float alt=a1.z*.45+a2.z*.2+a3.z*.35;
          /* onda que chega na beira: crista que anda para a areia, quebra e some */
          float b=b0+(ru.g-.5)*7.,fa=fract(b*.058+uT*.075+ru.g*.25),cr=smoothstep(.0,.10,fa)*smoothstep(.44,.12,fa)*smoothstep(44.,10.,b)*smoothstep(-1.5,1.5,b);g.x+=cr*.4;
          vec3 nAg=normalize(vec3(g.x*1.25,1.,g.y*1.25));float fu=1.-exp(-max(b0+(alt-.5)*9.,0.)*.030);
          vec3 c=mix(vec3(.060,.36,.31),vec3(.004,.060,.092),fu);c*=1.-.45*smoothstep(.52,.74,texture2D(tRu,p*.013+.3).r)*(1.-fu);c+=vec3(.010,.055,.050)*smoothstep(.55,.80,alt)*(.4+.6*vt);
          float bo=texture2D(tRu,p*.31+g*.05+uT*.012).r,esp=clamp((smoothstep(2.6,.0,abs(b-1.6-sin(uT*.5+vWP.z*.06)*1.4))*.95+cr*.9)*smoothstep(.40,.62,bo+cr*.12),0.,1.);esp=max(esp,smoothstep(.70,.84,alt)*vt*smoothstep(.50,.66,bo)*smoothstep(700.,160.,di)*smoothstep(12.,40.,b0)*.55);
          c=mix(vec3(.30,.25,.17),c,smoothstep(-.5,3.2,b-sin(uT*.5+vWP.z*.06)*1.4));diffuseColor.rgb=mix(c,vec3(.80,.84,.84),esp)*(1.-.55*uN);`)
        .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(nAg,0.)).xyz);')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          {vec3 r=reflect(vd,nAg);r.y=abs(r.y);float f=1.-clamp(-dot(vd,nAg),0.,1.);f=.02+.80*f*f*f*f*f;vec3 ce=mix(uHor,uZen,1.-exp(-r.y*3.1));ce=mix(ce,(vec3(1.05,1.03,1.)*(1.-.94*uN)+uGlw*.25)*(.35+.65*uHor.b),smoothstep(.46,.66,texture2D(tRu,r.xz/(r.y+.30)*.10+.3).r)*.45);
            reflectedLight.indirectSpecular=ce*f*(1.-esp);
            #if NUM_DIR_LIGHTS > 0
              vec3 so=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;float q=max(dot(normalize(vec3(r.x,r.y*.55+.02,r.z)),normalize(vec3(so.x,so.y*.55+.02,so.z))),0.);reflectedLight.directSpecular=directionalLights[0].color*(pow(q,420.)*1.6+pow(q,48.)*(.05+.22*smoothstep(.60,.86,a2.z*.5+a1.z*.5)))*(1.-esp)*(1.-.8*uMol);
            #endif
          }`); };
    m.customProgramCacheKey = () => 'mar2'; return m;
  }

  /* ---------- céu ---------- */
  const CEU = `varying vec3 d;uniform vec3 sd,md,hz,zen,hor,glow;uniform float env,t,nt,ld,cob,tm;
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
      c*=mix(vec3(1.),vec3(.34,.37,.40)+.16*smoothstep(.25,.0,v.y),tm);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      if(ld>.5&&env<.5)gl_FragColor.rgb=mix(gl_FragColor.rgb,hz,smoothstep(.13,.0,v.y));}`;

  /* ---------- fachadas desenhadas: 4 janelas x 4 andares = 12 m ---------- */
  function pintaFachada(kind, surface, rnd, pick, rm) {
    const PAR = (ro, me = 0) => `rgb(255,${ro * 255 | 0},${me * 255 | 0})`; /* o vermelho diz ao desenho onde é parede */
    return surface((c, h, r) => {
      const all = (x, y, w, hh, col, ht, ro) => { c.fillStyle = col; c.fillRect(x, y, w, hh); if (ht) { h.fillStyle = ht; h.fillRect(x, y, w, hh); } if (ro) { r.fillStyle = ro; r.fillRect(x, y, w, hh); } }, vid = (x, y, w, hh) => all(x, y, w, hh, '#20282e', '#3c3c3c', rm(.05, 1)), somb = (x, y, w, hh, a) => { const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, `rgba(10,12,16,${a})`); g.addColorStop(1, 'rgba(10,12,16,0)'); c.fillStyle = g; c.fillRect(x, y, w, hh); };
      const caix = (x, y, w, hh, cor, e = 3, mei = true) => { for (const [a, b, d, f] of [[x, y, w, e], [x, y + hh - e, w, e], [x, y, e, hh], [x + w - e, y, e, hh], ...(mei ? [[x + w / 2 - e / 2, y, e, hh]] : [])]) all(a, b, d, f, cor, '#6a6a6a', rm(.45)); };
      all(0, 0, 512, 512, '#ddd8cf', '#808080', PAR(.88));
      if (kind === 'tijolo' || kind === 'tijoloClaro' || kind === 'galpao') all(0, 0, 512, 512, kind === 'tijoloClaro' ? '#d9c3a6' : '#9c5a44', '#808080', PAR(.9));
      else for (let i = 0; i < 2600; i++) { const x = Math.random() * 512, y = Math.random() * 512; h.fillStyle = `rgba(${Math.random() < .5 ? 0 : 255},128,128,.10)`; h.fillRect(x, y, rnd(1, 5), rnd(1, 4)); }
      for (let f = 0; f < 4; f++) { const y0 = f * 128;
        if (kind === 'faixa') { vid(0, y0 + 30, 512, 66); all(0, y0 + 96, 512, 7, '#c9c4ba', '#c8c8c8', rm(.8)); somb(0, y0 + 103, 512, 16, .35); somb(0, y0 + 30, 512, 12, .5); for (let b = 0; b < 8; b++) all(b * 64 - 2, y0 + 30, 4, 66, '#33383d', '#8a8a8a', rm(.4)); for (let b = 0; b < 4; b++) all(b * 128 - .8, y0, 1.6, 30, '#8f8a82', '#505050'); }
        if (kind === 'deco') { for (const q of [6, 12, 18]) all(0, y0 + q, 512, 2, '#b9b3a8', '#555555'); all(0, y0 + 112, 512, 9, '#f4f1ea', '#c4c4c4', rm(.8)); somb(0, y0 + 121, 512, 7, .3); }
        if (kind === 'painel') { all(0, y0, 512, 128, '#8f959a', '#808080', PAR(.42, .55)); vid(0, y0 + 34, 512, 58); all(0, y0 + 30, 512, 4, '#3a4046', '#a8a8a8', rm(.4, .4)); all(0, y0 + 92, 512, 5, '#3a4046', '#c0c0c0', rm(.4, .4)); somb(0, y0 + 34, 512, 9, .6); somb(0, y0 + 97, 512, 10, .3); for (let b = 0; b < 8; b++) { all(b * 64 - 1.5, y0 + 34, 3, 58, '#2c3136', '#8a8a8a', rm(.4)); all(b * 64 - .7, y0 + 97, 1.4, 31, '#3c4146', '#303030'); all(b * 64 - .7, y0, 1.4, 30, '#3c4146', '#303030'); } all(0, y0 + 112, 512, 1.2, '#3c4146', '#303030'); }
        if (kind === 'brutal') { all(0, y0 + 104, 512, 24, '#d8d4cb', '#b4b4b4', PAR(.9)); somb(0, y0, 512, 14, .5); }
        for (let b = 0; b < 4; b++) { const x0 = b * 128;
          if (kind === 'painel') continue;
          if (kind === 'brutal') { const x = x0 + 22, y = y0 + 16; all(x - 6, y - 4, 96, 92, '#8d8a83', '#2a2a2a', PAR(.9)); vid(x, y + 4, 84, 80); caix(x, y + 4, 84, 80, '#2d3033', 4); somb(x - 6, y - 4, 96, 46, .85); { const g = c.createLinearGradient(x - 6, 0, x + 26, 0); g.addColorStop(0, 'rgba(8,10,14,.65)'); g.addColorStop(1, 'rgba(8,10,14,0)'); c.fillStyle = g; c.fillRect(x - 6, y - 4, 34, 92); } all(x0 - 7, y0, 14, 128, '#dcd8cf', '#e0e0e0', PAR(.9)); { const g = c.createLinearGradient(x0 + 7, 0, x0 + 20, 0); g.addColorStop(0, 'rgba(10,12,16,.5)'); g.addColorStop(1, 'rgba(10,12,16,0)'); c.fillStyle = g; c.fillRect(x0 + 7, y0, 13, 104); } for (let q = 0; q < 3; q++) { const sx = x + rnd(0, 80), g = c.createLinearGradient(0, y0 + 104, 0, y0 + 128); g.addColorStop(0, 'rgba(48,42,36,.34)'); g.addColorStop(1, 'rgba(48,42,36,.05)'); c.fillStyle = g; c.fillRect(sx, y0 + 104, rnd(3, 10), 24); } continue; }
          if (kind === 'grelha') { all(x0, y0, 128, 128, '#f1efe9', '#e6e6e6', PAR(.8)); all(x0 + 10, y0 + 10, 108, 106, '#77756f', '#303030', PAR(.9)); vid(x0 + 14, y0 + 16, 100, 96); caix(x0 + 14, y0 + 16, 100, 96, '#26292c', 3); all(x0 + 14, y0 + 88, 100, 3, '#26292c', '#6a6a6a', rm(.4)); somb(x0 + 10, y0 + 10, 108, 44, .9); { const g = c.createLinearGradient(x0 + 10, 0, x0 + 34, 0); g.addColorStop(0, 'rgba(8,10,14,.6)'); g.addColorStop(1, 'rgba(8,10,14,0)'); c.fillStyle = g; c.fillRect(x0 + 10, y0 + 10, 24, 106); } continue; }
          if (kind === 'galpao') { all(x0 - 10, y0, 20, 128, '#9c5a44', '#c8c8c8', PAR(.9)); const x = x0 + 18, y = y0 + 14; all(x - 4, y + 88, 100, 7, '#b9b2a4', '#d8d8d8', rm(.85)); all(x - 4, y - 8, 100, 9, '#b0aa9d', '#b8b8b8', rm(.85)); vid(x, y, 92, 88); for (let k = 0; k <= 5; k++) all(x + k * 18.4 - 1.2, y, 2.4, 88, '#2f3a36', '#707070', rm(.5)); for (let k = 0; k <= 4; k++) all(x, y + k * 22 - 1.2, 92, 2.4, '#2f3a36', '#707070', rm(.5)); for (let k = 0; k < 5; k++) if (Math.random() < .5) { c.fillStyle = `rgba(150,160,150,${rnd(.15, .5)})`; c.fillRect(x + 1 + (Math.random() * 5 | 0) * 18.4, y + 1 + (Math.random() * 4 | 0) * 22, 16, 19.6); } somb(x, y, 92, 16, .7); somb(x - 4, y + 95, 100, 12, .4); continue; }
          if (kind === 'sobrado') { const x = x0 + 36, y = y0 + 22, w = 56, hh = 92; all(x - 9, y - 9, w + 18, hh + 11, '#f6f1e6', '#b0b0b0', rm(.82)); all(x - 13, y - 14, w + 26, 6, '#fbf7ee', '#e0e0e0', rm(.82)); somb(x - 13, y - 8, w + 26, 8, .4); vid(x, y, w, hh); caix(x, y, w, hh, '#efe9dc', 3); all(x, y + 24, w, 3, '#efe9dc', '#6a6a6a', rm(.5)); for (const [q, m] of [[x - 25, 1], [x + w + 2, 1]]) { const cv = pick(['#2f5c4a', '#2f5c4a', '#35506b', '#5a3b28']); all(q, y - 2, 23, hh + 2, cv, '#c8c8c8', rm(.6)); for (let k = 0; k < 15; k++) all(q + 3, y + 4 + k * 5.8, 17, 1.5, 'rgba(0,0,0,.35)', '#8c8c8c'); } somb(x, y, w, 14, .7); all(x - 14, y + hh + 2, w + 28, 5, '#efeadf', '#f0f0f0', rm(.8)); somb(x - 14, y + hh + 7, w + 28, 9, .4); all(x - 12, y + 62, w + 24, 2.4, '#1e2022', '#e8e8e8', rm(.5, .5)); for (let k = 0; k < 14; k++) all(x - 11 + k * 6, y + 62, 1.5, 31, '#1e2022', '#e0e0e0', rm(.5, .5)); continue; }
          if (kind === 'vidro') { all(x0, y0, 128, 128, '#3a4249', '#808080', rm(.35, .4)); vid(x0 + 2.5, y0 + 2, 60, 88); vid(x0 + 65.5, y0 + 2, 60, 88); vid(x0 + 2.5, y0 + 94, 60, 32); vid(x0 + 65.5, y0 + 94, 60, 32); }
          else if (kind === 'hotel') { const x = x0 + 10, y = y0 + 20; all(x - 4, y - 4, 116, 104, '#cfc9be', '#5c5c5c'); vid(x, y, 108, 88); caix(x, y, 108, 88, '#eceae4', 3); somb(x, y, 108, 34, .75);
            all(x0 + 2, y0 + 108, 124, 11, '#f6f4ee', '#e6e6e6', rm(.8)); somb(x0 + 2, y0 + 119, 124, 9, .5); all(x0 + 2, y0 + 72, 124, 4, '#f2f0ea', '#e0e0e0', rm(.4, .2)); if (f % 2) for (let k = 0; k < 21; k++) all(x0 + 4 + k * 6, y0 + 76, 2, 32, '#efece6', '#dcdcdc', rm(.5)); else { c.fillStyle = 'rgba(150,190,196,.55)'; c.fillRect(x0 + 3, y0 + 76, 122, 32); r.fillStyle = rm(.12, .3); r.fillRect(x0 + 3, y0 + 76, 122, 32); } if (Math.random() < .3) { c.fillStyle = pick(['#3f6b35', '#547d3c', '#2f5a34']); for (let k = 0; k < 16; k++) c.fillRect(x0 + rnd(8, 40), y0 + rnd(58, 78), 5, 12); } }
          else if (kind !== 'faixa' && kind !== 'galpao') { const deco = kind === 'deco', w = deco ? 74 : 58, hh = deco ? 72 : 80, x = x0 + 64 - w / 2, y = y0 + (deco ? 32 : 24), cor = deco ? '#f7f5ef' : '#e6e0d5';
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
    const main = gl2 ? new T.WebGLMultisampleRenderTarget(4, 4, HF) : new T.WebGLRenderTarget(4, 4, HF); if (gl2) main.samples = low || toque || !ultra && devicePixelRatio > 1.4 ? 2 : 4; /* telas densas já escondem o serrilhado: duas amostras bastam e custam bem menos memória de vídeo */ main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    const rt = o => new T.WebGLRenderTarget(4, 4, o), aoA = rt({ ...SD, type: T.UnsignedByteType }), aoB = rt({ ...SD, type: T.UnsignedByteType }), raio = rt(SD), refl = rt(SD), meio = rt(SD), olho = [rt({ ...SD, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), rt({ ...SD, minFilter: T.NearestFilter, magFilter: T.NearestFilter })], ldr = rt({ ...SD, type: T.UnsignedByteType }), B = Array.from({ length: low ? 4 : 6 }, () => rt(SD));
    const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
    const pass = (fs, u, o = {}) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + fs }), v = value => ({ value });
    const iP = v(new T.Matrix4()), PM = v(new T.Matrix4()), iV = v(new T.Matrix4()), px = v(new T.Vector2()), as = v(1), dp = v(main.depthTexture), IGN = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}', POS = 'uniform sampler2D dp;uniform mat4 iP;vec3 pos(vec2 q){vec4 k=iP*vec4(vec3(q,texture2D(dp,q).x)*2.-1.,1.);return k.xyz/k.w;}';
    const ao = pass(`${POS}${IGN}uniform sampler2D t;uniform mat4 PM;uniform vec2 px;uniform float as,gi;void main(){if(texture2D(dp,u).x>.9999){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 rb=vec3(0.);
      vec3 p=pos(u),a=pos(u+vec2(px.x,0.))-p,b=p-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-p,e=p-pos(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float R=1.5+.02*-p.z,rs=min(.22,R*PM[1][1]*.5/-p.z),an=ign(gl_FragCoord.xy)*6.2832,o=0.;for(int i=0;i<10;i++){float f=float(i),r=(f+.6)/10.;r*=r;vec2 k=vec2(cos(an+f*2.4),sin(an+f*2.4))*(.03+r)*rs;vec3 w=pos(u+k*vec2(1./as,1.))-p;float l=dot(w,w),cs=max(0.,1.-l/(R*R))*max(0.,dot(w,n)/sqrt(l+1e-5)-.07-.0006*-p.z);o+=cs;if(gi>0.)rb+=min(texture2D(t,u+k*vec2(1./as,1.)).rgb,vec3(3.))*cs;}rb*=gi/10.;
      gl_FragColor=vec4(rb/(1.+rb),clamp(1.-o*2.3/10.,0.,1.));}`, { dp, iP, PM, px, as, gi: v(0), t: v(main.texture) });
    const aoBl = pass(`${POS}uniform sampler2D t;uniform vec2 px;void main(){float z=pos(u).z,w=0.;vec4 s=vec4(0.);for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=u+(vec2(float(x),float(y))+.5)*px;float k=exp(-abs(pos(q).z-z)*6./(1.+.05*-z))+1e-4;s+=texture2D(t,q)*k;w+=k;}gl_FragColor=s/w;}`, { dp, iP, t: v(aoA.texture), px });
    const corta = pass('uniform sampler2D t;uniform float th;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(24.));float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th*.6,th*1.8,m),1.);}', { t: v(main.texture), th: v(1.3) });
    const desce = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*4.;for(int i=0;i<4;i++){vec2 q=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=texture2D(t,u+q*px).rgb;}gl_FragColor=vec4(c/8.,1.);}', { t: v(null), px: v(new T.Vector2()) });
    const sobe = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 q=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=texture2D(t,u+q*px).rgb/6.;}c+=(texture2D(t,u+vec2(px.x*2.,0.)).rgb+texture2D(t,u-vec2(px.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,px.y*2.)).rgb+texture2D(t,u-vec2(0.,px.y*2.)).rgb)/12.;gl_FragColor=vec4(c*.85,1.);}', { t: v(null), px: v(new T.Vector2()) }, { transparent: true, blending: T.AdditiveBlending });
    /* r: raios em volta do sol na tela. g: luz volumétrica de verdade: anda pelo ar da câmera até o que se vê e pergunta à sombra grande do sol, a cada passo, se aquele ponto está iluminado */
    const rays = pass(`${POS}uniform mat4 iV,sM;uniform vec3 cam,sd;uniform float rK,vK,vA,vB;uniform sampler2D t,sS;uniform vec2 sol;uniform float as;${IGN}
      float lon(vec4 v){return dot(v,vec4(1./(256.*256.*256.),1./(256.*256.),1./256.,1.)*(255./256.));}
      float ar(){vec3 p=pos(u),w=normalize((iV*vec4(p,0.)).xyz);float L=min(length(p),vA),j=ign(gl_FragCoord.xy),s=0.;
        for(int i=0;i<PV;i++){float k=(float(i)+j)/float(PV),d=L*k*k;vec3 q=cam+w*d;vec3 c=(sM*vec4(q,1.)).xyz;vec2 b=step(vec2(0.),c.xy)*step(c.xy,vec2(1.));float l=b.x*b.y>.5?step(c.z-.0016,lon(texture2D(sS,c.xy))):.7;s+=l*exp(-max(q.y-vB,0.)*.022)*2.*k*L/float(PV);}
        float m=dot(w,sd),g=1.36-1.2*m;return s*(.085+.15/(g*sqrt(g)));}
      void main(){float v=vK>.0001?ar()*vK:0.;if(rK<.01){gl_FragColor=vec4(0.,v,0.,1.);return;}vec2 dd=(sol-u)/18.,q=u+dd*ign(gl_FragCoord.xy);float s=0.,w=1.;for(int i=0;i<18;i++){vec2 k=(q-sol)*vec2(as,1.);s+=step(.9999999,texture2D(dp,q).x)*w*exp(-dot(k,k)*5.);w*=.936;q+=dd;}gl_FragColor=vec4(s/12.5,v,0.,1.);}`, { dp, iP, iV, t: v(null), sol: v(new T.Vector2()), as, cam: v(camera.position), sd: city.U.sd, sM: v(new T.Matrix4()), sS: v(null), rK: v(0), vK: v(0), vA: v(110), vB: v(0) }); rays.defines = { PV: toque ? 9 : 14 };
    /* reflexo da própria imagem em água e piso molhado: o raio anda pela profundidade da cena até bater em algo */
    const espelho = pass(`${POS}${IGN}uniform sampler2D t,ru;uniform mat4 PM,iV;uniform vec3 cam;uniform float mol,agua,nAg,tp,passos;
      void main(){gl_FragColor=vec4(0.);float d=texture2D(dp,u).x;if(d>.9999)return;vec3 p=pos(u),w=(iV*vec4(p,1.)).xyz;float L=length(p);if(L>90.)return;
        float na=(1.-smoothstep(.03,.07,abs(w.y-agua)))*nAg,k=na;vec3 nw=vec3(0.,1.,0.);
        if(k<.5){if(mol<.02)return;vec2 px=1.5/vec2(textureSize(dp,0));vec3 a=pos(u+vec2(px.x,0.))-p,b=p-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-p,e=p-pos(u-vec2(0.,px.y));nw=mat3(iV)*normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));if(nw.y<.9)return;
          float pn=texture2D(ru,w.xz*.021+.31).r*.72+texture2D(ru,w.xz*.083).r*.28;k=mol*smoothstep(.50,.59,pn);if(k<.03)return;nw=vec3(0.,1.,0.);}
        else{vec2 q=(texture2D(ru,w.xz*.05+tp*vec2(.012,.02)).rg+texture2D(ru,w.xz*.11-tp*vec2(.021,.013)).gr-1.)*.09;nw=normalize(vec3(q.x,1.,q.y));}
        vec3 e=normalize(w-cam),r=reflect(e,nw);float fr=.03+.97*pow(1.-clamp(-dot(e,nw),0.,1.),5.);vec3 rv=(inverse(iV)*vec4(r,0.)).xyz;
        float pa=.12+L*.012,j=ign(gl_FragCoord.xy+tp*61.),ts=pa*j,ant=0.;vec2 q=u;float ac=0.;
        for(int i=0;i<48;i++){if(float(i)>=passos)break;ant=ts;ts+=pa;pa*=1.105;vec3 s=p+rv*ts;if(s.z>-.05)break;vec4 c=PM*vec4(s,1.);q=c.xy/c.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float zc=pos(q).z,df=zc-s.z;if(df>0.&&df<.35+pa*1.7){float lo=ant,hi=ts;for(int m=0;m<5;m++){float md=(lo+hi)*.5;vec3 h=p+rv*md;vec4 ch=PM*vec4(h,1.);q=ch.xy/ch.w*.5+.5;if(pos(q).z>h.z)hi=md;else lo=md;}ac=1.;break;}}
        vec2 bd=smoothstep(vec2(0.),vec2(.10),q)*smoothstep(vec2(0.),vec2(.10),1.-q);ac*=bd.x*bd.y*smoothstep(90.,60.,L);gl_FragColor=vec4(min(texture2D(t,q).rgb,vec3(16.)),ac*k*clamp(fr*1.15,0.,1.));}`, { dp, iP, PM, iV, t: v(main.texture), ru: v(tx.ruido), cam: v(camera.position), mol: G.uMol, agua: v(-999), nAg: v(0), tp: G.uT, passos: v(26) });
    /* olho: mede a claridade da imagem e se acostuma aos poucos, dentro de um limite */
    const pupila = pass('uniform sampler2D t,a;uniform float k,alvo;void main(){float s=0.;for(int y=0;y<6;y++)for(int x=0;x<8;x++){vec2 q=(vec2(float(x),float(y))+.5)/vec2(8.,6.);vec3 c=min(texture2D(t,q).rgb,vec3(6.));s+=log(dot(c,vec3(.2126,.7152,.0722))+.02);}float e=clamp(alvo/exp(s/48.),.72,1.55);float o=texture2D(a,vec2(.5)).r;gl_FragColor=vec4(o<.05?e:mix(o,e,k),0.,0.,1.);}', { t: v(null), a: v(null), k: v(1), alvo: v(.2) });
    const reduz = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(t,u+(vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.))*px).rgb,vec3(20.));gl_FragColor=vec4(c*.25,1.);}', { t: v(main.texture), px: v(new T.Vector2()) });
    const PA = v(new T.Matrix4()), iVA = new T.Matrix4(), vA = new T.Matrix4(); let temPA = false, vezO = 0; const camA = new T.Vector3();
    /* tabela de cor: um cubo de 24 passos por lado (55 KB), calculado aqui, sem arquivo. Com ela ligada, a conta de saturação, tom e contraste da passada final vira uma leitura só, que consegue mexer em cada cor separada.
       São três contas feitas uma vez (dia, noite e sol baixo); só quando a luz muda é que a mistura sobe de novo */
    /* sol baixo, de manhãzinha ou no fim da tarde. A conta de sempre deixava um véu rosado igual no sol, na sombra e no céu; na luz de verdade o sol doura o que toca, a sombra esfria e o céu continua azul. A força segue a altura do sol: ao meio-dia e à noite é zero, e a imagem é a de sempre */
    const SOLBAIXO = { base: { cS: [.70, .97, 1.28], cH: [1.06, 1.05, .84], sat: 1.18, con: .32 }, viva: [.16, 1.8], pe: [.004, .012, .026], alto: [1, .985, .90], meio: .04, tons: [[142, 34, -14, .70, 0], [15, 40, 40, .94, 0, .11], [325, 44, -50, .60, 0, .12]] };
    const LN = 24, luT = new T.DataTexture3D(new Uint8Array(LN * LN * LN * 4).fill(255), LN, LN, LN); luT.format = T.RGBAFormat; luT.type = T.UnsignedByteType; luT.minFilter = luT.magFilter = T.LinearFilter; luT.unpackAlignment = 1;
    const lut = { dia: null, noite: null, baixo: null, n: -1, k: -1 }, l2s = x => x <= .0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - .055, s2l = x => x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4), pas = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    /* A: os mesmos cS, cH, sat e con de sempre. P: viva [limite, freio]: o quanto a cor muito viva é contida; tons: [matiz em graus, largura, giro, saturação, claridade, até que viveza]: com o último, o véu rosado do fim de tarde muda e a roupa vermelha não; pe: poeira no preto; alto: cor do branco; meio: claridade do meio */
    function tabela(A, P) {
      const o = new Float32Array(LN * LN * LN * 3), { viva = [.16, 3], tons = [], pe = [0, 0, 0], alto = [1, 1, 1], meio = 0 } = P; let i = 0;
      for (let z = 0; z < LN; z++) for (let y = 0; y < LN; y++) for (let x = 0; x < LN; x++) {
        let r = s2l(x / (LN - 1)), g = s2l(y / (LN - 1)), b = s2l(z / (LN - 1)); const l = r * .2126 + g * .7152 + b * .0722, k = pas(.03, .62, l);
        r = Math.max(0, l + (r - l) * A.sat) * (A.cS[0] + (A.cH[0] - A.cS[0]) * k); g = Math.max(0, l + (g - l) * A.sat) * (A.cS[1] + (A.cH[1] - A.cS[1]) * k); b = Math.max(0, l + (b - l) * A.sat) * (A.cS[2] + (A.cH[2] - A.cS[2]) * k);
        /* claridade, matiz e viveza separados (Oklab) */
        const a1 = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), a2 = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), a3 = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
        let L = .2104542553 * a1 + .7936177850 * a2 - .0040720468 * a3; const A1 = 1.9779984951 * a1 - 2.4285922050 * a2 + .4505937099 * a3, B1 = .0259040371 * a1 + .7827717662 * a2 - .8086757660 * a3; let C = Math.hypot(A1, B1), h = Math.atan2(B1, A1) * 57.29578;
        const C0 = C; const hh = h; for (const [h0, la, gi, sa, cl, ate] of tons) { const d = ((hh - h0 + 540) % 360 - 180) / la, w = Math.exp(-d * d) * pas(.006, .035, C0) * (ate ? 1 - pas(ate * .7, ate, C0) : 1); h += gi * w; C *= 1 + (sa - 1) * w; L += cl * w; }
        if (C > viva[0]) C = viva[0] + (C - viva[0]) / (1 + (C - viva[0]) * viva[1] * 6); L += meio * 4 * L * (1 - L);
        const p = C * Math.cos(h / 57.29578), q = C * Math.sin(h / 57.29578), m1 = (L + .3963377774 * p + .2158037573 * q) ** 3, m2 = (L - .1055613458 * p - .0638541728 * q) ** 3, m3 = (L - .0894841775 * p - 1.2914855480 * q) ** 3;
        const R = [4.0767416621 * m1 - 3.3077115913 * m2 + .2309699292 * m3, -1.2684380046 * m1 + 2.6097574011 * m2 - .3413193965 * m3, -.0041960863 * m1 - .7034186147 * m2 + 1.7076147010 * m3];
        for (let c = 0; c < 3; c++) { let v = l2s(Math.max(0, Math.min(1, R[c]))); v += (v * v * (3 - 2 * v) - v) * A.con; o[i++] = Math.max(0, Math.min(1, pe[c] + v * (alto[c] - pe[c]))); }
      } return o;
    }
    function mistura(n, k) { if (Math.abs(n - lut.n) + Math.abs(k - lut.k) < .012) return; lut.n = n; lut.k = k; const a = lut.dia, b = lut.noite, e = lut.baixo, d = luT.image.data; for (let i = 0, j = 0; i < a.length; i += 3, j += 4) for (let c = 0; c < 3; c++) { const v = a[i + c] + (b[i + c] - a[i + c]) * n; d[j + c] = (v + (e[i + c] - v) * k) * 255 + .5; } luT.needsUpdate = true; }
    const fim = pass(`${POS}${IGN}uniform sampler2D t,g,ao,ry,rf,ol,mf;uniform mat4 PA;uniform vec3 heroi;uniform float mb,tapaF,rfF,olF,foco,fF;uniform vec2 trB;uniform mat4 iV;uniform vec3 sd,hor,zen,glow,cam;uniform float ca,tt;uniform float bl,gl,as,ex,den,alt,aoF,ryF,nt,poD,poY;uniform vec3 poC,cS,cH;uniform vec2 cT,rx;uniform highp sampler3D lut;uniform float luK;
      vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
      void main(){float nit2=1.;/* na fase do trem, a transparência leva ao último passo o quanto o ponto está borrado, para alisar o grão */vec2 q=u-vec2(.5,.47);float r=length(q*vec2(as,1.)),k=smoothstep(.22,.85,r)*bl;vec2 hz=vec2(0.);if(ca>.001){/* o ar treme em cima do que está quente */float q=smoothstep(.10,1.3,dot(texture2D(g,u-vec2(0.,.07)).rgb+texture2D(g,u-vec2(0.,.02)).rgb,vec3(.17)))*ca;hz=q*vec2(sin(u.y*96.-tt*8.+2.*sin(u.x*31.+tt*2.7)),cos(u.x*70.+u.y*44.-tt*6.))*.0026;}vec3 c=texture2D(t,u+hz).rgb;
        float d=texture2D(dp,u).x;vec2 ve=q*k*.032;
        /* borrão de movimento: cada ponto escorre na direção em que a câmera o viu andar. O corredor, que anda junto, fica nítido */
        if(mb>.001){vec3 w=(iV*vec4(pos(u),1.)).xyz;vec4 a=PA*vec4(w,1.);vec2 vm=(u-(a.xy/a.w*.5+.5))*mb;float lm=length(vm);vm*=min(1.,.0065/(lm+1e-5));vec3 dh=w-heroi;vm*=smoothstep(.9,1.7,length(dh*vec3(1.,.62,1.)));ve+=vm;}
        /* fase do trem: a transparência guardada na imagem diz a velocidade de cada peça (1 anda junto, .5 é o cenário, perto de 0 é a contramão). Cada ponto escorre no próprio rumo e só se mistura com quem corre igual: trem e corredor ficam nítidos */
        if(trB.x>0.){float a0=clamp(texture2D(t,u).a,0.,1.);vec3 w=(iV*vec4(pos(u),1.)).xyz;float hr=smoothstep(.75,1.6,length((w-heroi)*vec3(1.,.62,1.)));w.z-=(1.-a0)*2.*trB.x+trB.y;vec4 a=PA*vec4(w,1.);vec2 vm=a.w>.05?u-(a.xy/a.w*.5+.5):vec2(0.);float lm=length(vm);vm*=min(1.,.085/(lm+1e-5))*hr;
          if(lm*hr>.0012){nit2=1.-.9*smoothstep(.002,.012,lm*hr);float j=ign(gl_FragCoord.xy)-.5,sw=1e-3;vec3 s=c*1e-3;bool an=a0<.8;for(int i=0;i<${low ? 9 : 14};i++){vec4 k=texture2D(t,u-vm*((float(i)+.5+j)/${low ? 9 : 14}.-.5));float p=an?(k.a<.8?1.:.03):(k.a>.8?1.:.0);s+=min(k.rgb,vec3(20.))*p;sw+=p;}c=s/sw;}}
        else if(dot(ve,ve)>1.6e-6){float j=ign(gl_FragCoord.xy)-.5;c=vec3(0.);for(int i=0;i<10;i++)c+=min(texture2D(t,u-ve*((float(i)+j)/9.-.5)).rgb,vec3(20.));c/=10.;}
        if(rfF>.5){vec4 r2=texture2D(rf,u);c=c*(1.-r2.a)+r2.rgb*r2.a;}
        if(fF>.001){float z=-pos(u).z,co=clamp(abs(z-foco)/z*fF,0.,1.);if(co>.02){vec3 b=vec3(0.);for(int i=0;i<16;i++){float r3=sqrt((float(i)+.5)/16.)*co*.012,an=float(i)*2.4+ign(gl_FragCoord.xy)*6.28;b+=texture2D(mf,u+vec2(cos(an)/as,sin(an))*r3).rgb;}c=mix(c,b/16.,smoothstep(.02,.25,co));}}
        if(d<.9999999){vec4 o4=texture2D(ao,u);float o=o4.a;vec3 rb=min(o4.rgb/(1.001-o4.rgb),vec3(3.));c=c*mix(vec3(1.),mix(vec3(o),vec3(1.),c/(c+1.)*.35),aoF)+rb*clamp(c/(dot(c,vec3(.333))+.12),0.,1.6)*.75;
          vec3 w=(iV*vec4(pos(u),0.)).xyz;float L=length(w);vec3 e=w/L;float hy=e.y*L*alt;float f=den*L*exp(-max(cam.y+20.,0.)*alt)*(abs(hy)<.001?1.:(1.-exp(-hy))/hy);f=max(1.-exp(-min(f,6.)),smoothstep(700.,2100.,L));if(tapaF>.5)f*=clamp(texture2D(t,u).a,0.,1.);
          float s=max(dot(e,sd),0.);vec3 fc=mix(hor,zen,.16)*.92+glow*(pow(s,5.)*.34+pow(s,42.)*.35);c=mix(c,fc,f);}
        if(poD>.0001){vec3 w=(iV*vec4(pos(u),0.)).xyz;float L=length(w);vec3 e=w/L;L=min(L,240.);float an=atan(e.x,e.z),nz=sin(an*9.+cam.z*.13)*.5+sin(an*21.-cam.z*.21+e.y*13.)*.3+sin(an*4.+e.y*17.)*.4;float h=clamp(1.-(cam.y+e.y*L*.5-poY)/42.,.12,1.);float g1=1.-exp(-L*poD*h*(1.+.22*nz));float s1=max(dot(e,sd),0.);c=mix(c,poC*(.60+.75*pow(s1,4.)+.30*max(e.y,0.)),g1);}
        {vec2 j=rx*(.6+ign(gl_FragCoord.xy+7.));vec2 r4=(texture2D(ry,u+j*vec2(1.,.35)).rg+texture2D(ry,u+j*vec2(-.35,1.)).rg+texture2D(ry,u-j*vec2(1.,.35)).rg+texture2D(ry,u-j*vec2(-.35,1.)).rg)*.25;c+=(r4.r*ryF+r4.g)*glow;}c+=texture2D(g,u).rgb*gl;c=aces(c*ex/.6*mix(1.,texture2D(ol,vec2(.5)).r,olF));
        if(luK<.5){float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,cT.x),vec3(0.));c*=mix(cS,cH,smoothstep(.03,.62,l));}
        c*=1.-.24*smoothstep(.5,1.2,r);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));if(luK>.5)c=texture(lut,clamp(c,0.,1.)*${((LN - 1) / LN).toFixed(6)}+${(.5 / LN).toFixed(6)}).rgb;else c=mix(c,c*c*(3.-2.*c),cT.y);gl_FragColor=vec4(c,nit2);}`,
      { dp, iP, iV, t: v(main.texture), g: v(B[0].texture), ao: v(aoB.texture), ry: v(raio.texture), sd: city.U.sd, hor: city.U.hor, zen: city.U.zen, glow: city.U.glow, cam: v(camera.position), bl: v(0), gl: v(.1), as, ex: v(1), den: v(.0016), alt: v(.012), aoF: v(1), ryF: v(0), nt: city.U.nt, poD: v(0), poY: v(0), poC: v(new T.Color()), rf: v(refl.texture), ol: v(olho[0].texture), mf: v(meio.texture), PA, cS: v(new T.Vector3(1, 1, 1)), cH: v(new T.Vector3(1, 1, 1)), cT: v(new T.Vector2(1.1, .2)), rx: v(new T.Vector2()), heroi: v(new T.Vector3()), lut: v(luT), luK: v(0), mb: v(0), tapaF: v(0), rfF: v(0), olF: v(0), foco: v(6), fF: v(0), ca: v(0), tt: v(0), trB: v(new T.Vector2()) });
    const suave = pass(`uniform sampler2D t;uniform vec2 px;uniform float s,nit;${IGN}float L(vec3 c){return dot(c,vec3(.299,.587,.114));}void main(){vec4 m4=texture2D(t,u);if(m4.a<.985){vec3 q=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)q+=texture2D(t,u+vec2(float(i),float(j))*px).rgb;gl_FragColor=vec4(mix(q/9.,m4.rgb,m4.a),1.);return;}vec3 m=m4.rgb,a=texture2D(t,u+vec2(-1.,-1.)*px).rgb,b=texture2D(t,u+vec2(1.,-1.)*px).rgb,c=texture2D(t,u+vec2(-1.,1.)*px).rgb,e=texture2D(t,u+px).rgb;float lm=L(m),la=L(a),lb=L(b),lc=L(c),le=L(e),mn=min(lm,min(min(la,lb),min(lc,le))),mx=max(lm,max(max(la,lb),max(lc,le)));vec3 o=m;
      if(mx-mn>max(.045,mx*.11)){vec2 d=vec2(-((la+lb)-(lc+le)),(la+lc)-(lb+le));float rd=max((la+lb+lc+le)*.03125,.0078);d=clamp(d/(min(abs(d.x),abs(d.y))+rd),-8.,8.)*px;vec3 A=.5*(texture2D(t,u-d/6.).rgb+texture2D(t,u+d/6.).rgb),Bb=A*.5+.25*(texture2D(t,u-d*.5).rgb+texture2D(t,u+d*.5).rgb);float lB=L(Bb);o=lB<mn||lB>mx?A:Bb;}else o=m+(m*4.-a-b-c-e)*nit;
      o+=(ign(gl_FragCoord.xy+s)-.5)*.014;gl_FragColor=vec4(o,1.);}`, { t: v(ldr.texture), px: v(new T.Vector2()), s: v(0), nit: v(.07) });
    /* correção de cor: cS pinta a sombra, cH a luz; sat é a saturação e con o contraste. Cada fase pode trazer a sua */
    const PADRAO = { cS: [.955, .995, 1.07], cH: [1.045, 1.004, .945], sat: 1.16, con: .19 }, NOITE = { cS: [.90, .97, 1.17], cH: [1.07, .995, .94], sat: 1.14, con: .20 }, COR = { dia: PADRAO, noite: NOITE, fixa: false, ar: 1 }, mix1 = (a, b, t) => a + (b - a) * t;
    let nivel = 2, qd = 0, escala = 1; /* escala: a cena é desenhada menor que a tela e ampliada no último passo, para manter os 60 quadros */ const draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(qs, oc); }, vs = new T.Vector3();
    function resize() { renderer.getDrawingBufferSize(size); size.x = Math.max(4, Math.round(size.x * escala)); size.y = Math.max(4, Math.round(size.y * escala)); main.setSize(size.x, size.y); ldr.setSize(size.x, size.y); const mw = Math.max(2, size.x >> 1), mh = Math.max(2, size.y >> 1); aoA.setSize(mw, mh); aoB.setSize(mw, mh); raio.setSize(Math.max(2, size.x >> 2), Math.max(2, size.y >> 2)); refl.setSize(mw, mh); meio.setSize(mw, mh); reduz.uniforms.px.value.set(.5 / size.x, .5 / size.y); olho.forEach(o => { if (o.width !== 1) o.setSize(1, 1); }); B.forEach((b, i) => b.setSize(Math.max(2, size.x >> (i + 1)), Math.max(2, size.y >> (i + 1)))); px.value.set(1 / mw, 1 / mh); fim.uniforms.rx.value.set(1 / raio.width, 1 / raio.height); render.semR = false; as.value = size.x / size.y; suave.uniforms.px.value.set(1 / size.x, 1 / size.y); suave.uniforms.nit.value = .07 + (1 - escala) * .14; }
    function render(night, blur) {
      const br = city.breu || 0; night = Math.max(night, br * .9); // no subsolo o olho se comporta como à noite
      const ac = renderer.autoClear, sa = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(main); city.tapa = false; renderer.render(scene, camera); fim.uniforms.tapaF.value = city.tapa && !render.trem ? 1 : 0; const calls = renderer.info.render.calls; renderer.shadowMap.autoUpdate = false;
      iP.value.copy(camera.projectionMatrixInverse); PM.value.copy(camera.projectionMatrix); iV.value.copy(camera.matrixWorld); const F = fim.uniforms;
      if (nivel > 1) { ao.uniforms.gi.value = nivel > 2 && !low ? 2.4 : 0; draw(ao, aoA); draw(aoBl, aoB); } F.aoF.value = nivel > 1 ? .92 : 0;
      const e = city.U.sd.value; vs.copy(e).multiplyScalar(500).add(camera.position).project(camera); const fr = camera.getWorldDirection(new T.Vector3()).dot(e), rf = nivel > 1 && fr > .1 && e.y > -.03 ? Math.min(1, (fr - .1) * 2) * city.raios * (1 - br * .7) : 0; F.ryF.value = rf; { const R = rays.uniforms, s2 = city.sol2, ma = s2 && s2.shadow.map, vk = nivel > 1 && ma && e.y > -.03 ? (city.volume ?? .0045) * (1 - br) * (1 - .55 * night) * (COR.ar ?? 1) : 0; R.rK.value = rf; R.vK.value = vk; if (vk) { R.sS.value = ma.depthTexture || ma.texture; R.sM.value.copy(s2.shadow.matrix); R.vB.value = camera.position.y - 6; } R.sol.value.set(vs.x * .5 + .5, vs.y * .5 + .5); if (rf > .01 || vk > 0) { if (!R.sS.value) R.sS.value = main.texture; draw(rays, raio); } else if (!render.semR) { renderer.setRenderTarget(raio); renderer.clear(); } render.semR = !(rf > .01 || vk > 0); }
      /* água e poças */ const temE = nivel > 1 && !low && (G.uMol.value > .05 || espelho.uniforms.nAg.value > .5); F.rfF.value = temE ? 1 : 0; if (temE) { espelho.uniforms.passos.value = nivel > 2 && !toque ? 48 : 28; draw(espelho, refl); }
      /* movimento da câmera desde o quadro anterior; se ela pulou de lugar, não há borrão */ if (camA.distanceTo(camera.position) > 2.2) temPA = false; camA.copy(camera.position); const agoraT = performance.now(), dtR = Math.min(.1, (agoraT - (render.t || agoraT)) / 1000); render.t = agoraT; F.mb.value = temPA && nivel > 1 && !render.parado ? (render.mov ?? 1) * .16 : 0; vA.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (!temPA) PA.value.copy(vA);
      { const q = render.trem, k = (render.mov ?? 1) > 0 && q ? 1 : 0; F.trB.value.set(k ? q.v : 0, k ? q.r : 0); if (k) { F.mb.value = 0; PA.value.copy(vA); } }
      F.fF.value = nivel > 1 ? render.foco || 0 : 0; if (F.fF.value > .001) draw(reduz, meio);
      corta.uniforms.th.value = 1.18 - .52 * night; draw(corta, B[0]); for (let i = 1; i < B.length; i++) { desce.uniforms.t.value = B[i - 1].texture; desce.uniforms.px.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); draw(desce, B[i]); }
      renderer.autoClear = false; for (let i = B.length - 1; i > 0; i--) { sobe.uniforms.t.value = B[i].texture; sobe.uniforms.px.value.set(.5 / B[i].width, .5 / B[i].height); draw(sobe, B[i - 1]); } renderer.autoClear = ac;
      F.bl.value = blur * (render.mov ?? 1); F.gl.value = .095 + .125 * night; { /* a noite tem a sua própria cor: sombra azulada e luz quente */ const a = COR.dia, b = COR.noite, n = COR.fixa ? 0 : night; for (const k of ['cS', 'cH']) F[k].value.set(mix1(a[k][0], b[k][0], n), mix1(a[k][1], b[k][1], n), mix1(a[k][2], b[k][2], n)); F.cT.value.set(mix1(a.sat, b.sat, n), mix1(a.con, b.con, n)); const k = COR.luz && city.time ? Math.min(1, city.time.baixo * 1.2) : 0; F.luK.value = k > .02 ? 1 : 0; if (k > .02) mistura(n, k); } F.ex.value = renderer.toneMappingExposure; F.den.value = city.neblina * (1 - br); { const p = city.poeira; F.poD.value = p ? p.d : 0; if (p) { F.poC.value.copy(p.c); F.poY.value = p.y; } } if (nivel > 1) { const a = olho[vezO], b = olho[vezO ^= 1]; pupila.uniforms.t.value = nivel > 1 && F.fF.value > .001 ? meio.texture : main.texture; pupila.uniforms.a.value = a.texture; pupila.uniforms.k.value = 1 - Math.exp(-dtR * 1.6); pupila.uniforms.alvo.value = (.185 - .10 * night) / Math.max(.3, renderer.toneMappingExposure / .62); draw(pupila, b); F.ol.value = b.texture; } F.olF.value = nivel > 1 ? .75 : 0;
      draw(fim, ldr); PA.value.copy(vA); temPA = true; suave.uniforms.s.value = (qd = (qd + 1) % 64) * 5.6; draw(suave, null); renderer.shadowMap.autoUpdate = sa; return calls;
    }
    return { /* agua: altura de uma lâmina que espelha; foco: distância nítida nas cenas */ agua(y) { espelho.uniforms.agua.value = y ?? -999; espelho.uniforms.nAg.value = y === null || y === undefined ? 0 : 1; }, foco(d, f) { fim.uniforms.foco.value = d; render.foco = f; }, heroi: fim.uniforms.heroi.value, movimento(v) { render.mov = v; }, /* borrão da fase do trem: v e r são os metros que o cenário e o corredor andam enquanto o obturador está aberto */ trem(o) { render.trem = o; }, cor(o) { COR.dia = o ? { ...PADRAO, ...o } : PADRAO; COR.luz = !o || !!o.luz; if (!lut.dia) { lut.dia = tabela(PADRAO, { viva: [9, 0] }); lut.noite = tabela(NOITE, { viva: [9, 0] }); lut.baixo = tabela(SOLBAIXO.base, SOLBAIXO); } COR.fixa = !!(o && o.fixa); COR.ar = o && o.ar !== undefined ? o.ar : 1; }, calor(v, t) { fim.uniforms.ca.value = v; fim.uniforms.tt.value = t % 1000; }, corte() { temPA = false; }, resize, render, set nivel(n) { nivel = n; }, get nivel() { return nivel; }, get escala() { return escala; }, set escala(v) { v = Math.max(.4, Math.min(1, v)); if (v === escala) return; escala = v; resize(); }, get pixels() { return main.width * main.height; } };
  }
  return { G, tx, mundo, superficie, foto, canal, NL, rua, fachada, LISO, tecido, placa, mar, CEU, pintaFachada, Imagem };
};
