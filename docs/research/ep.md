# EP (Existence Points)

Fonte: wiki "EP, Magicule, Aura" (https://tensura.wiki.gg/wiki/EP,_Magicule,_Aura; "Existence Points" redireciona para ela). Mod Tensura: Reincarnated.

## O que é
- EP = magicula máxima (MP) + aura máxima (AP). O que se gasta em habilidades são MP/AP **atuais**; gastar não reduz o EP base (a evolução de raça checa só o EP máximo base).
- Aura regenera ~5 por 0,5 s; magicula depende da magicula ambiente da área (e do sono).

## Ganho ao matar
- Taxa inicial: **3% do EP do alvo**. Para cada múltiplo inteiro do EP do alvo que o jogador já tem como EP máximo base, o ganho cai 1 ponto percentual, até -90%.
  - Exemplo da wiki: jogador 3.000, alvo 1.000 -> 3 múltiplos -> 3% sobre 970 = 29,1 EP.
- Mobs de spawner/trial spawner valem 10% do EP usual; mobs invocados por Tensura não dão EP.
- Divisão MP/AP: alinhamento padrão = 2/3 aura + 1/3 magicula; majin/sagrado/caos = 2/3 magicula + 1/3 aura.
- Morte comum: perde 5% do EP máximo base (gamerule `epDeathPenalty`).

## Uso (no mod)
- EP em si não é moeda: ele é o "nível" (evolução de raça por limiares de EP, p.ex. Goblin->Hobgoblin 2K, Humano->Iluminado 100K, Deus Slime 2M) e a reserva MP/AP que paga habilidades.
- Duvida: o prompt do jogo (seção 10) faz EP ser **gasto** em skills/PV/magicula/aura/subordinados; isso é adaptação (no mod EP não é gasto). Ver tasks/questions.md.

## Proposta para data/balance.json (jogo)
Separar dois valores: `ep_total` (acumulado, "nível", define evolução e redução de ganho) e `ep_wallet` (saldo gastável).
```
gain = mob_ep * kill_rate * (1 - min(max_reduction, step * floor(player_ep_total / mob_ep)))
```
Parâmetros: `ep.kill_rate = 0.03`, `ep.reduction_step = 0.01`, `ep.max_reduction = 0.9`, `ep.spawner_multiplier = 0.1`, `ep.summoned_multiplier = 0`, `ep.death_penalty = 0.05` (opcional), `ep.split_default = {aura: 2/3, magicule: 1/3}`.
Gasta-se de `ep_wallet`; `ep_total` nunca diminui ao gastar (espelha a wiki). Com 3%, o jogo incremental precisa de EP de inimigos altos ou `kill_rate` maior; ajustar só por dados.
