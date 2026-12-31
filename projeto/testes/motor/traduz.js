/* Tradutor: pega o desenho (GLSL) que o jogo escreveu para o Three r128, já com as trocas do onBeforeCompile, e troca os nomes que mudaram.
   Roda antes de o motor abrir os #include, então só mexe no texto do jogo; os pedaços do motor novo ficam como são. */
const N = /* antigo → novo */ [
  [/\bgeometryNormal\b(?!\/\*)/g, 'nonPerturbedNormal'],               /* 157: o nome mudou de dono: agora geometryNormal é a normal já com o relevo */
  [/\bgeometry\.normal\b/g, 'geometryNormal'], [/\bgeometry\.viewDir\b/g, 'geometryViewDir'], [/\bgeometry\.position\b/g, 'geometryPosition'], /* 157: GeometricContext acabou */
  [/\bspecularRoughness\b/g, 'roughness'],                              /* 132 */
  [/getDirectionalDirectLightIrradiance\(\s*directionalLight,\s*geometry,\s*directLight\s*\)/g, 'getDirectionalLightInfo( directionalLight, directLight )'],
  [/#include <encodings_fragment>/g, '#include <colorspace_fragment>'], /* 154 */
  [/material\.specularColor=mix\(material\.specularColor,(vec3\([^)]*\)),vidro\);/g, 'material.specularColor=mix(material.specularColor,$1,vidro);material.specularColorBlended=mix(material.specularColorBlended,$1,vidro);'], /* 180: o brilho do metal e o do resto agora andam separados */
  [/\bmapTexelToLinear\b/g, ''],                                        /* 137: a placa já entrega a cor aberta */
];
/* só no desenho dos pontos (fragment): no motor novo a cor da malha tem quatro números, e a cor da peça sem o metal mudou de nome */
const F = [[/\bvColor\b(?!\.)/g, 'vColor.rgb'], [/(\+=[^;]*?)\bmaterial\.diffuseColor\b/g, '$1material.diffuseContribution'], [/(\+=[^;]*?)\bmaterial\.specularColor\b/g, '$1material.specularColorBlended']];
/* 151: a base do relevo já vem pronta em tbn. O terceiro valor pode ser uma conta com parênteses dentro, então ele é separado contando os parênteses */
function relevo(s) { for (let i; (i = s.indexOf('perturbNormal2Arb(')) >= 0;) { const a = []; let n = 0, k = i + 18, de = k; for (; k < s.length; k++) { const c = s[k]; if (c === '(') n++; else if (c === ')' && n-- === 0) break; else if (c === ',' && n === 0) { a.push(s.slice(de, k)); de = k + 1; } } a.push(s.slice(de, k)); s = s.slice(0, i) + `normalize(tbn*(${a[2]}))` + s.slice(k + 1); } return s; }
/* 182: o mapa de sombra só responde sim ou não: o ar iluminado (computador) pergunta à placa em vez de comparar o número */
const AR = [[/uniform sampler2D t,sS;/, 'uniform sampler2D t;uniform highp sampler2DShadow sS;'], [/step\(c\.z-\.0016,lon\(texture2D\(sS,c\.xy\)\)\)/, 'texture(sS,vec3(c.xy,c.z-.0016))'], [/float lon\(vec4 v\)\{[^}]*\}/, '']];
const usa = new Map(); export const contagem = usa;
export function traduz(p, m, r, SRGB) {
  let a = p.vertexShader, f = p.fragmentShader; const a0 = a, f0 = f;
  for (const [de, para] of N) { a = a.replace(de, para); f = f.replace(de, para); } for (const [de, para] of F) f = f.replace(de, para); f = relevo(f); if (f.includes('t,sS;')) for (const [de, para] of AR) f = f.replace(de, para);
  if (!m.isShaderMaterial && /\bvUv\b/.test(f + a)) { a = '#define USE_UV\n' + a; f = '#define USE_UV\n' + f; } /* 151: cada imagem ganhou a sua coordenada; a comum só existe se alguém pedir */
  /* 137 e 152: alvo de imagem em sRGB. O desenho antigo gravava o número já fechado; agora quem fecha é a placa, então ele tem de sair aberto */
  if (m.isShaderMaterial) { const t = r.getRenderTarget(); if (t && t.texture.colorSpace === SRGB) f = f.replace(/\}\s*$/, 'gl_FragColor.rgb=mix(pow(gl_FragColor.rgb*.9478672986+vec3(.0521327014),vec3(2.4)),gl_FragColor.rgb*.0773993808,vec3(lessThanEqual(gl_FragColor.rgb,vec3(.04045))));}'); }
  if (a !== a0 || f !== f0) usa.set(m.customProgramCacheKey.toString().length > 60 ? m.type : m.customProgramCacheKey(), 1);
  p.vertexShader = a; p.fragmentShader = f;
}
