import type { GameData } from "../data/types.ts";
import type { Enemy, GameState, Npc } from "./types.ts";

export type Tier = "hostile" | "neutral" | "friendly" | "ally";

/** Reputacao inicial de todas as faccoes. */
export const initialReputation = (data: GameData): Record<string, number> =>
  Object.fromEntries(Object.values(data.factions).map((f) => [f.id, f.start]));

export const repOf = (s: GameState, id: string): number => s.reputation[id] ?? 0;

export function tierOf(data: GameData, value: number): Tier {
  const r = data.balance.reputation;
  return value >= r.max ? "ally" : value >= r.friendly ? "friendly" : value <= r.hostile ? "hostile" : "neutral";
}

/** Soma (ou subtrai) reputacao respeitando os limites; avisa a interface com um evento. `at` = onde mostrar o numero flutuante. */
export function changeRep(s: GameState, data: GameData, factionId: string, amount: number, at?: { x: number; y: number }): void {
  if (!data.factions[factionId] || amount === 0) return;
  const r = data.balance.reputation, before = repOf(s, factionId);
  const value = Math.max(r.min, Math.min(r.max, before + amount));
  if (value === before) return;
  s.reputation[factionId] = value;
  s.events.push({ type: "reputation", factionId, amount: value - before, value, ...(at ?? {}) });
}

/** Morte de inimigo de uma faccao: perde reputacao com ela e as rivais agradecem. */
export function onEnemyKilled(s: GameState, data: GameData, e: Enemy): void {
  const fid = data.enemies[e.defId].faction, f = fid ? data.factions[fid] : undefined;
  if (!f) return;
  changeRep(s, data, f.id, -(f.kill_penalty ?? 0), e);
  for (const r of f.rivals ?? []) changeRep(s, data, r.faction_id, r.kill_bonus);
}

/** Golpe do jogador num NPC. */
export function onNpcStruck(s: GameState, data: GameData, n: Npc): void {
  const fid = data.npcs[n.npcId].faction, f = fid ? data.factions[fid] : undefined;
  if (f?.strike_penalty) changeRep(s, data, f.id, -f.strike_penalty, n);
}

/** Multiplicador do raio de deteccao de um inimigo selvagem: amigos nao atacam, hostis veem mais longe. Inimigos de evento ignoram. */
export function aggroMultiplier(s: GameState, data: GameData, e: Enemy): number {
  const fid = data.enemies[e.defId].faction;
  if (!fid || e.eventId) return 1;
  const tier = tierOf(data, repOf(s, fid));
  return tier === "friendly" || tier === "ally" ? 0 : tier === "hostile" ? data.balance.reputation.hostile_aggro_multiplier : 1;
}
