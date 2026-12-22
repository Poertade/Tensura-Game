# IA de imagem para personagens: ferramentas do GitHub, adaptadas ao PC do usuário (RX 580 8 GB)

Pesquisador-git, 2026-12-22. Contexto: o usuário reprovou o vetor procedural e quer a referência 2 (Don't Starve Together: recorte de papel 2D, tinta, cor chapada) feita por **outras IAs, no PC dele**: **AMD Radeon RX 580 2048SP, 8 GB (Polaris), provavelmente Windows**, aceita demora, entrega os PNGs colocando-os no repo (`assets/ia_entrada/`). Complementa `ia_imagem_local.md` (pesquisador-externo: modelos, LoRAs públicas de DST; **escrito antes de saber da placa**, então seus caminhos ComfyUI/CUDA precisam desta revisão) e não repete `ferramentas_graficos_git.md` / `blocos_ferramenta_git.md`.

## Resumo
- Em Polaris o caminho que funciona é **stable-diffusion.cpp com Vulkan** (`leejet/stable-diffusion.cpp`, MIT). ComfyUI/PyTorch **não**: ROCm não existe para essa placa e o DirectML falha em modelos atuais (relato com logs, abaixo).
- Kit pronto em `tools/ia_sprites/`: `primeira_vez.bat` (uma vez) e `gerar.bat` (lote de `lote.json` → PNGs em `assets/ia_entrada/<id>/`, retomável, com recorte de fundo e âncora nos pés). Perfis: SDXL anime (+LoRA de estilo), SD 1.5, Anima, Klein 4B (edição para vistas S/N/E).
- **Treinar LoRA é impossível nessa placa.** Contorno: usar LoRAs públicas de DST (SDXL/Illustrious) no perfil `sdxl`; ou treinar na nuvem (Colab/aluguel) e baixar o arquivo; configs prontas em `tools/ia_sprites/lora/`.
- **Nada de imagem foi gerada** (sem GPU; Hugging Face, Civitai e releases do GitHub bloqueados aqui). Tubulação testada; **qualidade do estilo e tempos reais são incógnita**.

## Método e limites
- `gh api search/repositories` (licença, estrelas, push), `raw.githubusercontent.com` (README, LICENSE, workflows de CI, código-fonte) e clones rasos em `/tmp/claude-0/s/701469452486/scratchpad/ia/`. Nada instalado no repo (o `package.json` do kit só vale na pasta do kit, na máquina do usuário).
- Licença de pesos: lida onde estava no GitHub (texto CircleStone via espelho `aboutcode-org/scancode-licensedb`; guia de licenças do VNCCS, revisado em 2026-12-02). Onde não li: "não verificada". Uso é privado; licenças só para registro.
- Números de desempenho em RX 580 vêm de **um repositório de terceiros** (`aivisionslab-studios/rx580-local-ai-guide`, MIT, 67 estrelas, 2026-06-23), medidos na mesma placa (2048SP, Vulkan), **autorrelatados e não reproduzidos**.

## Polaris: o que roda e o que não roda
| Caminho | Veredito | Evidência |
|---|---|---|
| **stable-diffusion.cpp + Vulkan** (MIT, 8,4 mil estrelas, push 2026-12-22) | **Roda** | Guia de terceiros: SD 1.5 512x512 ≈ 72 s; FLUX.1 schnell Q4 GGUF 1024x1024 ≈ 14 min (modelo na VRAM, T5 e VAE na CPU, `--vae-tiling` obrigatório). Fork `aktalascloud/stable-diffusion.cpp-polaris-rx580-vulkan-avx2` (MIT, 0 estrelas) mede outro modelo no mesmo RX 580 2048SP; **não usar binário de fork** |
| ComfyUI + DirectML | **Não** | Mesmo guia: `Cannot access storage of OpaqueTensorImpl`; DirectML em modo manutenção (`microsoft/DirectML`, último push 2026-04) |
| PyTorch ROCm | **Não** | AMD tirou GCN4/Polaris; sem Windows; relato de kernel panic |
| ZLUDA (`vosen/ZLUDA`, Apache-2.0) | **Não recomendo** | README oficial não menciona Polaris. Kit de terceiros `aktalascloud/polaris-gfx803-rx580-zluda-rocm-hip-comfyui-windows` (GPL-3.0, 5 estrelas, push 2026-12-20): PyTorch 2.2.1 + ComfyUI 0.13.0 (antigo demais para os nós/modelos atuais) e o autor diz que **não avaliou geração nem velocidade** |
| SD.Next (`vladmandic/sdnext`, Apache-2.0) | **Não** | README lista ZLUDA, ROCm, OpenVINO para AMD; nada de Polaris |
| koboldcpp / Draw Things | Não se aplicam (indicado pelo usuário) | — |

## O que cabe em 8 GB com stable-diffusion.cpp
Suporte conferido no README e nos docs do repositório (CLI "legado" `sd-cli`; IP-Adapter, ControlNet e ADetailer agora passam por scripts DGL, que não usei):
- **SD 1.x / SDXL**, com LoRA (`<lora:nome:peso>` no prompt + `--lora-model-dir`): é o único caminho com ecossistema de LoRAs de estilo DST (Illustrious/SDXL). SDXL fp16 tem ~6,9 GB: precisa `--offload-to-cpu --vae-tiling` e RAM de sobra.
- **Anima** (3,9 GB; Qwen3-0.6B; GGUF existe): cabe fácil. LoRAs de SDXL não valem; só LoRAs feitas para Anima.
- **FLUX.2 Klein 4B** (edição por referência `-r`; GGUF de `leejet/FLUX.2-klein-4B-GGUF`): o método para girar o personagem (S/N/E). Cabe com GGUF Q4/Q8 e codificador Qwen3-4B; é o item mais caro em tempo (4 passos, imagem de referência dobra a sequência).
- Z-Image, Qwen-Image(-Edit), Kontext, Flux.1/2 GGUF: suportados, mas pesados demais para 8 GB Polaris em tempo razoável.
- Memória: o motor tem `--offload-to-cpu`, `--max-vram`, execução segmentada automática quando o modelo não cabe, e em AMD/Vulkan usa RAM paginável (`docs/guides/performance.md`).
- Estimativas minhas (não medidas): SDXL 832x1216 ~ dezenas de minutos por imagem; Klein 4B edição ~ 5 a 30 min por vista. Por isso o lote é retomável.

## LoRA: o que NÃO dá para treinar localmente
- Treinadores (`kohya-ss/sd-scripts` Apache-2.0, `ostris/ai-toolkit` MIT, `Nerogar/OneTrainer` AGPL-3.0) usam PyTorch com CUDA ou ROCm. Sem ROCm em Polaris, **nenhum roda na GPU**; na CPU é inviável. stable-diffusion.cpp só gera.
- Contornos, em ordem de custo: (1) **não treinar**: LoRA pública de DST (`ia_imagem_local.md`) no perfil `sdxl`, mais referência de estilo na edição (Klein aceita várias `-r`, **não testado**); (2) **nuvem**: `Linaqruf/kohya-trainer` (Apache-2.0, 1,9 mil estrelas, push 2026-10-31; notebooks Colab para Illustrious/NoobAI, Anima, SD 1.5, SDXL; pedem GPU L4 = Colab pago) ou aluguel por hora (Q47); (3) outra pessoa com NVIDIA.
- Medidas úteis para quem treinar: sd-scripts com Anima usa **6,5 GB** de VRAM de pico (doc oficial); `lora/` tem YAML do ai-toolkit e TOML + comando do sd-scripts. Risco aberto: **se uma LoRA de Anima treinada fora é aceita pelo stable-diffusion.cpp** (não conferi; para SDXL/SD 1.5 o formato kohya é o comum).

## Recorte e pós-processo (roda na CPU, sem GPU)
- **BiRefNet em Node** (`recorte.mjs`): `onnxruntime-node` (MIT) + modelo `birefnet-general-lite.onnx` (214 MB, de `github.com/danielgatis/rembg/releases`, hospedado no próprio GitHub). Mesmo pré/pós-processamento do `rembg`. **Testado**: sprite aprovado colado em verde → IoU do alfa 0,98 (jogador); diferença média de alfa 0,6/255 contra o `rembg`; ~20 s por imagem em 4 CPUs. Instala 0,5 GB de `node_modules` só na pasta do kit.
- `rembg` 2.x (MIT, 26 mil estrelas, push 2026-12-22) em Python: mesmo resultado (IoU 0,98 e 0,99 nos dois testes); plano B.
- Achatar cor: **meanshift** (OpenCV) devolve cor chapada a imagem com ruído de difusão (30 098 → ~4 461 cores num teste sintético); **quantizar para 24 cores globais apaga olhos e botões**; não fazer. Ainda não está no kit (provado em Python).
- Fundo colorido contamina a borda; os prompts pedem fundo cinza claro.
- `pos.mjs`: caixa do alfa, escala por média de área, pés ancorados, espelho E→W. Testado em saída real do recorte (pés exatamente em `h - margem`).
- Depois, o passe do agente (papel, granulado, contorno: `papel_lib.mjs`, `tinta_lib` de `blocos_ferramenta_git.md`).

## Ranking (para esta máquina)
1. **stable-diffusion.cpp + kit `tools/ia_sprites/`** (MIT): única opção que roda; lote por BAT, retomável. Contras: CLI muda com frequência ("API e opções podem mudar"; passou a ter scripts DGL), sem ControlNet/IP-Adapter no CLI simples, velocidade baixa, `instalar`/downloads não testados aqui.
2. **SDXL anime + LoRA pública de DST** (estratégia, sem treino): menor risco de estilo; depende de arquivos de Civitai/HF que você baixa.
3. **Treino em nuvem com `Linaqruf/kohya-trainer`** (Apache-2.0) e as configs de `lora/`: só se o estilo público não bastar; custo de Colab/aluguel.
4. **Recorte BiRefNet em Node** (`onnxruntime-node`, MIT): sem Python, sem GPU, testado.
5. **Kit ComfyUI** (`tools/ia_sprites/comfyui/`): 4 grafos em formato API aceitos por um ComfyUI 0.49.0 real em CPU (pesos vazios; controle negativo recusado com HTTP 400); `selftest` de ponta a ponta OK. Para NVIDIA própria ou alugada. Projetos prontos que usam ComfyUI e só fazem sentido nessa GPU alugada: **Sprite Forge** (`Noamcelermajer/comfyui-text-to-sprite-mcp`, MIT; 4/8 direções, melhor de N por CLIP, tiers de VRAM; pixel por padrão), **VNCCS** (`AHEKOT/ComfyUI_VNCCS`, MIT, 1,9 mil estrelas; criador/clonador de personagem, roupas, emoções; excelente `MODEL_LICENSES.md`), `Comfy-Org/workflow_templates` (MIT; fonte dos pares modelo/arquivo).

## O que NÃO serve (e por quê)
- ComfyUI/SD.Next/Forge em Polaris: ver tabela. DirectML e ROCm falham; ZLUDA só por kit de terceiros com PyTorch 2.2.
- Treinar LoRA localmente: sem CUDA/ROCm.
- Binários de fork (`aktalascloud/...`): sem história, sem estrelas; usar só o release oficial do `leejet`.
- Pipelines de **pixel art** (`spritehatch`, `comfy-sprite-lab`, perfis pixel do Sprite Forge): o alvo não é pixel (ideia aproveitável: todas as vistas numa imagem + pose travada + espelho).
- Vídeo para quadros (`AssetForge`, `envy-ai/sprite-generator` AGPL, `aowind/sprite-action-forge` com MiniMax H3, licença bloqueia EUA/UE/Reino Unido/Coreia do Sul): pesado e deriva; animação por rig.
- Zero123++ (push 2024-02) e MV-Adapter (2025-06): multivista para 3D, SDXL a 768 px, sem estilo de tinta.
- IP-Adapter Plus do ComfyUI (GPL, parado desde 2025-04), Qwen-Image-2.1 e FLUX.2 Klein 9B (licenças de pesquisa/não comercial, pesados).

## Provas feitas (sem GPU)
| Teste | Resultado |
|---|---|
| Flags do `sd-cli` (`-m`, `--diffusion-model`, `--llm`, `--vae`, `-p`, `-n`, `-W`, `-H`, `--steps`, `--cfg-scale`, `--sampling-method`, `-s`, `-o`, `-r`, `--lora-model-dir`, `--offload-to-cpu`, `--vae-tiling`) | Presentes em `examples/common/common.cpp` e `examples/cli/main.cpp` do clone de 2026-12-22 (a compilação completa foi abortada por falta de memória na sessão; não rodei `sd-cli`) |
| Lote do kit com `sd-cli` falso (shell) | Conceito, 3 vistas, recorte, âncora, espelho W, sidecar `.json` e retomada (4 itens "pulando" na 2ª rodada) OK |
| `--dry` | Linha de comando completa, sem criar pastas |
| Recorte Node vs `rembg` | Ver acima |
| Kit ComfyUI | Ver ranking 5 |
| Treino | YAML/TOML parseiam; chaves do ai-toolkit existem em `toolkit/config_modules.py`; **nada treinado** |

## Pendências do kit
Ninguém rodou com pesos reais no Vulkan do RX 580; `instalar` assume o nome de ativo `...bin-win-vulkan-x64.zip` (vindo do workflow de CI do repositório) e `tar` do Windows lendo zip; nome do GGUF do Klein e do checkpoint SDXL são do usuário; prompts de estilo e de vista são palpites; sem passe de achatamento de cor em Node; imagem única por vista (sem camadas tingíveis: Q33).

## Perguntas novas
Q48 a Q50 em `tasks/questions.md`.
