# Blocos de código aberto para a NOSSA ferramenta de personagens

Pesquisador-git, 2026-12-21. Complementa `ferramentas_graficos_git.md`, `ferramentas_graficos_web.md`, `veredito_juiz.md` e `tecnicas_ferramenta_web.md`. Não repete o que já está lá (VRM, pixi-filters, OpenBone, See-through, Iki).

## Método e limites
- Busca por `gh api search/repositories`, `npm view`/`npm search`, texto de licença lido em `raw.githubusercontent.com/<repo>/<branch>/LICENSE*`. `gh api repos/...` fica bloqueado (confirmado de novo em `countertype/clipper2-ts`); por isso "estrelas" vêm da busca.
- Provas em `/tmp/claude-0/s/701469452486/scratchpad/blocos/` (pacotes instalados com `--ignore-scripts`, scripts em `proj/s/`, imagens em `out/`). **Nada foi instalado nem alterado no repo**; `papel_lib.mjs` e os PNG aprovados só foram lidos.
- O repo já tem `tools/sketch_sheet/png_mini.mjs` (PNG 8 bits sem dependências) e o esboço `personagem_flat.mjs`. A regra do projeto até aqui é "sem dependências novas". Por isso a maioria dos achados abaixo é "copiar a ideia", não "instalar".
- Seguimos sem achar nada pronto que desenhe cabelo anime, olho anime ou roupa. O que existe são **blocos de geometria e de IO**. A qualidade do desenho continua sendo trabalho nosso.

## Ranking (valor para a ferramenta própria)

| # | Bloco | Licença (texto lido) | Veredito | Prova |
|---|---|---|---|---|
| 1 | EDT/SDF a partir do alfa (contorno de largura variável) | BSD-2-Clause (`mapbox/tiny-sdf`, LICENSE.txt) | **copiar a ideia** | rodou |
| 2 | Fita de mecha com perfil de largura e ponta em chama | MIT (`steveruizok/perfect-freehand`) só como referência | **copiar a ideia** (12 linhas) | rodou |
| 3 | Cadeia de mola (verlet) para cabelo/cauda | MIT (`pixiv/three-vrm`, springbone) + MIT (Pixi `MeshRope`) | **copiar a ideia** | rodou (Node) |
| 4 | Leitura de PSD/ORA em Node | MIT (`Agamnentzar/ag-psd`, `fflate`) | **usar a lib** quando houver arte em camadas | rodou |
| 5 | Renderizar SVG sem Chromium | MPL-2.0 (resvg-js), MIT (skia-canvas, @napi-rs/canvas), Apache-2.0 (sharp) | **usar a lib só se quisermos sair do Playwright** | rodou |
| 6 | Marching squares + offset de polígono (SVG de contorno com quina viva) | ISC (`d3-contour`), BSL-1.0 (`clipper2-ts`) | usar a lib **só se** precisarmos de contorno vetorial | rodou |
| 7 | Rosto/olho parametrizado | Apache-2.0 (`facesjs`), Unlicense (`AnimuEyes`) | **copiar a ideia**; ignorar o resto | parcial |

## 1. Contorno de largura variável por distância ao alfa — copiar a ideia
- Fonte: `mapbox/tiny-sdf` (BSD-2-Clause, 677 estrelas, push 2026-10-08). Contém a transformada de distância euclidiana de Felzenszwalb (`edt`/`edt1d`, ~30 linhas) que **não é exportada** (a API é para fontes). Reaproveitamos o algoritmo, não o pacote. Se copiarmos código literal, manter o aviso BSD-2; escrever o nosso (como fiz) dispensa.
- O que fizemos (código nosso, ~40 linhas): `edt` sobre o alfa, gradiente da distância como normal, espessura = `w0 * (1 + k * max(0, n·L))`, borda antialiasada por `clamp(w - d + 0.5)`. Resultado: **junções limpas** (a união das peças vira uma silhueta só, sem cantos de `stroke-linejoin`), mais grosso no lado da sombra (assinatura DST), tudo em Node puro, sem GPU.
- Números (esboço de cabelo 462x690, 6x): EDT 42 ms; três passes de tinta 147 ms. Em 128x192 (1x) o EDT interno leva 11 ms.
- Defeitos honestos: (a) com gradiente de 1 px a espessura serrilha; **usar passo 7 px no gradiente** resolveu (variantes E/F nas imagens); (b) a ponta fica **redonda** (offset circular), não afiada; (c) o ruído de largura precisa ser de baixa frequência (/40 px) ou vira "dente de serra"; (d) um fio claro fino aparece sob a tinta quando o preenchimento tem antialias na borda (provável correção, não testada: estender a tinta 0,5 px para dentro do preenchimento).
- Esforço: baixo (meio dia) para um `tools/sketch_sheet/tinta_lib.mjs`. Serve a jogador, NPCs e monstros (a tinta sai do alfa, não importa o desenho).
- Imagens: `out/t2_all.png` e `out/t2_all2.png`.

