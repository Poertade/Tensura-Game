import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, EMPTY_INPUT } from "../src/sim/step.ts";
import { timeOfDay, tintAt } from "../src/sim/time.ts";
import { villageCenter } from "../src/sim/events.ts";
import { refreshBlocked } from "../src/sim/village.ts";
import { setJob } from "../src/sim/jobs.ts";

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
/** Tempo de simulacao em que o dia `day` (1 = primeiro) esta na fracao `f`. */
const at = (day: number, f: number) => (day - 1 + f - START) * DAY;
const run = (s: ReturnType<typeof createState>, secs: number) => { for (let i = 0; i < secs / DT; i++) { s.player.hp = s.player.maxHp = 1e9; step(s, { ...EMPTY_INPUT }, DT, data); } };
function fresh(time: number) {
  const s = createState(data, "human");
  s.enemies = []; s.respawn = s.respawn.map(() => 1e9); s.time = time;
  s.eventTimers = {};
  return s;
}
const addHouse = (s: ReturnType<typeof createState>) => { const b = { uid: s.nextUid++, buildingId: "house", tx: 30, ty: 99 }; s.buildings.push(b); refreshBlocked(s, data); return b; };

describe("ciclo dia/noite", () => {
  it("calcula dia, hora e noite (inclusive a madrugada)", () => {
    expect(timeOfDay(fresh(0), data)).toMatchObject({ day: 1, isNight: false, night: 0 });
    expect(timeOfDay(fresh(at(1, 0.8)), data)).toMatchObject({ day: 1, isNight: true, night: 1 });
    expect(timeOfDay(fresh(at(2, 0.1)), data)).toMatchObject({ day: 2, isNight: true, night: 1 }); // madrugada ainda e a noite 1
    expect(timeOfDay(fresh(at(2, 0.5)), data)).toMatchObject({ day: 2, isNight: false });
    expect(timeOfDay(fresh(at(2, 0.9)), data)).toMatchObject({ night: 2 });
    const noon = timeOfDay(fresh(at(1, 0.5)), data);
    expect(noon.hour).toBe(12); expect(noon.minute).toBe(0);
  });
  it("iluminacao: branca ao meio-dia, azulada a noite, continua na virada do dia", () => {
    expect(tintAt(data, 0.5)).toBe(0xffffff);
    expect(tintAt(data, 0)).toBe(tintAt(data, 1));
    const night = tintAt(data, 0.95);
    expect((night >> 16) & 255).toBeLessThan(0xc0);
    expect(night & 255).toBeGreaterThan((night >> 16) & 255);
  });
});

