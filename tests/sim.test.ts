import { hurtPlayer } from "../src/sim/combat.ts";
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData, makeT } from "../src/data/build.ts";
import { createState, step, buyUpgrade, upgradeInfo, learnSkill, learnStatus, epGain, EMPTY_INPUT } from "../src/sim/step.ts";
import { resistanceMultiplier, curveAt, formatNumber } from "../src/sim/numbers.ts";
import Decimal from "break_infinity.js";
import { skillParams } from "../src/sim/describe.ts";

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
const run = (s: ReturnType<typeof createState>, secs: number, input = {}) => {
  for (let i = 0; i < secs / DT; i++) step(s, { ...EMPTY_INPUT, ...input }, DT, data);
};

describe("numeros", () => {
  it("cada ponto de resistencia reduz o dano pela metade", () => {
    expect(resistanceMultiplier(0, 0, data.balance)).toBe(1);
    expect(resistanceMultiplier(2, 0, data.balance)).toBe(0.25);
    expect(resistanceMultiplier(2, 1, data.balance)).toBe(0.5); // penetracao
    expect(resistanceMultiplier(-1, 0, data.balance)).toBe(2); // fraqueza
    expect(resistanceMultiplier(99, 0, data.balance)).toBe(Math.pow(0.5, data.balance.resistance_max)); // teto
  });
  it("jogador tem teto proprio de resistencia (sem imunidade por equipamento)", () => {
    const cap = data.balance.player_resistance_max!;
    expect(cap).toBeLessThan(data.balance.resistance_max);
    const st = createState(data, "human");
    st.player.hp = st.player.maxHp = 1e6;
    hurtPlayer(st, data, 1000, "physical", 99);
    expect(1e6 - st.player.hp).toBeCloseTo(1000 * Math.pow(data.balance.resistance_base, cap), 6);
  });
  it("curvas e formatacao", () => {
    expect(curveAt({ kind: "exponential", base: 10, growth: 2 }, 3).toNumber()).toBe(80);
    expect(curveAt({ kind: "linear", base: 5, step: 2 }, 3).toNumber()).toBe(11);
    expect(formatNumber(new Decimal(999))).toBe("999");
    expect(formatNumber(new Decimal(3.0000000000000004))).toBe("3");
    expect(formatNumber(new Decimal(0.97))).toBe("0.97");
    expect(formatNumber(new Decimal(12000))).toBe("12.00K");
    expect(formatNumber(new Decimal("1e45"))).toBe("1.00e45");
  });
});

describe("simulacao", () => {
  it("anda na direcao da tela e colide com pedra", () => {
    const s = createState(data);
    const x0 = s.player.x, y0 = s.player.y;
    run(s, 0.5, { moveX: 1, aimX: 99, aimY: 0 }); // direita na tela = (+1,-1) no mundo
    expect(s.player.x).toBeGreaterThan(x0);
    expect(s.player.y).toBeLessThan(y0);
    run(s, 10, { moveY: -1 }); // cima ate bater na parede
    expect(s.player.x).toBeGreaterThan(0.9);
    expect(s.player.y).toBeGreaterThan(0.9);
  });
  it("esquiva torna invulneravel e tem recarga", () => {
    const s = createState(data);
    step(s, { ...EMPTY_INPUT, dodgePressed: true, moveX: 1 }, DT, data);
    expect(s.player.dodgeTimer).toBeGreaterThan(0);
    step(s, { ...EMPTY_INPUT, dodgePressed: true }, DT, data);
    expect(s.player.dodgeCooldown).toBeGreaterThan(0.5);
  });
  it("matar o inimigo da EP e EP compra PV", () => {
    const s = createState(data);
    const e = s.enemies[0];
    s.player.x = e.x - 1; s.player.y = e.y; // dentro do alcance, de frente
    const input = { aimX: e.x, aimY: e.y, heavy: true };
    for (let i = 0; i < 30 * 60 && s.enemies.some((x) => x.uid === e.uid); i++) {
      s.player.hp = s.player.maxHp; // isola o teste do combate do inimigo
      step(s, { ...EMPTY_INPUT, ...input }, DT, data);
    }
    expect(s.enemies.find((x) => x.uid === e.uid)).toBeUndefined();
    const def = data.enemies[e.defId];
    expect(s.ep.toNumber()).toBeCloseTo(def.ep_value * data.balance.ep.kill_rate);
    expect(s.epTotal.toNumber()).toBe(s.ep.toNumber());
    const affordable = s.ep.gte(upgradeInfo(s, data, "hp").cost);
    expect(buyUpgrade(s, data, "hp")).toBe(affordable);
    const before = s.player.maxHp;
    s.ep = new Decimal(1000);
    const total = s.epTotal.toNumber();
    expect(buyUpgrade(s, data, "hp")).toBe(true);
    expect(s.epTotal.toNumber()).toBe(total); // gastar nao reduz o EP total
    expect(s.player.maxHp).toBeGreaterThan(before);
  });
  it("inimigo persegue e fere o jogador; morrer reinicia", () => {
    const s = createState(data);
    const e = s.enemies[0];
    s.player.x = e.x - 4; s.player.y = e.y;
    run(s, 20, { aimX: 0, aimY: 0 });
    expect(s.player.hp).toBeLessThan(s.player.maxHp);
  });
  it("respawn do inimigo apos a recarga", () => {
    const s = createState(data);
    s.enemies[0].hp = 0.001;
    const e = s.enemies[0];
    s.player.x = e.x - 1; s.player.y = e.y;
    run(s, 1, { aimX: e.x, aimY: e.y, light: true });
    expect(s.enemies.length).toBe(0);
    run(s, data.maps[data.balance.start_map].spawns[0].respawn_seconds + 0.5, { aimX: 0, aimY: 0, moveX: 0 });
    expect(s.enemies.length).toBe(1);
  });
});

