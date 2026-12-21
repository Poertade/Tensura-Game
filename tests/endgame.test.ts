import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, damageEnemy, EMPTY_INPUT } from "../src/sim/step.ts";
import { serializeState, deserializeState } from "../src/sim/save.ts";
import { craftStatus } from "../src/sim/village.ts";

const root = join(import.meta.dirname, "..");
const files: Record<string, any> = {};
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith(".json")) files[p.slice(root.length)] = JSON.parse(readFileSync(p, "utf8")); } };
walk(join(root, "data"));
const data = buildGameData(files);
const DT = 1 / 60;
const AWAKENED = ["goblin_king", "plateau_ogre", "bog_queen", "ancient_golem"].map((b) => `${b}_awakened`);
const alive = (s: ReturnType<typeof createState>, id: string) => s.enemies.filter((e) => e.defId === id && e.state !== "dead");
/** Forca o renascimento imediato de todos os covis e roda alguns segundos longe do jogador. */
function respawnAll(s: ReturnType<typeof createState>): void {
  s.player.x = 5; s.player.y = 5; s.player.hp = s.player.maxHp = 1e9;
  s.enemies = s.enemies.filter((e) => !data.enemies[e.defId].boss);
  s.respawn = s.respawn.map((t, i) => (data.maps[data.balance.start_map].spawns[i].variants || data.maps[data.balance.start_map].spawns[i].requires_defeated ? 0.01 : t));
  for (let i = 0; i < 6 * 60; i++) step(s, EMPTY_INPUT, DT, data);
}

describe("fim de jogo: chefes Despertos e Colosso de Cinzas", () => {
  it("no inicio so os chefes normais existem e o covil final esta fechado", () => {
    const s = createState(data, "human");
    for (const b of ["goblin_king", "plateau_ogre", "bog_queen", "ancient_golem"]) expect(alive(s, b)).toHaveLength(1);
    expect(alive(s, "ash_colossus")).toHaveLength(0);
    for (const a of AWAKENED) expect(alive(s, a)).toHaveLength(0);
  });

  it("derrotar o Golem Ancestral troca os chefes por versoes Despertas no proximo renascimento", () => {
    const s = createState(data, "human");
    const golem = alive(s, "ancient_golem")[0];
    damageEnemy(s, data, golem, 1e9, "physical");
    expect(s.bossesKilled).toContain("ancient_golem");
    respawnAll(s);
    for (const a of AWAKENED) expect(alive(s, a), a).toHaveLength(1);
    for (const b of ["goblin_king", "plateau_ogre", "bog_queen", "ancient_golem"]) expect(alive(s, b)).toHaveLength(0);
    expect(alive(s, "ash_colossus")).toHaveLength(0);
    // Desperto e mais forte que o normal
    for (const a of AWAKENED) { const d = data.enemies[a], base = data.enemies[a.replace("_awakened", "")]; expect(d.stats.hp).toBeGreaterThan(base.stats.hp * 2); expect(d.ep_value).toBeGreaterThan(base.ep_value); }
  });

  it("o Colosso so nasce depois dos 4 Despertos e dropa o coracao", () => {
    const s = createState(data, "human");
    s.bossesKilled = ["ancient_golem", ...AWAKENED.slice(0, 3)];
    respawnAll(s);
    expect(alive(s, "ash_colossus")).toHaveLength(0);
    s.bossesKilled.push(AWAKENED[3]);
    respawnAll(s);
    const c = alive(s, "ash_colossus");
    expect(c).toHaveLength(1);
    damageEnemy(s, data, c[0], 1e9, "physical");
    expect(s.inventory.colossus_heart).toBe(1);
    expect(s.inventory.awakened_shard).toBeGreaterThanOrEqual(4);
  });

  it("chefes derrotados sobrevivem ao salvar/carregar", () => {
    const s = createState(data, "human"); s.bossesKilled = ["ancient_golem", AWAKENED[0]];
    const back = deserializeState(data, JSON.parse(JSON.stringify(serializeState(s))));
    expect(back.bossesKilled).toEqual(["ancient_golem", AWAKENED[0]]);
    expect(deserializeState(data, { ...JSON.parse(JSON.stringify(serializeState(s))), bossesKilled: ["nao_existe", 5] }).bossesKilled).toEqual([]);
  });

  it("equipamento final exige estilhacos e o coracao (e a peca hihiirokane)", () => {
    const s = createState(data, "human");
    s.inventory.hihiirokane_katana = 1; s.inventory.awakened_shard = 6;
    s.buildings.push({ uid: 99, buildingId: "forge", tx: 0, ty: 0, fixed: true } as any);
    s.player.x = 0; s.player.y = 0;
    expect(craftStatus(s, data, "ashen_katana")).not.toBe("ok"); // sem coracao
    s.inventory.colossus_heart = 1;
    expect(craftStatus(s, data, "ashen_katana")).toBe("ok");
    expect(data.items.ashen_katana.equipment!.damage_mult).toBeGreaterThan(data.items.hihiirokane_katana.equipment!.damage_mult!);
  });
});
