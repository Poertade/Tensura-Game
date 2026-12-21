// Relatorio de balanceamento: tempo de abate, sobrevivencia, ladder de equipamento e economia de EP, a partir dos dados.
// Uso: npm run balance            (imprime markdown)   |   npm run balance -- --out docs/research/balanceamento.md
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import Decimal from "break_infinity.js";
import { buildGameData } from "../../src/data/build.ts";
import { epGain } from "../../src/sim/step.ts";
import { resistanceMultiplier } from "../../src/sim/numbers.ts";

const root = resolve(import.meta.dirname, "..", "..");
const files: Record<string, any> = {};
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith(".json")) files[p.slice(root.length)] = JSON.parse(readFileSync(p, "utf8")); } };
walk(join(root, "data"));
const data = buildGameData(files);
const B = data.balance;
const out: string[] = [];
const p = (s = "") => out.push(s);
const f1 = (n: number) => (Math.abs(n) >= 100 ? Math.round(n).toString() : n.toFixed(1));
const f3 = (n: number) => n.toFixed(3);
const table = (head: string[], rows: (string | number)[][]) => { p(`| ${head.join(" | ")} |`); p(`|${head.map(() => "---").join("|")}|`); for (const r of rows) p(`| ${r.join(" | ")} |`); p(); };
const rm = (pts: number, pen = 0) => resistanceMultiplier(pts, pen, B);

// ---------- conjuntos de equipamento ----------
type Gear = { name: string; weapon?: string; armor?: string; amulet?: string };
const GEARS: Gear[] = [
  { name: "sem equip." },
  { name: "clava goblin + junco", weapon: "goblin_club", armor: "reed_armor" },
  { name: "baixo magisteel", weapon: "low_magisteel_katana", armor: "low_magisteel_armor" },
  { name: "alto magisteel", weapon: "high_magisteel_katana", armor: "high_magisteel_armor" },
  { name: "mithril", weapon: "mithril_katana", armor: "mithril_armor" },
  { name: "orichalcum", weapon: "orichalcum_katana", armor: "orichalcum_armor" },
  { name: "puro magisteel", weapon: "pure_magisteel_katana", armor: "pure_magisteel_armor" },
  { name: "adamantita", weapon: "adamantite_katana", armor: "adamantite_armor" },
  { name: "hihiirokane", weapon: "hihiirokane_katana", armor: "hihiirokane_armor", amulet: "ogre_horn_charm" },
  { name: "cinzas", weapon: "ashen_katana", armor: "ashen_armor", amulet: "ogre_horn_charm" },
];
const eq = (id?: string) => (id ? data.items[id]?.equipment : undefined);
function gearStats(g: Gear) {
  const w = eq(g.weapon), a = eq(g.armor), m = eq(g.amulet);
  const dmg = w?.damage_mult ?? 1, cd = w?.cooldown_mult ?? 1;
  const physical = (a?.resist?.physical ?? 0) + (m?.resist?.physical ?? 0);
  const hp = data.player.stats.hp + (a?.stat_bonus?.hp ?? 0) + (m?.stat_bonus?.hp ?? 0);
  const light = data.player.attacks.light;
  return { dps: (light.damage * dmg) / (light.cooldown * cd), physical, hp, taken: Math.pow(B.resistance_base, Math.min(B.player_resistance_max ?? B.resistance_max, physical + (data.player.resistance_points?.physical ?? 0))) };
}
const UPTIME_PLAYER = 0.65; // fracao do tempo realmente batendo (esquiva, reposicionar)
const UPTIME_ENEMY = 0.6;   // fracao do tempo em que o inimigo acerta (telegrafos, erros)
const enemyDps = (e: any) => e.attacks.reduce((s: number, a: any) => s + a.damage / Math.max(a.cooldown, 0.1), 0);

p("# Relatório de balanceamento (gerado por `npm run balance`)");
p();
p(`Modelo: bate-leve contínuo (${UPTIME_PLAYER * 100}% do tempo) vs. todos os ataques do inimigo (${UPTIME_ENEMY * 100}% do tempo). \`resistance_base\` = ${B.resistance_base}, pontos limitados a ${B.resistance_min}..${B.resistance_max}. PV do jogador sem melhorias de EP.`);
p();

// ---------- 1. equipamento ----------
p("## 1. Ladder de equipamento (conjunto completo)");
p();
table(["conjunto", "DPS leve", "res. físico", "dano recebido", "PV", "PV efetivo"], GEARS.map((g) => {
  const s = gearStats(g);
  return [g.name, f1(s.dps), s.physical, `${f3(s.taken)}×`, s.hp, f1(s.hp / s.taken)];
}));

// ---------- 2. confrontos ----------
p("## 2. Confrontos: tempo para matar vs. tempo para morrer (s)");
p("Razão = sobrevivência ÷ tempo de abate; <1 = perde, 1–3 = luta apertada, >10 = trivial.");
p();
const enemies = Object.values(data.enemies).filter((e) => e.attacks?.length).sort((a, b) => a.stats.hp - b.stats.hp);
const gearIdx = [0, 2, 4, 6, 7, 8, 9];
table(["inimigo", "PV", "DPS", ...gearIdx.map((i) => GEARS[i].name)], enemies.map((e) => {
  const cells = gearIdx.map((i) => {
    const s = gearStats(GEARS[i]);
    const ttk = e.stats.hp / (s.dps * UPTIME_PLAYER * rm(e.resistance_points?.physical ?? 0));
    const surv = s.hp / (enemyDps(e) * UPTIME_ENEMY * s.taken);
    return `${f1(ttk)}/${f1(surv)} (${f1(surv / ttk)})`;
  });
  return [`${e.id}${e.boss ? " ★" : ""}`, e.stats.hp, f1(enemyDps(e)), ...cells];
}));
p("Formato: `abate/sobrevive (razão)`.");
p();

