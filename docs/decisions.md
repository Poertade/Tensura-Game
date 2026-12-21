# Decisões técnicas

Formato: data · decisão · motivo. Decisões de design (não triviais) só entram aqui depois de aprovadas pelo usuário.

## 2026-12-15
- **Linguagem/stack (proposta, aguardando o usuário):** TypeScript + Vite + PixiJS (render 2D com profundidade). Motivo: JSON e hot reload nativos, validação com Ajv, CI trivial, amigos jogam abrindo um link, co-op por WebSocket sem mudar de stack, testes automáticos fáceis num agente na nuvem. Alternativa: Godot 4.
- **Validador:** Ajv (JSON Schema draft-07) + palavras-chave próprias `x-text-key` (chave deve existir em `data/text/pt-BR/`) e `x-ref` (id deve existir na coleção apontada). Mapeamento arquivo→schema em `schemas/manifest.json`.
- **Pastas de dados:** `data/enemies/` para inimigos (o exemplo do prompt); `data/monsters/` fica para monstros domáveis/recrutáveis (seção 13), a decidir.
- **Lint:** por ora `tsc --noEmit`; ESLint entra junto com o código do jogo.
- **Git LFS:** adiado até haver assets binários grandes.
- **Hook de commit:** `.githooks/pre-commit` roda `validate:data` (ativado por `npm install`).

## 2026-12-15 (respostas do usuário: "aceitar recomendações")
- **Aprovado:** TypeScript + Vite + PixiJS, só PC (navegador); câmera 2D com profundidade, projeção 2:1, tile 64x32; barra única 1–9; sem ganho offline na fatia mínima; `break_infinity.js` para EP e custos; raças iniciais Slime/Humano/Goblin; co-op depois da fatia mínima; PR e merge no `main` com CI verde autorizados.
- **Resistências (fatia mínima):** pontos inteiros de -3 a +10 em `balance.json`; imunidade como flag separada (ainda não implementada). Pesquisa do mod sugere teto 4 (Q13 em `tasks/questions.md`).
- **EP:** `ep_kill_fraction = 1` em `balance.json` é PROVISÓRIO. A pesquisa (`docs/research/ep.md`) mostra que o mod usa outra regra; aguarda Q11/Q12.
- **Simulação:** `src/sim` é pura (sem DOM, sem aleatoriedade), passo fixo de 1/60 s, para permitir servidor autoritativo no co-op.
- **Mapa:** já dividido em chunks (`chunk_size` em `data/maps/*.json`), carregamento sob demanda fica para a fase do mapa grande.
- **Dados novos:** `player.json`, `upgrades.json` (curvas `exponential`/`linear` em `schemas/curve.schema.json`), `maps/`. Textos com placeholders `{nome}`; teste garante que toda chave `t("...")` do código existe.
- **Recarga a quente:** `src/data/loader.ts` mantém um objeto único atualizado via HMR do Vite.

## 2026-12-15 (Fase 2: skills)
- **Aprovado pelo usuário:** personagem = opção 1 (capa longa), goblin batedor = opção 2 (encapuzado), tile = mistura opção B (contorno marcado). Arte final em `assets/approved/`, registrada em `data/assets.json` (`directions` s/e/n/w para o personagem).
- **EP (regra da wiki, em `balance.json > ep`):** ganho = `ep_value * 0.03 * (1 - min(0.9, 0.01 * floor(ep_total / ep_value)))`. `ep` é a carteira gastável; `ep_total` nunca cai ao gastar. Por isso o `ep_value` do goblin passou a 400 (ganho inicial 12 EP, igual ao de antes).
- **Escala própria de custos** (não os números do mod): aprender skill custa EP (`learn_cost_ep`), uso custa magicula/aura/PV (`cost`). Valores provisórios, ajustar em `data/skills/`.
- **Skills = dados:** `schemas/skill.schema.json` com blocos `area` (circle/cone, com efeitos `damage`), `buff`, `heal`, `resource_gain`, `sense`. Mais blocos (`projectile`, `status`, `summon`, `shield`...) entram com as magias. Descrições usam `{placeholders}` preenchidos a partir dos blocos (`src/sim/describe.ts`).
- **Skills de exemplo (uma por categoria):** Pele de Dragão (intrínseca), Autorregeneração (comum), Sentido de Perigo (extra), Predador (única), Devorador Abissal (lendária, **original do jogo**, requer Predador).
- **Barra 1-9:** skills ativas entram no primeiro slot livre ao aprender. Reordenar/arrastar fica para depois. Magicula e aura regeneram devagar (`player.json`).
- **Pontos ainda abertos:** perda de EP ao morrer (`epDeathPenalty` do mod) não implementada; conversão magicula→aura (Battlewill) ainda não existe como skill.

## 2026-12-15 (tiles V2)
- **Aprovado:** tiles V2 (contorno fino e tonal, grama base lisa com "sobras") + tufos e flores como decoração em camada superior (`decor/`), espalhados por hash determinista de (x, y), 2-4 tufos e 0-1 flor por tile de grama (`data/maps/*.json > decorations`). Substitui os tiles da mistura B.
- **EP pequeno (pedido do usuário):** goblin vale 100 (3 EP por kill), PV começa em 5 EP, skills de 6 a 150 EP. Todos provisórios, em `data/`.
- **Validador:** agora também confere que todo `file`/`directions` de `data/assets.json` existe em `assets/approved/`.

## 2026-12-15 (Fase 3: raças)
- **Aprovado (aceitar recomendações):** raças v1 = Slime, Humano, Goblin; multiplicadores por raça + skill inicial; customização inicial só cabelo e tom de pele (roupa e sexo depois); esboços de cabelo/pele passam por aprovação antes do editor.
- **Dados:** `data/races/*.json` (`base_multipliers`, `purchase.{hp,mp,ap}.{gain,cost}`, `resistance_points`, `starting_skills`). Upgrades agora cobrem PV, magicula e aura (teclas H/J/L). Tela de escolha de raça ao abrir; `?race=<id>` pula a tela em desenvolvimento.
- **Valores provisórios:** Humano = base neutra (x1 em tudo). Slime: PV x0,6, magicula x1,6, aura x0,6, +1 resistência física, nasce com Autorregeneração. Goblin: PV x0,8, magicula x1,5, aura x0,6, todas as compras custam x0,8. Proporções inspiradas na wiki (`docs/research/racas.md`), não os números do mod.
- **Pendente:** corpo humanoide para as três raças por enquanto (orelhas de goblin, forma de slime ficam para a arte de raças).

