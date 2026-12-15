# Nomeação (naming)

Fonte: wiki "Naming" (https://tensura.wiki.gg/wiki/Naming) e "Races/Alignment". Números = mod; o contexto de magicula/evolução também é do anime (conhecimento geral, marcado).

## Custo (em MP/AP, proporcional ao EP base do alvo)
- **Subdue (-)**: 0,5x do EP base; alvo ganha EP igual ao custo; sem perda permanente.
- **Evolve (=)**: 1,5x; 20% de chance de reduzir permanentemente o MP ou AP máximo base de quem nomeia.
- **Endow (+)**: 9x; 50% de chance dessa perda permanente.
- Tetos padrão: custo 3.000.000, ganho do alvo 1.000.000.
- Pagamento: alinhamento padrão paga MP primeiro e depois AP; outros alinhamentos pagam só MP.

## Efeitos
- Alvo vira domado/subordinado e é curado. Requisito: alvo com <25% PV (configurável) ou Fear; ignorado se o alvo tem <1% do seu EP. Alvo já domado não pode ser nomeado.
- Evolve e Endow **evoluem** o alvo se houver evolução disponível (jogadores só até antes da penúltima evolução, sem exigir despertar). Evoluções forçadas: Ogro -> Kijin -> Oni místico.
- Endow em jogador dá 50% de chance de pontos de aprendizado (25-100) em skills não aprendidas.
- Quando um jogador é nomeado, o "dono" pode drenar almas para o despertar de Rei Demônio.
- Anime (não wiki, dúvida): nomear gasta magicula do nomeador, que fica exausto/dorme; o nomeado evolui e fica ligado ao nomeador.

## Proposta para o jogo (a decidir, ver tasks/questions.md)
`naming.cost_multiplier = {subdue: 0.5, evolve: 1.5, endow: 9}` x EP do alvo, `naming.permanent_loss_chance = {evolve: 0.2, endow: 0.5}`, `naming.hp_threshold = 0.25`, tetos em dados.
