# Veredito do Juiz (rigor 10x), rodada 1 do Artista: `assets/sketches/personagem_flat/`

Régua: `docs/research/criterios_juiz.md` v2. Esta nota **não é aprovação de arte**; só o usuário aprova. Medidas refeitas por script próprio (Python/PIL), sem usar `personagem_flat_check.mjs` como prova.

## Painel (scratchpad, fora do repositório)
- Painel completo: `/tmp/claude-0/s/701469452486/scratchpad/painel_juiz/painel_juiz.png` (1x, 3x, recortes, cena em tile).
- Partes: `p_1x.png`, `p_3x.png` (ref 1, ref 2, NOVO, jogador atual, mercador, estalajadeiro, viajante, todos na mesma altura de 192 px), `p_crops8x.png` (rosto, ponta do cabelo, mãos, barra, meia/pés, laço, com recortes equivalentes da ref 1), `p_scene_tile_forest_1_1x.png` e `p_scene_tile_forest_1_3x.png` (jogador atual + as 6 variantes sobre `tile_forest_1`, âncora em y=185, 3x com vizinho mais próximo, sem suavizar), `p_scene_tile_plaza_1_*.png`.
- Limitação: a ref 2 tem 263x147 px (personagem ~55 px de altura); só serve para comparar estilo (tinta irregular, rosto com personalidade), não detalhe.

## Fatos medidos (script próprio)
| Medida | Valor | Observação |
|---|---|---|
| Variantes distintas | **5, não 6**: `opcao_1_s.png` e `var_rosa_branco_palida.png` têm o mesmo md5 (`b00a13a3`) | silhueta idêntica nas 6 (bbox x18-107, y13-187): só troca de paleta |
| Direções | 1 de 4 (só S) | sem E/N/W, sem animação |
| Âncora dos pés | centro x=64, última linha opaca y=184 (sombra até 187), nas 6 | passa (±1 de 185), mas só na vista S |
| Contorno (corrida de tinta na borda externa) | variantes claras: mediana 1 px, média 1,9 a 2,3; **noite_vinho: mediana 3, média 6,0 a 6,2** | no cabelo escuro o contorno se funde ao cabelo |
| Contorno relativo à altura | NOVO ~1,5 px / 175 px = 0,9%; mercador/estalajadeiro 4 px / 226 px = 1,8% | contorno aprovado é ~2x mais grosso |
| Halo de alpha (1-254 mais claro que a tinta) | 0 de 793 | passa |
| Cores únicas opacas | **3906** (3139 cobrem 90% da área); noite_vinho 3430; **jogador atual 597 (51 cobrem 90%)**; mercador 3171 (1456 p/ 90%, tem textura) | não é "cor lisa"; o plano do próprio Ateliê pede <= 24 cores |
| Asa esquerda do cabelo | só 45% dos pixels iguais ao vizinho da direita | veios em gradiente/ruído, não faixas chapadas |
| Olhos | ~5-6 px de largura x ~6 px de altura cada, pupila vertical de 2 px, 2 brilhos | sem pupila em cruz (ref 1) |
| Cabeça | **1/5,0 (calota) e 1/4,7 (com ahoge)** | o checker do artista dá 1/6,04 porque mede o "queixo" no pixel da **boca** (y=43, pixel `#14121c`); a pele só acaba em y=49. A ref 1 tem cabeça ~1/4,3, ou seja a faixa 1/5,5-6,5 da v2 contradiz a própria ref (ver Questão abaixo) |
| Pontas na silhueta do cabelo | 4 pontas inferiores com proeminência >= 2 px (2 por lado) + ~3 arrepios no topo; borda lateral com 1 protuberância por lado | o "9 pontas" do artista conta serrilhado, não mechas legíveis |
| Contraste (WCAG) cabelo noite_vinho `#5c1d39` x tile_forest_1 | **1,03** (tinta x tile: 1,45); rosa x tile 5,6 | variante escura some no chão do jogo |
| Cabelo noite_vinho: base x sombra | 1,22 | duas faixas indistinguíveis a 1x |
| Gerador | roda em 0,8 s, mesmo md5 | requer `playwright`, que **não está** em `package.json` |

