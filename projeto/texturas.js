/* Texturas: carrega as imagens dos materiais antes de a cidade nascer e prepara tudo na placa de vídeo.
   Cada material tem cor e relevo em cinza. Do relevo saem, uma vez só, a direção da luz (rg), a aspereza (b) e a sombra dos vãos (a). */
window.Fotos = (() => {
  const LISTA = ['asfalto', 'tijolo', 'madeira', 'concreto', 'concretov', 'reboco', 'cobertura', 'chapa', 'ferrugem', 'calcada'], im = {}, nomes = LISTA.flatMap(n => [`tx_${n}`, `tx_${n}_h`]), grande = n => Carga.low ? n + '_512.webp' : n + '.webp';
  const abre = (n, k = n) => Carga.img(n).then(i => { im[k] = i; }, () => console.warn('textura não abriu: ' + n));
  /* o menu abre com os vinte desenhos pequenos, numa imagem só; os grandes entram depois, um material por vez, no lugar deles */
  const leves = () => Carga.img('tx_leve.webp').then(a => nomes.forEach((n, i) => { const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(a, i % 5 * 256, (i / 5 | 0) * 256, 256, 256, 0, 0, 256, 256); im[n + '.webp'] = c; }), () => 0);
  return { LISTA, im, grandes: nomes.map(grande), traz: n => Promise.all([n, n + '_h'].map(q => abre(grande('tx_' + q), `tx_${q}.webp`))), pronto: Promise.race([Promise.all([window.__parado ? Promise.all(nomes.map(n => abre(grande(n), n + '.webp'))) : leves(), abre('tx_ruido.png'), abre('tx_trama.png')]), new Promise(ok => setTimeout(ok, 20000))]) };
})();
/* Textura desenhada na hora: a tela 2D só existe enquanto a placa copia. O iPhone tem um teto para a soma das telas, e quem passava por várias fases chegava a 140 MB delas guardadas.
   faz() devolve uma tela por textura. Se a imagem sair da placa (troca de fase, placa reiniciada), three.js pede t.image de novo e ela é desenhada outra vez. O desenho não pode mexer em sorteio de mapa: quem usa sorteio guarda e devolve a semente */
