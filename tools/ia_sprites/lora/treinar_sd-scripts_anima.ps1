# Treino da LoRA de estilo com kohya-ss/sd-scripts (Windows PowerShell). Comando conforme docs/anima_train_network.md do repositorio.
# Pre-requisitos: git clone https://github.com/kohya-ss/sd-scripts ; criar venv e instalar requirements ; baixar os 3 modelos da Anima
# (DiT anima-base-v1.0, Qwen3-0.6B, Qwen-Image VAE) e ajustar os caminhos abaixo.
$DIT   = "C:\modelos\anima-base-v1.0.safetensors"
$QWEN3 = "C:\modelos\qwen_3_06b_base.safetensors"
$VAE   = "C:\modelos\qwen_image_vae.safetensors"
accelerate launch --num_cpu_threads_per_process 1 anima_train_network.py `
  --pretrained_model_name_or_path=$DIT --qwen3=$QWEN3 --vae=$VAE `
  --dataset_config="sd-scripts_anima_estilo.toml" `
  --output_dir="saida" --output_name="dst_estilo_v1" --save_model_as=safetensors `
  --network_module=networks.lora_anima --network_dim=16 --network_alpha=16 --network_train_unet_only `
  --learning_rate=1e-4 --optimizer_type="AdamW8bit" --lr_scheduler="constant" `
  --timestep_sampling="sigmoid" --discrete_flow_shift=1.0 `
  --max_train_epochs=10 --save_every_n_epochs=1 --mixed_precision="bf16" `
  --gradient_checkpointing --cache_latents --cache_text_encoder_outputs `
  --max_data_loader_n_workers 2 --persistent_data_loader_workers
# Pouca VRAM (<= 8 GB): acrescente  --blocks_to_swap 8   (troca blocos CPU/GPU; mais lento). Sobrando VRAM: --gradient_checkpointing_skip_blocks 14
