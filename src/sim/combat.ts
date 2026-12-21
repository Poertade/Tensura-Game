import type { GameData } from "../data/types.ts";
import { resistanceMultiplier } from "./numbers.ts";
import type { GameState } from "./types.ts";

/** Dano no jogador (com resistencia da raca/buffs em `extraPoints`); trata a morte. */
export function hurtPlayer(state: GameState, data: GameData, amount: number, type: string, extraPoints: number): void {
  const p = state.player;
  const points = (data.player.resistance_points?.[type] ?? 0) + extraPoints;
  const dmg = amount * resistanceMultiplier(points, 0, { ...data.balance, resistance_max: data.balance.player_resistance_max ?? data.balance.resistance_max });
  p.hp -= dmg;
  state.events.push({ type: "hit", x: p.x, y: p.y, amount: dmg, target: "player" });
  if (p.hp <= 0) {
    p.hp = 0; p.deadTimer = data.balance.player_respawn_seconds;
    state.events.push({ type: "player_died" });
  }
}