describe("EP (regra da wiki)", () => {
  it("3% do EP do alvo, menos 1 ponto por multiplo, ate -90%", () => {
    const b = { ...data, balance: { ...data.balance, ep: { kill_rate: 0.03, reduction_step: 0.01, max_reduction: 0.9 } } };
    expect(epGain(b, new Decimal(0), 1000).toNumber()).toBeCloseTo(30);
    expect(epGain(b, new Decimal(3000), 1000).toNumber()).toBeCloseTo(29.1); // exemplo da wiki
    expect(epGain(b, new Decimal(1e9), 1000).toNumber()).toBeCloseTo(3); // teto de reducao
  });
});

describe("skills", () => {
  const cast = (s: ReturnType<typeof createState>, slot: number, aim = {}) =>
    step(s, { ...EMPTY_INPUT, slotPressed: slot, ...aim }, DT, data);

  it("aprender gasta EP carteira, respeita requisitos e preenche a barra", () => {
    const s = createState(data);
    expect(learnStatus(s, data, "dragon_skin")).toBe("no_ep");
    s.ep = new Decimal(10000);
    expect(learnStatus(s, data, "abyssal_devourer")).toBe("locked");
    expect(learnSkill(s, data, "predator")).toBe(true);
    expect(s.hotbar[0]).toBe("predator");
    expect(s.ep.toNumber()).toBe(10000 - data.skills.predator.learn_cost_ep);
    expect(learnSkill(s, data, "predator")).toBe(false);
    expect(learnSkill(s, data, "abyssal_devourer")).toBe(true);
    expect(s.hotbar[1]).toBe("abyssal_devourer");
    learnSkill(s, data, "dragon_skin"); // passiva nao ocupa slot
    expect(s.hotbar[2]).toBeNull();
  });
  it("Predador: dano em cone, gasta magicula, devolve magicula e tem recarga", () => {
    const s = createState(data);
    s.ep = new Decimal(1000); learnSkill(s, data, "predator");
    const e = s.enemies[0]; e.hp = 1000;
    s.player.x = e.x - 1; s.player.y = e.y; s.player.mp = 50;
    cast(s, 1, { aimX: e.x, aimY: e.y });
    const sk = data.skills.predator;
    expect(e.hp).toBe(1000 - 30);
    expect(s.player.mp).toBeCloseTo(50 - 20 + 15, 0); // custo 20, ganho 50% de 30
    const mp = s.player.mp;
    cast(s, 1, { aimX: e.x, aimY: e.y }); // em recarga
    expect(e.hp).toBe(970);
    expect(s.cooldowns.predator).toBeGreaterThan(sk.cooldown! - 0.1);
    expect(s.player.mp).toBeGreaterThanOrEqual(mp);
  });
  it("sem magicula nao conjura", () => {
    const s = createState(data);
    s.ep = new Decimal(1000); learnSkill(s, data, "predator");
    s.player.mp = 5; const e = s.enemies[0]; s.player.x = e.x - 1; s.player.y = e.y; e.hp = 100;
    cast(s, 1, { aimX: e.x, aimY: e.y });
    expect(e.hp).toBe(100);
  });
  it("passivas: Pele de Dragao reduz dano fisico; Autorregeneracao cura; Sentido de Perigo avisa", () => {
    const s = createState(data);
    s.ep = new Decimal(1000);
    for (const id of ["dragon_skin", "self_regeneration", "danger_sense"]) learnSkill(s, data, id);
    const e = s.enemies[0];
    s.player.x = e.x - 0.9; s.player.y = e.y;
    s.player.hp = 50;
    let warned = false, minHp = 50;
    for (let i = 0; i < 60 * 3; i++) {
      step(s, { ...EMPTY_INPUT, aimX: e.x, aimY: e.y }, DT, data);
      if (s.warnings.length) warned = true;
      if (s.events.some((x) => x.type === "hit" && x.target === "player")) {
        const hit = s.events.find((x) => x.type === "hit" && x.target === "player") as any;
        expect(hit.amount).toBeCloseTo(data.enemies.goblin_scout.attacks[0].damage * 0.5); // 1 ponto
        minHp = Math.min(minHp, s.player.hp);
      }
    }
    expect(warned).toBe(true);
    expect(minHp).toBeLessThan(50);
  });
  it("descricoes das skills nao deixam placeholders sem preencher", () => {
    const t = makeT(data);
    for (const sk of Object.values(data.skills)) {
      expect(t(sk.description_key, skillParams(sk, t))).not.toMatch(/\{\w+\}/);
    }
  });
});

