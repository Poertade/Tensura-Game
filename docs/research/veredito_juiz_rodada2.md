# Veredito do Juiz (rigor 10x), rodada 2 do Artista: `assets/sketches/personagem_flat/`

Régua: `docs/research/criterios_juiz.md` v2. Esta nota **não é aprovação de arte**; só o usuário aprova. Medidas refeitas por scripts próprios em Python/PIL (`/tmp/claude-0/s/701469452486/scratchpad/painel_juiz2/*.py`, saída em `medidas_juiz.json`); `personagem_flat_check.mjs` foi rodado só para conferir alegações, não como prova. O gerador foi rodado (0,93 s, saída byte a byte idêntica, exit 0).

## Painel (scratchpad, fora do repositório)
- Painel completo (empilhado): `/tmp/claude-0/s/701469452486/scratchpad/painel_juiz2/painel_juiz2.png`
- Mesma altura (175 px), ref 1, ref 2 (Willow e Wendy), jogador atual, mercador, estalajadeira, viajante e as 6 variantes: `p_mesma_altura_1x.png`, `p_mesma_altura_3x.png` (vizinho mais próximo), `p_h2_refs_npcs.png`, `p_h2_player_variantes.png` (2x)
- Silhuetas pretas: `p_silhuetas.png`. Rostos S das 6 variantes 6x: `c_face_s.png`; olhos 20x: `c_eyes_*.png`
- Recortes 8x: `c8_hairtip.png` (ponta do cabelo), `c8_maos_barra.png` e `c8_maos.png` (mãos e barra, com a ref 1), `c8_pes.png` (meia e pés, com a ref 1), `c8_e_face.png`, `c8_e_barra.png` (vista E), `c8_npc_face.png`
- Tiles reais (`tile_forest_1`, `road_1`, `plaza_1`, `mud_1`, losango 128x84, pés no centro do losango), 6 variantes + jogador atual + mercador, S em 4 tiles e E/W em floresta e lama, 1x e 3x: `tile_s_1x.png`, `tile_s_3x.png`, `tile_e_*.png`, `tile_w_*.png`; recortes `t3_forest.png`, `t3_plaza.png`
- Limitação: a ref 2 tem 263x147 px (personagem ~55 px): serve para estilo (tinta irregular, rosto com personalidade), não para detalhe.

