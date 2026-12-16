import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import Decimal from "break_infinity.js";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, damageEnemy, EMPTY_INPUT } from "../src/sim/step.ts";
import { upgradeBoard, upgradeMissing, abandonQuest, acceptQuest, activeQuests, boardNearPlayer, boardQuests, questComplete, questProgress, refreshBoard, targetsOf, turnInQuest } from "../src/sim/quests.ts";
import { deserializeState, serializeState } from "../src/sim/save.ts";
import { placeBuilding } from "../src/sim/village.ts";
import type { Quest } from "../src/sim/types.ts";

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
const mark = data.balance.quests.currency_item_id;

const give = (s: ReturnType<typeof createState>, kind: "gather" | "hunt" | "build"): Quest => {
  const t = Object.values(data.quests).find((x) => x.kind === kind)!;
  const q: Quest = { uid: s.questSeq++, templateId: t.id, targetId: targetsOf(t)[0], count: 2, marks: 7, accepted: false, progress: 0, baseline: 0 };
  s.quests.push(q);
  return q;
};

describe("missoes", () => {
  it("modelos tem alvos do tipo certo e contagens coerentes", () => {
    for (const t of Object.values(data.quests)) {
      expect(targetsOf(t).length, t.id).toBeGreaterThan(0);
      expect(t.count_min, t.id).toBeLessThanOrEqual(t.count_max);
    }
  });
  it("o quadro e sorteado ao criar o estado, de forma determinista, sem repeticoes", () => {
    const a = createState(data, "human"), b = createState(data, "human");
    expect(a.quests.length).toBe(data.balance.quests.levels[0].board_size);
    expect(a.quests).toEqual(b.quests);
    const keys = a.quests.map((q) => q.templateId + q.targetId);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("renova o quadro a cada dia mantendo as missoes aceitas", () => {
    const s = createState(data, "human");
    const first = boardQuests(s)[0]; expect(acceptQuest(s, data, first.uid)).toBe(true);
    const old = boardQuests(s).map((q) => q.uid);
    s.time += data.balance.time.day_seconds; // um dia depois
    step(s, EMPTY_INPUT, 1 / 60, data);
    expect(activeQuests(s).map((q) => q.uid)).toEqual([first.uid]);
    expect(boardQuests(s).some((q) => old.includes(q.uid))).toBe(false);
    expect(boardQuests(s).length).toBe(data.balance.quests.levels[0].board_size);
  });
  it("limita as missoes aceitas e permite desistir", () => {
    const s = createState(data, "human");
    s.quests = [];
    const qs = [0, 1, 2, 3].map(() => give(s, "gather"));
    for (const q of qs.slice(0, data.balance.quests.levels[0].max_active)) expect(acceptQuest(s, data, q.uid)).toBe(true);
    expect(acceptQuest(s, data, qs[3].uid)).toBe(false);
    expect(abandonQuest(s, qs[0].uid)).toBe(true);
    expect(acceptQuest(s, data, qs[3].uid)).toBe(true);
  });
  it("coleta: consome os itens e paga marcos e reputacao", () => {
    const s = createState(data, "human"); s.quests = [];
    const q = give(s, "gather"); acceptQuest(s, data, q.uid);
    expect(turnInQuest(s, data, q.uid)).toBe(false);
    s.inventory[q.targetId] = 5;
    expect(questProgress(s, data, q)).toBe(2); expect(questComplete(s, data, q)).toBe(true);
    const fid = data.quests[q.templateId].faction_id, rep = s.reputation[fid];
    expect(turnInQuest(s, data, q.uid)).toBe(true);
    expect(s.inventory[q.targetId]).toBe(3);
    expect(s.inventory[mark]).toBe(7);
    expect(s.reputation[fid]).toBeGreaterThan(rep);
    expect(s.quests.length).toBe(0); expect(s.questsDone).toBe(1);
  });
  it("caca: so conta mortes depois de aceitar", () => {
    const s = createState(data, "human"); s.quests = [];
    const q = give(s, "hunt");
    const kill = () => {
      const e = s.enemies.find((x) => x.defId === q.targetId && x.state !== "dead")!;
      damageEnemy(s, data, e, 1e9, "physical");
    };
    kill(); expect(q.progress).toBe(0); // ainda no quadro
    acceptQuest(s, data, q.uid);
    kill(); expect(questProgress(s, data, q)).toBe(1);
    kill(); expect(questComplete(s, data, q)).toBe(true);
    expect(turnInQuest(s, data, q.uid)).toBe(true);
    expect(s.inventory[mark]).toBe(7);
  });
  it("construcao: conta so o que foi construido depois de aceitar", () => {
    const s = createState(data, "human"); s.quests = [];
    const q = give(s, "build"); q.targetId = "workbench"; q.count = 1;
    s.inventory = { wood: 50, plank: 50, stone: 50 };
    const p = s.player;
    expect(placeBuilding(s, data, "workbench", Math.floor(p.x) + 2, Math.floor(p.y))).toBe(true);
    acceptQuest(s, data, q.uid);
    expect(questProgress(s, data, q)).toBe(0);
    expect(placeBuilding(s, data, "workbench", Math.floor(p.x) + 2, Math.floor(p.y) + 3)).toBe(true);
    expect(questComplete(s, data, q)).toBe(true);
  });
  it("o quadro existe no mapa e so o alcance de estacao o abre", () => {
    const s = createState(data, "human");
    const b = s.buildings.find((x) => x.buildingId === "quest_board")!; expect(b.fixed).toBe(true);
    expect(boardNearPlayer(s, data)).toBe(false);
    s.player.x = b.tx + 0.5; s.player.y = b.ty + 1.5;
    expect(boardNearPlayer(s, data)).toBe(true);
  });
  it("melhorar o quadro: cobra o custo, amplia o quadro e libera missoes dificeis", () => {
    const s = createState(data, "human");
    const hard = Object.values(data.quests).filter((t) => (t.min_board_level ?? 0) > 0).map((t) => t.id);
    expect(hard.length).toBeGreaterThan(0);
    expect(s.quests.some((q) => hard.includes(q.templateId))).toBe(false);
    expect(upgradeBoard(s, data)).toBe(false); expect(upgradeMissing(s, data).length).toBeGreaterThan(0);
    const l1 = data.balance.quests.levels[1];
    for (const c of l1.upgrade_cost!) s.inventory[c.item_id] = c.count + 1;
    const keep = boardQuests(s)[0]; acceptQuest(s, data, keep.uid);
    expect(upgradeBoard(s, data)).toBe(true);
    for (const c of l1.upgrade_cost!) expect(s.inventory[c.item_id]).toBe(1);
    expect(s.questBoardLevel).toBe(1);
    expect(boardQuests(s).length).toBe(l1.board_size);
    expect(activeQuests(s).map((q) => q.uid)).toEqual([keep.uid]);
    expect(upgradeBoard(s, data)).toBe(false); // nivel maximo
    // recompensas maiores no nivel novo
    const t = data.quests.gather_materials; s.time += data.balance.time.day_seconds;
    step(s, EMPTY_INPUT, 1 / 60, data);
    for (const q of boardQuests(s)) { const d = data.quests[q.templateId]; expect(q.marks).toBe(Math.max(1, Math.round(((d.marks_base ?? 0) + q.count * d.marks_per_unit) * l1.reward_mult))); }
    expect(t).toBeDefined();
    // o nivel persiste no save
    expect(deserializeState(data, JSON.parse(JSON.stringify(serializeState(s)))).questBoardLevel).toBe(1);
  });
  it("o save guarda o quadro e as aceitas, descartando modelos desconhecidos", () => {
    const s = createState(data, "human");
    acceptQuest(s, data, boardQuests(s)[0].uid);
    const raw = JSON.parse(JSON.stringify(serializeState(s)));
    raw.quests.push({ uid: 99, templateId: "nao_existe", targetId: "x", count: 1, marks: 1, accepted: false, progress: 0, baseline: 0 });
    const r = deserializeState(data, raw);
    expect(r.quests).toEqual(s.quests);
    expect(r.questDay).toBe(s.questDay);
    // save antigo (sem missoes): fica o quadro do dia
    delete raw.quests; delete raw.questDay;
    expect(deserializeState(data, raw).quests.length).toBe(data.balance.quests.levels[0].board_size);
  });
});
