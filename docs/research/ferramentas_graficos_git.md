# Ferramentas do GitHub para melhorar personagens e NPCs

Pesquisador-git, 2026-12-21. Complementa `ferramentas_graficos_web.md` (pesquisador-externo, mesma conclusão no topo) e `estilo_papel_2d.md`. Critérios do juiz: `criterios_juiz.md`.

## Limites e método
- Busca via `gh api search/repositories` (metadados: licença, estrelas, último push) e `raw.githubusercontent.com` (READMEs). A API `repos/<dono>/<repo>` e o `gh` com autenticação ficam bloqueados para repositórios fora da sessão; usei só busca e raw. `npm view` e PyPI funcionam; `unpkg`, `jsdelivr`, `huggingface`, `download.blender.org` e `itch.io` não.
- Provas rodaram em pasta temporária do scratchpad (nada instalado no repo), com Chromium + SwiftShader (sem GPU), que é o nosso container.
- Modelo `.vrm` de teste: o exemplo público do próprio repositório do three-vrm, baixado só para a prova, **nunca copiado para o repo**. Arte de terceiros não entra no jogo.
- Diagnóstico honesto: o gargalo do nosso visual não é pós-processo, é o **desenho de base** (mechas, olhos, faixas de sombra). Ferramenta de filtro sozinha não fecha a distância até as referências; só a render 3D toon ou arte feita por pessoa/IA fecha.

## Ranking

### 1. `three` + `@pixiv/three-vrm` (render toon 3D para sprites 4 direções) — PROVA RODOU
- Repo: `pixiv/three-vrm` (MIT, ~2,4 mil estrelas, push 2026-12-15, v3.6.1; peer `three >=0.137`). `three` também MIT. Material MToon (cel-shading por faixa, contorno, luz de borda, matcap, spring bones de cabelo/saia).
- Pipeline: `tools/render_vrm/` (Node + Playwright, que já usamos) abre página com `three` + three-vrm, câmera ortográfica, fundo transparente, renderiza S/N/E (W = espelho) em 2x, grava em `assets/sketches/`; aprovação do usuário move para `assets/approved/` + `data/assets.json`. Papel (grain, borda irregular, sombra de contato) continua sendo o passe que já temos em `papel_lib.mjs`, aplicado depois.
- Prova mínima: carreguei um VRM 1.0 de exemplo, pose A por script (osso `upperArm`), 4 ângulos, 256x384, ortográfica, contorno MToon ligado em 20 materiais (largura mundial 0,0035). Tempo: **~2 s no total** em SwiftShader, sem erros. Saída: cabelo em mechas com volume e franja, olhos com várias camadas, cel-shading e rim claros já na primeira tentativa; reduzido a 128x192 ainda lê bem. Muito mais perto das referências do que o vetor procedural nos critérios 2, 3 e 5.
- Falta ajustar (não é bloqueio): contorno ficou fino demais nessa largura (aumentar ou fazer contorno em espaço de tela por passe de borda de profundidade/normal); camadas tingíveis do jogo (cabelo, roupa) exigem passes de máscara por material ou variantes por troca de cor do material; poses de andar/ataque por script sobre o humanoide VRM (sem Mixamo; ver restrições no doc web).
- Licença: ferramenta MIT; cada modelo tem a sua (campos VRM). Para uso privado com modelo feito pelo próprio usuário no VRoid Studio, sem problema. Não usar modelos de terceiros sem licença registrada.
- Riscos: 3D "plástico" se contorno/grain forem mal ajustados; só serve para humanoides (monstros atarracados e goblins ficam com o caminho 2D atual ou com Blender); exige o usuário criar o `.vrm` (VRoid Studio só roda em Windows/macOS); chifre e cauda exigem edição fora do VRoid.
- Critério 8 do juiz: **9/10** (roda hoje no container, variações por dados).

