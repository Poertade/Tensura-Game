import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, damageEnemy, EMPTY_INPUT } from "../src/sim/step.ts";
import { applyEffects, optionAvailable, startNode } from "../src/sim/dialogue.ts";
import { changeRep, repOf, tierOf } from "../src/sim/reputation.ts";
import { deserializeState, serializeState } from "../src/sim/save.ts";
import { refreshBlocked } from "../src/sim/village.ts";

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
const DT = 1 / 60, DAY = data.balance.time.day_seconds, START = data.balance.time.start_fraction;
const at = (day: number, f: number) => (day - 1 + f - START) * DAY;
function fresh(time = 0) {
  const s = createState(data, "human");
  s.enemies = []; s.respawn = s.respawn.map(() => 1e9); s.time = time; s.npcs = []; s.eventTimers = {};
  return s;
}
const run = (s: ReturnType<typeof fresh>, secs: number, input = EMPTY_INPUT) => { for (let i = 0; i < secs / DT; i++) { s.player.hp = s.player.maxHp = 1e9; step(s, { ...input }, DT, data); } };
const goblin = (s: ReturnType<typeof fresh>, x: number, y: number, extra: object = {}) => {
  s.enemies.push({ uid: s.nextUid++, defId: "goblin_scout", spawnIndex: -1, x, y, hp: 30, state: "idle", timer: 0, cooldown: 0, facing: 0, target: 0, ...extra });
  return s.enemies[s.enemies.length - 1];
};

describe("reputacao", () => {
  it("comeca no valor da faccao e respeita os limites e os marcos", () => {
    const s = fresh();
    expect(repOf(s, "cinzalto")).toBe(0);
    changeRep(s, data, "cinzalto", 500); expect(repOf(s, "cinzalto")).toBe(100);
    changeRep(s, data, "cinzalto", -500); expect(repOf(s, "cinzalto")).toBe(-100);
    expect([-100, -50, -49, 0, 49, 50, 99, 100].map((v) => tierOf(data, v))).toEqual(["hostile", "hostile", "neutral", "neutral", "neutral", "friendly", "friendly", "ally"]);
  });

  it("matar goblin irrita o cla e agrada Cinzalto", () => {
    const s = fresh(); const e = goblin(s, s.player.x + 3, s.player.y);
    damageEnemy(s, data, e, 999, "physical");
    expect(repOf(s, "goblins")).toBe(-2);
    expect(repOf(s, "cinzalto")).toBe(1);
    expect(s.events.some((ev) => ev.type === "reputation" && ev.factionId === "goblins")).toBe(true);
  });

  it("goblins selvagens amigos nao atacam; hostis enxergam mais longe; quem apanha reage", () => {
    const aggro = data.enemies.goblin_scout.stats.aggro_radius;
    const idleAfter = (rep: number, dist: number) => {
      const s = fresh(); s.reputation.goblins = rep;
      const e = goblin(s, s.player.x + dist, s.player.y); run(s, 1);
      return e.state;
    };
    expect(idleAfter(0, aggro * 0.8)).not.toBe("idle");
    expect(idleAfter(60, aggro * 0.8)).toBe("idle");
    expect(idleAfter(0, aggro * 1.2)).toBe("idle");
    expect(idleAfter(-60, aggro * 1.2)).not.toBe("idle");
    const s = fresh(); s.reputation.goblins = 60;
    const e = goblin(s, s.player.x + 3, s.player.y);
    damageEnemy(s, data, e, 1, "physical");
    expect(e.state).toBe("chase");
  });

  it("inimigos de evento ignoram a amizade", () => {
    const s = fresh(); s.reputation.goblins = 100;
    const e = goblin(s, s.player.x + data.enemies.goblin_scout.stats.aggro_radius * 0.8, s.player.y, { eventId: "forest_ambush" });
    run(s, 1);
    expect(e.state).not.toBe("idle");
  });

  it("golpear um NPC custa reputacao com a faccao dele", () => {
    const s = fresh();
    s.npcs.push({ uid: s.nextUid++, npcId: "merchant_odo", x: s.player.x + 1, y: s.player.y, facing: 0, agreed: false, variant: 0 });
    run(s, 1, { ...EMPTY_INPUT, light: true, aimX: s.player.x + 1, aimY: s.player.y });
    expect(repOf(s, "cinzalto")).toBeLessThanOrEqual(-8);
    expect(repOf(s, "goblins")).toBe(0);
  });
});

