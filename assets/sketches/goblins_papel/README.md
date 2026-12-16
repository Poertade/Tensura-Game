# Goblins em recorte de papel (esboço, não aprovado)
- 4 PNGs finais de frente, fundo transparente, sem sombra no chão: goblin_scout, hobgoblin e goblin_elder 128×128 px (lógico 64×64, âncora (64,120) px = y 0,9375); goblin_king 192×192 px (lógico 96×96, âncora (96; 182,4) px = y 0,95). Os .svg são a fonte vetorial.
- O jogo escala hobgoblin ×1,25 e ancião ×1,1; a folha ../goblins_papel.png mostra isso sobre o tile aprovado, com o jogador v4 e os goblins atuais.
- Proporção anime baixa (~4 cabeças), pele verde-musgo, orelhas longas, olhos pequenos; contorno fino corrigido (ringF 'ff', sem linha clara nem contorno duplo), mesma espessura em pixels nos 4.
- Gerado por tools/sketch_sheet/goblins_papel.mjs com papel_lib.mjs. Limites: só vista de frente, sem animação nem camadas; armas e cajado estão no PNG (silhueta mais larga).