## 2. Mechas como fita com perfil de largura — copiar a ideia
- Referência: `steveruizok/perfect-freehand` (MIT, 5,9 mil estrelas, push 2026-04-13). `getStroke(pontos, {size, thinning, taperEnd, simulatePressure:false})` gera um polígono de contorno com ponta afilada, e a "pressão" por ponto vira largura.
- Prova: com `size` 5,5 funciona, mas (a) o controle de largura é indireto (pressão x `thinning` x `size`), (b) a raiz tem capa redonda, (c) com `size` 11 inchou. **Não vale instalar**: a fita própria é mais simples e dá mais controle: amostrar a Bézier da mecha, deslocar ±`w(t)/2` ao longo da normal, perfil `w(t)` = raiz 0,7 → bojo → `(1-t)^0.75` até a ponta. Para chama, somar um deslocamento lateral `A·sin(2π·1,25·t)·t²` na linha central.
- Resultado: a fita própria (linhas 3 e 4 de `out/t1.png`) dá mechas curvas com ponta realmente afiada e S de chama, visivelmente melhor que a mecha atual `strand()` de `papel_lib.mjs` (lente simétrica, linha 1). Isto é o que o juiz pediu na falha 7 e o que `tecnicas_ferramenta_web.md` §1 descreve; confirma que é **código nosso, ~12 linhas, dirigido por dados** (raiz, ponta, curvatura, bojo, chama).
- Esforço: baixo. Risco: o desenho de cabelo (franja, volume, direção) continua exigindo decisão estética; a fita só dá a mecha.
- Imagem: `out/t1.png` (linha 1 atual, 2 perfect-freehand, 3 fita própria, 4 fita com chama).

## 3. Cadeia de mola para cabelo/cauda — copiar a ideia, desenhar no Pixi
- Referência: `pixiv/three-vrm`, pacote `@pixiv/three-vrm-springbone` 3.6.1 (MIT, push 2026-12-15). A linha 1086 do módulo mostra a fórmula inteira: `próx = atual + (atual - anterior)·(1 - drag) + eixoRepouso·stiffness·dt + gravidade·gravityPower·dt`, depois restrição de comprimento. É 3D e acoplado ao three; **não usar o pacote**, portar a fórmula (2D, ~25 linhas).
- Prova (Node, sem render): 3 mechas de 10 nós presas a uma cabeça que anda 30 quadros e para; atraso visível, volta ao repouso em ~90 quadros; custo de **200 cadeias x 10 nós = 0,3 ms por passo**. Defeito: a versão simples gera dobras perto da ponta; falta amortecer `stiffness` por nó (mais rígido na raiz) e limitar o ângulo entre segmentos. Imagem: `out/t4.png`.
- Desenho em Pixi: `MeshRope` já vem no `pixi.js` 8.23 do repo (`lib/scene/mesh-simple/MeshRope.js`, MIT). Caminho: assar **uma textura de mecha vertical** (fita do item 2, em PNG aprovado) e deixar o `MeshRope` deformar sobre os pontos da cadeia; assim o custo é uma malha por mecha, sem redesenhar `Graphics` por quadro. Não testado no navegador.
- Esforço: médio (1 a 2 dias, incluindo ajuste de parâmetros por arquétipo em `data/`). Atenção ao pedido de que o jogo use o estilo "papel": mola demais lembra Live2D; usar 2 a 3 nós e movimento pouco amortecido pode ficar mais DST.