## Fatos medidos (script próprio)
| Medida | Valor | Observação |
|---|---|---|
| Cores RGB únicas opacas | **20 a 24** por PNG (rodada 1: 3906); 90% da área em 11 a 13 cores | jogador atual 597 (51 p/ 90%); mercador 3171 (1456); estalajadeira 2872; viajante 3009. Alegação do LEIA confirmada |
| Níveis de alpha / semitransparentes | 17 níveis, 620 a 762 px por PNG, **todos RGB da tinta `#14101c`**; halo mais claro que a tinta: **0** | confirmado |
| Contorno (corridas de tinta a partir da borda externa) | S: mediana 3 px, média 3,86 a 4,15 (**2,2 a 2,4% da altura**), p10 2, p90 5 a 7; E/W: média 4,1 a 4,3 (2,3 a 2,5%) | o LEIA diz 3,2 a 3,5 px (1,82 a 1,96%): minha medida é ~20% maior (ahoge e pontas do cabelo puxam a média); a **mediana** (3 px = 1,7%) bate com os NPCs (mediana 4 px de 226 = 1,8%). Por `arte.md` (1 a 2 px em 64x96, ou seja 2 a 4 px em 128x192) passa; pela v2 literal (1 a 1,5 px a 1x) falha |
| Altura opaca / âncora | 174 (S) e 175 (E/W); última linha opaca y=183 (S), 184 (E/W); centro dos pés x=64,0 (S), **65,5 (E), 63,5 (W)** | E fora de 64 ±1 em 0,5 px; E e W diferem 2 px entre si (pulo ao espelhar) |
| md5 | 18 distintos (6 variantes x S/E/W) | rodada 1 tinha duplicata; corrigido |
| Vista N | **não existe**; jogador atual tem S/E/N/W | v2 exige S, E, N, W |
| Largura do desenho | longo 101 px (58% da altura), bob 87 px; jogador atual 74 px | rodada 1: 89 px; **o cabelo longo ficou mais largo** |
| Cabeça (calota do cabelo ao último pixel de pele) | **1/4,70 (S)** e **1/5,00 (E/W)**; com ahoge e contorno do queixo 1/4,05 (S) | artista alega 1/4,89 e 1/5,06 (diferença <4%, aceita). Fora de 1/5,5 a 1/6,5 (v2); coerente com a ref 1 (~1/4,3). A cabeça muda de proporção entre S e E/W (queixo 49 vs 48, calota 13 vs 14) |
| Olhos (S) | branco+íris sem tinta: 7 a 8 px de largura x 7 a 10 de altura cada (com a tinta, 9 a 10 px); `rosa_bob_ebano` ("feliz"): **0 px** de olho (arco de tinta); pupila em cruz em **2 de 6**; E/W só um olho visível | atende >= 4 px (v2) e >= 6 px (Q40) em 5 de 6 |
| Faixas no cabelo (px por tom, S longo) | H1 base 597, **H2 sombra 1876**, H3 linha 793, HL realce **80 (1,3%)**, T1 917, T2 1325 | **base menor que a sombra** (razão H1/H2 = 0,32 no longo, 0,74 no bob); linhas escuras de 1 px = 13% dos pixels do cabelo; realces >= 2x2 px: 7 componentes (longo), 6 a 11 (bob) |
| Mechas na silhueta | cortes horizontais em y=70/90/110: 4, 3 e 2 mechas por lado no longo; bob 2, 1, 1; lobos de ponta por lado: 2 a 3 (as "10 pontas" do perfil contam serrilhado, prominência >= 3 px) | v2 pede >= 5 mechas distintas na silhueta: só o longo, no topo |
| Contraste WCAG, hair H1/H2 vs forest/mud | passa (>= 3,4), confirmado | mas só o cabelo |
| Contraste de TODO o desenho (pixels não-tinta, vs. luminância mediana do tile) | floresta/lama: **19 a 34% dos pixels abaixo de 2:1** (vestido `#5a4c88`/`#33294f`, saia sombra, meia); estrada: 23 a 55% abaixo de 2:1; **praça: 30 a 56% abaixo de 2:1 e 66 a 93% abaixo de 3:1** | tinta `#14101c` sobre floresta: ~1,4:1; roupa lilás sobre praça lilás: ilegível sem contorno |
| Cor da saia | S: `#7a6cb0` (violeta, 517 px); **E e W: `#b8afcf` (lilás claro, 631 px)** | a saia troca de cor ao girar |
| Sombra de contato | 170 px, 46x5 px, alpha máx 191, cor da tinta | jogador atual: 292 px, alpha 89; sobre floresta a sombra de tinta é invisível (1,4:1) |
| Gerador | 0,93 s, determinístico, Node puro, sem `playwright` | dependência da rodada 1 removida |

## O que da rodada 1 foi de fato corrigido e o que foi só maquiado
| # (rodada 1) | Falha | Estado | Evidência |
|---|---|---|---|
| 1 | Não chapado (3906 cores) | **Corrigida**, com custo | 20 a 24 cores. O custo é o serrilhado de 1 px em todas as curvas (aparência de pixel art) |
| 2 | Checker errado (queixo na boca) | **Corrigida** | queixo = pele; minha medição concorda com a do artista em <4% |
| 3 | Estilo diferente dos NPCs | **Parcial/maquiada** | contorno (mediana) e quantidade de cores batem em número; a aparência não (pixel serrilhado vs vetor liso; anime 1/4,7 vs NPC cabeçudo; 175 vs 226 px). Q41/Q43 sem decisão |
| 4 | Variante escura ilegível | **Maquiada** | o problema sumiu porque o cabelo escuro foi removido (`violeta_noite` é lavanda). O vestido e a saia escuros continuam abaixo de 2:1 em 19 a 34% do corpo, e a praça/estrada ficou pior (lilás sobre lilás) |
| 5 | Só S, 1 silhueta, duplicata | **Parcial** | E/W e 2 formas de cabelo entregues; falta N; 6 variantes = 2 silhuetas; 5 cores de cabelo, 3 peles |
| 6 | Cabelo em cortina | **Parcial/piorou na largura** | há 3 camadas, 7 realces duros, lobos nas pontas e mecha branca; mas a silhueta é uma bolha de 101 px que esconde braços e quadris (`p_silhuetas.png`), o tom base é minoria e as linhas de 1 px viram riscado |
| 7 | Rosto sem expressão | **Corrigida em grande parte** | 6 rostos distintos, boca simétrica de 4 px, olhar com direção, cruz em 2/6, sobrancelha em tinta. Foi o maior ganho |
| 8 | Corpo de palitos | **Parcial** | joelho e meia com faixa; mãos ainda "bolinha com 3 riscos de tinta"; pernas = 2 tubos; E/W: pernas fundidas |
| 9 | Pesponto/renda ruído | **Maquiada** | o pesponto foi removido, não resolvido; a barra virou uma "laje" listrada |
| 10 | teste_tiles fraco | **Corrigida** | 6 variantes, vizinho mais próximo, 4 tiles; mas só floresta e lama foram julgadas pelo artista, e na praça/estrada a roupa some |
| 11 | Paleta fora de `arte.md` | **Não corrigida** | cabelo, peles, roupa lilás, tinta `#14101c` (guia: `#14121c`) sem aprovação |
| 12 | Sem tinta irregular | **Parcial** | espessura varia (p10 2, p90 5 a 7), mas sem textura de tinta/papel |
| 13 | `playwright` não declarado | **Corrigida** | rasterizador próprio em Node |

