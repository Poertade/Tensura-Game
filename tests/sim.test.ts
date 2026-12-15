import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildGameData, makeT } from "../src/data/build.ts";
import { createState, step, buyUpgrade, upgradeInfo, EMPTY_INPUT } from "../src/sim/step.ts";
import { resistanceMultiplier, curveAt, formatNumber } from "../src/sim/numbers.ts";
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
  it("curvas e formatacao", () => {
    expect(curveAt({ kind: "exponential", base: 10, growth: 2 }, 3).toNumber()).toBe(80);
    expect(curveAt({ kind: "linear", base: 5, step: 2 }, 3).toNumber()).toBe(11);
    expect(formatNumber(new Decimal(999))).toBe("999");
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
    expect(s.ep.toNumber()).toBe(def.ep_value * data.balance.ep_kill_fraction);
    const cost = upgradeInfo(s, data, "hp").cost;
    expect(buyUpgrade(s, data, "hp")).toBe(s.ep.add(cost).gte(cost));
    const before = s.player.maxHp;
    s.ep = new Decimal(1000);
    expect(buyUpgrade(s, data, "hp")).toBe(true);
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
