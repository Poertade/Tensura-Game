# Kit ia_sprites (AMD RX 580 8 GB, Windows): gerar lote de PNGs por IA local

Um clique (`gerar.bat`) lê `lote.json`, chama o **stable-diffusion.cpp com Vulkan** (único caminho que encontrei funcionando em Polaris) e grava PNGs em `assets/ia_entrada/<id>/`. O agente depois integra o que estiver lá; nada vira arte aprovada sem você (`assets/approved/` + `data/assets.json`). Pesquisa e ranking: `docs/research/ia_imagem_git.md`.

**Tempo:** vai ser lento (você disse que tudo bem). Números de terceiros neste mesmo modelo de placa: SD 1.5 512x512 em ~72 s; FLUX.1 schnell Q4 a 1024x1024 em ~14 min. SDXL a 832x1216 e a edição com Klein 4B devem ficar na faixa de vários a dezenas de minutos por imagem (estimativa minha, **não medida**). Por isso o lote é retomável: pode fechar o PC e rodar de novo, o que já existe é pulado.

## Estado de teste (container sem GPU)
Testado: montagem dos argumentos do `sd-cli` (flags conferidas no código-fonte do stable-diffusion.cpp); lote completo com um `sd-cli` falso (conceito, vistas S/N/E, recorte, âncora nos pés, espelho W, retomada); recorte BiRefNet em Node idêntico ao `rembg` (IoU 0,98 com o sprite original). **Não testado:** `instalar` (usa a API do GitHub, bloqueada aqui), `baixar` dos modelos do Hugging Face, e qualquer geração real no Vulkan do RX 580.

## Primeira vez (uma vez só)
Requisitos: Windows 10/11, driver AMD atual (traz o Vulkan), Node 22+, 16 GB de RAM recomendados (o `--offload-to-cpu` usa RAM), ~25 GB de disco.
1. Dê dois cliques em `primeira_vez.bat`. Ele roda `npm install` (só nesta pasta: `onnxruntime-node`, ~0,5 GB), `instalar` (baixa o zip Vulkan oficial do stable-diffusion.cpp para `sd\`), `baixar` e `doctor`.
2. O que o `baixar` **não** pega (veja a lista `MANUAL`): o checkpoint SDXL anime que você escolher, o GGUF do Klein 4B e as LoRAs. Coloque em `ia_modelos\...` como o `doctor` indicar e ajuste o nome do arquivo no perfil em `config.json`.
3. Se o `instalar` falhar, baixe `sd-master-...-bin-win-vulkan-x64.zip` em github.com/leejet/stable-diffusion.cpp/releases e extraia em `sd\` (precisa existir `sd\sd-cli.exe`). Use **só o release oficial**; não use forks/binários de terceiros.

## Usar
1. Edite `lote.json` (prompts em inglês, tags). Perfis: `sdxl` (anime SDXL + LoRA de estilo), `sd15` (rápido, baixa resolução), `anima`, `klein4b` (edição por referência).
2. Dê dois cliques em `gerar.bat`. Saída por item: `txt2img_<seed>.png`, `.json` com os parâmetros e, se `recortar`, `_rgba.png` (fundo removido) e `_sprite.png` (256x384, pés ancorados).
3. Escolha um conceito, ponha o caminho em `ref` de um item `"modo": "vistas"` (veja o exemplo desligado em `lote.json`) e rode de novo: gera S, N, E (+ W espelhado de E).
4. Commite os PNGs que quiser entregar (ou só avise o agente). Pasta sugerida: `assets/ia_entrada/` (já é o `out_dir`).

Dica: `node run.mjs lote --dry` mostra os comandos sem gerar nada; `--so <id>` roda só um item.

## Arquivos
- `run.mjs`, `recorte.mjs`, `pos.mjs` — o script (Node, sem Python).
- `config.json` — perfis (modelo, tamanho, passos, flags), downloads e lista manual. Ajuste aqui.
- `lote.json` — o que gerar.
- `gerar.bat`, `primeira_vez.bat`.
- `lora/` — configs de treino; **não treina no RX 580**, leia `lora/README_lora.md` (o que fazer em vez disso).
- `comfyui/` — kit anterior (ComfyUI, grafos validados em um ComfyUI real). **Não serve para Polaris**; mantido para NVIDIA (sua ou alugada).

## Limites honestos
- Qualidade do estilo "recorte de papel" é incógnita até a primeira rodada; o desenho de base ainda pode sair com degradê. O lote guarda seeds para repetir.
- Consistência entre vistas é o ponto fraco de qualquer método; gere várias seeds e descarte as tortas.
- Fundo colorido contamina a borda do recorte; os prompts pedem fundo cinza claro.
- Anima: LoRAs de SDXL não funcionam nela. Anima no Vulkan/Polaris não foi testada por ninguém que eu tenha achado.
- Licenças: Anima é "não comercial" (uso privado ok). Cada linha de `downloads` registra a licença.