## 4. PSD/ORA em Node — usar a lib quando chegar arte em camadas
- `Agamnentzar/ag-psd` (npm `ag-psd` 34.2.8; MIT no LICENSE, o GitHub marca NOASSERTION por formato do arquivo; 756 estrelas; push 2026-12-17). Roda em Node **sem canvas**: `readPsd(buf, {useRawData:true, skipCompositeImageData:true, skipThumbnail:true})` + `initializeCanvas(stub, (w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}))` + `getLayerImageData(camada)`. Teste: PSD sintético com 3 camadas do próprio jogo (`hair_long_back_s`, `hair_long_front_s`, `eyes_s`) escrito e relido, **pixels opacos idênticos ao original** (7613, 2407, 536), leitura em 14 ms, grupos preservados.
- Cuidado (README do pacote): a decodificação sob demanda **não aplica limite de memória**; checar `right-left`/`bottom-top` antes de decodificar (feito na prova). Só abrir arquivos do usuário.
- ORA (formato do Krita): é um zip com `stack.xml` e PNGs por camada. Prova com `fflate` (MIT, 0.8.4): `unzipSync` + regex em `<layer name src x y opacity visibility composite-op>`, 0,6 ms. **Limite**: o regex não trata grupos aninhados (`<stack>` dentro de `<stack>`); um parser de 40 linhas com `fast-xml-parser` ou `DOMParser`/xmldom (já está em `node_modules` do repo como `@xmldom`) resolve. Nenhum pacote ORA do npm vale: `jsora` puxa `gpu.js`, `ora-to-image` é de 2016.
- Aseprite: `TheCyberRonin/ase-parser` (MIT, push 2026-09-04, sem dependências) é o único razoável; **não testei** (sem arquivo .aseprite). `aseprite-io` (v0.1.0, 3 semanas de idade) e `@pebbly/*`: ignorar.
- Recomendo: **usar `ag-psd` + `fflate` como devDependencies**, somente quando o usuário entregar `.psd`/`.ora` (Q29). Até lá, o script `tools/ora_to_parts/` pode ser testado com o ORA sintético que gerei (`out/t3_fixture.ora`).

## 5. Renderizar SVG sem Chromium — usar a lib só se valer a pena
Mesmo SVG do gerador (cabelo com `feTurbulence` + `feDisplacementMap` de `papel_lib.mjs`), renderizado a 4x em container sem GPU:

| Motor | Licença | Filtros OK? | Tempo (308x460) | Observação |
|---|---|---|---|---|
| Chromium (Playwright, o atual) | n/a | sim (referência) | 171 ms depois de aberto | exige navegador |
| `@resvg/resvg-js` 2.6.2 | **MPL-2.0** (LICENSE lido) | sim | ~310 a 350 ms | binário nativo pré-compilado; copyleft só em arquivos modificados do próprio resvg |
| `sharp` 0.35.6 (librsvg) | Apache-2.0 (libvips LGPL embutido) | sim | não medido | útil também para compor/redimensionar PNG |
| `skia-canvas` 4.0.2 | MIT | sim (via `loadImage` de SVG) | não medido | canvas completo (caminhos, gradientes) |
| `@napi-rs/canvas` 1.2.1 | MIT | sim | não medido | idem, API do `canvas` |

- **Nenhum é idêntico pixel a pixel ao Chromium** (ruído e deslocamento diferem; diferença média ~59/1020 por pixel opaco entre resvg e Chromium), então trocar o motor muda o "look" dos sprites aprovados. Não trocar os existentes; usar o novo motor só para sprites novos, ou para o CI.
- Vantagem real: tirar o navegador do caminho (CI e `npm run check` mais leves). Desvantagem: mais um binário nativo na árvore de dependências.
- Recomendo: **ignorar por ora** (Playwright já funciona e é mais rápido). Se um dia for preciso, **resvg-js** (renderizador dedicado e o único que comparei numericamente com o Chromium; os outros três só conferi a olho) e só como devDependency de `tools/`.

## 6. Marching squares + offset de polígono — só se precisarmos de contorno vetorial
- `d3/d3-contour` (ISC, 525 estrelas, push 2026-12-16): polígonos a partir de alfa em Float. `countertype/clipper2-ts` (BSL-1.0 = Boost, permissiva; 45 estrelas, push 2026-12-18; é o port mantido; `IRobot1/clipper2-ts` parou em 2024): `inflatePaths(paths, delta, JoinType.Miter, EndType.Polygon, miterLimit)`.
- Prova: contorno por `d3-contour` + `inflatePaths` com **quina em mitra** (miterLimit 4) em 58 ms, ponta do contorno mais viva que o offset circular do item 1 (variante D de `out/t2_all.png`). Largura **constante** (não varia por direção) e só silhueta externa; contorno interno por peça teria de ser feito peça a peça.
- Quando vale: se o contorno precisar ser SVG (para animar ou escalar) ou ter pontas afiadas garantidas. Para sprites PNG 4 direções, o item 1 basta. `polygon-clipping` (MIT) e `js-angusj-clipper` (MIT, WASM, sem push desde 2023): desnecessários.

