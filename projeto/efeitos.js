/* Efeitos: borrão de velocidade, brilho, riscos de vento, rastro das mãos e onda de impacto. */
window.Efeitos = function (T, renderer, scene, camera, low) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, size = new T.Vector2();
  const opt = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, encoding: T.sRGBEncoding };
  let imagem = null; const main = renderer.capabilities.isWebGL2 ? new T.WebGLMultisampleRenderTarget(4, 4, opt) : new T.WebGLRenderTarget(4, 4, opt);
  const a = new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), b = a.clone();
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  const pass = (fs, u) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + fs });
  const bright = pass('uniform sampler2D t;uniform float th;void main(){vec3 c=texture2D(t,u).rgb;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,1.,m),1.);}', { t: { value: main.texture }, th: { value: .8 } });
  const gauss = pass('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.2;for(int i=1;i<6;i++){float f=float(i)*1.5,w=.145-.022*float(i);c+=(texture2D(t,u+d*f).rgb+texture2D(t,u-d*f).rgb)*w;}gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new T.Vector2() } });
  const final = pass(`uniform sampler2D t,g;uniform float bl,gl,as;
    void main(){vec2 q=u-vec2(.5,.47);float r=length(q*vec2(as,1.)),k=smoothstep(.20,.85,r)*bl;vec3 c=texture2D(t,u).rgb;
      if(k>.002){float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);c=vec3(0.);for(int i=0;i<12;i++){float s=1.-k*.16*(float(i)+j)/12.;c+=texture2D(t,vec2(.5,.47)+q*s).rgb;}c/=12.;}
      c+=texture2D(g,u).rgb*gl;c=mix(c,c*c*(3.-2.*c),.16);c*=1.-.30*smoothstep(.45,1.15,r);gl_FragColor=vec4(c,1.);}`, { t: { value: main.texture }, g: { value: a.texture }, bl: { value: 0 }, gl: { value: .2 }, as: { value: 1 } });
  function resize() { if (imagem) { imagem.resize(); return; } renderer.getDrawingBufferSize(size); main.setSize(size.x, size.y); const w = Math.max(2, size.x >> 2), h = Math.max(2, size.y >> 2); a.setSize(w, h); b.setSize(w, h); final.uniforms.as.value = Math.min(1.8, size.x / size.y); }
  const draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(qs, cam); };

  // riscos de vento em volta da câmera
  const N = low ? 30 : 70, lp = new Float32Array(N * 6), seeds = Array.from({ length: N }, () => ({ a: Math.random() * 6.28, r: 1.4 + Math.random() * 2.6, z: -Math.random() * 16 }));
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); const wind = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false })); wind.frustumCulled = false; camera.add(wind); scene.add(camera);
  // rastros
  const TN = 18, trails = [0, 1].map(() => { const g = new T.BufferGeometry(), ix = [], col = new Float32Array(TN * 6); for (let i = 0; i < TN - 1; i++) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } for (let i = 0; i < TN * 2; i++) { const f = (1 - (i >> 1) / (TN - 1)) ** 2; col[i * 3] = f; col[i * 3 + 1] = f * .34; col[i * 3 + 2] = f * .16; } g.setAttribute('position', new T.BufferAttribute(new Float32Array(TN * 6), 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, opacity: 0 })); m.frustumCulled = false; scene.add(m); return { m, pts: Array.from({ length: TN }, () => new T.Vector3()) }; });
  let rastro = [[1, .34, .16]], rt = 0; function setRastro(cores) { rastro = cores.map(h => [1, 3, 5].map(i => (parseInt(h.substr(i, 2), 16) / 255) ** 1.6)); pintar(); }
  function pintar() { trails.forEach(t => { const c = t.m.geometry.attributes.color; for (let i = 0; i < TN * 2; i++) { const u = (i >> 1) / (TN - 1), f = (1 - u) ** 2, n = rastro.length, x = n > 1 ? ((u * n * 1.5 + rt) % n + n) % n : 0, a = rastro[x | 0], b = rastro[((x | 0) + 1) % n], k = x % 1; c.setXYZ(i, f * (a[0] + (b[0] - a[0]) * k), f * (a[1] + (b[1] - a[1]) * k), f * (a[2] + (b[2] - a[2]) * k)); } c.needsUpdate = true; }); }
  // onda de poeira no pouso
  const ring = new T.Mesh(new T.RingGeometry(.72, 1, 40), new T.MeshBasicMaterial({ color: 0xe8dccb, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring); let ringT = 0, ringS = 1;
  // marca de onde o pé vai cair
  const alvo = new T.Mesh(new T.RingGeometry(.30, .38, 32), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); alvo.rotation.x = -Math.PI / 2; alvo.visible = false; scene.add(alvo);
  /* queda alta: o anel de fora fecha sobre o de dentro e chega junto com o corpo. Verde é a hora de apertar */
  const anM = [0, 1].map(() => new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: T.DoubleSide, fog: false })), anel = new T.Group(), anA = new T.Mesh(new T.CircleGeometry(1.7, 40), anM[0]), anB = new T.Mesh(new T.RingGeometry(.80, 1, 48), anM[1]), anN = new T.Vector3(), anZ = new T.Vector3(0, 0, 1); anel.add(anA, anB); anel.visible = false; anel.renderOrder = anA.renderOrder = anB.renderOrder = 8; scene.add(anel); let anO = 0;
  function fechaAnel(dt, a) { anO += ((a ? 1 : 0) - anO) * Math.min(1, dt * 12); anel.visible = anO > .03; if (!a) { for (const m of anM) m.opacity = anO * .8; return; } const agora = a.t < .30; anel.position.set(a.x, a.y + .12, a.z); anel.quaternion.setFromUnitVectors(anZ, anN.set(-(a.gx || 0), 1, -(a.gz || 0)).normalize()); anB.scale.setScalar(2.1 + Math.min(1.4, a.t) * 6); for (const m of anM) m.color.setHex(agora ? 0x18d45f : 0xff6a00); anM[0].opacity = anO * (agora ? .62 : .34); anM[1].opacity = anO * .95; }
  // chuva em volta da câmera
  const RN = low ? 350 : 900, rp = new Float32Array(RN * 6), rs = Array.from({ length: RN }, () => [Math.random() * 26 - 13, Math.random() * 16, Math.random() * 26 - 13]), rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3));
  const chuva = new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0xb8c8e0, transparent: true, opacity: .32, depthWrite: false })); chuva.frustumCulled = false; chuva.visible = false; scene.add(chuva);
  const cai = dt => { const c = camera.position, m = (v, a) => ((v % a) + a) % a, n = Math.round(RN * (api.enfeite ?? 1)); rg.setDrawRange(0, n * 2); for (let i = 0; i < n; i++) { const s = rs[i]; s[1] -= dt * 21; const x = c.x - 13 + m(s[0] - c.x, 26), y = c.y - 8 + m(s[1] - c.y, 16), z = c.z - 13 + m(s[2] - c.z, 26), k = i * 6; rp[k] = x; rp[k + 1] = y; rp[k + 2] = z; rp[k + 3] = x + .03; rp[k + 4] = y + .5; rp[k + 5] = z; } rg.attributes.position.needsUpdate = true; };
  // pássaros ao longe
  const BN = low ? 8 : 16, bg = new T.BufferGeometry(), bp = new Float32Array(BN * 18); bg.setAttribute('position', new T.BufferAttribute(bp, 3)); const aves = new T.Mesh(bg, new T.MeshBasicMaterial({ color: 0x23262b, side: T.DoubleSide })); aves.frustumCulled = false; scene.add(aves); let bt = 0;
  const voa = dt => { bt += dt; const c = camera.position; for (let i = 0; i < BN; i++) { const a = bt * .16 + i * .09 + (i % 3) * .05, R = 46 + (i % 5) * 3, x = c.x + Math.cos(a) * R, z = c.z - 30 + Math.sin(a) * R, y = c.y + 13 + (i % 4) * 1.6 + Math.sin(bt * .7 + i) * 1.2, f = Math.sin(bt * 9 + i * 2) * .42, dx = -Math.sin(a), dz = Math.cos(a), sx = dz, sz = -dx, w = .85; bp.set([x + dx * .35, y, z + dz * .35, x - dx * .3, y, z - dz * .3, x + sx * w, y + f, z + sz * w, x + dx * .35, y, z + dz * .35, x - sx * w, y + f, z - sz * w, x - dx * .3, y, z - dz * .3], i * 18); } bg.attributes.position.needsUpdate = true; };
  let chv = 0, chB = 0; /* chuva da fase, ou garoa de passagem; some debaixo de teto */ function chove(k, dentro) { const q = dentro ? 0 : Math.max(chB, k || 0); chv += (q - chv) * .12; chuva.visible = chv > .03; chuva.material.opacity = .32 * chv; }
  function setClima(c, noite) { chB = chv = c === 'chuva' ? 1 : 0; chuva.material.opacity = .32; chuva.visible = c === 'chuva'; aves.visible = c !== 'chuva' && c !== 'serra' && !noite; }
  let blur = 0, trail = 0;
  function impact(x, y, z, s) { ring.position.set(x, y + .04, z); ringT = 1; ringS = s; ring.visible = true; }
  function update(dt, o) { // o: {speed, air, hands:[v,v], fp}
    if (chuva.visible) cai(dt); if (aves.visible) voa(dt);
    fechaAnel(dt, o.anel);
    { const m = alvo.material; const q = o.alvo && !o.fp ? .7 : 0; m.opacity += (q - m.opacity) * Math.min(1, dt * 14); alvo.visible = m.opacity > .02; if (o.alvo) { alvo.position.set(o.alvo.x, o.alvo.y + .035, o.alvo.z); alvo.scale.setScalar(1 + .14 * Math.sin(bt * 12 + performance.now() * .012)); } }
    const want = calm ? 0 : Math.max(0, Math.min(1, (o.speed - 7.4) / 7)) * .42 + (o.kick ? .2 : 0) + (o.air ? .05 : 0); blur += (want - blur) * Math.min(1, dt * 5);
    wind.material.opacity = calm ? 0 : Math.max(0, blur - .1) * .5; wind.visible = wind.material.opacity > .01;
    if (wind.visible) { seeds.forEach((s, i) => { s.z += dt * (14 + o.speed * 2.2); if (s.z > -1) { s.z = -17; s.a = Math.random() * 6.28; } const x = Math.cos(s.a) * s.r, y = Math.sin(s.a) * s.r, l = .25 + o.speed * .05; lp.set([x, y, s.z, x, y, s.z - l], i * 6); }); lg.attributes.position.needsUpdate = true; }
    if (rastro.length > 1 && trail > .02) { rt -= dt * 2; pintar(); }
    trail += ((o.trail ? .5 : 0) - trail) * Math.min(1, dt * 7);
    trails.forEach((t, k) => { const p = t.pts, d = p[0].distanceTo(o.hands[k]); if (d > 3) p.forEach(q => q.copy(o.hands[k])); t.acc = (t.acc || 0) + dt; if (t.acc > .016) { t.acc = 0; const e = p.pop(); e.copy(o.hands[k]); p.unshift(e); } t.m.material.opacity = trail; t.m.visible = trail > .01 && !o.fp; if (t.m.visible) { const a = t.m.geometry.attributes.position; p.forEach((q, i) => { const w = .022 * (1 - i / TN); a.setXYZ(i * 2, q.x, q.y + w, q.z); a.setXYZ(i * 2 + 1, q.x, q.y - w, q.z); }); a.needsUpdate = true; } });
    if (ringT > 0) { ringT -= dt * 2.4; const f = 1 - Math.max(0, ringT); ring.scale.setScalar(.3 + f * 1.7 * ringS); ring.material.opacity = Math.max(0, ringT) * .28; if (ringT <= 0) ring.visible = false; }
  }
  let simples = false; function render(night) {
    if (simples) { renderer.setRenderTarget(null); renderer.render(scene, camera); return renderer.info.render.calls; } // perfil Baixo: sem brilho nem borrão
    if (imagem) { if (api.quem) { const q = api.quem.p; imagem.heroi.set(q.x, q.y + .95, q.z); } return imagem.render(night, blur); }
    renderer.setRenderTarget(main); renderer.render(scene, camera); const info = renderer.info.render.calls;
    bright.uniforms.th.value = .93 - .33 * night; draw(bright, a);
    for (const r of [1, 2.2]) { gauss.uniforms.t.value = a.texture; gauss.uniforms.d.value.set(r / a.width, 0); draw(gauss, b); gauss.uniforms.t.value = b.texture; gauss.uniforms.d.value.set(0, r / a.height); draw(gauss, a); }
    final.uniforms.bl.value = blur; final.uniforms.gl.value = .16 + .62 * night; draw(final, null); return info;
  }
  resize();
  const api = { quem: null, liga(i) { imagem = i; [main, a, b].forEach(r => r.dispose()); resize(); }, get imagem() { return imagem; }, update, render, resize, impact, setClima, chove, setRastro, set simples(v) { simples = v; }, get simples() { return simples; } }; return api;
};