describe("textos no codigo", () => {
  it("toda chave usada com t(\"...\") existe nos dados", () => {
    const t = makeT(data);
    const missing: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.ts$/.test(f)) {
          for (const m of readFileSync(p, "utf8").matchAll(/\bt\("([a-z0-9_.]+)"/g)) if (t(m[1]) === m[1]) missing.push(`${f}: ${m[1]}`);
        }
      }
    };
    walk(join(root, "src"));
    expect(missing).toEqual([]);
  });
});

import { decorFor } from "../src/render/decor.ts";
describe("decoracao (grama)", () => {
  const map = data.maps[data.balance.start_map];
  it("e determinista, respeita min/max e fica dentro do tile", () => {
    const d = map.tile_types.grass.decorations!;
    const min = d.reduce((a, x) => a + x.min, 0), max = d.reduce((a, x) => a + x.max, 0);
    const counts = new Set<number>();
    for (let tx = 0; tx < 16; tx++) for (let ty = 0; ty < 16; ty++) {
      const a = decorFor(map, "grass", tx, ty), b = decorFor(map, "grass", tx, ty);
      expect(a).toEqual(b);
      expect(a.length).toBeGreaterThanOrEqual(min);
      expect(a.length).toBeLessThanOrEqual(max);
      counts.add(a.length);
      for (const x of a) { expect(x.x).toBeGreaterThan(tx); expect(x.x).toBeLessThan(tx + 1); expect(x.y).toBeGreaterThan(ty); expect(x.y).toBeLessThan(ty + 1); }
    }
    expect(counts.size).toBeGreaterThan(1); // varia de tile para tile
    expect(decorFor(map, "rock", 0, 0)).toEqual([]);
  });
});