## 2026-12-15 (Fase 3: aparência)
- **Aprovado:** 6 estilos de cabelo (curto, comprido, rabo de cavalo, trança, coque, chiquinhas), 8 cores de cabelo, tons de pele por raça (humano 6, goblin 4, slime 4), orelhas do goblin como camada própria e slime com brilho + pele a 82% de opacidade. Roupa e sexo ficam para depois.
- **Camadas** (de baixo para cima): outfit_back, hair_back, ears, outfit, skin, gloss, eyes, hair_front. Cabelo e pele em tons neutros, tingidos por multiplicação (Pixi `sprite.tint`; no editor, canvas 2D `multiply`). Arte em `assets/approved/personagem/camadas/<camada>_<dir>.png`; opções e cores em `data/appearance.json`; `data/races/*.json > appearance` define tons permitidos e camadas extras.
- **Limitação conhecida:** cabelo "preto azulado" sobre a capa na vista de costas tem pouco contraste. Forma de blob do slime fica para uma fase de arte de raças.
- **Validador:** `schemas/manifest.json` ganhou `registers` (ids de listas dentro de um arquivo único, ex.: `skin_tones`) para uso em `x-ref`.

## 2026-12-15 (Fase 4: coleta, inventário, construção, crafting)
- **Aprovado:** escopo = coleta + inventário + construção + crafting (moradores e pesquisa ficam para depois); construção em grade de tiles com prévia verde/vermelha; recursos coletados com ferramentas (machado, picareta); inventário sem limite, lista de quantidades.
- **Coleta:** nós do mapa (`resource_nodes`) são atingidos pelos golpes normais do jogador. `data/resources/*.json` define ferramenta exigida, PV, drops (faixa de quantidade, sorteio determinista por `rand`), respawn e se bloqueia o caminho. Golpe pesado causa x2 (`balance.gather.heavy_multiplier`). Sem ferramenta no inventário, só recursos "none" (graveto, pedras, tufo) são coletáveis, com `bare_hand_power`. O jogo usa automaticamente a melhor ferramenta do inventário; ela gasta durabilidade e quebra.
- **Crafting:** receitas em `data/recipes/*.json`; algumas exigem estação (bancada, forja), detectada por construção com `provides` dentro de `balance.station_radius` do jogador.
- **Construção:** `data/buildings/*.json` (pegada w×h, custo, `provides`); alcance `balance.build_range`; validação de terreno, ocupação, alcance, custo e jogador em cima. Edifícios bloqueiam passagem via `state.blocked`.
- **Interface:** E inventário, C criar, B construir; Esc ou botão direito cancela. Arte é placeholder (caixa isométrica / formas) até aprovação dos esboços.

## 2026-12-15 (Fase 4: arte aprovada)
- **Aprovado pelo usuário:** recursos = ambas as opções, como variações visuais (escolhidas por `uid` do nó; `data/resources/*.json > variants`); construções = casa e paliçada da opção 2, bancada e forja da opção 1; ícones = machado e picareta da opção 1, o resto da opção 2.
- **Arte:** em `assets/approved/vila/` (PNG a 2x do tamanho do manifesto). Estados esgotados (toco, entulho, tufo cortado) e variações `_b` registrados em `data/assets.json`. A prévia verde/vermelha da construção é feita em código (tinta + losango), sem arte própria. Cores novas fora da paleta (madeira, ferro, brasa, reboco) aprovadas junto.
- **Limitações:** paliçada só tem um eixo (sem cantos/junções); árvore só um pouco mais alta que o personagem.
- **Escala (pedido do usuário):** árvores (e tocos) e casa dobraram de tamanho no manifesto (árvore 128x192, casa 256x256; pegada da casa segue 2x2). Árvore agora tem ~2x a altura do personagem.

## 2026-12-15 (Fase 5: subordinados e diálogos)
- **Aprovado:** escopo = domar + diálogo + morar (trabalhos automáticos ficam para depois); nomeação com custos do mod **com perda permanente**; subordinados seguem e lutam, com ordens estilo RTS.
- **Nomeação:** custo = `naming.cost_multiplier` (subjugar 0,5x, evoluir 1,5x, dotar 9x) x `ep_value` do alvo, pago em magicula e depois aura. Alvo selvagem precisa estar com PV <= `tamable.hp_threshold` (goblin: 40%, padrão do mod 25%). Evoluir/dotar levam o alvo à forma `evolves_to`. Perda permanente (chance 0/20/50%): reduz **5%** (`permanent_loss_fraction`, valor nosso: a wiki não dá a fração) da magicula **ou** aura máxima, sorteada de forma determinista; fica em `state.permLoss` e vale para sempre (teto de 90%).
- **Três caminhos:** (1) domar monstro enfraquecido (F perto dele); (2) convencer monstro racional por diálogo (Ancião Goblin: aceita 2 tábuas ou 10 EP acumulados) e depois nomeá-lo; (3) atrair NPC já nomeado (Mira) com uma vaga livre numa casa.
- **Diálogos/NPCs:** `data/dialogues/*.json` (árvore, `requires` com ep_total_min, race, has_item, free_housing, building_count; `effects` agree_to_serve, join_village, give/take_item, give_ep) e `data/npcs/*.json`. Reputação da vila (Q23) ainda não existe: fora desta fase.
- **Moradia:** `buildings.housing.capacity` (casa = 2). Postura "Em casa" ocupa uma vaga e o subordinado fica na frente da casa, regenerando 5x mais rápido.
- **Ordens (RTS):** posturas Seguir / Manter posição / Em casa (V alterna); G = mover (manter posição no ponto) ou focar o inimigo perto do cursor; X seleciona/desseleciona o subordinado mais próximo do cursor, Z limpa; P abre o painel (seleção, postura, evolução). Sem seleção, as ordens valem para todos.
- **Combate:** inimigos também atacam subordinados (alvo mais próximo entre jogador e subordinados; furtividade só afeta a detecção do jogador). Subordinado derrotado fica caído e volta com 50% de PV após 20 s (sem morte permanente). EP das mortes vai para o jogador. Evolução por EP no painel (goblin -> hobgoblin, 60 EP).
- **Interface:** diálogo e nomeação pausam o jogo. Arte do viajante e do retrato é placeholder até a aprovação dos esboços (`assets/sketches/npcs/`).
- **Arte aprovada (Fase 5):** viajante = **ambas as opções como variações** (escolhidas por `uid` ao nascer; o retrato acompanha a variação; `npcs.variants`); marca de subordinado = **opção 2** (anel de runas: ciano = seguir/em casa, ouro = manter posição; ícones de postura em placa chanfrada acima do nome, com a garra quando está atacando/focado). Ancião Goblin reutiliza o sprite do goblin e segue sem retrato (placeholder). Anel hostil (vermelho) está no manifesto, ainda sem uso (o alvo focado usa traçado em código).

