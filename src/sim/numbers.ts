import Decimal from "break_infinity.js";
import type { Curve } from "../data/types.ts";

/** Valor de uma curva de dados no nivel dado. */
export function curveAt(curve: Curve, level: number): Decimal {
  if (curve.kind === "exponential") return new Decimal(curve.base).mul(new Decimal(curve.growth).pow(level));
  return new Decimal(curve.base).add(new Decimal(curve.step).mul(level));
}

/** Multiplicador de dano por resistencia: base ^ (pontos - penetracao), com pontos limitados pelo balance. */
export function resistanceMultiplier(
  points: number, penetration: number, b: { resistance_base: number; resistance_min: number; resistance_max: number },
): number {
  const clamped = Math.min(b.resistance_max, Math.max(b.resistance_min, points));
  const effective = Math.min(b.resistance_max, Math.max(b.resistance_min, clamped - penetration));
  return Math.pow(b.resistance_base, effective);
}

/** Notacao curta para exibicao: 1.234 -> "1.234", 12345 -> "12.3K", muito grande -> "1.23e45". */
export function formatNumber(d: Decimal): string {
  const n = d.toNumber();
  if (d.lt(1000)) return Number.isInteger(n) ? String(n) : n.toFixed(1);
  const units = ["K", "M", "B", "T"];
  for (let i = 0; i < units.length; i++) {
    const v = d.div(Decimal.pow(1000, i + 1));
    if (v.lt(1000)) return `${v.toNumber().toFixed(2)}${units[i]}`;
  }
  return d.toExponential(2).replace("+", "");
}
