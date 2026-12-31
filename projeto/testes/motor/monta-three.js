/* Monta o motor novo num arquivo só: node monta-three.js <pasta com node_modules/three e esbuild> [saída]
   Tira do pacote o que o jogo não usa (realidade virtual, comentários e espaços dos desenhos) e faz três remendos dentro do motor. Remendo que não encaixa interrompe a montagem. */
const path = require('path'), fs = require('fs'), M = path.resolve(process.argv[2] || '/tmp/motor/npm'), S = path.resolve(process.argv[3] || path.join(__dirname, 'three-novo.min.js')), es = require(path.join(M, 'node_modules/esbuild'));
const REMENDOS = [
  ['WebGLRenderer.js', 'material.onBeforeCompile( parameters, _this );', 'material.onBeforeCompile( parameters, _this ); __traduzMotor( parameters, material, _this );', 'tradutor depois do onBeforeCompile'],
  /* 163: envMapIntensity deixou de valer para o reflexo da cena inteira; o jogo regula o brilho de cada material por ele */
  ['WebGLRenderer.js', 'm_uniforms.envMapIntensity.value = scene.environmentIntensity;', 'm_uniforms.envMapIntensity.value = material.envMapIntensity;', 'força do reflexo por material'],
];
const feito = new Set();
const enxuga = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/[ \t]*\/\/.*$/gm, '').replace(/^[ \t]+/gm, '').replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n');
const cola = { name: 'cola', setup(b) {
  b.onResolve({ filter: /^three\/src\// }, a => ({ path: path.join(M, 'node_modules', a.path) })); /* a pasta testes/ tem o three 128 dela: sem isto era ele que entrava */
  b.onResolve({ filter: /WebXRManager\.js$/ }, () => ({ path: 'xr', namespace: 'vazio' }));
  b.onLoad({ filter: /.*/, namespace: 'vazio' }, () => ({ contents: 'export class WebXRManager{constructor(){this.enabled=false;this.isPresenting=false;this.cameraAutoUpdate=false;}getCamera(){return null;}hasDepthSensing(){return false;}getDepthSensingMesh(){return null;}getEnvironmentBlendMode(){return "opaque";}getFrame(){return null;}getSession(){return null;}getReferenceSpace(){return null;}setAnimationLoop(){}addEventListener(){}removeEventListener(){}dispose(){}updateCamera(){}getController(){return null;}setUserCamera(){}}' }));
  b.onLoad({ filter: /three[\\/]src[\\/].*\.js$/ }, a => { let c = fs.readFileSync(a.path, 'utf8'); if (/\.glsl\.js$/.test(a.path)) c = c.replace(/\/\* glsl \*\/\s*`([\s\S]*?)`/g, (m, t) => '`' + enxuga(t) + '`'); for (const [f, de, para, nome] of REMENDOS) if (a.path.endsWith('/renderers/' + f)) { if (!c.includes(de)) throw new Error('remendo não encaixou: ' + nome); c = c.split(de).join(para); feito.add(nome); } return { contents: c }; });
} };
es.build({ entryPoints: [path.join(__dirname, 'ponte.js')], bundle: true, minify: !process.env.LEGIVEL, format: 'iife', target: ['es2020'], outfile: S, nodePaths: [path.join(M, 'node_modules')], plugins: [cola], legalComments: 'none', banner: { js: '/*! three.js r188, https://threejs.org, MIT. Copyright 2010-2026 three.js authors. Montado para o Salto Urbano por testes/motor/monta-three.js */' } })
  .then(() => { if (feito.size !== REMENDOS.length) throw new Error('faltou remendo'); const z = require('zlib'), t = fs.readFileSync(S); console.log(S, t.length, 'bytes; gzip', z.gzipSync(t, { level: 9 }).length, '; brotli', z.brotliCompressSync(t).length); }).catch(e => { console.error(e.message); process.exit(1); });
