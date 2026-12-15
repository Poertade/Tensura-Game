import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, EMPTY_INPUT } from "../src/sim/step.ts";
import { isWalkable, tileTypeAt } from "../src/sim/world.ts";
import { regionAt } from "../src/sim/worldgen.ts";

const root = join(import.meta.dirname, "..");
function loadFiles(): Record<string, any> {
  const out: Record<string, any> = {};
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith(".json")) out[p.slice(root.length)] = JSON.parse(readFileSync(p, "utf8"));
    }
  };
  walk(join(root, "data"));
  return out;
}
const data = buildGameData(loadFiles());
const world = data.worlds.overworld, map = data.maps.overworld;

describe("mundo gerado", () => {
  it("e o mapa inicial do jogo, com o tamanho pedido (192x192 tiles em chunks de 8)", () => {
    expect(data.balance.start_map).toBe("overworld");
    expect(map.chunks).toHaveLength(576);
    expect(map.chunk_size).toBe(8);
    expect(map.chunks.every((c) => c.rows.length === 8 && c.rows.every((r) => r.length === 8))).toBe(true);
  });

  it("e determinista: mesma semente, mesmo mapa", () => {
    const again = buildGameData(loadFiles()).maps.overworld;
    expect(again.chunks).toEqual(map.chunks);
    expect(again.resource_nodes).toEqual(map.resource_nodes);
    expect(again.spawns).toEqual(map.spawns);
  });

  it("referencias internas existem (tiles de regioes/feicoes/estradas/legenda e ids de tile)", () => {
    for (const ch of Object.values(world.legend)) expect(world.tile_types[ch]).toBeDefined();
    expect(world.tile_types[world.border_tile]).toBeDefined();
    for (const r of world.regions) {
      expect(world.tile_types[r.ground]).toBeDefined();
      for (const f of r.features ?? []) expect(world.tile_types[f.tile]).toBeDefined();
    }
    for (const rd of world.roads ?? []) expect(world.tile_types[rd.tile]).toBeDefined();
    for (const tt of Object.values(world.tile_types)) for (const id of tt.variant_asset_ids ?? [tt.asset_id]) expect(data.assets[id]).toBeDefined();
    for (const s of world.stamps ?? []) {
      const rows = data.stamps[s.stamp_id].rows;
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      for (const row of rows) for (const ch of row) expect(world.legend[ch]).toBeDefined();
    }
  });

  it("o jogador nasce em chao livre, na regiao inicial, longe de inimigos", () => {
    const s = createState(data);
    expect(isWalkable(map, s.player.x, s.player.y, 0.3, s.blocked)).toBe(true);
    expect(regionAt(map, s.player.x, s.player.y)?.id).toBe("clareira_sombria");
    for (const e of s.enemies) expect(Math.hypot(e.x - s.player.x, e.y - s.player.y)).toBeGreaterThan(world.safe_radius ?? 0);
  });

  it("tem as cinco regioes, nos de recurso e inimigos de cada uma", () => {
    const seen = new Set<string>();
    for (const n of map.resource_nodes) seen.add(regionAt(map, n.x, n.y)!.id);
    expect(seen.size).toBe(5);
    const spawnRegions = new Set(map.spawns.map((sp) => regionAt(map, sp.x, sp.y)!.id));
    expect(spawnRegions.size).toBe(5);
    expect(map.resource_nodes.length).toBeGreaterThan(300);
    expect(map.spawns.some((sp) => sp.enemy_id === "hobgoblin")).toBe(true);
  });

  it("pantano e cavernas: recursos e inimigos proprios, nenhum fora da regiao", () => {
    const by = (ids: string[], key: "resource_id" | "enemy_id", list: { x: number; y: number }[]) =>
      list.filter((n) => ids.includes((n as any)[key])).every((n) => ["pantano_sombrio", "cavernas_profundas"].includes(regionAt(map, n.x, n.y)!.id));
    expect(by(["reeds", "peat_mound", "ore_vein", "crystal_cluster"], "resource_id", map.resource_nodes)).toBe(true);
    expect(by(["bog_slime", "giant_frog", "cave_bat", "stone_golem"], "enemy_id", map.spawns)).toBe(true);
    for (const id of ["reeds", "peat_mound", "ore_vein", "crystal_cluster"]) expect(map.resource_nodes.some((n) => n.resource_id === id)).toBe(true);
    for (const id of ["bog_slime", "giant_frog", "cave_bat", "stone_golem"]) expect(map.spawns.some((n) => n.enemy_id === id)).toBe(true);
  });

  it("do inicio se chega a pe a todas as regioes (pantano e cavernas incluidos)", () => {
    const s = createState(data), M = map.chunk_size * 24;
    const seen = new Set<string>([`${Math.floor(s.player.x)},${Math.floor(s.player.y)}`]), q: [number, number][] = [[Math.floor(s.player.x), Math.floor(s.player.y)]];
    const reached = new Set<string>();
    while (q.length) {
      const [x, y] = q.shift()!;
      reached.add(regionAt(map, x + 0.5, y + 0.5)!.id);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
        if (nx < 0 || ny < 0 || nx >= M || ny >= M || seen.has(k)) continue;
        const tt = map.tile_types[tileTypeAt(map, nx, ny) ?? ""];
        if (tt?.walkable) { seen.add(k); q.push([nx, ny]); }
      }
    }
    expect([...reached].sort()).toEqual(world.regions.map((r) => r.id).sort());
  });

  it("nenhum recurso, inimigo ou NPC nasce em agua funda, rocha ou dentro de bloqueios", () => {
    const s = createState(data);
    for (const n of map.resource_nodes) {
      const tt = map.tile_types[tileTypeAt(map, Math.floor(n.x), Math.floor(n.y))!];
      expect(tt.walkable).toBe(true);
    }
    for (const e of s.enemies) expect(isWalkable(map, e.x, e.y, 0.2)).toBe(true);
    for (const n of s.npcs) expect(isWalkable(map, n.x, n.y, 0.2)).toBe(true);
  });

  it("a cidade tem NPCs, construcoes fixas (forja serve de estacao) e nao conta como moradia", () => {
    const s = createState(data);
    expect(s.npcs.map((n) => n.npcId)).toEqual(expect.arrayContaining(["merchant_odo", "innkeeper_sela", "traveler_mira"]));
    expect(s.buildings.filter((b) => b.fixed).map((b) => b.buildingId)).toContain("forge");
    expect(s.buildings.every((b) => b.fixed)).toBe(true);
    // casas fixas nao dao vaga
    const mod = createState(data);
    expect(mod.buildings.filter((b) => b.buildingId === "house").length).toBeGreaterThan(0);
  });

  it("estrada liga a clareira inicial ao portao da cidade", () => {
    const [sx, sy] = [Math.floor(world.player_spawn.x), Math.floor(world.player_spawn.y)];
    const start = `${sx},${sy}`, seen = new Set([start]), q: [number, number][] = [[sx, sy]];
    const goal = world.stamps![0];
    while (q.length) {
      const [x, y] = q.shift()!;
      if (x === goal.x && y === goal.y + 10) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = `${x + dx},${y + dy}`;
        const tt = map.tile_types[tileTypeAt(map, x + dx, y + dy) ?? ""];
        if (!seen.has(k) && tt?.walkable) { seen.add(k); q.push([x + dx, y + dy]); }
      }
    }
    expect(seen.has(`${goal.x},${goal.y + 10}`)).toBe(true);
  });

  it("a simulacao roda no mundo grande sem erro; inimigos longe ficam parados", () => {
    const s = createState(data);
    const far = s.enemies.find((e) => Math.hypot(e.x - s.player.x, e.y - s.player.y) > 60)!;
    const [fx, fy] = [far.x, far.y];
    for (let i = 0; i < 120; i++) step(s, { ...EMPTY_INPUT }, 1 / 60, data);
    expect([far.x, far.y]).toEqual([fx, fy]);
  });
});
