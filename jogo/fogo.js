/* Fogo da moto: chama no pneu de trás e rastro queimando no chão enquanto o turbo está ligado, labareda azul no escape e jatos nas rampas de super pulo.
   Tudo sai num desenho só (pontos), com as chamas feitas por conta na placa de vídeo. Parado, não desenha nada. */
window.FogoMoto = function (T, o) {
  const { scene, low, ruido } = o, N = low ? 230 : 480, PI = Math.PI, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), V4 = new T.Vector4();
  const pa = new Float32Array(N * 3), pd = new Float32Array(N * 4), ps = new Float32Array(N), L = Array.from({ length: N }, () => ({ v: 0, d: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, k: 1, t: 0, g: 0, r: 0 })); let i0 = 0, vivos = 0, t = 0;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pa, 3)); g.setAttribute('aD', new T.BufferAttribute(pd, 4)); g.setAttribute('aS', new T.BufferAttribute(ps, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uH: { value: 900 }, uT: { value: 0 }, tR: { value: ruido } },
    vertexShader: 'attribute vec4 aD;attribute float aS;varying vec4 vD;uniform float uH;void main(){vD=aD;vec4 p=modelViewMatrix*vec4(position,1.);if(aD.z<.5||aD.z>2.5)p.y+=aS*.40;gl_Position=projectionMatrix*p;gl_PointSize=min(480.,aS*uH/max(.5,-p.z));vD.w*=smoothstep(1.2,3.6,-p.z);}',
    fragmentShader: `uniform sampler2D tR;uniform float uT;varying vec4 vD;void main(){float x=(gl_PointCoord.x-.5)*2.,y=1.-gl_PointCoord.y,u=vD.x,sd=vD.y;
      if(vD.z<.5||vD.z>2.5){float n=texture2D(tR,vec2(x*.20+sd,y*.28-uT*1.05+sd*3.)).r,n2=texture2D(tR,vec2(x*.55+sd*2.,y*.6-uT*1.9)).r;float w=.62*sqrt(clamp(y*3.2,0.,1.))*pow(max(0.,1.-y),.62)+.02,a=smoothstep(1.,.18,abs(x+(n-.5)*1.1*y)/w)*smoothstep(.02,.20,y)*smoothstep(1.,.72,abs(x));a*=smoothstep(.10,.55,n2+.62-y*.62-u*.35);float q=a*(1.28-y*.95)*(1.-u*.5);
        vec3 c=mix(vec3(.85,.06,.01),vec3(1.,.33,.03),smoothstep(.12,.5,q));c=mix(c,vec3(1.,.80,.34),smoothstep(.58,1.05,q));if(vD.z>2.5)c=mix(vec3(.05,.18,1.),vec3(.55,.88,1.),smoothstep(.3,.95,q));float k=a*vD.w;gl_FragColor=vec4(c*k*(1.25+2.3*q),k*.6);}
      else if(vD.z<1.5){float d=length(vec2(x,y*2.-1.)),a=max(0.,1.-d);a*=a*vD.w;gl_FragColor=vec4(vec3(1.,.30,.05)*a,0.);}
      else{float d=length(vec2(x,y*2.-1.)),a=smoothstep(1.,.15,d)*vD.w;gl_FragColor=vec4(vec3(3.2,1.3,.28)*a,a*.6);}}` });
  const P = new T.Points(g, m); P.frustumCulled = false; P.renderOrder = 7; P.visible = false; P.onBeforeRender = (r, s, c) => { r.getCurrentViewport(V4); m.uniforms.uH.value = V4.w / (2 * Math.tan(c.fov * PI / 360)); m.uniformsNeedUpdate = true; }; scene.add(P);
  /* tipo: 0 chama, 1 clarão, 2 fagulha, 3 chama azul */
  const solta = (tp, x, y, z, vx, vy, vz, s0, s1, d, k = 1, gr = 0) => { const p = L[i0]; i0 = (i0 + 1) % N; p.t = tp; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s0 = s0; p.s1 = s1; p.v = p.d = d; p.k = k; p.g = gr; p.r = rnd(); vivos = 1; };
  const ac = new WeakMap();
  /* e: { x, y, z, yaw, v, g (no chão), pit, moto } */
  function pneu(e, dt, forca = 1) {
    let a = ac.get(e.dono || e); if (!a) ac.set(e.dono || e, a = { c: 0, r: 0, f: 0, l: 0 }); const s = Math.sin(e.yaw), c = Math.cos(e.yaw), at = e.moto === false ? .46 : .66, R = .34, vx = s * e.v, vz = c * e.v, x = e.x - s * at, z = e.z - c * at, y = e.y - (e.pit || 0) * at * .8, r = low ? .5 : 1;
    if (e.g) { a.c += e.v * dt; const pas = low ? .62 : .36; while (a.c > pas) { a.c -= pas; const k = rnd(.7, 1.15) * forca; solta(0, x - s * a.c + rnd(-.07, .07), y - .03, z - c * a.c + rnd(-.07, .07), 0, .4, 0, 1.15 * k, .40 * k, rnd(.45, .8), .85); } } else a.c = 0;
    for (a.r += dt * 95 * r * forca; a.r > 1; a.r--) { const n = rnd(-.4, 3.4), h = R * Math.sin(n), q = -R * Math.cos(n) * .9, k = e.g ? .74 : .60; solta(0, x + s * q + rnd(-.05, .05), y + R + h - .14, z + c * q + rnd(-.05, .05), vx * k, e.g ? rnd(.6, 2) : rnd(-.5, 1), vz * k, rnd(.70, 1.05), .32, e.g ? rnd(.14, .28) : rnd(.22, .42), 1); }
    for (a.f += dt * 26 * r * forca; a.f > 1; a.f--) solta(2, x, y + .1, z, vx * .45 + rnd(-2, 2), rnd(1.5, 5), vz * .45 + rnd(-2, 2), .07, .03, rnd(.3, .7), 1, 12);
    for (a.l += dt * 34 * r; a.l > 1; a.l--) if (e.moto !== false) solta(3, x + c * -.14, y + .60, z - s * -.14, vx * .80, rnd(0, .4), vz * .80, .34, .14, .10, .9);
    solta(1, x, y + .30, z, vx, 0, vz, 3.2 * forca, 3, .06, .34);
  }
  const jato = (x, y, z, h = 1) => { for (let i = 0; i < (low ? 1 : 2); i++) solta(0, x + rnd(-.15, .15), y, z + rnd(-.15, .15), rnd(-.5, .5), rnd(8, 13) * h, rnd(-.5, .5), .8 * h, 2.3 * h, rnd(.3, .5), 1, 3); solta(1, x, y + 2 * h, z, 0, 0, 0, 8 * h, 8 * h, .05, .16); };
  const estouro = (x, y, z, n = 26, f = 6) => { if (low) n >>= 1; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), k = rnd(.4, 1) * f; solta(i % 3 ? 2 : 0, x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, z, Math.cos(a) * k, Math.sin(a) * k, rnd(-14, -6), i % 3 ? .10 : 1.1, .1, rnd(.3, .7), 1, 5); } };
  function passo(dt) {
    t += dt; m.uniforms.uT.value = t % 60; if (!vivos) { P.visible = false; return; } vivos = 0;
    for (let i = 0; i < N; i++) { const p = L[i]; if (p.v > 0) { p.v -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } const on = p.v > 0, u = on ? 1 - p.v / p.d : 1; if (on) vivos++; pa[i * 3] = p.x; pa[i * 3 + 1] = on ? p.y : -9999; pa[i * 3 + 2] = p.z; pd[i * 4] = u; pd[i * 4 + 1] = p.r; pd[i * 4 + 2] = p.t; pd[i * 4 + 3] = on ? p.k * (p.t === 1 ? 1 : Math.min(1, u * 12 + .35) * Math.min(1, (1 - u) * 2.4)) : 0; ps[i] = on ? p.s0 + (p.s1 - p.s0) * u : 0; }
    g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = g.attributes.aS.needsUpdate = true; P.visible = vivos > 0;
  }
  const limpa = () => { for (const p of L) p.v = 0; vivos = 0; P.visible = false; };
  return { pneu, jato, estouro, solta, passo, limpa, get vivos() { return vivos; }, P };
};