### 2. `pixi-filters` (contorno, bisel como luz de borda, glow, gradiente) — PROVA RODOU
- Repo: `pixijs/filters` (MIT, ~1,2 mil estrelas, release 6.1.5 em 2025-11-29, push 2026-12-09; peer `pixi.js >=8`). Já citado em `estilo_papel_2d.md`; aqui é a prova.
- Como entra: `npm i pixi-filters` no repo (pedir aprovação; hoje só `pixi.js` é dependência). Importar só os módulos usados (`OutlineFilter`, `BevelFilter`, `DropShadowFilter`/glow, `ColorGradientFilter`) para não inflar o bundle; um filtro por camada de entidades, não por sprite.
- Prova: no sprite atual do jogador (aprovado), 5 variantes lado a lado (sem filtro, contorno, bisel+contorno, glow rosado+contorno, gradiente de cena+contorno), Pixi 8 em SwiftShader, sem erro. Bisel dá uma luz de borda legível; glow colorido simula rim; gradiente vertical escurece os pés.
- Limite honesto: melhora critérios 1 (só com contorno único de largura fixa) e 5 (rim, faixa extra), **não** cabelo nem rosto. Contorno em tempo real vaza entre sprites que se tocam e ruído em sprites tingidos; para qualidade final, assar o contorno no PNG (render 3D já faz isso).
- Critério 8: 10/10, ganho moderado, esforço baixo.

### 3. OpenBone (rig 2D por peças com malha, física e MCP) — NÃO RODEI (só leitura de README/npm)
- Repo: `UXCentury/open-bone` (MIT, ~85 estrelas, push 2026-12-19; v0.4.21). `@openbone/pixi` (MIT, peer `pixi.js ^8`), `@openbone/runtime`, servidor MCP (`npx -y @openbone/mcp`) para o agente editar. Estilo Spine: ossos, malhas deformáveis, IK, constraints de física (cabelo, saia, cauda), skins, atlas.
- Como entra: peças em PNG (cabeça, cabelo frente/trás, tronco, braços, cauda) viram um `.obone`; o jogo carrega com `@openbone/pixi` no lugar do sprite único. Resolve o "marionete de papel" do DST: cabelo e cauda balançam por física, squash/stretch por animação.
- Prós: licença livre ponta a ponta (ao contrário de Spine); runtime TypeScript pronto para Pixi 8; agente pode montar/animar via MCP; exporta sprite sheet (dá para assar).
- Contras: projeto jovem (0.x); editor desktop (Windows/macOS/Linux) ou só MCP; **precisa de peças desenhadas separadas** (arte de base continua sendo o gargalo); impacto no código de `src/render/character.ts` (camadas tingíveis precisam virar tint por peça).
- Critério 8: 6/10 até ter peças prontas.

### 4. See-through (decompõe uma ilustração anime em camadas) — roda no PC do usuário
- Repo: `shitagaki-lab/see-through` (Apache-2.0, ~6,3 mil estrelas, push 2026-11-14; artigo SIGGRAPH 2026). Entrada: 1 ilustração; saída: PSD em camadas semânticas (cabelo, rosto, roupa) com pseudo-profundidade, partes ocultas preenchidas.
- Para nós: se o usuário tiver uma ilustração boa (ou gerada por IA), isso vira as peças para o item 3 (OpenBone) ou para o 5 (retratos). Fecha o buraco "alguém precisa desenhar as peças".
- Bloqueio: GPU NVIDIA com 12 a 16 GB de VRAM (README de wrapper). Não roda aqui. Há integração ComfyUI (`jtydhr88/ComfyUI-See-through`, ~1 mil estrelas) e launchers portáteis; todos exigem GPU do usuário. Não rodei.
- Critério 8: 3/10 (fora do container), mas qualidade potencial alta.

### 5. Iki (rig de busto anime com piscar, olhar e cabelo em mola) — para retratos, não sprites
- Repo: `zeikar/iki` (MIT, ~125 estrelas, push 2026-12-21; `@ikijs/engine` 0.16.0, MIT, runtime WebGL2 em TypeScript, formato `.iki` JSON). Auto-rigger por geometria sem IA; separa a figura em partes nomeadas (`face`, `eye_L`, `hair_front`...), piscar, respirar, olhar, boca por parâmetro, expressões.
- Limites: só vista frontal de **busto** (vira ~30°); não serve a sprite de corpo inteiro em cena isométrica. Útil para **retratos de diálogo animados** (piscar/respirar) dos 7 retratos já aprovados, se o usuário quiser. Formato ainda instável (0.x). Plugin de IA usa Gemini/Codex pagos; o editor aceita PNG/PSD por camada sem IA. Não rodei (o modelo de exemplo fica em host bloqueado).
- Critério 8: 5/10.