## Notas por critério (pior variante e pior vista mandam)
Cada critério parte de 0, sobe com evidência e perde 0,5 por checagem binária falhada.

| # | Critério (peso) | Rodada 1 | **Nota** | Evidência (ganhos) | Checagens que falharam (-0,5 cada) |
|---|---|---|---|---|---|
| 1 | Linha (15%) | 4,0 | **5,0** | halo 0; tinta única; contorno de espessura variável (p10 2, p90 5 a 7), mediana 3 px ~ NPCs; sem linha dupla | contorno > 1,5 px a 1x (v2 literal); **serrilhado visível a 3x** em todas as curvas e pontas; junção em borrão: a tinta enche os vãos entre os lobos da ponta do cabelo e entre as pernas (`c8_hairtip.png`, `c8_pes.png`); contorno atravessando área que devia estar aberta (cunha preta de ~8 px entre a ponta do cabelo e a perna) |
| 2 | Cabelo (15%) | 3,5 | **4,5** | 3 camadas, franja legível, mecha branca, 6 a 11 realces duros >= 2 px, lobos irregulares nas pontas, tons T1/T2 | silhueta de bolha/"capacete" (101 px, 58% da altura); cobre braços e quadris como mancha (S longo); volume quase plano (as massas de trás são paralelas); realce = 1,3% do cabelo; tom base minoritário e riscado de 1 px (13%) lido como ruído; bob não é bob (chega aos quadris); só 2 silhuetas |
| 3 | Rosto (15%) | 4,5 | **6,0** | olho 7 a 8 px sem tinta (9 a 10 com tinta) com brilho 2x2; 6 hashes de rosto distintos; boca simétrica; olhar com direção; cruz em 2/6; sobrancelha em tinta; legível a 1x ampliado (`c_face_s.png`) | "feliz": olho = arco de tinta (sem pupila legível); cruz só em 2 de 6; brilho do olho assimétrico (esquerdo no canto superior, direito no lado esquerdo), parece vesgo em alguns; E/W mostra um olho |
| 4 | Proporção e silhueta (10%) | 4,0 | **4,0** | pés com forma e sapato com tira; 1/4,7 próximo da ref 1 | cabeça fora de 1/5,5 a 1/6,5 (v2; ver Q40); mão = bolinha com 3 riscos de tinta; 6 variantes com só 2 silhuetas confundíveis (silhueta preta = bolha sobre 2 palitos); sem leitura de peso (contraposto de 1 px); sem elemento de identidade da ref (chifres, cauda) |
| 5 | Cor, sombra e luz (15%) | 3,0 | **5,0** | 20 a 24 cores; sombra dura por máscara deslocada; luz de cima-esquerda coerente; 3 a 4 faixas no cabelo | paleta fora de `arte.md`; contraste insuficiente sobre floresta/lama (19 a 34% do corpo < 2:1) e sobre praça/estrada (até 93% < 3:1); saia muda de cor entre S e E/W; ruído de riscas de 1 px no cabelo |
| 6 | Roupa e textura (10%) | 5,5 | **5,5** | laço, X de cadarço, cruz dourada, punhos de renda, meia com faixa e brilho no joelho, plissado a 1x | barra = "laje" listrada sem babado em 2 camadas nem ilhós (ref 1); saia E/W é uma placa lilás; detalhes somem em E/W (só laço) |
| 7 | Integração à cena (10%) | 3,5 | **4,5** | halo 0; sombra de contato presente; escala igual ao jogador atual (175 vs 174 px) | estilo diferente dos NPCs aprovados (pixel serrilhado vs vetor liso) com justificativa que o próprio LEIA diz não resolver; sem tinta/papel irregular; roupa lilás some na praça; sombra de tinta invisível na floresta; 175 px vs 226 px do mercador sem decisão de escala |
| 8 | Viabilidade (10%) | 3,0 | **5,0** | roda sem GPU em 0,93 s e é determinístico; sem dependência nova (Node puro); licença: código próprio; paletas em `personagem_flat_paletas.json` | sem vista N; sem animação; personalização 6x8x14 não demonstrada (2 formas de cabelo, 5 cores, 3 peles, sem camadas tingíveis); custo por personagem não orçado (6x8x14x4 = 2688 PNGs sem contar quadros); as formas de cabelo/corpo estão em código (348 linhas), não em dados |

