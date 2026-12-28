# Salto Urbano 5.1: relatório técnico

23 de dezembro de 2026. Todos os números abaixo foram medidos nesta entrega, em um computador sem placa de vídeo. Nada foi testado em celular, controle físico, Safari ou Firefox.

## 1. Auditoria da versão 4

| Módulo | Responsabilidade | Problema encontrado | Causa | O que foi feito |
|---|---|---|---|---|
| fisica.js | Movimento, colisão, estados | Altura do salto mudava sozinha | O salto escolhia o arco pelo terreno (mudança da versão 4) | Removido. O mesmo comando dá sempre a mesma altura |
| fisica.js | | Corpo travava em quinas e cantos | Colisor quadrado, e só um contato lembrado por passo | Planta redonda, deslize em quinas e um contato por eixo |
| fisica.js | | Vault disparava correndo quase paralelo à mureta | Ângulo mínimo baixo demais | Exige direção clara; o modo sem assistência exige mais |
| fisica.js | | Quem passava da borda não tinha segunda chance | Só havia tolerância de 0,12 s | Salto de recuperação: segura a quina que ficou para trás |
| jogo.js | Regras, telas, comandos, câmera | Câmera misturada às regras | Tudo em um arquivo | Câmera, controles e progresso viraram módulos |
| jogo.js | | Teclas fixas e nenhum suporte a controle | Não existia | controles.js |
| jogo.js | | Progresso lido sem conferir | JSON usado direto | salvar.js: valida, migra e guarda cópia |
| jogo.js | | Materiais das armadilhas ficavam na memória ao trocar de fase | Só a geometria era descartada | Descarte dos materiais próprios da fase |
| jogo.js | | Tela preta se o navegador tomasse a placa de vídeo | Evento não tratado | Pausa, avisa e se recupera |
| fases.js | Mapas | Moedas desenhadas uma a uma | Um objeto por moeda | InstancedMesh |
| efeitos.js | Efeitos de imagem | Sempre ligados | Sem perfil gráfico | Desligados no perfil Baixo |
| index.html | Telas | Biblioteca 3D e fontes vinham de fora | CDN | Arquivos locais em lib/ |

O projeto não tinha um camera.js; ele foi criado a partir do código que estava em jogo.js.

## 2. O que já existia e foi mantido

Passo fixo de 1/120 s com interpolação, máquina de estados com tabela de passagens permitidas, captura de movimento com transição por inércia, cinemática inversa de pés e mãos, vaults, Wall Run, Wall Climb, Wall Jump, Tic Tac, Cat Leap, agarrar borda, deslize, rolamento, barras, tirolesas, armadilhas, drone, história, loja, ranking, música em camadas, sons de passo por superfície, vento e chuva.

## 3. Melhorias

**Movimento.** Sprint, andar e corrida analógica; curvas um pouco mais rápidas; quina arredondada; passos menores quando o corpo vai rápido, para não atravessar nada fino; ombro que desvia de postes; ajuda ao encostar em obstáculos, que pode ser desligada em Ajustes; salto de recuperação; Lazy Vault na aproximação diagonal ou lenta.

**Ordem das manobras no chão.** 1) deslize pedido, 2) vault se há obstáculo na direção do comando, 3) Wall Climb se o salto foi pedido colado em muro alto, 4) salto, 5) ajuda ao encostar.

**Animação.** Troca de alvo das mãos sem salto brusco, soltura gradual da mão, inclinação no sprint e na decolagem.

**Câmera.** Módulo próprio, olhar que desce na direção do pouso, ajustes de sensibilidade, distância, campo de visão, acompanhamento, inversão e tremor.

**Mapas.** As nove fases mantiveram o que tinham e ganharam trechos próprios. Cada uma tem agora rota principal, alternativas, atalho secreto e rota de velocidade (argola dourada, +5 s).

| Fase | Trechos novos | Rota de velocidade |
|---|---|---|
| 1 Primeiro salto | Andaime de 3 patamares, passarela coberta | Varal expresso |
| 2 Dutos e molas | 4 tubulações, andar interno com túnel | Linha de vapor |
| 3 Andaimes | Andaime de 4 patamares, andar interno | Correia da obra |
| 4 Guindastes | Pilhas de contêiner, duas lanças ligadas por barra | Esteira do cais |
| 5 Corrida contra o sol | Passarela longa, andar interno | Faixa expressa |
| 6 Becos da noite | Fachada com sacadas, andar interno com lasers | Fio de néon |
| 7 Torre em obras | Andar com colunas, fachada de 3 sacadas, lanças | Guincho |
| 8 Chuva de néon | Escritório, passarela, fachada | Corredor de chuva |
| 9 Linha do horizonte | Tubos, andar com desvios, fachada, contêineres, lança | Última linha |

**Pontuação.** Seis linhas de manobra com nome. Vault, Wall Run, Wall Jump e pouso preciso em sequência somaram 2.731 pontos no teste, contra 500 das mesmas manobras soltas.

**Controles.** Gamepad com navegação nos menus, troca de comandos, botões de toque que mudam de nome conforme a manobra, tamanho e lado configuráveis.

**Gráficos.** Perfis Baixo, Médio, Alto e Automático, medidor de FPS com média e pior 1%, detalhes pequenos cortados a distância, materiais novos de tela de obra e contêiner.

**Infraestrutura.** Tudo local, funcionamento sem internet, instalação como aplicativo, tela de erro com botão de recarregar, progresso validado com cópia de segurança e código para levar a outro aparelho.

## 4. Testes executados

| Conjunto | Resultado |
|---|---|
| Física isolada (testes/fisica.test.js) | 27 de 27 |
| Navegador Chromium (testes/navegador.test.js) | 19 de 19 |
| Abrir sem internet (testes/offline.test.js) | passou |
| Estações do treino, com robô | 17 de 17 |
| Fases e rotas, com robô, nas três dificuldades | 186 de 186 |
| Checkpoints das nove fases | 75 de 75 |

O robô usa só os comandos do jogador, com armadilhas mortais. Ele mostra que os caminhos são possíveis, não que são divertidos nem que a dificuldade está boa: ele reage melhor do que uma pessoa.

**Medidas do personagem**

| Medida | Valor |
|---|---|
| Até 7,4 m/s | 0,44 s |
| Andar / corrida / sprint | 3,2 / 8,7 / 9,5 m/s |
| Parar da corrida | 0,34 s, 1,5 m |
| Curva de 90° | 0,23 s |
| Salto curto / médio / longo | 1,29 / 1,82 / 2,21 m de altura; 4,8 / 5,7 / 6,7 m de alcance |
| Variação entre 8 saltos iguais | menos de 1 cm |
| Posição após 4 s a 24, 30, 60, 75 e 144 FPS | a mesma |
| Escorregamento do pé no chão | 0,2 m/s andando, 0,7 correndo, 1,0 no sprint |

