# Ideias propostas (o usuário decide o que entra)

## Marco: fatia mínima (Fase 1)
1. **Telegrafar ataques do inimigo** com um aviso no chão (círculo/cone) durante o windup, para a esquiva ter leitura clara.
2. **Esquiva perfeita:** esquivar no último instante do windup dá um bônus curto (golpe pesado grátis ou EP extra).
3. **Combo no golpe básico:** 3 golpes encadeados com o terceiro mais forte, tudo em JSON (lista de golpes por arma).
4. **Rastro de EP:** ao matar, orbes de EP voam até o jogador (feedback incremental, sem mudar números).
5. **Painel de números de balanceamento em dev:** overlay com DPS, tempo para matar e EP/min, para ajustar `data/` sem adivinhar.

## Marco: skills (Fase 2)
1. **Reordenar a barra 1-9** arrastando skills do painel, com atalho para trocar dois slots.
2. **Maestria por uso:** cada uso de uma skill soma pontos; ao dominar, ela ganha a versão melhorada (já previsto como sobrescrita de parâmetros).
3. **Evolução visível:** ao cumprir os requisitos, o painel mostra a skill evoluída brilhando (Predador → Devorador Abissal).
4. **Skill de conversão magicula→aura** (estilo Battlewill) como primeira skill de utilidade, para testar `resource_convert`.
5. **Prévia de alcance:** ao segurar a tecla do slot, mostrar o cone/círculo no chão antes de soltar.

## Marco: raças e aparência (Fase 3)
1. **Aleatorizar aparência** com um botão de dado na tela de aparência.
2. **Espelho na vila:** trocar cabelo e cor depois de começar (custa um item barato).
3. **Evolução muda a aparência:** ao evoluir de raça (Goblin → Hobgoblin), o jogo oferece camadas novas, só com dados e arte.
4. **Sprite próprio do Slime (blob)** como forma inicial, evoluindo para humanoide, como no anime.
5. **Salvar o personagem:** guardar raça, aparência e progresso no navegador (primeiro passo de um sistema de save).

## Marco: vila e construção (Fase 4)
1. **Baú de depósito** na vila: guardar itens e alimentar receitas de estações próximas automaticamente.
2. **Durabilidade visível** das ferramentas e opção de reparo na bancada.
3. **Rotação e arrastar** para erguer trechos de paliçada em linha de uma vez.
4. **Mutirão de coleta:** futuros moradores com a profissão "lenhador"/"minerador" reutilizando os mesmos nós e receitas.
5. **Ciclo dia/noite** que faz os recursos rebrotarem e torna a paliçada útil contra ondas.

## Marco: subordinados e diálogos (Fase 5)
1. **Trabalhos de morador** (lenhador, minerador, ferreiro, curandeiro) como dados em `data/jobs/`, reaproveitando os nós de recurso e as receitas.
2. **Reputação da vila** (Q23) como condição de diálogo: moradores e viajantes novos chegam conforme a fama da vila.
3. **Seleção por caixa** (arrastar o mouse) e grupos numerados (Ctrl+1..9) para os subordinados.
4. **Lealdade e humor:** subordinados bem tratados (casa, descanso) lutam melhor; sem moradia, a lealdade cai.
5. **Skills de subordinado:** ao evoluir, o subordinado ganha uma skill ativa que o jogador dispara por ordem (ex.: grito de guerra do hobgoblin).

## Marco: mapa grande (Fase 6)
1. **Mini-mapa e mapa do mundo** com névoa de exploração por região.
2. **Salvar o mundo e a vila** (construções, subordinados, inventário) no navegador, agora que o mapa é grande.
3. **Eventos por região** (bando de goblins atacando a estrada, mascate ambulante, tempestade no planalto).
4. **Bioma de pântano e cavernas** (nova região por dado: `ground`, `features`, recursos e inimigos).
5. **Viagem rápida** entre pontos de fogueira que o jogador constrói (nova construção) e a porta da cidade.

## Marco: salvar e mapa (Fase 7)
1. **Marcadores no mapa:** o jogador fixa pontos (casa, recurso raro) com nome, salvos no save.
2. **Mundo persistente opcional:** guardar inimigos mortos e recursos coletados (hoje voltam ao carregar).
3. **Saves na nuvem entre amigos:** exportar/importar por link curto em vez de arquivo.
4. **Prévia do save:** miniatura do mapa explorado em cada slot.
5. **Migração de versão de save:** funções `v1→v2` para não perder saves quando os dados mudarem muito.

## Marco: moradores trabalhando (Fase 8)
1. **Ferramentas e desgaste dos moradores** (usar machado/picareta do depósito) para dar peso a quem produz ferramentas.
2. **Pathfinding também para subordinados em combate** (hoje só trabalhadores usam A*).
3. **Novos trabalhos por dados:** fazendeiro, caçador, guarda de torre (reaproveitando `gather`/`craft`/`heal`).
4. **Prioridades e filas do artesão** (lista de receitas com metas de estoque no baú).
5. **Ícone/animação de trabalho** sobre a cabeça e itens carregados visíveis nas costas.

