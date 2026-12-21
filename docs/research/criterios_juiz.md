# Critérios do Juiz v2 (arte de personagens e NPCs) — rigor 10×

Referências (privadas, fora do repositório): ilustração anime alta recortada em cenário 3D (`ref_user_1`) e cena de Don't Starve Together (`ref_user_2`). **As duas são 2D chapado**: cor lisa, tinta, formas duras de realce, sem gradiente suave nem sombreamento 3D.

## Regras de pontuação (anti-inflação)
1. Notas de 0 a 10 em passos de 0,5. **Todo critério começa em 0 e sobe só com evidência** (recorte ampliado, medida em pixels, comparação lado a lado com a referência). Elogio sem evidência vale 0.
2. **Nota ≥ 8 em um critério exige** citar a característica exata da referência que foi igualada e anexar o recorte. Nota ≥ 9 exige que o juiz não consiga listar defeito algum naquele critério após procurar em 3 ampliações.
3. **Cada item da lista de verificação (abaixo) que falha tira 0,5 do critério dono dele.** Os itens são binários e medidos.
4. **Teto cruzado:** nota final = `min(média ponderada, menor nota de critério + 2,5)`. Um ponto fraco grave derruba o conjunto.
5. **Mínimo de 10 falhas numeradas** em toda análise, mesmo de arte boa (as menos graves entram como "nit"). Se não achou 10, olhou pouco.
6. **Obrigatório julgar de verdade:** montar painel privado (scratchpad) com ref 1, ref 2 e o material na **mesma altura de personagem**, em 1× (tamanho do jogo) e 3×, mais recortes 8× de rosto, ponta do cabelo, mãos, barra da saia e junções do contorno. Sem painel, nota máxima do relatório = 4.
7. **Todas as variantes/direções** entram (S, E, N, W; cores/estilos de personalização). Nota de um critério = **a pior** variante, não a melhor.
8. Alegação do autor sem prova reproduzível (arquivo, comando, imagem) é tratada como falsa. Ferramenta não rodada: máximo 5 em viabilidade.
9. O juiz **não aprova arte pelo usuário**, não elogia esforço e não sugere "está no caminho certo" como consolo: diz o que falta para a nota subir.

## Critérios e pesos
| # | Critério | Peso | Perde pontos (checagens binárias, −0,5 cada) |
|---|---|---|---|
| 1 | Qualidade de linha | 15% | linha clara/dupla/halo de alpha; contorno de espessura uniforme (sem variação); contorno > 1,5 px a 1× ou < 0,8 px; serrilhado visível a 3×; linha interna igual à externa; junção de contorno com "borrão"; contorno atravessando área que deveria estar aberta |
| 2 | Cabelo | 15% | massa única sem mechas; mechas sem ponta afilada; sem realce em forma de borda dura; sem ponta degradê/chama quando o estilo pede; sem franja legível; cabelo cobrindo rosto ou tronco como mancha; volume plano (sem camadas frente/trás); silhueta de "capacete" |
| 3 | Rosto e expressão | 15% | olho < 4 px de largura a 1× ou sem pupila legível; sem brilho no olho; olhos sem cílios/pálpebra; boca/sobrancelha ausentes ou iguais em todos os personagens; rosto ilegível a 1× (usar recorte 1× ampliado só com vizinho mais próximo); olhar sem direção; face sem personalidade distinta |
| 4 | Proporção e silhueta | 10% | cabeça fora da proporção-alvo (humano alto ≈ 1/5,5 a 1/6,5; atarracado ≈ 1/4 a 1/4,5); mãos de bolinha; pés sem forma; silhueta preta confundível com outro personagem; sem leitura de peso/postura |
| 5 | Cor, sombra e luz | 15% | gradiente suave onde a referência é chapada; só uma faixa de sombra; sem realce/luz de borda; paleta fora de `docs/design/arte.md`; contraste insuficiente sobre o tile verde (testar!); cor "suja"/ruído de grão |
| 6 | Detalhe de roupa/textura | 10% | roupa em bloco liso; sem costura, babado, botão, cinto, barra; meia sem textura; adereços ilegíveis a 1×; ruído confundido com detalhe |
| 7 | Integração à cena | 10% | testar sobre tile real do jogo: halo claro; sombra de contato ausente; escala errada contra árvore/casa; tom de papel/tinta irregular ausente; diferença de estilo vs. NPCs já aprovados sem justificativa |
| 8 | Viabilidade no pipeline | 10% | não roda no container sem GPU; depende de arquivo que ninguém forneceu; licença não verificada em texto oficial; quebra a personalização (6 cabelos × 8 cores × 14 peles) sem plano; sem 4 direções/animação; custo por personagem não orçado; dependência nova sem aprovação |

## Vereditos (mais duros que a v1)
REPROVADO (< 6) · INSUFICIENTE (6 a 7,9) · ACEITÁVEL (8 a 8,9) · BOM (≥ 9). O estado atual do jogador e dos NPCs, medido com esta régua, é **REPROVADO**; é a linha de base a bater. A nota do juiz nunca substitui a aprovação do usuário.

## Metas medidas (números, não opinião)
- A 1× (jogador 128×192 px): olhos ≥ 4 px de largura cada, com pupila e brilho; contorno 1 a 1,5 px; ≥ 3 faixas de valor no cabelo (base, sombra, realce); cabelo com ≥ 5 mechas distintas na silhueta; cabeça ≈ 1/5,5 a 1/6,5 da altura.
- Zero pixel semitransparente claro ao redor do contorno (conferir por script: alpha entre 1 e 254 com luminância > a do contorno).
- Cada variante tem a mesma âncora (pés em x=64, y=185 ±1) nas 4 direções.