## Notas por critério (pior variante manda)
| # | Critério (peso) | Nota | Evidência |
|---|---|---|---|
| 1 | Linha (15%) | **4,0** | Halo 0 e contorno 1 px nas variantes claras (ok). Perde: serrilhado visível a 3x nas pontas do cabelo (`p_scene_3x_dark.png`), contorno > 1,5 px / fundido ao cabelo em noite_vinho (média 6 px), junção laço/gola em borrão escuro (`p_crops8x.png`). |
| 2 | Cabelo (15%) | **3,5** | Mechas afiladas e ponta em 2 degraus existem. Perde: volume plano de "cortina com asas" sem camadas frente/trás, realce de 1 px que some a 1x, 1 protuberância por lado no perfil, cobre ombros e braços, base/sombra 1,22 em noite_vinho. Ref 1: cachos com volume, mecha branca na franja, ponta em onda (`p_crops8x.png`, topo). |
| 3 | Rosto (15%) | **4,5** | Olho 5-6 px com pupila e brilho (ok). Perde: sem cruz na pupila, olhar fixo à frente, boca = 5 pixels de 1 px em escada (smirk torto), sobrancelha cor-de-cabelo some no cabelo, expressão "brava" nas 6 variantes, sem personalidade distinta. |
| 4 | Proporção e silhueta (10%) | **4,0** | Cabeça 1/5,0 (fora da faixa da v2; ver questão). Pernas = 2 tubos retos iguais sem joelho; mãos 7x10 sem dedos (recorte); braços tubos; sem peso nem postura; silhueta de "triângulo de asas sobre dois palitos". |
| 5 | Cor, sombra e luz (15%) | **3,0** | 3906 cores únicas (jogador atual: 51 p/ 90%): não é chapado. Veios do cabelo em gradiente. Paleta fora de `arte.md` (o artista admite). Contraste noite_vinho x tile 1,03. Realce de borda existe só no cabelo. |
| 6 | Roupa e textura (10%) | **5,5** | Laço, botões, cinto, cruz, renda, meia listrada com pesponto existem e leem a 1x (cruz, laço). Perde: pesponto pontilhado de 1 px vira ruído a 1x (o artista admite); barra = tira de renda de ~3 px contra babado em camadas com ilhós da ref 1. |
| 7 | Integração à cena (10%) | **3,5** | Sombra de contato ok, escala = jogador atual (175 vs 174 px) mas 23% menor que o mercador (226). Perde: **estilo diferente dos NPCs aprovados** (pixel-art serrilhado, contorno 1 px, ~3900 cores x vetor liso, contorno 4 px, ~1400 cores), sem tinta/papel irregular, noite_vinho ilegível sobre tile escuro. |
| 8 | Viabilidade (10%) | **3,0** | Roda sem GPU (0,8 s) mas depende de `playwright` (não declarado), 1 de 4 direções, sem animação, sem camadas tingíveis (6x8x14 não demonstrado), 1 só forma de cabelo, custo de 4 direções/animação não orçado. Licença: código próprio, sem terceiros (ok). |

Média ponderada: 0,6 + 0,525 + 0,675 + 0,4 + 0,45 + 0,55 + 0,35 + 0,3 = **3,85**. Teto cruzado: min(3,85; pior 3,0 + 2,5 = 5,5) = **3,85 (nota final 4,0 arredondada ao passo de 0,5)**.

## Veredito: REPROVADO (4,0). Baseline do jogador atual na mesma régua também é REPROVADO; este esboço não bate a baseline em coerência e legibilidade, e só a supera em detalhe de roupa.