## 2026-12-15 (Fase 6: mapa grande)
- **Aprovado:** geração mista (regiões e pontos-chave em JSON, terreno por semente), escopo = mundo em chunks + regiões + 1 cidade, 128x128 tiles (16x16 chunks de 8x8), tiles novos esboçados pelo Artista (placeholders até a aprovação). Facções e reputação ficam de fora (Q27).
- **Como funciona:** `data/worlds/overworld.json` (semente, regiões com centros, feições de ruído, densidades de recursos/inimigos, clareiras, estradas, estampas) é transformado em um `MapDef` por `src/sim/worldgen.ts` na hora de carregar os dados (`buildGameData`); o resto do jogo continua usando `MapDef`. Fronteiras de região = centro mais próximo após deformar as coordenadas com ruído de valor (`warp`). Mesma semente, mesmo mundo (teste). `balance.start_map = overworld`; `start_area` virou mapa fixo de teste.
- **Regiões:** Clareira Sombria (grama, início), Floresta Sombria (muitas árvores, muitos goblins) e Planalto Rochoso (cascalho, rochas, goblins e hobgoblins). Lagos e afloramentos vêm de ruído (`features`). Faixa de 3 tiles de água funda cerca o mundo. O nome da região aparece ao entrar.
- **Cidade Cinzalto (neutra):** estampa desenhada a mão (`data/stamps/cinzalto.json`): muralha, dois portões ligados por estrada à clareira inicial e ao planalto, praça, casas e forja **fixas** (a forja serve de estação; casas fixas não dão vaga de moradia), cenário (postes, barris, caixotes, placas) e 2 NPCs: Odo (escambo) e Sela (informações). Sem moeda: o comércio é troca de itens por diálogo (Q26).
- **Desempenho:** o renderer carrega só os chunks que cruzam a tela (mais margem) e descarta os distantes (até `world.load_chunks_per_frame` por quadro); só desenha recursos, inimigos e construções próximos; inimigos parados além de `world.active_radius` não são simulados. Índice de chunks em cache (`tileTypeAt`).
- **Ainda sem:** persistência/salvamento, mini-mapa, viagem rápida, mais inimigos por região.

## 2026-12-15 (Fase 6: arte aprovada do mundo)
- Floresta, rocha e água: opções 1 e 2 aprovadas como variações (`tile_forest_*`, `tile_gravel_*`, `tile_water_*`, `tile_rock_block_*`). Cidade (estrada, praça, lampiões, barris, caixas, placa): opção 1. Odo e Sela: ambos os esboços como variantes (sprite + retrato).
- Nova flag `tall` em tipos de tile (bloco alto, desenhado na camada de entidades com ordenação por profundidade) e tipo `rock_block` (não caminhável) nas regiões; a muralha da cidade segue usando `rock`.
- Limitações da arte: transições entre terrenos só em borda reta; blocos altos ainda não ficam translúcidos ao ocultar o jogador.

## 2026-12-15 (Fase 7: salvar jogo + mapa)
- Save no `localStorage` (`tensura.save.auto|1|2|3`), envelope `{savedAt, save}`; `src/sim/save.ts` (serializa/desserializa, puro e testado) e `src/ui/saves.ts` (armazenamento). Autosave a cada `balance.save.autosave_seconds` (30 s), ao fechar/ocultar a aba e ao "Voltar ao início". Exportar/importar = arquivo JSON do envelope.
- O save guarda: raça/aparência, EP, níveis, skills/barra, inventário/desgaste, construções do jogador, NPCs, subordinados (focos/alvos zerados), perdas permanentes, posição, vida/recursos e névoa. Inimigos e recursos coletados voltam ao estado inicial (decisão do usuário: "tudo do estado", sem mundo persistente). Ids desconhecidos são descartados ao carregar (compatível com mudanças de dados).
- Carregar dentro do jogo grava `sessionStorage.tensura.load` e recarrega a página (evita trocar o estado vivo do renderer). `?race=<id>` continua pulando a tela inicial (desenvolvimento).
- Menu de pausa (Esc; pausa a simulação). Esc cancela a construção primeiro e fecha diálogo/nomeação sem abrir o menu.
- Névoa: grade de células de `balance.world.map_cell` (4 tiles) revelada num raio `reveal_radius` (14) em `GameState.explored`. Minimapa (canto) e mapa do mundo (M, pausa o jogo) girados 45° como a câmera; cor do tile vem de `map_color` nos tipos de tile (dados).

## 2026-12-15 (Fase 8: moradores trabalhando)
- Trabalhos são dados (`data/jobs/*.json`, schema `job.schema.json`): `gather` (lenhador, minerador), `craft` (artesão), `heal` (curandeiro). Atribuídos pelo jogador no painel P; exigem casa (sem casa, não trabalham). Sem ferramenta e sem desgaste; trabalham sempre (ainda não há ciclo dia/noite).
- Baú (`buildings.storage`) alimenta um **depósito único da vila** (`GameState.storage`), somado entre todos os baús. Coletores carregam até `carry_capacity` e levam ao baú mais próximo; o artesão retira o material do depósito, anda até a estação certa (bancada/forja; receitas "hand" no baú) e devolve o produto ao depósito. Sem baú, o coletor segura o que pegou e fica "aguardando".
- Trabalhador para (e devolve o material em produção) quando há inimigo a menos de `balance.jobs.danger_radius`; volta à IA normal de postura/combate. Curandeiro é aura passiva (jogador e aliados no raio), mantém a postura escolhida.
- Locomoção dos trabalhadores usa A* em tiles (`src/sim/path.ts`) com abandono de alvo travado.
- Arte: o baú usa placeholder (caixa marrom); pendente esboço do Artista (baú e ícones de trabalho) para aprovação.
- Arte da Fase 8 aprovada: baú = opção 1 (madeira com cintas de ferro); ícones de trabalho = opção 2 (emblema redondo). Ícone do trabalho aparece ao lado do ícone de postura sobre o morador (`JobDef.icon_asset_id`).