describe("eventos", () => {
  it("de dia nao ha onda noturna; de noite goblins surgem ao redor da vila e marcham para ela", () => {
    const day = fresh(at(1, 0.5)); addHouse(day);
    run(day, 120);
    expect(day.enemies.filter((e) => e.eventId === "night_raid")).toHaveLength(0);

    const s = fresh(at(1, 0.8)); addHouse(s);
    const c = villageCenter(s);
    const fired: string[] = [];
    for (let i = 0; i < 45 / DT; i++) { s.player.hp = s.player.maxHp = 1e9; step(s, { ...EMPTY_INPUT }, DT, data); for (const e of s.events) if (e.type === "event_started") fired.push(e.eventId); }
    const raid = s.enemies.filter((e) => e.eventId === "night_raid");
    expect(fired).toContain("night_raid");
    expect(raid.length).toBeGreaterThanOrEqual(2);
    expect(raid.every((e) => e.spawnIndex === -1)).toBe(true);
    const d0 = Math.min(...raid.map((e) => Math.hypot(e.x - c.x, e.y - c.y)));
    s.player.x = c.x + 200; // jogador longe: a onda ainda vai atras da vila
    run(s, 8);
    const after = s.enemies.filter((e) => e.eventId === "night_raid");
    expect(Math.min(...after.map((e) => Math.hypot(e.x - c.x, e.y - c.y)))).toBeLessThan(d0);
  });

  it("ao amanhecer as ondas da noite somem; emboscadas diurnas ficam", () => {
    const s = fresh(at(1, 0.8)); addHouse(s);
    run(s, 45);
    expect(s.enemies.some((e) => e.eventId === "night_raid")).toBe(true);
    s.enemies.push({ uid: s.nextUid++, defId: "goblin_scout", spawnIndex: -1, x: 1, y: 1, hp: 5, state: "idle", timer: 0, cooldown: 0, facing: 0, target: 0, eventId: "forest_ambush" });
    s.time = at(2, 0.5);
    run(s, 0.1);
    expect(s.enemies.some((e) => e.eventId === "night_raid")).toBe(false);
    expect(s.enemies.some((e) => e.eventId === "forest_ambush")).toBe(true);
  });

  it("emboscada de regiao so acontece dentro da regiao", () => {
    const ev = data.events.plateau_ambush, chance = ev.chance;
    ev.chance = 1;
    try {
      const out = fresh(at(1, 0.5)); out.player.x = 30; out.player.y = 96; // clareira
      run(out, 200);
      expect(out.enemies.filter((e) => e.eventId === "plateau_ambush")).toHaveLength(0);
      const inn = fresh(at(1, 0.5)); inn.player.x = 100.5; inn.player.y = 66.5; // planalto rochoso
      run(inn, 100);
      expect(inn.enemies.filter((e) => e.eventId === "plateau_ambush").length).toBeGreaterThan(0);
    } finally { ev.chance = chance; }
  });

  it("respeita o limite de inimigos de evento ativos", () => {
    const s = fresh(at(1, 0.8)); addHouse(s);
    run(s, 600);
    expect(s.enemies.filter((e) => e.eventId).length).toBeLessThanOrEqual(data.balance.events.max_active);
  });

  it("noites mais avancadas trazem ondas maiores", () => {
    const count = (night: number) => {
      const s = fresh(at(night, 0.8)); addHouse(s);
      s.eventTimers = { night_raid: 0.001 };
      step(s, { ...EMPTY_INPUT }, DT, data);
      return s.enemies.filter((e) => e.eventId === "night_raid").length;
    };
    expect(count(5)).toBeGreaterThan(count(1));
  });

  it("e deterministico", () => {
    const go = () => { const s = fresh(at(1, 0.8)); addHouse(s); run(s, 60); return s.enemies.map((e) => [e.defId, Math.round(e.x * 100), Math.round(e.y * 100)]); };
    expect(go()).toEqual(go());
  });

  it("os ids de regiao dos eventos existem no mundo", () => {
    const ids = new Set(data.maps[data.balance.start_map].regions!.map((r) => r.id));
    for (const ev of Object.values(data.events)) for (const r of ev.regions ?? []) expect(ids.has(r)).toBe(true);
  });
});

describe("moradores a noite", () => {
  it("coletores recolhem para casa a noite; curandeiro continua", () => {
    const s = fresh(at(1, 0.8)); const house = addHouse(s);
    const mk = (job: string) => {
      s.followers.push({ variant: 0, uid: s.nextUid++, defId: "goblin_scout", name: null, nameKey: null, x: 32, y: 98, hp: 99, facing: 0, stance: "follow", anchorX: 32, anchorY: 98,
        focus: null, homeUid: house.uid, state: "idle", target: 0, timer: 0, cooldown: 0, job: null, jobRecipe: null, carry: {}, work: null });
      const f = s.followers[s.followers.length - 1]; setJob(s, data, f.uid, job); return f;
    };
    const lumber = mk("lumberjack"), healer = mk("healer");
    run(s, 5);
    expect(lumber.work?.status).toBe("night");
    expect(lumber.work?.phase).toBe("idle");
    expect(healer.work?.status).toBe("ok");
  });
});
