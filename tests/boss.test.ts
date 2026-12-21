import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, damageEnemy, EMPTY_INPUT } from "../src/sim/step.ts";
import { isWalkable } from "../src/sim/world.ts";
import { regionAt } from "../src/sim/worldgen.ts";
import { engagedBoss } from "../src/sim/boss.ts";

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
const map = data.maps.overworld, DT = 1 / 60;

function arena(bossId = "goblin_king", dist = 5) {
  const s = createState(data, "human");
  const boss = s.enemies.find((e) => e.defId === bossId)!;
  s.enemies = s.enemies.filter((e) => e === boss); // so o chefe
  s.respawn = s.respawn.map(() => 1e9);
  s.npcs = []; s.eventTimers = {};
  s.player.maxHp = s.player.hp = 1e9;
  s.player.x = boss.x + dist; s.player.y = boss.y;
  return { s, boss };
}
const run = (s: ReturnType<typeof createState>, secs: number, stop?: () => boolean) => {
  for (let i = 0; i < secs / DT; i++) { s.player.hp = Math.min(s.player.hp, 1e9); step(s, { ...EMPTY_INPUT, aimX: s.player.x, aimY: s.player.y }, DT, data); if (stop?.()) return true; }
  return false;
};

describe("covis e chefes", () => {
  it("cada chefe nasce no centro do covil, na regiao certa, em chao livre e sem recursos na arena", () => {
    const where: Record<string, string> = { goblin_king: "floresta_sombria", plateau_ogre: "planalto_rochoso", bog_queen: "pantano_sombrio", ancient_golem: "cavernas_profundas", ash_colossus: "cavernas_profundas" };
    for (const l of data.worlds.overworld.lairs!) {
      expect(map.spawns.some((sp) => sp.enemy_id === l.enemy_id && sp.x === l.x && sp.y === l.y)).toBe(true);
      expect(regionAt(map, l.x, l.y)!.id).toBe(where[l.enemy_id]);
      expect(isWalkable(map, l.x, l.y, 0.5)).toBe(true);
      expect(map.resource_nodes.some((n) => Math.hypot(n.x - l.x, n.y - l.y) <= l.radius)).toBe(false);
      expect(map.spawns.filter((sp) => sp.enemy_id !== l.enemy_id && Math.hypot(sp.x - l.x, sp.y - l.y) <= l.radius)).toHaveLength(0);
    }
    expect(map.lairs).toHaveLength(5);
  });

  it("o golpe do chefe avisa no chao e so machuca no fim do aviso", () => {
    const { s, boss } = arena("goblin_king", 2);
    const hp0 = s.player.hp;
    expect(run(s, 5, () => boss.state === "windup")).toBe(true);
    expect(boss.boss!.tele).not.toBeNull();
    expect(s.player.hp).toBe(hp0);
    expect(engagedBoss(s, data)).toBe(boss);
    expect(run(s, 3, () => boss.state !== "windup")).toBe(true);
    expect(s.player.hp).toBeLessThan(hp0);
  });

  it("a area do golpe fica travada: sair dela a tempo evita o dano", () => {
    const { s, boss } = arena("goblin_king", 8);
    boss.hp = boss.hp * 0.2; // fase 3: arremesso de pedra (alcance 9)
    expect(run(s, 8, () => boss.state === "windup" && boss.boss!.attackId === "king_rock")).toBe(true);
    const hp0 = s.player.hp, tele = boss.boss!.tele!;
    expect(tele.shape).toBe("ground");
    s.player.x = tele.x + 6; s.player.y = tele.y; // sai da area marcada
    run(s, 3, () => boss.state !== "windup");
    expect(s.player.hp).toBe(hp0);
  });

  it("a esquiva (quadros de invulnerabilidade) tambem evita o golpe", () => {
    const { s, boss } = arena("goblin_king", 2);
    run(s, 5, () => boss.state === "windup");
    const hp0 = s.player.hp;
    let dodged = false;
    for (let i = 0; i < 4 / DT && boss.state === "windup"; i++) {
      if (boss.boss!.tele!.timer < 0.1 && !dodged) { s.player.dodgeTimer = 0.5; dodged = true; }
      step(s, { ...EMPTY_INPUT, aimX: s.player.x, aimY: s.player.y }, DT, data);
      if (dodged) s.player.dodgeTimer = Math.max(s.player.dodgeTimer, 0.1);
    }
    expect(s.player.hp).toBe(hp0);
  });

  it("muda de fase por PV, anuncia e invoca lacaios respeitando o maximo", () => {
    const { s, boss } = arena("goblin_king", 6);
    run(s, 1);
    expect(boss.boss!.phase).toBe(0);
    boss.hp = boss.hp * 0.6;
    run(s, 1);
    expect(boss.boss!.phase).toBe(1);
    run(s, 60);
    const minions = s.enemies.filter((e) => e.summonedBy === boss.uid && e.state !== "dead");
    expect(minions.length).toBeGreaterThan(0);
    expect(minions.length).toBeLessThanOrEqual(4);
  });

  it("emite o evento de fase", () => {
    const { s, boss } = arena("plateau_ogre", 6);
    run(s, 1);
    boss.hp = boss.hp * 0.4;
    const seen: number[] = [];
    for (let i = 0; i < 120; i++) { step(s, { ...EMPTY_INPUT, aimX: s.player.x, aimY: s.player.y }, DT, data); for (const ev of s.events) if (ev.type === "boss_phase") seen.push(ev.phase); }
    expect(seen).toEqual([1]);
  });

  it("ao cair, da itens raros, EP e reputacao, e os lacaios somem", () => {
    const { s, boss } = arena("goblin_king", 6);
    boss.hp = boss.hp * 0.5;
    run(s, 30);
    expect(s.enemies.some((e) => e.summonedBy === boss.uid)).toBe(true);
    const ep0 = s.epTotal, cin = s.reputation.cinzalto, trav = s.reputation.travelers;
    damageEnemy(s, data, boss, 1e6, "physical");
    expect(s.inventory.goblin_crown).toBe(1);
    expect(s.epTotal.gt(ep0.add(50))).toBe(true);
    expect(s.reputation.cinzalto).toBe(cin + 9) // +8 da recompensa, +1 do bonus de rival por matar da faccao goblin;
    expect(s.reputation.travelers).toBe(trav + 4);
    expect(s.events.some((e) => e.type === "boss_down")).toBe(true);
    step(s, { ...EMPTY_INPUT }, DT, data);
    expect(s.enemies.filter((e) => e.summonedBy === boss.uid)).toHaveLength(0);
    expect(s.respawn[boss.spawnIndex]).toBeGreaterThan(data.worlds.overworld.lairs![0].respawn_seconds - 1);
  });

  it("se o jogador foge, o chefe volta ao covil, se cura e reinicia as fases", () => {
    const { s, boss } = arena("bog_queen", 6);
    run(s, 2);
    boss.hp = boss.hp * 0.5; run(s, 1);
    expect(boss.state).not.toBe("idle");
    s.player.x = boss.x + 60; s.player.y = boss.y;
    expect(run(s, 60, () => boss.state === "idle" && !boss.boss!.returning)).toBe(true);
    expect(boss.hp).toBe(data.enemies.bog_queen.stats.hp);
    expect(boss.boss!.phase).toBe(0);
    const home = map.spawns[boss.spawnIndex];
    expect(Math.hypot(boss.x - home.x, boss.y - home.y)).toBeLessThan(1);
  });

  it("todo chefe tem fases em ordem decrescente, golpes existentes e recompensas validas", () => {
    for (const def of Object.values(data.enemies).filter((d) => d.boss)) {
      const b = def.boss!;
      expect(b.phases[0].hp_below).toBe(1);
      for (let i = 1; i < b.phases.length; i++) expect(b.phases[i].hp_below).toBeLessThan(b.phases[i - 1].hp_below);
      for (const ph of b.phases) for (const id of ph.attack_ids) expect(def.attacks.some((a) => a.id === id)).toBe(true);
      for (const a of def.attacks) expect(a.shape).toBeDefined();
    }
  });
});