## 2026-12-15 (Fase 9: dia/noite e eventos)
- Hora do dia é derivada de `state.time` (`balance.time.day_seconds` = 480 s por dia, `start_fraction`); noite definida em `data/daycycle.json` (início 0,75, fim 0,2, atravessa a virada do dia) junto com os pontos de cor da iluminação. A tela é multiplicada pela cor (camada `multiply` acima do mundo, abaixo do DOM). Relógio sob o minimapa.
- Eventos são dados (`data/events/*.json`): `when` (night/day/any), `regions` opcionais, `interval_seconds` + `chance` sorteados de forma determinística (hash por evento e segundo), grupos de inimigos com `min_night`, escala por noite (`scale_per_night`, `max_scale`), alvo `village` (centro das construções do jogador; sem construções, o jogador) ou `player`. Limite global `balance.events.max_active`.
- Inimigos de evento nascem em modo perseguição, sem ponto de respawn (`spawnIndex = -1`), e marcham ao ponto do evento quando não há alvo no raio; ondas da noite somem ao amanhecer, emboscadas diurnas ficam. Eventos entregues: `night_raid` (goblins, + hobgoblin a partir da noite 3), `plateau_ambush`, `forest_ambush`.
- Moradores com trabalho de coleta/artesanato recolhem para casa à noite (status "descansando"); o curandeiro continua. Rebrote de recursos segue pelos temporizadores já existentes (`respawn_seconds`), sem mudança.
- Não há luz de lampiões/tochas ainda (a noite escurece tudo igualmente).

## 2026-12-15 (Fase 10: facções, reputação e moeda)
- Facções são dados (`data/factions/*.json`): Cinzalto, Clã goblin, Viajantes. Reputação -100..100 (`balance.reputation`: amigável ≥ 50, hostil ≤ -50, aliado = 100). Inimigos e NPCs apontam a facção (`faction`).
- Muda por: matar inimigos da facção (`kill_penalty`; rivais ganham `kill_bonus`: matar goblin = -2 clã, +1 Cinzalto), golpear NPCs (`strike_penalty`; NPCs não morrem), diálogos (`change_reputation`: favores da Sela, oferenda ao ancião, aceitar viajante) e a fama ao amanhecer de uma noite com onda (`dawn_reputation` do evento `night_raid`: +2 Cinzalto, +2 Viajantes).
- Efeitos: goblins selvagens amigáveis não atacam (inimigos de evento ignoram) e hostis detectam 1,5× mais longe; quem apanha sempre reage; NPCs da facção hostil recusam conversa (`start_if` em diálogos); odo cobra menos com reputação amigável (nós de diálogo `*_f`); o evento `traveler_arrival` faz um viajante chegar à vila quando Viajantes ≥ 50 e há vaga de moradia.
- Moeda: item `ash_mark` (marco de cinza), obtido vendendo ao Odo ou fazendo favores na estalagem; escambo continua disponível. Preços são dados de diálogo.
- Painel de reputação (R). Ícone do marco usa placeholder (arte pendente).
- Arte da Fase 10 aprovada: ícone do marco de cinza = opção 1 (moeda cinza com muralha gravada).

## 2026-12-15 (Fase 11: pântano e cavernas)
- Mundo ampliado para 192×192 tiles (24×24 chunks). Cidade e clareira inicial ficam nas mesmas coordenadas; as novas regiões ocupam o leste e o sul, e as três antigas só se estendem para as bordas.
- Duas regiões novas em `overworld.json`: `pantano_sombrio` (chão de pântano, lama e água de brejo, tudo caminhável) e `cavernas_profundas` (chão de caverna e blocos altos `cave_block`, não caminháveis, que formam salões e túneis). Caverna é região do mesmo mapa, sem troca de mapa.
- Conteúdo por bioma: pântano = juncos (mão) e monte de turfa (mão), lodo do pântano (domável) e sapo gigante; cavernas = veio de minério e aglomerado de cristal (picareta), morcego (domável) e golem de pedra (resistência física 2).
- Itens novos (`reed`, `peat`, `ore`, `crystal`) só se vendem ao Odo por marcos (preço melhor com Cinzalto amigável). Sem receitas nem usos novos: a Fase 11 não cria sistemas.
- Teste novo garante que todas as regiões são alcançáveis a pé a partir do início e que recursos e inimigos novos só nascem em suas regiões.
- Arte da Fase 11 aprovada: tiles do pântano = opção 2 (gráfica); tiles da caverna e recursos = ambas as opções como variações (cave_floor 1–8, cave_block 1–6, recursos `*_b`); criaturas = opção 1; ícones = opção 1 (sem moldura).

## 2026-12-16 (Fase 12: combate e chefes)
- Chefe é um inimigo com bloco `boss` (schema do inimigo): `phases` por fração de PV (`hp_below`, `attack_ids`, `speed_mult`, `announce_key`, `summon`), `leash`, `regen_fraction` e `rewards` (itens e reputação). Golpes ganham `shape` (`circle`, `cone`, `ground`), `radius` e `arc_degrees`.
- Golpes com aviso: no início do aviso a área é travada (círculo ao redor do chefe, cone na direção do alvo, ou círculo no chão onde o alvo estava; `range` = alcance de lançamento). O dano só ocorre no fim do aviso e só em quem está na área; a esquiva (quadros de invulnerabilidade) evita. O chefe fica parado durante o aviso. O renderer desenha a área que vai enchendo.
- Lacaios: cada fase pode invocar `count` inimigos a cada `interval_seconds`, no máximo `max_alive` vivos; somem quando o chefe morre ou desiste. Matar lacaios goblin conta para a reputação do clã como qualquer outro goblin.
- Coleira: se o alvo some, foge além de 2,2× o raio de detecção, ou o chefe passa da `leash` do covil, ele volta, se cura (`regen_fraction`/s) e reinicia as fases. Chefes ignoram a amizade com a facção (sempre atacam).
- Covil fixo: `worlds.lairs` limpa uma arena (sem recursos nem inimigos comuns) e põe o chefe no centro; reaparece em 900 s (`respawn_seconds`) como qualquer spawn. Covis aparecem no mapa (ponto vermelho) quando a área já foi explorada.
- Quatro chefes, um por bioma: Rei Goblin (floresta), Ogro do Planalto, Rainha do Brejo (pântano), Golem Ancestral (cavernas). Recompensas: item raro único (vendável ao Odo por 8–15 marcos), EP alto (3000–15000 de `ep_value`, passa pela regra de EP) e reputação (Cinzalto e Viajantes).
- Como inimigos e nós são recriados ao carregar um save, um chefe derrotado volta ao recarregar; aceitável para uso privado, registrado como limitação.
- Barra de vida do chefe no topo da tela (`src/ui/boss.ts`) com nome e fase. Arte aprovada: chefes = opção 1 (brutos e pesados); ícones dos itens raros = opção 1 (sem moldura).

