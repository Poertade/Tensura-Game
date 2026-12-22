# IA de imagem local para personagens (estilo Don't Starve, recorte de papel 2D)

> **Aviso (2026-12-22):** escrito antes de sabermos a placa do usuário (AMD RX 580, 8 GB, Polaris). Os caminhos com ComfyUI/CUDA/ROCm abaixo **não valem para essa placa**; o plano vigente está em `docs/research/ia_imagem_git.md` e no kit `tools/ia_sprites/` (stable-diffusion.cpp com Vulkan, sem treino local).


Pesquisador-externo, 2026-12-22. Contexto: o usuário reprovou o vetor procedural e quer a referência 2 (DST: recorte 2D, tinta irregular, cores chapadas, rostos com personalidade, corpos atarracados), gerada por **outras IAs, de preferência no PC dele**. Uso 100% privado: licença comercial não pesa, mas fica anotada. Complementa `ferramentas_graficos_web.md` (VRoid/Krita/ORA) e `ferramentas_graficos_git.md` (OpenBone, see-through); não repete os dois.

## Limites desta pesquisa (honestidade)
- **Nada foi rodado.** O container tem 4 CPUs e nenhuma GPU. Tudo abaixo vem de resumos de busca (fichas de modelo, blogs, fóruns). Números de VRAM são relatos de comunidade e **discordam entre fontes**; tratar como ponto de partida e testar na máquina do usuário. Não vi nenhuma imagem de exemplo (`huggingface.co`, `civitai.com` e quase todo host de IA estão bloqueados aqui), então **não posso provar a qualidade visual**: só o usuário vê os exemplos nas páginas dos modelos.
- Hosts de IA que o container **não** alcança (403/DNS): huggingface.co, civitai.com, replicate.com, fal.ai, openrouter.ai, api.openai.com, comfy.org, docs.comfy.org, invideo.io, stable-diffusion-art.com. Alcança: pypi.org, raw.githubusercontent.com e `generativelanguage.googleapis.com` (responde 404 na raiz, ou seja, o host passa; mas não há chave e, segundo as fontes, a API de imagem do Gemini não tem camada grátis, com relatos conflitantes). **Conclusão: o agente não gera imagem por serviço nenhum daqui; quem gera é o usuário (PC ou nuvem alugada) e entrega PNG.**
- Aviso de licença do projeto: `CLAUDE.md` diz "não copie arte de terceiros". O usuário autorizou copiar para uso próprio numa mensagem de contexto, mas não confirmei isso por canal direto; ver Q45 em `tasks/questions.md`.

## O que o "estilo DST" exige e onde a difusão falha
Modelos de difusão tendem a sombreamento pintado e contorno liso. DST é chapado, contorno irregular, textura de papel. Logo: (1) usar LoRA de estilo, (2) pós-processar (cores chapadas, contorno, papel; filtros que já temos no Pixi), (3) **não pedir à IA os quadros de animação**: pedir a **arte** (folha de modelo ou peças) e deixar o rig por peças animar no código (como o DST/Spine faz). Isso foge do pior problema da IA, a inconsistência entre quadros.

## Ranking (para o nosso objetivo)

### 1. SDXL anime (Illustrious/NoobAI) + LoRA DST + ControlNet/IP-Adapter, em ComfyUI  (começar por aqui)
- **O que é:** checkpoints anime SDXL (Illustrious XL, NoobAI XL; licença da família Illustrious é a Fair AI Public License, restrita a uso comercial fechado, irrelevante para uso privado) com LoRAs de estilo e de folha de modelo.
- **LoRAs de fato existentes (confirmados por busca, não baixados):**
  - "Don't Starve Influence" (civitai.com/models/343684, base Illustrious, peso 1; gatilhos `d0ntst4rv3, parody`; autor diz que fica melhor em cenas externas) e "dont starve style" (civitai.com/models/743749, versão Illustrious; gatilhos `dontstarvestyle`, `blank eyes`; para ficar mais chapado, colocar `photo, render, 3d, cgi` no negativo).
  - Folhas de modelo: "Character Sheet / Turnaround Generator [Illustrious]" (civitai.com/models/2925755, gatilho `charsheet`, peso 0,5-1,0, texto da folha sai ilegível, criaturas pedem mais tentativas); "Turnaround Sheet" (gatilho `turnsheet`, Nova Orange XL, peso 0,85, 1344x768); "IL Anime Model Turn" (gatilho `animemodturn`).