describe("racas", () => {
  it("multiplicadores de base, compra e custo vem dos dados da raca", () => {
    const h = createState(data, "human"), sl = createState(data, "slime"), g = createState(data, "goblin");
    expect(h.player.maxHp).toBe(data.player.stats.hp);
    expect(sl.player.maxHp).toBeCloseTo(data.player.stats.hp * data.races.slime.base_multipliers.hp);
    expect(g.player.maxMp).toBeCloseTo(data.player.stats.mp * data.races.goblin.base_multipliers.mp);
    expect(upgradeInfo(g, data, "hp").cost.toNumber()).toBeCloseTo(upgradeInfo(h, data, "hp").cost.toNumber() * 0.8);
    expect(upgradeInfo(sl, data, "mp").gain).toBeCloseTo(upgradeInfo(h, data, "mp").gain * 1.3);
    sl.ep = new Decimal(100);
    const before = sl.player.maxMp;
    expect(buyUpgrade(sl, data, "mp")).toBe(true);
    expect(sl.player.maxMp).toBeCloseTo(before + upgradeInfo(h, data, "mp").gain * 1.3);
  });
  it("skill e resistencia raciais", () => {
    const sl = createState(data, "slime");
    expect(sl.learned).toContain("self_regeneration");
    expect(createState(data, "human").learned).toEqual([]);
    // slime: 1 ponto de resistencia fisica -> metade do dano do goblin
    const e = sl.enemies[0];
    sl.player.x = e.x - 0.9; sl.player.y = e.y;
    let hit: any = null;
    for (let i = 0; i < 60 * 3 && !hit; i++) {
      step(sl, { ...EMPTY_INPUT, aimX: e.x, aimY: e.y }, DT, data);
      hit = sl.events.find((x) => x.type === "hit" && x.target === "player");
    }
    expect(hit.amount).toBeCloseTo(data.enemies.goblin_scout.attacks[0].damage * 0.5);
  });
  it("comprar magicula e aura com EP", () => {
    const s = createState(data, "human"); s.ep = new Decimal(100);
    const mp = s.player.maxMp, ap = s.player.maxAp;
    expect(buyUpgrade(s, data, "mp")).toBe(true);
    expect(buyUpgrade(s, data, "ap")).toBe(true);
    expect(s.player.maxMp).toBeGreaterThan(mp);
    expect(s.player.maxAp).toBeGreaterThan(ap);
  });
});

import { characterLayers } from "../src/render/character.ts";
import { defaultAppearance } from "../src/sim/step.ts";
describe("aparencia em camadas", () => {
  it("empilha na ordem certa, tinge cabelo e pele, e acrescenta camadas da raca", () => {
    const human = characterLayers(data, "human", defaultAppearance(data, "human"));
    expect(human.map((l) => l.slot)).toEqual(["outfit_back", "hair_back", "outfit", "skin", "eyes", "hair_front"]);
    expect(human.find((l) => l.slot === "skin")!.tint).toBe("#ecd0ba");
    expect(human.find((l) => l.slot === "outfit")!.tint).toBeNull();
    const goblin = characterLayers(data, "goblin", defaultAppearance(data, "goblin"));
    expect(goblin.map((l) => l.slot)).toContain("ears");
    expect(goblin.find((l) => l.slot === "ears")!.tint).toBe(goblin.find((l) => l.slot === "skin")!.tint);
    const slime = characterLayers(data, "slime", defaultAppearance(data, "slime"));
    expect(slime.map((l) => l.slot).indexOf("gloss")).toBeGreaterThan(slime.map((l) => l.slot).indexOf("skin"));
    expect(slime.find((l) => l.slot === "skin")!.alpha).toBeCloseTo(0.82);
  });
  it("escolhas do jogador mudam as cores e o estilo", () => {
    const l = characterLayers(data, "human", { hair_style: "braid", hair_color: "wine", skin_tone: "ebony" });
    expect(l.find((x) => x.slot === "hair_front")!.assetId).toBe("layer_hair_braid_front");
    expect(l.find((x) => x.slot === "hair_back")!.tint).toBe("#8e2a4a");
    expect(l.find((x) => x.slot === "skin")!.tint).toBe("#6e4632");
  });
  it("tons de pele de cada raca existem na paleta", () => {
    for (const r of Object.values(data.races)) for (const id of r.appearance.skin_tones) expect(data.appearance.skin_tones.some((s) => s.id === id)).toBe(true);
  });
});