describe("dialogos e loja", () => {
  const odo = data.dialogues.merchant_trade;
  it("o ponto de entrada depende da reputacao", () => {
    const s = fresh();
    expect(startNode(s, data, odo)).toBe("greet");
    s.reputation.cinzalto = 60; expect(startNode(s, data, odo)).toBe("greet_f");
    s.reputation.cinzalto = -60; expect(startNode(s, data, odo)).toBe("refuse");
    s.reputation.goblins = -80; expect(startNode(s, data, data.dialogues.goblin_elder_talk)).toBe("refuse");
  });
  const pick = (s: ReturnType<typeof fresh>, node: string, key: string) => {
    const o = odo.nodes[node].options.find((x) => x.text_key === key)!;
    expect(optionAvailable(s, data, o)).toBe(true);
    applyEffects(s, data, 0, o.effects);
  };
  it("compra e venda em marcos; amigos pagam menos", () => {
    const s = fresh();
    s.inventory.wood = 6;
    pick(s, "sell", "dlg.merchant.s_wood");
    expect(s.inventory).toMatchObject({ ash_mark: 1 }); expect(s.inventory.wood).toBeUndefined();
    s.inventory.ash_mark = 8;
    pick(s, "buy", "dlg.merchant.b_axe");
    expect(s.inventory.axe).toBe(1); expect(s.inventory.ash_mark ?? 0).toBe(0);
    const f = fresh(); f.inventory.ash_mark = 6;
    pick(f, "buy_f", "dlg.merchant.bf_axe");
    expect(f.inventory.axe).toBe(1); expect(f.inventory.ash_mark ?? 0).toBe(0);
    const poor = fresh(); poor.inventory.ash_mark = 7;
    expect(optionAvailable(poor, data, odo.nodes.buy.options.find((x) => x.text_key === "dlg.merchant.b_axe")!)).toBe(false);
  });
  it("favores na estalagem rendem marcos e reputacao", () => {
    const s = fresh(); s.inventory.wood = 6;
    const work = data.dialogues.innkeeper_talk.nodes.work.options;
    applyEffects(s, data, 0, work[0].effects);
    expect(s.inventory.ash_mark).toBe(3); expect(repOf(s, "cinzalto")).toBe(2);
    applyEffects(s, data, 0, work[2].effects);
    expect(s.inventory.ash_mark ?? 0).toBe(0); expect(repOf(s, "travelers")).toBe(3);
  });
});

describe("fama da vila", () => {
  const house = (s: ReturnType<typeof fresh>) => { s.buildings.push({ uid: s.nextUid++, buildingId: "house", tx: 30, ty: 99 }); refreshBlocked(s, data); };
  it("amanhecer depois de uma onda da fama; sem onda, nada", () => {
    const s = fresh(at(1, 0.8)); house(s);
    run(s, 45);
    expect(s.eventNights.night_raid).toBe(1);
    s.time = at(2, 0.5); run(s, 0.1);
    expect(repOf(s, "cinzalto")).toBeGreaterThanOrEqual(2); expect(repOf(s, "travelers")).toBe(2);
    run(s, 5);
    expect(repOf(s, "travelers")).toBe(2); // so uma vez

    const quiet = fresh(at(1, 0.8)); quiet.eventTimers = { night_raid: 1e9 };
    run(quiet, 1); quiet.time = at(2, 0.5); run(quiet, 0.1);
    expect(repOf(quiet, "travelers")).toBe(0);
  });
  it("viajantes chegam para morar so com fama e vaga livre", () => {
    const arrives = (rep: number, withHouse: boolean) => {
      const s = fresh(at(1, 0.5)); s.reputation.travelers = rep; if (withHouse) house(s);
      s.eventTimers = { traveler_arrival: 0.001 };
      const ev = data.events.traveler_arrival, chance = ev.chance; ev.chance = 1;
      try { run(s, 1); } finally { ev.chance = chance; }
      return s.npcs.filter((n) => n.npcId === "traveler_mira").length;
    };
    expect(arrives(60, true)).toBe(1);
    expect(arrives(10, true)).toBe(0);
    expect(arrives(60, false)).toBe(0);
  });
  it("reputacao, NPCs chegados e noite sobrevivem ao salvar", () => {
    const s = fresh(at(1, 0.5)); house(s); s.reputation.goblins = -33; s.eventNights.night_raid = 2; s.activeNight = 2;
    s.npcs.push({ uid: s.nextUid++, npcId: "traveler_mira", x: 31, y: 97, facing: 0, agreed: false, variant: 1 });
    const r = deserializeState(data, JSON.parse(JSON.stringify(serializeState(s))));
    expect(r.reputation.goblins).toBe(-33); expect(r.reputation.cinzalto).toBe(0);
    expect(r.eventNights.night_raid).toBe(2); expect(r.activeNight).toBe(2);
    expect(r.npcs.filter((n) => n.npcId === "traveler_mira").some((n) => n.x === 31 && n.variant === 1)).toBe(true);
  });
});
