# Magias (mod Tensura: Reincarnated)

Fontes: wiki: Magic, Fire_Lance, Fire_Ball, Healing, Fire_Bolt, Hellfire, Summon_Medium_Elemental, Summon_Greater_Elemental (https://tensura.wiki.gg/wiki/<página>).

## Escolas do mod x jogo
| Jogo | Mod | Observações |
|---|---|---|
| Elementais | **Aspectual Magic** (Fire, Water, Earth, Wind, Space, Lightning, Ice, Gravity, Enhancement, Recovery, Illusion, Mental, Barrier) | Custo alto de MP; aprendida por tomo ou raça (Daemon); mastery desbloqueia modos |
| Espirituais | **Spiritual Magic** (Lesser, Intermediate, Greater, Lord=WIP; Necromancy: Curse, Create Undead) + **Summoning** (espíritos e entidades materiais) | Exige obter um espírito do tier (Labyrinth Tree) e às vezes transformação elemental; maioria do custo é alto também (1.000 a 45.000 MP) |
| Divinas | **Não encontrada** na wiki (busca por "divine/faith" sem resultado; raças só têm flag "Divine: No"; só existem skills como Sacred Haki/Divine Ki) | Escola do jogo a ser inventada (ver Q15) |
Outras do mod: **Summoning** (Daemon, Elementais, Basilisk, Hound Dog, Otherworlder) e **Necromancy** (sob Spiritual).
Dúvida: o prompt diz que espirituais "quase não gastam magicula"; no mod o custo é alto. Provavelmente reinterpretação do jogo.

## Tiers e aprendizado
- Spiritual: Lesser (Darkness/Light/Fire/Water/Wind/Earth/Space), Intermediate (Fire Bolt, Teleport, Gate), Greater (Hellfire, Solar Flare, Megiddo, Darkness Cannon), Lord (vazio).
- Aspectual: sem tier explícito; poder implícito pelo custo.
- Aprendizado: tomo, raça, ou obter espírito. Mastery (500 a 1.000 pontos) reduz cast time e libera modos (Repeat Mode, área maior).

## Exemplos (9)
| id sugerido | Escola | Tier | Custo MP | Efeito | Tags |
|---|---|---|---|---|---|
| fire_lance | Elemental (Fire) | ? | 5.000 | Projétil 50 mágico + 20 fogo, cast 50 ticks; mastery: Repeat Mode | fire, projectile, magic |
| fire_ball | Elemental (Fire) | ? | 30.000 (50.000 carregada) | AoE raio 6: 100 mágico + 30 fogo; carregada raio 12: 250 + 60 | fire, aoe |
| healing | Elemental (Recovery) | ? | 100 MP por PV curado | Cura 50 PV (mastery: 100 ou 25% do máx.) em si ou no alvo | heal, recovery |
| fire_bolt | Espiritual | Intermediário | 1.000 | Projétil 40 dano, incendeia 3x3; exige Medium Flame Spirit; cast 40->20 ticks | fire, projectile, spirit |
| hellfire | Espiritual | Maior | 45.000 | Esfera de fogo 5x5, 200 dano (mastery 300, 10x10); exige Greater Flame Spirit | fire, aoe, spirit |
| summon_medium_elemental | Invocação (espiritual) | Médio | 3.000 + upkeep 50 MP/s | Invoca 1 de 5 espíritos (Salamander, Aqua Frog...); cast 100 ticks | summon, spirit |
| summon_greater_elemental | Invocação | Maior | 3.000, cast 100 ticks | Espírito interno: Ifrit, Undine, Sylphide, Akash, War Gnome | summon, spirit |
| darkness_cannon | Espiritual | Maior | ? (página não lida) | Projétil de trevas | dark, projectile |
| divine_*(inventada) | Divina | -- | 0 | Sem equivalentes no mod; ver Q15 | holy |

Custos em escala do mod (milhares de MP, pois o MP é alto); usar escala própria do jogo em `balance.json`.
