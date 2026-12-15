# Guia de arte (rascunho para aprovação)

Estilo: anime + horror gótico vitoriano. Sprites 2D sobre mundo com profundidade (estilo Don't Starve Together), projeção isométrica 2:1. Arte gerada por script (SVG, PNG via Chromium); gerador em `tools/sketch_sheet/generate.mjs`.

## Paleta (10 cores)
| Uso | Nome | Hex |
| --- | --- | --- |
| Contorno, sombra mais funda | Tinta da noite | `#14121c` |
| Sombras, tecido escuro | Ameixa | `#2a2238` |
| Roupas frias, céu | Ardósia | `#3d4a6b` |
| Grama escura, folhagem | Musgo escuro | `#2f4a3a` |
| Grama iluminada | Musgo claro | `#5f7f4b` |
| Pedra, metal | Pedra fria | `#6b6a7c` |
| Acento de horror, forro, sangue | Vinho | `#7a1f3a` |
| Detalhes, botões, olhos | Ouro velho | `#c9a24b` |
| Pele | Pele pálida | `#ecd0ba` |
| Realces, névoa, cabelo claro | Névoa | `#c4d0e4` |

Tons propostos na V2 do tile (`assets/sketches/tile_v2/`, aguardam aprovação): Musgo médio `#3f5e42` (base lisa da grama do tile) e Folha `#7a9a5a` (lâminas e realces da decoração). Contorno tonal dos tiles: `#121c16` (grama) e `#16141f` (pedra), ~0,5 px lógico a 60% de opacidade, sem linha no topo do losango. Grama = tile base liso + decoração (tufos/flores 24x24, âncora (12,22)) numa layer superior espalhada por script.

Regra: fundos e chão dessaturados e escuros; personagens e inimigos podem usar os acentos (vinho, ouro, névoa) para destacar do cenário. Cores de pele de monstros (goblin) são variações do musgo, fora da paleta base, e ficam registradas em cada esboço.

## Contorno, sombra e luz
- Contorno: tinta da noite, 1 a 2 px em sprites de 64x96 (personagens e inimigos mais grossos que props); tiles de chão com contorno fino ou nenhum, conforme a opção aprovada.
- Luz vinda do alto-esquerda. Sombreamento em 2 tons (cel-shading): base + faixa de sombra no lado direito. Sem degradês suaves nos sprites.
- Sombra projetada: elipse preta ~35% de opacidade sob os pés (17x5 px no personagem).
- Realce pequeno nos olhos (1 ponto branco); olhos grandes de anime.

## Escala e projeção
- Tile de chão: losango 64x32 px (2:1). Altura de bloco, se aprovada, +10 px de lateral.
- Posição do tile (i, j): x = (j - i) * 32, y = (i + j) * 16; desenhar em ordem crescente de i + j.
- Personagem: quadro 64x96 px (corpo ~ 1,5 a 2 tiles de altura). Inimigo pequeno (goblin): quadro 64x64.
- Direções: 4 na fatia mínima (S frente, E, N costas, W = E espelhado); 8 depois (adicionar diagonais).

## Âncora
Pés no centro-baixo: personagem em (32, 92) do quadro 64x96; goblin em (32, 60) do quadro 64x64; tile no centro do losango (32, 16). `data/assets.json` registra a âncora de cada asset.

## Fluxo
Esboços em `assets/sketches/<tema>/` (opcao_N.svg + folha.png). Só vai para `assets/approved/` após aprovação do usuário.
