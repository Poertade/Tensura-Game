import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, EMPTY_INPUT } from "../src/sim/step.ts";
import { refreshBlocked } from "../src/sim/village.ts";
import { chestNearPlayer, setJob, setJobRecipe, storageAdd, transferStorage } from "../src/sim/jobs.ts";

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
data.balance.start_map = "start_area"; // mapa fixo de teste
data.balance.time.day_seconds = 1e7; // sempre de dia (o ciclo tem testes proprios)
const DT = 1 / 60;
const run = (s: ReturnType<typeof createState>, secs: number) => { for (let i = 0; i < secs / DT; i++) step(s, { ...EMPTY_INPUT }, DT, data); };

/** Vila de teste: casa, bau, bancada e forja, um morador sem inimigos por perto. */
function village() {
  const s = createState(data, "human");
  s.enemies = []; s.respawn = s.respawn.map(() => 1e9);
  const add = (buildingId: string, tx: number, ty: number) => { const b = { uid: s.nextUid++, buildingId, tx, ty }; s.buildings.push(b); return b; };
  const house = add("house", 8, 11);
  add("chest", 6, 11); add("workbench", 11, 9); add("forge", 12, 11);
  refreshBlocked(s, data);
  s.player.x = 7; s.player.y = 3;
  s.followers.push({
    variant: 0, uid: s.nextUid++, defId: "goblin_scout", name: "Trab", nameKey: null, x: 9.5, y: 9.5, hp: 99, facing: 0, stance: "follow", anchorX: 9.5, anchorY: 9.5,
    focus: null, homeUid: house.uid, state: "idle", target: 0, timer: 0, cooldown: 0, job: null, jobRecipe: null, carry: {}, work: null,
  });
  return { s, f: s.followers[0] };
}

describe("trabalhos de morador", () => {
  it("exige moradia para atribuir e limpa ao remover", () => {
    const { s, f } = village();
    f.homeUid = null;
    expect(setJob(s, data, f.uid, "lumberjack")).toBe(false);
    f.homeUid = s.buildings[0].uid;
    expect(setJob(s, data, f.uid, "nao_existe")).toBe(false);
    expect(setJob(s, data, f.uid, "lumberjack")).toBe(true);
    expect(f.stance).toBe("home");
    f.carry = { wood: 2 };
    expect(setJob(s, data, f.uid, null)).toBe(true);
    expect(f.job).toBeNull(); expect(s.storage.wood).toBe(2);
  });

  it("lenhador corta arvores e guarda a madeira no bau", () => {
    const { s, f } = village();
    setJob(s, data, f.uid, "lumberjack");
    run(s, 150);
    expect(s.storage.wood ?? 0).toBeGreaterThan(0);
    expect(s.inventory.wood ?? 0).toBe(0); // vai para o bau, nao para o jogador
  });

  it("minerador traz pedra sem precisar de picareta", () => {
    const { s, f } = village();
    setJob(s, data, f.uid, "miner");
    run(s, 200);
    expect(s.storage.stone ?? 0).toBeGreaterThan(0);
  });

  it("sem bau o coletor segura os itens e nao perde nada", () => {
    const { s, f } = village();
    s.buildings = s.buildings.filter((b) => b.buildingId !== "chest"); refreshBlocked(s, data);
    setJob(s, data, f.uid, "lumberjack");
    run(s, 150);
    expect(s.storage.wood ?? 0).toBe(0);
    expect(f.carry.wood ?? 0).toBeGreaterThan(0);
    expect(f.work?.status).toBe("no_chest");
  });

  it("artesao transforma o material do bau na estacao certa", () => {
    const { s, f } = village();
    storageAdd(s, "wood", 6);
    setJob(s, data, f.uid, "artisan", "plank");
    run(s, 60);
    expect(s.storage.plank ?? 0).toBeGreaterThan(0);
    expect(s.storage.wood ?? 0).toBeLessThan(6);
    setJobRecipe(s, data, f.uid, "stone_brick");
    expect(f.jobRecipe).toBe("stone_brick");
    storageAdd(s, "stone", 8);
    run(s, 60);
    expect(s.storage.stone_brick ?? 0).toBeGreaterThan(0);
  });

  it("artesao sem material espera, sem consumir nada", () => {
    const { s, f } = village();
    setJob(s, data, f.uid, "artisan", "plank");
    run(s, 10);
    expect(f.work?.status).toBe("no_materials");
    expect(s.storage).toEqual({});
  });

  it("para de trabalhar com inimigo por perto e devolve o material", () => {
    const { s, f } = village();
    storageAdd(s, "wood", 6);
    setJob(s, data, f.uid, "artisan", "plank");
    run(s, 4);
    expect(f.work?.phase === "to_station" || f.work?.phase === "crafting").toBe(true);
    const before = s.storage.wood ?? 0;
    s.enemies.push({ uid: s.nextUid++, defId: "goblin_scout", spawnIndex: 0, x: f.x + 3, y: f.y, hp: 30, state: "idle", timer: 0, cooldown: 0, facing: 0, target: 0 });
    run(s, 0.1);
    expect(f.work?.status).toBe("danger");
    expect(s.storage.wood ?? 0).toBeGreaterThanOrEqual(before);
  });

  it("curandeiro recupera o jogador por perto", () => {
    const { s, f } = village();
    setJob(s, data, f.uid, "healer");
    f.x = s.player.x + 1; f.y = s.player.y;
    s.player.hp = 10;
    run(s, 5);
    expect(s.player.hp).toBeGreaterThan(15);
  });

  it("deposito: bau perto do jogador, transferencia nos dois sentidos", () => {
    const { s } = village();
    expect(chestNearPlayer(s, data)).toBeNull();
    s.player.x = 6.5; s.player.y = 10;
    expect(chestNearPlayer(s, data)).not.toBeNull();
    s.inventory.wood = 5;
    expect(transferStorage(s, "wood", 3, "in")).toBe(3);
    expect(s.inventory.wood).toBe(2); expect(s.storage.wood).toBe(3);
    expect(transferStorage(s, "wood", 99, "out")).toBe(3);
    expect(s.storage.wood).toBeUndefined(); expect(s.inventory.wood).toBe(5);
    expect(transferStorage(s, "wood", 1, "in") + transferStorage(s, "stone", 1, "in")).toBe(1);
  });
});
