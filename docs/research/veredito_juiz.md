# Veredito do Juiz: ferramentas de gráficos (web + git)

Juiz, 2026-12-21. Julgado: `ferramentas_graficos_web.md` e `ferramentas_graficos_git.md` contra as duas referências privadas do usuário e `criterios_juiz.md`. Esta nota **não** é aprovação de arte; só o usuário aprova.

## O que eu olhei
- Referência 1 (ampliada) e referência 2 (DST), lidas antes de julgar.
- Sprites atuais: `assets/approved/personagem/player_{s,e,n,w}.png` (128x192) mais as camadas de cabelo/olhos recompostas, e `assets/approved/npcs/npc_traveler*.png`, `assets/approved/mundo/npc_merchant.png` (154x230).
- Provas dos pesquisadores que ainda existem no scratchpad: `t_vrm/out_vrm.png` (render VRM em 4 ângulos, 256x384 e 128x192) e `t_filters/out_filters.png` (5 variantes de `pixi-filters`). Ampliei as duas. Não consegui rodar nada de novo; julguei as imagens.
- Conferi: nenhum `.vrm` nem imagem de referência está no repositório (`git status` só mostra os dois docs novos e `tasks/questions.md`).

## Ressalva sobre o ponto de partida atual
Estado atual (nota do juiz, mesma régua): jogador ~4,0 e viajante/mercador ~5,0. O jogador tem corpo em bloco, cabelo longo que vira uma mancha branca cobrindo o tronco (o estilo "long" sem franja legível), mãos de bolinha, contorno grosso e uniforme. Os NPCs viajante/mercador têm rosto legível e chapéu com personalidade, mas o contorno é uniforme e o cabelo é massa lisa. Nenhum chega às referências em mechas, olhos, luz.

## Erro de premissa que contamina o ranking (falha nº 1)
O doc web afirma que a referência 1 "tem cara de modelo 3D toon recortado sobre cenário 2D, não de desenho vetorial" e usa isso para sustentar o ranking. **Isso é contraditório com a imagem e com a descrição do próprio usuário** ("recorte 2D em cenário 3D"). Ampliada, a referência 1 é uma ilustração 2D desenhada à mão: cores chapadas, contorno de tinta fino, realces como formas brancas de borda dura, pontas do cabelo em chama (degradê rosa para branco por **formas**, não por gradiente suave), pupilas em cruz, cruzes e sino na roupa pintados como formas planas, uma única vista frontal. Não há sombreamento suave, nem rim light de shader. A referência 2 (DST) é recorte de papel 2D com tinta irregular. **As duas referências são 2D chapado; a recomendação nº 1 produz 3D com tom suave.** Os dois docs repetem essa premissa ("muito mais perto das referências") sem comparar lado a lado com a referência.

## Evidência visual das provas (o que de fato aparece)
- **Render VRM (`out_vrm.png`)**: o contorno MToon é **praticamente invisível** (uma sombra roxa fina na borda do cabelo); o doc git diz "cel-shading e rim claros", mas rim não é visível e o próprio doc admite "contorno ficou fino demais". Cabelo é gradiente liso marrom, sem mechas de borda dura, sem realce em forma, sem ponta degradê. Rosto: realista suave, boca de um traço, expressão neutra, olhos pequenos. A 128x192 o rosto tem uns 20 px de largura e os olhos 2 a 3 px: **é menos legível que o rosto do viajante atual**. Proporção de ~7 cabeças, longe do tronco atarracado de DST e da cabeça grande da ref. 1. Há um **defeito visível nos ombros** (mangas viradas em "asas" rígidas depois da pose A por script) que o doc não menciona. É um modelo de exemplo padrão do three-vrm, não um personagem VRoid gótico com cabelo rosa/branco; logo, nada prova que o estilo-alvo sai.
- **`pixi-filters` (`out_filters.png`)**: o contorno extra engorda uma linha que já era grossa. O "bisel" (3ª variante) cria uma **linha clara paralela ao contorno preto** no lado direito: exatamente o defeito "linha clara/dupla" que o critério 1 penaliza. O glow rosado (4ª) vira auréola de sticker, nada de rim light de cena. O gradiente (5ª) só escurece. Nenhuma variante melhora cabelo ou rosto, como o doc git admite.

