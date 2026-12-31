/* Saulo, o rival da fase 10: a corrente de ouro que balança e o jeito como ele corre à frente.
   O corpo dele (pessoaSL.json e pSL_*) sai de testes/saulo/saulo.py: Microsoft Rocketbox (MIT), com tatuagens desenhadas para este jogo. */
window.Saulo = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  /* elos no osso do peito: lugar, para fora da pele, altura no corpo; e os eixos do corpo vistos pelo osso */
  const EL = {"p":[[0.0031,0.1609,0.0],[0.0079,0.1609,0.0238],[0.0209,0.1589,0.0443],[0.0383,0.1533,0.0603],[0.0575,0.1446,0.0726],[0.0772,0.1337,0.0822],[0.0966,0.1209,0.0895],[0.1157,0.1067,0.0952],[0.134,0.091,0.0993],[0.1512,0.0739,0.1021],[0.167,0.0554,0.1037],[0.1807,0.0352,0.1044],[0.1914,0.0133,0.1041],[0.197,-0.0101,0.1009],[0.1971,-0.0312,0.0889],[0.1958,-0.0468,0.0703],[0.1943,-0.057,0.0482],[0.1923,-0.0623,0.0245],[0.1912,-0.0638,0.0001],[0.1923,-0.0623,-0.0242],[0.1943,-0.0571,-0.048],[0.1958,-0.0469,-0.07],[0.197,-0.0314,-0.0888],[0.1971,-0.0104,-0.1008],[0.1915,0.013,-0.1041],[0.1808,0.035,-0.1044],[0.1671,0.0552,-0.1037],[0.1513,0.0737,-0.1021],[0.1341,0.0908,-0.0993],[0.1158,0.1064,-0.0951],[0.0967,0.1206,-0.0895],[0.0772,0.1333,-0.082],[0.0576,0.1442,-0.0725],[0.0384,0.153,-0.0602],[0.0209,0.1587,-0.0442],[0.0079,0.1609,-0.0238]],"n":[[-0.483,0.875,0.0],[-0.46,0.884,0.083],[-0.394,0.904,0.164],[-0.297,0.924,0.24],[-0.172,0.934,0.314],[-0.02,0.924,0.383],[0.155,0.883,0.443],[0.343,0.803,0.488],[0.526,0.681,0.509],[0.682,0.527,0.506],[0.802,0.354,0.482],[0.88,0.167,0.444],[0.908,-0.052,0.417],[0.893,-0.179,0.413],[0.87,-0.328,0.367],[0.849,-0.441,0.291],[0.833,-0.516,0.2],[0.823,-0.559,0.102],[0.819,-0.573,0.001],[0.823,-0.559,-0.101],[0.833,-0.517,-0.199],[0.849,-0.442,-0.29],[0.87,-0.329,-0.367],[0.893,-0.181,-0.413],[0.908,-0.053,-0.417],[0.881,0.165,-0.444],[0.803,0.353,-0.481],[0.684,0.526,-0.506],[0.527,0.68,-0.509],[0.344,0.802,-0.488],[0.156,0.883,-0.443],[-0.02,0.924,-0.383],[-0.172,0.934,-0.314],[-0.297,0.924,-0.24],[-0.394,0.904,-0.164],[-0.46,0.884,-0.083]],"y":[1.331,1.336,1.349,1.366,1.385,1.404,1.423,1.441,1.459,1.475,1.49,1.503,1.513,1.518,1.517,1.515,1.513,1.511,1.51,1.511,1.513,1.515,1.517,1.518,1.513,1.503,1.49,1.475,1.459,1.441,1.423,1.404,1.385,1.366,1.349,1.336],"m":[[0.0,0.0,1.0],[0.9992,0.0407,0.0],[-0.0407,0.9992,0.0]]};
  function corrente(T, duble) {
    const osso = duble.osso('Spine2'); if (!osso) return null; const N = EL.p.length, V = T.Vector3, p = EL.p.map(q => new V(...q)), n = EL.n.map(q => new V(...q)), w = EL.y.map(y => sm(1.45, 1.36, y)), X = new V(...EL.m[0]), Y = new V(...EL.m[1]), Z = new V(...EL.m[2]);
    const g = new T.TorusGeometry(.0122, .0060, 6, 12); g.scale(1.28, 1, 1); const ouro = new T.MeshStandardMaterial({ color: new T.Color(.95, .56, .13), metalness: 1, roughness: .24, envMapIntensity: 1.5, emissive: new T.Color(.20, .10, .012) }), m = new T.InstancedMesh(g, ouro, N); m.frustumCulled = false; m.castShadow = true; osso.add(m);
    const md = new T.Group(), disco = new T.CylinderGeometry(.027, .027, .006, 24), aro = new T.TorusGeometry(.027, .0045, 6, 24); disco.rotateX(Math.PI / 2); md.add(new T.Mesh(disco, ouro), new T.Mesh(aro, ouro)); /* medalha com uma pipa em relevo */ const pipa = new T.BufferGeometry(); pipa.setAttribute('position', new T.Float32BufferAttribute([0, .018, .0062, -.012, .004, .0062, 0, -.015, .0062, 0, .018, .0062, 0, -.015, .0062, .012, .004, .0062], 3)); pipa.computeVertexNormals(); md.add(new T.Mesh(pipa, new T.MeshStandardMaterial({ color: new T.Color(.30, .15, .02), metalness: .9, roughness: .5 }))); osso.add(md);
    const M = new T.Matrix4(), B = new T.Matrix4(), a = new V(), t = new V(), f = new V(), b = new V(), q = new T.Quaternion(), qi = new T.Quaternion(), P = p.map(v => v.clone()), at = new V(), va = new V(), vv = new V(), ac = new V(); let pr = false; const s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
    function passo(dt) {
      dt = clamp(dt, .001, .04); osso.getWorldPosition(at); if (!pr) { va.copy(at); vv.set(0, 0, 0); pr = true; } ac.subVectors(at, va).divideScalar(dt); if (ac.lengthSq() > 900) ac.copy(vv); va.copy(at); b.copy(ac).sub(vv).divideScalar(dt).clampLength(0, 60); vv.copy(ac); osso.getWorldQuaternion(qi).conjugate ? qi.conjugate() : qi.invert(); b.applyQuaternion(qi); /* a corrente fica para trás do que o peito faz */
      for (const [k, e, gz] of [['x', X, .55], ['y', Y, .45], ['z', Z, .5]]) { const F = -b.dot(e) * gz - s[k] * 190 - s['v' + k] * 9; s['v' + k] += F * dt; s[k] = clamp(s[k] + s['v' + k] * dt, k === 'y' ? -.012 : k === 'z' ? -.004 : -.035, k === 'y' ? .05 : k === 'z' ? .055 : .035); if (Math.abs(s[k]) >= (k === 'x' ? .035 : .05)) s['v' + k] *= .3; }
      for (let i = 0; i < N; i++) P[i].copy(p[i]).addScaledVector(X, s.x * w[i]).addScaledVector(Y, Math.max(0, s.y) * w[i]).addScaledVector(Z, (Math.max(0, s.z) + Math.max(0, s.y) * .5 + Math.abs(s.x) * .15) * w[i]);
      for (let i = 0; i < N; i++) { t.subVectors(P[(i + 1) % N], P[(i + N - 1) % N]).normalize(); f.copy(n[i]).addScaledVector(t, -n[i].dot(t)).normalize(); a.crossVectors(f, t); const k = i % 2 ? .62 : -.62, c = Math.cos(k), d = Math.sin(k); b.copy(f).multiplyScalar(c).addScaledVector(a, d); a.crossVectors(b, t).normalize(); B.makeBasis(t, a, b); m.setMatrixAt(i, M.copy(B).setPosition(P[i])); } m.instanceMatrix.needsUpdate = true;
      f.copy(n[0]); t.copy(Y); a.crossVectors(t, f).normalize(); t.crossVectors(f, a).normalize(); md.quaternion.setFromRotationMatrix(B.makeBasis(a, t, f)); md.position.copy(P[0]).addScaledVector(Y, -.036).addScaledVector(f, .004);
    }
    passo(.016); return { passo, solta() { pr = false; } };
  }

  /* quem corre à frente: a fita é o percurso gravado; o ritmo acompanha quem persegue. Longe demais, ele para num lugar plano e espera olhando para trás.
     A distância só fecha nos últimos metros: dá para encostar na linha de chegada e em nenhum lugar antes */
  const FOLGA = [8, 10.5, 13];
  function corrida(fita, k, zFim) {
    const a = {}, b = {}, c = {}, s = { t: 0, r: 1, espera: false, d: 30, vz: 7, falta: 1e9 }, fim = fita.dur - .06, plano = t => { fita.pos(t, a); if (a.st !== 1) return false; fita.pos(Math.max(0, t - .1), b); fita.pos(Math.min(fim, t + .15), c); return b.st === 1 && c.st === 1 && Math.abs(b.y - c.y) < .08; };
    s.inicia = z => { s.t = fita.tempoEm(z - 20) || 0; s.r = 1; s.espera = false; };
    s.passo = (dt, p, vz, o) => {
      fita.pos(s.t, o); const g = p.z - o.z, falta = s.falta = p.z - zFim; s.vz += (clamp(vz, 0, 13) - s.vz) * (1 - Math.exp(-dt * 4)); s.d = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z);
      const alvo = 1.9 + (FOLGA[k] + 2 * Math.sin(s.t * .42) - 1.9) * sm(-2, 46, falta);
      if (s.espera) { if (g < Math.max(alvo + 5, 14) && s.t < fim) { s.espera = false; s.r = .55; } else return s; }
      if (s.t >= fim || g > 27 && plano(s.t)) { s.espera = true; return s; }
      fita.pos(Math.min(fim, s.t + .5), a); const vf = Math.max(1.6, (o.z - a.z) / .5), e = g - alvo, q = clamp((s.vz - e * .75) / vf, g > 20 ? .72 : .5, g < 3.2 ? 2.1 : 1.65); s.r += (q - s.r) * (1 - Math.exp(-dt * 3.2)); s.t = Math.min(fim, s.t + dt * s.r); return s;
    };
    return s;
  }
  return { corrente, corrida, FOLGA };
})();