## 7. Rosto e olho parametrizados — copiar a ideia, sem pacote
- `dumbmatter/facesjs` (npm `facesjs` 5.0.4, Apache-2.0, LICENSE lido): gera rosto SVG a partir de JSON `{eye:{id,angle}, hair:{id}, ...}` com biblioteca de peças SVG e paleta; **roda em Node** sem navegador (`generate()` + `faceToSvgString()` e depois resvg; `out/t6_all.png`). O estilo é caricatura de basquete, **não anime**, e a arte das peças é de terceiros: só serve como modelo de **formato de dados** (que já temos em `personalizacao.mjs`). Ignorar.
- `Francesco149/AnimuEyes` (Unlicense, texto lido; shader Godot de 3D): ideia útil de parametrização do olho: formato por **duas elipses** (pálpebra superior e inferior), grau de "quadrado" (superelipse), elipse da íris, pupila, realces, contorno 1 e 2, sobrancelha, abertura `open` para piscar. Como não há código reaproveitável em TypeScript, **copiar só a lista de parâmetros** para `data/` e escrever o desenho em SVG.
- Prova do olho (`out/t7.png`): consegui variar largura, altura, inclinação, cor e cílios por parâmetros, **mas o desenho ficou feio** (formato de amêndoa mal resolvido, cílios pesados). É prova de parametrização, não de qualidade. O olho bom a 128x192 continua sendo decisão de design (Q35).
- Nada no GitHub gera olhos/rostos anime vetoriais prontos (buscas "anime eyes", "chibi", "kawaii face", "vtuber svg" voltaram só shader, detector de rosto e GAN).

## O que ignorar (e por quê)
- **Pacotes novos de agente**: `@anime-studio/*`, `@rig-c/parts`, `@humation/core`, `aseprite-io` (todos criados entre jun e dez/2026, geração por IA, pouca história). Licença MIT no npm, mas não há razão de confiança para colocá-los na cadeia de suprimento; podem ser lidos como inspiração, não executados.
- **`pixi-spine` / `@esotericsoftware/spine-pixi-v8`**: licença do Spine (precisa de licença do editor para usar o runtime). **DragonBones JS** (MIT): runtime antigo, sem suporte oficial ao Pixi 8 (só um fork sem licença). Nosso rig por peças em TS já cobre.
- **Potrace/SVGcode/`potrace`/`kilobtye/potrace`**: GPL-2.0 (copyleft forte); `imagetracerjs` (Unlicense) vetoriza cor, mas gera caminhos feios para contorno de ink.
- **Live2D/Inochi2D/OpenBone**: já descartados nos docs anteriores; Inochi2D (BSD-2) é D/Rust, sem runtime JS maduro.
- **`perfect-freehand`**: bom, mas o item 2 é mais simples sem ele.
- **Posterização por faixa de valor sobre PNG pronto**: testei com `sharp` + buffers (luz de borda de alfa, `out/t5c.png`). A **luz de borda funciona** (EDT interno 11 ms, linha fina e clara fora da tinta), mas **posterizar arte já chapada destrói a cor** (primeira tentativa escureceu tudo; segunda estourou canais). O gerador já faz cel por faixa em vetor. Conclusão: posterizar só vale para arte vinda de 3D/IA; luz de borda de alfa é um acabamento barato, mas o realce em forma (`rim` do estilo 2, em vetor) fica melhor.

## Como isso vira a nossa ferramenta (ordem)
1. `tinta_lib.mjs`: EDT + contorno variável + luz de borda opcional (item 1 e nota de luz de borda em "O que ignorar"); testa em PNG existente, sem dependências (usa `png_mini.mjs`).
2. `mecha_lib.mjs`: fita com perfil e chama, dados em `data/` (itens 2). Substitui `strand()` no `personagem_flat.mjs`.
3. `mola.ts` (jogo): cadeia verlet + `MeshRope` com a textura de mecha (item 3), parâmetros por arquétipo em dados.
4. `tools/ora_to_parts/`: `ag-psd` + `fflate` como devDependencies, só quando houver `.ora`/`.psd` do usuário (item 4).
5. Motor alternativo (resvg-js) só se o CI precisar abandonar o Chromium (item 5).

## Para o usuário
Perguntas Q38 e Q39 foram adicionadas a `tasks/questions.md`.