## Tabela de notas (0 a 10)
Pesos: C1 linha 15, C2 cabelo 15, C3 rosto 15, C4 proporção 10, C5 cor/luz 15, C6 roupa 10, C7 cena 10, C8 pipeline 10. Nota = **teto realista a partir da evidência**, não da promessa. Quando a qualidade depende de arte que alguém ainda não fez, o teto é limitado pelo que o agente consegue produzir sozinho.

| Ferramenta | C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Final | Veredito |
|---|---|---|---|---|---|---|---|---|---|---|
| A. VRoid + three-vrm toon (web 1 = git 1) | 3 | 5 | 5 | 5 | 6 | 5 | 4 | 5 | **4,8** | REPROVADO (limítrofe) como proposto; piloto condicionado |
| B. Krita/ORA em camadas + script de rig (web 2) | 7 | 7 | 7 | 7 | 7 | 7 | 7 | 4 | **6,7** | INSUFICIENTE (maior teto, bloqueio humano) |
| C. Luz de borda/ramp no Pixi (web 3) / `pixi-filters` (git 2) | 4 | 2 | 2 | 3 | 5 | 3 | 5 | 9 | **3,9** | REPROVADO como caminho; ok como complemento barato |
| D. SDXL/ControlNet/LoRA (web 4) | 5 | 6 | 6 | 5 | 6 | 6 | 3 | 2 | **5,0** | INSUFICIENTE, só como conceito |
| E. OpenBone (git 3) | 3 | 5 | 3 | 4 | 3 | 3 | 5 | 4 | **3,7** | REPROVADO como solução de arte; adiar |
| F. See-through (git 4) | 5 | 5 | 5 | 4 | 5 | 5 | 4 | 2 | **4,5** | REPROVADO (fora do container, uma vista só) |
| G. Iki (git 5) | 5 | 5 | 6 | 2 | 5 | 2 | 3 | 5 | **4,2** | REPROVADO para o objetivo (só retrato) |
| H. Laigter / normal map (web 3c, git sec.) | 1 | 1 | 1 | 1 | 3 | 2 | 3 | 7 | **2,0** | REPROVADO |
| I. `bpy`/Blender (git sec.) | 6 | 5 | 5 | 6 | 6 | 5 | 5 | 1 | **4,6** | REPROVADO hoje (não roda aqui) |

Contas, para conferir: A = 0,45+0,75+0,75+0,50+0,90+0,50+0,40+0,50 = 4,75. B = 1,05+1,05+1,05+0,70+1,05+0,70+0,70+0,40 = 6,70. C = 0,60+0,30+0,30+0,30+0,75+0,30+0,50+0,90 = 3,95.

### Justificativas por ferramenta