## Checagens binárias que falharam (−0,5 cada)
- Linha: serrilhado a 3x; contorno fundido/> 1,5 px em noite_vinho; junção do laço em borrão.
- Cabelo: volume plano sem camadas; realce perde-se a 1x; cabelo cobre tronco/ombros; base x sombra ilegível em noite_vinho.
- Rosto: olhar sem direção; sem pupila em cruz (pedido da ref 1); face sem personalidade distinta entre variantes; sobrancelha some.
- Proporção: cabeça 1/5,0 e 1/4,7 (fora de 5,5-6,5); mãos sem dedos; sem leitura de peso/postura.
- Cor: gradiente/ruído onde a ref é chapada; paleta fora de `arte.md`; contraste insuficiente sobre o tile (noite_vinho 1,03); cor "suja" (3906 cores).
- Roupa: pesponto/renda viram ruído a 1x.
- Integração: diferença de estilo vs NPCs aprovados sem justificativa; tom de papel/tinta irregular ausente.
- Viabilidade: dependência não declarada (`playwright`); personalização 6x8x14 sem plano feito; sem 4 direções/animação.

## Falhas numeradas (da pior para a menos grave)
1. **Não é chapado**: 3906 cores únicas (3139 p/ 90% da área) vs 51 do jogador atual; asa do cabelo com 45% de vizinhos iguais. A alegação "3 faixas de valor" do LEIA.md é verdadeira só como conta de classes, não como aparência. Onde: `lockGeom` (`hl`, `flow`), antialias + opacidade parcial nas formas. Corrigir: renderizar o cabelo com `shape-rendering: crispEdges` ou quantizar o PNG final para <= 24 cores por variante (passo de lint) e falhar o gerador se passar.
2. **Checker do artista errado, "0 falhas" é falso**: `personagem_flat_check.mjs` linha ~33 acha o "queixo" como o pixel mais escuro em y 41-49, que é a boca (y=43). Cabeça real 1/5,0 e 1/4,7. Corrigir: queixo = último pixel de pele da coluna 64 (y=49) e rodar de novo; reportar valor real.
3. **Estilo incompatível com os NPCs/jogador aprovados**: pixel-art serrilhado, contorno 0,9% da altura, ~3900 cores vs vetor liso, contorno 1,8%, ~1400 cores (`p_3x.png`). Lado a lado parecem jogos diferentes. Corrigir: o Artista deve escolher uma das duas saídas e mostrá-la em `teste_tiles`: (a) render liso com contorno ~1,8% e <= 24 cores, igual aos NPCs; (b) manter fino e levar a decisão de refazer NPCs ao usuário (já em `tasks/questions.md`).
4. **Variantes escuras ilegíveis**: noite_vinho tem cabelo x tile 1,03, contorno fundido (média 6 px de "tinta"), base x sombra 1,22. Pior variante manda. Corrigir: clarear a base (L >= 45% da névoa), sombra com razão >= 1,6 da base, realce em tom claro, contorno de cor mais escura que qualquer tom do cabelo.
5. **Só a vista S e só paleta**: faltam E, N, W (W espelho do E) e animação; as 6 variantes têm a mesma silhueta; `opcao_1_s.png` duplica `var_rosa_branco_palida.png` (mesmo md5), então são 5 variantes. Personalização 6 cabelos x 8 cores x 14 peles não existe. Corrigir: gerar ao menos 2 formas de cabelo diferentes e a vista E antes de qualquer polimento.
6. **Cabelo em cortina de asas**: sem volume, sem camadas frente/trás, 1 protuberância por lado, pontas de chama idênticas (2 degraus iguais), realce 1 px. A ref 1 tem cachos, mecha branca na franja, ondas na ponta. Corrigir: mechas de larguras diferentes (3 a 10 px), 3 camadas (atrás, lateral, franja), realce de 2-3 px em forma dura, ponta em onda com 3 a 5 lóbulos irregulares.
7. **Rosto sem expressão distinta**: boca de 5 px em escada, olhos "bravos" iguais, olhar fixo, sem cruz, sobrancelha some no cabelo claro. Corrigir: boca de 3-4 px simétrica com variação por expressão, pupila em cruz de 3 px no olho (opção para a v2), desviar a pupila 1 px para dar direção, sobrancelha em tinta fixa (não cor do cabelo).
8. **Cabeça fora da faixa e corpo de palitos**: 1/5,0; pernas 2 tubos idênticos sem joelho, braços tubos, mãos 7x10 sem dedos. Corrigir: decidir com o usuário se a faixa 1/5,5-6,5 vale (a ref 1 é ~1/4,3); dar 1 px de contraposto, mãos com 3 dedos visíveis (polegar separado), coxa/panturrilha com volume.
9. **Pesponto e renda a 1 px viram ruído a 1x**; barra é tira de 3 px sem ondas nem ilhós. Corrigir: costura em dash de 2 px com espaço de 2 px ou removê-la; barra com 2 camadas de babado de >= 4 px e sombra dura embaixo.
10. **Teste de tile do artista não é prova**: `teste_tiles.png` mostra só a variante clara, e o painel 3x suaviza (blur) o que esconde o serrilhado. Corrigir: testar as 6 variantes, 3x com vizinho mais próximo, em floresta, estrada, praça e lama.
11. **Paleta fora de `arte.md`** (rosa, branco, cobre, ouro-claro, peles bronze/ébano, `#352b4c`, `#575069`, `#a29fb3`) sem aprovação. Corrigir: listar o delta em `questions.md` e levar em lote.
12. **Sem tinta irregular nem "papel"** (ref 2: tinta com espessura variando, rostos com personalidade). Contorno só tem variação por deslocamento de sombra. Corrigir: espessura variável 1-2 px por EDT, mais grosso embaixo/direita.
13. **Dependência não declarada**: o gerador precisa de `playwright` resolvível e `package.json` não o lista. Corrigir: declarar (com aprovação) ou trocar por rasterizador sem navegador (resvg/WASM) antes de virar ferramenta.
14. Nit: laço vinho forma uma "mancha em coração" sem tinta interna; junção gola/laço em borrão a 12x.
15. Nit: sombra de contato com 177 px de área vs elipse 17x5 de `arte.md`; cabelo de topo (arrepio) com 3 pixels soltos.
16. Nit: 23% menor que o mercador (226 vs 175 px) sem decisão de escala registrada.

