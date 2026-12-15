import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData } from "../src/data/build.ts";
import { createState, step, EMPTY_INPUT } from "../src/sim/step.ts";
import {
  command, cycleStance, evolveFollower, housingFree, interactTarget, nameTarget, namingInfo, setStance,
} from "../src/sim/followers.ts";
import { applyEffects, optionAvailable } from "../src/sim/dialogue.ts";
import { addItem } from "../src/sim/village.ts";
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
data.balance.start_map = "start_area"; // mapa fixo de teste (o jogo usa o mundo gerado)
const DT = 1 / 60;
const run = (s: ReturnType<typeof createState>, secs: number) => { for (let i = 0; i < secs / DT; i++) step(s, { ...EMPTY_INPUT }, DT, data); };

/** Estado com o goblin selvagem perto do jogador e enfraquecido. */
function weakGoblin() {
  const s = createState(data, "human");
  const e = s.enemies[0];
  s.player.x = e.x - 1; s.player.y = e.y;
  e.hp = 5;
  return { s, e };
}
const house = (s: ReturnType<typeof createState>) => s.buildings.push({ uid: s.nextUid++, buildingId: "house", tx: 8, ty: 11 });

describe("nomeacao", () => {
  it("so e possivel com o alvo enfraquecido; interactTarget aponta nomear", () => {
    const s = createState(data, "human");
    const e = s.enemies[0];
    s.player.x = e.x - 1; s.player.y = e.y;
    expect(interactTarget(s, data)).toBeNull(); // PV cheio
    e.hp = 5;
    expect(interactTarget(s, data)).toEqual({ kind: "enemy", uid: e.uid, action: "name" });
    e.hp = data.enemies[e.defId].stats.hp;
    expect(nameTarget(s, data, { kind: "enemy", uid: e.uid }, "subdue", "Gob").ok).toBe(false);
  });

  it("custo = multiplicador x EP do alvo, pago em magicula e depois aura", () => {
    const { s, e } = weakGoblin();
    const info = namingInfo(s, data, { kind: "enemy", uid: e.uid })!;
    expect(info.options.map((o) => o.cost)).toEqual([50, 150, 900]);
    s.player.mp = 20; s.player.ap = 20;
    expect(nameTarget(s, data, { kind: "enemy", uid: e.uid }, "subdue", "Gob")).toEqual({ ok: false, reason: "no_mana" });
    s.player.mp = 40; s.player.ap = 30;
    const r = nameTarget(s, data, { kind: "enemy", uid: e.uid }, "subdue", "  Gob  ");
    expect(r.ok).toBe(true);
    expect(s.player.mp).toBe(0); expect(s.player.ap).toBe(20); // 40 MP + 10 AP
    expect(s.followers).toHaveLength(1);
    expect(s.followers[0].name).toBe("Gob");
    expect(s.enemies.some((x) => x.uid === e.uid)).toBe(false);
    expect(s.respawn[e.spawnIndex]).toBeGreaterThan(0);
  });

  it("subjugar nao evolui; evoluir transforma em hobgoblin; sem nome nao vale", () => {
    const a = weakGoblin();
    expect(nameTarget(a.s, data, { kind: "enemy", uid: a.e.uid }, "subdue", "  ")).toEqual({ ok: false, reason: "need_name" });
    nameTarget(a.s, data, { kind: "enemy", uid: a.e.uid }, "subdue", "A");
    expect(a.s.followers[0].defId).toBe("goblin_scout");
    const b = weakGoblin();
    b.s.player.mp = 100; b.s.player.ap = 50;
    nameTarget(b.s, data, { kind: "enemy", uid: b.e.uid }, "evolve", "B");
    expect(b.s.followers[0].defId).toBe("hobgoblin");
  });

  it("perda permanente reduz o maximo de magicula ou aura (deterministico)", () => {
    // 'endow' tem 50% de chance: varre estados ate acontecer, e confere o efeito
    let seen = false;
    for (let i = 0; i < 40 && !seen; i++) {
      const { s, e } = weakGoblin();
      s.time = i * 0.37; s.player.mp = 100; s.player.ap = 50; s.ep = new Decimal(0);
      data.balance.naming.cost_multiplier.endow = 0.1; // barato so neste teste
      const r = nameTarget(s, data, { kind: "enemy", uid: e.uid }, "endow", "X");
      data.balance.naming.cost_multiplier.endow = 9;
      if (r.ok && r.lost) {
        seen = true;
        const stat = r.lost.stat, max = stat === "mp" ? s.player.maxMp : s.player.maxAp;
        expect(s.permLoss[stat]).toBeCloseTo(data.balance.naming.permanent_loss_fraction);
        expect(max).toBeCloseTo((stat === "mp" ? 100 : 50) * (1 - data.balance.naming.permanent_loss_fraction));
      }
    }
    expect(seen).toBe(true);
  });
});

