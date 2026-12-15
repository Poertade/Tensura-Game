import type { EventDef, GameData, MapDef } from "../data/types.ts";
import { isWalkable } from "./world.ts";
import { rand } from "./rng.ts";
import { timeOfDay } from "./time.ts";
import type { Enemy, GameState } from "./types.ts";
import { regionAt } from "./worldgen.ts";
import { housingFree } from "./followers.ts";
import { changeRep, repOf } from "./reputation.ts";

const idSeed = (id: string): number => { let h = 7; for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };

/** Centro da vila: media das construcoes do jogador; sem construcoes, o proprio jogador. */
export function villageCenter(s: GameState): { x: number; y: number } {
  const own = s.buildings.filter((b) => !b.fixed);
  if (!own.length) return { x: s.player.x, y: s.player.y };
  return { x: own.reduce((a, b) => a + b.tx + 0.5, 0) / own.length, y: own.reduce((a, b) => a + b.ty + 0.5, 0) / own.length };
}

const eventEnemies = (s: GameState): Enemy[] => s.enemies.filter((e) => e.eventId && e.state !== "dead");

function allowed(ev: EventDef, s: GameState, data: GameData, map: MapDef, tod: ReturnType<typeof timeOfDay>): boolean {
  if (ev.when === "night" && !tod.isNight) return false;
  if (ev.when === "day" && tod.isNight) return false;
  if (ev.min_night && tod.night < ev.min_night) return false;
  if (ev.requires_reputation && repOf(s, ev.requires_reputation.faction_id) < ev.requires_reputation.min) return false;
  if (ev.spawn_npc && (s.npcs.filter((n) => n.npcId === ev.spawn_npc!.npc_id).length >= ev.spawn_npc.max_alive || housingFree(s, data) < 1)) return false;
  if (ev.regions) { const r = regionAt(map, s.player.x, s.player.y); if (!r || !ev.regions.includes(r.id)) return false; }
  return true;
}

function fire(ev: EventDef, s: GameState, data: GameData, map: MapDef, night: number, roll: number): number {
  const scale = Math.min(ev.max_scale ?? 1, 1 + (ev.scale_per_night ?? 0) * Math.max(0, night - 1));
  const c = ev.target === "village" ? villageCenter(s) : { x: s.player.x, y: s.player.y };
  if (ev.spawn_npc) { // chegada de um NPC (ex.: viajante que quer morar na vila)
    const def = data.npcs[ev.spawn_npc.npc_id];
    for (let attempt = 0; attempt < 16; attempt++) {
      const ang = rand(idSeed(ev.id), roll, 301 + attempt) * Math.PI * 2;
      const d = ev.spawn_distance.min + rand(idSeed(ev.id), roll, 401 + attempt) * (ev.spawn_distance.max - ev.spawn_distance.min);
      const x = c.x + Math.cos(ang) * d, y = c.y + Math.sin(ang) * d;
      if (!isWalkable(map, x, y, def.stats.radius, s.blocked)) continue;
      const uid = s.nextUid++;
      s.npcs.push({ uid, npcId: def.id, x, y, facing: 0, agreed: false, variant: uid % (def.variants?.length ?? 1) });
      return 1;
    }
    return 0;
  }
  const room = data.balance.events.max_active - eventEnemies(s).length;
  let spawned = 0, n = 0;
  for (const g of ev.groups ?? []) {
    if (g.min_night && night < g.min_night) continue;
    const base = g.min + Math.floor(rand(idSeed(ev.id), roll, 11 + n) * (g.max - g.min + 1));
    const count = Math.round(base * scale);
    for (let i = 0; i < count && spawned < room; i++, n++) {
      for (let attempt = 0; attempt < 12; attempt++) {
        const ang = rand(idSeed(ev.id), roll, 101 + n * 16 + attempt) * Math.PI * 2;
        const d = ev.spawn_distance.min + rand(idSeed(ev.id), roll, 202 + n * 16 + attempt) * (ev.spawn_distance.max - ev.spawn_distance.min);
        const x = c.x + Math.cos(ang) * d, y = c.y + Math.sin(ang) * d, def = data.enemies[g.enemy_id];
        if (!isWalkable(map, x, y, def.stats.radius, s.blocked)) continue;
        s.enemies.push({ uid: s.nextUid++, defId: g.enemy_id, spawnIndex: -1, x, y, hp: def.stats.hp, state: "chase", timer: 0, cooldown: 0, facing: 0, target: -1, eventId: ev.id, goal: { x: c.x, y: c.y } });
        spawned++;
        break;
      }
    }
  }
  return spawned;
}

/** Sorteia eventos (ondas noturnas, emboscadas por regiao) e remove as ondas da noite ao amanhecer. */
export function stepEvents(s: GameState, data: GameData, dt: number, map: MapDef): void {
  const tod = timeOfDay(s, data);
  if (tod.isNight) s.activeNight = tod.night;
  else if (s.activeNight > 0) { // amanheceu: a vila que atravessou a noite ganha fama
    if (s.player.hp > 0) for (const ev of Object.values(data.events)) {
      if (s.eventNights[ev.id] === s.activeNight) for (const r of ev.dawn_reputation ?? []) changeRep(s, data, r.faction_id, r.amount);
    }
    s.activeNight = 0;
  }
  if (!tod.isNight) s.enemies = s.enemies.filter((e) => !(e.eventId && data.events[e.eventId]?.when === "night"));
  if (s.player.hp <= 0) return;
  for (const ev of Object.values(data.events)) {
    const left = (s.eventTimers[ev.id] ?? ev.interval_seconds) - dt;
    if (left > 0) { s.eventTimers[ev.id] = left; continue; }
    s.eventTimers[ev.id] = ev.interval_seconds;
    const roll = Math.floor(s.time);
    if (!allowed(ev, s, data, map, tod) || rand(idSeed(ev.id), roll, 3) >= ev.chance) continue;
    if (fire(ev, s, data, map, tod.night, roll) > 0) { s.events.push({ type: "event_started", eventId: ev.id }); if (tod.night) s.eventNights[ev.id] = tod.night; }
  }
}
