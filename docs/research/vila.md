# Vilas, moradores e trabalhos (mod Tensura: Reincarnated)

Fontes (https://tensura.wiki.gg/wiki/<página>): Structures, Structures/Goblin_Village, Structures/Dwarf_Village, Structures/Lizardman_Village, Structures/Orc_Village, Mobs/Dwarf, Mobs/Goblin, Mobs/Lizardman, Majesty. Páginas "Trading" e "Mechanics" estão quase vazias. Wiki marcada como em construção.

## O que a wiki diz
- **Vilas do mod (geradas, não construídas pelo jogador):** Anã, Goblin (6 variantes por bioma), Lizardman (subterrânea e aquática), Orc (acampamento no deserto). Não há sistema de "construir sua própria vila"; isso é design do nosso jogo.
- **Prédios e profissões (Dwarf_Village):** Campo de Treino (mestre de Battlewill), Guarita (guardas), Carregador de Pégaso (mercador viajante), Torre Mágica (instrutor de magia), Mercado (cervejeiro, açougueiro, flecheiro, escultor de pedra), Torre Real (guardas + portal ao rei), Fazenda (fazendeiros), Mina (mineiros), Ferraria (ferreiro). Goblin: tenda do chefe (baú), tenda médica, tendas pequenas. Lizardman: estábulo, refeitório, quartos, ferraria, depósito.
- **Comportamento de trabalho (Mobs/Dwarf):** a profissão é escolhida uma vez e não muda; usa estação de trabalho (ex.: ferreiro-armeiro no alto-forno, fazendeiro no composto, mineiro na estação de mineração). Fazendeiro colhe e replanta, pescador pesca, lenhador corta e replanta, açougueiro/pastor criam e abatem acima de 6 animais. Guardam o excedente em baús próximos e dividem comida. Trabalham só no expediente (ticks 2000–12000).
- **Domar:** o anão domado **perde o comércio**. Goblin pode comerciar (sem reposição) e ao ser nomeado evolui para Hobgoblin. Lizardman nomeado vira Dragonewt. Nomeação detalhada em `nomeacao.md`.
- **Reputação (Dwarven Reputation, Mobs/Dwarf):** começa em 0. Ganho: matar monstro que ataca anão +1; subir nível do comerciante +0,1; comprar com moeda +0,05/troca; vender +0,01. Perda: bater em anão com testemunha -0,1; matar -1. Efeito: ~0,5% de desconto por ponto positivo; ~2% de aumento por ponto negativo; -50 = recusam comércio e guardas atacam; ±100 libera o portal para o chefe Gazel; abaixo de -100 não recupera. Comércio em 5 níveis (Novato a Mestre); moeda 100:1. Passiva Majesty/Bewilder dá "Herói da Vila" (melhor preço).

## Construções candidatas (rascunho, tempos/valores provisórios)
| id | Origem | Entradas (construir) | Efeito |
|---|---|---|---|
| house | quartos | 20 madeira | +2 vagas de morador |
| workbench | — | 10 madeira, 5 pedra | estação tier 1 |
| farm | Fazenda | 15 madeira, 10 sementes | habilita job farmer |
| lumber_camp | (original) | 20 madeira | habilita job lumberjack |
| mine_shaft | Mina | 25 madeira, 15 pedra | habilita job miner |
| smithy | Ferraria | 30 pedra, 10 ferro | estação tier 2 + job smith |
| medical_tent | Tenda Médica (goblin) | 15 madeira, 10 couro | habilita job healer |
| guard_house | Guarita | 30 pedra, 20 madeira | habilita job guard |
| training_ground | Campo de Treino | 40 madeira, 20 pedra | soldados ganham EP lento |

## Trabalhos candidatos (rascunho; `time_s` por ciclo)
| id | Entrada | Saída | time_s | Requisito do NPC |
|---|---|---|---|---|
| gatherer | — | 3 fibra/baga | 30 | qualquer |
| lumberjack | — | 4 madeira | 40 | força >= 1 |
| miner | — | 3 pedra, 15% minério | 60 | força >= 2 |
| farmer | 1 semente | 3 comida | 90 | qualquer |
| smith | 2 minério + 1 madeira | 1 lingote ou ferramenta | 120 | estação smithy |
| healer | 1 erva | cura 20 PV da vila ou poção | 60 | magicula >= X |
| guard | comida/ciclo | defende a vila (ataques dão EP) | contínuo | combate >= 1 |
| hunter | — | 2 couro, 1 carne | 80 | combate >= 1 |

## Recrutamento/atração (proposta)
- Moradores chegam por **reputação da vila** (soma de construções, defesas e boas ações) + **vagas** (casas). Diálogos em `data/dialogues/` com condições de reputação/raça/EP/itens (prompt seção 13).
- Reputação por facção (anões, goblins, humanos...) com limiares da wiki como base: ±50 e ±100 como marcos.
- Perguntas em `tasks/questions.md` (Q22–Q24).