window.Receita = function (T, n, faz) {
  const larga = c => { if (c && c.getContext) c.width = c.height = 0; }, telas = [].concat(faz()), sobe = telas.map(() => false), ts = [];
  for (let i = 0; i < n; i++) {
    const t = new T.Texture(); ts.push(t); t.receita = true;
    Object.defineProperty(t, 'image', { configurable: true, get() { if (!telas[i]) [].concat(faz()).forEach((c, k) => { if (k !== i && (telas[k] || sobe[k])) larga(c); else telas[k] = c; }); return telas[i]; }, set(c) { telas[i] = c; } });
    t.larga = () => { larga(telas[i]); telas[i] = null; }; t.onUpdate = () => { sobe[i] = true; t.larga(); }; t.addEventListener('dispose', () => { sobe[i] = false; t.larga(); }); t.needsUpdate = true;
  }
  return n > 1 ? ts : ts[0];
};
window.Texturas = function (T, renderer, low) {
  const im = Fotos.im, S = low ? 512 : 1024, an = Math.min(renderer.capabilities.getMaxAnisotropy(), low ? 2 : 8), refazer = [];
  const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  const vert = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', passe = (fs, un) => new T.ShaderMaterial({ uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: vert, fragmentShader: 'varying vec2 u;' + fs }), v = value => ({ value });
  function desenha(m, rt) { const a = renderer.getRenderTarget(), x = renderer.xr.enabled, s = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; quad.material = m; renderer.setRenderTarget(rt); renderer.render(qs, oc); renderer.setRenderTarget(a); renderer.shadowMap.autoUpdate = s; }
  const alvo = (n, srgb, af = an) => { const r = new T.WebGLRenderTarget(n, n, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false, stencilBuffer: false, anisotropy: af }); r.texture.anisotropy = af; if (srgb) r.texture.encoding = T.sRGBEncoding; return r; };
  const reduz = (i, n) => { if (!i || i.width <= n) return i; const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(i, 0, 0, n, n); return c; };
  const imagem = (i, o = {}) => { const t = new T.Texture(i || (() => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 4, 4); return c; })()); t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return Object.assign(t, o); };
  const ruido = imagem(im['tx_ruido.png']), trama = imagem(im['tx_trama.png'], { anisotropy: an });

  /* ---------- do relevo para luz, aspereza e sombra ---------- */
  const relevo = passe(`uniform sampler2D h,c;uniform float px,f,r0,rh,rc,ao;float H(vec2 q){return texture2D(h,q).r;}
    void main(){float a=H(u),x=(H(u+vec2(px,0.))-H(u-vec2(px,0.)))*f,y=(H(u+vec2(0.,px))-H(u-vec2(0.,px)))*f;vec3 n=normalize(vec3(-x,-y,1.));
      float m=0.;for(int i=0;i<12;i++){float t=float(i)*2.399963,r=px*(1.5+float(i)*1.7);m+=max(0.,H(u+vec2(cos(t),sin(t))*r)-a);}
      gl_FragColor=vec4(n.xy*.5+.5,clamp(r0+rh*(a-.5)+rc*(dot(texture2D(c,u).rgb,vec3(.3,.6,.1))-.5),.02,1.),clamp(1.-m*ao,0.,1.));}`, { h: v(null), c: v(null), px: v(1 / S), f: v(4), r0: v(.8), rh: v(0), rc: v(0), ao: v(.3) });
  /* f: força do relevo; r0, rh, rc: aspereza base, quanto muda com a altura e com o claro da cor; ao: sombra dos vãos */
  const DE = { asfalto: [5, .86, -.10, -.35, .22], tijolo: [4.2, .88, -.05, -.10, .34], madeira: [3, .74, .10, -.10, .30], concreto: [3.4, .84, -.10, -.18, .30], concretov: [4.6, .74, -.18, .20, .34], reboco: [2.2, .90, -.06, 0, .20], cobertura: [2.6, .92, -.05, -.14, .22], chapa: [1.3, .36, -.10, -.55, .14], ferrugem: [3.6, .72, -.34, -.20, .26], calcada: [3.4, .84, .06, -.16, .30] };
  const feitas = {}, larga = c => { if (c && c.getContext) c.width = c.height = 0; }; /* o iPhone tem um teto para a soma das telas de desenho: depois que a placa copia, a tela é solta */
  function foto(n) {
    if (feitas[n]) return feitas[n]; const [f, r0, rh, rc, ao] = DE[n], cor = imagem(reduz(im[`tx_${n}.webp`], S), { anisotropy: an, encoding: T.sRGBEncoding }), lado = () => Math.min(S, (im[`tx_${n}_h.webp`] || { width: S }).width), rt = alvo(lado(), false);
    const faz = () => { const L = lado(), h = imagem(reduz(im[`tx_${n}_h.webp`], S)), q = relevo.uniforms; if (rt.width !== L) rt.setSize(L, L); Object.assign(q.h, { value: h }); q.c.value = cor; q.px.value = 1 / L; q.f.value = f * L / 512; q.r0.value = r0; q.rh.value = rh; q.rc.value = rc; q.ao.value = ao; desenha(relevo, rt); h.dispose(); };
    faz(); refazer.push(faz); return feitas[n] = { cor, nra: rt.texture, troca() { cor.image = reduz(im[`tx_${n}.webp`], S) || cor.image; cor.needsUpdate = true; faz(); } };
  }
  /* troca os desenhos pequenos pelos grandes, um material por vez, com folga entre eles */
  async function completa(folga) { await Promise.all(Fotos.LISTA.map(n => Fotos.traz(n).then(async () => { if (feitas[n]) { fila = fila.then(folga); await fila; feitas[n].troca(); } }))); }
  let fila = Promise.resolve();

  /* ---------- superfícies desenhadas: sujeira, grão e relevo calculados pela placa de vídeo, e não mais ponto a ponto ---------- */
  const suja = passe('uniform sampler2D c,ru;uniform float d,g;void main(){float a=texture2D(ru,u).r*.62+texture2D(ru,u*3.+.37).r*.38,b=texture2D(ru,u*4.+.11).g*.5+texture2D(ru,u*9.+.7).g*.5;gl_FragColor=vec4(clamp(texture2D(c,u).rgb*(1.+(a-.5)*d*2.+(b-.5)*g*2.),0.,1.),1.);}', { c: v(null), ru: v(ruido), d: v(0), g: v(0) });
  const inclina = passe('uniform sampler2D h,ru;uniform float px,f,b;float H(vec2 q){return texture2D(h,q).r+(texture2D(ru,q*4.+.11).g*.5+texture2D(ru,q*9.+.7).g*.5-.5)*b;}void main(){vec3 n=normalize(vec3(-(H(u+vec2(px,0.))-H(u-vec2(px,0.)))*f,-(H(u+vec2(0.,px))-H(u-vec2(0.,px)))*f,1.));gl_FragColor=vec4(n*.5+.5,1.);}', { h: v(null), ru: v(ruido), px: v(0), f: v(0), b: v(0) });
  function assa(pinta, o) { // pinta() devolve as telas de cor e relevo
    const N = o.n, a = alvo(N, true, low ? 2 : 6), b = alvo(N, false, low ? 2 : 4), faz = () => { const [c, h] = pinta().slice(0, 2).map(q => imagem(q)); Object.assign(suja.uniforms.c, { value: c }); suja.uniforms.d.value = o.dirt; suja.uniforms.g.value = o.grain; desenha(suja, a); const q = inclina.uniforms; q.h.value = h; q.px.value = 1 / N; q.f.value = o.normal * N / 512; q.b.value = o.bump; desenha(inclina, b); c.dispose(); h.dispose(); larga(c.image); larga(h.image); };
    faz(); refazer.push(faz); return [a.texture, b.texture];
  }
  /* material desenhado aqui dentro (tapete, armário, forro...): f pinta a cor e o relevo, e passa pelo mesmo cálculo das fotos. g dá as fotos originais para serem recortadas */
  function desenho(n, f, de, lado = S) {
    if (feitas[n]) return feitas[n]; const cor = imagem(null, { anisotropy: an, encoding: T.sRGBEncoding }), rt = alvo(lado, false), [f1, r0, rh, rc, ao] = de; cor.onUpdate = () => larga(cor.image);
    const faz = () => { const cv = () => { const c = document.createElement('canvas'); c.width = c.height = lado; return c; }, a = cv(), b = cv(), ca = a.getContext('2d'), cb = b.getContext('2d'); cb.fillStyle = '#808080'; cb.fillRect(0, 0, lado, lado); f(ca, cb, lado, k => im[`tx_${k}.webp`], k => im[`tx_${k}_h.webp`]); cor.image = a; cor.needsUpdate = true;
      const h = imagem(b), q = relevo.uniforms; Object.assign(q.h, { value: h }); q.c.value = cor; q.px.value = 1 / lado; q.f.value = f1 * lado / 512; q.r0.value = r0; q.rh.value = rh; q.rc.value = rc; q.ao.value = ao; desenha(relevo, rt); h.dispose(); larga(b); }; faz(); refazer.push(faz); return feitas[n] = { cor, nra: rt.texture, solta() { cor.dispose(); rt.dispose(); refazer.splice(refazer.indexOf(faz), 1); delete feitas[n]; } };
  }
  /* a placa de vídeo voltou vazia: refaz tudo. O que falhar por falta de memória não derruba o resto e é tentado de novo; antes, uma falha aqui deixava todos os prédios pretos */
  let tenta = 0; function refaz(lista = refazer.slice(), n = 0) { clearTimeout(tenta); const falhou = lista.filter(f => { if (!refazer.includes(f)) return false; try { f(); return false; } catch (e) { return true; } }); if (falhou.length) tenta = setTimeout(() => refaz(falhou, n + 1), Math.min(4000, 300 * 2 ** n)); return falhou.length; }
  return { completa, foto, desenho, assa, ruido, trama, S, refaz: () => refaz(), junta: f => { refazer.push(f); return () => refazer.splice(refazer.indexOf(f), 1); }, solta(n) { if (feitas[n] && feitas[n].solta) feitas[n].solta(); } };
};
