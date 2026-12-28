/* Acessórios: equipamentos comprados com moedas, evoluídos por nível e colocados em quatro espaços do corpo.
   É uma categoria separada das habilidades: tem lista, compra e gravação próprias (save.ac e save.eqp) e só divide com elas o saldo de moedas.
   Cada espaço leva um item por vez, então a combinação é uma escolha. Sem nada equipado, todos os valores são neutros e o jogo é o de antes. */
window.Acessorios = function () {
  const n1 = v => String(v).replace('.', ','), pc = v => Math.round(v * 100) + '%';
  const ESPACOS = [['costas', 'Costas', 'jetpack, paraquedas ou asa-delta'], ['maos', 'Mãos', 'gancho ou luvas magnéticas'], ['corpo', 'Corpo', 'botas ou escudo'], ['bolso', 'Bolso', 'ímã, detector ou relógio']];
  const RARO = { comum: 'Comum', raro: 'Raro', epico: 'Épico', lendario: 'Lendário' };
  /* p = preço de cada nível; v = o que o nível entrega; d = o que muda para quem joga; u = como usar */
  const LISTA = [
    { id: 'ima', n: 'Ímã de moedas', e: 'bolso', r: 'comum', p: [120, 200, 320], v: [{ raio: 4 }, { raio: 6 }, { raio: 8.5 }], d: v => `Atrai moedas a até ${n1(v.raio)} m. Elas voam até você.`, u: 'Funciona sozinho.' },
    { id: 'detector', n: 'Detector de moedas', e: 'bolso', r: 'comum', p: [100, 180, 280], v: [{ raio: 16 }, { raio: 26 }, { raio: 40 }], d: v => `Marca moedas escondidas a até ${v.raio} m, mesmo atrás de paredes. Não pega por você.`, u: 'Siga a seta e o bipe.' },
    { id: 'botas', n: 'Botas de impulso', e: 'corpo', r: 'raro', p: [180, 300, 450], v: [{ salto: .06 }, { salto: .11 }, { salto: .16 }], d: v => `Saltos ${pc((1 + v.salto) ** 2 - 1)} mais altos.`, u: 'Funciona sozinho.' },
    { id: 'luvas', n: 'Luvas magnéticas', e: 'maos', r: 'raro', p: [180, 300, 450], v: [{ ader: .4 }, { ader: .8 }, { ader: 1.3 }], d: v => `Em metal e vidro, corre e sobe pela parede por ${pc(v.ader)} mais tempo e escorrega devagar.`, u: 'Funciona sozinho em metal e vidro.' },
    { id: 'paraquedas', n: 'Paraquedas', e: 'costas', r: 'raro', p: [160, 260, 380], v: [{ desce: 6.6 }, { desce: 5.4 }, { desce: 4.3 }], d: v => `Desce a ${n1(v.desce)} m por segundo, com direção. Pouso macio de qualquer altura.`, u: '{equipamento} abre e fecha durante a queda.' },
    { id: 'escudo', n: 'Escudo', e: 'corpo', r: 'epico', p: [240, 380, 560], v: [{ cargas: 1, volta: 60 }, { cargas: 1, volta: 38 }, { cargas: 2, volta: 28 }], d: v => `Segura ${v.cargas > 1 ? 'dois impactos' : 'um impacto'}: armadilha, golpe, drone ou queda dura. Recarrega em ${v.volta} s.`, u: 'Funciona sozinho.' },
    { id: 'relogio', n: 'Relógio de foco', e: 'bolso', r: 'epico', p: [260, 400, 600], v: [{ dura: 2.5, volta: 16 }, { dura: 3.5, volta: 14 }, { dura: 5, volta: 11 }], d: v => `Tudo fica lento por ${n1(v.dura)} s. Recarrega em ${v.volta} s.`, u: '{lento} liga.' },
    { id: 'gancho', n: 'Gancho', e: 'maos', r: 'epico', p: [320, 480, 700], v: [{ alcance: 17 }, { alcance: 23 }, { alcance: 30 }], d: v => `Puxa você até argolas de aço a até ${v.alcance} m.`, u: '{gancho} com a argola acesa; {pular} solta.' },
    { id: 'asa', n: 'Asa-delta', e: 'costas', r: 'lendario', p: [450, 650, 900], v: [{ desce: 2.9 }, { desce: 2.3 }, { desce: 1.75 }], d: v => `Plana para a frente perdendo só ${n1(v.desce)} m de altura por segundo.`, u: '{equipamento} abre no ar. Para a frente mergulha, para trás segura.' },
    { id: 'jato', n: 'Jetpack', e: 'costas', r: 'lendario', p: [500, 750, 1000], v: [{ dura: .75, volta: 3 }, { dura: 1.05, volta: 2.6 }, { dura: 1.45, volta: 2.2 }], d: v => `${n1(v.dura)} s de empuxo para cima ou para a frente. No chão, enche em ${n1(v.volta)} s.`, u: 'Segure {equipamento}. Com o direcional, empurra para a frente.' },
  ];
  const de = id => LISTA.find(a => a.id === id), nivel = (save, id) => { const a = de(id); return a ? Math.min(a.p.length, (save.ac || {})[id] || 0) : 0; };
  const equipado = (save, id) => { const a = de(id); return !!a && nivel(save, id) > 0 && (save.eqp || {})[a.e] === id; };
  const noEspaco = (save, e) => { const id = (save.eqp || {})[e]; return id && equipado(save, id) ? id : null; };
  /* o que está valendo agora: cada item equipado com os números do nível dele; o resto é null */
  function valores(save) { const o = {}; for (const a of LISTA) o[a.id] = equipado(save, a.id) ? a.v[nivel(save, a.id) - 1] : null; return o; }
  /* devolvem o motivo da recusa, ou null quando deu certo. Comprar não equipa por cima do que a pessoa já escolheu: só ocupa espaço vazio */
  function comprar(save, id) { const a = de(id); if (!a) return 'Esse acessório não existe.'; const n = nivel(save, id); if (n >= a.p.length) return 'Já está no nível máximo.'; const f = a.p[n] - save.grana; if (f > 0) return `Faltam ${f} moedas para ${a.n}.`; save.grana -= a.p[n]; save.ac[id] = n + 1; if (!n && !noEspaco(save, a.e)) save.eqp[a.e] = id; return null; }
  function equipar(save, id) { const a = de(id); if (!a || !nivel(save, id)) return 'Compre este acessório primeiro.'; if (save.eqp[a.e] === id) delete save.eqp[a.e]; else save.eqp[a.e] = id; return null; }
  return { LISTA, ESPACOS, RARO, de, nivel, equipado, noEspaco, valores, comprar, equipar };
};