Média ponderada: 0,75 + 0,675 + 0,90 + 0,40 + 0,75 + 0,55 + 0,45 + 0,50 = **4,98**. Teto cruzado: min(4,98; pior nota 4,0 + 2,5 = 6,5) = **4,98 (nota final 5,0)**. Rodada 1: 3,85 (4,0). Ganho de +1,0.

## Veredito: REPROVADO (5,0)
A nota subiu 1 ponto, quase todo de cor chapada, rosto e viabilidade. Silhueta, cabelo e o estilo contra os NPCs continuam no patamar da rodada 1. Baseline do jogador atual (REPROVADO na mesma régua) ainda é mais coerente com o jogo e mais legível sobre todos os tiles.

## Checagens binárias que falharam (resumo)
- Linha: contorno > 1,5 px; serrilhado a 3x; borrão nas pontas e entre as pernas; tinta cobrindo vão aberto.
- Cabelo: silhueta de bolha; cobre braços/quadris; volume plano; realce de 1,3%; ruído de riscas; bob falso.
- Rosto: "feliz" sem pupila; cruz em 2 de 6; olhar assimétrico.
- Proporção: cabeça 1/4,7; mãos de bolinha; 2 silhuetas para 6 variantes; sem peso.
- Cor: paleta fora de `arte.md`; contraste < 2:1 em até 34% (floresta/lama) e até 56% (praça); saia com cor diferente em E/W; riscas de ruído.
- Roupa: barra "laje"; E/W sem detalhe.
- Integração: estilo != NPCs; sem tinta/papel; sem decisão de escala.
- Viabilidade: sem N, sem animação, 6x8x14 sem plano, formas em código.