**Desempenho medido**, média de quatro pontos por fase no perfil automático:

| Fase | Desenhos por quadro, antes | Depois |
|---|---|---|
| 1 | 215 | 194 |
| 5 | 292 | 266 |
| 9 | 334 | 282 |

As fases cresceram e mesmo assim desenham menos. Abrir uma fase ficou mais lento: de 193 a 320 ms antes, de 306 a 444 ms agora.

## 5. Pendências e limites

1. **As metas de 60 e 30 FPS não foram verificadas.** Ligue "Mostrar FPS" em Ajustes e anote os números no seu aparelho.
2. Controle físico não testado: o gamepad foi simulado.
3. Safari, Firefox e celular real não testados.
4. O colisor é um cilindro de planta redonda que sobe degraus e quinas baixas, não uma cápsula completa com pontas esféricas.
5. O corte por distância esconde detalhes pequenos. Não há versões simplificadas de cada modelo (LOD completo).
6. Os mapas foram ampliados sobre a base existente, não refeitos do zero.
7. Reflexos usam só o céu; não há reflexo da cidade em vidro e poça.
8. Perto de paredes altas no fim dos becos (fases 6, 8 e 9) e de elevadores (fase 7), o corpo para. É o desenho da fase: o caminho é pelas paredes ou esperando o elevador.
9. O salto máximo de 2,2 m é maior que o humano. Os vãos das fases dependem dele.
10. Trocar o perfil gráfico muda o detalhe das texturas só na próxima abertura.
11. O ranking online só funciona dentro do Claude.

## 6. O que muda no progresso salvo

As fases cresceram, então recordes de tempo e pontos recomeçam. Os antigos ficam guardados no arquivo salvo, sem aparecer no jogo. Estrelas, fases liberadas, moedas, compras e rotas encontradas continuam. Desafios de amigos também foram zerados.

## 7. Cópia de segurança

backup-versao-4/salto-urbano-4-original.zip tem o projeto como estava antes desta versão.

## 8. Versão 5.1: movimento humano

Catorze gravações novas de atletas e atores (CMU Motion Capture e Microsoft Rocketbox) entraram em movimento.json: velocista, corrida em curva, viga, arrancada, pouso pesado, saída de posição baixa, mortal, balanço na barra, escada, cansaço e quatro gestos de quem espera. A gravação de escada está no arquivo e ainda não é usada.

| Medida | 5.0 | 5.1 |
|---|---|---|
| Escorregamento médio do pé andando | 0,2 m/s | 0 |
| Correndo | 0,7 m/s | 0 |
| No sprint | 1,0 m/s | 0,76, com mediana 0 |

Continuam calculados, sem gravação: deslize, subida na borda, corrida vertical, agarrar a borda, tirolesa (braços) e o meio dos vaults. Não encontrei gravação livre desses gestos com qualidade suficiente.

## 9. Versão 5.2: repertório de movimentos

movimento2.json traz 117 gravações novas (CMU e Rocketbox). Com as anteriores são 142 no projeto, 141 em uso; a de escada continua sem uso.

| Tipo | Novas | Quando aparece |
|---|---|---|
| Mortais e giros | 15 | botão de mortal no ar; parado, em curva ou correndo, o conjunto muda |
| Saltos correndo | 14 | a cada salto |
| Saltos parados | 9 | pulo parado ou andando |
| Jeitos de correr | 8 | trocam a cada 6 a 10 segundos de corrida |
| Jeitos de andar | 8 | a cada saída |
| Arrancadas, paradas, pousos | 4, 6, 4 | sair do lugar, parar, cair |
| Rolamentos, passos, saída do deslize | 2, 3, 2 | na manobra |
| Levantar do chão | 5 | ao voltar de uma queda ou morte; qualquer comando encerra |
| Gestos | 22 | parado por alguns segundos |
| Comemorações e lamentos | 12, 3 | fim de fase; a tela de resultado abre depois, ou com um toque |

O sorteio só repete depois de passar por todas as opções daquele tipo. O botão Movimentos, no menu, lista e mostra cada uma.

Testes: testes/uso.js joga sem desenhar e anota o que o jogo escolheu nos sorteios. As 117 gravações novas foram escolhidas; comemoração, lamento e levantar foram chamados direto nesse teste, e o caminho de uma queda e do fim do tempo foi conferido à parte. A física não mudou. Em velocidade alta as pernas usam sempre a mesma corrida, e o que varia é tronco e braços: trocar as pernas fazia o pé escorregar. Não foi testado em celular de verdade.

## 10. Versão 9.0

Esta versão junta duas linhas de trabalho que partiram da 5.2: a 8.0, feita em outra conversa (aventura no Hotel Maré Alta, luta, paredes que quebram e motor gráfico novo), e a que vinha sendo feita aqui (corrida de atletismo, fantasma, desafio do dia, conquistas, replay e fase 10). Nada da 8.0 foi retirado. Nos gráficos, o motor da 8.0 ficou como base e recebeu as pessoas da cidade e a moeda nova.

### Corrida e barreira

A corrida anterior foi comparada com medidas publicadas de velocistas. O joelho de apoio dobrava até 65 graus (no atleta, cerca de 30 a 40) e o braço nunca passava para a frente do corpo. As novas passadas seguem ângulos de coxa, joelho, tornozelo e tronco desses estudos, com o pé preso ao chão por cinemática inversa.

| Movimento | Origem |
|---|---|
| Corrida de meio-fundo, velocista, 100 m, econômica, joelho alto | calculadas a partir de medidas publicadas |
| Passagem de barreira, salto de barreirista, distância pedalado, distância suspenso, triplo | calculados por quadros-chave, com a técnica do atletismo |
| Deslize | recalculado, com a perna dobrada por baixo |
| Tirolesa | gravação de uma pessoa balançando pendurada (CMU 01_14) |
| Corrida na parede | pernas da nova corrida, corpo inclinado e mão na parede |
| Subida na borda | ficou como estava: testei uma gravação e o pé atravessava a parede |

Não usei o conjunto AthleticsPose, que tem velocistas e barreiristas gravados, porque a licença dele proíbe uso comercial e isso amarraria o jogo.

### Novidades de jogo

Fantasma da melhor corrida, desafio do dia, 14 conquistas com 4 roupas exclusivas, replay com câmera de cinema, fase 10 com perseguição ao Saulo, até 150 pessoas nas calçadas, sacadas e telhados (60 no celular) e o botão "Medir e ajustar ao meu aparelho" em Ajustes.

### Testes desta versão

