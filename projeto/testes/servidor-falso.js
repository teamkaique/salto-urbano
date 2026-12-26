/* Supabase de mentira para os testes: fala o protocolo do Realtime (2.0.0) com a biblioteca verdadeira e aceita a inserção do resultado.
   Serve para simular atraso, variação e perda. NÃO substitui o teste com o projeto de verdade. */
const http = require('http'), { WebSocketServer } = require('ws');
module.exports = async () => {
  const s = { atraso: 0, varia: 0, perda: 0, fora: false, linhas: [], env: [], rec: 0, perdidas: 0, clientes: new Set(), bytes: 0 };
  const cab = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const srv = http.createServer((q, r) => { if (q.method === 'OPTIONS') { r.writeHead(204, cab); return r.end(); } if (s.fora) { r.writeHead(503, cab); return r.end(); } let b = ''; q.on('data', d => b += d); q.on('end', () => { if (q.url === '/rest/v1/corridas' && q.method === 'POST') { s.linhas.push(JSON.parse(b)); r.writeHead(201, cab); } else r.writeHead(404, cab); r.end(); }); });
  const wss = new WebSocketServer({ noServer: true }); srv.on('upgrade', (q, k, h) => { if (s.fora) { k.destroy(); return; } wss.handleUpgrade(q, k, h, w => entrar(w)); });
  let conta = 0; function entrar(w) {
    w.nome = ++conta; w.salas = new Set(); s.clientes.add(w); w.on('close', () => s.clientes.delete(w)); w.on('error', () => {});
    w.on('message', (d, bin) => {
      if (!bin) { const [jr, ref, topic, ev] = JSON.parse(d); if (ev === 'phx_join') w.salas.add(topic); if (ev === 'phx_leave') w.salas.delete(topic); if (['phx_join', 'phx_leave', 'heartbeat'].includes(ev)) w.send(JSON.stringify([jr, ref, topic, 'phx_reply', { status: 'ok', response: ev === 'phx_join' ? { postgres_changes: [] } : {} }])); else s.estranho = ev; return; }
      const [kind, lj, lr, lt, le, lm, cod] = d; if (kind !== 3) { s.estranho = 'quadro ' + kind; return; } let o = 7 + lj + lr; const topic = d.subarray(o, o += lt), ev = d.subarray(o, o += le); o += lm; const corpo = d.subarray(o);
      s.env.push({ t: Date.now(), de: w.nome, n: corpo.length, /* tamanho das fotos do corpo, e se vazou algo que é só da tela */ d: (/"i":\d+,"d":"([^"]*)"/.exec(corpo) || [0, ''])[1].length, ganho: corpo.includes('ganho') }); s.bytes += corpo.length; const q = Buffer.concat([Buffer.from([4, lt, le, 0, cod]), topic, ev, corpo]), tp = topic.toString();
      for (const c of s.clientes) if (c !== w && c.salas.has(tp)) { if (Math.random() < s.perda) { s.perdidas++; continue; } const vai = () => { if (c.readyState === 1) { s.rec++; c.send(q); } }; const t = s.atraso + (Math.random() * 2 - 1) * s.varia; if (t > 0) setTimeout(vai, t); else vai(); }
    });
  }
  await new Promise(ok => srv.listen(0, ok)); s.url = `http://localhost:${srv.address().port}`;
  s.derrubar = () => { for (const c of s.clientes) c.terminate(); }; s.zerar = () => { s.env = []; s.rec = 0; s.perdidas = 0; s.bytes = 0; };
  /* o maior número de envios de um mesmo aparelho em qualquer janela de 1 segundo */
  s.pico = () => { let m = 0; for (const de of new Set(s.env.map(e => e.de))) { const l = s.env.filter(e => e.de === de).map(e => e.t); let a = 0; l.forEach((t, i) => { while (t - l[a] >= 990) a++; m = Math.max(m, i - a + 1); }); } return m; };
  s.fim = () => { s.derrubar(); srv.close(); }; return s;
};
