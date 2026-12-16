import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, effectiveStats, equipItem, unequipSlot, evolveItem, recomputeMax, EMPTY_INPUT } from "../src/sim/step.ts";
import { craft, hitNode } from "../src/sim/village.ts";
import { deserializeState, serializeState } from "../src/sim/save.ts";
import Decimal from "break_infinity.js";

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
const fresh = () => { const s = createState(data, "human"); s.enemies = []; s.respawn = s.respawn.map(() => 1e9); return s; };
const TIERS = ["low_magisteel", "high_magisteel", "mithril", "orichalcum", "pure_magisteel", "adamantite", "hihiirokane"];

describe("equipamento", () => {
  it("equipar tira do inventario, soma efeitos e trocar devolve a peca anterior", () => {
    const s = fresh(), hp0 = s.player.maxHp;
    s.inventory = { low_magisteel_armor: 1, high_magisteel_armor: 1, low_magisteel_katana: 1 };
    expect(equipItem(s, data, "low_magisteel_armor")).toBe(true);
    expect(s.inventory.low_magisteel_armor).toBeUndefined();
    expect(s.player.maxHp).toBe(hp0 + 10);
    expect(effectiveStats(s, data).resist.physical).toBe(2);
    equipItem(s, data, "high_magisteel_armor");
    expect(s.inventory.low_magisteel_armor).toBe(1);
    expect(effectiveStats(s, data).resist.physical).toBe(3);
    equipItem(s, data, "low_magisteel_katana");
    const e = effectiveStats(s, data);
    expect(e.damage).toBeCloseTo(1.25); expect(e.cooldown).toBeCloseTo(0.9); expect(e.range).toBeCloseTo(1.1);
    expect(unequipSlot(s, data, "armor")).toBe(true);
    expect(s.player.maxHp).toBe(hp0);
    expect(equipItem(s, data, "iron_nada")).toBe(false);
  });

  it("a arma muda dano, alcance e recarga do golpe; a armadura reduz o dano recebido", () => {
    const base = fresh(), armed = fresh();
    armed.inventory = { hihiirokane_katana: 1 }; equipItem(armed, data, "hihiirokane_katana");
    const reach = (s: ReturnType<typeof fresh>) => {
      s.enemies.push({ uid: 999, defId: "goblin_scout", spawnIndex: -1, x: s.player.x + 1.2, y: s.player.y, hp: 1e6, state: "idle", timer: 0, cooldown: 0, facing: 0, target: 0 });
      let range = 0, cd = 0;
      step(s, { ...EMPTY_INPUT, light: true, aimX: s.player.x + 5, aimY: s.player.y }, 1 / 60, data);
      cd = s.player.attackCooldown;
      for (let i = 0; i < 30; i++) { step(s, { ...EMPTY_INPUT, aimX: s.player.x + 5, aimY: s.player.y }, 1 / 60, data); for (const e of s.events) if (e.type === "swing") range = e.range; }
      return { range, cd, hp: s.enemies.find((e) => e.uid === 999)!.hp };
    };
    const rb = reach(base), ra = reach(armed);
    expect(rb.range).toBeCloseTo(data.player.attacks.light.range);
    expect(ra.range).toBeCloseTo(data.player.attacks.light.range * 1.1);
    expect(ra.cd).toBeLessThan(rb.cd);
    expect(base.enemies.find((e) => e.uid === 999)!.hp).toBeLessThan(1e6 - 5);
    expect(armed.enemies.find((e) => e.uid === 999)!.hp).toBeLessThan(base.enemies.find((e) => e.uid === 999)!.hp); // dano x4
    const a = fresh(), b = fresh();
    b.inventory = { hihiirokane_armor: 1 }; equipItem(b, data, "hihiirokane_armor");
    const hurt = (s: ReturnType<typeof fresh>) => {
      s.enemies.push({ uid: 5, defId: "goblin_scout", spawnIndex: -1, x: s.player.x + 0.5, y: s.player.y, hp: 40, state: "chase", timer: 0, cooldown: 0, facing: 0, target: 0 });
      const h0 = s.player.hp; for (let i = 0; i < 90; i++) step(s, { ...EMPTY_INPUT, aimX: s.player.x + 9, aimY: s.player.y }, 1 / 60, data);
      return h0 - s.player.hp;
    };
    const da = hurt(a), db = hurt(b);
    expect(da).toBeGreaterThan(0);
    expect(db).toBeLessThan(da / 20); // 8 pontos de resistencia fisica = 0.5^8
  });

  it("evoluir gasta EP e troca a peca (no inventario ou equipada)", () => {
    const s = fresh();
    s.inventory = { mithril_pickaxe: 1, orichalcum_katana: 1 }; s.ep = new Decimal(1000);
    expect(evolveItem(s, data, "mithril_pickaxe")).toBe(true);
    expect(s.inventory.adamantite_pickaxe).toBe(1); expect(s.ep.toNumber()).toBe(550);
    equipItem(s, data, "orichalcum_katana");
    expect(evolveItem(s, data, "orichalcum_katana")).toBe(false); // hihiirokane custa 1500
    s.ep = new Decimal(2000);
    expect(evolveItem(s, data, "orichalcum_katana")).toBe(true);
    expect(s.equipment.weapon).toBe("hihiirokane_katana");
    expect(evolveItem(s, data, "hihiirokane_katana")).toBe(false);
  });

  it("minerio e cristal pedem ferramenta com poder minimo", () => {
    const s = fresh();
    const vein = s.nodes.find((n) => n.resourceId === "ore_vein")!, crystal = s.nodes.find((n) => n.resourceId === "crystal_cluster")!;
    s.inventory = { wooden_pickaxe: 1 };
    hitNode(s, data, vein, false);
    expect(s.events.some((e) => e.type === "need_tool" && e.stronger)).toBe(true);
    expect(vein.hp).toBe(data.resources.ore_vein.hp);
    s.events = []; s.inventory = { pickaxe: 1 };
    hitNode(s, data, vein, false); expect(vein.hp).toBeLessThan(data.resources.ore_vein.hp);
    hitNode(s, data, crystal, false);
    expect(s.events.some((e) => e.type === "need_tool" && e.stronger)).toBe(true);
    s.inventory = { low_magisteel_pickaxe: 1 }; s.events = [];
    hitNode(s, data, crystal, false); expect(crystal.hp).toBeLessThan(data.resources.crystal_cluster.hp);
  });

  it("o equipamento persiste no save e ids desconhecidos sao descartados", () => {
    const s = fresh(); s.inventory = { mithril_armor: 1, winged_shoes: 1 };
    equipItem(s, data, "mithril_armor"); equipItem(s, data, "winged_shoes");
    const raw = JSON.parse(JSON.stringify(serializeState(s)));
    const back = deserializeState(data, raw);
    expect(back.equipment).toEqual({ weapon: null, armor: "mithril_armor", amulet: "winged_shoes" });
    expect(effectiveStats(back, data).speed).toBeCloseTo(1.12);
    raw.equipment = { weapon: "winged_shoes", armor: "nao_existe", amulet: null };
    expect(deserializeState(data, raw).equipment).toEqual({ weapon: null, armor: null, amulet: null });
  });

  it("a escada de materiais e coerente: dano, poder e armadura crescem; evolucoes e receitas existem", () => {
    const val = (id: string) => data.items[id].equipment!.damage_mult!;
    for (let i = 1; i < TIERS.length; i++) {
      expect(val(`${TIERS[i]}_katana`)).toBeGreaterThan(val(`${TIERS[i - 1]}_katana`));
      expect(data.items[`${TIERS[i]}_pickaxe`].tool!.power).toBeGreaterThan(data.items[`${TIERS[i - 1]}_pickaxe`].tool!.power);
      expect(data.items[`${TIERS[i]}_armor`].equipment!.resist!.physical).toBeGreaterThanOrEqual(data.items[`${TIERS[i - 1]}_armor`].equipment!.resist!.physical);
    }
    expect(data.items.wooden_pickaxe.tool!.power).toBeLessThan(data.items.pickaxe.tool!.power);
    expect(data.items.pickaxe.tool!.power).toBeLessThan(data.items.low_magisteel_pickaxe.tool!.power);
    for (const it of Object.values(data.items)) if (it.evolves_to) {
      const to = data.items[it.evolves_to.item_id];
      expect(to).toBeDefined();
      expect(to.equipment?.slot).toBe(it.equipment?.slot); expect(to.tool?.kind).toBe(it.tool?.kind);
    }
    // toda peca de tier craftavel tem receita na forja; adamantita e hihiirokane so por evolucao
    for (const t of TIERS.slice(0, 5)) for (const k of ["axe", "pickaxe", "katana", "armor"]) expect(data.recipes[`${t}_${k}`]?.station).toBe("forge");
    for (const t of ["adamantite", "hihiirokane"]) for (const k of ["axe", "pickaxe", "katana", "armor"]) expect(data.recipes[`${t}_${k}`]).toBeUndefined();
  });

  it("e possivel fabricar a cadeia de lingotes na forja com os materiais dos biomas e dos chefes", () => {
    const s = fresh();
    s.inventory = { ore: 20, peat: 2, crystal: 8, queen_pearl: 1, ancient_core: 1, wood: 4, fiber: 4 };
    const forge = data.buildings.forge;
    s.buildings.push({ uid: 9000, buildingId: "forge", tx: Math.floor(s.player.x), ty: Math.floor(s.player.y), fixed: true });
    s.player.x = s.buildings[s.buildings.length - 1].tx + forge.footprint.w / 2; s.player.y = s.buildings[s.buildings.length - 1].ty + forge.footprint.h / 2;
    for (const id of ["low_magisteel_ingot", "high_magisteel_ingot", "mithril_ingot"]) expect(craft(s, data, id)).toBe(true);
    s.inventory.high_magisteel_ingot = 1; // outro ramo: orichalcum parte do magisteel superior
    for (const id of ["orichalcum_ingot", "pure_magisteel_ingot"]) expect(craft(s, data, id)).toBe(true);
    expect(craft(s, data, "pure_magisteel_katana")).toBe(false); // faltam lingotes
    recomputeMax(s, data);
  });
});
