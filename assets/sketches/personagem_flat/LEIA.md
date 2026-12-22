# Jogador "2D chapado anime", rodada 2 (esboço, NÃO aprovado)

Nada aqui foi para `assets/approved/` nem `data/assets.json`. Só o usuário aprova; a nota do juiz não é aprovação. Veredito da rodada 1: 4,0 REPROVADO (`docs/research/veredito_juiz_rodada1.md`).

## Decisões provisórias (Q40/Q41 ainda sem resposta do usuário; segui as recomendações)
- Cabeça ≈ 1/5 da altura, olhos ≥ 6 px de largura (Q40).
- Estilo coerente com os NPCs aprovados: contorno ~1,8% da altura (≈3 px a 1× de 175 px, espessura variável, mais grosso embaixo/direita), cor chapada, ≤ 24 cores por variante (Q41). Se o usuário responder outra coisa, mudar `layout`/`outline` no gerador.

## Arquivos
- `<variante>_{s,e,w}.png` (128×192, âncora: pés em x≈64, última linha opaca y=183/184). 6 variantes × 3 vistas = 18 PNGs, todos com md5 distinto. Variantes: `rosa_longo_palida`, `nevoa_bob_bronze`, `violeta_longo_ebano`, `cobre_bob_palida`, `rosa_bob_ebano`, `menta_longo_bronze` (2 formas de cabelo: `longo` e `bob`; 5 cores de cabelo, 3 peles, 4 cores de olho, 6 expressões, pupila oval ou em cruz).
- `variantes.png`: as 18 vistas a 2×. `painel_1x_3x.png`: 1× e 3× ao lado de jogador atual, mercador e estalajadeira aprovados + recortes 8× (rosto, mãos, barra, pés). Sem texto (legendas na ordem descrita abaixo).
- `teste_tiles.png` (3×), `teste_tiles_1x.png`: **todas as 6 variantes (vista S)** sobre `tile_forest_1`, `tile_road_1`, `tile_plaza_1`, `tile_mud_1` (uma linha por tile, uma coluna por variante), ampliação por vizinho mais próximo (nada suavizado). `teste_tiles_ew.png`: vistas E e W (floresta e lama, 3×).
- `medidas.json`: saída do checker (todas as medidas por variante e vista).
- Painel com as referências privadas: só no scratchpad (`.../scratchpad/r2/painel_privado.png`), fora do repositório.

## Como rodar (sem navegador e sem dependências novas)
```
node tools/sketch_sheet/personagem_flat.mjs          # gera os 18 PNGs; o LINT FALHA o gerador (exit 1) se: > 24 cores, cor fora da paleta, pixel semitransparente que não é tinta, H1/H2 < 1,6, H1/H2 < 3 de contraste sobre floresta/lama
node tools/sketch_sheet/personagem_flat_check.mjs    # mede e grava medidas.json (exit 1 se algum "portão" falhar)
node tools/sketch_sheet/personagem_flat_painel.mjs   # painel_1x_3x, variantes, teste_tiles*
```
Arquivos: `flat_lib.mjs` (rasterizador de polígonos, sombra dura por máscara deslocada, contorno variável, redução 4× para 1× por votação, lint), `personagem_flat.mjs` (vista S, mechas, rosto, paleta), `personagem_flat_e.mjs` (vistas E/W), `personagem_flat_paletas.json`, `personagem_flat_check.mjs`, `personagem_flat_painel.mjs`, `png_mini.mjs`. Roda em ~1 s para as 18 imagens.
- **Dependência `playwright`**: o gerador da rodada 1 precisava dela (Chromium). **Esta rodada não usa**: rasterizador próprio em Node. `playwright` continua sendo dependência de ferramentas dos OUTROS geradores de `tools/sketch_sheet/` (`generate.mjs`, `biomas.mjs`, `npcs*.mjs` etc.) e não está em `package.json` (resolve-se por `/opt/node-tools`); declarada aqui, `package.json` não alterado. Nenhuma dependência nova.

