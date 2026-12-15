import type Decimal from "break_infinity.js";
import type { Appearance } from "../data/types.ts";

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
}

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
  events: SimEvent[];
}
