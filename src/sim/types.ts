import type Decimal from "break_infinity.js";

export interface InputState {
  /** Intencao de movimento em eixos de TELA: x direita +, y baixo +. */
  moveX: number; moveY: number;
  /** Ponto mirado, em coordenadas de mundo (tiles). */
  aimX: number; aimY: number;
  run: boolean; sneak: boolean;
  light: boolean; heavy: boolean;
  /** "Pressionado neste quadro" (borda). */
  dodgePressed: boolean; buyHpPressed: boolean;
}

export type SimEvent =
  | { type: "hit"; x: number; y: number; amount: number; target: "enemy" | "player" }
  | { type: "kill"; x: number; y: number; ep: Decimal }
  | { type: "swing"; x: number; y: number; angle: number; range: number; arc: number; kind: "light" | "heavy" }
  | { type: "player_died" };

export interface PendingAttack { kind: "light" | "heavy"; timer: number; angle: number }

export interface Player {
  x: number; y: number; facing: number;
  hp: number; maxHp: number;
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
  time: number; nextUid: number;
  player: Player; enemies: Enemy[];
  /** Tempo restante ate reaparecer, por indice de spawn (0 = ja vivo). */
  respawn: number[];
  ep: Decimal; levels: Record<string, number>;
  events: SimEvent[];
}