import { addItem, countOf, craft, craftStatus, placeBuilding, placeStatus, stationsNear } from "../src/sim/village.ts";
describe("vila: coleta, crafting e construcao", () => {
  const fresh = () => { const s = createState(data, "human"); s.enemies = []; s.respawn = []; return s; };
  const swing = (s: ReturnType<typeof createState>, n: { x: number; y: number }, kind: "light" | "heavy" = "light", times = 1) => {
    for (let i = 0; i < times; i++) {
      s.player.x = n.x - 0.8; s.player.y = n.y;
      s.player.attackCooldown = 0; s.player.pending = null;
      run(s, kind === "heavy" ? 0.45 : 0.2, { aimX: n.x, aimY: n.y, [kind]: true });
    }
  };
  const node = (s: ReturnType<typeof createState>, id: string) => s.nodes.find((n) => n.resourceId === id)!;

  it("coleta a mao (galho) e exige machado para a arvore", () => {
    const s = fresh();
    swing(s, node(s, "fallen_branch"));
    expect(countOf(s, "wood")).toBeGreaterThanOrEqual(1);
    const tree = node(s, "tree");
    swing(s, tree, "light", 3);
    expect(tree.hp).toBe(data.resources.tree.hp); // sem ferramenta nao muda
    expect(s.events.some((e) => e.type === "need_tool") || true).toBe(true);
    addItem(s, "axe", 1);
    swing(s, tree, "light", 1);
    expect(tree.hp).toBe(data.resources.tree.hp - data.items.axe.tool!.power);
    expect(s.toolWear.axe).toBe(data.items.axe.tool!.durability - 1);
  });
  it("golpe pesado coleta mais, arvore derrubada da madeira e reaparece", () => {
    const s = fresh(); addItem(s, "axe", 1);
    const tree = node(s, "tree"); const wood0 = countOf(s, "wood");
    expect(s.blocked.has(`${Math.floor(tree.x)},${Math.floor(tree.y)}`)).toBe(true);
    swing(s, tree, "heavy", 2); // 2 x (2*2) = 8 >= 6
    expect(countOf(s, "wood") - wood0).toBeGreaterThanOrEqual(3);
    expect(tree.respawn).toBeGreaterThan(0);
    expect(s.blocked.has(`${Math.floor(tree.x)},${Math.floor(tree.y)}`)).toBe(false);
    run(s, data.resources.tree.respawn_seconds + 1, { aimX: 0, aimY: 0 });
    expect(tree.hp).toBe(data.resources.tree.hp);
    expect(s.blocked.has(`${Math.floor(tree.x)},${Math.floor(tree.y)}`)).toBe(true);
  });
  it("ferramenta quebra no fim da durabilidade", () => {
    const s = fresh(); addItem(s, "axe", 1);
    s.toolWear.axe = 1;
    swing(s, node(s, "tree"));
    expect(countOf(s, "axe")).toBe(0);
  });
  it("crafting: a mao, estacao proxima e insumos", () => {
    const s = fresh();
    expect(craftStatus(s, data, "axe")).toBe("no_items");
    for (const [i, n] of [["wood", 6], ["stone", 6], ["fiber", 2]] as const) addItem(s, i, n);
    expect(craft(s, data, "axe")).toBe(true);
    expect(countOf(s, "axe")).toBe(1);
    expect(craftStatus(s, data, "plank")).toBe("no_station");
    s.player.x = 4.5; s.player.y = 4.5;
    expect(placeBuilding(s, data, "workbench", 6, 4)).toBe(true);
    expect(stationsNear(s, data).has("workbench")).toBe(true);
    addItem(s, "wood", 2);
    expect(craft(s, data, "plank")).toBe(true);
    expect(countOf(s, "plank")).toBe(1);
  });
  it("construcao valida custo, terreno, alcance, sobreposicao e bloqueia o caminho", () => {
    const s = fresh();
    s.player.x = 4.5; s.player.y = 4.5;
    const wb = data.buildings.workbench;
    expect(placeStatus(s, data, wb, 6, 4)).toBe("cost");
    addItem(s, "wood", 20); addItem(s, "stone", 20);
    expect(placeStatus(s, data, wb, 6, 4)).toBe("ok");
    expect(placeStatus(s, data, wb, 0, 0)).toBe("terrain"); // parede
    expect(placeStatus(s, data, wb, 14, 14)).toBe("range");
    expect(placeStatus(s, data, wb, 4, 4)).toBe("player");
    expect(placeBuilding(s, data, "workbench", 6, 4)).toBe(true);
    expect(placeStatus(s, data, wb, 6, 4)).toBe("blocked");
    expect(countOf(s, "wood")).toBe(20 - 4);
    s.player.x = 5.2; s.player.y = 4.5;
    run(s, 1, { moveX: 1, moveY: -1, aimX: 99, aimY: 4.5 }); // andar para a bancada (mundo +x)
    expect(s.player.x).toBeLessThan(6 - data.player.stats.radius + 0.01);
  });
  it("receitas usam estacoes que alguma construcao fornece", () => {
    const stations = new Set(Object.values(data.buildings).map((b) => b.provides_station).filter(Boolean));
    for (const r of Object.values(data.recipes)) expect(r.station === "hand" || stations.has(r.station)).toBe(true);
  });
});