## Marco: dia/noite e eventos (Fase 9)
1. **Luz local:** lampiões, tochas e janelas das casas iluminam um raio à noite (máscara sobre a camada escura).
2. **Eventos de visitante:** mascate ambulante ou viajante que aparece por tempo limitado em certas regiões/horas.
3. **Clima por região** (tempestade no planalto, névoa na floresta) usando o mesmo sistema de eventos e tint.
4. **Torre de guarda/atalaia:** construção que avisa e atrai o foco das ondas; moradores "guarda" patrulham à noite.
5. **Recompensas de noite:** inimigos noturnos soltam itens raros ou dão EP extra, incentivando enfrentar a onda.

## Marco: facções e reputação (Fase 10)
1. **Missões de entrega e caça** (quadro de avisos na estalagem) com recompensa em marcos e reputação.
2. **Guardas de Cinzalto** hostis a quem tem reputação negativa, e que defendem o portão contra as ondas.
3. **Loja dinâmica:** preços que mudam por reputação de forma contínua, estoque limitado que se renova.
4. **Aliado do clã goblin:** reputação máxima libera goblins selvagens como moradores sem nomeação e uma skill de clã.
5. **Mais facções da série** (ex.: Floresta de Jura) com diplomacia entre elas e eventos de guerra.

## Marco: pântano e cavernas (Fase 11)
1. **Lama que atrasa** e água de brejo com perigo (veneno) para dar identidade ao pântano.
2. **Ferro e cristal no ofício:** receitas de forja (lingote, ferramentas melhores, lanterna de cristal) e armas de minério.
3. **Luz local nas cavernas:** tochas e cristais que iluminam, enquanto o resto fica escuro.
4. **Chefe de cada bioma** (ex.: rã-rainha, golem ancestral) com recompensa de skill.
5. **Eventos de bioma:** enxame de morcegos, névoa do pântano, desabamento nas cavernas.

## Marco: combate e chefes (Fase 12)
1. **Arenas com mecânica:** pilares que quebram, poças que causam dano ou cristais que curam o chefe.
2. **Habilidades do chefe aprendíveis:** derrotar o chefe permite "absorver" um golpe seu como skill (ligado a Predador).
3. **Chefes opcionais de evento:** versões enfurecidas que surgem à noite perto dos covis.
4. **Modo caçada:** missões do quadro de avisos para derrotar um chefe com recompensa extra de marcos.
5. **Equipamentos feitos de drops raros** (coroa, chifre, pérola, núcleo) na forja.

## Marco: forja e equipamentos (Fase 13)
1. **Engravuras** (como no mod): efeitos extras por peça (absorção de magícula, resistência elemental, roubo de energia) que desbloqueiam com EP da peça.
2. **Conjuntos completos** (elmo, peitoral, calça, botas) e outras armas (lança, kodachi, foice).
3. **Espada de Escama de Tempestade** e escudos (Armoursaurus) como recompensa de chefes futuros.
4. **Evolução por EP da própria peça** (matar com ela equipada), em vez de pagar EP da carteira.
5. **Ferreiro anão (NPC)** que ensina esquemas e vende lingotes, ligado à reputação.

## Marco: transição de terrenos
1. **Ruído na máscara** da transição para bordas orgânicas em vez de retas.
2. **Margem de água** com espuma/lama úmida na faixa de mistura.
3. **Trilhas desgastadas**: estrada se espalha como terra batida onde há muito trânsito.
4. **Variação de mistura por bioma** (pântano mais difuso, rocha mais seca) via dados.
5. **Neve/musgo sazonal** como camada de mistura extra, ligada ao ciclo de dias.

## Marco: luz e atmosfera (Fase 14)
1. **Tochas e fogueiras construíveis** (luz própria para cavernas e acampamentos), com combustível.
2. **Inimigos e luz**: noturnos evitam áreas iluminadas; morcegos e slimes atraídos pela luz do jogador.
3. **Cristais que brilham** nas cavernas e flores bioluminescentes no pântano como luz ambiente.
4. **Clima**: chuva e tempestade com relâmpagos que iluminam a tela por um instante.
5. **Vaga-lumes** e partículas flutuantes por bioma, ligados ao ciclo dia/noite.

## Marco: missões e quadro (Fase 15)
1. **Missões de chefe** ("derrote o Rei Goblin") com recompensa maior e aviso no mapa.
2. **Missões de NPCs** com história: cadeias de 2–3 passos ligadas aos diálogos de Mira e do ancião goblin.
3. **Missões raras/urgentes** por evento (onda na vila, ataque ao pântano) com tempo limite.
4. **Recompensas de item e EP** além de marcos, e bônus por entregar mais do que o pedido.
5. **Quadros em outras cidades/regiões**, cada um com facção e missões próprias.

