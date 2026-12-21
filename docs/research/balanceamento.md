# Relatório de balanceamento (gerado por `npm run balance`)

Modelo: bate-leve contínuo (65% do tempo) vs. todos os ataques do inimigo (60% do tempo). `resistance_base` = 0.5, pontos limitados a -3..10. PV do jogador sem melhorias de EP.

## 1. Ladder de equipamento (conjunto completo)

| conjunto | DPS leve | res. físico | dano recebido | PV | PV efetivo |
|---|---|---|---|---|---|
| sem equip. | 28.6 | 0 | 1.000× | 100 | 100 |
| clava goblin + junco | 31.4 | 1 | 0.500× | 110 | 220 |
| baixo magisteel | 39.7 | 2 | 0.250× | 110 | 440 |
| alto magisteel | 47.6 | 3 | 0.125× | 120 | 960 |
| mithril | 57.1 | 4 | 0.063× | 130 | 2080 |
| orichalcum | 63.9 | 4 | 0.063× | 140 | 2240 |
| puro magisteel | 66.7 | 5 | 0.031× | 150 | 4800 |
| adamantita | 88.9 | 6 | 0.016× | 180 | 11520 |
| hihiirokane | 127 | 9 | 0.016× | 290 | 18560 |

## 2. Confrontos: tempo para matar vs. tempo para morrer (s)
Razão = sobrevivência ÷ tempo de abate; <1 = perde, 1–3 = luta apertada, >10 = trivial.

| inimigo | PV | DPS | sem equip. | baixo magisteel | mithril | puro magisteel | adamantita | hihiirokane |
|---|---|---|---|---|---|---|---|---|
| cave_bat | 30 | 5.0 | 1.6/33.3 (20.6) | 1.2/147 (126) | 0.8/693 (858) | 0.7/1600 (2311) | 0.5/3840 (7396) | 0.4/6187 (17022) |
| goblin_scout | 40 | 5.0 | 2.2/33.3 (15.5) | 1.6/147 (94.6) | 1.1/693 (644) | 0.9/1600 (1733) | 0.7/3840 (5547) | 0.5/6187 (12766) |
| bog_slime | 55 | 3.6 | 5.9/46.7 (7.9) | 4.3/205 (48.1) | 3.0/971 (328) | 2.5/2240 (882) | 1.9/5376 (2824) | 1.3/8661 (6499) |
| giant_frog | 70 | 4.4 | 3.8/38.1 (10.1) | 2.7/168 (61.8) | 1.9/792 (420) | 1.6/1829 (1132) | 1.2/4389 (3622) | 0.8/7070 (8337) |
| hobgoblin | 90 | 10.0 | 9.7/16.7 (1.7) | 7.0/73.3 (10.5) | 4.8/347 (71.5) | 4.2/800 (193) | 3.1/1920 (616) | 2.2/3093 (1418) |
| stone_golem | 220 | 9.0 | 47.4/18.5 (0.4) | 34.1/81.5 (2.4) | 23.7/385 (16.3) | 20.3/889 (43.8) | 15.2/2133 (140) | 10.7/3437 (322) |
| goblin_king ★ | 600 | 12.2 | 64.6/13.7 (0.2) | 46.5/60.1 (1.3) | 32.3/284 (8.8) | 27.7/656 (23.7) | 20.8/1574 (75.8) | 14.5/2536 (174) |
| plateau_ogre ★ | 1000 | 16.7 | 215/10.0 (0.0) | 155/44.0 (0.3) | 108/208 (1.9) | 92.3/480 (5.2) | 69.2/1152 (16.6) | 48.5/1856 (38.3) |
| bog_queen ★ | 1300 | 12.6 | 140/13.2 (0.1) | 101/58.0 (0.6) | 70.0/274 (3.9) | 60.0/633 (10.5) | 45.0/1519 (33.7) | 31.5/2447 (77.7) |
| ancient_golem ★ | 2000 | 19.1 | 431/8.7 (0.0) | 310/38.4 (0.1) | 215/181 (0.8) | 185/419 (2.3) | 138/1004 (7.3) | 96.9/1618 (16.7) |

Formato: `abate/sobrevive (razão)`.

## 2b. Chefes no equipamento esperado, por base de resistência do jogador
Equipamento esperado = o que o jogador consegue fabricar ao chegar ao chefe (mithril exige a pérola da Rainha; orichalcum/puro exigem o núcleo do Golem). Alvo de design: razão ≈ 1,5–3 (difícil, mas vence com esquiva e skills).

| chefe | equip. esperado | base 0.5 | base 0.7 | base 0.8 | base 0.85 |
|---|---|---|---|---|---|
| goblin_king | baixo magisteel | 1.3 (60.1s/46.5s) | 0.7 (30.7s/46.5s) | 0.5 (23.5s/46.5s) | 0.4 (20.8s/46.5s) |
| plateau_ogre | alto magisteel | 0.7 (96.0s/129s) | 0.3 (35.0s/129s) | 0.2 (23.4s/129s) | 0.2 (19.5s/129s) |
| bog_queen | alto magisteel | 1.5 (127s/84.0s) | 0.5 (46.1s/84.0s) | 0.4 (30.9s/84.0s) | 0.3 (25.8s/84.0s) |
| ancient_golem | mithril | 0.8 (181s/215s) | 0.2 (47.2s/215s) | 0.1 (27.7s/215s) | 0.1 (21.7s/215s) |