| Teste | Resultado |
|---|---|
| Física (testes/fisica.test.js) | 28 de 28 |
| Navegador, telas, salvamento, perfis (testes/navegador.test.js) | 19 de 19 |
| Modos novos: rival, fantasma, replay, desafio, conquistas (testes/modos.test.js) | 15 de 15 |
| Abre sem internet depois da primeira visita | passou |
| Robô: rotas principais e alternativas das 10 fases, nas 3 dificuldades | 198 de 198 |
| Aventura: 40 segundos de comandos variados e uma luta com dois guardas | sem erro; não foi jogada até o fim |
| Escorregamento médio do pé na corrida | 0 a 0,03 m/s |
| No sprint | 0,05 a 0,27 m/s (na 5.2, até 1,2) |

### Limites

1. Continua sem teste em celular de verdade. O botão de medir existe para isso: ele roda os três perfis no aparelho e escolhe.
2. A cena ficou de 6 a 9% mais pesada que na 8.0, por causa das pessoas (fase 5, perfil Alto: de 381 para 410 mil triângulos).
3. O rival segue um percurso gravado. Ele muda de ritmo conforme a distância, mas não reage a obstáculos nem ao jogador.
4. O fantasma fica guardado só no aparelho. Se o navegador limpar os dados, ele some.
5. O replay mostra o corpo e as plataformas; moedas já pegas e placas que caíram não voltam. Na aventura não há replay nem fantasma.

## 11. Versão 9.1: do joelho para baixo

Pedido: a forma de dobrar, correr e deslizar estava errada do joelho para baixo.

### O que estava errado

| Defeito | Medida antes | Agora |
|---|---|---|
| Joelho dobrando para trás no deslize e no ar | até 64 graus ao contrário | nunca (mínimo de 1 grau para o lado certo) |
| Joelho dobrado além do possível | até 169 graus nas fases, 178 no deslize | máximo de 152 |
| Tornozelo girando além do que um pé alcança | 53 pés com quadros assim nas gravações | corrigidos, com trava no jogo |
| Pé preso em 90 graus com a perna no ar | tornozelo 19 graus para cima no meio do balanço | solto depois do impulso, armado antes de pisar |
| Perna em forma de cano | cerca de 50 pontos entre joelho e tornozelo | cerca de 760, com joelho, panturrilha, punho, meia e calcanhar |
| Pés abertos para fora | cerca de 19 graus | cerca de 8 graus |

Nas mesmas quatro fases (8.331 quadros), a versão 9.0 tinha 153 casos de joelho ou tornozelo impossível. A 9.1 não tem nenhum, nem nas dez fases completas (21.128 quadros).

### O que mudou

1. As pernas das quatro pessoas foram reconstruídas do meio da coxa para baixo. Cada joelho ganhou um osso que gira metade da dobra, para não virar mangueira. Dois personagens nem tinham o calcanhar do tênis: a calça larga escondia o buraco.
2. O deslize foi refeito: perna da frente quase esticada, com o pé para cima; a outra dobrada por baixo, com o joelho para fora; quadril encostado no chão.
3. O tornozelo das passadas e dos saltos de atletismo foi recalculado.
4. 164 gravações tiveram joelho, tornozelo ou dedos corrigidos. Uma delas, que arrastava os pés, ficou com o tronco original e as pernas do trote.
5. O jogo tem uma trava de anatomia que vale para qualquer movimento, inclusive nas emendas entre um e outro.
6. No chão, a sola assenta plana.
7. O percurso do rival da fase 10 foi regravado com o corpo novo.

A física, as fases e os controles não mudaram; por isso o teste do robô (198 rotas) é o mesmo da 9.0 e não foi repetido.

### Testes

Física 28 de 28, navegador 19 de 19, modos 15 de 15, abre sem internet, anatomia da perna sem nenhum caso (testes/joelho.test.js), pé no chão com 0 a 0,01 m/s de escorregamento médio.

### Limites

1. Continua sem teste em celular de verdade.
2. A cena ficou mais pesada: no perfil Baixo da fase 5, de 225 para 248 mil triângulos; no Alto, de 410 para 423 mil.
3. As calças de todos agora são justas, de corrida. A calça larga original não existe mais.

## 12. Versão 10: a queda da torre, TV no telhado e pernas mais fortes

Pedido: pousar com as pernas mais abertas ou rolar mais vezes, mais músculo nas pernas, pessoas mais bem feitas nos prédios, repórter e cinegrafista, helicóptero acompanhando a corrida e um prédio desabando na direção do corredor.

### O que mudou

1. **Pouso.** Correndo, o pé da frente chega antes, com a passada aberta. Parado, a pessoa pousa com os pés afastados e os joelhos dobrados.
2. **Rolamento.** Em queda média ou salto comprido, com espaço livre à frente, a pessoa rola sozinha e não perde velocidade. Deslizar na hora do pouso continua valendo como rolamento perfeito.
3. **Pernas.** Coxa e panturrilha dos quatro personagens foram engrossadas e esculpidas: os dois gêmeos com o sulco no meio, os vastos, o reto da coxa e os posteriores. A emenda perto do quadril não faz mais degrau quando a coxa dobra.
4. **Joelho como dobradiça.** No ajuste do pé ao chão e aos obstáculos, a canela não torce mais para o lado.
5. **Pessoas nos prédios.** O público agora são 12 pessoas modeladas (Microsoft Rocketbox), com roupas de cores variadas. Elas esperam, filmam com o celular, acenam, batem palma e correm quando a torre cai.
6. **Equipes de TV.** Repórter com microfone, cinegrafista com câmera no ombro e alguém sendo entrevistado, em telhados ao lado do percurso, com luz e malas. Na chegada há outra equipe.
7. **Helicóptero da TV Orla.** Acompanha todas as corridas, desvia dos prédios e mira a câmera em quem corre. À noite acende o farol. Durante a queda ele se afasta.
8. **Fase 11, A queda da torre.** Aberta para todos, com botão no menu. Quando a pessoa passa de um certo ponto, as cargas explodem, a torre de 84 metros tomba para a frente, bate no prédio do meio, parte em três e esmaga os vizinhos. A poeira vem de encontro ao corredor e o percurso continua por cima da fachada caída e por dentro da torre deitada. Tem três rotas alternativas.
9. **Replay da queda.** No fim da fase, a queda aparece primeiro, vista do alto.
10. **Conquista nova:** Por cima da poeira.

A queda segue o relógio da corrida. Se a pessoa vier mais rápido que o normal, a torre cai mais depressa, para o caminho sempre estar pronto quando ela chega.

### Testes desta versão

