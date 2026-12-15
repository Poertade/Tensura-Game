import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import Decimal from "break_infinity.js";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, EMPTY_INPUT, grantSkill, recomputeMax } from "../src/sim/step.ts";
import { addItem, placeBuilding } from "../src/sim/village.ts";
import { deserializeState, serializeState } from "../src/sim/save.ts";
import { exploredDims, isExplored } from "../src/sim/explore.ts";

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
const DT = 1 / 60;
const roundtrip = (s: ReturnType<typeof createState>) => deserializeState(data, JSON.parse(JSON.stringify(serializeState(s))));

describe("nevoa de exploracao", () => {
  const map = data.maps[data.balance.start_map], cell = data.balance.world.map_cell;
  it("revela ao redor do jogador e nao longe dele", () => {
    const s = createState(data, "human");
    const p = s.player;
    expect(isExplored(s, map, cell, p.x, p.y)).toBe(true);
    expect(isExplored(s, map, cell, p.x + 60, p.y)).toBe(false);
    p.x += 40;
    step(s, { ...EMPTY_INPUT }, DT, data);
    expect(isExplored(s, map, cell, p.x, p.y)).toBe(true);
    expect(isExplored(s, map, cell, p.x - 60, p.y)).toBe(false);
  });
  it("a grade cobre o mapa inteiro", () => {
    const { cw, ch } = exploredDims(map, cell);
    expect(createState(data, "human").explored).toHaveLength(cw * ch);
  });
});

describe("salvar e carregar", () => {
  function played() {
    const s = createState(data, "human");
    s.ep = new Decimal("12345.5"); s.epTotal = new Decimal("2e30");
    s.levels.hp = 3; s.permLoss.mp = 0.05; recomputeMax(s, data);
    grantSkill(s, data, Object.keys(data.skills).find((id) => !s.learned.includes(id) && data.skills[id].activation === "active")!);
    addItem(s, "wood", 7); s.storage = { plank: 4 }; s.toolWear["axe"] = 12;
    s.player.x += 5; s.player.y += 3;
    s.buildings.push({ uid: s.nextUid++, buildingId: "house", tx: s.player.x + 2 | 0, ty: s.player.y + 2 | 0 });
    step(s, { ...EMPTY_INPUT }, DT, data);
    return s;
  }
  it("preserva o progresso apos ida e volta por JSON", () => {
    const s = played();
    const r = roundtrip(s);
    expect(r.raceId).toBe(s.raceId);
    expect(r.ep.eq(s.ep)).toBe(true); expect(r.epTotal.eq(s.epTotal)).toBe(true);
    expect(r.levels).toEqual(s.levels); expect(r.learned).toEqual(s.learned); expect(r.hotbar).toEqual(s.hotbar);
    expect(r.inventory).toEqual(s.inventory); expect(r.storage).toEqual(s.storage); expect(r.permLoss).toEqual(s.permLoss);
    expect([r.player.x, r.player.y]).toEqual([s.player.x, s.player.y]);
    expect(r.player.maxMp).toBeCloseTo(s.player.maxMp);
    expect(r.buildings.filter((b) => !b.fixed)).toEqual(s.buildings.filter((b) => !b.fixed));
    expect(r.explored).toEqual(s.explored);
    expect(r.nextUid).toBeGreaterThanOrEqual(s.nextUid);
  });
  it("uids novos nao colidem com os salvos e o jogo segue rodando", () => {
    const r = roundtrip(played());
    for (let i = 0; i < 120; i++) step(r, { ...EMPTY_INPUT }, DT, data);
    const all = [...r.enemies, ...r.nodes, ...r.buildings, ...r.npcs, ...r.followers].map((x) => x.uid);
    expect(new Set(all).size).toBe(all.length);
  });
  it("subordinados e moradia sobrevivem", () => {
    const s = createState(data, "human");
    expect(placeBuilding(s, data, "house", 0, 0)).toBeDefined();
    const house = s.buildings.find((b) => !b.fixed);
    s.followers.push({
      variant: 0, uid: s.nextUid++, defId: "goblin_scout", name: "Gob", nameKey: null, x: 1, y: 2, hp: 3, facing: 0, stance: "hold", anchorX: 1, anchorY: 2,
      focus: 99, homeUid: house?.uid ?? null, state: "chase", target: 77, timer: 1, cooldown: 1,
      job: "lumberjack", jobRecipe: null, carry: { wood: 3, ghost_item: 2 }, work: null,
    });
    const r = roundtrip(s);
    expect(r.followers).toHaveLength(1);
    expect(r.followers[0]).toMatchObject({ name: "Gob", stance: "hold", hp: 3, focus: null, target: 0, state: "idle", homeUid: house?.uid ?? null, job: "lumberjack", carry: { wood: 3 } });
  });
  it("descarta ids desconhecidos e rejeita saves invalidos", () => {
    const raw = JSON.parse(JSON.stringify(serializeState(played())));
    raw.inventory["item_que_nao_existe"] = 5; raw.learned.push("skill_fantasma"); raw.buildings.push({ uid: 9999, buildingId: "nada", tx: 0, ty: 0 });
    const r = deserializeState(data, raw);
    expect(r.inventory["item_que_nao_existe"]).toBeUndefined();
    expect(r.learned).not.toContain("skill_fantasma");
    expect(() => deserializeState(data, null)).toThrow();
    expect(() => deserializeState(data, { ...raw, version: 99 })).toThrow();
    expect(() => deserializeState(data, { ...raw, raceId: "xx" })).toThrow();
  });
  it("tolera numeros corrompidos sem quebrar", () => {
    const raw = JSON.parse(JSON.stringify(serializeState(createState(data, "human"))));
    raw.ep = "abc"; raw.player.x = "oi"; raw.explored = "01";
    const r = deserializeState(data, raw);
    expect(r.ep.eq(0)).toBe(true);
    expect(Number.isFinite(r.player.x)).toBe(true);
  });
});