## Marco: quadro de pedra (upgrade)
1. **Terceiro nível** (ferro/magisteel) com missões de chefe e recompensas em itens raros.
2. **Upgrade com mão de obra**: morador artesão/lenhador reduz o custo ou acelera.
3. **Aparência da vila reage ao progresso**: lanternas, bandeiras e cercas melhoram por nível.
4. **Quadro paga em reputação extra** com a facção que mais publica missões.
5. **Livro de registro** com histórico de missões concluídas e estatísticas.

## Marco: skills dos chefes
1. **Evoluções por maestria** (como no mod): Névoa Tóxica → Névoa Fatal, Brado de Comando → Brado do Rei, com mais área e efeitos.
2. **Lentidão e queimadura** como novos estados, e imunidades por inimigo (golem imune a veneno, slime a atordoar).
3. **Skills de chefes especiais por nomeação**: subordinados goblins herdam o Brado quando o Rei é derrotado.
4. **Combos de estados**: atordoado + envenenado recebe dano extra; passivas que reagem a estados.
5. **Ícones das essências** e das skills (hoje só texto) com arte aprovada.

## Marco: NPCs em papel
1. **Rig por peças** (braço, cabeça, saia) para NPCs respirarem e gesticularem ao falar, mantendo o recorte de papel.
2. **Cenas de ofício**: Sela servindo canecas, Odo arrumando caixotes, Mira olhando o mapa, em ciclos curtos de pose.
3. **Retratos de diálogo** em papel, com 2–3 expressões por NPC.
4. **Variação por moradores adotados**: gerar rostos/roupas a partir das camadas do jogador, com paleta própria.
5. **Reação à hora do dia**: NPCs com lanterna acesa à noite e trocando de posição (loja fecha, taberna lota).

## Marco: goblins em papel
1. **Variantes de batedor** (arqueiro, xamã) reaproveitando partes do gerador, sem novo sistema.
2. **Subordinados goblins** com acessório pelo nível/nome (faixa, cicatriz), para diferenciar no bando.
3. **Direções para inimigos**: espelhar frente/costas conforme o alvo, em vez de sempre de frente.
4. **Rei Goblin com troca de sprite** ao ficar com pouca vida (manto rasgado, coroa torta).
5. **Sons e gritos de bando** quando 3+ goblins miram o jogador (só áudio de design, sem copiar).

## Marco: criaturas dos biomas em papel
1. **Tom por bioma**: paleta mais sombria nas cavernas/pântano para as criaturas não destoarem da luz e da neblina.
2. **Animação simples por squash**: slime pulsando, sapo inflando o papo, morcego batendo asas (2 quadros espelhados).
3. **Golem com rachadura que acende** conforme perde vida (troca de sprite ou brilho aditivo).
4. **Variantes raras** (slime dourado, morcego albino) como cor/tint via dados, sem arte nova.
5. **Pegadas e rastros** por criatura (poças do slime, ondulações do sapo), só visuais.

## Marco: chefes em papel (fim da redesenho dos seres)
1. **Retratos de diálogo** em papel para Sela, Odo, Mira e o ancião goblin, com 2–3 expressões.
2. **Rig por peças** só para chefes: braço/arma levantando no telégrafo de ataque, respiração parada.
3. **Fases visuais dos chefes**: rachaduras, coroa torta ou brilho conforme a vida cai (troca de sprite por faixa de PV).
4. **Efeito de contorno por filtro** e cel-shading por rampa, agora que todos os seres seguem o mesmo estilo.
5. **Sombra e escala de bosses** tunáveis em dados (`style.json`), para chefes grandes não parecerem flutuar.

## Marco: polimento
1. **Fim de jogo mais difícil**: com teto de resistência 6 o hihiirokane ainda dá ~18 mil PV efetivos; chefes pós-Golem (ou modo "provação") para o topo da escada não ficar trivial.
2. **Mobs comuns escalam com a região** (nível/HP por distância do centro ou por EP total), já que hoje caem sem equipamento.
3. **Modo de balanceamento ao vivo**: tela de debug (`?debug=1`) com DPS recebido/causado e EP/min, para ajustar jogando.
4. **Criação com "o que falta"**: mostrar na linha da receita quais materiais estão faltando e quantos.
5. **Mapa**: rótulos de região sem duplicatas (hoje a mesma região aparece escrita duas vezes em pedaços separados).

## Marco: fim de jogo
1. **Dica no jogo** de que o Golem desperta os chefes (diálogo de Sela/Odo ou quadro de avisos): hoje não há nenhuma pista.
2. **Aura/tinta própria dos Despertos** (tom avermelhado ou brilho) para diferenciar do chefe base sem arte nova.
3. **Missão de caça** "Desperto" no quadro de avisos, com recompensa em marcos de cinza.
4. **Colosso com fases visuais** (rachaduras brilhando conforme a vida cai) quando houver arte.
5. **Provação cronometrada**: matar os 4 Despertos em sequência sem sair do covil, para um título/recompensa extra.