**A. VRoid + three-vrm (a "recomendada")**
- C1 (3): contorno MToon é casco invertido de largura uniforme; na prova ele quase some. Linha irregular de tinta tipo DST não existe em 3D; só o passe de papel pós-render poderia simular, e isso é intocado. Contorno em espaço de tela é promessa, não prova.
- C2 (5): há volume e franja; faltam pontas em chama, realce em forma e degradê. Em VRoid o cabelo rosa-branco da ref. é um gradiente de textura (suave), não as formas duras da ref. Melhor que o blob atual, mas não é o estilo.
- C3 (5): olhos do VRoid são bons em close; a 1x o rosto tem 20 px e os olhos 2 a 3 px. A ref. 1 tem olhos enormes com pupila em cruz; VRoid não faz isso sem textura de olho própria (editável, mas é trabalho do usuário).
- C4 (5): bom para humanos altos; zero para atarracados/monstros; cabeça pequena demais para legibilidade em escala de jogo.
- C5 (6): duas faixas e rim existem em MToon; paleta chapada de DST não, a menos que o usuário pinte texturas chapadas.
- C6 (5): rebites, cruzes, sino, meia texturizada exigem textura pintada pelo usuário no VRoid; roupa gótica padrão não existe.
- C7 (4): risco real de "plástico" recortado sobre tile de papel; o doc reconhece. Sombra de contato é fácil; tom de papel e tinta irregular não foram testados.
- C8 (5, os docs dizem 9): roda aqui (2 s), sim. Mas: (1) VRoid só roda no PC do usuário (Windows/macOS), e Q29 (o usuário tem esse PC?) está **sem resposta**; (2) cada personagem é trabalho manual do usuário; (3) chifre e cauda (que a ref. 1 tem) pedem Blender, que **não roda aqui** (`bpy` falhou por `libEGL`); (4) licença e termos do VRoid **não foram lidos** (hosts bloqueados), só resumo de busca; (5) **a personalização atual quebra**: `data/appearance.json` tem 6 estilos de cabelo x 8 cores x 14 tons de pele (672 combinações) em camadas tingíveis. Render 3D assado não tinge camada: ou se renderiza uma passada de máscara por material (não existe, não foi provado) ou se repete o render por combinação. O argumento "variações por dados" é o ponto mais frágil do pacote; (6) animação: só pose estática provada, e a pose por script já deformou as mangas. Andar/atacar por rotação de ossos à mão tende a ficar rígido; DST tem squash/stretch e boneco de papel, que 3D assado não entrega; (7) atlas: 3 direções x ~9 quadros x 256x384 RGBA dá ~10 MB de GPU por personagem; o doc só diz "precisa de atlas".

**B. Krita/ORA em camadas + script de rig**
- É a única opção cujo **estilo-alvo é o das referências** (2D chapado, tinta, formas duras no cabelo, olhos desenhados). Por isso o teto 7. O doc a pôs em 2º por custo humano, e esse custo é real: **o agente não desenha esse nível**; quem entrega peças em camadas é o usuário (ou IA mais retoque).
- C8 (4): exige arte do usuário, quatro direções desenhadas, nomes padronizados; o script ORA para rig é viável (zip + `stack.xml`, sem GPU). Krita não foi verificado (host bloqueado). O contorno único automático é útil e corrige a queixa de contorno duplo.
- Falta no doc: dizer que a ref. 1 é uma vista só; se o usuário aceitar vista única (frente) com espelho para W e reaproveitamento, o custo cai muito (ver pergunta Q-juiz-1).

**C. Luz de borda/ramp (Pixi) e `pixi-filters`**
- Barato e roda hoje (C8 9). Só toca C1/C5/C7. O ramp multi-faixa e o normal map do doc web são sobre-engenharia para arte já chapada, e o doc mesmo adverte "borrachudo". A prova mostra linha clara paralela ao contorno (defeito do C1). Não resolve cabelo/rosto.
- Valor: como complemento de cena (sombra/luz de borda sob lampião), **depois** de existir arte melhor. Instalar dependência exige aprovação do usuário (Q31); medir 80 sprites a ≤ 2 ms antes de ligar.

**D. SDXL + ControlNet + LoRA**: sem GPU aqui; consistência entre 4 direções exige LoRA treinada; licenças de modelos (Illustrious) restritivas; os próprios docs a rebaixam a conceito. Concordo. Nota só pelo teto de ilustração, não por viabilidade.

**E. OpenBone**: resolve animação (física de cabelo/cauda), não desenho. Projeto 0.x, ~85 estrelas, **não rodado**; o doc sugere `npx -y @openbone/mcp` (executar pacote npm novo e pouco auditado com acesso do agente): risco de cadeia de suprimento, só em sandbox. Já existe rig por peças no Pixi (`estilo_papel_2d.md`); ganho incremental duvidoso antes de haver peças.

