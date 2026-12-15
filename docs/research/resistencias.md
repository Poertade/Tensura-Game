# Resistências, nulificação e penetração

Fontes: wiki, páginas "Physical Attack Resistance", "Physical Attack Nullification", "Heat Resistance", "Magic Resistance", "Pierce Resistance", "Damage Types" e "Haki Coat" (https://tensura.wiki.gg/wiki/<página>).

## No mod (Tensura: Reincarnated)
- Resistências são **skills passivas por tipo de dano** (físico, pierce, calor, frio, flame, água, vento, terra, luz, escuridão, sagrado, gravidade, espaço, eletricidade, corrosão, magia, espiritual, dor, veneno, paralisia, condição anormal...).
- Dois níveis: **Resistência** -> **Nulificação** (evolução; ex.: Nulificação Física exige despertar com a Resistência). Não há "pontos" nem fator 0,5^n.
- Efeito da Resistência (ligada): se o golpe fica abaixo de 50% do PV máximo, o dano é **anulado**; senão, é **reduzido à metade**. Nulificação: anula todo dano daquele tipo.
- Aprendizado: sofrer um golpe grande do tipo (limiar 15-20 de dano de uma vez), ganhando 1-4 "pontos de aprendizado" (custo 350-700). Algumas raças já nascem com resistências (Wight: física + dor; Demon Slime/Daemon/Dragonewt: magia).
- Penetração: efeitos como **Haki Coat** fazem ataques físicos ignorarem Resistência Física e tratarem Nulificação como Resistência; certos skills "ignoram dano/ resistência espiritual". Ou seja: Nulificação -> vira Resistência; Resistência -> ignorada (um degrau a menos).
- Os tipos de dano são classificados por regras (elemento, nome da fonte); Heat é superconjunto de Flame.

## Regra do jogo (prompt seção 9): dano x 0,5^pontos
- Mais contínua e parametrizável; combina com o mod em espírito (escada Resistência -> Nulificação).
- Mapeamento sugerido: 1 ponto ~ Resistência do mod (metade); Nulificação/imunidade = pontos >= `immunity_threshold` ou flag. Penetração do mod (-1 degrau) = `effective_points = max(0, pontos - penetração)`; "Nulificação vira Resistência" = imune cai para 1 ponto.
- Diferença: o mod anula o golpe pequeno (<50% PV máx.) e só reduz à metade o grande; a regra do jogo reduz sempre por fator. Mais simples e previsível.
- Dúvidas (já em questions.md, Q8): inteiros? teto? como a imunidade funciona? Proposta: inteiros, teto 4 (6,25%), imunidade = flag separada.
