/* As trocas que visual.js faz nos pedaços internos do Three, reescritas para a versão 188. Cada uma grita no console se o texto procurado não estiver lá. */
export function troca(texto, de, para, onde) {
  const tem = de instanceof RegExp ? new RegExp(de.source, de.flags.replace('g', '')).test(texto) : texto.includes(de);
  if (!tem) { console.error('[troca] não encaixou: ' + onde); globalThis.__trocasRuins = (globalThis.__trocasRuins || 0) + 1; return texto; }
  globalThis.__trocasBoas = (globalThis.__trocasBoas || 0) + 1; return texto.replace(de, typeof para === 'string' ? () => para : para);
}
export const pedacos = {
  /* o que o motor mudou e o jogo não tem como saber */
  base(SC) {
    const t = (n, de, para, onde) => { SC[n] = troca(SC[n], de, para, `${n}: ${onde}`); };
    /* 155: a força das luzes deixou de ser multiplicada por pi dentro do desenho. O jogo foi regulado com ela */
    t('lights_pars_begin', 'light.color = directionalLight.color;', 'light.color = directionalLight.color * PI;', 'força do sol'); t('lights_pars_begin', 'light.color = pointLight.color;', 'light.color = pointLight.color * PI;', 'força das lâmpadas');
    t('lights_pars_begin', 'light.color = spotLight.color * spotAttenuation;', 'light.color = spotLight.color * spotAttenuation * PI;', 'força dos refletores'); t('lights_pars_begin', 'vec3 irradiance = ambientLightColor;', 'vec3 irradiance = ambientLightColor * PI;', 'força da luz ambiente');
    t('lights_pars_begin', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight ) * PI;', 'força da luz de céu e chão');
    /* 155: a queda com a distância passou a ser a física; a antiga é uma rampa que chega a zero no raio */
    t('lights_pars_begin', /float distanceFalloff = [\s\S]*?return distanceFalloff;/, 'return cutoffDistance > 0.0 && decayExponent > 0.0 ? pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent ) : 1.0;', 'queda da luz com a distância');
    /* 182: o mapa de sombra virou textura de profundidade e a placa compara e mistura quatro pontos de uma vez. Quatro leituras dão exatamente o filtro de 3x3 da 128, que usava dezesseis */
    t('shadowmap_pars_fragment', /vec2 texelSize = vec2\( 1\.0 \) \/ shadowMapSize;\s*vec2 radius = [\s\S]*?\) \* 0\.2;/, `vec2 qs = shadowCoord.xy * shadowMapSize + 0.5, fs = fract( qs ), bs = floor( qs ) - 0.5, w1 = 2.0 - fs, w2 = 1.0 + fs, o1 = ( bs - 1.0 + 1.0 / w1 ) / shadowMapSize, o2 = ( bs + 1.0 + fs / w2 ) / shadowMapSize;
      shadow = ( w1.x * w1.y * texture( shadowMap, vec3( o1, shadowCoord.z ) ) + w2.x * w1.y * texture( shadowMap, vec3( o2.x, o1.y, shadowCoord.z ) ) + w1.x * w2.y * texture( shadowMap, vec3( o1.x, o2.y, shadowCoord.z ) ) + w2.x * w2.y * texture( shadowMap, vec3( o2, shadowCoord.z ) ) ) / 9.0;`, 'filtro da sombra');
    /* 151: a coordenada comum volta a acompanhar a imagem de cor, como antes */
    t('uv_vertex', /vUv = vec3\( uv, 1 \)\.xy;/, '#ifdef USE_MAP\n vUv = ( mapTransform * vec3( uv, 1 ) ).xy;\n#else\n vUv = uv;\n#endif', 'coordenada da imagem');
    SC.lights_fragment_maps = SC.lights_fragment_maps.replace(/\bgeometryNormal\b/g, 'geometryNormal/**/'); /* marca: este nome já é o novo, o tradutor não mexe */
  },
  /* as do jogo: reflexo fosco, luz do céu por conta, uma leitura para rugosidade e metal, sombra em duas distâncias */
  jogo(SC, low, toque, ultra) {
    const t = (n, de, para, onde) => { SC[n] = troca(SC[n], de, para, `${n}: ${onde}`); };
    t('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal/**/ );', 'vec3 ceuL;\n#ifdef SEM_REFLEXO\nceuL = luzAmb( geometryNormal/**/ );\n#else\nceuL = getIBLIrradiance( geometryNormal/**/ );\n#endif\nirradiance += ceuL;', 'luz do céu por conta');
    t('lights_fragment_maps', 'vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal/**/, material.roughness );', `vec3 iblRadiance;{\n#ifdef SEM_REFLEXO\nfloat fosco = 1.;\n#else\nfloat fosco = smoothstep( .62, .78, material.roughness );\n#endif\niblRadiance = ceuL * RECIPROCAL_PI * fosco; if ( fosco < 1. ) iblRadiance += getIBLRadiance( geometryViewDir, geometryNormal/**/, material.roughness ) * ( 1. - fosco ); }`, 'reflexo fosco');
    SC.metalnessmap_fragment = 'float metalnessFactor = metalness;\n#ifdef USE_METALNESSMAP\n#if defined( USE_ROUGHNESSMAP ) && ! defined( METAL_SEPARADO )\nmetalnessFactor *= texelRoughness.b;\n#else\nmetalnessFactor *= texture2D( metalnessMap, vMetalnessMapUv ).b;\n#endif\n#endif';
    t('shadowmap_pars_fragment', '#ifdef USE_SHADOWMAP', `#ifdef USE_SHADOWMAP
      #ifdef SOMBRA_LEVE
      float sombraLeve( sampler2DShadow mapa, vec2 tam, float vies, vec4 co, float raio ) {
        co.xyz /= co.w; co.z += vies; if ( co.z > 1. || any( lessThan( co.xy, vec2( 0. ) ) ) || any( greaterThan( co.xy, vec2( 1. ) ) ) ) return 1.;
        float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2832, s = 0.; for ( int i = 0; i < 3; i ++ ) { float a = g + float( i ) * 2.0944; s += texture( mapa, vec3( co.xy + vec2( cos( a ), sin( a ) ) * raio / tam, co.z ) ); } return s / 3.;
      }
      #endif
      /* quatro leituras viraram uma: a placa mistura os quatro vizinhos; a curva suave entra no lugar onde se lê */
      float sombraLonge( sampler2DShadow mapa, vec2 tam, float vies, vec4 co ) {
        co.xyz /= co.w; co.z += vies; if ( co.z > 1. || any( lessThan( co.xy, vec2( 0. ) ) ) || any( greaterThan( co.xy, vec2( 1. ) ) ) ) return 1.;
        vec2 p = co.xy * tam - .5, f = fract( p ); f = f * f * ( 3. - 2. * f ); return texture( mapa, vec3( ( floor( p ) + .5 + f ) / tam, co.z ) );
      }
      #ifndef SOMBRAS
      #define SOMBRAS ${toque ? ultra ? 14 : 10 : ultra ? 26 : 14}
      #endif
      /* a profundidade deixou de poder ser lida como número (a placa só responde sim ou não), então a abertura da borda usa a conta de quantos pontos tampam */
      float sombraMacia( sampler2DShadow mapa, vec2 tam, float vies, vec4 co, float luz ) {
        co.xyz /= co.w; co.z += vies; if ( co.z > 1. || any( lessThan( co.xy, vec2( 0. ) ) ) || any( greaterThan( co.xy, vec2( 1. ) ) ) ) return 1.;
        vec2 t = 1. / tam; float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2832, perto = 0., s = 0.;
        for ( int i = 0; i < 6; i ++ ) { float r = 2.4 * sqrt( ( float( i ) + .5 ) / 6. ), a = g + float( i ) * 2.399963; perto += 1. - texture( mapa, vec3( co.xy + vec2( cos( a ), sin( a ) ) * r * t, co.z - .004 ) ); }
        float ab = mix( 1.25, luz * .55, smoothstep( 0., 6., perto ) ); for ( int i = 0; i < SOMBRAS; i ++ ) { float r = sqrt( ( float( i ) + .5 ) / float( SOMBRAS ) ), a = g + float( i ) * 2.399963; s += texture( mapa, vec3( co.xy + vec2( cos( a ), sin( a ) ) * r * t * ab, co.z - r * ab * 1.8e-4 ) ); }
        return s / float( SOMBRAS );
      }`, 'funções de sombra');
    { const a = SC.lights_fragment_begin, i = a.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = a.indexOf('#endif', a.indexOf('#pragma unroll_loop_end', i)) + 6;
      if (i < 0 || j < 6) console.error('[troca] não encaixou: lights_fragment_begin: sombra em duas distâncias'); else {
        const RE = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', antes = a.slice(0, i), DS = k => `directionalShadowMap[ ${k} ], directionalLightShadows[ ${k} ].shadowMapSize, directionalLightShadows[ ${k} ].shadowBias`;
        if (!antes.includes(RE)) console.error('[troca] não encaixou: lights_fragment_begin: lâmpada apagada não é calculada');
        SC.lights_fragment_begin = antes.split(RE).join(`if ( directLight.visible ) { ${RE} }`) + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
      DirectionalLight directionalLight = directionalLights[ 0 ]; getDirectionalLightInfo( directionalLight, directLight );
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if ( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. ) {
        vec3 sq = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w; vec2 sb = abs( sq.xy - .5 ) * 2.; float sk = max( smoothstep( .80, .97, max( sb.x, sb.y ) ), step( .985, sq.z ) ), sh = 1.;
        #ifdef SOMBRA_LEVE
        if ( sk < 1. ) sh = sombraLeve( ${DS(0)}, vDirectionalShadowCoord[ 0 ], 3.5 );
        #if NUM_DIR_LIGHT_SHADOWS > 1
        if ( sk > 0. ) sh = mix( sh, sombraLeve( ${DS(1)}, vDirectionalShadowCoord[ 1 ], 1.2 ), sk );
        #endif
        #else
        if ( sk < 1. ) sh = ${low ? 'getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1., directionalLightShadows[ 0 ].shadowBias, 1., vDirectionalShadowCoord[ 0 ] )' : `sombraMacia( ${DS(0)}, vDirectionalShadowCoord[ 0 ], 26. )`};
        #if NUM_DIR_LIGHT_SHADOWS > 1
        ${low ? `sh = mix( sh, 1., sk ); float foraR = smoothstep( 9., 14., abs( cameraPosition.x - dot( viewMatrix[ 0 ].xyz, vViewPosition ) ) ); if ( foraR > 0. ) sh = min( sh, mix( 1., sombraLonge( ${DS(1)}, vDirectionalShadowCoord[ 1 ] ), foraR ) );` : `if ( sk > 0. ) sh = mix( sh, sombraLonge( ${DS(1)}, vDirectionalShadowCoord[ 1 ] ), sk );`}
        #endif
        #endif
        directLight.color *= sh;
      }
      #endif
      ${RE}
    #endif` + a.slice(j); globalThis.__trocasBoas = (globalThis.__trocasBoas || 0) + 1; } }
  },
};
