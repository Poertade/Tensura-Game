import type { ItemDef, SkillDef } from "../data/types.ts";

/** Numeros de uma skill para preencher os {placeholders} da descricao: o texto nunca diverge dos dados. */
export function skillParams(sk: SkillDef, t: (key: string) => string): Record<string, string | number> {
  const p: Record<string, string | number> = {
    cooldown: sk.cooldown ?? 0, cost: sk.cost?.amount ?? 0, cost_resource: sk.cost ? t(`ui.resource.${sk.cost.resource}`) : "",
  };
  const pct = (x: number) => Math.round(x * 100);
  for (const b of sk.blocks) {
    if (b.type === "area") {
      p.radius = b.radius; if (b.arc_degrees) p.arc = b.arc_degrees;
      const dmg = b.effects.find((e) => e.type === "damage");
      if (dmg && dmg.type === "damage") p.damage = dmg.amount;
      for (const fx of b.effects) {
        if (fx.type === "stun") p.stun = fx.duration;
        else if (fx.type === "poison") { p.poison_dps = fx.dps; p.poison_time = fx.duration; }
      }
    } else if (b.type === "buff") {
      if (b.stat.startsWith("resistance.")) p.resist = b.value;
      p.buff = b.value; if (b.duration) p.duration = b.duration;
    } else if (b.type === "heal") {
      if (b.amount !== undefined) { p.heal = b.amount; if (b.per_second) p.heal_ps = b.amount; }
      if (b.of_damage_dealt !== undefined) p.heal_pct = pct(b.of_damage_dealt);
    } else if (b.type === "resource_gain") {
      if (b.of_damage_dealt !== undefined) p.gain_pct = pct(b.of_damage_dealt);
      if (b.amount !== undefined) p.gain = b.amount;
    } else if (b.type === "sense") p.range = b.range;
  }
  return p;
}

/** Linhas curtas com os efeitos de um item (equipamento ou ferramenta), sempre derivadas dos dados. */
export function itemStatLines(item: ItemDef, t: (key: string, params?: Record<string, string | number>) => string): string[] {
  const out: string[] = [];
  const mult = (k: string, v?: number) => { if (v !== undefined && v !== 1) out.push(t(`ui.equip.stat.${k}`, { v: Math.round(v * 100) / 100 })); };
  if (item.tool) out.push(t("ui.equip.stat.tool", { power: item.tool.power, durability: item.tool.durability }));
  const e = item.equipment;
  if (e) {
    mult("damage", e.damage_mult); mult("range", e.range_mult); mult("cooldown", e.cooldown_mult); mult("speed", e.speed_mult); mult("gather", e.gather_mult);
    for (const [k, v] of Object.entries(e.resist ?? {})) out.push(t("ui.equip.stat.resist", { type: t(`ui.damage_type.${k}`), v }));
    for (const [k, v] of Object.entries(e.stat_bonus ?? {})) out.push(t(`ui.equip.stat.${k}`, { v }));
  }
  return out;
}
