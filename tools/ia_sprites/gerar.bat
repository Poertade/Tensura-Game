@echo off
rem Gera o lote de lote.json e grava PNGs em assets\ia_entrada\. Pode fechar e rodar de novo: o que ja existe e pulado.
cd /d "%~dp0"
node run.mjs lote %*
pause
