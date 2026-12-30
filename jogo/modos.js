/* Modos extras: gravação de corridas (fantasma, rival e replay), desafio do dia e conquistas. */
window.Modos = function (T) {
  const NF = 104, NB = 95, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  /* ---------- fita: a corrida inteira guardada como poses ---------- */
  function Fita(hz) {
    let buf = new Float32Array(NF * hz * 40), n = 0;
    return {
      hz, NF, get n() { return n; }, get dados() { return buf; }, get dur() { return Math.max(0, n - 1) / hz; }, limpa() { n = 0; },
      grava(t, hero) { let k = 0; while (n <= t * hz && k++ < 400) { if ((n + 1) * NF > buf.length) { const b = new Float32Array(buf.length * 2); b.set(buf); buf = b; } if (k > 1) buf.copyWithin(n * NF, (n - 1) * NF, n * NF); else hero.foto(buf, n * NF); n++; } },
      em(t) { const f = clamp(t * hz, 0, Math.max(0, n - 1.001)), i = f | 0; return [i * NF, Math.min(n - 1, i + 1) * NF, f - i]; },
      pos(t, o) { const [a, b, u] = this.em(t); o.x = buf[a] + (buf[b] - buf[a]) * u; o.y = buf[a + 1] + (buf[b + 1] - buf[a + 1]) * u; o.z = buf[a + 2] + (buf[b + 2] - buf[a + 2]) * u; o.st = buf[a + 103]; return o; },
      tempoEm(z) { for (let i = 0; i < n; i++) if (buf[i * NF + 2] <= z) return i / hz; return null; },
      /* formato curto: 95 bytes por pose (posição em 2 cm, ângulos em 8 bits) */
      compacta(esc = 50) { const v = new DataView(new ArrayBuffer(n * NB)), i8 = (o, x) => v.setInt8(o, clamp(Math.round(x), -127, 127)); for (let i = 0; i < n; i++) { const a = i * NF, o = i * NB; for (let k = 0; k < 3; k++) v.setInt16(o + k * 2, clamp(Math.round(buf[a + k] * esc), -32767, 32767)); v.setUint8(o + 6, Math.round(((buf[a + 3] / 6.2831853) % 1 + 1) % 1 * 256) & 255); for (let k = 0; k < 3; k++) i8(o + 7 + k, buf[a + 4 + k] * 80); for (let k = 0; k < 84; k++) i8(o + 10 + k, buf[a + 7 + k] * 127); v.setUint8(o + 94, buf[a + 103]); } const u = new Uint8Array(v.buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); },
      abre(txt, esc = 50) { const s = atob(txt), v = new DataView(Uint8Array.from(s, c => c.charCodeAt(0)).buffer); if (v.byteLength % NB || v.byteLength < NB * 5) return false; n = v.byteLength / NB; buf = new Float32Array(n * NF); for (let i = 0; i < n; i++) { const a = i * NF, o = i * NB; for (let k = 0; k < 3; k++) buf[a + k] = v.getInt16(o + k * 2) / esc; buf[a + 3] = v.getUint8(o + 6) / 256 * 6.2831853; for (let k = 0; k < 3; k++) buf[a + 4 + k] = v.getInt8(o + 7 + k) / 80; for (let k = 0; k < 84; k++) buf[a + 7 + k] = v.getInt8(o + 10 + k) / 127; for (let k = 0; k < 12; k++) buf[a + 91 + k] = [.3, .5, .3, .2, .2, .2][k % 6]; buf[a + 103] = v.getUint8(o + 94); } return true; },
    };
  }
  /* ---------- fantasmas guardados no aparelho: um por fase e dificuldade ---------- */
  const CH = 'saltoUrbano_f_';
  const guardaFantasma = (ch, tempo, fita, m = 1) => { /* m: versão do mapa; o fantasma de um caminho que mudou não serve mais */ const [, , z] = fita.dados.slice((fita.n - 1) * NF), e = Math.abs(z) > 640 ? 18 : 50 /* fase comprida: passos de 5 cm, para caber no mesmo formato */, txt = JSON.stringify({ v: 2, m, t: tempo, hz: fita.hz, e, d: fita.compacta(e) }); for (let k = 0; k < 12; k++) { try { localStorage.setItem(CH + ch, txt); return true; } catch (e) { let v = null; try { for (let i = 0; i < localStorage.length; i++) { const c = localStorage.key(i); if (c.startsWith(CH) && c !== CH + ch) v = c; } if (!v) return false; localStorage.removeItem(v); } catch (x) { return false; } } } return false; };
  const leFantasma = (ch, m = 1) => { try { const o = JSON.parse(localStorage.getItem(CH + ch) || 'null'); if (!o || o.v !== 2 || (o.m || 1) !== m || !(o.t > 0) || !(o.hz > 0 && o.hz < 61)) return null; const f = Fita(o.hz); return f.abre(o.d, o.e || 50) ? { t: o.t, fita: f } : null; } catch (e) { return null; } };

  /* ---------- desafio do dia: o mesmo para todos na mesma data ---------- */
  const REGRAS = [
    { id: 'limpa', t: () => 'Termine sem cair nem morrer', n: () => 1, v: S => S.quedas ? -1 : 0, fim: S => !S.quedas },
    { id: 'mortais', t: n => `Acerte ${n} mortais e termine`, n: d => [3, 4, 5][d], v: S => S.conta.mortal || 0 },
    { id: 'combo', t: n => `Faça um combo de ${n} manobras e termine`, n: d => [6, 8, 10][d], v: S => S.maxC },
    { id: 'vaults', t: n => `Passe ${n} obstáculos com vault ou barreira`, n: d => [4, 5, 6][d], v: S => ['speed', 'lateral', 'dash', 'kong', 'barreira'].reduce((a, k) => a + (S.conta[k] || 0), 0) },
    { id: 'moedas', t: n => `Pegue ${n}% das moedas`, n: d => [60, 70, 80][d], v: (S, x) => Math.floor(x.moedas * 100) },
    { id: 'rotas', t: n => n > 1 ? `Encontre ${n} rotas alternativas` : 'Encontre uma rota alternativa', n: d => [1, 1, 2][d], v: S => S.fichas },
    { id: 'tempo', t: n => `Termine com ${n}% do tempo sobrando`, n: d => [25, 32, 40][d], v: () => 0, fim: (S, x, n) => x.sobra * 100 >= n },
    { id: 'saltos', t: n => `Faça ${n} saltos longos`, n: d => [4, 6, 8][d], v: S => S.conta.longo || 0 },
  ];
  const diaDe = d => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
  function desafio(dia, fases) { let s = (dia * 2654435761) >>> 0; const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; r(); const R = REGRAS[r() * REGRAS.length | 0], nv = r() * 3 | 0, n = R.n(nv), hora = r() < .3 ? 'noite' : null; return { dia, regra: R.id, n, texto: R.t(n), fase: Math.min(fases - 1, r() * fases | 0), hora, premio: 50 + nv * 20, valor: (S, x) => R.v(S, x, n), feito: (S, x) => R.fim ? R.fim(S, x, n) : R.v(S, x, n) >= n }; }

  /* ---------- conquistas ---------- */
  const E = s => s.est || {}, CONQ = [
    { id: 'mortal1', n: 'De ponta-cabeça', d: 'Acerte o primeiro mortal', p: 20, v: s => [E(s).mortal || 0, 1] },
    { id: 'barreira', n: 'Barreirista', d: 'Faça 25 passagens de barreira', traje: 'atleta', v: s => [E(s).barreira || 0, 25] },
    { id: 'mortal100', n: 'Cem mortais', d: 'Acerte 100 mortais', p: 150, v: s => [E(s).mortal || 0, 100] },
    { id: 'combo15', n: 'Linha de quinze', d: 'Faça um combo de 15 manobras', p: 80, v: s => [E(s).combo || 0, 15] },
    { id: 'intocavel', n: 'Intocável', d: 'Complete uma fase no difícil sem cair', traje: 'rubro', v: s => [E(s).intocavel ? 1 : 0, 1] },
    { id: 'rival', n: 'Acerto de contas', d: 'Alcance o rival na fase 10', traje: 'seguranca', v: s => [E(s).rival ? 1 : 0, 1] },
    { id: 'torre', n: 'Por cima da poeira', d: 'Complete A queda da torre', p: 80, v: s => [Object.keys(s.feito[10] || {}).length ? 1 : 0, 1] },
    { id: 'hotel', n: 'Sem olhar para trás', d: 'Escape do Hotel Inferno', p: 80, v: s => [Object.keys(s.feito[11] || {}).length ? 1 : 0, 1] },
    { id: 'submundo', n: 'Luz no fim do túnel', d: 'Escape do Submundo', p: 80, v: s => [Object.keys(s.feito[15] || {}).length ? 1 : 0, 1] },
    { id: 'serra', n: 'Do pico à avenida', d: 'Complete a Serra Abaixo', p: 80, v: s => [Object.keys(s.feito[16] || {}).length ? 1 : 0, 1] },
    { id: 'cratera', n: 'Fundo da cratera', d: 'Complete a Cratera GP', p: 90, v: s => [Object.keys(s.feito[17] || {}).length ? 1 : 0, 1] },
    { id: 'serraDif', n: 'Senhor da serra', d: 'Complete a Serra Abaixo no difícil', p: 150, v: s => [(s.feito[16] || {}).dificil ? 1 : 0, 1] },
    { id: 'fantasma', n: 'Melhor que ontem', d: 'Vença o seu fantasma 5 vezes', p: 60, v: s => [E(s).fantasma || 0, 5] },
    { id: 'explorador', n: 'Explorador', d: 'Ache todas as rotas de uma fase', p: 60, v: (s, R) => [Math.max(0, ...R.map((t, i) => t && Object.keys(s.fichas[i] || {}).length >= t ? 1 : 0)), 1] },
    { id: 'cartografo', n: 'Cartógrafo', d: 'Ache todas as rotas da cidade', p: 300, v: (s, R) => [R.reduce((a, t, i) => a + Math.min(t, Object.keys(s.fichas[i] || {}).length), 0), R.reduce((a, b) => a + b, 0)] },
    { id: 'cidade', n: 'Dono da cidade', d: 'Complete todas as fases', p: 150, v: (s, R) => [R.filter((t, i) => Object.keys(s.feito[i] || {}).length).length, R.length] },
    { id: 'estrelas', n: 'Constelação', d: 'Três estrelas em todas as fases', traje: 'prata', v: (s, R) => [Object.values(s.estrelas).reduce((a, b) => a + b, 0), R.length * 3] },
    { id: 'treino', n: 'Mestre do treino', d: 'Domine todas as manobras do treino', p: 120, v: (s, R, tr) => [Object.keys(s.treino).length, tr] },
    { id: 'semana', n: 'Sete dias', d: 'Cumpra 7 desafios do dia', p: 200, v: s => [E(s).dias || 0, 7] },
    { id: 'km', n: 'Meia maratona', d: 'Corra 21 km somando tudo', p: 100, v: s => [Math.floor((E(s).km || 0) * 10) / 10, 21] },
  ];
  const TRAJES = [['atleta', 'Atleta', ['#e8b81e', '#1c6b3c'], 'barreira'], ['rubro', 'Rubro', ['#8e1220', '#15161a'], 'intocavel'], ['seguranca', 'Segurança', ['#20242b', '#9aa1a8'], 'rival'], ['prata', 'Prata', ['#cfd6dd', '#5b52a6'], 'estrelas']];
  return { Fita, guardaFantasma, leFantasma, desafio, diaDe, CONQ, TRAJES, REGRAS };
};
