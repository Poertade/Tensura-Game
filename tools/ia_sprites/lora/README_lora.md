# LoRA de estilo (recorte de papel + tinta + cor chapada)

## Aviso: no RX 580 (Polaris, 8 GB) NÃO dá para treinar
- `kohya-ss/sd-scripts`, `ostris/ai-toolkit` e `OneTrainer` rodam em PyTorch com CUDA (NVIDIA) ou ROCm. A AMD tirou o Polaris (GCN4) do ROCm e não há ROCm para Windows nessa placa; DirectML quebra em modelos atuais (relatos reunidos em `docs/research/ia_imagem_git.md`). `stable-diffusion.cpp` **só gera**, não treina.
- Treinar na CPU não é prático (dias, e sem ferramenta mantida que eu tenha encontrado).
- **Formas de contornar** (da mais barata para a mais cara):
  1. **Não treinar**: usar LoRAs públicas de estilo (as de "Don't Starve" para SDXL/Illustrious em `docs/research/ia_imagem_local.md`) no perfil `sdxl`, e/ou **referência de estilo na etapa de edição** (Klein 4B aceita mais de uma imagem `-r`; não testado).
  2. **Treinar na nuvem e baixar o `.safetensors`**: notebooks do Colab `Linaqruf/kohya-trainer` (Apache-2.0; Illustrious/NoobAI, Anima, SD 1.5, SDXL; pedem GPU L4, ou seja, plano pago do Colab; o repositório diz como rodar em outras GPUs) ou aluguel por hora (RunPod/Vast, Q47) com os arquivos desta pasta.
  3. Pedir a alguém com GPU NVIDIA.
- A LoRA treinada fora só serve se o formato for aceito pelo `stable-diffusion.cpp`. Para SDXL/SD 1.5 o formato do kohya é o de referência (sd.cpp segue o do webui). Para **Anima** não conferi; teste uma LoRA pequena antes de investir.

## Dataset (20 imagens)
- 20 a 30 imagens **chapadas e coerentes**: corpo inteiro, fundo liso, personagens e monstros variados, contorno parecido. Menos de 15 vira cópia; mais de 40 dilui.
- Origem: a escolha é sua (Q45 em `tasks/questions.md`). **Não coloque o dataset no repositório.**
- PNG ou JPG, lado maior ≥ 1024. Uma legenda `.txt` por imagem, começando pelo gatilho: `dstpaper, 1girl, full body, standing, long pink hair, white tunic, simple background`. Descreva o **conteúdo**, não o estilo.

## Arquivos aqui (para quem treinar, na nuvem ou em outra máquina)
| Arquivo | Para |
|---|---|
| `ai-toolkit_anima_estilo.yaml` | `ostris/ai-toolkit` (MIT), base Anima; chaves conferidas no código; não treinado |
| `sd-scripts_anima_estilo.toml` + `treinar_sd-scripts_anima.ps1` | `kohya-ss/sd-scripts` (Apache-2.0), Anima; o autor mede 6,5 GB de VRAM de pico |

Rank 16, taxa 1e-4, ~1500 passos são pontos de partida dos exemplos oficiais. Guarde várias épocas e escolha a que **ainda não decorou** o dataset (teste com monstro e cenário fora dele). LoRA de estilo não dá consistência de personagem entre vistas; isso é da etapa de edição.
