# Tensura (jogo privado) — regras para qualquer agente

Jogo incremental + RPG de ação + city builder baseado em *Tensei Shitara Slime Datta Ken* / mod Tensura: Reincarnated. Uso privado: não copie arte, som ou código de terceiros (referência de design apenas).

## Regras
- Dúvida de design/escopo → registre em `tasks/questions.md`; o agente principal leva ao usuário em lote. Não decida sozinho.
- Código e ids em inglês (snake_case nos dados); textos, docs e conversa em pt-BR.
- Código implementa mecânicas; **dados definem conteúdo e números** (`data/*.json`, schema em `schemas/`). Nenhum texto visível no código: tudo em `data/text/pt-BR/*.json` por chave.
- Referências entre dados por `id`. Novo tipo de dado = schema + linha em `schemas/manifest.json`.
- Arte só entra com aprovação do usuário (`assets/sketches/` → `assets/approved/` + `data/assets.json`). Sem arte aprovada, use placeholder.
- Implemente só a fase atual (ver `docs/design/prompt-original.md`, seção 14). Não invente sistemas.
- Antes de commit/merge: `npm run check` (validador, tipos, testes). CI verde → merge.
- Respostas curtas; pesquisa vira resumo em `docs/research/`; tarefa repetida vira ferramenta em `tools/`.
- Agentes se comunicam por arquivo: `npm run agent-msg -- --to <agente> --id <id> --task "..."`.

## Índice
- `docs/design/prompt-original.md` — especificação original completa
- `docs/decisions.md` — decisões técnicas · `docs/ideias.md` — ideias propostas
- `docs/research/` — resumos da wiki/referências · `docs/design/` — design adaptado
- `tasks/` — caixas de entrada (`pesquisador-git`, `pesquisador-externo`, `juiz`, `programador`, `artista`) e `questions.md`
- `.claude/agents/` — papéis dos subagentes
