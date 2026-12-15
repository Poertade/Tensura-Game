# Decisões técnicas

Formato: data · decisão · motivo. Decisões de design (não triviais) só entram aqui depois de aprovadas pelo usuário.

## 2026-12-15
- **Linguagem/stack (proposta, aguardando o usuário):** TypeScript + Vite + PixiJS (render 2D com profundidade). Motivo: JSON e hot reload nativos, validação com Ajv, CI trivial, amigos jogam abrindo um link, co-op por WebSocket sem mudar de stack, testes automáticos fáceis num agente na nuvem. Alternativa: Godot 4.
- **Validador:** Ajv (JSON Schema draft-07) + palavras-chave próprias `x-text-key` (chave deve existir em `data/text/pt-BR/`) e `x-ref` (id deve existir na coleção apontada). Mapeamento arquivo→schema em `schemas/manifest.json`.
- **Pastas de dados:** `data/enemies/` para inimigos (o exemplo do prompt); `data/monsters/` fica para monstros domáveis/recrutáveis (seção 13), a decidir.
- **Lint:** por ora `tsc --noEmit`; ESLint entra junto com o código do jogo.
- **Git LFS:** adiado até haver assets binários grandes.
- **Hook de commit:** `.githooks/pre-commit` roda `validate:data` (ativado por `npm install`).

## 2026-12-15 (respostas do usuário: "aceitar recomendações")
- **Aprovado:** TypeScript + Vite + PixiJS, só PC (navegador); câmera 2D com profundidade, projeção 2:1, tile 64x32; barra única 1–9; sem ganho offline na fatia mínima; `break_infinity.js` para EP e custos; raças iniciais Slime/Humano/Goblin; co-op depois da fatia mínima; PR e merge no `main` com CI verde autorizados.
- **Resistências (fatia mínima):** pontos inteiros de -3 a +10 em `balance.json`; imunidade como flag separada (ainda não implementada). Pesquisa do mod sugere teto 4 (Q13 em `tasks/questions.md`).
- **EP:** `ep_kill_fraction = 1` em `balance.json` é PROVISÓRIO. A pesquisa (`docs/research/ep.md`) mostra que o mod usa outra regra; aguarda Q11/Q12.
- **Simulação:** `src/sim` é pura (sem DOM, sem aleatoriedade), passo fixo de 1/60 s, para permitir servidor autoritativo no co-op.
- **Mapa:** já dividido em chunks (`chunk_size` em `data/maps/*.json`), carregamento sob demanda fica para a fase do mapa grande.
- **Dados novos:** `player.json`, `upgrades.json` (curvas `exponential`/`linear` em `schemas/curve.schema.json`), `maps/`. Textos com placeholders `{nome}`; teste garante que toda chave `t("...")` do código existe.
- **Recarga a quente:** `src/data/loader.ts` mantém um objeto único atualizado via HMR do Vite.