describe("subordinados e ordens", () => {
  it("segue o jogador e luta contra inimigos proximos, dando EP", () => {
    const { s, e } = weakGoblin();
    s.player.mp = 100;
    nameTarget(s, data, { kind: "enemy", uid: e.uid }, "subdue", "Gob");
    // novo goblin selvagem perto
    s.respawn[0] = 0.01; run(s, 0.1);
    const wild = s.enemies[0];
    expect(wild).toBeDefined();
    const f = s.followers[0];
    wild.x = f.x + 1.2; wild.y = f.y; wild.hp = 6;
    const ep0 = s.epTotal;
    run(s, 4);
    expect(s.epTotal.gt(ep0)).toBe(true);
  });

  it("inimigos tambem atacam subordinados; subordinado caido volta depois", () => {
    const { s, e } = weakGoblin();
    nameTarget(s, data, { kind: "enemy", uid: e.uid }, "subdue", "Gob");
    const f = s.followers[0];
    s.player.x = 14; s.player.y = 14; // longe: so o subordinado esta ao alcance
    f.x = 5; f.y = 5; f.stance = "hold"; f.anchorX = 5; f.anchorY = 5;
    s.respawn[0] = 0.01; run(s, 0.1);
    const wild = s.enemies[0]; wild.x = 5.8; wild.y = 5; wild.hp = 1000; // nao morre
    f.hp = 3;
    run(s, 3);
    expect(f.state === "down" || f.hp <= 0).toBe(true);
    wild.x = 12; wild.y = 3; wild.state = "idle";
    run(s, data.balance.followers.revive_seconds + 1);
    expect(f.state).not.toBe("down");
    expect(f.hp).toBeGreaterThan(0);
  });

  it("ordem de mover = manter posicao no ponto; foco mira o inimigo perto do cursor", () => {
    const { s, e } = weakGoblin();
    nameTarget(s, data, { kind: "enemy", uid: e.uid }, "subdue", "Gob");
    const f = s.followers[0];
    expect(command(s, data, null, 9, 3)).toBe("move");
    expect(f.stance).toBe("hold");
    run(s, 8);
    expect(Math.hypot(f.x - f.anchorX, f.y - f.anchorY)).toBeLessThan(0.5);
    const w = s.enemies[0]; // ja repovoado durante a espera
    expect(w).toBeDefined();
    expect(command(s, data, [f.uid], w.x + 0.2, w.y)).toBe("focus");
    expect(f.focus).toBe(w.uid);
  });

  it("moradia: so vaga livre; postura casa exige casa e ocupa a vaga", () => {
    const { s, e } = weakGoblin();
    nameTarget(s, data, { kind: "enemy", uid: e.uid }, "subdue", "Gob");
    const f = s.followers[0];
    expect(housingFree(s, data)).toBe(0);
    setStance(s, data, null, "home");
    expect(f.stance).toBe("follow"); // sem casa
    house(s);
    expect(housingFree(s, data)).toBe(2);
    expect(cycleStance(s, data, null)).toBe("hold");
    expect(cycleStance(s, data, null)).toBe("home");
    expect(housingFree(s, data)).toBe(1);
    run(s, 6);
    expect(f.homeUid).not.toBeNull();
    expect(cycleStance(s, data, null)).toBe("follow");
    expect(housingFree(s, data)).toBe(2);
  });

  it("evolucao por EP", () => {
    const { s, e } = weakGoblin();
    nameTarget(s, data, { kind: "enemy", uid: e.uid }, "subdue", "Gob");
    const f = s.followers[0];
    expect(evolveFollower(s, data, f.uid)).toBe(false);
    s.ep = new Decimal(100);
    expect(evolveFollower(s, data, f.uid)).toBe(true);
    expect(f.defId).toBe("hobgoblin");
    expect(s.ep.toNumber()).toBe(40);
  });
});

describe("dialogos e NPCs", () => {
  const talk = (s: ReturnType<typeof createState>, npcId: string) => s.npcs.find((n) => n.npcId === npcId)!;

  it("opcoes respeitam condicoes (raca, vaga, item)", () => {
    const s = createState(data, "human");
    const d = data.dialogues.traveler_intro.nodes.greet.options;
    expect(optionAvailable(s, data, d[1])).toBe(false); // raca goblin
    expect(optionAvailable(s, data, d[2])).toBe(false); // sem casa
    house(s);
    expect(optionAvailable(s, data, d[2])).toBe(true);
    expect(optionAvailable(createState(data, "goblin"), data, d[1])).toBe(true);
    const e = data.dialogues.goblin_elder_talk.nodes.greet.options;
    expect(optionAvailable(s, data, e[0])).toBe(false);
    addItem(s, "plank", 2);
    expect(optionAvailable(s, data, e[0])).toBe(true);
  });

  it("viajante nomeada se muda para a vila e ocupa a vaga", () => {
    const s = createState(data, "human"); house(s);
    const mira = talk(s, "traveler_mira");
    const o = data.dialogues.traveler_intro.nodes.greet.options[2];
    expect(applyEffects(s, data, mira.uid, o.effects).joined).toBe(true);
    expect(s.npcs.some((n) => n.uid === mira.uid)).toBe(false);
    expect(s.followers[0]).toMatchObject({ defId: "traveler_mira", name: null, nameKey: "npc.traveler_mira.name", stance: "home" });
    expect(housingFree(s, data)).toBe(1);
  });

  it("monstro racional: acordo por dialogo, depois o jogador nomeia", () => {
    const s = createState(data, "human"); addItem(s, "plank", 2);
    const el = talk(s, "goblin_elder");
    s.player.x = el.x + 1; s.player.y = el.y;
    expect(interactTarget(s, data)).toMatchObject({ kind: "npc", action: "talk" });
    const o = data.dialogues.goblin_elder_talk.nodes.greet.options[0];
    applyEffects(s, data, el.uid, o.effects);
    expect(s.inventory.plank ?? 0).toBe(0);
    expect(interactTarget(s, data)).toMatchObject({ kind: "npc", action: "name" });
    const r = nameTarget(s, data, { kind: "npc", uid: el.uid }, "subdue", "Grumak");
    expect(r.ok).toBe(true);
    expect(s.followers[0].name).toBe("Grumak");
  });
});
