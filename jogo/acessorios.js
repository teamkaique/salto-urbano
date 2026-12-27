/* Acessórios: equipamentos comprados com moedas, evoluídos por nível e colocados em seis espaços.
   É uma categoria separada das habilidades: tem lista, compra e gravação próprias (save.ac e save.eqp) e só divide com elas o saldo de moedas.
   A bicicleta tem um espaço só dela: quem a compra não precisa abrir mão do jetpack nem das botas.
   Cada espaço leva um item por vez, então a combinação é uma escolha. Sem nada equipado, todos os valores são neutros e o jogo é o de antes. */
window.Acessorios = function () {
  const n1 = v => String(v).replace('.', ','), pc = v => Math.round(v * 100) + '%';
  const ESPACOS = [['costas', 'Costas', 'jetpack, paraquedas ou asa-delta'], ['maos', 'Mãos', 'gancho ou luvas magnéticas'], ['corpo', 'Corpo', 'botas ou escudo'], ['bolso', 'Bolso', 'ímã, detector ou relógio'], ['veiculo', 'Veículo', 'bicicleta ou moto'], ['pes', 'Pés e rodas', 'kit de amortecimento']];
  const RARO = { comum: 'Comum', raro: 'Raro', epico: 'Épico', lendario: 'Lendário' };
  /* p = preço de cada nível; v = o que o nível entrega; d = o que muda para quem joga; u = como usar */
  const LISTA = [
    { id: 'ima', n: 'Ímã de moedas', e: 'bolso', r: 'comum', p: [120, 200, 320], v: [{ raio: 4 }, { raio: 6 }, { raio: 8.5 }], d: v => `Atrai moedas a até ${n1(v.raio)} m. Elas voam até você.`, u: 'Funciona sozinho.' },
    { id: 'detector', n: 'Detector de moedas', e: 'bolso', r: 'comum', p: [100, 180, 280], v: [{ raio: 16 }, { raio: 26 }, { raio: 40 }], d: v => `Marca moedas escondidas a até ${v.raio} m, mesmo atrás de paredes. Não pega por você.`, u: 'Siga a seta e o bipe.' },
    { id: 'botas', n: 'Botas de impulso', e: 'corpo', r: 'raro', p: [180, 300, 450], v: [{ salto: .06 }, { salto: .11 }, { salto: .16 }], d: v => `Saltos ${pc((1 + v.salto) ** 2 - 1)} mais altos.`, u: 'Funciona sozinho.' },
    { id: 'amort', n: 'Kit de amortecimento', e: 'pes', r: 'raro', p: [180, 300, 460], v: [{ segura: 30, m: 13 }, { segura: 38, m: 20 }, { segura: 999, m: 0 }], d: v => `Bota com mola e suspensão reforçada: segura quedas ${v.m ? `de até ${v.m} m` : 'de qualquer altura'} sem perder velocidade.`, u: 'Funciona sozinho, a pé, de bicicleta e de moto.' },
    { id: 'luvas', n: 'Luvas magnéticas', e: 'maos', r: 'raro', p: [180, 300, 450], v: [{ ader: .4 }, { ader: .8 }, { ader: 1.3 }], d: v => `Em metal e vidro, corre e sobe pela parede por ${pc(v.ader)} mais tempo e escorrega devagar.`, u: 'Funciona sozinho em metal e vidro.' },
    { id: 'paraquedas', n: 'Paraquedas', e: 'costas', r: 'raro', p: [160, 260, 380], v: [{ desce: 6.6 }, { desce: 5.4 }, { desce: 4.3 }], d: v => `Desce a ${n1(v.desce)} m por segundo, com direção. Pouso macio de qualquer altura.`, u: '{equipamento} abre e fecha durante a queda.' },
    { id: 'escudo', n: 'Escudo', e: 'corpo', r: 'epico', p: [240, 380, 560], v: [{ cargas: 1, volta: 60 }, { cargas: 1, volta: 38 }, { cargas: 2, volta: 28 }], d: v => `Segura ${v.cargas > 1 ? 'dois impactos' : 'um impacto'}: armadilha, golpe, drone ou queda dura. Recarrega em ${v.volta} s.`, u: 'Funciona sozinho.' },
    { id: 'relogio', n: 'Relógio de foco', e: 'bolso', r: 'epico', p: [260, 400, 600], v: [{ dura: 2.5, volta: 16 }, { dura: 3.5, volta: 14 }, { dura: 5, volta: 11 }], d: v => `Tudo fica lento por ${n1(v.dura)} s. Recarrega em ${v.volta} s.`, u: '{lento} liga.' },
    { id: 'gancho', n: 'Gancho', e: 'maos', r: 'epico', p: [320, 480, 700], v: [{ alcance: 17 }, { alcance: 23 }, { alcance: 30 }], d: v => `Puxa você até argolas de aço a até ${v.alcance} m.`, u: '{gancho} com a argola acesa; {pular} solta.' },
    { id: 'bici', n: 'Bicicleta', e: 'veiculo', r: 'epico', p: [360, 540, 780], v: [{ vel: 11.4, pulo: .86 }, { vel: 12.8, pulo: .94 }, { vel: 14.2, pulo: 1.02 }], d: v => `Pedala a até ${Math.round(v.vel * 3.6)} km/h, contra 30 km/h correndo, e salta ${n1(((11.4 * v.pulo) ** 2 / 60).toFixed(1))} m de altura.`, u: '{bicicleta} monta e desce. {pular} salta, {deslizar} abaixa, comando para trás freia. Manobras: segurar {mortal} no chão empina; no ar, {mortal} gira (para a frente e para os lados também) e segurar {deslizar} estica o corpo. Elas enchem o turbo.' },
    { id: 'moto', n: 'Moto', e: 'veiculo', r: 'lendario', p: [600, 850, 1200], v: [{ vel: 18.2, pulo: 1 }, { vel: 20.2, pulo: 1.05 }, { vel: 22.2, pulo: 1.1 }], d: v => `Acelera a até ${Math.round(v.vel * 3.6)} km/h no plano e voa longe nas rampas. Só anda na Serra Abaixo: nas outras fases não há pista e ela fica guardada.`, u: '{moto} monta e desce. {pular} salta, {deslizar} abaixa, comando para trás freia. Manobras: segurar {mortal} no chão empina; no ar, {mortal} gira (para a frente e para os lados também) e segurar {deslizar} estica o corpo. Elas enchem o turbo.' },
    { id: 'asa', n: 'Asa-delta', e: 'costas', r: 'lendario', p: [450, 650, 900], v: [{ desce: 2.9 }, { desce: 2.3 }, { desce: 1.75 }], d: v => `Plana para a frente perdendo só ${n1(v.desce)} m de altura por segundo.`, u: '{equipamento} abre no ar. Para a frente mergulha, para trás segura.' },
    { id: 'jato', n: 'Jetpack', e: 'costas', r: 'lendario', p: [500, 750, 1000], v: [{ dura: .75, volta: 3 }, { dura: 1.05, volta: 2.6 }, { dura: 1.45, volta: 2.2 }], d: v => `${n1(v.dura)} s de empuxo para cima ou para a frente. No chão, enche em ${n1(v.volta)} s.`, u: 'Segure {equipamento}. Com o direcional, empurra para a frente.' },
  ];
  const de = id => LISTA.find(a => a.id === id), nivel = (save, id) => { const a = de(id); return a ? Math.min(a.p.length, (save.ac || {})[id] || 0) : 0; };
  const equipado = (save, id) => { const a = de(id); return !!a && nivel(save, id) > 0 && (save.eqp || {})[a.e] === id; };
  const noEspaco = (save, e) => { const id = (save.eqp || {})[e]; return id && equipado(save, id) ? id : null; };
  /* o que está valendo agora: cada item equipado com os números do nível dele; o resto é null */
  function valores(save) { const o = {}; for (const a of LISTA) o[a.id] = equipado(save, a.id) ? a.v[nivel(save, a.id) - 1] : null; return o; }
  /* ---------- fichas: cada rota achada pela primeira vez vale uma ficha, que abate até metade do preço de um item épico ou lendário ----------
     O saldo não é gravado: é o que já foi achado (save.fichas) menos o que já foi gasto (save.fxG). Assim a ficha não conta duas vezes, e as rotas achadas antes também valem.
     A lista diz a cor de cada rota; testes/fichas.test.js confere se ela bate com os mapas */
  const FICHA = { a: { n: 'azul', ns: 'azuis', p: 25 }, l: { n: 'laranja', ns: 'laranjas', p: 50 }, r: { n: 'roxa', ns: 'roxas', p: 75 } }, ROTA = {
    0: { a: 'Marquises|Topo da casinha', l: 'Varal expresso', r: 'Fundos do prédio|Sótão da pensão' },
    1: { a: 'Chaminés|Cumeeira|Respiradouros', l: 'Linha de vapor', r: 'Casa de caldeiras|Tubulação baixa' },
    2: { a: 'Estacas|Gaiola alta|Telhado do vizinho', l: 'Correia da obra', r: 'Laje escondida|Sob o andaime' },
    3: { a: 'Boias|Contêineres|Lança do guindaste', l: 'Esteira do cais', r: 'Doca baixa|Porão de carga' },
    4: { a: 'Cobertura de vidro|Linha de letreiros|Outdoor', l: 'Faixa expressa', r: 'Garagem secreta|Varandas' },
    5: { a: 'Casa das máquinas|Escada de incêndio|Marquise do bar', l: 'Fio de néon', r: 'Atrás do cinema|Cinema abandonado' },
    6: { a: 'Gruas gêmeas|Laje suspensa|Vigas soltas', l: 'Guincho', r: 'Andar esquecido|Fosso' },
    7: { a: 'Caixas de luz|Cobertura do hotel|Letreiros altos', l: 'Corredor de chuva', r: 'Estúdio de rádio|Marquise molhada' },
    8: { a: 'Antenas|Fio da navalha|Trilha do vento', l: 'Última linha', r: 'Escada do céu|Observatório' },
    9: { a: 'Atalho da grua|Varal', r: 'Beiral do hotel' },
    10: { a: 'Costela de aço|Marquise da praça', r: 'Escada dos bombeiros' },
    12: { a: 'Beiral espelhado|Cabo da grua|Chaminés gêmeas|Marquise da feira|Teto do ônibus', r: 'Sótão do alfaiate' },
    13: { a: 'Marquise do lobby|Tubulação externa', r: 'Cabo do elevador' },
    14: { a: 'Por cima do expresso|Teto da estação|Teto do vagão' },
    15: { a: 'Atalho da tubulação|Cano de manutenção|Duto de escape|Escada de emergência|Teto do ônibus', r: 'Passarela da margem' },
    16: { a: 'Beco de cima|Crista|Margem alta|Pilares do abismo', r: 'Fundo do cânion|Telhados da vila|Troncos gigantes' }
  };
  const COR = {}; for (const f in ROTA) for (const t in ROTA[f]) for (const n of ROTA[f][t].split('|')) COR[f + '/' + n] = t;
  const corFicha = (f, nome) => COR[f + '/' + nome] || null, zero = () => ({ a: 0, l: 0, r: 0 });
  function saldoF(save) { const s = zero(), g = save.fxG || {}; for (const f in save.fichas || {}) for (const n in save.fichas[f]) { const t = corFicha(f, n); if (t) s[t]++; } for (const t in s) s[t] = Math.max(0, s[t] - (g[t] || 0)); return s; }
  const aceitaF = id => { const a = de(id); return !!a && (a.r === 'epico' || a.r === 'lendario'); };
  /* quais fichas entram nesta compra e quanto elas abatem: das mais valiosas para as menores, sem passar da metade */
  function planoF(save, id) { const a = de(id), n = nivel(save, id), o = { ...zero(), v: 0 }; if (!aceitaF(id) || n >= a.p.length) return o; const s = saldoF(save); let q = Math.floor(a.p[n] / 2); for (const t of ['r', 'l', 'a']) { o[t] = Math.min(s[t], Math.floor(q / FICHA[t].p)); q -= o[t] * FICHA[t].p; o.v += o[t] * FICHA[t].p; } return o; }
  /* devolvem o motivo da recusa, ou null quando deu certo. Comprar não equipa por cima do que a pessoa já escolheu: só ocupa espaço vazio */
  function comprar(save, id, comFichas) { const a = de(id); if (!a) return 'Esse acessório não existe.'; const n = nivel(save, id); if (n >= a.p.length) return 'Já está no nível máximo.'; const d = comFichas ? planoF(save, id) : null, preco = a.p[n] - (d ? d.v : 0), f = preco - save.grana; if (f > 0) return `Faltam ${f} moedas para ${a.n}.`; save.grana -= preco; if (d && d.v) { const g = save.fxG = { ...zero(), ...save.fxG }; for (const t in FICHA) g[t] += d[t]; } save.ac[id] = n + 1; if (!n && !noEspaco(save, a.e)) save.eqp[a.e] = id; return null; }
  function equipar(save, id) { const a = de(id); if (!a || !nivel(save, id)) return 'Compre este acessório primeiro.'; if (save.eqp[a.e] === id) delete save.eqp[a.e]; else save.eqp[a.e] = id; return null; }
  return { LISTA, ESPACOS, RARO, de, nivel, equipado, noEspaco, valores, comprar, equipar, FICHA, ROTA, corFicha, saldoF, aceitaF, planoF };
};