// ---------- 2b. sensibilidade da base de resistencia do jogador ----------
p("## 2b. Chefes no equipamento esperado, por base de resistência do jogador");
p("Equipamento esperado = o que o jogador consegue fabricar ao chegar ao chefe (mithril exige a pérola da Rainha; orichalcum/puro exigem o núcleo do Golem). Alvo de design: razão ≈ 1,5–3 (difícil, mas vence com esquiva e skills).");
p();
const EXPECT: Record<string, number> = { goblin_king: 2, plateau_ogre: 3, bog_queen: 3, ancient_golem: 4, goblin_king_awakened: 7, plateau_ogre_awakened: 7, bog_queen_awakened: 7, ancient_golem_awakened: 7, ash_colossus: 8 };
const BASES = [B.resistance_base, 0.7, 0.8, 0.85];
const bosses = enemies.filter((e) => e.boss);
table(["chefe", "equip. esperado", ...BASES.map((b) => `base ${b}`)], bosses.map((e) => {
  const g = GEARS[EXPECT[e.id] ?? 3], s = gearStats(g);
  const ttk = e.stats.hp / (s.dps * UPTIME_PLAYER * rm(e.resistance_points?.physical ?? 0));
  const cells = BASES.map((b) => {
    const taken = Math.pow(b, Math.min(B.player_resistance_max ?? B.resistance_max, s.physical));
    const surv = s.hp / (enemyDps(e) * UPTIME_ENEMY * taken);
    return `${f1(surv / ttk)} (${f1(surv)}s/${f1(ttk)}s)`;
  });
  return [e.id, g.name, ...cells];
}));
table(["conjunto", ...BASES.map((b) => `PV efetivo (base ${b})`)], GEARS.map((g) => {
  const s = gearStats(g);
  return [g.name, ...BASES.map((b) => f1(s.hp / Math.pow(b, Math.min(B.player_resistance_max ?? B.resistance_max, s.physical))))];
}));

// ---------- 3. economia de EP ----------
p("## 3. Economia de EP");
p();
const up = data.upgrades.find((u) => u.id === "hp")!.cost as { kind: "exponential"; base: number; growth: number };
const levelsFor = (ep: number) => Math.floor(Math.log(1 + (ep * (up.growth - 1)) / up.base) / Math.log(up.growth));
p(`Melhoria de PV/MP: custo ${up.base}·${up.growth}^nível. EP total X compra ≈ \`ln(1+X·${(up.growth - 1).toFixed(2)}/${up.base})/ln(${up.growth})\` níveis em **cada** atributo.`);
p();
table(["inimigo", "EP base", "EP/abate (epTotal 0)", "(100)", "(1000)", "(10000)", "abates p/ 500 EP (de 0)"], enemies.map((e) => {
  const g = (t: number) => epGain(data, new Decimal(t), e.ep_value).toNumber();
  let tot = 0, n = 0; while (tot < 500 && n < 100000) { tot += epGain(data, new Decimal(tot), e.ep_value).toNumber(); n++; }
  return [e.id, e.ep_value, f1(g(0)), f1(g(100)), f1(g(1000)), f1(g(1e4)), n >= 100000 ? ">100000" : n];
}));
const bossEp = enemies.filter((e) => e.boss).map((e) => e.ep_value * B.ep.kill_rate);
p(`EP total dos 4 chefes (1ª morte, sem decaimento): **${f1(bossEp.reduce((a, b) => a + b, 0))}** → ${levelsFor(bossEp.reduce((a, b) => a + b, 0))} níveis por atributo. Evoluções de equipamento custam 450 e 1500 EP (carteira).`);
p();
table(["EP acumulado", "níveis por atributo", "PV de EP (+10/nível)"], [50, 200, 500, 1000, 2000, 5000].map((x) => [x, levelsFor(x), levelsFor(x) * 10]));

// ---------- 4. custo bruto de crafting ----------
p("## 4. Custo bruto de fabricação (matéria-prima)");
p();
const recipes = data.recipes; // por id de saída
const raw = (id: string, n = 1, acc: Record<string, number> = {}) => {
  const r = Object.values(recipes).find((x) => x.output.item_id === id);
  if (!r) { acc[id] = (acc[id] ?? 0) + n; return acc; }
  for (const i of r.inputs) raw(i.item_id, (i.count * n) / (r.output.count ?? 1), acc);
  return acc;
};
const fmtRaw = (a: Record<string, number>) => Object.entries(a).map(([k, v]) => `${v} ${k}`).join(", ");
const catRows: (string | number)[][] = [];
for (const g of GEARS.slice(1)) for (const id of [g.weapon, g.armor]) if (id) {
  const e = eq(id)!;
  catRows.push([id, e.damage_mult ? `dano ×${e.damage_mult}` : `res.fís ${e.resist?.physical ?? 0}, PV +${e.stat_bonus?.hp ?? 0}`, fmtRaw(raw(id))]);
}
table(["item", "efeito", "matéria-prima"], catRows);

const text = out.join("\n") + "\n";
const i = process.argv.indexOf("--out");
if (i > 0) writeFileSync(resolve(root, process.argv[i + 1]), text); else process.stdout.write(text);