| Teste | Resultado |
|---|---|
| Física (testes/fisica.test.js) | 28 de 28 |
| Navegador, telas, salvamento, perfis (testes/navegador.test.js) | 19 de 19 |
| Rival, fantasma, replay, desafio, conquistas (testes/modos.test.js) | 15 de 15 |
| Queda da torre (testes/queda.test.js, novo) | 16 de 16 |
| Abre sem internet depois da primeira visita | passou |
| Robô: rotas principais e alternativas das 11 fases, nas 3 dificuldades | 210 de 210; em 4 delas ele precisou de uma segunda tentativa |
| Anatomia da perna nas 11 fases (testes/joelho.test.js) | nenhum caso em 27.378 quadros; dobra máxima de 153 graus |
| Escorregamento médio do pé na corrida | 0 a 0,02 m/s |
| Aventura: comandos variados por alguns segundos | sem erro; não foi jogada até o fim |

O teste do joelho passou a medir a dobra máxima pela posição das juntas. Antes ele usava só o giro dos ossos, que se confundia quando a canela torcia.

### Peso

No começo da fase 5, perfil Baixo: 240 mil triângulos (248 na 9.1). Médio: 325 (313). Alto: 413 (423). A fase 11 fica entre 153 mil no celular com perfil Baixo e 409 mil no perfil Alto. O pacote ficou 1,6 MB maior por causa das pessoas novas.

### Limites

1. Continua sem teste em celular de verdade. O momento mais pesado é a nuvem de poeira, por alguns segundos.
2. A torre sempre cai do mesmo jeito. É uma cena calculada, não uma simulação livre: atirar ou bater no prédio não muda a queda.
3. No perfil Baixo a poeira é mais simples e o céu continua aparecendo.
4. A fase 11 não entra no ranking online nem no desafio do dia. O placar local e o código de desafio funcionam.
5. As pessoas nos telhados não têm colisão e não falam.

## 13. Versão 11: um desastre em cada mapa e movimento para todos os lados

Pedido: corrigir o fim da fase 11, onde o prédio está caído; um desastre no estilo Levolution em cada mapa; correr e escalar melhor para os lados, no estilo omnimovement.

### O defeito do fim da fase 11

O último pedaço da torre tinha 13,8 metros de piso que existia para a física e não era desenhado. O corredor pisava no ar, e quem olhava via um vão. O trecho saiu e no lugar entrou uma tirolesa mais longa, de 34 metros, da torre caída até o primeiro telhado inteiro. As pontas quebradas da fachada, com 1,9 metro sem desenho, ganharam laje visível. Um teste novo (testes/chao.test.js) confere as 11 fases atrás desse mesmo defeito.

### Os desastres

| Fase | O que acontece | O que muda no caminho |
|---|---|---|
| 1 | A chaminé da fábrica tomba | vira ponte entre dois telhados |
| 2 | Explosões em cadeia | os telhados desabam atrás; parar é ser alcançado |
| 3 | Andaimes caem em dominó | o último fica atravessado no vão e vira passagem |
| 4 | O guindaste desaba | a lança vira rampa |
| 5 | Um avião em chamas cai na frente | o corredor se fere e termina mancando; o caminho passa por dentro da fuselagem |
| 6 | O metrô elevado descarrila | um vagão atravessado vira ponte |
| 7 | O prédio em obras desaba andar por andar | as lajes viram degraus |
| 8 | Um raio atinge a antena da rádio | apagão no bairro; o letreiro caído vira piso |
| 9 | Terremoto | o telhado racha ao meio e um prédio encosta no outro |
| 10 | O helicóptero de fuga do Saulo bate na caixa d'água | a cauda fica atravessada e se passa por baixo |
| 11 | A queda da torre, da versão 10 | fim corrigido |

Ferido, o corredor perde 30% da velocidade, pula e desliza menos, leva a mão às costelas e poupa a perna direita. A fase seguinte começa com ele inteiro.

Na fase 2, o desabamento vem entre 13 e 20 metros atrás de quem corre bem. Quem para é alcançado em 2,6 segundos.

O relógio de cada cena acelera quando a pessoa chega mais rápido. O tempo limite das fases subiu, porque elas ficaram mais longas. Cada desastre entra no replay do fim da fase.

### Movimento para todos os lados

1. Correr de lado, na diagonal ou de costas com o peito voltado para a frente. As pernas seguem a direção real.
2. Deslizar em qualquer direção.
3. Mergulho em qualquer direção, com o botão de mortal no chão. Termina em rolamento e passa por vãos de 1,05 metro.
4. Corte para o lado em menos de um terço de segundo, sem parar.
5. Pendurado: anda pela borda até 2,7 m/s, dá salto lateral, passa para a borda vizinha e dobra a quina.
6. Da subida na parede dá para sair correndo de lado, e da corrida na parede dá para subir.
7. Três estações novas no treino: correr e deslizar de lado, mergulho, andar pela borda.

### Defeitos desta versão achados e corrigidos antes da entrega

1. Pendurado depois de dobrar uma quina, ou com um prédio alto ao lado, o corpo podia ficar parado enquanto o comando estivesse apertado. Acontecia em cerca de 1 a cada mil tentativas. Agora ele sobe.
2. A câmera colava nas costas depois de passar por baixo de um duto ou viga. Agora ela passa por cima.
3. O helicóptero caído era simples demais e parecia flutuar. Foi remodelado.

### Testes desta versão

| Teste | Resultado |
|---|---|
| Física (testes/fisica.test.js) | 39 de 39 |
| Navegador, telas, salvamento, perfis (testes/navegador.test.js) | 19 de 19 |
| Rival, fantasma, replay, desafio, conquistas (testes/modos.test.js) | 16 de 16 |
| Queda da torre (testes/queda.test.js) | 16 de 16 |
| Desastres (testes/desastres.test.js, novo) | 15 de 15; o caminho fica pronto pelo menos 2 metros antes de o corredor chegar |
| Movimento para os lados (testes/lados.test.js, novo) | 3 de 3; 70 segundos de comandos aleatórios sem erro |
| Todo chão pisável é desenhado (testes/chao.test.js, novo) | 3.913 de 3.913 pontos |
| Lugares onde o corpo trava pendurado (testes/travamentos.js) | nenhum nas 11 fases |
| Abre sem internet depois da primeira visita | passou |
| Robô: rotas principais e alternativas das 11 fases, nas 3 dificuldades | 210 de 210; em 9 delas ele precisou de uma segunda tentativa |
| Anatomia da perna nas 11 fases (testes/joelho.test.js) | nenhum caso em 30.960 quadros; dobra máxima de 153 graus |

Depois da rodada de 210 rotas, a correção do corpo parado na borda mexeu na física. As 70 rotas da dificuldade normal foram repetidas com ela: 70 de 70, todas de primeira. Fácil e difícil não foram repetidas depois dessa correção.

### Limites