## O que mudou (os 8 ajustes do juiz)
1. **Cor chapada**: paleta fechada por variante (1 tinta + 6 cabelo + 3 pele + 4 olho + 10 roupa = 24; branco do olho = `#fff`). Todo pixel final é cor exata da paleta (nada de antialias interno): 20–24 cores RGB únicas por PNG (RGBA 35–39: só variam os níveis de alfa da TINTA na borda externa e na sombra de contato). Lint no gerador. Meu script e um conferidor independente em Python/PIL deram os mesmos números.
2. **Estilo vs NPCs aprovados**: contorno externo 3,2–3,5 px médio = 1,82–1,96% da altura (p10 2,5, p90 4,5–4,7; mais grosso embaixo/direita, ruído de baixa frequência, afina nas pontas); NPCs: ~1,8%. Cores únicas opacas medidas por mim: 20–24 contra 3171 (mercador), 2872 (estalajadeira) e 597 (jogador atual); o juiz citou ~1400 para 90% da área do mercador. Os NPCs aprovados NÃO cumprem o limite de 24 cores. **Mas** o estilo continua diferente (ver falhas 1).
3. **Cabelo**: 3 camadas (atrás = tom H2, laterais, franja) + ahoge e grampo; 14 mechas por vista, larguras de 4,4 a 21 px (franja/laterais 4–10 px; massas de trás 14–21 px); realce duro de ≥ 2 px em 3 a 8 componentes por vista; ponta em chama/onda: mechas largas com 2–3 lóbulos irregulares + zonas de cor T1/T2 em línguas de alturas diferentes; mecha branca (ou clara) na franja; linhas internas de 1 px na cor escura do cabelo (H3), contorno externo na tinta.
4. **Variantes escuras legíveis**: tons H1 e H2 de TODAS as variantes têm contraste (WCAG) ≥ 3,38 sobre a média de `tile_forest_1` e `tile_mud_1` (menor: H2 do cobre = 3,38 na lama), razão H1/H2 de 1,74 a 1,93 (≥ 1,6) e H2/H3 ≥ 2,27; tinta mais escura que qualquer tom. **O preço**: não existe mais cabelo realmente escuro (o tile tem L=0,033: pelas contas, contraste 3 exige L ≥ 0,2); a antiga "noite_vinho" virou `violeta_noite` (lavanda). Ver Q42.
5. **Rosto**: boca simétrica de 4 px (medido: simétrica em torno de x=64 nas 6) com 5 tipos (sorriso, reta, tristeza, "O" de 4 px, aberta-sorrindo); expressões distintas (rostos S com 6 hashes diferentes: calma, travessa, emburrada, surpresa, feliz com olhos ^ ^, sonolenta com pálpebra baixa); olhar com direção (íris deslocada até 1,2 px + brilho 2×2 no canto de luz); pupila em cruz (3 px branca sobre 5 px de tinta) em 2 variantes; sobrancelha em tinta fixa (não some no cabelo); olhos 7–9 px de largura × 8–10 de altura (vista S).
6. **Vistas e checker**: S, E e W (W = geometria espelhada **antes** do sombreamento, então a luz continua de cima-esquerda; realces das mechas são recalculados pela normal). 2 formas de cabelo (longo, bob). **Checker corrigido**: queixo = primeira linha sem pele na coluna 64 abaixo da boca (S) / último pixel de pele do rosto (E/W). Proporção real medida: cabeça **1/4,89** (calota) e **1/4,49** (com ahoge e contorno) na vista S; 1/5,06 e 1/4,63 em E/W. Não está em 1/5,5–1/6,5 (v2) e sim em ≈ 1/5 como decidido provisoriamente.
7. **Corpo**: joelho (calota clara + sombra) e meia com renda/listras/cinta de sombra; pernas com panturrilha e tornozelo estreito; mãos com 3 dedos separados por tinta + polegar; contraposto: ombros inclinados 1 px, mão direita na cintura, perna direita com joelho para dentro e sapato 1 px mais baixo; pernas encurtadas 2 px para a cabeça ficar ~1/5.
8. **teste_tiles**: refeito com as 6 variantes, 3× e 1×, vizinho mais próximo, 4 tiles (floresta, estrada, praça, lama) + E/W.