- **Requisitos:** o mais leve do ranking. Guias dizem 8 GB "dá com opções de pouca VRAM", 10-12 GB prático a 1024 px, 16 GB+ confortável com várias LoRAs e ControlNet. ComfyUI faz streaming de módulos para a RAM e é o que melhor aguenta 6 GB (relato de fórum sobre GTX 1060; Forge relatado como quebrando em 6 GB; não verificado).
- **Passos:** (a) instalar ComfyUI (portátil Windows; ROCm no AMD; Mac abaixo); (b) checkpoint Illustrious/NoobAI + LoRA DST (peso 0,7-1,0) + LoRA de folha; (c) ControlNet OpenPose/lineart SDXL (mesma arquitetura do checkpoint) para fixar pose e proporção atarracada, IP-Adapter para segurar identidade; (d) gerar folha frente/lado/costas a 1344x768; (e) recortar (item 4 do doc, BiRefNet) e entregar PNG.
- **Prós:** tem LoRA DST pronta hoje (dá para ver o estilo em minutos); base anime combina com "anime alto"; ecossistema maduro; GPU de 8 GB serve.
- **Contras:** consistência entre vistas é o ponto fraco (sempre há deriva de rosto e roupa; ControlNet/IP-Adapter ajudam, não resolvem); híbrido "anime + DST" pode sair estranho (testar peso); mãos; o LoRA DST puxa personagens do jogo (regra do projeto: nada de personagem de franquia, usar só o estilo); treino de LoRA própria em SDXL pede ~10-12 GB mínimo (16 GB confortável).

