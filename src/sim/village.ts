import type { BuildingDef, GameData, ItemStack, MapDef } from "../data/types.ts";
import { rand } from "./rng.ts";
import type { GameState, ResourceNode } from "./types.ts";
import { tileTypeAt } from "./world.ts";
import { effectiveStats } from "./step.ts";

// ---------- inventario ----------
export const countOf = (s: GameState, id: string): number => s.inventory[id] ?? 0;
export const hasItems = (s: GameState, stacks: ItemStack[]): boolean => stacks.every((x) => countOf(s, x.item_id) >= x.count);
export function addItem(s: GameState, id: string, n: number): void { s.inventory[id] = countOf(s, id) + n; }
export function removeItems(s: GameState, stacks: ItemStack[]): void {
  for (const x of stacks) {
    const left = countOf(s, x.item_id) - x.count;
    if (left > 0) s.inventory[x.item_id] = left; else delete s.inventory[x.item_id];
  }
}

// ---------- bloqueio por construcoes e nos ----------
export function refreshBlocked(s: GameState, data: GameData): void {
  const b = new Set<string>();
  for (const bd of s.buildings) {
    const def = data.buildings[bd.buildingId];
    if (!def.blocks_movement) continue;
    for (let i = 0; i < def.footprint.w; i++) for (let j = 0; j < def.footprint.h; j++) b.add(`${bd.tx + i},${bd.ty + j}`);
  }
  for (const p of data.maps[data.balance.start_map].props ?? []) if (p.blocks) b.add(`${Math.floor(p.x)},${Math.floor(p.y)}`);
  for (const n of s.nodes) {
    if (n.respawn > 0 || !data.resources[n.resourceId].blocks_movement) continue;
    b.add(`${Math.floor(n.x)},${Math.floor(n.y)}`);
  }
  s.blocked = b;
}

export function spawnNodes(s: GameState, data: GameData, map: MapDef): void {
  s.nodes = map.resource_nodes.map((n) => ({
    uid: s.nextUid++, resourceId: n.resource_id, x: n.x, y: n.y, hp: data.resources[n.resource_id].hp, respawn: 0, cycle: 0,
  }));
  refreshBlocked(s, data);
}

// ---------- coleta ----------
function bestTool(s: GameState, data: GameData, kind: "axe" | "pickaxe") {
  let best: { itemId: string; power: number } | null = null;
  for (const [id, n] of Object.entries(s.inventory)) {
    const t = data.items[id]?.tool;
    if (n > 0 && t?.kind === kind && (!best || t.power > best.power)) best = { itemId: id, power: t.power };
  }
  return best;
}

/** Um golpe (leve = 1, pesado = heavy_multiplier) num no de recurso. */
export function hitNode(s: GameState, data: GameData, n: ResourceNode, heavy: boolean): void {
  const def = data.resources[n.resourceId];
  let power = data.balance.gather.bare_hand_power;
  let toolId: string | null = null;
  if (def.tool !== "none") {
    const tool = bestTool(s, data, def.tool);
    if (!tool) { s.events.push({ type: "need_tool", x: n.x, y: n.y, tool: def.tool }); return; }
    if (tool.power < (def.min_tool_power ?? 0)) { s.events.push({ type: "need_tool", x: n.x, y: n.y, tool: def.tool, stronger: true }); return; }
    power = tool.power; toolId = tool.itemId;
  }
  power *= effectiveStats(s, data).gather;
  if (heavy) power *= data.balance.gather.heavy_multiplier;
  n.hp -= power;
  if (toolId) {
    const max = data.items[toolId].tool!.durability;
    const left = (s.toolWear[toolId] ?? max) - 1;
    if (left <= 0) {
      removeItems(s, [{ item_id: toolId, count: 1 }]);
      delete s.toolWear[toolId];
      s.events.push({ type: "tool_broke", x: n.x, y: n.y, itemId: toolId });
    } else s.toolWear[toolId] = left;
  }
  if (n.hp > 0) return;
  for (const d of breakNode(s, data, n)) addItem(s, d.item_id, d.count);
}

