import type Decimal from "break_infinity.js";
import type { Appearance, EquipSlot } from "../data/types.ts";

export interface InputState {
  /** Intencao de movimento em eixos de TELA: x direita +, y baixo +. */
  moveX: number; moveY: number;
  /** Ponto mirado, em coordenadas de mundo (tiles). */
  aimX: number; aimY: number;
  run: boolean; sneak: boolean;
  light: boolean; heavy: boolean;
  /** "Pressionado neste quadro" (borda). */
  dodgePressed: boolean;
  /** Id do upgrade a comprar neste quadro (ou null). */
  buyUpgrade: string | null;
  /** Slot da barra pressionado neste quadro (1-9), 0 = nenhum. */
  slotPressed: number;
}

export type SimEvent =
  | { type: "hit"; x: number; y: number; amount: number; target: "enemy" | "player" }
  | { type: "kill"; x: number; y: number; ep: Decimal }
  | { type: "swing"; x: number; y: number; angle: number; range: number; arc: number; kind: "light" | "heavy" | "skill" }
  | { type: "gather"; x: number; y: number; itemId: string; count: number }
  | { type: "need_tool"; x: number; y: number; tool: "axe" | "pickaxe"; stronger?: boolean }
  | { type: "tool_broke"; x: number; y: number; itemId: string }
  | { type: "follower_down"; x: number; y: number }
  | { type: "follower_back"; x: number; y: number }
  | { type: "perm_loss"; x: number; y: number; stat: "mp" | "ap"; fraction: number }
  | { type: "event_started"; eventId: string }
  | { type: "reputation"; factionId: string; amount: number; value: number; x?: number; y?: number }
  | { type: "boss_phase"; x: number; y: number; bossId: string; phase: number }
  | { type: "boss_down"; x: number; y: number; bossId: string }
  | { type: "quest_board_upgraded"; level: number }
  | { type: "quest_done"; questId: string; marks: number }
  | { type: "player_died" };

export interface PendingAttack { kind: "light" | "heavy"; timer: number; angle: number }

export interface Player {
  x: number; y: number; facing: number;
  hp: number; maxHp: number; mp: number; maxMp: number; ap: number; maxAp: number;
  buffs: { skillId: string; stat: string; mode: "add" | "mult"; value: number; remaining: number }[];
  dodgeTimer: number; dodgeCooldown: number; dodgeDx: number; dodgeDy: number;
  attackCooldown: number; pending: PendingAttack | null;
  deadTimer: number;
}

export interface Enemy {
  uid: number; defId: string; spawnIndex: number;
  x: number; y: number; hp: number;
  state: "idle" | "chase" | "windup" | "dead";
  timer: number; cooldown: number; facing: number;
  /** Alvo atual: 0 = jogador, outro valor = uid de subordinado. */
  target: number;
  /** Inimigo de evento: id do evento, e ponto para onde marcha enquanto nao ha alvo ao alcance. */
  eventId?: string; goal?: { x: number; y: number };
  /** Chefe: fase atual, golpe em preparo (area travada no inicio do aviso), recarga por golpe, tempo para novos lacaios e volta ao covil. */
  boss?: BossState;
  /** uid do chefe que invocou este inimigo. */
  summonedBy?: number;
  /** Efeitos de estado: atordoado por `stun` s; veneno: dano/s, tempo restante, tipo e contagem para o proximo tique. */
  stun?: number; poison?: { dps: number; remaining: number; type: string; tick: number };
}
export interface BossState {
  phase: number; attackId: string | null; tele: Telegraph | null; cds: Record<string, number>; summonTimer: number; returning: boolean;
}
/** Area de aviso no chao: o dano so acontece no fim de `total` segundos, dentro desta forma. */
export interface Telegraph { shape: "circle" | "cone" | "ground"; x: number; y: number; angle: number; radius: number; arc: number; total: number; timer: number }