1. Continua sem teste em celular de verdade. Aqui também não dá para ouvir os sons novos, só conferir que tocam sem erro.
2. Cada desastre acontece sempre do mesmo jeito. São cenas calculadas, não uma simulação livre.
3. Os desastres não têm como ser desligados.
4. No perfil Baixo há menos fumaça e fogo.
5. Os percursos mudaram, então tempos, placares, desafios de amigos e fantasmas antigos saem da comparação. Estrelas, fases abertas, rotas, moedas, conquistas e ajustes ficam. Os tempos antigos continuam guardados no arquivo de progresso.

## 14. Versão 12: a luta vira a fase 12, habilidades e otimização

### Fase 12

O Hotel Maré Alta, que era uma aventura à parte, entrou na lista como fase 12, com pontos, estrelas, recorde, história e conquista próprios. Fica aberta desde o começo, como já era. Quem já tinha vencido o hotel continua com ele vencido. Ao cair o mestre de obras, o salão perde as colunas uma a uma. O menu perdeu o botão separado e ganhou um só, que leva à próxima fase.

### Habilidades

São 11, com 27 níveis, pagas com moedas. Cada uma pode ser desligada sem perder a compra.

| Habilidade | Efeito por nível | Preço em moedas |
|---|---|---|
| Fôlego de atleta | corre 2, 4 ou 6% mais | 80, 160, 280 |
| Segundo impulso | um pulo extra no ar por salto | 300 |
| Mãos de ferro | sobe e anda na borda 25 ou 50% mais rápido | 90, 180 |
| Pouso firme | aguenta quedas mais altas | 80, 160 |
| Colete | sobrevive a 1 ou 2 armadilhas por fase | 200, 350 |
| Tempo lento | câmera lenta por 2, 3 ou 4 s, recarga de 20 s | 150, 250, 400 |
| Punho pesado | golpes 15, 30 ou 45% mais fortes | 100, 180, 300 |
| Casca grossa | perde 12, 24 ou 36% menos vida | 100, 180, 300 |
| Recuperação | a vida volta mais cedo e mais rápido | 80, 160 |
| Ímã de moedas | puxa moedas a 1,7, 2,6 ou 3,6 m | 60, 120, 200 |
| Bolso fundo | 10, 20 ou 30% mais moedas por fase | 120, 220, 350 |

Sem comprar nada, a física é a mesma da versão 11.

### Otimização

Média de chamadas de desenho por quadro, em 17 pontos das fases 1, 5 e 9:

| Perfil | Versão 11 | Versão 12 | Diferença |
|---|---|---|---|
| Baixo | 214 | 167 | -22% |
| Médio | 340 | 241 | -29% |
| Alto | 532 | 380 | -29% |

1. Peças de cor lisa saem num material só, e a cidade é montada em trechos maiores.
2. Luzes apagadas ou fora de alcance deixaram de ser calculadas em cada ponto da tela.
3. Tudo o que a fase usa é preparado antes de começar. Antes, de 7 a 12 momentos por fase preparavam algo novo no meio da corrida (medido nas fases 1, 2 e 5). Agora, nenhum (fases 1, 2, 5, 6, 10 e 11).
4. No celular: suavização de bordas mais barata e 60 quadros firmes em telas de 120 Hz.
5. No Automático, se nem a resolução menor resolver, o jogo passa ao desenho do perfil Baixo.

Quadros por segundo não foram medidos: aqui não há placa de vídeo nem celular.

### Testes

| Teste | Resultado |
|---|---|
| Física | 39 de 39 |
| Navegador | 19 de 19 |
| Modos | 16 de 16 |
| Queda da torre | 16 de 16 |
| Desastres | 15 de 15 |
| Movimento para os lados | 3 de 3 |
| Habilidades e fase 12 (testes/habilidades.test.js, novo) | 25 de 25 |
| Chão visível | 3.913 de 3.913 |
| Sem internet | passou |
| Robô no normal, com fôlego, segundo impulso, mãos e pouso no máximo | 70 de 70 rotas |

O segundo impulso ganhou uma animação nova depois da rodada do robô. O robô não foi repetido no fácil e no difícil nesta versão.

### Limites

1. Sem teste em celular de verdade.
2. As fases 11 e 12 não têm ranking online.
3. Recordes feitos com habilidades entram no mesmo ranking dos feitos sem elas.

## 15. Versão 13: fase Ascensão, acessórios, painel e menu novos, 60 quadros no Alto

### Fase 13: Ascensão Urbana

Uma corrida só, em linha, no mesmo formato das outras fases. Começa na calçada de uma avenida e termina no heliponto do arranha-céu mais alto, 215 m acima. São 1,6 km de percurso, sem carregar nada no meio. A maior fase anterior tem 80 s de corrida do robô; esta tem cerca de 175 s.

O caminho passa por avenida, viaduto, bairro velho, fábricas, canteiro das torres, centro de vidro e Torre Mirante. Os prédios em volta crescem junto com o caminho, e a torre aparece ao fundo desde a largada.

| Onde | Altura | Destruição | O que muda |
|---|---|---|---|
| Avenida | 0 m | O viaduto cai | a pista partida vira a subida da rua para o alto |
| Viaduto | 10 m | O resto do viaduto cai atrás | quem para, cai junto |
| Bairro velho | 29 m | A fachada do sobrado cai | vira ponte com janelas abertas; sobe-se pelos andares à mostra |
| Fábricas | 60 m | A caixa-d'água estoura | uma onda persegue por cinco telhados |
| Canteiro das torres | 98 m | O prédio em obras afunda | o piso inclina e vira ladeira, por dentro das colunas |
| Centro de vidro | 128 m | O arranha-céu tomba | corre-se 60 m pela fachada de vidro, com dois vãos |
| Torre Mirante | 190 m | A antena quebra na base | cai e vira a última ladeira |
| Coroa da torre | 205 m | O topo cede | os terraços desabam atrás até o heliponto |

Mais dois prédios implodem ao lado do caminho. Na rua há peças novas: barracas de feira, carros parados, ônibus, carreta para deslizar por baixo e cruzamentos com trânsito, que atropela. As armadilhas e os obstáculos das outras fases aparecem a partir dos telhados. Há seis rotas alternativas e um capítulo novo da história. No difícil, são 10 vidas em vez de 5, porque a fase é longa.

O replay da chegada mostra as três maiores destruições. A primeira montagem desta versão tinha uma cidade aberta no lugar desta fase. Ela saiu do jogo.

### Arquitetura: onde cada sistema entrou

Antes de mexer, a versão 12 foi copiada e lida arquivo por arquivo. Nada foi trocado por um segundo sistema.

