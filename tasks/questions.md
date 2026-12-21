# Perguntas pendentes ao usuário

Formato: `- [ ] Qx (quem perguntou) pergunta — recomendação`

- [x] Q1–Q10 respondidas em 2026-12-15 (aceitas as recomendações); ver `docs/decisions.md`.
- [x] Q11 (pesquisador) No mod EP não é gasto (é o nível e a reserva MP/AP). Manter o design do prompt (EP total acumulado + carteira de EP gastável)? — recomendo sim: `ep_total` nunca cai ao gastar; `ep_wallet` é gasto.
- [x] Q12 (pesquisador) Taxa de ganho de EP: usar a da wiki (3% do EP do alvo, -1%/múltiplo, teto -90%) ou taxa maior para ritmo incremental? — recomendo começar com a da wiki em `balance.json` e ajustar.
- [ ] Q13 (pesquisador) Resistência: mod usa Resistência (metade/anula <50% PV) e Nulificação; jogo usa pontos. Inteiros, teto 4, imunidade como flag separada, penetração reduz pontos efetivos? — recomendo sim.
- [ ] Q14 (pesquisador) Nomeação: adotar custos do mod (0,5x/1,5x/9x do EP do alvo, perda permanente 20%/50%)? A perda permanente entra na v1? — recomendo adotar custos e adiar a perda permanente.
- [x] Q15 (pesquisador) Lendárias (Ultimate) e magias divinas não existem no mod (wiki: "não implementadas"/sem escola). Posso propor conteúdo original (ex.: Lendárias = evoluções das Únicas; Divinas = poder escala com Fé) para o design? — recomendo sim, marcado como "original do jogo".
- [x] Q16 (pesquisador) Custos de MP do mod (aquisição 100/1.000/50.000, magias 1.000 a 45.000) são enormes. Usar escala própria do jogo em `balance.json` (ou números do mod)? Skills têm custo de aquisição em EP/pontos de aprendizado? — recomendo escala própria + pontos de aprendizado/mastery como no mod.
- [ ] Q17 (pesquisador) Espirituais "quase sem custo de magicula" (prompt) contradiz o mod (custo alto + espírito). Seguir o prompt (custo baixo, limitado pelo espírito)? — recomendo sim.
- [x] Q18 (pesquisador) Aura (AP) regenera sozinha ou só pela conversão Battlewill (1% MP/1,5 s)? — recomendo regeneração própria lenta + conversão como skill.

_Respondidas em 2026-12-15 (usuário): Q11/Q12 (EP da wiki, total + carteira), Q15 (conteúdo original p/ Lendárias e Divinas), Q16 (escala própria), Q18 (aura regenera + skill de conversão). Pendentes: Q13 (teto de resistência: jogo usa -3..+10, mod sugere 4), Q14 (nomeação), Q17 (custo das espirituais)._
- [ ] Q19 (pesquisador) Construção: posicionamento em grade isométrica com `footprint` (não livre como DST) e estações com tiers por raio? — recomendo sim.
- [ ] Q20 (pesquisador) Inventário: N slots com pilhas, separado da barra 1–9; ferramentas com durabilidade e sem reparo na v1? — recomendo sim.
- [ ] Q21 (pesquisador) Recursos: renováveis reaparecem por tempo (`respawn_s`), minério finito por chunk? — recomendo sim.
- [ ] Q22 (pesquisador) Vila: o jogador constrói a própria vila (o mod só gera vilas prontas); moradores chegam por reputação + vagas em casas? — recomendo sim.
- [ ] Q23 (pesquisador) Reputação por facção com marcos ±50/±100 da wiki (desconto 0,5%/ponto)? — recomendo sim, números em `balance.json`.
- [ ] Q24 (pesquisador) NPC domado/nomeado perde comércio (como o anão) e passa a trabalhar na vila? — recomendo sim.
- [ ] Q25 (pesquisador) Primeiro minijogo da pesquisa: Ritmo de forja (ver `docs/research/pesquisa_minijogos.md`)? — recomendo sim.
- [x] Q26 (respondida na Fase 10: moeda "marco de cinza" + loja do Odo) Moeda: o jogo ainda não tem moeda. A cidade usa escambo (diálogos de troca). Criar uma moeda/loja de verdade (ex.: “marcos de cinza”) nas próximas fases? — recomendo adiar até as facções/reputação (Q23).
- [x] Q27 (respondida na Fase 10: 3 facções, reputação -100..100) Facções: Cinzalto é neutra e não há facções nem reputação ainda. Definir 2–3 facções e a reputação (marcos ±50/±100 da wiki) numa fase própria? — recomendo sim, depois dos trabalhos de morador.
- [ ] Q28 (pesquisador-externo) Aceita o caminho "VRoid Studio (usuário monta o personagem) + render toon automático pelo agente" para jogador/NPCs humanoides, mesmo com cara de 3D recortado? — recomendo sim, piloto com o jogador (ver `docs/research/ferramentas_graficos_web.md`).
- [ ] Q29 (pesquisador-externo) Você tem PC com GPU/Windows para rodar VRoid Studio e, se quiser, Krita ou um gerador de IA local, e entregar `.vrm`/`.ora` ao agente? — preciso saber para escolher entre as opções 1, 2 e 4.
- [ ] Q30 (pesquisador-externo) Liberar na rede da sessão os hosts oficiais (vroid.com, krita.org, esotericsoftware.com, docs.blender.org, vrm.dev, huggingface.co, itch.io) para conferir preços/licenças no texto oficial? — recomendo liberar vroid.com e vrm.dev primeiro.
- [ ] Q31 (pesquisador-git) Aprova instalar `pixi-filters` (MIT, 1 filtro por camada de entidades, ligável por flag) como dependência do jogo para contorno e luz de borda em runtime, sem esperar o piloto VRM? — recomendo sim, medir com 80 sprites (ver `docs/research/ferramentas_graficos_git.md`).
- [ ] Q32 (juiz) O jogo aceita vista frontal + espelho (ou 3 direções) em vez de S/N/E/W completos? A referência 1 é só frontal; isso reduz muito o custo da via Krita/ORA — recomendo sim para o piloto.
- [ ] Q33 (juiz) A personalização atual (6 cabelos × 8 cores × 14 peles, camadas tingíveis) é obrigatória no estilo novo? Render 3D assado não a preserva — recomendo manter só cor de cabelo/pele no piloto.
- [ ] Q34 (juiz) Aceita que o render 3D toon (VRoid) tenha cara diferente das referências 2D chapadas, ou o alvo é 2D chapado (gerador melhorado/Krita)? — recomendo mirar 2D chapado primeiro (ver `docs/research/veredito_juiz.md`).
