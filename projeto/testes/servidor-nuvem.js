/* Nuvem de mentira para os testes: responde às funções de supabase/progresso.sql com a mesma regra. Com PG="psql -h ... -U ..." a resposta vem do SQL de verdade, num Postgres local.
   Aceita qualquer outra função que o teste quiser responder: s.outras[nome] = corpo => resposta. */
const http = require('http'), crypto = require('crypto'), { spawnSync } = require('child_process'), dorme = ms => new Promise(r => setTimeout(r, ms));
module.exports = async () => {
  const s = { fora: false, some: 0, atraso: 0, tab: new Map(), ped: [], outras: {}, pg: process.env.PG || '' }, cab = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const h = c => crypto.createHash('sha256').update('salto-progresso:' + c).digest('hex'), COD = /^[A-HJKMNP-Z2-9]{12}$/, no = e => ({ ok: false, erro: e });
  const regra = {
    progresso_ler({ p_cod, p_n = 0 }) { if (!COD.test(p_cod || '')) return no('codigo'); const r = s.tab.get(h(p_cod)); return !r ? no('nao_existe') : r.n === p_n ? { ok: true, n: r.n } : { ok: true, n: r.n, d: r.d }; },
    progresso_guardar({ p_cod, p_n, p_id, p_d }) {
      if (!COD.test(p_cod || '')) return no('codigo'); if (!Number.isInteger(p_n) || p_n < 0 || !/^[a-z0-9]{8,20}$/.test(p_id || '') || !p_d || typeof p_d !== 'object' || Array.isArray(p_d)) return no('pedido'); if (Buffer.byteLength(JSON.stringify(p_d)) > 32000) return no('tamanho');
      const k = h(p_cod), r = s.tab.get(k), d = JSON.parse(JSON.stringify(p_d)); if (!r) { s.tab.set(k, { n: p_n + 1, d, ids: [p_id] }); return { ok: true, n: p_n + 1 }; } if (r.ids.includes(p_id)) return r.n === p_n + 1 ? { ok: true, n: r.n } : { ok: true, n: r.n, d: r.d };
      if (r.n !== p_n) return { ...no('versao'), n: r.n, d: r.d }; r.n++; r.d = d; r.ids = [p_id, ...r.ids].slice(0, 30); return { ok: true, n: r.n };
    } };
  const lit = v => v === null || v === undefined ? 'null' : typeof v === 'number' ? String(v) : `$q$${typeof v === 'string' ? v : JSON.stringify(v)}$q$`;
  const sql = (fn, c) => { const [p, ...a] = s.pg.split(' '), r = spawnSync(p, [...a, '-q', '-At', '-v', 'ON_ERROR_STOP=1'], { input: `set role anon; select set_config('request.headers','{"cf-connecting-ip":"9.9.9.9"}',false) \\g /dev/null\nselect public.${fn}(${Object.entries(c).map(([k, v]) => `${k} => ${lit(v)}${k === 'p_d' ? '::jsonb' : ''}`).join(', ')});`, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return JSON.parse(r.stdout.trim()); };
  s.linha = c => s.pg ? sql('progresso_ler', { p_cod: c, p_n: 0 }) : regra.progresso_ler({ p_cod: c }); s.limpa = c => s.pg ? spawnSync(s.pg.split(' ')[0], [...s.pg.split(' ').slice(1), '-c', `delete from progressos where h=sha256(convert_to('salto-progresso:${c}','UTF8'))`]) : s.tab.delete(h(c));
  const srv = http.createServer((q, r) => { if (q.method === 'OPTIONS') { r.writeHead(204, cab); return r.end(); } let b = ''; q.on('data', d => b += d); q.on('end', async () => {
    const fn = q.url.split('/').pop(), p = { fn, sobe: b.length, desce: 0, t: Date.now() }; s.ped.push(p); if (s.fora) return q.destroy(); if (s.atraso) await dorme(s.atraso); let o, cod = 200; try { const c = JSON.parse(b); o = s.outras[fn] ? s.outras[fn](c) : !regra[fn] ? (cod = 404, {}) : s.pg ? sql(fn, c) : regra[fn](c); } catch (e) { cod = 500; o = { message: e.message }; console.log(e.message); }
    if (s.some > 0) { s.some--; return q.destroy(); } /* gravou, mas a resposta se perdeu no caminho */ const t = JSON.stringify(o); p.desce = t.length; p.r = o; r.writeHead(cod, { ...cab, 'content-type': 'application/json' }); r.end(t); }); });
  await new Promise(r => srv.listen(0, r)); s.url = `http://localhost:${srv.address().port}`; s.fim = () => srv.close(); return s;
};