| conjunto | PV efetivo (base 0.5) | PV efetivo (base 0.7) | PV efetivo (base 0.8) | PV efetivo (base 0.85) |
|---|---|---|---|---|
| sem equip. | 100 | 100 | 100 | 100 |
| clava goblin + junco | 220 | 157 | 138 | 129 |
| baixo magisteel | 440 | 224 | 172 | 152 |
| alto magisteel | 960 | 350 | 234 | 195 |
| mithril | 2080 | 541 | 317 | 249 |
| orichalcum | 2240 | 583 | 342 | 268 |
| puro magisteel | 4800 | 892 | 458 | 338 |
| adamantita | 11520 | 1530 | 687 | 477 |
| hihiirokane | 18560 | 2465 | 1106 | 769 |

## 3. Economia de EP

Melhoria de PV/MP: custo 5·1.15^nível. EP total X compra ≈ `ln(1+X·0.15/5)/ln(1.15)` níveis em **cada** atributo.

| inimigo | EP base | EP/abate (epTotal 0) | (100) | (1000) | (10000) | abates p/ 500 EP (de 0) |
|---|---|---|---|---|---|---|
| cave_bat | 90 | 2.7 | 2.7 | 2.4 | 0.3 | 190 |
| goblin_scout | 100 | 3.0 | 3.0 | 2.7 | 0.3 | 171 |
| bog_slime | 80 | 2.4 | 2.4 | 2.1 | 0.2 | 215 |
| giant_frog | 150 | 4.5 | 4.5 | 4.2 | 1.5 | 113 |
| hobgoblin | 400 | 12.0 | 12.0 | 11.8 | 9.0 | 42 |
| stone_golem | 600 | 18.0 | 18.0 | 17.8 | 15.1 | 28 |
| goblin_king | 3000 | 90.0 | 90.0 | 90.0 | 87.3 | 6 |
| plateau_ogre | 6000 | 180 | 180 | 180 | 178 | 3 |
| bog_queen | 9000 | 270 | 270 | 270 | 267 | 2 |
| ancient_golem | 15000 | 450 | 450 | 450 | 450 | 2 |

EP total dos 4 chefes (1ª morte, sem decaimento): **990** → 24 níveis por atributo. Evoluções de equipamento custam 450 e 1500 EP (carteira).

| EP acumulado | níveis por atributo | PV de EP (+10/nível) |
|---|---|---|
| 50 | 6 | 60 |
| 200 | 13 | 130 |
| 500 | 19 | 190 |
| 1000 | 24 | 240 |
| 2000 | 29 | 290 |
| 5000 | 35 | 350 |

## 4. Custo bruto de fabricação (matéria-prima)

| item | efeito | matéria-prima |
|---|---|---|
| goblin_club | dano ×1.1 | 3 wood, 1 stone |
| reed_armor | res.fís 1, PV +10 | 6 reed, 4 fiber |
| low_magisteel_katana | dano ×1.25 | 4 ore, 2 peat, 1 wood |
| low_magisteel_armor | res.fís 2, PV +10 | 10 ore, 5 peat, 2 fiber |
| high_magisteel_katana | dano ×1.5 | 8 ore, 2 peat, 2 crystal, 1 wood |
| high_magisteel_armor | res.fís 3, PV +20 | 20 ore, 5 peat, 5 crystal, 2 fiber |
| mithril_katana | dano ×1.7 | 12 ore, 2 peat, 2 crystal, 2 queen_pearl, 1 wood |
| mithril_armor | res.fís 4, PV +30 | 30 ore, 5 peat, 5 crystal, 5 queen_pearl, 2 fiber |
| orichalcum_katana | dano ×1.9 | 12 ore, 2 peat, 2 crystal, 2 ancient_core, 1 wood |
| orichalcum_armor | res.fís 4, PV +40 | 30 ore, 5 peat, 5 crystal, 5 ancient_core, 2 fiber |
| pure_magisteel_katana | dano ×2.1 | 16 ore, 2 peat, 8 crystal, 2 ancient_core, 1 wood |
| pure_magisteel_armor | res.fís 5, PV +50 | 40 ore, 5 peat, 20 crystal, 5 ancient_core, 2 fiber |
| adamantite_katana | dano ×2.8 | 1 adamantite_katana |
| adamantite_armor | res.fís 6, PV +80 | 1 adamantite_armor |
| hihiirokane_katana | dano ×4 | 1 hihiirokane_katana |
| hihiirokane_armor | res.fís 8, PV +150 | 1 hihiirokane_armor |