**F. See-through**: GPU NVIDIA 12 a 16 GB, não roda aqui, não rodado; uma ilustração gera uma vista só (sem N/E/W). Plausível como ferramenta do usuário para virar a ilustração dele em camadas, nada mais. Se o usuário não tem a GPU, é zero.

**G. Iki**: busto frontal para retratos. Os 7 retratos aprovados já existem; não é o que foi pedido. Fora de escopo agora.

**H. Laigter**: normal map de arte chapada que não tem volume: nenhuma das referências usa isso. Rejeito.

**I. Blender/bpy**: instalado e quebrado; no PC do usuário seria Plano B (Freestyle dá ótima linha). Hoje não conta.

## Falhas numeradas (da pior para a menos grave)
1. **Premissa falsa sobre a ref. 1** (web, "Limites", e todo o ranking): a ilustração é 2D chapada, não 3D toon. Corrigir: reescrever o ranking com o estilo-alvo "2D chapado, tinta, formas duras", e rebaixar a opção que gera 3D suave. Onde: `ferramentas_graficos_web.md` linha 8 e seção Ranking.
2. **Comparação com as referências não foi feita**: as provas comparam com o vetor procedural, nunca com as refs. Corrigir: montar painel privado (scratchpad) com ref 1, ref 2, sprite atual e a prova, na mesma escala (1x do jogo), antes de declarar "muito mais perto".
3. **Personalização do jogo ignorada** (6 cabelos x 8 cores x 14 peles, camadas tingíveis): 3D assado não a preserva. Corrigir: o piloto deve provar troca de cor de cabelo e de estilo sem refazer tudo, ou os docs devem admitir que A mata a personalização.
4. **Prova VRM superestimada**: contorno invisível, sem rim visível, defeito nos ombros não relatado, rosto ilegível a 1x. Corrigir: relatar o que falhou; repetir com contorno em tela e rosto a 128x192 em cima de um tile de papel real.
5. **Critério 8 de A inflado (9/10)** apesar de depender do PC do usuário (Q29 sem resposta), de VRoid (termos não lidos), de Blender que não roda para chifre/cauda, e de animação não provada. Corrigir: 5/10 até Q29 e Q30 serem respondidas.
6. **Opção 2 (único estilo certo) tratada como "reserva"** sem calcular o custo; não há estimativa de quantas peças, direções e personagens. Corrigir: orçar (ex.: 1 personagem = X camadas x 3 direções) e perguntar se vista única + espelho serve.
7. **Faltou a alternativa barata**: melhorar o gerador atual com formas de mecha de borda dura, pontas em chama, realce em forma, olhos maiores com pupila desenhada (isso é o que a ref. 1 realmente é). Os docs declaram que "vetor procedural falha" sem tentar o estilo chapado de formas duras. Corrigir: um teste de cabelo (um só estilo) com essa técnica antes de abandonar o vetor.
8. **Contorno por filtro em tempo real** (C) cria linha clara dupla e vaza entre sprites; os docs já dizem "assar no PNG", mas o ranking ainda põe C como paralelo. Corrigir: tratar como complemento só de luz de cena.
9. **Nada para monstros**: a ref. 2 (DST) é principalmente criaturas e personagens atarracados. O melhor caminho proposto só serve humanoides; monstros ficam "no rig 2D atual". Corrigir: declarar que, para monstros, não há ferramenta nova; só B ou a melhoria do gerador (falha 7).
10. **Segurança/cadeia de suprimento**: `npx -y @openbone/mcp` e VRM de terceiros. Corrigir: nada executar sem sandbox e sem aprovação; VRM de terceiros só como teste fora do repo (confirmado: não está no repo).
11. **Preços e licenças** (Spine, Aseprite, VRoid, Animagine, Mixamo) saíram de resumos de busca; os próprios docs avisam. Corrigir: conferir quando o usuário liberar hosts (Q30). Não bloqueia agora porque nada disso foi recomendado.

