import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, grantSkill, castSlot, effectiveStats, EMPTY_INPUT } from "../src/sim/step.ts";
import { serializeState, deserializeState } from "../src/sim/save.ts";
import { rand } from "../src/sim/rng.ts";

const root = join(import.meta.dirname, "..");
const files: Record<string, any> = {};
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith(".json")) files[p.slice(root.length)] = JSON.parse(readFileSync(p, "utf8")); } };
walk(join(root, "data"));
const data = buildGameData(files);
const DT = 1 / 60;

/** Varre o estado procurando NaN/Infinity em numeros (ignora Decimal e estruturas aninhadas profundas demais). */
function findBad(v: unknown, path = "", depth = 0): string | null {
  if (typeof v === "number") return Number.isFinite(v) ? null : `${path}=${v}`;
  if (depth > 4 || v === null || typeof v !== "object") return null;
  if (Array.isArray(v)) { for (let i = 0; i < Math.min(v.length, 400); i++) { const r = findBad(v[i], `${path}[${i}]`, depth + 1); if (r) return r; } return null; }
  for (const [k, x] of Object.entries(v as object)) { if (k === "explored" || k === "ep" || k === "epTotal") continue; const r = findBad(x, `${path}.${k}`, depth + 1); if (r) return r; }
  return null;
}

describe("fuzz do simulador", () => {
  for (const race of ["human", "goblin", "slime"]) {
    it(`${race}: 6 min de entradas aleatorias sem excecao nem NaN, com teleportes por regioes e chefes`, () => {
      const s = createState(data, race);
      const skills = Object.keys(data.skills);
      for (const id of skills) grantSkill(s, data, id);
      const spots = [[62, 82], [30, 30], [104, 56], [140, 140], [170, 170], [40, 150], [100, 100]];
      let t = 0;
      for (let i = 0; i < 6 * 60 * 60; i++, t++) {
        const k = Math.floor(i / 600);
        if (i % 600 === 0) { const [x, y] = spots[Math.floor(rand(1, k, 7) * spots.length)]; s.player.x = x; s.player.y = y; s.player.hp = s.player.maxHp; }
        const a = rand(2, Math.floor(i / 20), 1) * Math.PI * 2;
        step(s, {
          ...EMPTY_INPUT, moveX: Math.cos(a), moveY: Math.sin(a), aimX: s.player.x + Math.cos(a * 3), aimY: s.player.y + Math.sin(a * 3),
          run: rand(3, Math.floor(i / 90), 1) > 0.6, sneak: rand(3, Math.floor(i / 90), 2) > 0.9,
          light: rand(4, i, 1) > 0.5, heavy: rand(4, i, 2) > 0.95, dodgePressed: rand(5, i, 1) > 0.98,
          slotPressed: rand(6, i, 1) > 0.97 ? 1 + Math.floor(rand(6, i, 2) * 9) : 0,
        }, DT, data);
        s.events.length = 0;
        if (i % 300 === 0) { const bad = findBad(s); expect(bad, `estado invalido em t=${i / 60}s`).toBeNull(); }
      }
      expect(findBad(s)).toBeNull();
      // salvar/carregar apos a bagunca: o estado restaurado continua simulavel e preserva o essencial
      const raw = JSON.parse(JSON.stringify(serializeState(s)));
      const back = deserializeState(data, raw);
      expect(back.player.x).toBeCloseTo(s.player.x, 3);
      expect(back.ep.toString()).toBe(s.ep.toString());
      expect(back.learned.sort()).toEqual(s.learned.slice().sort());
      for (let i = 0; i < 600; i++) step(back, { ...EMPTY_INPUT, light: true }, DT, data);
      expect(findBad(back)).toBeNull();
    }, 120000);
  }
});