## Medidas por script (resumo; tudo em `medidas.json`)
- Portões (cores ≤ 24, halo 0 e 0 semi não-tinta, âncora y 184±1 e x 64±1, tinta mais escura, md5 únicos, 6 rostos distintos): **0 falhas nos portões. Isto NÃO é "0 falhas": ver a lista abaixo; as metas qualitativas o checker não mede.**
- Âncora: última linha opaca y=183 (S) e 184 (E/W); centro dos pés x=64 (S), 65 (E), 64,5 (W) pelo bbox incluindo contorno (o contorno mais grosso à direita desloca ~1 px).
- Halo (alpha 1–254 mais claro que a tinta): 0; semitransparentes: ~530–760 por PNG, todos com RGB da tinta.
- Luz do espelho W: garantida por construção (sombra = máscara − máscara deslocada pelo mesmo vetor); tentei medir por fração de sombra e o resultado era enviesado pelas dobras da saia (geometria), então não afirmo número.

## O que AINDA FALHA (não maquiei; o juiz vai achar)
1. **Estilo ≠ NPCs aprovados em acabamento**: o interior é "duro" (sem antialias, por exigência de ≤ 24 cores), então a 3× vizinho-mais-próximo aparecem degraus de 1 px em todas as bordas de cor (fica com cara de pixel art), enquanto os NPCs são vetor liso. Contorno e quantidade de cor coincidem; a cara não. Mais: cabeça menor, olhos maiores e muito mais detalhe que os NPCs aprovados (não medi a proporção dos NPCs). Q41 não foi respondida.
2. **Cabelo ainda é "cortina"**: as massas de trás são paralelas e quase retas (curvatura só leve), a silhueta é um triângulo largo (x 22–106) que cobre braços e quadris; as zonas T1/T2 ocupam ~35% do comprimento (blocos de cor grandes); o realce some nas mechas finas (< 7,5 px não têm realce); em E/W as 2 formas de cabelo se parecem (a do bob só é mais curta); 3 pontas de silhueta no bob, 5 no longo.
3. **Rosto**: pálpebra/cílio em tinta de ~1,5 px ainda pesa e as sobrancelhas cruzam a franja em algumas variantes; olhos fechados da "feliz" têm 0 px de olho medido (arco de tinta); olho distante da vista E é uma fatia de 2 px; pupila em cruz só em 2 das 6; sem nariz em E/W.
4. **Corpo**: pernas ainda são dois tubos com joelho em calota; o contraposto é sutil (1 px); mãos de dedos "pente" (3 riscos de tinta) a 1×; a barra em E/W é uma "laje" lilás; braço distante da vista E omitido; sem vista N e sem animação.
5. **Cor fora de `docs/design/arte.md`**: cabelo (rosa, lavanda, menta, cobre), peles bronze/ébano, olhos e a roupa lilás/vinho/dourada: todas as cores precisam de aprovação (a roupa está mais clara que o `arte.md` para dar contraste sobre o tile). Roupa sobre floresta: `dressD` 1,06, `dress` 1,69, `skirtD` 1,63, tinta 1,45: a roupa escura SOME no chão escuro e depende do contorno e do cabelo para a leitura (só `skirt` 2,83, `stock` 4,19, rendas e cabelo passam de 2,8).
6. **Personalização 6×8×14 não demonstrada**: aqui cada variante é re-renderizada do zero em ~0,1 s a partir de paletas em dados; camadas tingíveis separadas (para o jogo trocar cor em tempo de execução) não existem.
7. **Sem tinta de papel**: contorno varia por direção/espessura/ruído, mas não há granulado/"boil". Linha interna é 1 px fixa (a externa tem 2–4).
8. Pesponto removido (era ruído a 1×); a renda da barra é uma escala de 2–3 px com sombra; não tem ilhós nem babado em 2 camadas ≥ 4 px como a ref. 1 (tem 2 camadas: saia violeta e anágua clara, 3 faixas de valor).
9. Escala: 175 px de altura (jogador atual 174, mercador 226): sem decisão registrada.
