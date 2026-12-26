/* Turbo de quem está montado. Cada manobra pousada enche a barra; segurar TURBO gasta e empurra. Uma segunda barra, mais lenta, enche junto:
   completa, a próxima manobra solta o turbo livre, que por uns segundos empurra sem gastar. Cair esvazia parte das duas.
   O empurrão é o mesmo impulso das placas de aceleração (P.boostT), então física, câmera e som já sabem lidar com ele. */
window.Turbo = function (g) {
  const { P, som } = g, $ = id => document.getElementById(id), clamp = (x, a, b) => x < a ? a : x > b ? b : x, CHEIO = 3.4, LIVRE = 6; let v = 0, esp = 0, livre = 0, on = false, avisou = false, a1 = -1, a2 = -1, txt = '';
  const B = $('tbB'), E = $('tbE'), T = $('tbT');
  function hud() { const m = !!P.bici; if (hud.m !== m) { hud.m = m; document.body.classList.toggle('mont', m); } if (!m) return; const q = Math.round(v * 60), e = Math.round((livre > 0 ? livre / LIVRE : esp) * 60), t = livre > 0 ? 'TURBO LIVRE!' : esp >= 1 ? 'Manobra solta o turbo livre' : 'turbo';
    if (q !== a1) { a1 = q; B.style.transform = `scaleX(${q / 60})`; $('tTu').style.setProperty('--f', q / .6 + '%'); } if (e !== a2) { a2 = e; E.style.transform = `scaleX(${e / 60})`; } if (t !== txt) { txt = t; T.textContent = t; $('turbo').classList.toggle('livre', livre > 0); $('turbo').classList.toggle('pronto', esp >= 1 && livre <= 0); } }
  return {
    /* pontos: o que a manobra rendeu, já com o combo. Manobra melhor e combo maior enchem mais */
    manobra(pontos) { if (!P.bici) return; if (esp >= 1 && livre <= 0) { livre = LIVRE; esp = 0; v = 1; g.toast('Turbo livre!', `${LIVRE} segundos sem gastar`); som.perfeito(); return; }
      v = clamp(v + clamp(pontos / 1100, .07, .34), 0, 1); if (livre <= 0) { const antes = esp; esp = clamp(esp + clamp(pontos / 3200, .03, .16), 0, 1); if (antes < 1 && esp >= 1) som.combo(8); } if (!avisou) { avisou = true; g.toast('Turbo', g.touch ? 'segure TURBO para acelerar' : `segure ${g.tecla()} para acelerar`); } },
    evento(id) { if (id === 'desceu') hud(); if (id === 'tombo' || id === 'bateu' || id === 'tropeco') { v *= .5; esp *= .6; livre = 0; } },
    passo(dt, pede) { livre = Math.max(0, livre - dt); const quer = !!P.bici && (livre > 0 || pede && v > 0); if (quer) { P.boostT = Math.max(P.boostT, .09); if (livre <= 0) v = Math.max(0, v - dt / CHEIO); if (!on) som.sopro && som.sopro({ tipo: 'bandpass', q: .5, f: [[0, 420], [.18, 1500], [.6, 700]], g: [[.05, .16], [.6, .001]] }); } on = quer; hud(); },
    zera() { v = esp = livre = 0; on = false; a1 = a2 = -1; txt = ''; hud(); }, get v() { return v; }, get esp() { return esp; }, get livre() { return livre; }, set v(x) { v = x; }, set esp(x) { esp = x; }
  };
};
