import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import Decimal from "break_infinity.js";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, castSlot, effectiveStats, grantSkill, learnSkill, learnStatus, EMPTY_INPUT } from "../src/sim/step.ts";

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

/** Estado so com um inimigo `defId` perto do jogador. */
function arena(defId: string, dist = 2) {
  const s = createState(data, "human");
  const e = s.enemies.find((x) => x.defId === defId)!;
  s.enemies = s.enemies.filter((x) => x === e); s.respawn = s.respawn.map(() => 1e9);
  s.npcs = []; s.eventTimers = {}; s.player.maxHp = s.player.hp = 1e9; s.player.maxMp = s.player.mp = 1e9; s.player.maxAp = s.player.ap = 1e9;
  s.player.x = e.x - dist; s.player.y = e.y;
  return { s, e };
}
const run = (s: ReturnType<typeof createState>, secs: number) => {
  for (let i = 0; i < secs / DT; i++) { s.player.hp = 1e9; step(s, { ...EMPTY_INPUT, aimX: s.player.x + 1, aimY: s.player.y }, DT, data); }
};
const cast = (s: ReturnType<typeof createState>, id: string) => {
  grantSkill(s, data, id); s.player.facing = 0;
  return castSlot(s, data, s.hotbar.indexOf(id) + 1, effectiveStats(s, data));
};

describe("skills dos chefes", () => {
  it("cada skill com requisito pede uma essencia que um chefe realmente dropa", () => {
    const drops = new Set(Object.values(data.enemies).flatMap((d) => (d.boss?.rewards?.items ?? []).map((i) => i.item_id)));
    const withItems = Object.values(data.skills).filter((s) => s.requires?.items?.length);
    expect(withItems).toHaveLength(8);
    for (const sk of withItems) for (const it of sk.requires!.items!) expect(drops.has(it.item_id), `${sk.id} -> ${it.item_id}`).toBe(true);
    // cada chefe ensina uma ativa e uma passiva
    for (const boss of Object.values(data.enemies).filter((d) => d.boss && !d.id.endsWith("_awakened") && d.id !== "ash_colossus")) { // Despertos e Colosso nao ensinam skills
      const mine = withItems.filter((s) => s.requires!.items!.some((i) => i.item_id === `${boss.id}_essence`));
      expect(mine.map((s) => s.activation).sort(), boss.id).toEqual(["active", "passive"]);
    }
  });

  it("aprender exige a essencia e o EP, e consome a essencia", () => {
    const s = createState(data, "human"), id = "ogre_slam", sk = data.skills[id];
    s.ep = new Decimal(1e6);
    expect(learnStatus(s, data, id)).toBe("no_item");
    expect(learnSkill(s, data, id)).toBe(false);
    s.inventory.plateau_ogre_essence = 2; s.ep = new Decimal(sk.learn_cost_ep - 1);
    expect(learnStatus(s, data, id)).toBe("no_ep");
    s.ep = new Decimal(sk.learn_cost_ep);
    expect(learnSkill(s, data, id)).toBe(true);
    expect(s.inventory.plateau_ogre_essence).toBe(1);
    expect(s.ep.toNumber()).toBe(0);
    expect(s.hotbar).toContain(id);
  });

  it("atordoar: o inimigo para de andar e perde o golpe em preparo", () => {
    const { s, e } = arena("goblin_scout", 2.2);
    cast(s, "commanding_roar");
    expect(e.stun ?? 0).toBeGreaterThan(2);
    const x0 = e.x, y0 = e.y, hp0 = s.player.hp;
    run(s, 2);
    expect(e.x).toBe(x0); expect(e.y).toBe(y0);
    expect(s.player.hp).toBe(hp0 === 1e9 ? 1e9 : hp0);
    run(s, 1.5);
    expect(e.stun).toBeUndefined();
    expect(Math.hypot(e.x - x0, e.y - y0)).toBeGreaterThan(0); // voltou a se mexer
  });

  it("chefes sofrem so uma fracao do atordoamento", () => {
    const { s, e } = arena("ancient_golem", 2);
    cast(s, "ogre_slam");
    expect(e.stun!).toBeCloseTo(1.5 * data.balance.status.boss_stun_mult, 5);
  });

  it("veneno: dano por segundo ao longo do tempo, que acaba sozinho e pode matar", () => {
    const { s, e } = arena("hobgoblin", 2);
    const hp0 = e.hp; cast(s, "toxic_mist");
    expect(e.poison).toBeDefined();
    run(s, 3.2);
    const dealt = hp0 - e.hp, sk = data.skills.toxic_mist.blocks[0] as any;
    expect(dealt).toBeGreaterThan(sk.effects[0].dps * 2); // ~3 tiques menos resistencia
    expect(dealt).toBeLessThanOrEqual(sk.effects[0].dps * 4);
    run(s, 10);
    expect(e.poison).toBeUndefined();
    const hp1 = e.hp; run(s, 3); expect(e.hp).toBeGreaterThanOrEqual(hp1 - 0.001);
    // mata com EP
    const { s: s2, e: e2 } = arena("bog_slime", 2); e2.hp = 5; cast(s2, "toxic_mist");
    const ep0 = s2.ep; run(s2, 2);
    expect(s2.enemies.includes(e2)).toBe(false); expect(s2.ep.gt(ep0)).toBe(true);
  });

  it("passivas dos chefes alteram os atributos efetivos", () => {
    const s = createState(data, "human"), base = effectiveStats(s, data);
    for (const id of ["ogre_might", "warlord_presence", "stone_skin", "swamp_blessing"]) grantSkill(s, data, id);
    const eff = effectiveStats(s, data);
    expect(eff.damage).toBeCloseTo(base.damage * 1.12, 5);
    expect(eff.speed).toBeCloseTo(base.speed * 1.08 * 0.95, 5);
    expect(eff.resist.physical ?? 0).toBe((base.resist.physical ?? 0) + 2);
    expect(eff.resist.poison ?? 0).toBe((base.resist.poison ?? 0) + 2);
    s.player.hp = 1; step(s, EMPTY_INPUT, 1, data);
    expect(s.player.hp).toBeCloseTo(1.6, 1); // regeneracao 0,6/s
  });
});