## Secundárias (úteis só em casos específicos)
- **Laigter** (`azagaya/laigter`, GPL-3.0, ~1,4 mil estrelas, push 2026-12-11): gera normal map de sprite, tem linha de comando, usa Qt (instalar no PC do usuário). Ferramenta, não código do jogo, então a GPL não contamina. Só vale em arte 2D; do render 3D já saem normais reais, melhor.
- **`bpy` do PyPI** (Blender como módulo, GPL, wheel 5.3.1 de 427 MB): baixei e instalei no scratchpad; `import bpy` **falhou** por falta de `libEGL.so.1` (apt indisponível na sessão). Plano B para Freestyle/contorno e monstros atarracados, mas hoje não roda aqui; no PC do usuário funcionaria. Scripts de lote existentes (`Matteeh/sprite-pipeline`, `JaredSpotts/Crop-and-Pack`, 0 estrelas, sem licença) servem só de ideia.
- **`dobrado76/pixi-lights-and-shadows`** (MIT, 14 estrelas, demo React): luz 2,5D com normal map em Pixi; demonstração, não biblioteca; usar o shader como referência, não importar.
- **`xymeow/three-anime-style`** (MIT, 6 estrelas): exemplo de cel-shading + contorno desenhado em three.js; referência para o contorno em espaço de tela do item 1.

## O que NÃO serve
- **Spine** (runtimes oficiais e `schmooky/pixi-marrow`, "Spine Runtimes License"): exige licença paga do editor para quem distribui; OpenBone cobre o mesmo caso com MIT.
- **DragonBones** (`DragonBones/DragonBonesJS` MIT, mas editor sem manutenção; porte Pixi 8 `SGGames/DragonBones-Pixi` sem licença, 14 estrelas): arriscado.
- **Live2D** (`pixi-live2d-display` MIT, `easy-live2d` MIT): dependem do Cubism Core proprietário e de modelos feitos no editor Live2D; só vista frontal de busto. Iki/OpenBone fazem melhor para nós.
- **Inochi2D** (BSD-2-Clause, bom, `inox2d` em Rust): sem runtime web/Pixi mantido; formato bom, integração custaria mais que OpenBone.
- **Sombreadores de toon para Unity/Godot** (UnityURPToonLitShaderExample, GenshinCelShaderURP, godot-toon-outline): motor errado; servem só de ideia de faixas e contorno. O de "Genshin" imita jogo comercial: não usar.
- **UniVRM** (Unity): errado; `three-vrm` é o equivalente.
- **Remoção de fundo/ComfyUI/SDXL** (rembg, nós ComfyUI): exigem GPU ou modelos pesados; só no PC do usuário e sem ganho para o que falta (desenho de base).
- **`pixi-heaven`, `amoy-filters`, `pixi-color-effects`**: mantenedores parados (2022 a 2024) ou sem licença; `pixi-filters` oficial cobre.

## Recomendação
1. **Piloto do item 1** com o jogador: o usuário monta o `.vrm` no VRoid Studio; o agente escreve `tools/render_vrm/` (a prova acima é o esqueleto), ajusta contorno de largura fixa em tela, 3 faixas e rim, entrega S/N/E em `assets/sketches/` ao lado do atual para o juiz.
2. Em paralelo (quase de graça): **item 2** como luz de borda e contorno em runtime no container de entidades, medindo com 80 sprites (meta ≤ 2 ms).
3. Depois do piloto, para monstros e o que o VRoid não faz: **itens 4 + 3** (usuário traz/gera ilustração, See-through separa, OpenBone anima), ou Blender no PC do usuário.
4. Só considerar o **item 5** se o usuário quiser retratos de diálogo com piscar e respirar.

Perguntas: já registradas em `tasks/questions.md` (Q28 a Q30, do pesquisador-externo). Acrescento Q31.
