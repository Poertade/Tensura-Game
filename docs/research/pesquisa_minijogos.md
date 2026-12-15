# Minijogos para a árvore de pesquisa

Contexto: cada pesquisa é um dado (`data/research/`, custo, pré-requisitos, desbloqueio, `minigame_type`); a interface deve aceitar tipos novos. Ideias originais, baseadas em mecânicas incrementais comuns (de memória).

| # | Minijogo | Mecânica | Desbloqueia | Complexidade |
|---|---|---|---|---|
| 1 | **Ritmo de forja** | Barra deslizante; acertar a janela no tempo dá nota (1–3 estrelas); N rodadas. A nota multiplica o resultado/reduz custo. | Receitas e estações (forja, alquimia) | Baixa: um timer + janela, sem arte nova |
| 2 | **Combinar ingredientes** | Escolher 2–3 itens do inventário numa grade 3x3 para atingir um alvo de "propriedades" (tags). | Poções, comida, magias de cura | Média: precisa de tags de itens e regras de soma |
| 3 | **Decifrar runas** | Pistas tipo Mastermind: adivinhar uma sequência de 4 runas em 6 tentativas. | Skills extras, magias | Média: lógica simples, UI de escolha |
| 4 | **Meditação de magicula** | Manter o cursor dentro de uma zona móvel por X s (hold), recompensa proporcional ao tempo. | Aumentos de magicula/aura, passivas | Baixa: input contínuo + colisão 1D |
| 5 | **Gestão de expedição** | Enviar subordinado a uma região com risco/tempo, escolher itens de apoio; resultado por probabilidade. | Mapa, regiões, facções | Média/alta: depende de NPCs, mapa e RNG determinista |

## Recomendação
Começar com **1 (Ritmo de forja)**: só timer e janela de acerto, aproveita a simulação pura (`src/sim`, passo fixo) e o resultado vira um número (nota) que modifica o custo/tempo da pesquisa. Interface genérica: `start(config) -> {score 0..1}`, para plugar 4 e 3 depois.
Dado sugerido: `{ id, cost, requires[], unlocks[], minigame: {type: "rhythm", rounds, window_ms}, score_effect }`.

Perguntas em `tasks/questions.md` (Q25).
