# Ferramenta própria de personagens ("Ateliê") — proposta

Síntese das pesquisas (`ferramentas_graficos_{git,web}.md`, `blocos_ferramenta_git.md`, `tecnicas_ferramenta_web.md`) e do veredito do juiz (`veredito_juiz*.md`). **Proposta; nada aqui está aprovado.** Princípio: nenhuma ferramenta externa entrega o estilo (2D chapado, tinta, mechas duras). Então construímos o motor de desenho e pegamos emprestado só blocos de geometria e de IO.

## O que pegamos de cada ferramenta analisada
| Origem | Ideia aproveitada | Como entra |
|---|---|---|
| tiny-sdf (BSD-2) | EDT do alfa → contorno único de largura variável, junções limpas | `tinta_lib.mjs` (código nosso, ~40 linhas) |
| perfect-freehand (MIT) | mecha como fita com perfil de largura e ponta | `mecha_lib.mjs` (~12 linhas, parâmetros em dados) |
| three-vrm springbone (MIT) | cadeia verlet para cabelo/cauda | `mola.ts` + `MeshRope` do Pixi |
| ag-psd + fflate (MIT) | importar peças do Krita/Photoshop (PSD/ORA) | `tools/ora_to_parts/`, só quando houver arte do usuário |
| Krita (via usuário) | peças desenhadas à mão (maior teto de qualidade) | entrada opcional da ferramenta |
| VRoid/three-vrm | render 3D toon | **fora** por ora (3D suave contraria as referências; Q34) |
| pixi-filters | luz de cena | só no fim, se aprovado (Q31) |
| Xrd/DST/Cuphead (técnicas) | 3 tons por material, realce em forma, 1 contorno, boil só na linha, peças por direção | regras de `tecnicas_ferramenta_web.md` viram parâmetros e lint |

## Arquitetura (pipeline em 6 estágios, tudo em Node, sem GPU)
1. **Peças em dados** (`data/art/parts/*.json`): cada peça é um conjunto de formas vetoriais (ou PNG importado de ORA) com `layer`, `z` por direção, `pivot`, `mirror_safe`, `tint_slot`. Rig separado da arte (como `bank`/`build` do DST).
2. **Geradores paramétricos**: `mecha_lib` (cabelo: nº de mechas, raiz, bojo, ponta, chama, camadas back/side/front), `olho` (duas elipses de pálpebra, íris cortada, 2 brilhos, pupila: círculo/cruz), `roupa` (babado, botão, costura, meia). Parâmetros em `data/art/archetypes/*.json`.
3. **Compositor**: monta as camadas da direção (S, E, N; W = espelho com sombra/realce recomputados), gera tons a partir da cor base (matiz/saturação/valor, não tingimento de PNG) → personalização por dados (cabelo, pele, olhos) preservada.
4. **Tinta**: EDT sobre a união do alfa → um contorno único, espessura variável (mais grossa no lado da sombra), luz de borda opcional.
5. **Papel/boil** (opcional, só linha): 3 variantes de ruído de linha, 8–12 fps no render.
6. **Exportação + lint**: PNG 2×, âncora fixa (pés x=64, y≈185), atlas, e `sprite_lint` automático (largura de linha, halo de alpha, ≤ 24 cores, olho ≥ N px, contraste de valor por cor de cabelo/pele, paridade das 4 direções). O lint é o "juiz automático"; o juiz humano-agente continua para o olhar.

## Papéis dos agentes
- **artista**: usa a ferramenta para gerar esboços em rodadas; nunca aprova.
- **juiz (10×)**: julga cada rodada com painel lado a lado e medições; alimenta a lista "o que mudar".
- **pesquisadores**: mantêm as pesquisas e levantam novas técnicas quando o juiz travar num critério.
- **programador**: transforma os scripts em módulos testados (`tools/art/*`, `src/render/*`) com testes e dados validados por schema.
- **usuário**: único que aprova arte; decide as perguntas Q28–Q39.

## Fases (cada uma termina com esboço para o usuário)
1. `tinta_lib` + `mecha_lib` plugados no `personagem_flat` (jogador, vista S) → rodada 2 do juiz.
2. Direções E/N/W e as 6 combinações de cabelo/cor/pele por dados; `sprite_lint`.
3. Arquétipos de NPC humanoide e atarracado (goblins) com a mesma ferramenta.
4. Animação por peças (andar/atacar) + mola de cabelo/cauda no Pixi.
5. Só então migrar o jogo (trocar PNGs aprovados, `data/assets.json`), com aprovação do usuário.

## Riscos honestos
- O estilo novo difere dos NPCs aprovados (contorno mais fino, mais detalhe): decidir se migra tudo ou só o jogador.
- Olho legível a 1× pede proporção ~6 cabeças ou olho exagerado (Q35).
- Tudo que dependa de "gosto" (rosto, mechas) ainda exige rodadas de juiz + usuário; a ferramenta reduz custo, não elimina a decisão estética.
- Dependências novas só com aprovação (Q31, Q39).
