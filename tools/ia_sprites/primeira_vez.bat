@echo off
rem Uma vez: instala o recorte (onnxruntime-node, so nesta pasta), baixa o stable-diffusion.cpp (Vulkan) e os modelos, confere tudo.
cd /d "%~dp0"
call npm install
node run.mjs instalar
node run.mjs baixar
node run.mjs doctor
pause