## Falhas numeradas (da pior para a menos grave)
1. **Estilo pixel-art serrilhado contra NPCs de vetor liso** (`p_mesma_altura_3x.png`, `tile_s_3x.png`). Lado a lado são dois jogos. Também está longe das duas refs, que são lisas (tinta e cor chapada, sem degraus). Onde: `flat_lib.mjs` (redução 4x para 1x "por votação", lint "cor exata da paleta"). Como: renderizar a 4x e reduzir com média ponderada só nas bordas (ver "Q43" abaixo).
2. **Cabelo longo = bolha de 101 px que apaga o corpo** (`p_silhuetas.png`): 58% da altura de largura, braços e quadris invisíveis, 2 a 4 mechas por lado e todas paralelas. Piorou em largura frente à rodada 1 (89 px). Onde: `personagem_flat.mjs` (massas de trás de 14 a 21 px de largura). Como: largura <= 70 px, 3 a 5 mechas grandes por lado com vão visível, ondas com curvatura, deixar o tronco e a cintura visíveis.
3. **Estrutura de valor do cabelo invertida e riscada**: H1 (base) 597 px contra H2 (sombra) 1876 px; realce 80 px (1,3%); linhas de 1 px em H3 = 13% (parecem arranhões a 1x, `c_face_s.png`). Como: base >= 45% da área, sombra por forma dura só de um lado, realce >= 2 px com >= 4% da área, trocar as linhas de 1 px por separação de mechas de >= 2 px.
4. **Saia muda de cor ao girar**: S `#7a6cb0`, E e W `#b8afcf` (`variantes.png`, `c8_e_barra.png`). A saia E/W é uma placa lilás sem as 2 camadas da vista S. Onde: `personagem_flat_e.mjs`. Como: mesma paleta e mesma geometria de babado nas três vistas.
5. **Legibilidade nos tiles**: 19 a 34% do corpo abaixo de 2:1 em floresta/lama (vestido, saia sombra, meia, tinta ~1,4:1) e 30 a 56% abaixo de 2:1 na praça (66 a 93% abaixo de 3:1), onde lilás cobre lilás (`t3_plaza.png`). O artista só testou floresta/lama (e lá o cabelo claro "resolve" só o cabelo). Como: luz de borda de 1 px em tom claro no contorno interno do vestido e da saia, e vestido com L >= 0,1.
6. **Só 2 silhuetas para 6 variantes e sem identidade**: a silhueta preta do longo e a do bob são genéricas (sem chifres/cauda/orelhas da ref 1). Personalização 6x8x14 não demonstrada: 5 cores de cabelo, 3 peles, sem camadas tingíveis. Como: separar camadas (cabelo-trás, cabelo-frente, pele, olho, roupa) em dados e tingir em runtime; >= 3 formas de cabelo realmente diferentes (bob curto, longo, rabo ou coques).
7. **Corpo de dois tubos**: pernas paralelas e iguais (S), fundidas em um tubo (E/W); mãos de "bolinha com 3 riscos de tinta" (`c8_maos.png`); contraposto de 1 px; sem peso. Como: mãos com 3 dedos de >= 2 px com separação de cor (não de tinta), joelho/panturrilha com diferença de largura >= 2 px, perna de trás mais curta em E/W.
8. **Vista N inexistente e sem animação**; E e W ancoram em x=65,5 e 63,5 (S: 64): 2 px de pulo ao virar. A cabeça muda de proporção entre S e E/W (1/4,7 vs 1/5,0). Como: gerar N, fixar âncora x=64 +-0,5 nas quatro, mesma altura de cabeça.
9. **Rosto**: "feliz" tem 0 px de olho e os outros 4 têm brilho assimétrico (parece vesgo em `c_eyes_rosa_longo_palida.png`); cruz em 2 de 6; E/W mostram um olho de 2 px de fatia. Como: arcos felizes de >= 3 px de espessura de cor; cruz como opção de dados com a mesma geometria; olho distante com >= 4 px.
10. **Contorno**: média real 2,2 a 2,5% (alegado 1,82 a 1,96%), com cunhas de tinta de ~8 px entre a ponta do cabelo e as pernas e entre as pernas (`c8_pes.png`). Como: o contorno afina nas pontas (já afina no ahoge, mas não nas pontas de baixo) e nunca preenche vão de < 4 px.
11. **Barra e roupa**: a barra é uma laje listrada com renda de 1 px (`c8_maos_barra.png`), sem babado em 2 camadas e sem ilhós (ref 1). O pesponto foi removido em vez de resolvido. Como: 2 camadas de babado de >= 4 px com sombra dura de baixo.
12. **Cores fora de `arte.md`** (cabelo, peles, roupa lilás, tinta `#14101c`) e nenhuma entrada em `tasks/questions.md` com o delta de paleta (só Q42 trata do cabelo). Como: listar o delta e levar em lote.
13. **Escala e proporção sem decisão**: 175 px de altura contra 226 px do mercador; cabeça anime 1/4,7 contra NPCs cabeçudos (~1/3); sem registro. Como: registrar a decisão com o usuário (Q40/Q41) antes de polir.
14. Nit: sombra de contato de 170 px (46x5) é de tinta e some na floresta (1,4:1); o jogador atual tem 292 px. Nit: sem granulado/tinta de papel (ref 2).
15. Nit: as formas de cabelo e de corpo estão em código (`personagem_flat.mjs`, 348 linhas); CLAUDE.md pede conteúdo em dados. Nit: LEIA.md dá 1/4,89 e 1/5,06 de cabeça; as medidas por mim: 1/4,70 e 1/5,00 (dentro de 4%).

