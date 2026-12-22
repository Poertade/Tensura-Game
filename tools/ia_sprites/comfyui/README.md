# Caminho ComfyUI (NVIDIA, sua ou alugada). NÃO serve para RX 580 / Polaris

Mantido porque foi validado: os 4 grafos de `workflows/` (formato API, só nós nativos) foram **aceitos por um ComfyUI 0.49.0 real em CPU** (nós, entradas e tipos), e `run_comfy.mjs selftest` (upload, fila, histórico, download) rodou de ponta a ponta nesse servidor. Nenhuma imagem foi gerada.

Uso (numa máquina com GPU NVIDIA e ComfyUI aberto em 8188):
```
node tools/ia_sprites/comfyui/run_comfy.mjs baixar --dir <pasta do ComfyUI>
node tools/ia_sprites/comfyui/run_comfy.mjs doctor
node tools/ia_sprites/comfyui/run_comfy.mjs concept exemplo_heroina --n 4        # Anima + LoRA opcional
node tools/ia_sprites/comfyui/run_comfy.mjs views exemplo_heroina --ref <png>    # Klein 4B (ou --engine qwen)
node tools/ia_sprites/comfyui/run_comfy.mjs cutout a.png b.png                   # BiRefNet nativo
```
Config em `config_comfy.json`, personagens em `personagens.json`, mapa de nós em `workflows/_mapa.json`. Saída em `assets/ia_entrada/comfyui/`.
Motivo de não servir ao RX 580: ComfyUI precisa de PyTorch (CUDA/ROCm/DirectML); no Polaris o DirectML falha com modelos atuais e o ROCm não existe (ver `docs/research/ia_imagem_git.md`).