### 2. FLUX.2 [klein] 4B + LoRA própria + edição multi-referência  (melhor caminho de consistência a médio prazo)
- **O que é:** modelo da Black Forest Labs que gera **e edita** (multi-referência) num só checkpoint. **4B = Apache 2.0**; 9B = licença não comercial (ok para uso privado). Base 4B não destilada é a recomendada para treino de LoRA. Fonte: [BFL blog](https://bfl.ai/blog/flux2-klein-towards-interactive-visual-intelligence), [treino BFL](https://docs.bfl.ai/flux_2/flux2_klein_training).
- **Requisitos:** inferência: BFL fala em ~13 GB; FP8 corta ~40%; ComfyUI mede ~8,4 GB (destilado) e ~9,2 GB (base) numa 5090; GGUF (Unsloth) roda em 8-12 GB com quantização Q2-Q8 (relato de Q8 em AMD 8 GB). **Treino de LoRA (ai-toolkit): mínimo 12 GB de VRAM + 32 GB de RAM** segundo a BFL; 16 GB ok com batch 1 e 512-768 px; ~60 min numa RTX 4090 para ~20-ish imagens (relatos). Nenhuma fonte confirmou treino em 8 GB.
- **Passos:** (a) usar o resultado do caminho 1 (ou do LoRA DST Flux.1) como **dataset de bootstrap**: gerar ~100, curar ~20 chapadas e coerentes (corpo inteiro, fundo liso, vários ângulos); (b) legendar (gatilho único `tensura_cutout`) e treinar LoRA no ai-toolkit sobre klein-base-4B; (c) gerar personagem novo de frente; (d) girar/trocar pose com a edição multi-referência (imagem de frente + prompt "vista de costas, mesmo personagem, mesmo estilo"); (e) recorte e pós-processo.
- **LoRAs prontas para consultar:** sprites pixel para klein existem (Limbicnation `pixel-art-lora`, fundo transparente + fluxo ComfyUI; svntax-dev "Pixel Spritesheet 4-Walk" em klein-4B; Mystic07 em klein-9B, folhas LPC com 4 direções), mas são **pixel/LPC, estilo errado para nós**; servem de exemplo de prompt de grade 4x4 (frente, costas, esquerda, direita) e de como treinar folhas. O LoRA "Don't Starve / DST" de Flux (civitai.com/models/1228830) é em **Flux.1 Krea Dev**, **incompatível com klein** (arquitetura diferente) e o autor o chama de teste instável; ver "o que não serve".
- **Prós:** licença livre; gerar+editar num modelo; treino rápido; combina com nosso rig por peças.
- **Contras:** exige treinar (12-16 GB) ou alugar GPU; sem LoRA DST pronta para klein; modelo novo, menos exemplos de estilo chapado; relatos de VRAM discordam.

### 3. Qwen-Image-Edit-2511 + LoRA de múltiplos ângulos / folha de personagem  (para girar o personagem)
- **O que é:** editor por instrução da Alibaba, **Apache 2.0** (as versões até a 2511/2512 eram Apache; a Qwen-Image-2.1 de set/2026 saiu sob licença só de pesquisa, **evitar sem conferir**, embora uso privado provavelmente caiba). A 2511 melhorou consistência de personagem e já embute LoRAs. Fontes: [HF Qwen-Image-Edit-2511](https://huggingface.co/Qwen/Qwen-Image-Edit-2511), LoRA [fal Multiple Angles](https://huggingface.co/fal/Qwen-Image-Edit-2511-Multiple-Angles-LoRA) (96 posições de câmera, treinada em >3 mil renders de Gaussian Splatting, exige formato de prompt fixo), LoRAs de folha [Alissonerdx/CharacterSheet](https://huggingface.co/Alissonerdx/CharacterSheet) (TripleView, QuadView), guia [stable-diffusion-art](https://stable-diffusion-art.com/qwen-image-edit-multiple-angle-lora/).
- **Requisitos:** o mais pesado do ranking: GGUF Q4-Q5 relatado em 8-12 GB (Q2 em 8 GB perde qualidade), FP8/BF16 pedem 16-24 GB; precisa do nó ComfyUI-GGUF (city96) e do codificador `qwen_2.5_vl_7b_fp8_scaled`; ComfyUI atualizado (suporte nativo desde dez/2025). Um relato de fluxo para dataset: 8 ângulos 1024x1024 em ~164 s numa RTX 4080.
- **Como usar:** só como **etapa de giro** depois de ter a vista de frente aprovada: frente → costas/lado/3-4 → recorte. Treinada em 3D realista e fotos, então pode escorregar em estilo 2D chapado (não verifiquei); relato de baixa taxa de acerto com multi-referência.
- **Contras:** pesado, lento, comunidade ainda ajustando prompts; o usuário precisa de 12 GB+ de verdade.

### 4. Complemento: Qwen-Image-Layered + BiRefNet para virar **peças de recorte**
- **Qwen-Image-Layered** (Apache 2.0, dez/2025): decompõe uma imagem em **camadas RGBA** (número de camadas configurável, VAE de 4 canais); fluxo oficial no ComfyUI ([doc](https://docs.comfy.org/tutorials/image/qwen/qwen-image-layered), [paper](https://arxiv.org/abs/2512.15603)). Relato de 8 GB com GGUF Q4 e 12 GB+ com FP8/BF16 (não verificado). Para nós: separa cabeça/cabelo/braço/corpo de uma ilustração boa, alimentando o rig por peças (`ferramentas_graficos_git.md`: OpenBone, see-through). Risco: camadas não saem por "peça de articulação" garantida; pode precisar de limpeza manual.
- **Recorte de fundo:** **BiRefNet** (nó nativo no ComfyUI, mantém fios de cabelo; em anime o paper ToonOut [arXiv 2509.06839](https://arxiv.org/abs/2509.06839) afirma que ajuste fino sobe a acurácia de pixel de 95,3% para 99,5%, mas isso é o modelo ajustado, não o padrão) e **rembg** (mais antigo, pior em cabelo, segundo uma comparação informal). Licenças: BiRefNet e rembg são MIT de memória; **conferir**. Não testei nenhum aqui (pesos vêm de hosts bloqueados).
- **Pós-processo (roda no repo, já temos):** achatar paleta (quantizar para N cores, ver Q43), contorno de largura variável (Q38), textura de papel e ruído de tinta por filtro Pixi; `tools/` novo `ia_import` valida PNG (alfa, tamanho, âncora) e grava em `assets/sketches/`.

### 5. Plano B: GPU alugada por hora (e o que é grátis de fato)
- **Aluguel:** RTX 4090 em RunPod Community ~US$0,34-0,89/h, Vast.ai mediana ~US$0,48/h (piso interruptível ~US$0,29); fontes de terceiros, preços mudam. Estimativa minha: treino de LoRA de 1-2 h custa **~US$0,30-1,00**, mais armazenamento. Roda ComfyUI + ai-toolkit em modelo grande (Qwen-Edit BF16, klein 9B) sem comprar GPU. O container do agente **não** acessa esses sites; o usuário sobe os PNGs.
- **Grátis:** Google Colab/Kaggle: fontes discordam se Stable Diffusion é permitido no plano grátis do Colab (relato de bloqueio; outro lista como adequado); Kaggle citado como alternativa estável; sessões caem em 1,5-12 h e VRAM do grátis é pouca. Cloudflare Workers AI tem camada grátis (10 mil "neurons"/dia) mas só modelos do catálogo, sem nossos LoRAs. **Nenhum é caminho confiável para o estilo próprio.** Gemini (app grande, ~100 imagens/dia relatado) e Gemini API: sem chave nossa e sem camada grátis confirmada.

## Como rodar local (resumo)
| Ferramenta | Quando usar | Observações |
|---|---|---|
| **ComfyUI** | padrão para tudo acima | suporte a novos modelos no dia 1 (Flux.2, Qwen, Z-Image); portátil Windows; AMD via ROCm; Mac com MPS; "Dynamic VRAM" em 2026 ajuda placas fracas; nós ComfyUI-GGUF (city96) para quantização |
| **Forge Neo/Classic** | quem gosta de interface A1111 e tem NVIDIA | relatos conflitantes de suporte; uma fonte diz só NVIDIA; instalador de 1 clique no Windows |
| **InvokeAI** | tela de pintura com camadas e inpaint | Flux ok; Qwen **não confirmado**; Flux exige chave HF; AMD só Linux (uma fonte) |
| **Draw Things (Mac)** | Apple Silicon | grátis, motor Metal; relatos de 20-300% mais rápido que ComfyUI/MPS (muito variável); 16 GB de memória unificada: Flux 4-bit, 32 GB: Q8; ComfyUI ganhou kernels Metal em dez/2026 (sem benchmark independente) |
| **ai-toolkit / OneTrainer / kohya-ss** | treinar LoRA | ai-toolkit é o recomendado para klein/Flux/Z-Image; kohya e OneTrainer cobrem SDXL; FluxGym é a GUI mais econômica (12/16/20 GB) |

CPU puro: o ComfyUI aceita, mas leva minutos por imagem em SDXL e é impraticável para iterar; não recomendo.

## Qual escolher conforme a GPU do usuário
| GPU / máquina | Gerar | Treinar LoRA própria | Caminho recomendado |
|---|---|---|---|
| Sem GPU / iGPU / <4 GB | só nuvem | só nuvem | **5** (alugar 4090 por hora) |
| NVIDIA 6 GB | SDXL/Illustrious (ComfyUI, `--lowvram`), Z-Image Turbo GGUF Q4 (relatos 5-6 GB) | não | **1**; treinar na nuvem se quiser LoRA |
| NVIDIA 8 GB | **1** folgado; klein 4B GGUF/FP8; Qwen-Edit GGUF Q2-Q4 (qualidade cai) | SDXL só com checkpoint de gradiente (aperta); klein não | **1**, e **2** só gerando; treino na nuvem |
| NVIDIA 12 GB | **1** + ControlNet + IP-Adapter confortável; klein 4B FP8; Qwen-Edit GGUF Q4 | klein 4B (mínimo oficial) e SDXL | **1 → 2** |
| NVIDIA 16 GB | tudo acima; Qwen-Layered FP8 | klein 4B confortável, SDXL confortável | **2** (+ **3**/**4** em complemento) |
| NVIDIA 24 GB | Qwen-Edit FP8/BF16, klein 9B, Flux.2 dev (24 GB mínimo) | klein 4B ~1 h; Z-Image com 1024 px | **2 + 3 + 4** completo |
| AMD | ComfyUI portátil ROCm (melhor suporte) | menos documentado | **1** ou **2** com ComfyUI; evitar Forge |
| Mac Apple Silicon 16 GB | Draw Things, Flux/klein 4-bit; SDXL ok | não verificado | **1**; treino na nuvem |
| Mac 32 GB+ | Draw Things Q8; Qwen-Edit via MLX/mflux (existe repackaging) | não verificado | **1 ou 2**; treino na nuvem |

## O que NÃO serve (e por quê)
- **LoRA "Don't Starve / DST" de Flux.1 Krea Dev (civitai 1228830) ou o repositório `mrTvister/dontstrave`:** base Flux.1, incompatível com klein; autor do primeiro avisa instabilidade; foco em personagens do jogo. Serve só para gerar dataset de bootstrap, se couber na GPU.
- **FLUX.1 Kontext [dev]:** licença não comercial (ok para privado), mas pesado (relatos de >12 GB), lento e "muito inconsistente" em testes de usuários; superado pelo klein e pelo Qwen-Edit para o mesmo uso.
- **LoRAs de sprite pixel/LPC** (4-Walk, `pixel-art-lora`, Mystic07): estilo errado (pixel ou grade de RPG de 32 px). Úteis só como modelo de prompt de grade.
- **Qwen-Image-2.1 (set/2026, 7B, RGBA nativo):** licença de pesquisa (não Apache); fonte dizendo isso é secundária; por ora usar a 2511/Layered em Apache. Se o usuário quiser transparência nativa, conferir a licença na ficha.
- **Colab/Kaggle como pipeline de produção:** regras confusas, queda de sessão, sem controle; só para testar.
- **Treinar do zero ou ajustar o modelo inteiro (fine-tune):** exige GPU de nuvem grande; LoRA basta.
- **DiffusionBee (Mac):** sem manutenção desde 2024. **SD 1.5:** estilo e anatomia aquém.
- **CPU no container do agente / API em nuvem a partir daqui:** impossível (sem GPU, hosts bloqueados).

## Como entra no pipeline do jogo (TypeScript + Vite + PixiJS 8, dados em `data/`)
1. **Usuário (PC/nuvem)** roda ComfyUI e salva o PNG com **fundo transparente** (ou fundo liso + BiRefNet) e o JSON do fluxo; entrega em uma pasta que o agente lê (`assets/sketches/ia/<id>/`). Guardar prompt, semente e checkpoint por personagem em `data/` (ex.: `data/art_sources.json`, novo schema + linha em `schemas/manifest.json`) para reproduzir.
2. **Agente** roda `tools/ia_import`: valida alfa/tamanho, achata paleta, contorno variável, papel/grain, âncora (pé) e gera `assets/sketches/`; **o usuário aprova** antes de `assets/approved/` + `data/assets.json`.
3. **Animação:** não pedir quadros à IA. Recortar em peças (item 4) e usar o rig por peças já planejado (Pixi) ou OpenBone; direções por Q32 (frente + espelho/3 direções).
4. **Fluxo ComfyUI** versionado em `tools/comfy/` (JSON) para repetir; nada de texto visível no código.

## Plano mínimo de teste (1 tarde)
1. Instalar ComfyUI; checkpoint Illustrious/NoobAI + LoRA 743749 ou 343684; gerar 10 personagens "atarracados" de corpo inteiro, fundo liso, `charsheet`. Mandar os 3 melhores para o agente.
2. Se o estilo agradar mas a consistência não: etapa 2 (klein 4B + LoRA própria) ou 3 (Qwen-Edit giro).
3. Medir: tempo por imagem, VRAM usada, taxa de acerto de rosto entre vistas (>= 7/10 ok). Informar a GPU ao agente para fechar a tabela.

## Perguntas (também em `tasks/questions.md`)
Q44 a Q47: GPU do usuário (reforça Q29), treino em capturas de DST ou bootstrap, "IA faz arte, código anima", e aluguel de GPU.
