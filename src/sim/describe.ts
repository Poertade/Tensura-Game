import type { SkillDef } from "../data/types.ts";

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
      if (dmg) p.damage = dmg.amount;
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