## Questão para o usuário (registrar em `tasks/questions.md`)
A faixa "humano alto = cabeça 1/5,5 a 1/6,5" da v2 contradiz a ref 1 (cabeça ~1/4,3, anime com cabeça grande). Qual vale?

## O que o Artista deve mudar na rodada 2 (ordem por ganho de nota)
1. Chapar a cor: <= 24 cores por variante, sem antialias interno, lint que falha o gerador (critérios 5 e 1: +1,5 e +1).
2. Escolher e provar um estilo coerente com os NPCs (contorno ~1,8% da altura, render liso) ou levar a decisão pronta ao usuário; mostrar lado a lado de novo (critério 7: +2).
3. Refazer o cabelo com volume: 3 camadas, mechas de largura variada, realce duro de 2-3 px, ponta em onda; contorno do cabelo escuro mais escuro que a sombra do cabelo (critério 2: +2).
4. Corrigir noite_vinho e qualquer variante com contraste < 3 sobre tile floresta/lama (pior variante manda; critérios 1, 2, 5, 7).
5. Rosto: boca simétrica, expressões distintas por variante, olhar com direção, pupila em cruz como opção (critério 3: +1,5).
6. Entregar a vista E (W espelho) e 2 formas de cabelo; corrigir o checker (queixo em y=49) e reportar o valor real (critérios 8 e 4).
7. Corpo: joelho/volume nas pernas, mãos com dedos, postura com contraposto (critério 4: +1).
8. Refazer `teste_tiles` com as 6 variantes, 3x sem suavizar, e testar a 1x com o recorte ampliado do rosto (critério 7).
