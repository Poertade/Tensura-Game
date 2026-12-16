# Estilo "recorte de papel" 2D em cenário isométrico (DST + anime)

**Aviso:** DST não está acessível aqui (sem arquivos nem wiki). O que descrevo do DST é de memória, não verificado. Só referência de design; nada de arte de terceiros. As duas imagens do usuário não estão no repositório.

## Estado atual (repo)
- Sprites PNG 2× (jogador 128×192, goblin 128×128), vetor gerado por script em `tools/sketch_sheet/*.mjs` e rasterizado via Chromium/Playwright. Estilo atual: chibi simples, contorno uniforme, 2 tons, sombra elíptica.
- Jogador em camadas tingíveis (`src/render/character.ts`: outfit_back, hair_back, ears, outfit, skin, gloss, eyes, hair_front), 4 direções (W = E espelhado). Criaturas: sprite único por direção. Âncora nos pés em `data/assets.json`.

## (a) O que define o look DST e como adaptar ao anime
- **Traço:** contorno de tinta escuro, grosso e de espessura variável, ligeiramente irregular; cantos arredondados; formas simplificadas. Cor interna chapada, 1 faixa de sombra, quase sem gradiente. Textura de granulado/papel por cima.
- **Silhueta recortada:** cada personagem lê como uma peça de papel; partes (braço, cabeça, cauda) são formas separadas que se mexem como marionete.
- **Animação:** poucos frames, "line boil" (traço tremendo a ~6–10 fps) e squash-and-stretch na caminhada/ataque. Muita coisa vem de transformar peças (rotação/escala), não de redesenhar quadros.
- **Billboard:** o sprite fica sempre de frente para a câmera; o chão é que tem perspectiva. Sombra de contato elíptica sob os pés ancora o recorte no chão.
- **Direções:** DST usa poucas vistas (frente, costas, lado; espelha o lado). Já é o nosso 4 direções com W = espelho de E.
- **Adaptação ao anime:** manter proporção alta (7–8 cabeças, não chibi), cabelo em mechas grandes e legíveis (3–5 mechas por massa), olhos grandes com 2 realces, roupa com 2–3 detalhes marcantes (golas, babados, botões). Simplificar o que não lê a 128×192: o rosto vira poucas formas (olho, sobrancelha, boca de 1 traço). Contorno 2–3 px a 2× (mais grosso no externo, fino nas dobras internas). Tom de papel vem de borda ligeiramente irregular + granulado + cores levemente dessaturadas e quentes sobre a paleta atual.
- **Risco real:** anime fino (linhas de 1 px, rostos detalhados) perde qualidade quando reduzido a ~1,5 tiles de altura. Pedir à arte menos detalhe e mais massa.

## (b) Render no PixiJS 8 (sem arte nova)
Custos para dezenas de sprites (~30–80 visíveis) a 60 fps. Regra geral: **um filtro por camada inteira, não por sprite**; cada filtro é 1 passe de textura extra.

| Técnica | Como | Custo | Risco |
| --- | --- | --- | --- |
| Contorno | `OutlineFilter` do pacote `pixi-filters` (MIT) ou shader próprio (8–12 amostras de alfa) no container das entidades | Médio: 1 passe em tela cheia, 8–12 leituras/pixel | Contorno de largura fixa em tela (bom); fica serrilhado/ruidoso com sprites tingidos; pode vazar entre sprites que se tocam |
| Contorno assado | Compor as camadas do personagem numa `RenderTexture` ao trocar aparência (cache) e desenhar contorno ali, ou gerar no script de exportação | Muito baixo em runtime | Precisa recompor ao mudar roupa/cabelo; melhor opção para qualidade |
| Textura de papel | `TilingSprite` de ruído/fibra, `blendMode: "multiply"`, por cima do mundo ou como filtro nas entidades | Baixo (1 quad) | Em tela fixa lê como "vidro sujo", não como papel; combinar com versão em espaço do sprite no filtro |
| Wobble de traço | Filtro com deslocamento de UV por ruído (amplitude 0,5–1,5 px), tempo quantizado a 8–10 fps ("boil") e semente por entidade | Baixo-médio (1 passe) | Deslocar sprite inteiro parece "gelatina"; precisa ser pequeno e discreto. Se o ruído for em espaço de tela, a cena inteira ondula ao mover. Usar coordenadas locais do sprite |
| Cel-shading por ramp | Fragment shader: luminância -> 2–3 faixas de uma textura 1D (ramp) | Baixo | Sprites já são cel pintados: ganho pequeno. Útil para unificar luz noturna/lampiões (já existe `lighting.ts`) em degraus em vez de gradiente suave |
| Sombra de contato | Elipse escura sob os pés, `Sprite` pré-renderizado, escala por tamanho lógico | Quase zero | Nenhum (já existe; só ajustar forma/opacidade) |
| Grain | Ruído animado por filtro final ou textura sobreposta com offset aleatório por frame | Baixo | Pode incomodar se forte; deixar configurável |
| Borda recortada irregular | Máscara de alfa limiarizada com ruído (erode/dilata) | Médio | Aparência de "papel rasgado"; melhor assado no PNG |

