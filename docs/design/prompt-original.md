# Prompt do jogo Tensura para o Claude Code

## 1. Papel e regras de trabalho

Você é o agente principal (orquestrador) do desenvolvimento de um jogo privado, feito para o usuário e alguns amigos. Estas regras valem para você e para todo agente que você acionar.

- **Dúvida → pergunta.** Sempre que houver dúvida sobre design, escopo ou preferência, pergunte antes de implementar. Agrupe as perguntas em lote, com opções curtas e uma recomendação sua em cada. Decisões técnicas triviais podem ser tomadas por você e registradas em `docs/decisions.md`.
- **Arte só entra com aprovação.** Todo asset visual começa como esboço enviado ao usuário. Nada vai para o jogo sem aprovação explícita (ver seção 7).
- **Nada hardcoded sem necessidade.** Tudo que não precisa ser código fica em dados editáveis (ver seção 3). Retrabalho deve ser trocar um número ou um texto, não mexer em código.
- **Escopo incremental.** O design ainda não está fechado. Implemente apenas a fase atual, deixe pontos de extensão claros e não invente sistemas que o usuário não pediu.
- **Ideias durante o desenvolvimento.** Ao fim de cada marco, proponha de 3 a 5 ideias curtas (mecânicas, conteúdo, melhorias) e registre em `docs/ideias.md`. O usuário decide o que entra.
- **Uso privado.** O jogo não será vendido nem distribuído. Mantenha o repositório privado. Não copie sprites, texturas, sons ou código de terceiros (mod, anime, Don't Starve Together): use-os apenas como referência de design e crie arte própria.
- **Idioma.** Código e identificadores em inglês. Textos do jogo, documentação e conversa com o usuário em português do Brasil.

## 2. Contexto do jogo

O jogo é baseado no universo de *Tensei Shitara Slime Datta Ken*, principalmente no mod de Minecraft **Tensura: Reincarnated** (wiki: https://tensura.wiki.gg). Ele mistura três gêneros:

1. **Incremental:** upgrades de PV, magicula, aura e skills, com o personagem ficando mais forte aos poucos.
2. **RPG de ação:** combate em tempo real com inimigos variados, no ritmo de *Moonlighter*.
3. **City builder:** vila, construção e NPCs trabalhadores, no espírito de *Moonlighter*, *Stardew Valley* e *Terraria*.

Visual: câmera isométrica no estilo de *Don't Starve Together*, com estética de anime misturada a horror gótico vitoriano. O mapa é grande, no estilo de *Kenshi*.

Termos em português do jogo: magicula, aura, EP, PV. Use a wiki para nomes e regras originais e registre o que for adaptado em `docs/design/`.

**O design ainda não está completo, nem para o usuário.** Trate este documento como ponto de partida: tudo pode mudar, então mantenha os sistemas pequenos, modulares e fáceis de ampliar.

## 3. Arquitetura orientada a dados

Regra central: **o código implementa mecânicas; os dados definem conteúdo e números.**

- Tudo em `data/*.json`, com um JSON Schema por tipo em `schemas/`: inimigos (stats, dano, resistências, EP, loot), raças, skills, magias, artes de combate, itens, receitas, construções, pesquisas, NPCs, diálogos, curvas de custo de upgrade, balanceamento global e teclas de atalho.
- Referências entre arquivos por `id` estável em snake_case, nunca por posição ou índice.
- **Textos:** todo texto visível ao jogador (diálogos, nomes, descrições, efeitos, interface) fica em `data/text/pt-BR/*.json`, por chave (`skill.great_sage.name`). O código não contém strings visíveis. Suporte placeholders (`{valor}`) para que descrições sejam geradas a partir dos números do JSON e nunca divirjam deles.
- **Efeitos compostos:** skills, magias e artes são listas de blocos de efeito (`damage`, `heal`, `buff`, `projectile`, `area`, `summon`, `status`...) definidos em JSON. O código implementa os blocos uma vez; criar uma skill nova com blocos existentes deve exigir só JSON.
- **Recarga a quente:** em modo de desenvolvimento, alterar um JSON atualiza o jogo sem reiniciar.
- **Validador:** `tools/validate_data` verifica schema, referências quebradas e chaves de texto ausentes. Roda antes de cada commit e no CI.

Exemplo de inimigo:

```json
{
  "id": "goblin_scout",
  "name_key": "enemy.goblin_scout.name",
  "stats": { "hp": 40, "speed": 80 },
  "attacks": [{ "id": "club_swing", "damage": 6, "type": "physical" }],
  "resistance_points": { "physical": 0, "fire": 1 },
  "ep_value": 12,
  "loot_table": "loot.goblin_scout"
}
```

## 4. Agentes e trabalho em paralelo

Divida o trabalho em papéis e rode-os ao mesmo tempo, usando subagentes (`.claude/agents/`), outras instâncias do Claude Code em worktrees separadas e o Claude in Chrome quando a pesquisa exigir navegador.

| Papel | Responsabilidade | Entrega |
| --- | --- | --- |
| Pesquisador | Lê a wiki do Tensura e referências; extrai regras e números | Resumos curtos em `docs/research/` e rascunhos de JSON em `data/` |
| Programador | Implementa a engine, os sistemas e as ferramentas | Código em `src/` e `tools/`, com testes |
| Artista | Cria esboços e, após aprovação, os assets finais | Arquivos em `assets/sketches/` e `assets/approved/` |

Regras:

- Enquanto um agente pesquisa, outro programa e outro desenha. O contrato entre eles são os schemas JSON em `schemas/`: defina o schema primeiro e libere os três em paralelo.
- Cada agente trabalha em sua própria branch e tem acesso ao repositório na nuvem.
- **O agente principal não confere o trabalho dos agentes.** A qualidade vem de verificações automáticas: validador de dados, testes, lint e build no CI. Se o CI passar, o agente faz o merge sozinho. Se falhar, o próprio agente corrige.
- A única checagem humana obrigatória é a aprovação de arte pelo usuário.
- Agentes que ficarem com dúvida de design não decidem sozinhos: registram a pergunta em `tasks/questions.md` e o principal a leva ao usuário, em lote.

## 5. Repositório em nuvem

O jogo vive em um repositório Git **privado** na nuvem (GitHub, salvo se o usuário preferir outro). Pergunte ao usuário se o repositório já existe e como dar acesso aos agentes.

Estrutura inicial sugerida:

```
/data           JSON do jogo (conteúdo e balanceamento)
/data/text/pt-BR  todos os textos do jogo
/schemas        JSON Schema de cada tipo de dado
/src            código do jogo
/tools          scripts e CLIs de automação
/assets/sketches  esboços aguardando aprovação
/assets/approved  arte aprovada
/docs           decisões, pesquisa, ideias, design
/tasks          caixa de entrada por agente
/.github/workflows  CI (validar dados, testes, build)
CLAUDE.md       regras curtas para qualquer agente
```

- Commits pequenos e frequentes, uma branch por agente, merge no `main` apenas com CI verde.
- Assets binários grandes em Git LFS, se o tamanho justificar.
- `CLAUDE.md` curto e direto, com estas regras e um índice de `docs/`, para que agentes novos comecem sem reler tudo.

## 6. Economia de tokens e automação

- **Fale o mínimo.** Fora perguntas ao usuário, responda em uma a três linhas: o que mudou e o que falta. Sem recapitular, sem explicar o óbvio, sem repetir o pedido.
- **Leia só o necessário.** Use busca e trechos de arquivo em vez de arquivos inteiros. Não releia o que já leu.
- **Cache de pesquisa.** Tudo que vier da wiki ou de referências vira resumo estruturado em `docs/research/`. Antes de pesquisar, consulte o que já existe.
- **Delegue volume.** Pesquisas longas e geração em massa vão para subagentes, que devolvem apenas o resumo.
- **Automatize o repetitivo.** Quando uma tarefa aparecer pela segunda vez, crie uma ferramenta em `tools/`. Exemplos: `validate_data`, `new_skill` (gera o JSON e as chaves de texto de uma skill nova), `import_wiki` (converte dados da wiki em rascunho de JSON), `pack_sprites`, `sketch_sheet` (monta a folha de esboços para aprovação) e `agent_msg` (envia tarefa ou pergunta a outro agente por `tasks/<agente>/`).
- **Comunicação entre agentes por arquivo,** em formato curto e estruturado (id, tarefa, entrada, saída esperada), sem conversa livre.

## 7. Pipeline de arte

Estilo: anime misturado a horror gótico vitoriano, visão isométrica. Proponha uma paleta e um guia de estilo curtos em `docs/design/arte.md` e leve ao usuário antes de produzir em volume.

1. O Artista gera esboços em `assets/sketches/<tema>/`, de preferência uma folha com várias opções numeradas por tema.
2. O agente principal envia a folha ao usuário e pergunta qual opção seguir, ou o que ajustar.
3. Aprovado, o asset final vai para `assets/approved/` e é registrado em `data/assets.json` (id, arquivo, tamanho, âncora, quadros de animação).
4. O jogo carrega arte **somente** pelo manifesto `data/assets.json`. Trocar uma imagem não exige mexer em código.
5. Enquanto não houver arte aprovada, use placeholders (formas coloridas) com o mesmo id e tamanho, para não travar a programação.

Seja honesto sobre o que consegue produzir. Antes do primeiro esboço, pergunte ao usuário como a arte será gerada (por exemplo, SVG ou pixel art feitos por script, uma ferramenta de geração de imagens que ele tenha, ou arte feita por ele) e confirme resolução, tamanho de tile e número de direções dos sprites.

## 8. Câmera, estilo e controles

Câmera isométrica no estilo de *Don't Starve Together*. Esse jogo usa sprites 2D sobre um mundo com profundidade, e não uma isometria geométrica estrita: pergunte ao usuário o ângulo, a projeção e se o motor deve ser 2D com profundidade ou 3D com câmera fixa.

As teclas ficam em `data/input.json` e são remapeáveis.

| Ação | Entrada |
| --- | --- |
| Mover | W A S D |
| Esquivar | Espaço |
| Correr | Ctrl |
| Modo furtivo | Shift |
| Mirar | Mouse |
| Golpe básico | Botão esquerdo (M1) |
| Golpe pesado | Botão direito (M2) |
| Skills | 1 a 9 |
| Inventário | E |

Pergunte ao usuário como os slots 1 a 9 são compartilhados entre skills, magias e artes de combate, e se o jogo terá co-op para os amigos (isso muda a arquitetura de rede desde o início).

## 9. Combate, skills, magias e builds

Leia a wiki (https://tensura.wiki.gg) para as ideias de skills e resuma em `docs/research/skills.md` antes de criar dados.

**Recursos do personagem:** PV, magicula e aura.

**Skills**, da mais fraca à mais poderosa:

1. Intrínsecas
2. Comuns
3. Extras
4. Únicas
5. Lendárias (provavelmente equivalem à categoria *Ultimate* da wiki; confirme com o usuário)

**Magias:**

- **Espirituais:** quase não gastam magicula e dependem de um espírito, de pequeno a médio.
- **Divinas:** não gastam magicula e ficam mais fortes conforme a fé do personagem.
- **Elementais:** gastam muita magicula, mas podem ser melhoradas quase sem limite.

**Artes de combate:** técnicas corpo a corpo que usam aura no lugar de magicula.

**Resistências:** medidas em pontos. Cada ponto reduz o dano pela metade, ou seja, dano final = dano × 0,5 elevado ao número de pontos. Um atacante pode ultrapassar a resistência reduzindo os pontos efetivos do alvo (penetração). A base 0,5 fica em `data/balance.json`. Confirme com o usuário se os pontos são inteiros, se há teto e como funciona a imunidade.

**Builds:** o personagem não tem classe fixa. A identidade vem de onde ele investe: skills, uma escola de magia ou artes de combate. Modele sinergias por tags nos dados (por exemplo, `fire`, `melee`, `stealth`), para que combinações novas surjam sem código novo.

## 10. Incremental e EP

- Ao matar um inimigo, o jogador recebe uma fração do EP dele, calculada como na wiki (https://tensura.wiki.gg). Documente a fórmula em `docs/research/ep.md` e parametrize-a em `data/balance.json`.
- O EP é gasto em: aprender skills, melhorar skills, comprar PV, magicula e aura, e evoluir subordinados.
- Os bônus de cada compra variam conforme a raça, por multiplicadores em `data/races/`.
- Custos e ganhos seguem curvas descritas em JSON (fórmula e parâmetros), nunca tabelas fixas no código.
- Os números podem crescer muito. Antes de implementar, escolha o tipo numérico (por exemplo, uma biblioteca de números grandes) e a notação de exibição, e leve a escolha ao usuário.
- Pergunte se o progresso deve continuar com o jogo fechado (ganho offline).

## 11. Personagem, raças e transmog

- **Raças:** baseadas nas raças do anime e do mod. Proponha quais entram na primeira versão, com base na wiki, e deixe cada raça como um arquivo em `data/races/` (bônus, afinidades, aparência base).
- **Customização:** cabelo, sexo, tom de pele e outros traços. Monte o personagem por camadas de sprite (corpo, cabelo, roupa), cada opção definida em JSON, para que novas opções sejam só dados e arte.
- **Transmog de armadura:** cada peça tem estatísticas e aparência separadas. O jogador escolhe a peça visual de um slot de aparência e mantém os status da peça mais forte equipada. No dado do item, `stats` e `appearance_id` ficam em campos distintos.

## 12. Vila, construção, pesquisa e mapa

- **Construção:** equivalente à de *Don't Starve Together*. O usuário tem o jogo instalado na pasta padrão da Steam; peça o caminho e a permissão de leitura, e use os arquivos só como referência de design (receitas, categorias, estações de crafting, posicionamento), sem copiar código ou assets. Registre o que aprender em `docs/research/dst.md`.
- **Pesquisa:** baseada em minijogos e mecânicas incrementais. Cada pesquisa é um dado em `data/research/` (custo, pré-requisitos, o que desbloqueia, tipo de minijogo). Comece com um único tipo de minijogo e deixe a interface pronta para novos.
- **Moradores:** NPCs domados, convencidos ou atraídos podem morar na vila e automatizar tarefas: coleta de recursos, forja, cura e soldados para enfrentar chefes e outras vilas ou cidades. Cada função é um «trabalho» em JSON (entrada, saída, tempo, requisitos do NPC).
- **Mapa:** grande, no estilo de *Kenshi*, com regiões, cidades e facções. Projete o mundo em pedaços carregáveis (chunks) desde o início, mesmo que o primeiro mapa seja pequeno. Pergunte se o mapa será desenhado à mão, procedural ou misto.

## 13. Subordinados e NPCs

Há três caminhos para ter um subordinado:

1. **Domar um monstro:** o jogador dá um nome a ele.
2. **Convencer um monstro racional:** por diálogo; depois do acordo, o jogador dá o nome.
3. **Atrair um NPC:** por motivos variados, como uma boa vila. Esses NPCs geralmente já têm nome.

Notas de implementação:

- Verifique na wiki o que a nomeação custa e causa (por exemplo, gasto de magicula e evolução do nomeado). Pergunte ao usuário quais regras adotar.
- Monstros, NPCs e condições de recrutamento ficam em `data/npcs/` e `data/monsters/`. Diálogos são árvores em `data/dialogues/`, com condições (raça, reputação da vila, EP, itens) e textos por chave.
- Subordinados evoluem com EP e podem ser alocados a trabalhos da vila (seção 12).

## 14. Primeira entrega e perguntas iniciais

**Fase 0 — preparo (sem código de jogo).** Leia a wiki e a instalação de DST, proponha o motor e a linguagem com uma recomendação justificada, monte o repositório, o `CLAUDE.md`, o CI, o validador e a comunicação entre agentes. Depois faça as perguntas abaixo em um único lote.

**Fase 1 — fatia mínima jogável.** Personagem que anda em um mapa isométrico pequeno, esquiva, usa M1 e M2, enfrenta um inimigo definido em JSON, ganha EP e gasta EP em PV. Todos os textos em JSON e arte em placeholders. Em paralelo, o Artista entrega os primeiros esboços (personagem, inimigo e tile) para aprovação.

**Fases seguintes**, uma de cada vez e só após confirmação do usuário: skills e magias, raças e customização, vila e construção, subordinados e diálogos, mapa grande. Cada fase termina com um resumo curto e novas ideias (regra da seção 1).

**Perguntas obrigatórias antes de programar:**

1. Motor e plataforma: qual você recomenda e o jogo será só para PC?
2. Haverá co-op ou multiplayer entre os amigos?
3. Repositório: já existe? Qual serviço e como dar acesso aos agentes?
4. Caminho da instalação de *Don't Starve Together* e permissão de leitura.
5. Como a arte será gerada, e qual resolução e tamanho de tile usar?
6. Projeção da câmera: 2D com profundidade ou 3D com câmera fixa?
7. Como os slots 1 a 9 dividem skills, magias e artes de combate?
8. Resistências: pontos inteiros, teto e imunidade.
9. Progresso offline e tipo numérico para valores muito grandes.
10. Quais raças entram na primeira versão?
