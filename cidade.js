/* Cidade: céu, luz, materiais com relevo e geometria agrupada por material. */
window.Cidade = function (T, renderer, scene, low) {
  const C = h => new T.Color(h).convertSRGBToLinear();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.random() * a.length | 0];

  /* ---------- ruído que se repete sem emenda ---------- */
  function noise(S, base, oct) {
    const out = new Float32Array(S * S); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++, amp *= .5) {
      const n = base << o, l = Float32Array.from({ length: n * n }, Math.random); tot += amp;
      for (let y = 0; y < S; y++) {
        const fy = y / S * n, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % n;
        for (let x = 0; x < S; x++) {
          const fx = x / S * n, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % n;
          const a = l[y0 * n + x0] * (1 - sx) + l[y0 * n + x1] * sx, b = l[y1 * n + x0] * (1 - sx) + l[y1 * n + x1] * sx;
          out[y * S + x] += (a * (1 - sy) + b * sy) * amp;
        }
      }
    }
    for (let i = 0; i < out.length; i++) out[i] /= tot;
    return out;
  }
  const vis = Visual(T, renderer, low), BASE = low ? 256 : 512, ruidos = {}, ruido = n => ruidos[n] ||= [noise(n, 4, 6), noise(n, n >> 3, 2)];
  const cnv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function tex(c, srgb) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = low ? 2 : srgb ? 4 : 2; /* cor nítida em ângulo raso; relevo e brilho não precisam de tanto */ if (srgb) t.encoding = T.sRGBEncoding; return t; }

  /* draw(c,h,r): cor, altura (cinza) e rugosidade/metal, em coordenadas de 512 */
  const rm = (rough, metal = 0) => `rgb(0,${rough * 255 | 0},${metal * 255 | 0})`;
  function surface(draw, o = {}) {
    const S = o.hd && !low ? 1024 : BASE, [big, fine] = ruido(S);
    const cs = [cnv(S), cnv(S), cnv(S), cnv(o.emit ? S : 1)], g = cs.map(c => { const x = c.getContext('2d'); x.scale(S / 512, S / 512); return x; });
    g[1].fillStyle = '#808080'; g[1].fillRect(0, 0, 512, 512); g[2].fillStyle = rm(.9); g[2].fillRect(0, 0, 512, 512); g[3].fillStyle = '#000'; g[3].fillRect(0, 0, 512, 512);
    draw(...g);
    const ci = g[0].getImageData(0, 0, S, S), hi = g[1].getImageData(0, 0, S, S), dirt = o.dirt ?? .35, gr = o.grain ?? .12, bump = o.bump ?? .1;
    const H = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const k = 1 + (big[i] - .5) * dirt * 2 + (fine[i] - .5) * gr * 2;
      for (let j = 0; j < 3; j++) ci.data[i * 4 + j] *= k;
      H[i] = hi.data[i * 4] / 255 + (fine[i] - .5) * bump;
    }
    g[0].putImageData(ci, 0, 0);
    const st = (o.normal ?? 3) * S / 512;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S]) * st, dy = (H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x]) * st;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * S + x) * 4;
      hi.data[i] = (-dx * l * .5 + .5) * 255; hi.data[i + 1] = (dy * l * .5 + .5) * 255; hi.data[i + 2] = (l * .5 + .5) * 255; hi.data[i + 3] = 255;
    }
    g[1].putImageData(hi, 0, 0);
    const rt = tex(cs[2]);
    const m = new T.MeshStandardMaterial({ map: tex(cs[0], true), normalMap: tex(cs[1]), roughnessMap: rt, metalnessMap: rt, roughness: 1, metalness: 1, envMapIntensity: o.env ?? 1 }); return o.cru ? m : vis.superficie(m);
  }
  const plain = (color, roughness, metalness = 0, more = {}) => new T.MeshStandardMaterial({ color: C(color), roughness, metalness, ...more });

  /* ---------- fachadas (desenho e janelas em visual.js) ---------- */
  const facades = ['tijolo', 'faixa', 'deco', 'vidro', 'tijoloClaro', 'hotel'].map(k => vis.fachada(vis.pintaFachada(k, surface, rnd, pick, rm), k === 'vidro' || k === 'faixa'));
  /* tinta de cada prédio: tons claros de cidade de praia; tijolo quase não muda */
  const TINTAS = ['#f9e2c4', '#f7b99a', '#a9ddd2', '#fdf8ee', '#ee9c82', '#f8d684', '#a4cfe6', '#ffffff', '#ffffff', '#ffffff', '#f3efe6', '#c4e0bc', '#f4a3a4', '#f7c9c4', '#7fc4bf'].map(C), CLARO = ['#ffffff', '#f3e9dd', '#e6ddd2', '#fff4e6'].map(C), BRANCO = C('#ffffff');
  const tinta = fi => pick(fi === 3 ? [BRANCO] : fi === 0 || fi === 4 || fi === 1 ? CLARO : TINTAS);

  /* ---------- outros materiais ---------- */
  const M = {
    roof: surface((c, h, r) => {
      c.fillStyle = '#6a6762'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 5200; i++) { const v = rnd(70, 150) | 0; c.fillStyle = `rgba(${v},${v - 4},${v - 9},.55)`; const x = Math.random() * 512, y = Math.random() * 512; c.fillRect(x, y, 2, 2); h.fillStyle = `rgba(255,255,255,${rnd(0, .35)})`; h.fillRect(x, y, 2, 2); }
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(28,26,24,.55)'; c.fillRect(0, i * 128, 512, 6); h.fillStyle = '#b4b4b4'; h.fillRect(0, i * 128, 512, 6); }
      for (let i = 0; i < 9; i++) { const x = rnd(90, 420), y = rnd(90, 420), a = rnd(30, 90), g = c.createRadialGradient(x, y, 0, x, y, a); g.addColorStop(0, `rgba(52,48,44,${rnd(.06, .2)})`); g.addColorStop(1, 'rgba(52,48,44,0)'); c.fillStyle = g; c.fillRect(x - a, y - a, 2 * a, 2 * a); }
    }, { normal: 1.7, dirt: .26, hd: true }),
    conc: surface((c, h) => { c.fillStyle = '#9c968c'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 120; i++) { const x = Math.random() * 512, y = Math.random() * 512, a = rnd(1, 4); c.fillStyle = 'rgba(40,36,32,.4)'; h.fillStyle = '#505050'; for (const g of [c, h]) { g.beginPath(); g.arc(x, y, a, 0, 7); g.fill(); } } c.fillStyle = 'rgba(40,36,32,.35)'; h.fillStyle = '#555'; for (const g of [c, h]) { g.fillRect(0, 0, 512, 4); g.fillRect(0, 0, 4, 512); } }, { dirt: .3, bump: .16, hd: true }),
    crate: surface((c, h, r) => { for (let i = 0; i < 6; i++) { const y = i * 85.3, v = rnd(.8, 1.1); c.fillStyle = `rgb(${150 * v | 0},${112 * v | 0},${72 * v | 0})`; c.fillRect(0, y, 512, 85); for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(60,36,16,${rnd(.08, .3)})`; c.fillRect(rnd(-80, 400), y + rnd(4, 80), rnd(80, 400), rnd(1, 2.5)); } c.fillStyle = '#2a1c10'; c.fillRect(0, y, 512, 6); h.fillStyle = '#303030'; h.fillRect(0, y, 512, 6); } for (const x of [0, 442]) { c.fillStyle = '#8c6840'; c.fillRect(x, 0, 70, 512); h.fillStyle = '#c0c0c0'; h.fillRect(x, 0, 70, 512); for (let k = 0; k < 12; k++) { c.fillStyle = '#3b3632'; c.beginPath(); c.arc(x + 35, k * 42 + 22, 5, 0, 7); c.fill(); } } }, { dirt: .3 }),
    duct: surface((c, h, r) => { c.fillStyle = '#aeb2b3'; c.fillRect(0, 0, 512, 512); r.fillStyle = rm(.38, .9); r.fillRect(0, 0, 512, 512); for (const x of [0, 256]) { h.fillStyle = '#d0d0d0'; h.fillRect(x, 0, 18, 512); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 18, 0, 3, 512); for (let k = 0; k < 8; k++) { c.fillStyle = '#6e7172'; c.beginPath(); c.arc(x + 9, k * 64 + 32, 4, 0, 7); c.fill(); } } }, { dirt: .3, normal: 2, bump: .03 }),
    beam: surface((c, h, r) => { c.fillStyle = '#7a3a26'; c.fillRect(0, 0, 512, 512); r.fillStyle = rm(.62, .5); r.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { c.fillStyle = pick(['rgba(94,44,20,.5)', 'rgba(140,82,44,.35)', 'rgba(50,28,18,.4)']); c.beginPath(); c.arc(Math.random() * 512, Math.random() * 512, rnd(3, 26), 0, 7); c.fill(); } }, { dirt: .5 }),
    boost: surface((c, h, r) => { c.fillStyle = '#3b3a39'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#d8b13a'; r.fillStyle = rm(.5); for (const y of [30, 286]) for (const g of [c, r]) { g.beginPath(); g.moveTo(40, y + 170); g.lineTo(256, y); g.lineTo(472, y + 170); g.lineTo(472, y + 230); g.lineTo(256, y + 70); g.lineTo(40, y + 230); g.fill(); } }, { dirt: .55, grain: .3 }),
    ac: surface((c, h, r) => { c.fillStyle = '#b9b8b0'; c.fillRect(0, 0, 512, 512); r.fillStyle = rm(.5, .3); r.fillRect(0, 0, 512, 512); c.fillStyle = '#4a4b4a'; h.fillStyle = '#404040'; for (let y = 60; y < 450; y += 22) { c.fillRect(50, y, 412, 11); h.fillRect(50, y, 412, 11); } }, { dirt: .35 }),
    tank: surface((c, h) => { for (let i = 0; i < 16; i++) { const v = rnd(.75, 1.1); c.fillStyle = `rgb(${104 * v | 0},${80 * v | 0},${58 * v | 0})`; c.fillRect(i * 32, 0, 32, 512); c.fillStyle = '#241a12'; c.fillRect(i * 32, 0, 3, 512); h.fillStyle = '#404040'; h.fillRect(i * 32, 0, 3, 512); } for (const y of [90, 256, 420]) { c.fillStyle = '#4a4744'; c.fillRect(0, y, 512, 12); h.fillStyle = '#c0c0c0'; h.fillRect(0, y, 512, 12); } }, { dirt: .35 }),
    road: surface((c, h, r) => { c.fillStyle = '#6e6c69'; c.fillRect(0, 0, 512, 512); r.fillStyle = rm(.78); r.fillRect(0, 0, 512, 512); for (const x of [96, 176, 300, 380]) { const g = c.createLinearGradient(x, 0, x + 40, 0); g.addColorStop(0, 'rgba(20,20,22,0)'); g.addColorStop(.5, 'rgba(20,20,22,.35)'); g.addColorStop(1, 'rgba(20,20,22,0)'); c.fillStyle = g; c.fillRect(x, 0, 40, 512); }
      for (const x of [0, 442]) { c.fillStyle = '#d6c9b6'; h.fillStyle = '#c0c0c0'; c.fillRect(x, 0, 70, 512); h.fillRect(x, 0, 70, 512); c.fillStyle = 'rgba(90,78,64,.45)'; h.fillStyle = '#909090'; for (let y = 0; y < 512; y += 64) { c.fillRect(x, y, 70, 3); h.fillRect(x, y, 70, 3); } c.fillRect(x + 34, 0, 2, 512); } c.fillStyle = '#eeeae0'; c.fillRect(70, 0, 5, 512); c.fillRect(437, 0, 5, 512);
      c.fillStyle = '#e8b33a'; c.fillRect(250, 0, 4, 512); c.fillRect(258, 0, 4, 512); c.fillStyle = '#e9e6dc'; for (const y of [40, 296]) for (const x of [160, 348]) c.fillRect(x, y, 4, 120); }, { dirt: .2, hd: true }),
    tijolo: surface((c, h) => { c.fillStyle = '#7d756b'; c.fillRect(0, 0, 512, 512); h.fillStyle = '#686868'; h.fillRect(0, 0, 512, 512); for (let y = 0, k = 0; y < 512; y += 32, k++) for (let x = -(k % 2) * 32; x < 512; x += 64) { const v = rnd(.75, 1.12); c.fillStyle = `rgb(${142 * v | 0},${80 * v | 0},${60 * v | 0})`; c.fillRect(x, y, 60, 28); h.fillStyle = '#909090'; h.fillRect(x, y, 60, 28); } }, { dirt: .3, normal: 2, hd: true }),
    telha: surface((c, h) => { c.fillStyle = '#50231a'; c.fillRect(0, 0, 512, 512); h.fillStyle = '#404040'; h.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 32) { const v = rnd(.8, 1.15), g = h.createLinearGradient(x, 0, x + 32, 0); c.fillStyle = `rgb(${160 * v | 0},${82 * v | 0},${54 * v | 0})`; c.fillRect(x + 1, y, 30, 60); g.addColorStop(0, '#606060'); g.addColorStop(.5, '#e0e0e0'); g.addColorStop(1, '#606060'); h.fillStyle = g; h.fillRect(x + 1, y, 30, 60); } }, { dirt: .4, normal: 2.6 }),
    vidro: surface((c, h, r) => { c.fillStyle = '#5f7f88'; c.fillRect(0, 0, 512, 512); r.fillStyle = rm(.08, .75); r.fillRect(0, 0, 512, 512); c.fillStyle = '#23292d'; h.fillStyle = '#d0d0d0'; r.fillStyle = rm(.5, .6); for (const g of [c, h, r]) for (let i = 0; i < 4; i++) { g.fillRect(i * 128, 0, 12, 512); g.fillRect(0, i * 128, 512, 12); } }, { dirt: .12, bump: 0 }),
    grade: surface((c, h, r) => { c.fillStyle = '#2b2e31'; c.fillRect(0, 0, 512, 512); r.fillStyle = rm(.5, .7); r.fillRect(0, 0, 512, 512); c.fillStyle = '#8a9196'; h.fillStyle = '#e0e0e0'; for (let i = 0; i < 16; i++) for (const g of [c, h]) { g.fillRect(i * 32, 0, 9, 512); if (i % 4 === 0) g.fillRect(0, i * 32, 512, 12); } }, { dirt: .25 }),
    /* concreto quebrado: pedra à mostra, trincas finas que se ramificam e manchas de pó */
    esc: surface((c, h) => { c.fillStyle = '#a79c8c'; c.fillRect(0, 0, 512, 512); h.fillStyle = '#808080'; h.fillRect(0, 0, 512, 512); for (let i = 0; i < 1500; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = rnd(1.2, 5.5), k = rnd(110, 190) | 0; c.fillStyle = `rgba(${k},${k - 8},${k - 20},.45)`; h.fillStyle = `rgba(${Math.random() < .6 ? '190,190,190' : '70,70,70'},.55)`; for (const g of [c, h]) { g.beginPath(); g.ellipse(x, y, r, r * rnd(.5, 1), rnd(0, 3), 0, 7); g.fill(); } } const trinca = (x, y, a, n, w) => { for (let k = 0; k < n; k++) { a += rnd(-.55, .55); const X = x + Math.cos(a) * rnd(12, 26), Y = y + Math.sin(a) * rnd(12, 26); for (const g of [c, h]) { g.lineWidth = w * (1 - k / n * .7); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); } x = X; y = Y; if (Math.random() < .16 && n > 5) trinca(x, y, a + rnd(.6, 1.3) * (Math.random() < .5 ? -1 : 1), n >> 1, w * .6); } }; c.strokeStyle = 'rgba(38,31,25,.55)'; h.strokeStyle = '#2a2a2a'; for (let i = 0; i < 7; i++) trinca(rnd(0, 512), rnd(0, 512), rnd(0, 6.3), 13, rnd(1.4, 2.8)); }, { dirt: .22, normal: 2.2 }),
    racha: surface((c, h) => { c.fillStyle = '#a89b88'; c.fillRect(0, 0, 512, 512); c.strokeStyle = 'rgba(25,20,16,.85)'; h.strokeStyle = '#202020'; for (let i = 0; i < 9; i++) { let x = Math.random() * 512, y = Math.random() * 512, a = Math.random() * 6.3; for (const g of [c, h]) { g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); } for (let k = 0; k < 7; k++) { a += rnd(-.7, .7); x += Math.cos(a) * 45; y += Math.sin(a) * 45; c.lineTo(x, y); h.lineTo(x, y); } c.stroke(); h.stroke(); } }, { dirt: .5, normal: 2.6 }),
    perigo: plain('#d8301f', .45, .1, { emissive: C('#ff2a12'), emissiveIntensity: .55 }), laser: new T.MeshBasicMaterial({ color: 0xff2410, transparent: true, depthWrite: false, fog: false }), jato: new T.MeshBasicMaterial({ color: 0xf2f6fa, transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide }), oleo: new T.MeshStandardMaterial({ color: C('#0b0c10'), roughness: .06, metalness: .35 }), seta: new T.MeshBasicMaterial({ color: 0x5cf0de, transparent: true, opacity: .75, depthWrite: false, side: T.DoubleSide }),
    ficha: plain('#19c2b0', .25, .4, { emissive: C('#0fae9c'), emissiveIntensity: 1.1 }), fichaV: plain('#ffb21a', .25, .4, { emissive: C('#ff8a00'), emissiveIntensity: 1.1 }), fichaS: plain('#c98bff', .25, .4, { emissive: C('#9a4dff'), emissiveIntensity: 1.2 }),
    lamp: plain('#fff2da', .4, 0, { emissive: C('#ffc987'), emissiveIntensity: 0 }), leaf: plain('#3f5a2c', .95), crane: plain('#d39a1c', .5, .25), net: plain('#c25a24', .95, 0, { side: T.DoubleSide }), head: new T.MeshBasicMaterial(), tail: new T.MeshBasicMaterial(),
    signs: (() => { // anúncios de marcas inventadas
      const c = cnv(1024), g = c.getContext('2d'), F = (t, x, y, s, col, f = 'Bungee, Impact, sans-serif') => { g.fillStyle = col; g.font = `900 ${s}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
      [['#12343b', '#e2512f', 'VOE ALTO', 'passagens Andorinha'], ['#e8b23a', '#1d1f22', 'CAFÉ 24H', 'acorde a cidade'], ['#7a1f3d', '#f3e9d8', 'RÁDIO 98', 'a voz dos telhados'], ['#e9e3d6', '#19494f', 'PULSO', 'tênis para quem não para']].forEach(([bg, fg, a, b], i) => { const x = i % 2 * 512, y = (i >> 1) * 256; g.save(); g.beginPath(); g.rect(x, y, 512, 256); g.clip(); g.fillStyle = bg; g.fillRect(x, y, 512, 256); g.globalAlpha = .28; g.fillStyle = fg; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + 90 + k * 95, y + 250, 120 - k * 16, 0, 7); g.fill(); } g.globalAlpha = 1; F(a, x + 256, y + 108, 74, fg); F(b, x + 256, y + 186, 32, fg, 'Barlow Condensed, sans-serif'); g.restore(); });
      ['HOTEL', 'BAR', 'CINE', 'SOM', 'FLORA', 'PIZZA'].forEach((w, i) => { const x = i * 170.6, k = ['#ff5a3c', '#ffd166', '#5ad1c8', '#ff8fb0', '#8fe08a', '#ffb04a'][i]; g.fillStyle = '#14161b'; g.fillRect(x, 512, 170.6, 512); g.strokeStyle = k; g.lineWidth = 8; g.strokeRect(x + 14, 526, 142, 484); const st = 440 / w.length; [...w].forEach((l, j) => F(l, x + 85, 548 + st * (j + .5), Math.min(92, st * .95), k)); });
      const t = tex(c, true); return new T.MeshStandardMaterial({ map: t, emissive: new T.Color(1, 1, 1), emissiveMap: t, roughness: .55 }); })(),
    ground: plain('#8b847a', 1),
    steel: plain('#8d949a', .35, .9), pole: plain('#c9ccce', .3, .85), dark: plain('#17181a', .75), pad: plain('#c99a1e', .55), hazard: plain('#b8891c', .5, .2),
    coin: plain('#f2c65a', .22, 1, { emissive: C('#7a4a08'), emissiveIntensity: .55 }),
    check: new T.MeshStandardMaterial({ map: (() => { const c = cnv(256, 32), g = c.getContext('2d'); for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#1a1a1a' : '#ece9e2'; g.fillRect(x * 8, y * 8, 8, 8); } return tex(c, true); })(), roughness: .8 }),
  };
  M.tela = surface((c, h) => { c.fillStyle = '#c4602c'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9; i++) { const x = rnd(0, 512), w = rnd(20, 60), g = c.createLinearGradient(x, 0, x + w, 0), q = h.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(60,20,6,0)'); g.addColorStop(.5, 'rgba(60,20,6,.35)'); g.addColorStop(1, 'rgba(60,20,6,0)'); q.addColorStop(0, '#808080'); q.addColorStop(.5, '#585858'); q.addColorStop(1, '#808080'); c.fillStyle = g; c.fillRect(x, 0, w, 512); h.fillStyle = q; h.fillRect(x, 0, w, 512); } c.fillStyle = 'rgba(70,26,8,.45)'; h.fillStyle = '#5c5c5c'; for (let i = 0; i < 64; i++) for (const g of [c, h]) { g.fillRect(i * 8, 0, 2, 512); g.fillRect(0, i * 8, 512, 2); } }, { dirt: .5, normal: 1.6 });
  { const b = surface((c, h, r) => { c.fillStyle = '#d2d2d2'; c.fillRect(0, 0, 512, 512); r.fillStyle = rm(.62, .15); r.fillRect(0, 0, 512, 512); for (let i = 0; i < 40; i++) { const x = rnd(0, 512), y = rnd(0, 512); c.fillStyle = `rgba(96,52,28,${rnd(.15, .55)})`; c.fillRect(x, y, rnd(3, 16), rnd(20, 120)); } }, { dirt: .4, grain: .2 }); const cor = h => { const m = b.clone(); m.color = C(h); return m; }; M.cont = ['#d9a032', '#b8502c', '#4d7048', '#94352b', '#2f608c'].map(cor); }
  /* praia: areia, água de piscina, palmeira e guarda-sol */
  M.areia = surface((c, h) => { c.fillStyle = '#e6d3ac'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { h.fillStyle = `rgba(${Math.random() < .5 ? 40 : 220},0,0,.14)`; h.beginPath(); h.ellipse(Math.random() * 512, Math.random() * 512, rnd(5, 22), rnd(3, 9), rnd(0, 3), 0, 7); h.fill(); } }, { dirt: .12, normal: 2.2 });
  M.piscina = new T.MeshStandardMaterial({ color: C('#1fb4c4'), roughness: .06, metalness: 0, emissive: C('#0a6f80'), emissiveIntensity: .25 }); M.tronco = plain('#8f7a62', .95); M.branco = plain('#f4f1ea', .6); M.toldo = ['#e8573f', '#f2b53a', '#1f9aa8', '#f4f1ea', '#e37d9b'].map(h => plain(h, .85, 0, { side: T.DoubleSide }));
  M.palma = (() => { const c = cnv(1024, 256), g = c.getContext('2d'); g.fillStyle = 'rgba(96,118,58,.004)'; g.fillRect(0, 0, 1024, 256); for (let s = 0; s < 2; s++) for (let i = 0; i < 74; i++) { const q = s ? 1 : -1, x = 60 + i * 12.2, l = Math.sin(Math.min(1, (i + 4) / 22) * 1.57) * (1 - Math.max(0, i - 34) / 46) * rnd(104, 122), v = rnd(.7, 1.25), ex = x + rnd(48, 66); g.fillStyle = `rgb(${104 * v | 0},${128 * v | 0},${62 * v | 0})`; g.beginPath(); g.moveTo(x - 4, 128); g.quadraticCurveTo(x + 22, 128 + q * l * .5, ex, 128 + q * l); g.quadraticCurveTo(x + 34, 128 + q * l * .45, x + 5, 128); g.fill(); } g.strokeStyle = '#a5a468'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 128); g.lineTo(990, 128); g.stroke(); const t = tex(c, true); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return new T.MeshStandardMaterial({ map: t, alphaTest: .22, side: T.DoubleSide, roughness: .62 }); })();
  const ondas = (() => { const n = 512, f = noise(n, 8, 5), c = cnv(n), g = c.getContext('2d'), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = (f[y * n + (x + 1) % n] - f[y * n + (x + n - 1) % n]) * 16, dy = (f[((y + 1) % n) * n + x] - f[((y + n - 1) % n) * n + x]) * 16, l = 1 / Math.sqrt(dx * dx + dy * dy + 1); im.data[i * 4] = (dx * l * .5 + .5) * 255; im.data[i * 4 + 1] = (dy * l * .5 + .5) * 255; im.data[i * 4 + 2] = (l * .5 + .5) * 255; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return tex(c); })(), ORLA = 84, PRAIA = 124; M.mar = vis.mar(ondas, PRAIA);
  M.coin = (() => { const m = surface((c, h, r) => { c.fillStyle = '#d99a2b'; c.fillRect(0, 0, 512, 512); r.fillStyle = rm(.22, 1); r.fillRect(0, 0, 512, 512); h.fillStyle = '#909090'; h.fillRect(0, 0, 512, 512); for (const [q, k] of [[250, '#ffffff'], [214, '#6a6a6a'], [196, '#8a8a8a']]) { h.fillStyle = k; h.beginPath(); h.arc(256, 256, q, 0, 7); h.fill(); } c.fillStyle = '#ffcf5e'; h.fillStyle = '#ffffff'; for (const g of [c, h]) { g.save(); g.translate(256, 256); g.rotate(-Math.PI / 2); g.translate(-256, -256); g.beginPath(); g.moveTo(150, 330); g.lineTo(256, 150); g.lineTo(362, 330); g.lineTo(318, 330); g.lineTo(256, 226); g.lineTo(194, 330); g.fill(); g.fillRect(178, 352, 156, 26); g.restore(); } c.strokeStyle = '#ffd873'; c.lineWidth = 34; c.beginPath(); c.arc(256, 256, 232, 0, 7); c.stroke(); }, { normal: 5, dirt: .08, grain: .04, bump: .01, env: 1.1 }); m.emissive = C('#5a3206'); m.emissiveIntensity = .5; return m; })();
  const dotTex = (() => { const c = cnv(32), g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return tex(c); })();

  /* ---------- céu com hora do dia, sol, lua e reflexos ---------- */
  const U = { sd: { value: new T.Vector3(0, 1, 0) }, md: { value: new T.Vector3(0, -1, 0) }, hz: { value: new T.Color() }, zen: { value: new T.Color() }, hor: { value: new T.Color() }, glow: { value: new T.Color() }, nt: { value: 0 }, t: vis.G.uT, ld: { value: 1 }, cob: { value: .54 } };
  const skyMat = env => new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...U, env: { value: env ? 1 : 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: vis.CEU });
  const sky = new T.Mesh(new T.SphereGeometry(500, 32, 20), skyMat(false)); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
  /* sonda: fotografa a cidade em volta do corredor, uma face por quadro, e usa como reflexo e luz ambiente */
  const cubo = low ? null : new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, format: T.RGBAFormat }), camC = cubo && new T.CubeCamera(.5, 1500, cubo), sonda = { ligada: false, f: -1, x: 0, y: 0, z: 1e9, hr: -9, oculta: [] };
  function fotografa(todas) {
    if (!sonda.ligada || !cubo) return; const sm = renderer.shadowMap.autoUpdate, vi = sonda.oculta.map(o => o.visible), al = renderer.getRenderTarget(); sonda.oculta.forEach(o => o.visible = false); renderer.shadowMap.autoUpdate = false; camC.position.set(sonda.x, sonda.y, sonda.z); camC.updateMatrixWorld(true);
    do { renderer.setRenderTarget(cubo, sonda.f); renderer.render(scene, camC.children[sonda.f]); sonda.f++; } while (todas && sonda.f < 6);
    if (sonda.f > 5) { sonda.f = -1; const v = envRT; envRT = pm.fromCubemap(cubo.texture); scene.environment = envRT.texture; if (v) v.dispose(); }
    renderer.setRenderTarget(al); renderer.shadowMap.autoUpdate = sm; sonda.oculta.forEach((o, i) => o.visible = vi[i]);
  }
  function miraSonda(p) { sonda.x = p.x * .4; sonda.y = p.y + 6.5; sonda.z = p.z - 8; sonda.hr = time.hour; sonda.f = 0; }
  const envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(500, 32, 20), skyMat(true))); const pm = new T.PMREMGenerator(renderer); let envRT = null, envHour = -99;
  const neb = scene.fog = new T.FogExp2(0xffffff, .0052), cidadeAPI = { neblina: .0012, raios: .3 }; let hdr = false; let clima = 'limpo', nuvens = [], reflexo = 1;
  const nuvTex = (() => { const c = cnv(256), g = c.getContext('2d'), im = g.createImageData(256, 256), f = noise(256, 4, 5); for (let i = 0; i < 65536; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 225 + f[i] * 30; im.data[i * 4 + 3] = Math.max(0, Math.min(255, (f[i] - .34) * 900)); } g.putImageData(im, 0, 0); const t = tex(c); t.repeat.set(7, 7); return t; })();
  function setClima(c) { clima = c; cidadeAPI.neblina = { limpo: .00085, fumaca: .0031, neblina: .0046, chuva: .0040, nuvens: .0017 }[c] || .0012; cidadeAPI.raios = { limpo: .34, fumaca: .55, neblina: .42, chuva: 0, nuvens: .45 }[c] ?? .3; U.cob.value = { limpo: .55, fumaca: .50, neblina: .47, chuva: .30, nuvens: .52 }[c] || .54; vis.G.uMol.value = { chuva: 1, neblina: .42 }[c] || 0; neb.density = { limpo: .0046, fumaca: .0085, neblina: .0115, chuva: .0125, nuvens: .0062 }[c] || .0052; const molhado = c === 'chuva'; M.roof.roughness = molhado ? .62 : 1; M.conc.roughness = molhado ? .55 : 1; M.telha.roughness = molhado ? .5 : 1; M.road.roughness = molhado ? .3 : 1; M.roof.envMapIntensity = M.conc.envMapIntensity = molhado ? 1.7 : 1; reflexo = molhado ? .35 : 1; }
  const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 120 });
  sun.shadow.bias = -.0003; sun.shadow.normalBias = .035; scene.add(sun, sun.target);
  /* segunda sombra: cobre 360 m e só é refeita quando o corredor anda ou o sol muda */
  const sol2 = new T.DirectionalLight(0xffffff, 0); sol2.castShadow = !low; sol2.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 2048 : 4096); Object.assign(sol2.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 10, far: 900 }); sol2.shadow.bias = -.0005; sol2.shadow.normalBias = .32; sol2.shadow.autoUpdate = false; if (!low) scene.add(sol2, sol2.target); const s2 = { z: 1e9, hr: -9 };
  const fill = new T.PointLight(C('#9db4e6'), 0, 11, 1.4); scene.add(fill);
  const lampL = [0, 1, 2].map(() => { const l = new T.PointLight(C('#ffc27a'), 0, 20, 1.6); scene.add(l); return l; });
  const time = { hour: 16.5, night: 0 }, lightDir = new T.Vector3(), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const col = (o, a, b, k) => o.setRGB(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  /* apagão: janelas, postes e letreiros escurecem; clarão: luz de raio */
  let escuro = 0; const acesas = { n: 0, lamp: 0, signs: 0, neon: 0 }; function apagar(k) { if (k === escuro) return; escuro = k; aplicaLuz(); } function guardaLuz() { acesas.n = vis.G.uN.value; acesas.lamp = M.lamp.emissiveIntensity; acesas.signs = M.signs.emissiveIntensity; aplicaLuz(); } function aplicaLuz() { const q = 1 - .97 * escuro; vis.G.uN.value = acesas.n * q; M.lamp.emissiveIntensity = acesas.lamp * q; M.signs.emissiveIntensity = acesas.signs * q; }
  function setHour(hr, force) {
    hr = ((hr % 24) + 24) % 24; time.hour = hr; const an = (hr - 6) / 12 * Math.PI, S0 = U.sd.value.set(Math.cos(an) * -.82, Math.sin(an) * .92, -.40).normalize(), e = S0.y;
    U.md.value.set(-S0.x * .8, Math.max(.35, -S0.y), -.55).normalize();
    const day = ss(-.10, .30, e), dusk = Math.exp(-(((e - .06) / .19) ** 2)), nt = 1 - ss(-.16, .06, e); time.night = nt; U.nt.value = nt;
    const cinza = clima === 'chuva' ? .75 : clima === 'fumaca' ? .3 : clima === 'neblina' ? .35 : 0;
    col(U.zen.value, [.012, .021, .052], [.070, .215, .56], day); col(U.hor.value, [.055, .064, .118], [.56, .74, .93], day); const zv = U.zen.value, hv = U.hor.value; zv.r += dusk * .075; zv.g += dusk * .01; zv.b += dusk * .06; hv.r += dusk * .60; hv.g += dusk * .165; hv.b -= dusk * .03;
    for (const q of [zv, hv]) { const l = (q.r + q.g + q.b) / 3 * .82; q.r += (l - q.r) * cinza; q.g += (l * 1.02 - q.g) * cinza; q.b += (l * 1.06 - q.b) * cinza; }
    U.glow.value.setRGB(1, .80 - .36 * dusk, .60 - .32 * dusk).multiplyScalar(ss(-.2, .05, e) * (.34 + .62 * dusk) * (1 - cinza * .8));
    vis.G.uN.value = nt; vis.G.uAmb.value.copy(hv).lerp(zv, .3).multiplyScalar(1.15);
    const hz = U.hz.value; col(hz, [.075, .095, .155], [.70, .765, .81], day); hz.r += dusk * .16; hz.g += dusk * -.005; hz.b += dusk * -.10; if (clima === 'chuva') hz.multiplyScalar(.75); if (clima === 'fumaca') { hz.r *= 1.06; hz.g *= .97; hz.b *= .88; } neb.color.copy(hz); for (const m of nuvens) m.material.color.copy(hz).multiplyScalar(1.12);
    const isSun = e > -.06; lightDir.copy(isSun ? S0 : U.md.value); if (isSun) lightDir.y = Math.max(lightDir.y, .16); lightDir.normalize();
    if (isSun) { sun.color.setRGB(1, .925 - .27 * dusk, .80 - .40 * dusk); sun.intensity = 4.6 * ss(-.06, .12, e) * reflexo; } else { sun.color.setRGB(.48, .62, 1); sun.intensity = 1.25 * ss(.06, .2, -e); }
    M.lamp.emissiveIntensity = .15 + nt * (hdr ? 7 : 3); M.signs.emissiveIntensity = hdr ? .05 + nt * 2.1 : .22 + nt * 1.25; M.piscina.emissiveIntensity = .2 + nt * 1.6; M.head.color.setRGB(.35 + nt, .34 + nt * .92, .30 + nt * .75); M.tail.color.setRGB(.25 + nt * .9, .02, .02); guardaLuz();
    renderer.toneMappingExposure = hdr ? .62 + nt * .78 + dusk * .20 : .68 + nt * .72;
    if (hdr && !force && envRT) return; sonda.hr = -9; // com a sonda ligada, o reflexo vem da própria cidade
    if (force || Math.abs(hr - envHour) > .3) { envHour = hr; const old = envRT; envRT = pm.fromScene(envScene, 0, .1, 1000); scene.environment = envRT.texture; if (old) old.dispose(); }
  }

/* ---------- agrupamento: um desenho por material ---------- */
  function Bucket() { this.p = []; this.n = []; this.u = []; this.i = []; this.c = []; this.q = []; }
  /* peças de cor lisa (aço, tronco, tinta, toldo…) saem todas num material só: a cor, a rugosidade e o metal vão em cada ponto da malha */
  const liso = [T.FrontSide, T.DoubleSide].map(side => { const m = new T.MeshStandardMaterial({ vertexColors: true, side }); m.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 rm;varying vec2 vRM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM=rm;'); s.fragmentShader = 'varying vec2 vRM;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRM.y;'); }; m.customProgramCacheKey = () => 'liso'; return m; });
  const eLiso = m => m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.map && !m.normalMap && !m.roughnessMap && !m.emissiveMap && !m.alphaMap && !m.transparent && !m.vertexColors && !m.flatShading && !m.wireframe && !m.polygonOffset && m.envMapIntensity === 1 && !m.emissive.getHex() && !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && (m.side === T.FrontSide || m.side === T.DoubleSide);
  const V = new T.Vector3();
  Bucket.prototype.add = function (g, m, faces, cor, rm) {
    const a = g.attributes, base = this.p.length / 3, ix = g.index ? g.index.array : Array.from({ length: a.position.count }, (_, i) => i); if (cor) for (let k = 0; k < a.position.count; k++) this.c.push(cor.r, cor.g, cor.b); if (rm) for (let k = 0; k < a.position.count; k++) this.q.push(rm.roughness, rm.metalness);
    for (let k = 0; k < a.position.count; k++) { V.fromBufferAttribute(a.position, k).applyMatrix4(m); this.p.push(V.x, V.y, V.z); V.fromBufferAttribute(a.normal, k).transformDirection(m); this.n.push(V.x, V.y, V.z); this.u.push(a.uv.getX(k), a.uv.getY(k)); }
    if (faces) for (const f of faces) for (let k = 0; k < 6; k++) this.i.push(ix[f * 6 + k] + base); else for (const k of ix) this.i.push(k + base);
  };
  Bucket.prototype.geo = function () { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); if (this.c.length) g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); if (this.q.length) g.setAttribute('rm', new T.Float32BufferAttribute(this.q, 2)); g.setIndex(this.i); return g; };
  let TRECHO = 140, longe = false, camada = '', camadas = {}, predios = [], stat = new Map(); /* camada: peças que precisam se mover ou aparecer juntas saem num grupo só delas */ const E = new T.Euler(), Q = new T.Quaternion(), ONE = new T.Vector3(1, 1, 1);
  /* cidade aberta: o mapa cresce para os quatro lados e para cima. Prédio e rua saem em blocos grandes que nunca somem; o resto, em cubos de 56 m que só aparecem perto */
  let aberta = false, grande = false, DET = 150; const celAberta = (x, y, z) => grande ? `G${Math.floor(x / 190 + .5)}_${Math.floor(z / 190 + .5)}` : `D${Math.floor(x / 84)}_${Math.floor(z / 84)}_${Math.floor((y + 60) / 72)}`;
  function put(mat, geo, x, y, z, o = {}) {
    const cel = camada ? 'C' + camada : aberta ? celAberta(x, y, z) : longe || Math.abs(x) > 60 ? 'L' : Math.floor(z / TRECHO), li = eLiso(mat) ? mat : null, det = !aberta && o.cast === false && FINO.has(mat), usa = li ? liso[mat.side === T.DoubleSide ? 1 : 0] : mat, junta = aberta && cel[0] === 'D', key = usa.uuid + (junta ? 2 : o.cast === false ? 0 : 1) + (det ? 'd' : '') + '_' + cel; let b = stat.get(key); if (!b) stat.set(key, b = { mat: usa, cel, det, cast: junta || o.cast !== false, bk: new Bucket() });
    Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)); b.bk.add(geo, new T.Matrix4().compose(new T.Vector3(x, y, z), Q, ONE), o.faces, li ? li.color : o.cor || (mat.vertexColors ? BRANCO : null), li); if (!o.keep) geo.dispose();
  }
  function flush(group) { s2.z = 1e9; sonda.z = 1e9; for (const b of stat.values()) { const m = new T.Mesh(b.bk.geo(), b.mat); m.castShadow = b.cast; m.receiveShadow = true; if (b.cel[0] === 'C') { const k = b.cel.slice(1); if (!camadas[k]) group.add(camadas[k] = new T.Group()); camadas[k].add(m); continue; } group.add(m); if (aberta) { m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere; pedacos.push({ m, c: s.center, r: s.radius, g: b.cel[0] === 'G', det: b.det }); continue; } if (b.cel !== 'L') pedacos.push({ m, z0: b.cel * TRECHO, z1: (b.cel + 1) * TRECHO, det: b.det }); } stat = new Map(); }
  function box(w, h, d, tile = 2) {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * s[f][0] / tile, uv.getY(k) * s[f][1] / tile); }
    return g;
  }
  /* prédio: número inteiro de janelas por face e andares alinhados pelo topo */
  function building(fi, cx, cz, w, d, top, h, cast, det = 0) {
    if (!camada && Math.abs(cx) < 75) predios.push([cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, top]);
    if (det) relevo(cx, cz, w, d, top, det, fi); grande = true;
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, nx = Math.max(1, Math.round(w / 3)) / 4, nz = Math.max(1, Math.round(d / 3)) / 4, off = Math.floor(Math.random() * 4) / 4;
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i, u = uv.getX(k), v = uv.getY(k); if (f === 2 || f === 3) uv.setXY(k, u * w / 8 + off, v * d / 8 + off); else uv.setXY(k, u * (f < 2 ? nz : nx) + off, (v - 1) * h / 12); }
    put(facades[fi % facades.length], g, cx, top - h / 2, cz, { faces: [0, 1, 4, 5], cast: cast !== false || !low, keep: true, cor: tinta(fi % facades.length) });
    put(M.roof, g, cx, top - h / 2, cz, { faces: [2], cast }); grande = false;
  }
  /* fachada com profundidade: cornija, frisos, cunhais, sacadas e aparelhos presos na parede */
  function relevo(cx, cz, w, d, top, det, fi) {
    const o = { cast: false }, frente = [[0, 1, w, d], [0, -1, w, d]], lados = [[1, 0, d, w], [-1, 0, d, w]], faixa = (y, hh, e, m) => { put(m, box(w + e * 2, hh, e), cx, y, cz + d / 2 + e / 2, o); put(m, box(w + e * 2, hh, e), cx, y, cz - d / 2 - e / 2, o); put(m, box(e, hh, d), cx + w / 2 + e / 2, y, cz, o); put(m, box(e, hh, d), cx - w / 2 - e / 2, y, cz, o); };
    faixa(top - .42, .24, .12, M.conc); if (det < 1) return; faixa(top - .66, .12, .07, M.conc);
    for (let k = 1; k < (det > 1 ? 5 : 3); k++) faixa(top - k * 3 - .1, .16, .07, M.conc);
    if (fi % 6 !== 3) for (const a of [-1, 1]) for (const b of [-1, 1]) put(M.conc, box(.5, 22, .5), cx + a * (w / 2 - .2), top - 11.1, cz + b * (d / 2 - .2), o);
    if (det < 2) return;
    for (const [nx, nz, larg, prof] of [...frente, ...lados]) { const n = low ? 2 : 4; for (let i = 0; i < n; i++) {
      const u = (Math.floor(Math.random() * Math.max(1, larg / 3)) + .5) * 3 - larg / 2, y = top - 3 * (2 + (Math.random() * 4 | 0)) - .15, px = cx + nx * (prof / 2 + .4) + (nx ? 0 : u), pz = cz + nz * (prof / 2 + .4) + (nz ? 0 : u), g = (a, b, c) => nz ? box(a, b, c) : box(c, b, a); if (Math.abs(u) > larg / 2 - .8) continue;
      if (Math.random() < .6) { put(M.conc, g(2, .14, .8), px, y - 2.3, pz, o); for (const q of [1, .55]) put(M.dark, g(2, .05, .04), px + nx * .38, y - 2.3 + q, pz + nz * .38, o); for (let k = -4; k <= 4; k++) put(M.dark, g(.03, 1, .03), px + nx * .38 + (nx ? 0 : k * .24), y - 1.8, pz + nz * .38 + (nz ? 0 : k * .24), o); if (Math.random() < .5) put(M.leaf, new T.SphereGeometry(.26, 8, 6), px + nz * .6, y - 1.98, pz + nx * .6, o); }
      else put(M.ac, g(.9, .6, .45), px - nx * .18, y - 2, pz - nz * .18, o);
    } }
  }
  /* palmeira: tronco curvo e folhas arqueadas */
  function palmeira(x, y, z, alt, o = { cast: false }) {
    const a0 = rnd(0, 6.3), cv = rnd(.25, 1.1) * alt / 10, n = 5; let px = x, pz = z; for (let i = 0; i < n; i++) { const u = (i + 1) / n, nx = x + Math.cos(a0) * cv * u * u, nz = z + Math.sin(a0) * cv * u * u, l = alt / n; put(M.tronco, cyl(.19 - .09 * i / n, l * 1.03, 7, .19 - .09 * u), (px + nx) / 2, y + l * (i + .5), (pz + nz) / 2, { rz: -(nx - px) / l, rx: (nz - pz) / l, cast: o.cast }); px = nx; pz = nz; }
    const rua = y < -20, q = low ? rua ? 7 : 9 : rua ? 11 : 19; for (let k = 0; k < q; k++) { /* na rua, 60 metros abaixo, menos folhas dão a mesma copa */ const L = rnd(2.7, 3.9) * Math.min(1, alt / 7 + .35), g = new T.PlaneGeometry(L, L * .34, rua ? 3 : 5, 2), p = g.attributes.position, sobe = 1.5 - 2 * (k * .618 % 1), cai = rnd(.7, 1.15); for (let i = 0; i < p.count; i++) { const u = p.getX(i) / L + .5, w = p.getY(i); p.setXYZ(i, u * L * (1 - .18 * u * cai), Math.sin(u * 1.5) * sobe * L * .35 - u * u * cai * L * .52 - Math.abs(w) * .55, w); } g.computeVertexNormals(); put(M.palma, g, px, y + alt - .05, pz, { ry: k / q * 6.283 + rnd(-.2, .2), cast: false }); }
  }
  function guardaSol(x, y, z) { put(M.branco, cyl(.03, 2.3, 6), x, y + 1.15, z, { cast: false }); put(pick(M.toldo), new T.ConeGeometry(1.35, .5, 10, 1, true), x, y + 2.35, z, { cast: false }); }
  /* cobertura de hotel: piscina, espreguiçadeiras, guarda-sóis e palmeiras em vaso */
  function lazer(cx, y, cz, w, d) {
    const pw = Math.min(5, w * .32), pd = Math.min(9, d * .45), o = { cast: false }; put(M.branco, box(pw + 1.2, .5, pd + 1.2), cx, y + .25, cz, o); put(M.piscina, box(pw, .04, pd), cx, y + .51, cz, o); put(M.crate, box(pw + 5, .1, pd + 4, 3), cx, y + .05, cz, o);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const z = cz + (k - 1.5) * pd / 4, x = cx + s * (pw / 2 + 1.6); put(M.branco, box(1.5, .16, .6), x, y + .38, z, o); put(M.branco, box(.6, .1, .6), x + s * .9, y + .58, z, { rz: s * .7, cast: false }); if (k % 2) guardaSol(x + s * 1.1, y, z + pd / 8); }
    for (const s of [-1, 1]) { const x = cx + s * w * .36, z = cz + d * .36 * s; put(M.conc, box(1, .8, 1), x, y + .4, z, o); palmeira(x, y + .7, z, rnd(3.4, 5)); }
  }
  const cyl = (r, h, s = 12, r2 = r) => new T.CylinderGeometry(r2, r, h, s);
  function parapet(cx, cz, w, d, y, hh = .7, t = .3) { for (const s of [-1, 1]) { put(M.conc, box(t, hh, d), cx + s * (w / 2 - t / 2), y + hh / 2, cz, { cast: false }); put(M.conc, box(w, hh, t), cx, y + hh / 2, cz + s * (d / 2 - t / 2), { cast: false }); } }
  function acUnit(x, y, z, cast) { put(M.ac, box(1.2, .9, 1.4, 1.2), x, y + .55, z, { cast }); put(M.dark, cyl(.42, .06, 18), x, y + 1.01, z, { cast: false }); put(M.steel, box(.9, .03, .05), x, y + 1.05, z, { cast: false }); put(M.steel, box(.05, .03, .9), x, y + 1.05, z, { cast: false }); put(M.dark, box(1.1, .1, 1.3), x, y + .05, z, { cast: false }); }
  function waterTank(x, y, z, cast) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) put(M.steel, box(.1, 1.3, .1), x + a * .75, y + .65, z + b * .75, { cast });
    put(M.steel, box(1.8, .1, 1.8), x, y + 1.3, z, { cast }); put(M.tank, cyl(1.1, 1.8, 20), x, y + 2.25, z, { cast }); put(M.dark, new T.ConeGeometry(1.2, .5, 20), x, y + 3.4, z, { cast });
  }

  /* ---------- quarteirões, becos, obras, avenidas e trânsito ---------- */
  let LONGE = 330; const FINO = new Set([M.steel, M.dark, M.ac, M.leaf, M.net, M.pole, M.hazard]); let vagas = [], pedacos = [], cars = [], carData = [], lamps = [];
  const signUV = (g, x, y, w, h) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (x + u.getX(i) * w) / 1024, 1 - (y + (1 - u.getY(i)) * h) / 1024); return g; };
  function sign(vert, i, w, h, x, y, z, ry) { put(M.signs, vert ? signUV(new T.PlaneGeometry(w, h), i * 170.6, 512, 170.6, 512) : signUV(new T.PlaneGeometry(w, h), (i % 2) * 512, (i >> 1) * 256, 512, 256), x, y, z, { ry, cast: false }); }
  function billboard(x, y, z, ry, i) { const c = Math.cos(ry), s = Math.sin(ry); sign(false, i, 9, 4.5, x + s * .3, y + 4.4, z + c * .3, ry); put(M.dark, box(9.3, 4.8, .22), x, y + 4.4, z, { ry, cast: false }); for (const k of [-3.4, 0, 3.4]) put(M.steel, box(.16, 2.2, .16), x + c * k, y + 1.1, z - s * k, { cast: false }); }
  function lamp(x, y, z, cast = true) { put(M.steel, cyl(.045, 3.2, 8), x, y + 1.6, z, { cast }); put(M.dark, box(.34, .10, .34), x, y + 3.26, z, { cast }); put(M.lamp, box(.26, .07, .26), x, y + 3.18, z, { cast: false }); lamps.push(new T.Vector3(x, y + 2.95, z)); }
  function wallLamp(x, y, z, s) { put(M.dark, box(.3, .12, .3), x - s * .1, y + .1, z, { cast: false }); put(M.lamp, box(.22, .1, .22), x - s * .12, y, z, { cast: false }); lamps.push(new T.Vector3(x - s * .6, y - .1, z)); }
  function crane(x, top, z, ry) {
    predios.push([x - 1.5, x + 1.5, z - 1.5, z + 1.5, top + 6]); for (let d = -6; d < 31; d += 4) { const a = x + Math.cos(ry) * d, b = z - Math.sin(ry) * d; predios.push([a - 2.2, a + 2.2, b - 2.2, b + 2.2, top + 5]); }
    const base = -60, H = top - base; for (const a of [-.8, .8]) for (const b of [-.8, .8]) put(M.crane, box(.16, H, .16), x + a, base + H / 2, z + b, { cast: false });
    for (let y = base, k = 0; y < top - 1; y += 2.4, k++) for (const s of [-.8, .8]) { put(M.crane, box(.09, 2.9, .09), x + s, y + 1.2, z, { rx: k % 2 ? .6 : -.6, cast: false }); put(M.crane, box(.09, 2.9, .09), x, y + 1.2, z + s, { rz: k % 2 ? .6 : -.6, cast: false }); }
    const c = Math.cos(ry), s = Math.sin(ry), at = (d, y, m, g, o) => put(m, g, x + c * d, y, z - s * d, { ry, cast: false, ...o });
    put(M.ac, box(1.8, 2, 1.8), x, top + 1, z, { ry, cast: false }); at(13, top + 2.2, M.crane, box(34, .16, .9)); at(13, top + 3.5, M.crane, box(34, .14, .14)); for (let d = -3; d < 29; d += 1.6) at(d, top + 2.85, M.crane, box(.09, 1.7, .09), { rz: 0 }); at(-6, top + 1.4, M.conc, box(2.4, 1.6, 1.6)); at(20, top - 6, M.dark, box(.06, 16, .06)); at(20, top - 14.4, M.beam, box(3, .5, .5));
  }
  function site(cx, cz, w, d, top) { // prédio em construção
    predios.push([cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, top + 2]);
    for (let y = top; y > -58; y -= 3.6) { put(M.conc, box(w, .32, d, 3), cx, y, cz, { cast: false }); if (y < top - 40) continue; for (const a of [-.46, 0, .46]) for (const b of [-.46, 0, .46]) put(M.conc, box(.5, 3.3, .5), cx + a * w, y - 1.8, cz + b * d, { cast: false }); if (Math.random() < .5) put(M.net, box(w + .3, 1.3, d + .3), cx, y + .8, cz, { cast: false, faces: [0, 1, 4, 5] }); }
    for (let k = 0; k < 14; k++) put(M.beam, box(.05, 1.6, .05), cx + rnd(-.45, .45) * w, top + .8, cz + rnd(-.45, .45) * d, { cast: false });
  }
  function streets(group, zEnd, linhas = 4) {
    lamps = lamps.filter(l => l.keep); const z0 = low ? 60 : 130, z1 = zEnd - 130, len = z0 - z1, mid = (z0 + z1) / 2; let cr = 0;
    for (const s of [-1, 1]) {
      const g = new T.PlaneGeometry(12, len), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / 12);
      longe = true;put(M.road, g, s * 14, -59.9, mid, { rx: -Math.PI / 2, cast: false }); longe = false;
      for (let z = z0; z > z1; z -= 13) for (const e of [-1, 1]) { const x = s * 14 + e * 5.3; if (Math.random() < .6) { palmeira(x, -60, z, rnd(8, 13)); } else { put(M.steel, cyl(.08, 6, 6), x, -57, z, { cast: false }); put(M.lamp, box(1.3, .14, .3), x - e * .6, -54, z, { cast: false }); } }
      let x = 20.5;
      for (let row = 0; row < (s > 0 ? Math.min(2, linhas) : linhas); row++) { // do lado direito a cidade termina na praia
        const dep = rnd(16, 22);
        for (let z = z0; z > z1;) {
          const w = rnd(13, 25), mar_ = s > 0, tall = Math.random() < (mar_ ? .13 : .2 + row * .12), top = tall ? rnd(12, 38) : mar_ ? rnd(-30, 1) - row * 9 : rnd(-26, 5) + row * 3, d = dep - rnd(0, 2), fi = pick([2, 5, 3, 1, 5, 2, 4, 0, 3, 5]), cx = s * (x + d / 2), cz = z - w / 2, face = s * x;
          if (row < 2 && Math.random() < .13) { site(cx, cz, d, w, top); if (cr++ < 5) crane(cx + s * 3, Math.max(top + 14, 24), cz, rnd(-.6, .6) + (s > 0 ? Math.PI : 0)); }
          else {
            building(fi, cx, cz, d, w, top, top + 60, false, row === 0 && !low ? 1 : row < 2 ? .5 : 0);
            if (row === 0) {
              if (Math.random() < .55) { const vh = 10, sy = Math.max(-46, top - rnd(8, 22)); sign(true, Math.random() * 6 | 0, 2.6, vh, face - s * 1.5, sy, cz + w * .38 + .12, 0); put(M.dark, box(2.8, vh + .2, .2), face - s * 1.5, sy, cz + w * .38, { cast: false }); }
              if (Math.random() < .3) sign(false, Math.random() * 4 | 0, Math.min(w - 2, 13), Math.min(w - 2, 13) / 2, face - s * .12, top - rnd(6, 11), cz, -s * Math.PI / 2);
              if (!tall && Math.random() < .4) billboard(cx - s * 2, top, cz - w * .3, -s * .5, Math.random() * 4 | 0);
            }
            if (row === 0) { // sacadas e telhados com gente olhando a corrida
              const nS = low ? 1 : 2; for (let i = 0; i < nS; i++) { const u = (Math.floor(rnd(0, Math.max(1, w / 3))) + .5) * 3 - w / 2, yy = top - 3 * (1 + Math.floor(rnd(0, 6))) - 2.45; if (yy < -26 || yy > 14 || Math.abs(u) > w / 2 - .9) continue; const px = face - s * .42, pz = cz + u, oo = { cast: false }; put(M.conc, box(.84, .14, 2), px, yy, pz, oo); for (const q of [1, .55]) put(M.dark, box(.04, .05, 2), px - s * .39, yy + q, pz, oo); for (let k = -4; k <= 4; k++) put(M.dark, box(.03, 1, .03), px - s * .39, yy + .5, pz + k * .24, oo); vagas.push({ x: px, y: yy + .07, z: pz, ry: -s * Math.PI / 2 }); }
              if (top > -16 && top < 5) { const g = Math.random() < .7 ? 1 + (Math.random() * 3 | 0) : 0, z9 = cz + rnd(-.3, .3) * w; for (let i = 0; i < g; i++) vagas.push({ x: face + s * rnd(.75, 1.3), y: top, z: z9 + i * rnd(.75, 1.05), ry: -s * Math.PI / 2 }); }
            }
            if (row < 2) {
              parapet(cx, cz, d, w, top);
              if (!low && !tall && row === 0 && fi !== 0 && Math.random() < .42) { lazer(cx, top, cz, d, w); z -= w; continue; }
              if (Math.random() < .7) { const hx = cx + rnd(-3, 3), hz = cz + rnd(-3, 3); put(M.conc, box(3.4, 2.6, 3), hx, top + 1.3, hz, { cast: false }); put(M.dark, box(.05, 2, 1), hx - s * 1.72, top + 1, hz, { cast: false }); }
              for (let k = 0; k < 3; k++) acUnit(cx + rnd(-.35, .35) * d, top, cz + rnd(-.38, .38) * w, false);
              if (Math.random() < .35) waterTank(cx + rnd(-3, 3), top, cz + rnd(-4, 4), false);
              if (Math.random() < .4) put(M.steel, cyl(.05, 5, 6), cx + rnd(-4, 4), top + 2.5, cz + rnd(-4, 4), { cast: false });
            }
          }
          z -= w + (Math.random() < .4 ? rnd(3.5, 9) : 0);
        }
        x += dep + (row % 2 ? 1 : 12);
      }
    }
    { // orla: avenida, areia, mar e o recorte da cidade ao fundo
      longe = true; const lm = len + 1500, o = { rx: -Math.PI / 2, cast: false }, chao = (m, x0, x1, y, t) => { const g = new T.PlaneGeometry(x1 - x0, lm), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (m === M.road ? 1 : (x1 - x0) / t), u.getY(i) * lm / t); put(m, g, (x0 + x1) / 2, y, mid, o); };
      chao(M.road, ORLA - 8, ORLA + 6, -59.85, 12); chao(M.areia, ORLA + 6, PRAIA + 14, -59.8, 9); longe = false;
      const mm = new T.Mesh(new T.PlaneGeometry(2600, 5200), M.mar); mm.rotation.x = -Math.PI / 2; mm.position.set(PRAIA + 1300, -59.72, mid); mm.receiveShadow = true; group.add(mm);
      for (let z = z0; z > z1; z -= low ? 22 : 11) { palmeira(ORLA + 8 + rnd(0, 3), -59.8, z + rnd(-3, 3), rnd(8, 14)); if (!low) for (let k = 0; k < 2; k++) guardaSol(rnd(ORLA + 14, PRAIA - 8), -59.8, z + rnd(-5, 5)); }
      longe = true; const torre = (x, z, a) => building(pick([3, 1, 3, 5, 2]), x, z, rnd(18, 34), rnd(18, 34), a, a + 60, false);
      if (!low) { for (let i = 0; i < 90; i++) { const u = Math.random(); torre(-rnd(135, 620), z0 + 250 - u * (len + 700), rnd(-34, 8) + Math.pow(Math.random(), 5) * 80); } for (let i = 0; i < 46; i++) torre(rnd(-150, 74), z1 - rnd(30, 520), rnd(-30, 12) + Math.pow(Math.random(), 4) * 90); for (let i = 0; i < 40; i++) torre(rnd(-160, 70), z0 + rnd(24, 320), rnd(-34, 12) + Math.pow(Math.random(), 5) * 50); } longe = false;
    }
    // torre de vidro no fim do horizonte
    const tx = rnd(-14, 14), tz = z1 + 20; longe = true; for (let k = 0; k < 5; k++) building(3, tx, tz, 26 - k * 5, 26 - k * 5, 40 + k * 17, k ? 18 : 100, false); put(M.steel, cyl(.5, 34, 8, .1), tx, 125, tz, { cast: false }); longe = false;
    nuvens = []; if (clima === 'nuvens') for (const [yy, op] of [[-20, .85], [-27, .9], [-13, .4]]) { const m = new T.Mesh(new T.PlaneGeometry(1000, 1000), new T.MeshBasicMaterial({ map: nuvTex, transparent: true, opacity: op, depthWrite: false, color: neb.color.clone() })); m.rotation.x = -Math.PI / 2; m.position.set(0, yy, mid); group.add(m); nuvens.push(m); }
    const gr = new T.Mesh(new T.PlaneGeometry(2400, 2600 + len), M.ground); gr.rotation.x = -Math.PI / 2; gr.position.set(-1200 + ORLA + 10, -60, mid); gr.receiveShadow = true; group.add(gr);
    const n = low ? 40 : 80; fazCarros(group, n);
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, dir = i % 4 < 2 ? 1 : -1; carData.push({ x: s * 14 + dir * 2.3, z: rnd(z1, z0), v: dir * rnd(8, 14), z0, z1 }); }
  }
  function fazCarros(group, n) {
    const m4 = new T.Matrix4(), make = (list, mat) => { const bk = new Bucket(); for (const [g, x, y, z] of list) bk.add(g, m4.makeTranslation(x, y, z)); const m = new T.InstancedMesh(bk.geo(), mat, n); m.frustumCulled = false; group.add(m); return m; };
    const perfil = (pts, larg, b) => { const f = new T.Shape(); pts.forEach(([a, c], i) => i ? f.lineTo(a, c) : f.moveTo(a, c)); const g = new T.ExtrudeGeometry(f, { depth: larg - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b * .7, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -(larg - b * 2) / 2); g.rotateY(-Math.PI / 2); return g; };
    cars = [make([[perfil([[-2.16, .30], [-1.76, .24], [-1.72, .52], [-1.55, .68], [-1.20, .70], [-.98, .55], [-.92, .24], [.94, .24], [1.0, .55], [1.2, .70], [1.52, .68], [1.70, .52], [1.74, .24], [2.10, .28], [2.20, .50], [2.10, .72], [1.70, .84], [.98, .93], [-1.60, .97], [-2.05, .92], [-2.20, .70]], 1.80, .13), 0, 0, 0], [perfil([[-1.02, 1.32], [-.05, 1.36], [-.20, 1.42], [-.88, 1.41]], 1.28, .10), 0, 0, 0]], carMat), make([[perfil([[-1.72, .93], [1.05, .90], [.55, 1.14], [.02, 1.35], [-1.0, 1.35], [-1.42, 1.16]], 1.42, .13), 0, 0, 0], ...[-1.35, 1.35].flatMap(q => [-.80, .80].map(x => [new T.CylinderGeometry(.33, .33, .22, 14).rotateZ(Math.PI / 2), x, .33, q]))], M.vidroCarro), make([[box(.4, .2, .1), -.6, .75, 2.2], [box(.4, .2, .1), .6, .75, 2.2]], M.head), make([[box(.4, .16, .1), -.6, .8, -2.2], [box(.4, .16, .1), .6, .8, -2.2]], M.tail)]; carData = [];
    for (let i = 0; i < n; i++) cars[0].setColorAt(i, C(pick(['#d8d8d6', '#1d1f22', '#8a8d90', '#7a1d1a', '#22395c', '#c9a227', '#eceae4'])));
  }
  /* trânsito da cidade aberta: cada carro tem a sua faixa, em qualquer uma das ruas, e freia quando alguém está na frente */
  function transito(group, faixas, parados = []) { const anda = low ? 36 : 84, n = anda + parados.length; fazCarros(group, n); for (const q of parados) carData.push({ ax: 'p', x: q.x, z: q.z, ry: q.ry, y: q.y, feito: false }); const n0 = n; if (n0) for (let i = 0; i < anda; i++) { const f = faixas[i % faixas.length]; carData.push({ ax: f.ax, fixo: f.c, u: rnd(f.u0, f.u1), v: f.dir * rnd(8, 13), k: 1, u0: f.u0, u1: f.u1, x: 0, z: 0 }); } /* os parados entram na mesma malha dos que andam */ }
  const carMat = new T.MeshStandardMaterial({ roughness: .22, metalness: .25, envMapIntensity: 1.3 }); M.vidroCarro = plain('#0b0d10', .10, .3); const CM = new T.Matrix4(), RT = new T.Matrix4().makeRotationY(Math.PI);
  function update(dt, p, camPos, dh) {
    nuvTex.offset.x += dt * .004; nuvTex.offset.y += dt * .002; sky.position.copy(camPos); if (aberta) for (const q of pedacos) { const d = Math.hypot(q.c.x - camPos.x, q.c.y - camPos.y, q.c.z - camPos.z) - q.r; q.m.visible = q.g || d < (q.det ? DET * .62 : DET); } else for (const q of pedacos) q.m.visible = q.z0 < p.z + 95 && q.z1 > p.z + 35 - (q.det ? LONGE * .45 : LONGE); /* detalhe miúdo some antes do volume dos prédios */ U.t.value += dt; if (dh) setHour(time.hour + dh);
    const x = Math.round(p.x), y = Math.round(p.y), z = Math.round(p.z);
    sun.target.position.set(x, y, z); sun.position.copy(lightDir).multiplyScalar(60).add(sun.target.position);
    if (time.night > .02) { const l = lamps.slice().sort((a, b) => a.distanceToSquared(p) - b.distanceToSquared(p)); lampL.forEach((q, i) => { if (l[i]) q.position.copy(l[i]); q.intensity = l[i] ? (1 - escuro) * time.night * (clima === 'chuva' ? 2 : 3.4) : 0; }); } else lampL.forEach(q => q.intensity = 0);
    if (sun.castShadow && sol2.castShadow && (Math.abs(p.z - s2.z) > 40 || aberta && (Math.abs(p.x - (s2.x || 0)) > 40 || Math.abs(p.y - (s2.y || 0)) > 40) || Math.abs(time.hour - s2.hr) > .04)) { s2.z = p.z; s2.x = p.x; s2.y = p.y; s2.hr = time.hour; if (aberta) sol2.target.position.set(Math.round(p.x), Math.round(p.y) - 25, Math.round(p.z)); else sol2.target.position.set(0, -10, Math.round(p.z) - 95); sol2.position.copy(lightDir).multiplyScalar(420).add(sol2.target.position); sol2.updateMatrixWorld(); sol2.target.updateMatrixWorld(); sol2.shadow.needsUpdate = true; }
    if (sonda.ligada) { if (sonda.f >= 0) fotografa(false); else if (sonda.z > 1e8) { miraSonda(p); fotografa(true); } else if (Math.abs(p.z - 8 - sonda.z) > 46 || Math.abs(p.y + 6.5 - sonda.y) > 9 || Math.abs(time.hour - sonda.hr) > .25) miraSonda(p); }
    fill.position.copy(camPos).lerp(p, .35); fill.position.y += 1.4; fill.intensity = .42 * (1 - time.night) + time.night * (clima === 'chuva' ? .32 : .75) + (cidadeAPI.clarao || 0) * 5 + escuro * .22;
    carData.forEach((c, i) => { if (c.ax === 'p') { if (c.feito) return; c.feito = true; CM.makeRotationY(c.ry); CM.setPosition(c.x, c.y, c.z); for (const m of cars) m.setMatrixAt(i, CM); return; } if (c.ax) { const xx = c.ax === 'x', pu = xx ? p.x : p.z, pc = xx ? p.z : p.x, s = Math.sign(c.v), fr = (pu - c.u) * s, freia = p.y < -57.5 && Math.abs(pc - c.fixo) < 1.7 && fr > -1.5 && fr < 11; c.k += ((freia ? 0 : 1) - c.k) * Math.min(1, dt * (freia ? 7 : 1.2)); if (freia && fr < 4.2 && c.k > .08) c.k *= .6; c.u += c.v * c.k * dt; if (c.u > c.u1) c.u = c.u0; if (c.u < c.u0) c.u = c.u1; c.x = xx ? c.u : c.fixo; c.z = xx ? c.fixo : c.u; CM.makeRotationY(xx ? s > 0 ? Math.PI / 2 : -Math.PI / 2 : s > 0 ? 0 : Math.PI); CM.setPosition(c.x, -59.8, c.z); for (const m of cars) m.setMatrixAt(i, CM); return; } c.z += c.v * dt; if (c.z > c.z0) c.z = c.z1; if (c.z < c.z1) c.z = c.z0; CM.makeTranslation(c.x, -59.8, c.z); if (c.v < 0) CM.multiply(RT); for (const m of cars) m.setMatrixAt(i, CM); }); for (const m of cars) m.instanceMatrix.needsUpdate = true;
  }
  function clear() { aberta = false; carData = []; cars = []; TRECHO = LONGE > 500 ? 260 : 140; /* quem vê a cidade inteira junta mais peças em cada chamada de desenho */ lamps = []; pedacos = []; vagas = []; camadas = {}; predios = []; camada = ''; }
  /* torre da demolição: letreiro e trincas do vidro */
  M.neonR = (() => { const c = cnv(1024, 480), g = c.getContext('2d'); g.fillStyle = '#0a0b10'; g.fillRect(0, 0, 1024, 480); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const tx = (t, y, f, a) => { g.font = f; g.lineWidth = 9; g.strokeStyle = a; g.strokeText(t, 512, y); g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeText(t, 512, y); }; tx('RÁDIO 98', 190, '900 210px Bungee, Impact, sans-serif', '#ff2f6d'); tx('24 HORAS NO AR', 375, '900 78px Bungee, Impact, sans-serif', '#29d8ff'); g.strokeStyle = '#ffb23a'; g.lineWidth = 7; g.strokeRect(26, 26, 972, 428); const t = tex(c, true); return new T.MeshStandardMaterial({ color: 0x15161c, roughness: .5, metalness: .1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 2.6 }); })();
  M.placaT = (() => { const c = cnv(1024, 200), g = c.getContext('2d'); g.fillStyle = '#15212b'; g.fillRect(0, 0, 1024, 200); g.fillStyle = '#eef0ee'; g.font = '900 118px Bungee, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TORRE NORTE', 512, 108); return new T.MeshStandardMaterial({ map: tex(c, true), roughness: .5 }); })();
  M.trinca = (() => { const c = cnv(256), g = c.getContext('2d'); g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(236,244,246,.9)'; const cx = 128, cy = 128; for (let i = 0; i < 17; i++) { let a = i / 17 * 6.283 + rnd(-.15, .15), x = cx, y = cy; g.lineWidth = rnd(.8, 2); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += rnd(-.24, .24); x += Math.cos(a) * rnd(9, 19); y += Math.sin(a) * rnd(9, 19); g.lineTo(x, y); } g.stroke(); } for (const r of [14, 30, 52]) { g.lineWidth = .8; g.beginPath(); for (let k = 0; k <= 17; k++) { const a = k / 17 * 6.283, q = r * rnd(.8, 1.2); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.stroke(); } const f = g.createRadialGradient(cx, cy, 0, cx, cy, 24); f.addColorStop(0, 'rgba(240,246,248,.85)'); f.addColorStop(1, 'rgba(240,246,248,0)'); g.fillStyle = f; g.fillRect(cx - 24, cy - 24, 48, 48); return new T.MeshStandardMaterial({ map: tex(c, true), transparent: true, depthWrite: false, roughness: .35, polygonOffset: true, polygonOffsetFactor: -3 }); })();
  M.roof.normalScale.setScalar(.7);
  setHour(16.5, true);
  return Object.assign(cidadeAPI, { abrir(v) { aberta = v; DET = LONGE > 500 ? 120 : LONGE > 300 ? 92 : 66; }, blocao(f) { grande = true; f(); grande = false; }, transito, carros: () => carData, palmeira, guardaSol, lazer, crane, parapet, ceu: sky, nuvemTex: nuvTex, vagas: () => vagas, leve: low, apagar, em(k) { camada = k || ''; }, camadas: () => camadas, predios: () => predios, nevoa: neb, U, vis, sonda, /* liga a imagem em alta faixa de luz e a sonda de reflexo */ setHDR(v, s) { hdr = v; U.ld.value = v ? 0 : 1; sonda.ligada = !!(v && s && cubo); sonda.z = 1e9; sonda.f = -1; scene.fog = v ? null : neb; setHour(time.hour, true); }, compart: new Set([...Object.values(M).flat(), ...facades, ...liso, carMat]), alcance(v) { LONGE = v; }, sombra(n) { sun.castShadow = n > 0; sol2.castShadow = n >= 2048 && !low; s2.z = 1e9; if (n && sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.setScalar(n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } }, setClima, M, C, rnd, box, cyl, put, flush, building, acUnit, waterTank, streets, update, dotTex, surface, noise, sun, lamp, wallLamp, billboard, sign, setHour, time, clear });
};