| O que já existia | Onde | Como o novo se liga |
|---|---|---|
| Montagem das fases | `fases.js` | a Ascensão usa as mesmas peças; as novas ficam em `ascensao.js` |
| Desastres | `espetaculo.js` | o mesmo motor agora aceita várias cenas na mesma corrida |
| Saldo de moedas | `salvar.js`, campo `grana` | a loja de acessórios usa o mesmo saldo |
| Habilidades | `habilidades.js`, campo `hab` | intocadas; acessórios têm arquivo e campos próprios (`ac`, `eqp`) |
| Física | `fisica.js` | lê os números do item em `W.eq`; sem nada equipado, tudo vale zero |
| Corpo e poses | `corredor.js` | quatro poses novas: jetpack, planar com asa, planar com paraquedas e gancho |

Arquivos novos: `ascensao.js` (a fase), `acessorios.js` (preços e níveis) e `equipamentos.js` (peças em 3D).

### Acessórios

Dez itens, três níveis cada, 12.050 moedas ao todo. Quatro espaços: costas, mãos, corpo e bolso, um item em cada.

| Item | Espaço | Raridade | Preço por nível | O que faz, do nível 1 ao 3 |
|---|---|---|---|---|
| Ímã de moedas | bolso | comum | 120, 200, 320 | puxa moedas a 4, 6 ou 8,5 m |
| Detector de moedas | bolso | comum | 100, 180, 280 | marca moedas a 16, 26 ou 40 m, sem coletar |
| Botas de impulso | corpo | raro | 180, 300, 450 | saltos mais altos, de 12 a 35% |
| Luvas magnéticas | mãos | raro | 180, 300, 450 | mais tempo na parede de metal ou vidro, 40, 80 ou 130% |
| Paraquedas | costas | raro | 160, 260, 380 | desce a 6,6, 5,4 ou 4,3 m por segundo |
| Escudo | corpo | épico | 240, 380, 560 | segura 1, 1 ou 2 impactos; recarga de 60, 38 ou 28 s |
| Relógio de foco | bolso | épico | 260, 400, 600 | tempo lento por 2,5, 3,5 ou 5 s |
| Gancho | mãos | épico | 320, 480, 700 | alcança argolas a 17, 23 ou 30 m |
| Asa-delta | costas | lendário | 450, 650, 900 | perde 2,9, 2,3 ou 1,75 m de altura por segundo |
| Jetpack | costas | lendário | 500, 750, 1000 | 0,75, 1,05 ou 1,45 s de empuxo |

Os dez funcionam nas fases de corrida, inclusive na Ascensão. No hotel (fase 12), o item das costas e o gancho ficam guardados, porque o teto é baixo.

### 60 quadros no Alto

1. O jogo mede o ritmo e ajusta a resolução interna aos poucos para segurar 60. Se nem no mínimo der, corta sombra e reflexo, um degrau por vez. O degrau achado fica guardado no aparelho.
2. Reflexos, sombra de contato e bordas ficaram mais baratos. No mesmo tamanho de imagem, o desenho de um quadro caiu 13% na fase 9 e 16% na fase 2.
3. A Ascensão custa quase o mesmo que a fase 9: em média 342 chamadas de desenho por quadro no Alto, contra 325. Destruições longe do corredor não são desenhadas.
4. Tudo é preparado antes de começar: na Ascensão inteira, nada novo foi preparado no meio da corrida.

As medidas foram feitas sem placa de vídeo. Elas comparam uma versão com a outra, mas não dizem quantos quadros por segundo um celular faz.

### Defeitos corrigidos no caminho

1. Encostar na lateral de uma escada em zigue-zague, com o lance de cima sobre a cabeça, podia jogar o corpo para a outra ponta. Agora ele sai de lado aos poucos.
2. Um piso de elevador que descia sobre a cabeça fazia o corpo aparecer em cima dele. Agora ele é empurrado para o lado.
3. Agarrar o topo de uma mureta baixa fazia as pernas entrarem no chão. Agora ele sobe direto.
4. Em cantos apertados a câmera colava nas costas do corredor. O corpo agora some enquanto não há espaço.
5. O escudo fazia o corpo piscar até sumir.
6. A dica do vapor tinha sido trocada pela do jetpack.

### Testes

| Teste | Resultado |
|---|---|
| Física | 39 de 39 |
| Acessórios, só física (novo) | 45 de 45 |
| Acessórios no jogo: loja, gravação, painel, cada item em uso (novo) | 18 de 18 |
| Ascensão: do chão ao topo numa corrida só e 1.104 corridas ao acaso (novo) | 5 de 5 |
| Ascensão no jogo: destruições, mortes, volta, chegada e replay (novo) | 12 de 12 |
| Navegador | 19 de 19 |
| Modos | 16 de 16 |
| Queda da torre | 16 de 16 |
| Desastres das outras fases | 15 de 15 |
| Habilidades e fase 12 | 25 de 25 |
| Movimento para os lados | 3 de 3 |
| Chão visível, com a fase nova | 5.114 de 5.114 |
| Sem internet | passou |
| Robô nas doze fases de corrida, no fácil e no normal | 154 de 154 rotas |
| Robô no difícil: todas as rotas das fases 1, 2, 3, 6, 7 e 13 e o caminho principal das outras | 47 de 47; as outras 30 rotas alternativas não foram repetidas depois da mudança na física |

### Limites

1. Sem teste em celular de verdade. Para ver os quadros por segundo, ligue "Mostrar FPS" em Ajustes.
2. No Alto, em aparelho mais fraco, a imagem fica um pouco menos nítida quando a cena pesa. É assim que os 60 quadros são mantidos.
3. A Ascensão não tem ranking online, como as fases 11 e 12.
4. Logo depois de cada queda, a poeira cobre o caminho por um a dois segundos, como nos desastres das outras fases.

## Fases 14 e 15 e o salvamento (25 de dezembro de 2026)

Medido em computador sem placa de vídeo. Nada aqui foi testado em celular.

**Fase 14, Colapso Total** (`colapso.js`): 980 m de percurso e 260 m de descida, em um caminho só e sem carregamento. São 7 ladeiras de deslize (336 m), 28 peças que caem no caminho ou ao lado, 26 blocos de prédio que desabam atrás de quem corre e 3 rotas alternativas. A frente do desabamento anda a 4,6, 5,9 ou 6 m/s no plano, conforme a dificuldade, e mais rápido nas ladeiras.

**Fase 15, Último Metrô** (`metro.js`): 1.172 m, três linhas, 20 trens de frente. A posição de cada trem depende só de onde a pessoa está, então o encontro é sempre no mesmo ponto. O guarda repete a corrida gravada da pessoa com atraso.