Recomendação de render: (1) contorno + wobble + grain num único filtro customizado aplicado no container das entidades ordenadas (1 passe), (2) papel multiplicado no mundo todo, (3) sombras de contato. Medir com 80 sprites; se passar de ~2 ms de GPU, assar o contorno nos PNGs e deixar só wobble/grain. Filtros em containers com `zIndex`/ordenação por profundidade funcionam, mas o filtro rasteriza o container: não aplicar filtro individual em cada entidade. Tudo ligável por flag em `data/` (qualidade baixa/alta).

## (c) Produção dos sprites: o que dá e o que não dá
**Honesto:** um agente que gera só SVG por script faz formas geométricas, contornos, camadas tingíveis e variações (o que já temos). Não consegue desenhar anime expressivo de alta qualidade (rosto, mechas de cabelo, anatomia, poses): o resultado sai genérico ou rígido. Dá para chegar a um "recorte de papel" estilizado e coerente, mas não à ilustração de referência (1).

**O que o script faz bem:** pós-processamento (contorno irregular, wobble do traço, granulado, sombra, quebra em camadas, spritesheet, espelhamento, tingimento), geração de variações de cor/roupa a partir de peças, e rig/animação por transformação.

**Pipelines realistas**
1. **Usuário desenha/gera, agente integra.** Arte feita à mão (Krita/Clip Studio/Procreate) ou por gerador de imagens que ele tenha, entregue por partes (cabeça, tronco, braços, pernas, cabelo frente/trás, cauda). Agente recorta, normaliza tamanho/âncora, aplica contorno/papel e monta camadas. + Qualidade alta e fiel ao anime. − Depende do usuário; consistência de 4 direções e de monstros é difícil em imagem gerada; checar termos de uso do gerador (uso comercial é irrelevante aqui, mas evitar modelos que copiem personagens/artistas existentes).
2. **Vetor em camadas por script + pós-processo de tinta/papel.** Evolui o gerador atual: peças maiores e mais anime (cabelo em mechas por curvas Bézier, olhos grandes, roupa com babados), passe de contorno irregular (offset com ruído), granulado e sombreamento cel. + Autônomo, tudo versionado, 100% original, variações infinitas, camadas tingíveis continuam. − Qualidade limitada (estilo geométrico/"flat"); exige iteração visual do usuário em cada esboço.
3. **Híbrido (recomendado):** usuário fornece 1 ilustração de referência ou peças-chave (rosto, cabelo, silhueta) de cada arquétipo; script faz o resto (variações, 4 direções por espelho/reuso, contorno, papel, animação). + Melhor relação qualidade/esforço. − Precisa de formato de entrega combinado.
4. **Rig 2D por peças no Pixi.** Cada parte é um `Sprite` filho (cabeça, tronco, braço E/D, perna E/D, cabelo, cauda) em `Container`s hierárquicos; animação = tweens de rotação/escala/posição por keyframes em JSON (squash-and-stretch, respiração, balanço do cabelo/cauda com pêndulo simples). + Combina com o estilo recorte DST, poucos frames, sem spritesheet pesado, funciona com camadas tingíveis. − Cuidar da ordem de camadas por direção; as peças precisam ser desenhadas separadas (com sobra para sobreposição).
5. **Spine / DragonBones.** Ferramentas de rig com malha e ossos; Pixi tem runtime (`@esotericsoftware/spine-pixi-v8`). + Animação rica, malhas deformáveis (cabelo, saia). − Spine é pago e exige licença do runtime; o editor é manual (usuário teria de animar); DragonBones está sem manutenção. Só vale se o usuário quiser animar à mão. Para nós, o rig simples do item 4 basta.
6. **Pixel art/3D pré-renderizado** (modelos 3D low-poly renderizados em 2D): fora do estilo desejado; só como ferramenta de apoio se o usuário usar Blender.

**Licenças:** gerador de imagens, tablets e Krita (GPL, ferramenta apenas) não afetam o jogo. `pixi-filters` é MIT. Não importar arte, pacotes de sprites ou fontes de terceiros sem licença registrada; DST e o anime servem só como referência.

## (d) Como começar (piloto)
1. Piloto só com o **personagem do jogador** (4 direções, camadas atuais), sem tocar em inimigos/NPCs.
2. Passo 1 (render, sem arte nova): filtro único de contorno irregular + grain + sombra de contato, medir custo com 80 sprites e mostrar em screenshot lado a lado com o estilo atual.
3. Passo 2 (arte): esboços em `assets/sketches/` de 2 opções do jogador em proporção anime alta (vetor por script) mais a opção de o usuário fornecer rosto/cabelo; aprovar antes de `assets/approved/`.
4. Passo 3: rig por peças com animação de andar/ataque (squash-and-stretch) em JSON; só depois estender a NPCs e monstros.
5. Manter tamanho lógico, âncora e id de asset; trocar apenas o PNG/camadas e o filtro.

**Perguntas ao usuário** (registrar em `tasks/questions.md`):
- Quem produz a arte-base: ele (desenho ou gerador), o agente por script, ou híbrido?
- Proporção: anime alto (7–8 cabeças) ou semi-chibi legível? Altura em tiles (hoje ~1,5–2)?
- Quanto de "papel": só textura leve ou rasgado/irregular e tremido (boil) visível?
- Animação: poucos frames desenhados ou rig por peças (marionete)?
- O estilo vale também para props, vegetação e tiles, ou só para seres?
- Qualidade baixa/alta ajustável (filtros desligáveis) é aceitável?
- Todos os seres existentes (9 inimigos, NPCs) serão refeitos de uma vez ou só após o piloto aprovado?
