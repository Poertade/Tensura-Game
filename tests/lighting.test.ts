import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { tintAt } from "../src/sim/time.ts";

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

describe("luz e atmosfera", () => {
  it("fontes de luz apontam para assets existentes e sao unicas", () => {
    const ids = data.lighting.sources.map((l) => l.asset_id);
    for (const id of ids) expect(data.assets[id], id).toBeDefined();
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("regioes de ambiente existem no mundo e as cavernas sao mais escuras que o resto", () => {
    const world = data.worlds.overworld, regionIds = world.regions.map((r) => r.id);
    for (const r of data.lighting.regions) expect(regionIds, r.region_id).toContain(r.region_id);
    const lum = (hex: string) => (0.3 * parseInt(hex.slice(1, 3), 16) + 0.59 * parseInt(hex.slice(3, 5), 16) + 0.11 * parseInt(hex.slice(5, 7), 16)) / 255;
    const cave = data.lighting.regions.find((r) => r.region_id === "cavernas_profundas")!;
    for (const r of data.lighting.regions) if (r !== cave) expect(lum(cave.ambient)).toBeLessThan(lum(r.ambient));
    expect(tintAt(data, 0.5)).toBe(0xffffff); // de dia ao ar livre nada escurece
  });
});
