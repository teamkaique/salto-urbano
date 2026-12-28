/* Habilidades: melhorias compradas com moedas. Cada nível muda um número que a física, a luta ou a pontuação lê.
   Quem não comprou nada joga exatamente como antes: todos os valores começam neutros. */
window.Habilidades = function () {
  const pc = v => `${Math.round(v * 100)}%`, s1 = v => String(v).replace('.', ',') + ' s';
  const LISTA = [
    { id: 'folego', g: 'Corrida', n: 'Fôlego de atleta', p: [80, 160, 280], v: [.02, .04, .06], d: v => `Corre ${pc(v)} mais rápido.` },
    { id: 'duplo', g: 'Corrida', n: 'Segundo impulso', p: [300], v: [1], d: () => 'Um pulo extra no ar, uma vez por salto. Aperte {pular} de novo.' },
    { id: 'maos', g: 'Corrida', n: 'Mãos de ferro', p: [90, 180], v: [.25, .5], d: v => `Sobe e anda pelas bordas ${pc(v)} mais rápido.` },
    { id: 'pouso', g: 'Corrida', n: 'Pouso firme', p: [80, 160], v: [1, 2], d: v => v > 1 ? 'Aguenta quedas bem mais altas sem tropeçar nem perder embalo.' : 'Aguenta quedas mais altas sem tropeçar.' },
    { id: 'colete', g: 'Corrida', n: 'Colete', p: [200, 350], v: [1, 2], d: v => v > 1 ? 'Sobrevive a duas armadilhas por fase.' : 'Sobrevive a uma armadilha por fase.' },
    { id: 'reflexo', g: 'Corrida', n: 'Tempo lento', p: [150, 250, 400], v: [2, 3, 4], d: v => `{lento} deixa tudo em câmera lenta por ${s1(v)}. Recarrega em 20 s.` },
    { id: 'punho', g: 'Luta', n: 'Punho pesado', p: [100, 180, 300], v: [.15, .3, .45], d: v => `Seus golpes tiram ${pc(v)} mais.` },
    { id: 'casca', g: 'Luta', n: 'Casca grossa', p: [100, 180, 300], v: [.12, .24, .36], d: v => `Você perde ${pc(v)} menos vida por golpe.` },
    { id: 'cura', g: 'Luta', n: 'Recuperação', p: [80, 160], v: [1, 2], d: v => v > 1 ? 'A vida começa a voltar em 2 s e enche o dobro mais rápido.' : 'A vida começa a voltar em 3 s e enche mais rápido.' },
    { id: 'ima', g: 'Moedas', n: 'Ímã de moedas', p: [60, 120, 200], v: [1.7, 2.6, 3.6], d: v => `Puxa moedas a até ${String(v).replace('.', ',')} m.` },
    { id: 'bolso', g: 'Moedas', n: 'Bolso fundo', p: [120, 220, 350], v: [.1, .2, .3], d: v => `Ganha ${pc(v)} mais moedas no fim da fase.` },
  ];
  const de = id => LISTA.find(h => h.id === id), nivel = (save, id) => Math.min(de(id) ? de(id).p.length : 0, (save.hab || {})[id] || 0);
  /* valores em uso: o que está desligado conta como não comprado */
  function valores(save) { const o = {}; for (const h of LISTA) { const n = nivel(save, h.id); o[h.id] = n && !save.habOff[h.id] ? h.v[n - 1] : 0; } return o; }
  /* devolve o motivo da recusa, ou null quando comprou */
  function comprar(save, id) { const h = de(id), n = nivel(save, id); if (!h || n >= h.p.length) return 'Já está no nível máximo.'; const f = h.p[n] - save.grana; if (f > 0) return `Faltam ${f} moedas para ${h.n}.`; save.grana -= h.p[n]; save.hab[id] = n + 1; delete save.habOff[id]; return null; }
  return { LISTA, de, nivel, valores, comprar };
};
