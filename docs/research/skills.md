# Skills (mod Tensura: Reincarnated)

Fontes: wiki (https://tensura.wiki.gg/wiki/<página>): Skills, Plundering_Skills, Predator, Sage, Great_Sage, Starved, Gluttony, Dragon_Skin, Flame_Breath, Body_Armor, Self_Regeneration, Strength, Danger_Sense, Poison, Chef, Ultimate_Skills. Custos em MP = "obtain cost" (custo de aquisição), não custo de uso, salvo indicado.

## Categorias do mod x jogo
| Jogo | Mod | Obs. |
|---|---|---|
| Intrínseca | Intrinsic | Ligadas a raça (Dragon Skin, Flame Breath, Body Armor); obtain 100 MP |
| Comum | Common | Strength, Poison, Self Regeneration, Telepathy; obtain 100 MP |
| Extra | Extra | Sage, Danger Sense, Haki; obtain ~1.000 MP |
| Única | Unique | Predator (50k), Starved (50k), Great Sage (75k), Chef (10k), Gluttony (100k) |
| Lendária | Ultimate | **Não existe no jogo do mod**: a wiki diz "ainda não implementadas, planejadas". Confirma a suposição do prompt; conteúdo teria de ser inventado/adaptado (ver Q15). |
Fora das 5: **Resistências** (grupo próprio, ver `resistencias.md`), **Plundering** (tag: copia/rouba skills) e **Mastery Boost** (tags, não categorias).

## Como se aprendem e evoluem
- Skill tem **pontos para aprender** (~100) e **pontos para dominar/Mastery** (100 a 1.500); mastery dá versão melhorada (ex.: Poison -> Fatal Poison, Regeneração dobra).
- Vias de aquisição: copiar/roubar (Predator etc., por vezes chance), raça, ver/matar N mobs (500 Slimes, 100 Black Spiders), evolução (Strength por 3.000 EP), "Reincarnation/Skill Reroll" (Únicas), maestria de outras.
- Evolução por cadeia: Self Regeneration -> Ultraspeed -> Infinite Regeneration; Predator + Starved (ambos dominados) -> Gluttony (aprendível a 99% dos pontos); Danger Sense -> Magic Sense/Sense Soundwave; Sage (dominar 20 magias/artes) -> (dúvida) Great Sage.
- Passiva/ativa e toggle: muitas são passivas com toggle; ativas gastam MP por uso ou por segundo.

## Exemplos (15)
| id sugerido | Cat. | Efeito resumido | Custo | Tags |
|---|---|---|---|---|
| dragon_skin | Intrínseca | Escamas com armadura (nível Pure Magisteel; sobe com EP); não com armadura | 100 MP aquisição; passiva toggle | defense, armor, passive |
| flame_breath | Intrínseca | Sopro AoE contínuo, incendeia; 16 dano fogo/s | 50 MP/s | fire, aoe, ranged |
| body_armor | Intrínseca | Preenche slots vazios com armadura (Armoursaurus); agachado: manopla | 50 MP/uso | defense, armor, utility |
| strength | Comum | Buff "Strengthen" 60 s (II 120 s com mastery) | 30 MP/uso | buff, melee |
| self_regeneration | Comum | Cura 2 PV (4 com mastery) a cada 20 ticks | 20 MP/ativação | heal, passive |
| poison | Comum | Aplica veneno 2 dano/20 ticks; mastery = Fatal Poison | 0 MP, passiva | poison, status, melee |
| sage | Extra | Passiva: +2 pontos de aprendizado/mastery (total 3) | 1.000 MP aquisição | passive, learning, utility |
| danger_sense | Extra | Passiva: avisa quando mob te mira | 0 MP | sense, stealth, passive |
| haki / ki-like | Extra | Citada na wiki como Extra; não consultada (ver Q16) | ? | ? |
| predator | Única | Predação: névoa 10 dano + dreno 100 MP/alvo, 10% de chance de skill; matar dá todas as skills Intr/Comum/Extra/Resist; Stomach (armazém); Isolation (cura status/MP) | 50.000 MP aquis.; dominar 1.000 | plunder, dark, utility, storage |
| starved | Única | Corrosão 5 dano/10 ticks em área 10x10; roubo de skills ao matar; Stomach; Receive de subordinados | 200 MP corrosão | plunder, corrosion, aoe |
| great_sage | Única | Passiva: +9 pontos de aprendizado (10 total), Chant Annulment (magia dominada instantânea), Thought Acceleration; ativa: Analytical Appraisal, Analysis (copia 1 magia/skill, 25%/50%), Refining (crafting automático) | 75.000 MP aquis.; Analysis cooldown 10 s | utility, analysis, learning, crafting |
| chef | Única | Remove status negativos e cura PV total do alvo | 60 MP/PV (40 mastery) + 100 MP/nível de efeito | heal, cleanse |
| gluttony | Única (evolução) | Predation 50 dano + corrosão, Stomach 9 linhas, Corrosion 10/10 ticks, Receive, Isolation | 100.000 MP; dominar 1.500; Predation 1.000 MP/alvo | plunder, corrosion |
| (lendária) | Lendária | Sem exemplos oficiais. | -- | -- |

## Notas para o jogo
- "Hunger/Starvation" = **Starved** (Única, evolui a Gluttony). "Sense Heat", Heat Sense e Raphael: páginas **não existem** (404) na wiki; só há Heat Resistance. Great Sage e Predator existem.
- Custos "obtain" do mod (100/1.000/50.000...) são MP de aprendizado; para o jogo incremental sugerimos **custo de EP/pontos** parametrizado em dados (ver Q15).
- Efeitos sempre decompostos em blocos (ver `blocos_de_efeito.md`); skills com muitos modos (Predator) viram várias "habilidades" por skill.