/** No de recurso esgotado: rende os drops (devolvidos), entra em rebrote. Gera eventos de coleta. */
export function breakNode(s: GameState, data: GameData, n: ResourceNode): ItemStack[] {
  const def = data.resources[n.resourceId], out: ItemStack[] = [];
  for (const d of def.drops) {
    const count = d.min + Math.floor(rand(n.uid, n.cycle, d.item_id.length) * (d.max - d.min + 1));
    if (count <= 0) continue;
    out.push({ item_id: d.item_id, count });
    s.events.push({ type: "gather", x: n.x, y: n.y, itemId: d.item_id, count });
  }
  n.respawn = def.respawn_seconds; n.cycle++;
  refreshBlocked(s, data);
  return out;
}

export function tickNodes(s: GameState, data: GameData, dt: number): void {
  let changed = false;
  for (const n of s.nodes) {
    if (n.respawn <= 0) continue;
    n.respawn -= dt;
    if (n.respawn <= 0) { n.respawn = 0; n.hp = data.resources[n.resourceId].hp; changed = true; }
  }
  if (changed) refreshBlocked(s, data);
}

// ---------- crafting ----------
export function stationsNear(s: GameState, data: GameData): Set<string> {
  const out = new Set<string>(["hand"]);
  const p = s.player;
  for (const b of s.buildings) {
    const def = data.buildings[b.buildingId];
    if (!def.provides_station) continue;
    const cx = b.tx + def.footprint.w / 2, cy = b.ty + def.footprint.h / 2;
    if (Math.hypot(cx - p.x, cy - p.y) <= data.balance.station_radius) out.add(def.provides_station);
  }
  return out;
}

export type CraftStatus = "ok" | "no_station" | "no_items";
export function craftStatus(s: GameState, data: GameData, recipeId: string): CraftStatus {
  const r = data.recipes[recipeId];
  if (!stationsNear(s, data).has(r.station)) return "no_station";
  return hasItems(s, r.inputs) ? "ok" : "no_items";
}
export function craft(s: GameState, data: GameData, recipeId: string): boolean {
  if (craftStatus(s, data, recipeId) !== "ok") return false;
  const r = data.recipes[recipeId];
  removeItems(s, r.inputs);
  addItem(s, r.output.item_id, r.output.count);
  return true;
}

// ---------- construcao ----------
export type PlaceStatus = "ok" | "terrain" | "blocked" | "range" | "cost" | "player";
export function placeStatus(s: GameState, data: GameData, def: BuildingDef, tx: number, ty: number): PlaceStatus {
  const map = data.maps[data.balance.start_map], p = s.player;
  const { w, h } = def.footprint;
  if (Math.hypot(tx + w / 2 - p.x, ty + h / 2 - p.y) > data.balance.build_range) return "range";
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
    const t = tileTypeAt(map, tx + i, ty + j);
    if (!t || !map.tile_types[t].walkable) return "terrain";
  }
  for (const b of s.buildings) {
    const o = data.buildings[b.buildingId].footprint;
    if (tx < b.tx + o.w && b.tx < tx + w && ty < b.ty + o.h && b.ty < ty + h) return "blocked";
  }
  for (const n of s.nodes) {
    if (n.respawn > 0) continue;
    const nx = Math.floor(n.x), ny = Math.floor(n.y);
    if (nx >= tx && nx < tx + w && ny >= ty && ny < ty + h && data.resources[n.resourceId].blocks_movement) return "blocked";
  }
  if (def.blocks_movement) {
    // jogador nao pode ficar preso dentro da construcao
    const r = data.player.stats.radius;
    if (p.x + r > tx && p.x - r < tx + w && p.y + r > ty && p.y - r < ty + h) return "player";
  }
  return hasItems(s, def.cost) ? "ok" : "cost";
}
export function placeBuilding(s: GameState, data: GameData, buildingId: string, tx: number, ty: number): boolean {
  const def = data.buildings[buildingId];
  if (placeStatus(s, data, def, tx, ty) !== "ok") return false;
  removeItems(s, def.cost);
  s.buildings.push({ uid: s.nextUid++, buildingId, tx, ty });
  refreshBlocked(s, data);
  return true;
}
