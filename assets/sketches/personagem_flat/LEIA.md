# Jogador "2D chapado anime", rodada 1 (esboço, NÃO aprovado)

Nada aqui foi para `assets/approved/` nem `data/assets.json`. Só o usuário aprova.

## Arquivos
- `opcao_1_s.png` (128×192, vista S, rosa+branco / pele pálida) e `opcao_1_s.svg`: o "1×" das métricas do juiz é este PNG (= 2× do quadro lógico 64×96 do jogador atual). Pés em x=64, última linha opaca y=185.
- `var_<id>.png`: 6 variantes (4 combos de cabelo base+ponta, 3 tons de pele, 4 cores de olho, 3 expressões). `variantes.png`: folha com as 6.
- `painel_1x_3x.png`: 1×, 3× (suave), recortes 8× (rosto, ponta do cabelo, mãos, barra da saia, meia, pés) e todas as variantes. `teste_tiles.png`: sobre `tile_forest_1`, `tile_road_1`, `tile_plaza_1`, `tile_mud_1` reais, ao lado do jogador atual, do mercador e de arbusto/barril aprovados.
- Painel com as referências privadas: só no scratchpad (`.../scratchpad/painel_artista/painel_privado.png`), fora do repositório.
- Gerador: `tools/sketch_sheet/personagem_flat.mjs` (+ `personagem_flat_paletas.json`, `personagem_flat_check.mjs`, `personagem_flat_painel.mjs`, `png_mini.mjs`). Rodar: `node tools/sketch_sheet/personagem_flat.mjs && node tools/sketch_sheet/personagem_flat_check.mjs`.

## Medido por script (`personagem_flat_check.mjs`, 6 variantes, 0 falhas)
- Cabeça: 1/6,3 (calota) e 1/5,7 (com arrepio). Contorno: mediana 0,94 a 1,3 px, p10 ~0,7, p90 ~1,8 (varia); nas variantes de cabelo escuro a medida infla (cabelo ~ cor da tinta).
- Alpha 1–254 mais claro que a tinta: 0 (o rasterizador dá ruído de arredondamento; o script trava cada canal ao máximo da tinta nesses pixels, só escurece). Borda opaca que não é tinta: ~2%.
- Olhos 5–7 px de pixels de íris/esclera medidos (desenhados com 8 px), pupila, brilhos 2×2 e 1×1 em grade de pixel. Cabelo: base/sombra/realce presentes, 2 degraus de ponta em formas, 9 pontas na silhueta. Sombra de contato presente.
- Granulado: não há filtro de grão; a heurística acusa ~8% (antialias de linhas finas do cabelo).

## O que AINDA FALHA (o juiz vai achar; não maquiei)
1. Cabelo: 8 mechas largas sobrepostas formam uma "cortina com asas"; falta o volume e os cachos da ref. 1. As pontas em chama são grandes e geométricas; o realce é fino e perde-se a 1×. Tom escuro (noite_vinho) quase sem contraste base/sombra.
2. Rosto: a 1× a boca é 6 pixels, os olhos ficam "intensos/bravos" (pálpebra grossa + sobrancelha), sem a pupila em cruz da ref. Sobrancelha cor-de-cabelo some sobre o cabelo rosa. Olhar fixo à frente.
3. Corpo: ainda rígido; pernas são tubos retos, sem joelho; mãos (7×10 px) só têm 2 linhas de dedo; cabeça um pouco pequena para o ideal anime. Só tem a vista S: não há E/N/W nem animação (W seria espelho de E, que não foi desenhado).
4. Estilo ≠ NPCs aprovados (contorno grosso e liso, cor simples): o novo tem contorno mais fino e muito mais detalhe; precisa de decisão do usuário (refazer NPCs ou não). Escala: 128×192 contra mercador 154×230.
5. Linhas internas de 0,6–0,8 px viram cinza/AA a 1×; pesponto "pontilhado" vira ruído se o jogo reduzir.
6. Sem papel/tinta irregular nem "boil" (nenhum filtro aplicado); contorno é único mas só varia por deslocamento sombra-direita e largura por peça, não é tinta de mão.
7. Cores fora de `docs/design/arte.md`: rosa/branco/cobre/ouro-claro de cabelo, cores de olho, peles bronze/ébano, `#352b4c` (saia), `#575069`, `#a29fb3`. Precisam de aprovação.
8. Personalização do jogo (6 estilos × 8 cores × 14 peles, camadas tingíveis) NÃO foi feita: este esboço é uma imagem única; aqui as cores são paletas do gerador (4 × 3 × 4). Separar em camadas exige outro passo.
9. Custo: ~0,3 s por personagem; 4 direções e animação não orçadas.
