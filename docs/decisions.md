# Decisões técnicas

Formato: data · decisão · motivo. Decisões de design (não triviais) só entram aqui depois de aprovadas pelo usuário.

## 2026-12-15
- **Linguagem/stack (proposta, aguardando o usuário):** TypeScript + Vite + PixiJS (render 2D com profundidade). Motivo: JSON e hot reload nativos, validação com Ajv, CI trivial, amigos jogam abrindo um link, co-op por WebSocket sem mudar de stack, testes automáticos fáceis num agente na nuvem. Alternativa: Godot 4.
- **Validador:** Ajv (JSON Schema draft-07) + palavras-chave próprias `x-text-key` (chave deve existir em `data/text/pt-BR/`) e `x-ref` (id deve existir na coleção apontada). Mapeamento arquivo→schema em `schemas/manifest.json`.
- **Pastas de dados:** `data/enemies/` para inimigos (o exemplo do prompt); `data/monsters/` fica para monstros domáveis/recrutáveis (seção 13), a decidir.
- **Lint:** por ora `tsc --noEmit`; ESLint entra junto com o código do jogo.
- **Git LFS:** adiado até haver assets binários grandes.
- **Hook de commit:** `.githooks/pre-commit` roda `validate:data` (ativado por `npm install`).
