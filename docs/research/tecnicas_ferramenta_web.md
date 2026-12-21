# Técnicas para a NOSSA ferramenta de personagens (2D chapado + recorte de papel)

Pesquisador-externo, 2026-12-21. Complementa `estilo_papel_2d.md`, `ferramentas_graficos_web.md`, `ferramentas_graficos_git.md`, `veredito_juiz.md`. Alvo: gerador próprio (script vetorial -> PNG/camadas) com cabelo em mechas, olhos legíveis a ~128 px, linha única, 3 tons com realce em forma e 4 direções (W = espelho). Tudo aqui é técnica; nada de arte de terceiros.

## Limites e confiança (leia primeiro)
- **Só o WebSearch funcionou** (resumos). `WebFetch` falhou em todos os hosts tentados: `www.ggxrd.com` (handout do Xrd), `tips.clip-studio.com`, `clipstudio.net`, `www.animeoutline.com` (DNS fora da lista). Para ler o handout do Xrd e os tutoriais do Clip Studio na íntegra, o usuário teria de liberar esses hosts. Não tentei burlar.
- Quase nenhuma fonte dá número de pixel. **Os parâmetros numéricos abaixo marcados B são heurísticas minhas**, derivadas das regras qualitativas e da escala do jogo (sprite 128x192 a 2x = 64x96 lógico). Servem de ponto de partida para o juiz e para ajuste visual, não são "regra da indústria".
- Confiança: **A** = várias fontes concordam; **M** = uma fonte razoável ou consenso de tutoriais; **B** = heurística/derivação própria, testar.
- Fontes frequentes (resumos de busca): Clip Studio Tips/How-to-draw (https://clipstudio.net/how-to-draw/archives/161517, https://tips.clip-studio.com/en-us/articles/2949), AnimeOutline (https://www.animeoutline.com/how-to-draw-anime-face-structure/), Unity Toon Shader docs (https://docs.unity3d.com/Packages/com.unity.toonshader@0.13/manual/GettingStarted.html), Motomura/Arc System Works, GDC 2015 (https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf, via resumos de terceiros), fóruns Klei (https://forums.kleientertainment.com/topic/48557-asymmetcrical-character-design/), entrevistas do Cuphead (https://gamesradar.com/the-making-of-cuphead).

Unidades: **px2x** = pixel do PNG 128x192; 1 px lógico = 2 px2x.

---

## 1. Cabelo anime plano em mechas

1. **Mecha, não fio.** Cada massa de cabelo é um conjunto de 3 a 5 mechas grandes (franja 3-5, lateral 2-3, fundo 3-4); dentro de uma mecha, 5-7 fios só como 1-2 linhas internas finas. Espaçar as mechas com vão visível entre as pontas (exagerar o vão dá volume sem tinta). Total visível a 128 px: até ~12 pontas. Fonte: Clip Studio "Easy Guide to Drawing Anime Hair" (5-7 fios por mecha); 3-5 mechas por massa já em `estilo_papel_2d.md`. **A/M**. Dados: `mechas_por_massa`.
2. **Forma da mecha = gota/folha afilada.** Raiz larga, ponta aguda, eixo curvo em C ou S, nunca reto; razão largura:comprimento 1:3 a 1:5; ângulo da ponta 20-35 graus; raiz sempre escondida por outra mecha ou pela linha do cabelo. Franja reta só para estilos "hime/corte reto" (pontas cortadas). Fonte: Clip Studio (franja em C/S termina em ponta; ponta cortada para cabelo aparado). **M**; números **B**. Código: gerador de forma (Bézier de 2 curvas + largura); dados: `razao_largura_comprimento`, `angulo_ponta`.
3. **Fluxo coerente.** Mechas vizinhas seguem direção parecida; mudança de direção gradual (delta entre vizinhas <= 15 graus, ruído por mecha +-8 graus); cabelo bagunçado = delta maior. Fonte: Clip Studio. **M**; números **B**. Dados: `fluxo_delta_max`, `ruido_angulo`.
4. **Volume sobre o crânio.** Desenhar primeiro o "capacete" (silhueta externa ~1,10-1,20x o crânio), depois cortar em mechas; cabelo não cola no crânio. Fonte: Clip Studio. **M**; fator **B**. Dados: `volume_fator`.
5. **Camadas (separar sempre):** `hair_back` (atrás da cabeça e do corpo), `hair_side` (mechas laterais, opcional), `hair_front` (franja sobre o rosto), opcional `ahoge`/acessório; mais `hair_hat` (versão rebaixada para chapéu: DST troca o símbolo de cabelo quando há chapéu). Já temos back/front; **side** e **hat** são o que falta. Fonte: guias Live2D (frente, laterais, trás, ahoge) e fóruns Klei. **A/M**. Dados: lista de camadas por estilo em `data/appearance.json`.
6. **Sombra em formas, 2 tons + realce.** Base + 1 sombra (tom único). Sombra aparece: sob a franja sobre o rosto/testa, onde uma mecha cobre outra (cada mecha projeta sombra na vizinha), atrás da orelha, e como "cortes" nas mechas grandes. Fonte: vários tutoriais (Clip Studio, AnimeOutline). **A**.
7. **Realce: 1 a 2 formas por massa, duras.** Banda curva que acompanha a curvatura do crânio ("anel"), a ~35-45% da altura do cabelo a partir do topo, largura ~8-12% da largura da cabeça, quebrada em 2-3 segmentos pelas bordas das mechas, nunca traços miúdos. Fonte: Clip Studio ("uma ou duas formas, não vários traços"). **M**; posição/largura **B**. Dados: `realce_pos`, `realce_larg`, `realce_segmentos`; cor do realce derivada da cor base (item 27).
8. **Ponta em chama (degradê por formas).** O degradê de ponta da referência 1 é feito de **formas**, não de degradê suave: nos últimos 25-35% do comprimento de cada mecha, a cor da ponta entra por 2-3 dentes (zigue-zague/língua) com borda dura. Parâmetros: `tom_ponta` (cor), `ponta_frac` (0,25-0,35), `dentes` (2-3). Fonte: análise do juiz sobre a ref. 1 (`veredito_juiz.md`); Clip Studio cita degradê suave na ponta (airbrush) como alternativa **contestada** por AnimeOutline, então manter degradê suave só como opção. **M** (para a ref.); números **B**. Dados: cor de ponta por cor de cabelo em `hair_colors`.
9. **Linha interna do cabelo na cor escura do próprio cabelo**, não preto puro; o preto/tinta fica só no contorno externo (item 19). Fonte: Clip Studio (linha ligeiramente mais escura que a sombra). **M**.
10. **Sombra fria, realce quente** (item 27). **M**.

Código vs dados: o **gerador de mecha, o recorte da sombra e a posição do realce são código**; contagens, razões, ângulos, cores e fração de ponta são dados.

## 2. Olhos anime legíveis a ~128 px

11. **Tamanho e posição.** Olho = 28-33% da largura do rosto no estilo "anime", posição da linha dos olhos no meio ou um pouco abaixo do meio da cabeça (sobra espaço para o volume do cabelo); distância entre os olhos de 1/3 a 1 largura de olho (as fontes divergem; escolher 0,5 para chibi alto, 1 para adulto). Fonte: Domestika/AnimeOutline/Tuts+ (resumos). **M**; o que escolher dentro da faixa é **B**. Dados: `olho_larg_frac`, `olho_y_frac`, `olho_gap`.
12. **Problema de escala (honesto).** A ~7 cabeças de 192 px2x a cabeça tem ~28-32 px2x de largura e o olho canônico (30%) fica com **8-10 px2x**, ou 4-5 px lógicos: no limite. O render VRM do juiz teve olhos de 2-3 px e foi ilegível. Regra: **olho >= 8 px2x de largura e >= 8 px2x de altura, par de olhos separado por >= 3 px2x**; se a proporção alta não permitir, **aumentar a cabeça (6-6,5 cabeças) ou exagerar o olho 1,3-1,5x**, como fazem sprites chibi e retratos. Fonte: derivação; guia de pixel art (olho 1x2/2x1 para 16x16, deslocar 1 px muda a impressão). **B** — vira pergunta ao usuário (Q35).
13. **Camadas do olho (para piscar/olhar e para tingir):** cílio superior, íris, pupila, realce, branco do olho, pálpebra, sobrancelha; branco do olho pintado inteiro (aparece quando a íris se move). Mesma lista do guia de Live2D. **A**. Para nós: `eye_white`, `eye_lash`, `eye_iris` (tingível), `eye_highlight`, `brow` (cor do cabelo escurecida).
14. **Pálpebra e íris.** Linha superior **grossa** (1,5-2x a linha do contorno interno; é o traço mais escuro do rosto), curva, afinando para o canto interno; íris ocupa >= 70% da altura do olho e é **cortada em cima pela pálpebra**; pupila pequena (ou cruz/estrela da ref. 1) dentro da íris; cílio inferior ausente (no máximo 1 traço curto no canto). **M**; razões **B**.
15. **Realces.** 2 realces: um grande (>= 25% do diâmetro da íris, mínimo 3x3 px2x) deslocado para o lado da luz, um pequeno do lado oposto/embaixo; realce fica **sobre** a íris e pode vazar um pouco para a pálpebra. Fonte: tutoriais de olhos Clip Studio/Wacom/Udemy ("realce pequeno na pupila, grande na íris"). **M**; tamanho mínimo **B**.
16. **Menos é mais no rosto.** Nariz = 1 ponto ou nada; boca = 1 traço de 4-6 px2x ou nenhum em quadros neutros (artistas de 16x16 eliminam a boca); expressão vem de sobrancelha + pálpebra + boca de 1 traço. Piscar = trocar `eye_*` por 1 traço (cílio) por 2-3 quadros. **M**.
17. **Precisão de grade.** A 1x, mover um olho 1 px muda a expressão: guardar posições como inteiros em px2x e testar sempre em 1x. **M** (fonte de pixel art).
18. **Direções:** N sem rosto (nenhuma camada de olho); E/W: um olho inteiro + um sliver do segundo (ou só um), nariz como pequena ponta no contorno; S: par completo. Dados por direção (item 36).

## 3. Linha consistente (contorno, espessura, boil)

19. **Um contorno só, da silhueta composta.** Calcular o contorno da **união** do alfa de todas as camadas (dilatação do alfa), não por peça. Linhas internas só onde há sobreposição relevante, mais finas. Xrd faz o mesmo em 3D: casco expandido do mesh inteiro, com espessura por vértice. Resolve a queixa de linha dupla e o defeito de `pixi-filters` (linha clara paralela). **A/M**. Código: passo "assar contorno" ao compor camadas (cache/RenderTexture ou no export), nunca filtro de runtime em cima de contorno assado.
20. **Hierarquia de espessura.** Contorno externo mais grosso que o interno; interno mais fino que o externo e o mais fino no rosto. Alvo a 128x192: **externo 3 px2x, dobras/roupa 2 px2x, rosto/mechas internas 1,5 px2x** (mínimo absoluto 1,5; abaixo disso some a 1x). Fonte: guias de arte de jogo ("silhueta externa mais grossa"; hierarquia de peso de linha, Proko). **A** (princípio); números **B** (coerentes com 2-3 px de `estilo_papel_2d.md`). Dados: `linha_externa`, `linha_interna`, `linha_rosto`.
21. **Espessura variável.** Largura ao longo do traço = base x (0,7 a 1,3), por ruído de baixa frequência (comprimento de onda 20-40 px2x), mais grossa no lado da sombra (+25-35% na metade inferior/oposta à luz), afinando nas pontas e juntas. Xrd controla a espessura por canal de vértice (e pode apagar a linha em certas áreas); Cuphead estudou como os afilamentos mudam quadro a quadro nos desenhos antigos. **M**; números **B**. Dados: `linha_variacao`, `linha_lado_sombra_extra`, `linha_semente` (por entidade).
22. **Escala.** Não há fórmula publicada; a prática (thread Spine) é manter a largura **constante em pixels de tela**, não proporcional ao sprite. Como nossa câmera é fixa, assar a largura em px no PNG; se houver zoom, re-assar ou aceitar. **M/B**.
23. **Boil (tremor do traço).** Só a **camada de linha** treme; preenchimentos ficam parados (o que dá o ar de "tinta que não assentou" sem gelatina). 2-4 variações do traço em ciclo (tutoriais usam 3 retraçados = 4 quadros; Squigglevision usa ciclo de 5), a **8-12 fps** (faixa de tutoriais: 4-12), amplitude **0,5-1,0 px2x** (máx. 1,5), semente por entidade para não tremer todo mundo em sincronia. Fontes: tutoriais de line boil (PremiumBeat, Squigglevision); DST: fóruns não documentam o método, então só o resultado é referência. **A** (técnica); números **B**. Implementação barata: gerar 3 PNGs de linha por sprite (ou deslocamento por ruído só na linha) e alternar por tempo quantizado. Dados: `boil_variantes` (3), `boil_fps` (8-10), `boil_amp` (0,7).
24. **Animar em "poses seguradas".** Xrd usa só keyframes (sem interpolar entre eles) para parecer 2D; Cuphead desenha "nos uns" a 24 fps (caro, fora do nosso caso). Para rig por peças: interpolação por degraus a 8-12 fps (segurar 2-3 quadros do jogo), poses extremas fortes, squash/stretch 5-10% na caminhada/ataque. **M**; números **B**. Dados: `anim_fps`, curvas por keyframe em JSON.
25. **Cor da linha.** Preto quente/marrom quase preto (nunca #000 puro) no externo; um fio claro externo só se o fundo for muito escuro (jogos usam contorno branco fino para destacar personagem em cena escura). Cuidado com o defeito do juiz: linha clara colada ao preto = dupla. **M**.

## 4. Valor/cel em 3 tons, realce em forma, luz de borda

26. **Estrutura por material:** `base` (cor tingível dos dados), `sombra1` (sombra leve), `sombra2` (sombra profunda, só sob franja/sobreposição/queixo), `realce` (forma dura). Mesma estrutura do Unity Toon Shader (base, 1st shading, 2nd shading). Pele: base + 1 sombra + blush; cabelo: base + 1 sombra + realce; metal/roupa: 3 tons. **A**.
27. **Derivação de cor (a parte que vira parâmetro):** `sombra1` = base com V -18 a -25%, S +8 a +15%, matiz 5-15 graus em direção ao azul/roxo; `sombra2` = V -35 a -45%; `realce` = mistura 50-70% com branco quente. Sombra "fria", realce "quente" (Clip Studio); o Unity doc confirma que as cores de sombra são independentes da luz da cena. **M**; números **B**. Dados: `shade_hsv_delta` por material (global com override).
28. **Borda dura.** Sombra é lit/não-lit sem meio-tom (princípio do Xrd: "ou está iluminado ou não"); o limiar é controlável, e pequenas diferenças de normal causam manchas, por isso o Xrd suaviza/edita as normais. Equivalente nosso, sem 3D: **sombra = máscara da peça menos a própria máscara deslocada na direção da luz** (deslocamento d = 6-10% da largura da peça), depois **abertura/fechamento morfológico de raio 2 px2x** para tirar ruído e arredondar cantos; queda em formas simples, nunca ondulada. **M** (princípio) / **B** (algoritmo). Código: `shade_mask(peça, luz, d)`; dados: `luz_dir`, `sombra_desloc`.
29. **Proporção da sombra:** 25-40% da área de cada peça, nunca > 50%; sobreposições (queixo sobre pescoço, franja sobre testa, braço sobre tronco) ganham `sombra2` com 2-4 px2x de largura. **B**.
30. **Realce em forma dura** (item 7 para cabelo): 1-2 formas por peça grande, nas partes que voltam à luz (topo do cabelo, ombro, joelho, metal, íris); ponto em olhos e metal. **M**.
31. **Luz de borda (rim).** Faixa de 2-3 px2x no lado **oposto** à sombra, calculada como `alfa - alfa deslocado para o lado oposto`, só em massas grandes (cabelo, ombros), cor = luz da cena (branco quente no dia; cor do lampião à noite) a 60-80%. Sem fonte forte de regra de posicionamento (Unity apenas oferece Rim Light/Angel Ring/MatCap); o juiz notou que as refs são 2D chapado e **sem rim de shader**: tratar como opção ligável. **B**. Dados: `rim_largura`, `rim_alfa`, `rim_ligado`. Runtime: só a cor/intensidade pelo `lighting.ts`; a forma vem assada.
32. **Luz única para todos os sprites** (de cima-esquerda, ~35 graus da vertical, ligeiramente à frente). Troca de lado só pelo espelho (item 38). **B**.
33. **Teste de valor:** em escala de cinza, peças vizinhas (cabelo/pele, roupa/pele, mão/roupa) devem diferir >= 12-15% de luminância (**B**), senão a tinta de personalização (8 cores de cabelo, 14 peles) pode fundir as peças. Fonte: teste de valor em escala de cinza (vários). **M**.

## 5. Pipeline por peças com 4 direções (DST / UbiArt)

34. **Separar "esqueleto/animação" da "arte":** no DST, `bank` = estrutura e animações, `build` = texturas por símbolo; trocar a arte não muda a animação, e `OverrideSymbol`/`Hide` trocam símbolos por entidade. Para nós: `data/rig/*.json` (peças, pivôs, hierarquia, animações) separado de `data/appearance.json` (assets das peças); vários personagens reutilizam o mesmo rig (3-4 tipos de corpo). UbiArt (Rayman) faz igual: esqueleto/ossos sobre as peças, o animador só faz poses. **A**.
35. **3 vistas + espelho.** DST guarda frente/costas/lado e **espelha o lado**. Quem precisa de assimetria (cabelo diferente de cada lado, cicatriz, tapa-olho) cria **dois builds** (`_left`/`_right`). Para nós, E é desenhado, W = espelho; peças assimétricas ganham flag `mirror_safe: false` e uma variante `_w`. **A** (fóruns Klei, vários relatos).
36. **Lista de peças por direção (dados).** Cada direção declara: camadas visíveis, **z-order**, deslocamentos e peças trocadas. Em DST a ordem de z vem da animação, não da build; nós a guardamos por direção/pose. Exemplo de variação: S = `hair_front` (franja) + par de olhos; N = sem olhos, `hair_back_n` (massa cobrindo a nuca) no lugar de `hair_front`; E = franja lateral (`hair_front_e`), 1 olho + sliver, `hair_side` visível, braço longe atrás do tronco. **M**; formato **B**. Dados: `directions: {s:{layers:[...ordem]}, n:..., e:..., w:{mirror_of:"e"}}`.
37. **Pivôs por peça.** Símbolos precisam de pivô para a rotação certa (fóruns Klei). Pivô na articulação (pescoço, ombro, quadril, raiz da cauda); balanço de cabelo/cauda = pêndulo amortecido no pivô da raiz. **A**.
38. **Espelho e luz.** `flip` simples inverte também sombra/realce/rim: o W fica com a luz do lado errado. Soluções: (a) **luz quase vertical** para que o espelho seja plausível (item 32 já ajuda); (b) sombras/realces/rim em camada separada, recomputada depois do flip (no export, pois já temos máscara); (c) aceitar. Preferir (b), custo de código baixo porque `shade_mask` é função. Espelhar em torno do **eixo do corpo (âncora dos pés)**, não do retângulo do sprite, senão há salto de 1-2 px. **B** (raciocínio próprio, confirmado só pelo problema de assimetria dos fóruns).
39. **Cabelo por troca, não por deformação.** Estilos = conjuntos de peças trocáveis (já temos 6) x cores (tingimento por dados). Com o item 8, tingir exige `tom_ponta` e derivação de cor (item 27): **gerar as 3 camadas de tom a partir de 1 cor base**, em vez de tingir um PNG pronto (tingimento multiplicativo borra a ponta em chama e o realce). Código: tinta por camada (`base`/`sombra`/`realce`/`ponta`) como 4 PNGs de máscara ou 1 PNG de ids de região + paleta por dados. **B** (mas é o ponto que mais afeta a personalização atual).
40. **Frame rate de referência:** DST anima a 30 fps (fóruns); o jogo roda 60 fps. Usamos quadros do rig a 8-12 fps (item 24) e boil independente (item 23). **M**.

## 6. Checklist de qualidade (para o juiz e para um `sprite_lint` automático)

Fontes: testes de silhueta, desfoque (squint), miniatura, escala de cinza e contexto (Unity Learn, Walt Disney Family Museum "silhouette", artigos de legibilidade de TF2/Overwatch, posts de crítica de sprite no gamedev.net/Lemmasoft/itch.io), todos de **M** a **A**; limiares **B**.

**A. Verificações automáticas (script em `tools/sprite_lint/`, sem GPU; entrada = PNG e `data/`):**
1. Silhueta preenchida de preto lê "personagem de pé com cabelo e arma/acessório"; a 32 px de altura ainda distingue cabeça/tronco/pernas (e hair/arma como volume próprio). Automático: nº de componentes conexos do alfa (== 1 por camada de corpo) e razão cabeça:corpo.
2. Contorno: histograma de largura (externo 3 +-0,5 px2x; interno 1,5-2); **0 pixels órfãos** (alfa < 4 px de área isolada); **0 linhas duplas** (nenhum par de linhas escuras separadas por faixa clara < 3 px2x); sem buraco no contorno.
3. Cores: <= 24 cores por sprite (guias de pixel art: >16 fica "lamacento"; temos 3 tons x ~6 materiais); cada região com exatamente os tons esperados (base, sombra1, sombra2, realce).
4. Rosto: olho >= 8 px2x de largura/altura, gap entre olhos >= 3 px2x, realce >= 3x3 px2x, linha de pálpebra >= 2 px2x; nenhum traço < 1,5 px2x.
5. Valor: luminância (cinza) entre peças vizinhas >= 12-15%; contraste cabelo/pele em **todas** as 8 cores de cabelo e 14 peles (loop sobre `data/appearance.json`).
6. Paridade de direções: lista de camadas obrigatórias presente em S, N, E; W = flip(E) exato quando `mirror_safe`; âncora dos pés igual nas 4; altura total igual +-2 px2x.
7. Tintas: troca de cor não deixa halo claro nem perde a ponta em chama/realce (diferença de região por id).

**B. Verificações visuais (juiz, com painel em escala 1x, 2x e 0,5x, sobre o tile real e o tile de papel):**
8. Teste de desfoque (squint): massas de cabelo, rosto, tronco e pernas continuam separadas; o olho ainda é "dois pontos escuros com brilho" a 1x.
9. Teste de miniatura/escala de cinza: legível com 50% da escala e em cinza; não depende só de cor.
10. Cabelo: 3-5 mechas legíveis por massa, pontas agudas, realce em 1-2 formas duras, nada de degradê suave se a ref. tiver forma, sombra sob a franja coerente com a luz única.
11. Linha: externo mais grosso que o interno, variação visível mas discreta, uma só linha por borda, sem tremor nos preenchimentos.
12. Luz: uma direção só em todos os sprites do quadro; W não inverte a sombra (item 38).
13. Coerência entre direções e personalização: mesma cor/forma de cabelo e roupa em S/N/E/W; checar 3 combinações extremas de cor.
14. Em cena: personagem lê sobre o tile claro e sobre o escuro (noite/lampião), sombra de contato presente, não parece "adesivo" (halo/brilho na borda).
15. Três revisões separadas (técnica, artística, de jogo/uso na cena), como recomendado em críticas de sprite: o juiz deve emitir as três notas, não uma só.

Sugestão de nota: se qualquer item **A** falhar o sprite não vai para o juiz (rejeição automática); itens **B** vão para a régua 0-10 de `criterios_juiz.md`.

---

## O que vira DADO e o que vira CÓDIGO

| Parâmetro / regra | Dado (`data/`) | Código |
| --- | --- | --- |
| Nº de mechas por massa, razão largura:comprimento, ângulo da ponta, fluxo, volume | sim (`hair_styles[*]`) | gerador de forma (Bézier) |
| Cor base, `tom_ponta`, `ponta_frac`, `dentes`, deltas HSV de sombra/realce | sim (`hair_colors`, `skin_tones`, materiais) | derivação de cor, tinta por camada |
| Posição/largura/segmentos do realce | sim | desenho da banda |
| Proporção do olho, gap, y, tamanho de realce, espessura da pálpebra | sim (por raça/estilo de rosto) | desenho do olho em camadas |
| Larguras de linha, variação, semente, lado da sombra | sim (`linha_*`) | contorno único por dilatação do alfa, ruído de largura |
| Boil: variantes, fps, amplitude | sim (`boil_*`, por nível de qualidade) | alternância por tempo/filtro só na camada de linha |
| Direção da luz, deslocamento da sombra, raio morfológico, rim (largura/alfa/ligado) | sim (global) | `shade_mask`, `rim_mask` |
| Lista de camadas e z-order por direção, `mirror_safe`, variantes `_w` | sim (`directions`) | montagem e flip em torno da âncora |
| Rig: peças, pivôs, hierarquia, animações, fps, squash | sim (`data/rig/*.json`) | player de rig por peças no Pixi |
| Limiares do lint (largura, cores, olho, valor) | sim (`data/lint.json`) | `tools/sprite_lint/` |

Nenhum texto visível entra em código; chaves de nome em `data/text/pt-BR/*.json`.

## Como isso vira a nossa ferramenta (ordem sugerida)
1. `papel_lib.mjs` ganha: contorno único por dilatação do alfa (item 19-21), `shade_mask`/`rim_mask` (28-31), derivação de cor (27). Efeito imediato nos sprites atuais.
2. Teste do juiz (falha nº 7): 1 estilo de cabelo + olhos grandes com itens 1-10 e 11-18 e painel lado a lado com a referência.
3. `tools/sprite_lint/` com os itens A1-A7 para o juiz ficar "10x mais criterioso" com números, não só olho.
4. Rig por peças e `directions` em dados (itens 34-40), depois NPCs.

## Perguntas ao usuário
Registradas em `tasks/questions.md` (Q35 a Q37).
