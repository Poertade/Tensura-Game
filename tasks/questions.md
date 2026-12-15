# Perguntas pendentes ao usuário

Formato: `- [ ] Qx (quem perguntou) pergunta — recomendação`

- [x] Q1–Q10 respondidas em 2026-12-15 (aceitas as recomendações); ver `docs/decisions.md`.
- [ ] Q11 (pesquisador) No mod EP não é gasto (é o nível e a reserva MP/AP). Manter o design do prompt (EP total acumulado + carteira de EP gastável)? — recomendo sim: `ep_total` nunca cai ao gastar; `ep_wallet` é gasto.
- [ ] Q12 (pesquisador) Taxa de ganho de EP: usar a da wiki (3% do EP do alvo, -1%/múltiplo, teto -90%) ou taxa maior para ritmo incremental? — recomendo começar com a da wiki em `balance.json` e ajustar.
- [ ] Q13 (pesquisador) Resistência: mod usa Resistência (metade/anula <50% PV) e Nulificação; jogo usa pontos. Inteiros, teto 4, imunidade como flag separada, penetração reduz pontos efetivos? — recomendo sim.
- [ ] Q14 (pesquisador) Nomeação: adotar custos do mod (0,5x/1,5x/9x do EP do alvo, perda permanente 20%/50%)? A perda permanente entra na v1? — recomendo adotar custos e adiar a perda permanente.