## Quais 3 ou mais ferramentas valem a pena, e em que ordem
Honestidade: **nenhuma ferramenta, sozinha, entrega o nível das referências sem arte feita por pessoa**. O agente consegue produzir contorno, rig, atlas, luz e tom de papel; **não** consegue desenhar mechas, olhos e roupa gótica nesse nível.

1. **Gerador atual melhorado em estilo 2D chapado (falha 7), sem ferramenta nova**: teste de 1 estilo de cabelo + olhos grandes. Para: jogador e NPCs humanoides. Custo baixo, roda hoje, é o estilo certo. É a prova que falta antes de gastar com 3D.
2. **B. Krita/ORA + script de rig**, para o **jogador** primeiro (peças desenhadas pelo usuário ou por IA retocada), depois **NPCs humanoides** e, **só nesta via, monstros** (cauda, chifre, goblins). Maior teto; depende de o usuário fornecer arte. O script `tools/ora_to_parts/` pode ser feito já com um ORA sintético, sem GPU.
3. **A. VRoid + three-vrm**, **piloto estreito**: 1 personagem humano (jogador ou NPC alto), 1 direção + espelho, com contorno em tela e passe de papel, comparado ao item 1 e à ref. Se o piloto não bater **ACEITÁVEL (>= 7)** no julgamento do juiz, descartar. Só para humanoides; não serve a monstros. Só começa depois de Q29 respondida. Ficar claro para o usuário que o resultado terá cara de 3D e que a personalização por cabelo/cor será reduzida.
4. **C. `pixi-filters` + luz de borda**, depois de existir arte melhor (itens 1 a 3), **só** para luz de cena (lampião, noite) e sombra; nunca como contorno principal. Para todos.
5. **D. IA externa** apenas como concept art/paleta para o usuário (jogador e NPCs), nunca como sprite final.
- Descartar agora: E (OpenBone), F (See-through), G (Iki), H (Laigter), I (Blender/bpy) e os "não serve" dos docs (Spine, Live2D, pixel art, Mixamo, Illustrious, Leonardo grátis). Concordo com a lista de descartes; retiro apenas OpenBone/See-through/Iki de "ranking" para "talvez depois".

Divisão por parte: **jogador** = 1, 2, depois 3 (piloto); **NPCs humanoides** = 1, 2, 3; **monstros** = 2 e melhoria do gerador (ferramenta nenhuma nova); 4 vale para todos.

## Perguntas novas ao usuário (para `tasks/questions.md` via agente principal)
- Q-juiz-1: A ref. 1 é só vista frontal. O jogo aceita personagem com vista frontal + espelho/costas simplificadas (como DST faz com poucos ângulos), em vez de S/N/E/W completos? Isso reduz muito o custo de B.
- Q-juiz-2: A personalização atual (6 cabelos x 8 cores x 14 peles) é obrigatória no estilo novo? Se sim, A (3D assado) perde força.
- Q-juiz-3: Você aceita que 3D toon recortado (A) tenha cara diferente da ref. 1 e da ref. 2 (que são 2D chapado)?

## Veredito final
- Documentos: **INSUFICIENTE** (5,5). Boa honestidade nos limites e prova real do render e do filtro; mas o ranking parte de uma premissa falsa sobre a referência, superestima a ferramenta nº 1 e não compara com as refs.
- Ferramenta recomendada pelos docs (VRoid + three-vrm): **REPROVADO como proposto (4,8)**; pode virar INSUFICIENTE alto (5 a 6,9) com piloto que resolva contorno, personalização e rosto a 1x; ACEITÁVEL só se parecer com as refs em painel lado a lado.
- Melhor aposta de estilo: Krita/ORA (6,7, INSUFICIENTE por depender do usuário).
- Nenhuma ferramenta chega a BOM (>= 8,5). Chegar às refs exige arte de mão (usuário ou IA retocada) mais o nosso pipeline de rig, contorno e papel.