## Q42 / Q43: qual escolha dá a melhor nota
**Q43 (24 cores vs liso vs coerência com NPCs): a melhor nota é (b)/(c) combinadas: desenhar a 4x com preenchimento chapado (<= 24 cores-base), reduzir com antialias só na borda e manter o contorno em tinta.**
- (a) 24 cores com degraus (como na rodada 2): perde 0,5 em Linha (serrilhado a 3x) e 0,5 em Integração (estilo != NPCs) e fica longe das duas refs (ambas lisas). Teto: ~5 a 5,5 no conjunto.
- (b)/(c) antialias nas bordas: ganho estimado de +0,5 a +1,0 em Linha e +1,0 em Integração, sem perder "chapado" se a métrica passar a ser **90% da área em <= 30 cores** e **zero pixel semitransparente que não seja tinta** (o halo continua 0). Os NPCs aprovados têm 1456 a 1645 cores para 90% da área (textura), então "coerência" é suavidade de borda + contorno ~1,8%, não "mesmo número de cores".
- Correção do juiz: a regra "<= 24 cores" da rodada 1 era uma meta de chapado (passo de lint), não um critério v2; o critério v2 é "gradiente suave onde a ref é chapada / cor suja". Antialias de borda não viola isso. Pixel art coerente só vale se o usuário mandar refazer os NPCs (Q41 alternativa), o que está fora de escopo.

**Q42 (cabelo escuro): aceitar cabelo médio-claro/pastel nas 8 cores (a ref 1 também é rosa e branco) e resolver o resto com luz de borda, não com cabelo mais claro.** O problema medido não é o cabelo (H1/H2 >= 3,4:1), é o vestido, a saia e a meia (19 a 34% do corpo abaixo de 2:1 em floresta/lama) e a tinta (1,4:1). Uma luz de borda de 1 px no lado esquerdo/superior (o lado da luz) dá separação sem exigir L >= 0,2. Sem cabelo escuro, a pior variante em contraste passa a ser a roupa, que é igual em todas.

## O que o Artista deve mudar na rodada 3 (ordem por ganho de nota)
1. Redesenhar a silhueta do cabelo: largura <= 70 px, 3 a 5 mechas grandes por lado com vão, tronco e cintura visíveis, base >= 45% da área, realce >= 4% com >= 2 px, sem riscas de 1 px; bob de verdade (até o queixo/ombro) (Cabelo +2, Proporção +1).
2. Adotar a opção (b)/(c) de Q43: render a 4x, reduzir com AA só nas bordas, lint "90% da área <= 30 cores e semitransparente só tinta"; refazer o contorno (sem cunhas, afina nas pontas) (Linha +1,5, Integração +1).
3. Luz de borda de 1 px e vestido mais claro até <= 10% dos pixels < 2:1 em floresta/lama e <= 30% em estrada/praça; testar praça e estrada nos painéis (Cor +1,5, Integração +0,5).
4. Corrigir E/W: mesma saia (cor e 2 camadas) de S, pernas separadas, âncora x=64 +-0,5 nas quatro vistas, mesma cabeça; gerar N (Roupa +1, Proporção +0,5, Viabilidade +0,5).
5. Corpo e silhueta: mãos com 3 dedos >= 2 px, joelho/panturrilha, contraposto >= 2 px, elemento de identidade da ref (chifres e/ou cauda; o usuário liberou copiar) e >= 3 formas de cabelo (Proporção +1,5).
6. Personalização em dados: camadas separadas (cabelo-trás, cabelo-frente, pele, olho, roupa), formas e paletas em JSON, tingimento em runtime, orçamento de custo (6x8x14x4 e quadros) (Viabilidade +2).
7. Rosto: cruz como opção por dados em todas, brilho simétrico, "feliz" com arco de >= 3 px, olho distante >= 4 px em E/W (Rosto +1).
8. Registrar as decisões pendentes em `tasks/questions.md` (delta de paleta, escala 175 vs 226 px, Q40 e Q41) antes de polir mais (Integração +0,5).

## Viabilidade no pipeline (TypeScript + Vite + PixiJS 8; container sem GPU)
- Roda no container sem GPU (0,93 s, determinístico, Node puro, sem navegador); licença: código próprio e arte autoral, sem recurso de terceiros.
- Gera PNG por variante/vista; PixiJS 8 consome PNG, então o formato é compatível. O jogo não tinge em runtime ainda: para 6x8x14x4 direções seriam 2688 PNGs (>= 30 MB de estimativa) sem quadros de animação. Ou se pré-renderiza em build (custo de tempo alto) ou se separa em camadas tingíveis (não existe).
- Ferramenta em `.mjs` fora do TypeScript do jogo (aceitável para `tools/`), mas formas de cabelo e corpo em código violam "dados definem conteúdo".
- Nota de viabilidade: 5,0 (portões atendidos, falta camadas, N, animação, orçamento).