export type Stance = "follow" | "hold" | "home";
export interface Follower {
  variant: number; uid: number; defId: string; name: string | null; nameKey: string | null;
  x: number; y: number; hp: number; facing: number;
  stance: Stance; anchorX: number; anchorY: number;
  /** Inimigo marcado como alvo prioritario (ordem de foco). */
  focus: number | null; homeUid: number | null;
  state: "idle" | "chase" | "windup" | "down";
  /** Trabalho atribuido (data/jobs) e receita escolhida (artesao); carry = itens coletados ainda nao guardados. */
  job: string | null; jobRecipe: string | null; carry: Record<string, number>; work: WorkState | null;
  /** uid do inimigo atacado. */
  target: number; timer: number; cooldown: number;
}
/** Estado da maquina de trabalho: alvo = uid do no/construcao; avoid = alvos que travaram o caminho. */
export interface WorkState { phase: "idle" | "to_node" | "working" | "to_chest" | "to_station" | "crafting"; target: number; timer: number; stuck: number; avoid: number[]; recipe?: string; path?: { x: number; y: number }[]; pathKey?: string; status: "ok" | "night" | "danger" | "no_chest" | "no_materials" | "no_station" }
export interface Npc { variant: number; uid: number; npcId: string; x: number; y: number; facing: number; agreed: boolean }

export interface ResourceNode { uid: number; resourceId: string; x: number; y: number; hp: number; respawn: number; cycle: number }
export interface Building { uid: number; buildingId: string; tx: number; ty: number; /** Pronta no mapa (cidade): serve de estacao, nao conta como moradia. */ fixed?: boolean }

/** Missao do quadro de avisos (instancia sorteada de um modelo de data/quests). baseline = construcoes ja existentes ao aceitar. */
export interface Quest { uid: number; templateId: string; targetId: string; count: number; marks: number; accepted: boolean; progress: number; baseline: number }

export interface GameState {
  time: number; nextUid: number; raceId: string; appearance: Appearance;
  player: Player; enemies: Enemy[];
  /** Tempo restante ate reaparecer, por indice de spawn (0 = ja vivo). */
  respawn: number[];
  /** ep = carteira gastavel; epTotal = acumulado (nunca cai ao gastar). */
  ep: Decimal; epTotal: Decimal; levels: Record<string, number>;
  learned: string[]; hotbar: (string | null)[]; cooldowns: Record<string, number>;
  /** uids de inimigos preparando ataque dentro do alcance de Sentido de Perigo. */
  warnings: number[];
  /** Inventario sem limite: item -> quantidade. toolWear: usos restantes da ferramenta em uso (por item). */
  inventory: Record<string, number>; toolWear: Record<string, number>;
  /** Item equipado por espaco (sai do inventario ao equipar). */
  equipment: Record<EquipSlot, string | null>;
  nodes: ResourceNode[]; buildings: Building[];
  npcs: Npc[]; followers: Follower[];
  /** Perda permanente de magicula/aura maxima (fracao acumulada), causada por nomeacoes. */
  permLoss: { mp: number; ap: number };
  /** Tiles bloqueados por construcoes e nos solidos (chave "tx,ty"). */
  blocked: Set<string>;
  /** Nevoa do mapa: 1 = celula (balance.world.map_cell tiles) ja explorada. */
  explored: Uint8Array;
  /** Deposito da vila (itens guardados nos baus). */
  storage: Record<string, number>;
  /** Segundos restantes ate o proximo sorteio de cada evento. */
  eventTimers: Record<string, number>;
  /** Reputacao com cada faccao (-100 a 100). */
  reputation: Record<string, number>;
  /** Noite em curso (0 de dia) e, por evento, a ultima noite em que ocorreu (recompensas ao amanhecer). */
  activeNight: number; eventNights: Record<string, number>;
  /** Quadro de avisos: missoes disponiveis (accepted=false) e aceitas; dia do ultimo sorteio e contadores. */
  quests: Quest[]; questBoardLevel: number; questDay: number; questSeq: number; questsDone: number;
  /** Ids (defId) de chefes ja derrotados nesta partida; liberam covis/variantes (data/worlds lairs). */
  bossesKilled: string[];
  events: SimEvent[];
}