| Teste | Resultado |
|---|---|
| Robô na fase 14, caminho principal, três dificuldades | completa em 78 a 82 s |
| Robô nas 3 rotas alternativas da fase 14, três dificuldades | 9 de 9 |
| Busca de caminho na fase 15 sem nenhum tropeço | existe nas três dificuldades, com 31, 35 e 38 comandos |
| As duas fases jogadas inteiras no navegador (`missoes.test.js`) | 11 de 11 |
| Chão visível nas fases 14 e 15 | 927 de 927 pontos |
| Fechar e reabrir, retomar de cada checkpoint (`fechar.test.js`) | 12 de 12 |

**Limites conhecidos:** os quadros por segundo não foram medidos em aparelho real; o peso desenhado fica perto do da fase 13.

## Junção da corrida com amigo com as fases 14 e 15 (25 de dezembro de 2026)

As duas partes nasceram da mesma base (commit 07cbbdd) e foram unidas pelo git. Houve conflito em `index.html`, `jogo.js` e `sw.js`: nos dois primeiros ficaram os dois lados, e o último foi gerado de novo.

As fases 14 e 15 entram na corrida com amigo. O desabamento, os trens e o guarda são de cada jogador, porque dependem de onde ele está; o mapa é o mesmo nos dois aparelhos. No `colapso.js`, um sorteio que só acontecia na qualidade alta passou a acontecer sempre, para o ritmo dos elevadores e das vigas também ser igual.

| Teste depois da junção | Resultado |
|---|---|
| Bateria antiga e nova (`npm test`) | sem falhas |
| Corrida com amigo em conexão boa e ruim | 33 de 33 |
| Falhas de conexão, mapas iguais e fases novas com dois jogadores | 31 de 31 |
| Corrida com amigo no arquivo único | 16 de 16 |
| Robô em todas as fases de corrida e rotas (`npm run rotas`), três dificuldades | 246 de 246 |
| Atualizar da versão do site para esta | moedas, fases vencidas e acessórios continuam |

**Não testado aqui:** dois celulares de verdade, e o Supabase de verdade depois da junção (o `rede.js` não mudou).

## Convite sem código, lista de amigos e gasto do Supabase (25 de dezembro de 2026)

**Convite:** "Convidar amigo" cria a sala e abre o compartilhar com o link. Quem recebe toca em "Entrar na corrida", com ou sem nome. O código virou reserva.

**Amigos** (`turma.js`): lista guardada no aparelho, sem conta e sem tabela. A amizade se faz por link ou dentro da sala, com os dois tocando. "Chamar" mostra o convite no menu do amigo.

**Gasto, contado como o Supabase conta** (uma mensagem por envio e uma por entrega), na fase 1:

| Momento | Antes | Agora |
|---|---|---|
| Dono sozinho na sala, 30 s | 15 mensagens | 1 |
| Dois parados na sala, 30 s | 450 mensagens | 20 |
| Corrida inteira, 38 s | 564 mensagens, 321 KB | 235 mensagens, 63 KB |
| Placar aberto, 30 s | 64 mensagens, 41 KB | 20 mensagens, 3 KB |
| Menu parado, com amigos na lista, 60 s | não existia | 0 |

Quem não aparece na tela do outro manda só a posição, e ela chega até uns 2 s depois. Quem aparece manda o corpo inteiro duas vezes por segundo, com 0,6 s de atraso (antes, 0,4 s). A ordem e a distância comparam os dois no mesmo instante da corrida, então o atraso não muda quem está na frente.

| Teste | Resultado |
|---|---|
| Conexão boa e ruim, falhas, mapas e fases novas | sem falhas |
| Lista de amigos com quatro aparelhos (`turma`) | 26 de 26 |
| Ultrapassagem: o corpo aparece antes de passar (`passagem`) | 4 de 4 |
| Versão antiga contra nova | os dois são avisados para recarregar |
| Testes de navegador do jogo (`npm run navegador`) | sem falhas |
| Arquivo único: corrida, lista, ultrapassagem e gasto | 49 de 49 |

Corrigido junto: o relógio da corrida aparecia atrás dos menus.

**Não testado:** celulares de verdade; a lista de amigos no Supabase de verdade; o compartilhar do Android e do iPhone, que aqui foi imitado. A física não mudou, por isso o robô das rotas não foi repetido.

## Versão 15: gráficos, movimento e a fase 16, Submundo (25 de dezembro de 2026)

### Diagnóstico antes de mexer

| Área | Problema encontrado |
|---|---|
| Materiais | Texturas pintadas ponto a ponto em 512, sem relevo nem aspereza próprios; asfalto, tijolo e concreto se pareciam |
| Luz | Sombra de borda igual perto e longe; exposição fixa; reflexo de um ponto só, no infinito |
| Arquitetura | Seis fachadas para a cidade toda; telhados vizinhos quase vazios |
| Corredores | Imagens reduzidas para 1024, com pele, cabelo e tecido no mesmo material |
| Movimento | Pé que escorregava até 2,9 m/s nas trocas de direção, sola até 6,9 cm abaixo do piso, trancos de até 57 rad/s nas juntas |
| Noite | Defeito antigo: a lista de lâmpadas das fases era apagada ao montar as ruas, e nenhum poste iluminava de verdade |

### Gráficos

- **Materiais com foto e relevo** (`texturas.js`, `testes/gera-texturas.py`): dez materiais, cada um com cor, direção da luz, aspereza e sombra dos vãos.
- **Sombra** larga longe do objeto e firme no pé; **reflexo** que respeita a posição das paredes; poças e água com reflexo do que está na tela; luz que volta colorida das superfícies nos níveis Alto e Ultra.
- **Olho que se adapta** ao claro e ao escuro, borrão de movimento só no cenário, foco de câmera nas cenas de vitória e replay.
- **Fachadas:** cinco tipos novos (onze no total), ruas com calçada e remendo, telhados com caixas, dutos e antenas.
- **Corredores** com as imagens originais em 2048 (1024 no celular), pele, cabelo e tecido separados.
- **Vapor** rasgado pelo ruído no lugar do cone, em todas as fases.
- **Nível Ultra** em Ajustes. No celular as imagens ficam em tamanho menor.

### Movimento

A captura de movimento continua sendo a base. Por cima dela entrou uma camada de física: mola no quadril ao pousar, embalo dos braços e do tronco, passo de ajuste quando o corpo gira parado, sola que acompanha o terreno, mão que procura a parede e um limite de aceleração em cada junta.

| Medida (`node movimento.js`) | Antes | Agora |
|---|---|---|
| Escorregão do pé na corrida | 0,26 m/s | 0,06 m/s |
| Escorregão ao parar e voltar a andar | 1,62 m/s | 0,34 m/s |
| Escorregão na meia-volta | 2,09 m/s | 0,62 m/s |
| Escorregão correndo de lado e de costas | 2,94 m/s | 1,1 m/s |
| Pé abaixo do piso, pior caso | 6,9 cm | 0,5 cm |
| Tranco na pior junta | 57 rad/s | 16 rad/s |
| Pico no pouso parado | 74 g | 43 g |