## 2026-12-16 (tiles sem borda)
- A pedido do usuário, os tiles de chão (84 px de altura no PNG 2×) perderam o contorno escuro e o sombreado em pirâmide da face de cima: `tools/strip_tile_border/strip.py --width 5 --flatten 4` copia cor de dentro da face para a faixa da borda e subtrai a luz de baixa frequência, mantendo o detalhe fino. Depois o mesmo tratamento foi aplicado à face de cima dos blocos altos (rocha, parede de caverna); as laterais e a silhueta ficam como estavam.
- Os originais ficam no git (versão do PR 21); para voltar, `git checkout 11c1466 -- assets/approved/tile assets/approved/mundo`.

## 2026-12-16 (Fase 13: forja e equipamentos)
- Pesquisa em `docs/research/equipamentos.md` (escada de tiers do mod: Low/High/Pure Magisteel, Mithril, Orichalcum, Adamantite, Hihi'irokane). Lore da série não confirmado (fandom bloqueada).
- Equipamento = itens `kind: "equipment"` com `equipment { slot weapon|armor|amulet, damage_mult, range_mult, cooldown_mult, resist, stat_bonus, speed_mult, gather_mult }`. Equipar tira do inventário; trocar devolve a peça anterior. Efeitos somam em `effectiveStats` (resistências, velocidade, dano, alcance/recarga dos golpes M1/M2, coleta) e `stat_bonus` entra em PV/magicula/aura máximos. Sem desgaste de equipamento (só ferramentas gastam durabilidade). Salvo em `equipment`.
- Escala: só as proporções do mod. Katanas ×1,25 (Magisteel inferior) a ×4 (Hihi'irokane); armadura física 2 a 8 (teto de resistência 10 do balance); ferramentas poder 1,5 (madeira), 2 (pedra), 3, 4, 5, 6, 7, 9 e 12. Ordem de força como no mod: low < high < mithril < orichalcum < pure < adamantita < hihi.
- Obtenção: lingotes na forja (adaptação nossa, o mod não tem ferro/ouro): inferior = 2 minério + 1 turfa; superior = inferior + 2 minério + 1 cristal; mithril = superior + 2 minério + pérola da Rainha (prata); orichalcum = superior + 2 minério + núcleo ancestral (ouro); puro = orichalcum + 2 minério + 3 cristais. Peças: picareta/machado 3 lingotes + 2 madeira; katana 2 lingotes + 1 madeira; armadura 5 lingotes + 2 fibra. Adamantita e Hihi'irokane não têm receita: só evolução por EP (`evolves_to`: mithril/puro → adamantita 450 EP; orichalcum/adamantita → Hihi'irokane 1500 EP), como no mod, trocando a peça (inventário ou equipada).
- `min_tool_power` nos recursos: minério pede poder ≥ 2 (picareta de pedra), cristal ≥ 3 (Magisteel inferior); poder insuficiente mostra "Ferramenta fraca demais". Trabalhadores só coletam o que o poder do trabalho alcança.
- Extras do mod/mangá: clava goblin → kanabo (usa a coroa do Rei Goblin), máscara anti-magia, sapatos alados, pingente de cristal, talismã de chifre de ogro (amuletos), armadura de junco. Chefes de pérola e núcleo agora dão 3–4 unidades.
- Painel de inventário (E) mostra equipamento (equipar/tirar/evoluir) e atributos; painéis laterais desceram para não cobrir o minimapa. Arte aprovada: ícones de equipamento = opção 1 (silhueta limpa recolorida por tier).

## 2026-12-16 (transição suave entre terrenos)
- Pedido do usuário: o chão mudava de cor e textura de uma vez nas fronteiras. Agora o renderer assa em runtime, por tile de chão, até 4 sobreposições (uma por vizinho de tipo diferente): a textura do tile vizinho com alfa em gradiente (smoothstep) que cresce rumo à borda compartilhada. Cada lado mistura o outro, então a fronteira fica ~50/50 e esmaece em ~55% do tile. Sem arte nova nem arquivos novos: texturas geradas em canvas e guardadas em cache por `asset|direção` (≤ ~4 por asset).
- Parâmetros em `balance.json` (`world.blend_width`, `world.blend_alpha`). Blocos altos e rochas com camadas não participam (a silhueta deles continua nítida); água rasa e lama participam.
- Limitação: o gradiente segue os 4 lados do losango (sem curva orgânica nos cantos); se incomodar, o próximo passo seria ruído na máscara.

## 2026-12-16 (Fase 14: luz e atmosfera)
- Escolhas do usuário: fontes de luz, luz do jogador, neblina e cavernas escuras; luz **procedural** (sem arte nova) e **só visual** (sem efeito em combate/IA).
- Dados em `data/lighting.json` (schema `lighting.schema.json`, linha no manifesto): `sources` (por `asset_id`: raio em tiles, cor, intensidade, oscilação, altura), `player_light`, `regions` (ambiente que multiplica a tela + neblina: cor, opacidade, velocidade) e `fog_night_mult`, `max_lights`, `blend_seconds`.
- Renderer (`src/render/lighting.ts`): mapa de luz em meia resolução (`RenderTexture`): cor do ciclo dia/noite × ambiente da região + sprites de gradiente radial em blend `add` (elipse 2:1 = círculo no chão isométrico), multiplicado sobre a tela. Luzes vêm de props e construções cujo asset está em `sources` (postes, casas, forja), as mais próximas até `max_lights`. De dia ao ar livre o ambiente é branco, então as luzes "somem" sozinhas; à noite e nas cavernas aparecem.
- Luz do jogador só aparece onde há escuridão (proporcional à falta de luminância do ambiente).
- Neblina: duas camadas de ruído periódico gerado em canvas (sem arquivo de arte), ancoradas ao mundo e derivando em sentidos opostos, na cor/opacidade da região; sobe ×1,5 à noite. Ambiente e neblina trocam suavemente ao cruzar regiões.
- Cavernas: ambiente fixo escuro (também de dia); dependem da luz do jogador. Tochas colocáveis ficam para depois.
- Bug evitado: `RenderTexture.resize` não atualizava o sprite; ao mudar o tamanho da tela cria-se uma nova textura.

## 2026-12-16 (Fase 15: missões e quadro de avisos)
- Escolhas do usuário: tipos coleta, caça e construção (chefe ficou de fora); modelos sorteados; recompensa em marcos de cinza e reputação (sem EP/itens); quadro como objeto no mundo + painel + rastreador.
- Dados: `data/quests/*.json` (schema `quest.schema.json`, coleção `quests`) são **modelos**: tipo, facção que publica, lista de alvos possíveis (`item_ids`/`enemy_ids`/`building_ids`), faixa de quantidade, `marks_base` + `marks_per_unit`, `reputation`, `min_reputation` opcional. `balance.quests`: `board_size` 4, `max_active` 3, `currency_item_id` (marco de cinza). Textos por modelo em `quest.<id>.title/desc` com `{count}` e `{target}` (nome do alvo vem do próprio item/inimigo/construção).
- Sorteio determinista por dia + vaga (`rand`), sem repetir modelo+alvo no mesmo quadro; ao virar o dia o quadro é refeito, mantendo as missões aceitas (o quadro sempre mostra `board_size` novas, além das aceitas). Missão abandonada some e não volta no mesmo dia.
- Regras: **coleta** = entrega no quadro (itens consumidos; o progresso é o que há no inventário); **caça** = só conta mortes depois de aceitar (inclui mortes por subordinados, pois passam por `killEnemy`); **construção** = só conta construções feitas depois de aceitar (`baseline`; as prontas do mapa não contam). Recompensa só ao entregar no quadro.
- Quadro = construção fixa `quest_board` (estação `quest_board`, `buildable: false` para não aparecer no menu de construção), colocada no carimbo da cidade. F perto abre o painel (aceitar/entregar/desistir); rastreador das aceitas no canto esquerdo.
- Save: `quests`, `questDay`, `questSeq`, `questsDone` (opcionais; save antigo ganha o quadro do dia). Missões com modelo/alvo desconhecido são descartadas.
- Arte: o quadro usa **placeholder** (caixa marrom) até o usuário aprovar um esboço (registrado em `tasks/questions.md`).

## 2026-12-16 (quadro de avisos: arte e upgrade madeira → pedra)
- Arte aprovada pelo usuário ("comece no de madeira e faça upgrade para o de pedra"): opção 1 (madeira) = quadro inicial, opção 2 (pedra e ferro) = quadro melhorado. Em `assets/approved/vila/construcoes/quest_board.png` e `quest_board_stone.png`, registrados em `data/assets.json`.
- Níveis do quadro em `balance.quests.levels[]` (nome, `board_size`, `max_active`, `reward_mult`, `upgrade_cost`): madeira 4 missões/dia, 3 aceitas, ×1; pedra 6, 5, ×1,25, custo 10 tijolos de pedra + 4 tábuas (do inventário). Modelos com `min_board_level: 1` (minério, cristal, cavernas) só aparecem no quadro de pedra.
- Upgrade pelo botão "Melhorar" no próprio painel; mantém as missões aceitas e sorteia de novo as vagas livres com as regras do novo nível. O nível (`questBoardLevel`) vai no save; a construção `quest_board` troca de arte por `level_asset_ids` (índice = nível).
- Mesmo bônus de recompensa vale para missões já sorteadas só a partir do próximo sorteio (marcos são fixados ao sortear).

## 2026-12-16 (Fase 14b/16: skills dos chefes)
- Escolhas do usuário: **drop + EP**, **2 skills por chefe** (uma ativa, uma passiva), mecânicas novas **veneno e atordoar**.
- Obtenção: cada chefe dropa 2 **essências** garantidas (`<chefe>_essence`, ícone provisório — sem arte aprovada). `skill.requires.items` (novo) exige e **consome** 1 essência ao aprender, além do EP; no painel K aparece "Precisa de: …" até ter a essência. As 2 essências do chefe cobrem exatamente as 2 skills dele (não dá para aprender duas vezes).
- Blocos de efeito novos dentro de `area.effects`: `stun {duration}` e `poison {dps, duration, damage_type}`. Estado no inimigo (`stun`, `poison`), não salvo (inimigos voltam ao normal ao carregar). Atordoado: não anda nem ataca e perde o golpe em preparo (chefe também, com telegráfico cancelado); chefes sofrem `balance.status.boss_stun_mult` (30%) da duração. Veneno tica a cada `poison_tick_seconds` (1 s) por `damageEnemy` (sofre resistência do tipo, dá EP e crédito de missão se matar); reaplicar renova. Inimigo atordoado fica amarelo, envenenado, verde.
- Skills (todas `origin: original`): Rei Goblin — Brado de Comando (única/ativa, 15 de dano + 2,5 s de stun em 4 tiles, 40 MP) e Presença do Senhor da Guerra (extra/passiva, +8% velocidade); Ogro — Pancada do Ogro (70 dano + 1,5 s, 25 AP) e Vigor do Ogro (+12% dano); Rainha do Brejo — Névoa Tóxica (7 dano/s por 8 s em 4 tiles, 45 MP) e Bênção do Brejo (+2 resistência a veneno, regenera 0,6 PV/s); Golem — Punho de Pedra (cone 120°, 110 dano + 2,5 s, 40 AP) e Pele de Pedra (+2 resistência física, −5% velocidade). Custos em EP 80–180. Números não testados em jogo.

## 2026-12-16 (ícones das essências de chefe)
- Arte aprovada pelo usuário: opção 1 (orbe de cristal flutuante com símbolo: coroa, chifre, gota, runa). Em `assets/approved/vila/icones/icon_<chefe>_essence.png`, registrada em `data/assets.json` (32×32 lógico). Fim do ícone provisório.

## 2026-12-16 (nova direção de arte: recorte de papel 2D + anime alto — piloto do jogador)
- Pedido do usuário: personagens, monstros e NPCs desenhados como no Don't Starve Together (sprite 2D de contorno de tinta em cenário isométrico, tom de papel), mas com desenho **anime alto** ("estilo anime" do prompt original = ilustração anime moderna). Pesquisa em `docs/research/estilo_papel_2d.md` (honesta: o agente só gera vetor por script; qualidade abaixo da referência do usuário; o caminho para qualidade maior é o híbrido com arte do usuário).
- Decisões do usuário: produção = agente + efeito de papel; proporção anime alta; piloto só no jogador. Aprovado: **opção 1 (marionete DST) na v4**: olhos menores, rosto mais legível, cabelo como na v2, contorno ~20% mais fino que a v3 (e bem mais fino que a opção original), personagem ~20% maior.
- Camadas tingíveis (outfit_back, hair_back/front dos 6 estilos, ears_goblin, outfit, skin, gloss, eyes; 4 direções, W = E espelhado) em `assets/approved/personagem/camadas/`, agora **154×230 px (77×115 lógico), âncora y 0,96** (antes 128×192 / 64×96). O contorno escuro vai em cada camada (apagado onde a camada de baixo já preenche), então tingir cabelo/pele não clareia o traço. Gerador: `tools/sketch_sheet/personagem_papel.mjs`. Prévia do editor de personagem em resolução nativa.
- Limitações conhecidas: cabelo sem realce e sem laço de nuca em N (tinta por multiplicação só escurece); sobrancelha de cor fixa; orelha de goblin e brilho de slime são primeira passada; sprites estáticos (sem rig por peças). O sprite antigo `player_*.png` ficou só como referência de tamanho/escala nos geradores.
- Próximo passo escolhido: efeito de papel no render (granulado, sombra de contato, tremida do traço, configuráveis em dados), depois NPCs/monstros e rig por peças.

## 2026-12-16 (efeito de papel no render)
- `data/style.json` (schema `style.schema.json`): `paper.enabled` (também desligável com `?paper=0` na URL), `grain` (força, escala, tom), `boil` (fps, rotação, escala, deslocamento) e `contact_shadow` (alfa, largura, altura em fração do sprite).
- **Granulado**: textura de papel ladrilhável gerada em canvas (tom quente + grão fino + fibras curtas), multiplicada sobre o mundo e **ancorada ao mundo** (acompanha a câmera; ficaria "vidro sujo" se fixa na tela). Fica sob a iluminação/neblina.
- **Tremida do traço (boil)**: só nos sprites dos seres (jogador, inimigos, NPCs, subordinados); a cada tique (8 fps) cada ser recebe uma micro-rotação, squash-and-stretch e deslocamento sorteados por semente (entidade+tique, determinista). Mundo, tiles e construções não tremem. Não usei filtro de deslocamento (custo e "gelatina" na cena inteira); sem custo extra de passe de GPU.
- **Sombra de contato**: elipse maior e mais escura sob os seres (props mantêm a antiga).
- Não feito (da pesquisa): contorno por filtro (o traço já vem assado nos PNGs novos), cel-shading por ramp e borda recortada por máscara; só valem a pena depois de refazer NPCs e monstros. FPS não medido de verdade (o navegador sem GPU roda ~10 fps com ou sem o efeito).

## 2026-12-16 (NPCs da vila em papel + correção do contorno)
- Esboços dos NPCs da vila (Sela, Odo, Mira, 2 variantes cada) em `assets/sketches/npcs_papel/`, mesmo estilo do jogador v4; props largos (caixotes, carrinho, mochilas) ficam no próprio PNG. Contorno externo do NPC reduzido (2,9 → 2,3 u) a pedido do usuário. Ainda aguardam aprovação (não estão em `assets/approved/`).
- **Bug de contorno** (apontado pelo usuário): o filtro de granulado (`feBlend multiply` + `feComposite in`) clareava os pixels de borda semitransparentes, gerando uma linha clara dentro do contorno e a impressão de contorno duplo. Trocado por `feComposite arithmetic` (k1=1: cor × granulado, alfa preservado). Corrigido em `personagem_papel.mjs` e `papel_lib.mjs`; camadas do jogador regeneradas e copiadas para `assets/approved/personagem/camadas/` (mesmos nomes e tamanhos). O contorno grosso dos NPCs usa o mesmo deslocamento do preenchimento (`ringF`).
- **NPCs da vila aprovados** (6 variantes) e em `assets/approved/{mundo,npcs}/npc_*.png`: sprite único de frente, **77×115 lógico, âncora y 0,96** (antes 64×96). Retratos de diálogo continuam no estilo antigo (adiados por escolha do usuário). Goblins/monstros: próximo grupo, em anime baixo/atarracado (~4–5 cabeças).
- **Goblins aprovados** em recorte de papel, anime baixo/atarracado, contorno ~20% mais fino que os NPCs: `goblin_scout`, `goblin_king` (substituídos) e **novos assets próprios** `hobgoblin` e `goblin_elder` (antes reutilizavam o batedor; `asset_id` atualizado em `data/enemies/hobgoblin.json` e `data/npcs/goblin_elder.json`). Tamanhos lógicos mantidos (64×64, rei 96×96) e escalas do jogo (×1,25 / ×1,1) mantidas. Sprites de frente, sem animação. Faltam: criaturas dos biomas e chefes restantes; retratos adiados.
- **Criaturas dos biomas aprovadas** em papel (mesmo contorno fino dos goblins): `bog_slime`, `giant_frog`, `cave_bat` (64×64) e `stone_golem` (64×80); arquivos substituídos em `assets/approved/inimigos/`, tamanhos/âncoras inalterados em `data/assets.json`. Slime ficou mais "gota" que a poça antiga e o conjunto está mais claro/fofo que os atuais (ajustável). Faltam os chefes restantes (ogro, rainha do pântano, golem ancião).
- **Chefes aprovados** em papel: `plateau_ogre`, `bog_queen` (sapo-rainha em trono de raízes, não mais só um sapo), `ancient_golem`; arquivos substituídos em `assets/approved/inimigos/` (tamanhos/âncoras inalterados). Todos os seres do mundo agora estão no estilo de papel, exceto retratos de diálogo (adiados) e sprites estáticos (sem rig/direções).
- **Bug em `mix()`** (`papel_lib.mjs`): hex curto (`#fff`, `#000`) virava NaN e saía preto; agora aceita 3 dígitos. Goblins regenerados e aprovados de novo (só nariz e túnica do ancião mudam).
- **Retratos de diálogo aprovados** em papel (7: Sela, Odo e Mira a/b + ancião goblin, que ganhou retrato): PNGs 192×192 transparentes sem moldura em `assets/approved/{mundo,npcs}/portrait_*.png`; o diálogo (`src/ui/dialogue.ts`) agora desenha fundo verde-escuro e borda marrom e usa suavização (antes `pixelated`). Uma expressão neutra por personagem; adereços grandes saem cortados. Usuário: **demais imagens ficam como placeholders por enquanto** (sem novas artes até pedir).

## 2026-12-21 (polimento: balanceamento por simulação)
- Ferramenta `npm run balance` (`tools/balance_sim/report.ts`, saída em `docs/research/balanceamento.md`): ladder de equipamento, tempo de abate × sobrevivência por inimigo e conjunto, sensibilidade da base de resistência, economia de EP e custo bruto de fabricação. Modelo simples (bate-leve contínuo 65%, inimigo acerta 60%, sem skills/esquiva/subordinados): serve para achar discrepâncias, não para fixar números finais.
- Achados: (1) com `resistance_base` 0,5 e armadura de até 9 pontos o jogador chegava a ~148 mil PV efetivos (hihiirokane) e chefes viravam triviais; (2) nos conjuntos esperados a cada chefe (baixo magisteel→Rei Goblin, alto→Ogro/Rainha, mithril→Golem) as razões abate/sobrevivência ficam ~0,7–1,5: lutas duras, o que é o desejado; (3) chefes respawnam (900 s) e dão pérolas/núcleos suficientes para o conjunto em ~2 mortes; (4) mobs comuns são triviais já sem equipamento (área inicial, ok).
- **Mudança aplicada**: `balance.player_resistance_max = 6` (teto de pontos só do jogador; inimigos seguem em 10). Hihiirokane cai de ~148 mil para ~18,5 mil PV efetivos e a imunidade por equipamento deixa de existir; nada mais foi mexido sem evidência. Conteúdo de fim de jogo mais difícil fica como ideia (`docs/ideias.md`).
- **Caça a bugs**: varredura por navegador (3 raças × painéis, teclas, teleporte por regiões/chefes) sem erros de console; novo `tests/fuzz.test.ts` (6 min de entradas aleatórias por raça, todas as skills, teleportes por regiões e covis, procura NaN/Infinity e faz salvar→carregar→simular) passou de primeira. Perfil de CPU de 6 s andando na vila: 94% do tempo é rasterização de GL em software do navegador sem GPU; JS (sim + preparação de render) ≈ 6%, ou seja, poucos ms por quadro. O custo real de GPU (luz de meia resolução, 2 camadas de neblina, granulado, mistura de terreno) não é mensurável aqui; para diagnosticar na máquina do usuário: `?paper=0` (granulado/tremida) e novo `?light=0` (luz e neblina).
- **QoL**: dicas de interação ("F: falar…") ficam atrás dos painéis (antes sobrepunham); lista de criação ordena o que dá para fabricar agora primeiro, depois falta de material, depois falta de estação.

## 2026-12-21 (fim de jogo: chefes Despertos + Colosso de Cinzas)
- Escolhas do usuário: chefe final + provação; liberada **depois de derrotar o Golem Ancestral**; recompensas: materiais raros, EP grande e reputação (sem skill nova).
- **Mecânica (dados + 1 campo de estado)**: `GameState.bossesKilled` (ids dos chefes mortos, salvo no save, opcional) e, em `worlds/*.json` → `lairs[]`, os campos `requires_defeated` (o covil só nasce após esses chefes) e `variants[{enemy_id, requires_defeated}]` (no (re)nascimento vale a última variante cujos requisitos estão cumpridos). Covil fechado tenta de novo a cada 5 s; o ✖ do mapa só aparece quando liberado. Os Despertos entram **no próximo renascimento** do covil (900 s), não no instante da morte do Golem.
- **Conteúdo**: 4 Despertos (`<chefe>_awakened`, escala 1,15; PV ×4/×2,5/×3,5/×2,5 e dano ×3,5/×2,5/×3/×2,5 para Rei/Ogro/Rainha/Golem, EP ×4, reputação ×2; dropam só `awakened_shard` 2–3) e o **Colosso de Cinzas** (`ash_colossus`, covil em (160,30) nas cavernas, só nasce depois dos 4 Despertos mortos; 6000 PV, 3 ataques, 3 fases com golens de pedra; dropa `colossus_heart` + 4–5 estilhaços, EP 90000 → 2700 EP, reputação nas 3 facções). Equipamento final na forja: **Katana das Cinzas** (dano ×5,5; 1 hihiirokane katana + 6 estilhaços + 1 coração) e **Armadura das Cinzas** (res. físico 6 = teto do jogador, fogo 5, veneno 3, PV +300; 1 hihiirokane armor + 10 estilhaços + 1 coração).
- Calibração pelo relatório (`npm run balance`): Despertos no conjunto de adamantita ficam em razão abate/sobrevivência ~1,2–5; Colosso em hihiirokane ~2,6; com o conjunto das Cinzas ficam fáceis (16–27), de propósito (recompensa final). Valores a confirmar jogando.
- **Arte**: Colosso e ícones novos ficam com placeholder (instrução do usuário: o resto da arte é placeholder por enquanto); Despertos reutilizam o sprite do chefe base com escala 1,15.

## 2026-12-21 (pausa: pesquisa de ferramentas gráficas e juiz)
- Pedido do usuário: pausar "mobs escalando por região" (ainda sem escolhas de design respondidas) e focar em melhorar os gráficos de personagens e NPCs. O `pesquisador` foi dividido em **`pesquisador-git`** (repositórios/GitHub, ferramentas de código aberto, e este repo) e **`pesquisador-externo`** (web fora do git: sites de ferramentas, documentação, artigos, wiki do Tensura), e foi criado o **`juiz`** (crítico chato e extremamente criterioso, avalia contra as referências do usuário; sua nota nunca vale como aprovação). Meta: ≥3 ferramentas viáveis para melhorar os gráficos de personagens.
- Agentes em `.claude/agents/`; critérios e pesos do juiz em `docs/research/criterios_juiz.md`. As **imagens de referência do usuário são privadas e ficam fora do repositório** (scratchpad), pois o repo é público e a arte é de terceiros. Novos tipos de agente só aparecem após reiniciar a sessão; nesta sessão eles rodam como `general-purpose` com a definição como instrução.

## 2026-12-21 — Pesquisa de ferramentas gráficas + veredito do juiz
- Pesquisadores (git/externo) e juiz rodaram; relatórios em `docs/research/ferramentas_graficos_{git,web}.md` e `veredito_juiz.md`. Nenhuma dependência instalada, nenhum `.vrm` ou referência no repositório.
- Juiz: documentos INSUFICIENTE (5,5); VRoid+three-vrm REPROVADO como proposto (4,8); Krita/ORA 6,7; `pixi-filters` 3,9. Nenhuma ferramenta chega a BOM. Perguntas Q28–Q34 aguardam o usuário.
