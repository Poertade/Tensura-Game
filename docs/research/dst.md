# Construção e crafting (referência: Don't Starve Together)

**Aviso:** DST não está acessível (wiki bloqueada, sem arquivos do jogo). Tudo abaixo é **de memória, não verificado**. Uso só como referência de design; nomes de itens do jogo não são copiados.

## O que DST faz (de memória, não verificado)
- **Categorias de receitas:** ferramentas, luz, sobrevivência, comida, ciência, estruturas, refino, magia, roupas etc. O menu é uma aba por categoria.
- **Estações e tiers:** receitas básicas sem estação; "ciência" e "magia/alquimia" exigem estar perto de uma estação construída. Cada estação libera um tier de receitas. Receita nova é "provada" (prototipada) na estação e depois fica aprendida.
- **Posicionamento:** livre, em coordenadas contínuas, com colisão e um mínimo de distância (algumas estruturas têm anel de espaçamento). Não há grade nem encaixe geométrico (exceto cercas/muros, que alinham ao ponto). Há "terreno proibido" (água, vazio).
- **Coleta:** nós no mundo (árvore, pedra, arbusto). Cada nó pede uma ferramenta (machado, picareta, pá), tem estágios de vida e rende itens. Recursos renováveis (árvore replantável, arbusto que recresce) reaparecem por tempo/estação; os não renováveis (pedra, minério) são limitados ou regeneram pouco.
- **Inventário:** número fixo de slots, pilhas (de 20 a 40 por item), mochila extra como equipamento.
- **Durabilidade:** ferramentas e armas perdem usos (ou %); quebram ou viram sucata. Alguns itens apodrecem com o tempo (frescor).

## Modelo mínimo proposto para o Tensura (dados em `data/`)
1. **Receita** (`data/recipes/<id>.json`): `id`, `category`, `station` (null = à mão), `tier`, `inputs[{item,qty}]`, `output{item|structure,qty}`, `time_s`, `unlock` (pesquisa ou null).
2. **Estação** (estrutura com `provides_station` e `tier`): Bancada de Madeira (tier 1), Forja (tier 2), Mesa de Alquimia (tier 3). Receita só aparece se o jogador está no raio da estação (`station_radius` em `balance.json`).
3. **Posicionamento:** na grade isométrica (tile 64x32) com ocupação por tile; estruturas ocupam `footprint` WxH. Grade combina com o mapa em chunks e facilita colisão, save e co-op. Livre (estilo DST) fica de fora.
4. **Nó de recurso** (`data/resources/<id>.json`): `tool_tag` exigida, `hp`, `drops[{item,min,max}]`, `respawn_s` (renovável) ou `finite`, `chunk_cap`. Reaparecimento por tempo simulado no chunk.
5. **Item:** `stack_max`, `durability` (opcional), `tags`. Inventário de N slots (valor em `balance.json`) com pilhas; a barra 1–9 já existe e fica separada para skills.
6. **Durabilidade:** só ferramentas/armas; some ao quebrar, sem reparo na v1 (reparo na forja depois).
7. Itens, receitas e textos sem nenhum texto no código (regra do projeto).

## Perguntas ao usuário
Ver `tasks/questions.md` (Q19–Q21).