### Fase 16: Submundo (`submundo.js`)

Cerca de 800 m, de 36 m abaixo da rua até a avenida, num mapa único: Profundezas, Galerias, Poço de manutenção, Inundação e Superfície. Seis rotas alternativas, 143 moedas, 18 checkpoints.

- **Gás tóxico:** conta o fôlego pela altura da cabeça. O verde enche o túnel; o amarelo flutua e passa-se por baixo deslizando.
- **Fogo:** óleo no chão (pular), cano rompido que solta chama no peito (deslizar ou esperar), bueiro com labareda e um bolsão de gás que explode atrás de quem corre. O fogo ilumina as paredes e a água.
- **Inundação:** a comporta incha e cede quando a pessoa passa; a onda ocupa o túnel, apaga as lâmpadas e persegue até a rua.
- **Luz:** embaixo o céu não ilumina nada. Quem ilumina são as lâmpadas, e as mais próximas clareiam parede e água com brilho no molhado.
- Integrada a menu, história, ranking, conquista, salvamento, equipamentos e corrida com amigo. Quem para na corrida com amigo também é alcançado pela própria água.

Os 14 mapas de corrida antigos foram comparados com a versão anterior nas três dificuldades: caixas, moedas, armadilhas e tamanho idênticos.

### Testes desta versão

| Teste | Resultado |
|---|---|
| Física, acessórios e solidez da Ascensão | 39, 45 e 5, sem falhas |
| Navegador: telas, salvamento, modos, queda, desastres, habilidades, lados, chão visível, joelho, equipamentos, Ascensão, missões, fechar e reabrir, offline | sem falhas (dois testes esperavam 15 fases e passaram a esperar 16) |
| Fase 16 no navegador (`submundo.test.js`) | 18 de 18, na pasta e no arquivo único |
| Robô na fase 16: caminho principal e 6 rotas, nas três dificuldades | 21 de 21 |
| Robô nas fases antigas, dificuldade normal | 82 de 82 caminhos |
| Corrida com amigo: mapas iguais, conexão boa, falhas, lista, gasto e passagem | sem falhas |
| Corrida com amigo nas fases 14, 15 e 16 | 21 de 21 |
| Corrida com amigo em rede muito ruim (300 ms, 10% de perda) | instável: nas três rodadas, uma passou inteira e duas tiveram 1 falha em 17. A versão anterior também falhou 1 vez em 2 rodadas |
| Mapa da fase 16 em Baixo, Médio, Alto e Ultra, celular e computador | idêntico |
| Arquivo único e instalação como aplicativo | sem falhas |

### Peso

Tempo de um quadro num computador sem placa de vídeo, em ms. Serve para comparar versões, não para prever quadros por segundo.

| Qualidade | Fase 1 | Fase 7 | Fase 13 | Fase 16 |
|---|---|---|---|---|
| Baixo, antes → agora | 281 → 287 | 381 → 320 | 169 → 155 | 230 |
| Médio | 446 → 422 | 513 → 555 | 307 → 243 | 346 |
| Alto | 929 → 1075 | 1216 → 1134 | 640 → 843 | 829 |
| Ultra | 1169 | 1353 | 975 | 883 |

O `index.html` único passou de 12,8 MB para 18,6 MB, por causa das texturas.

### Limites

- Nada foi medido em celular ou placa de vídeo de verdade. Se o Alto pesar no aparelho, o jogo baixa a resolução sozinho no modo automático.
- A luz indireta é aproximada: vem da cidade fotografada em volta e da cor das superfícies na tela, não de traçado de raios.
- As armadilhas da fase 16 foram vencidas pelo robô e por corridas gravadas. A dificuldade para uma pessoa ainda precisa de teste com o dedo na tela.
- O robô das fases antigas foi repetido só no normal; nas três dificuldades os mapas são idênticos aos anteriores.

## Corrida com amigo: todas as fases e sala que não se desfaz (25 de dezembro de 2026)

| Antes | Agora |
|---|---|
| Fase escolhida só antes de convidar | Os dois trocam fase e dificuldade na sala, a qualquer momento |
| Depois da corrida, só revanche na mesma fase | Revanche, próxima fase ou escolher outra fase, sem novo convite |
| No meio da corrida, só sair | Recomeçar os dois ou trocar de fase; o outro recebe o pedido e pode recusar |
| 14 fases | 16 fases, com a 10 (Saulo) e a 12 (luta) |
| Só quem criou a sala começava | Qualquer um dos dois começa |
| Habilidades e acessórios sempre desligados | Desligados de início; uma opção na sala liga os de cada um |
| Personagem só na loja | Personagem e roupa que a pessoa já tem, trocados na sala |
| Amigo saiu: sala perdida | Quem criou volta para a sala, e o convite continua valendo |

**Como funciona.** Cada campo da sala tem a sua conta de mudanças, e vale a mais nova: os dois podem mexer ao mesmo tempo em coisas diferentes. Revanche e próxima fase só largam quando os dois escolhem a mesma coisa. O resultado de quem volta antes para a sala fica guardado no aparelho do outro, que ainda vê o placar por 4 segundos.

**Fases 10 e 12.** São corridas: o tempo decide. O Saulo, os guardas e o que quebra no hotel são de cada jogador; o amigo aparece na tela, mas não luta com os seus guardas.

O progresso de quem corre (moedas, estrelas, fases abertas) continua sem mudar. A versão da sala subiu: um aparelho com a versão antiga recebe o aviso para recarregar.

| Teste | Resultado |
|---|---|
| Sala: trocas pelos dois lados, pedidos, próxima fase, fases 10 e 12, entrar de novo (`sala`) | 25 de 25 |
| Fases 10, 14, 15 e 16 corridas inteiras a dois (`novas`) | 28 de 28 |
| As 16 fases, nas três dificuldades, iguais no computador e no celular (`fases`) | 3 de 3 |
| Conexão boa, falhas, lista de amigos, ultrapassagem e gasto | 16, 14, 26, 4 e 3, sem falhas |
| Rede muito ruim (`ruim`) | 16 de 17: o amigo aparece parado por instantes. É a mesma instabilidade das versões anteriores |
| Jogo sozinho: navegador, modos, habilidades, equipamentos, missões, Submundo, Ascensão, fechar e reabrir, offline | sem falhas |

**Não testado:** celulares de verdade e a fase 12 lutada por duas pessoas até o fim (no teste, a vitória foi acionada pelo próprio jogo de testes).
