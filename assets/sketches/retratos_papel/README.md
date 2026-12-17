# Retratos de diálogo em recorte de papel (esboço, não aprovado)
- 7 PNGs de 192×192 px (lógico 96×96), busto/plano médio, fundo transparente e sem moldura (o jogo desenha a moldura): portrait_innkeeper(_b), portrait_merchant(_b), portrait_traveler(_b), portrait_goblin_elder (este é novo, não há retrato atual). Os .svg são a fonte vetorial. Folha: ../retratos_papel.png.
- Identidade idêntica à dos corpos já aprovados: cada retrato é um recorte ampliado do mesmo desenho (mesmos construtores de npcs_papel.mjs / goblins_papel.mjs), com contorno fino compensado pela escala (outW 1,85/S, inW 0,72/S, ringF 'ff'), cores chapadas e 1 faixa de sombra cel.
- Expressão neutra-amistosa única (a boca é o traço do corpo inteiro); olhos pequenos (escala 0,92 contra 0,78 no corpo).
- Gerado por tools/sketch_sheet/retratos_papel.mjs. Limites: uma expressão só, sem variações; o corte inferior é reto (ombros saem do quadro); adereços grandes (caneca, caixotes, mochila) aparecem parcialmente.
