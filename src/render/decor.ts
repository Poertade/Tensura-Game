import type { MapDef } from "../data/types.ts";

/** Hash determinista (mulberry32) -> [0,1): a mesma posicao sempre gera a mesma decoracao. */
export function rand(tx: number, ty: number, salt: number): number {
  let a = (Math.imul(tx, 73856093) ^ Math.imul(ty, 19349663) ^ Math.imul(salt + 1, 83492791)) >>> 0;
  a = (a + 0x6d2b79f5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export interface Decor { assetId: string; x: number; y: number }

/** Decoracoes (posicao de mundo em tiles) do tile (tx, ty) conforme `decorations` do tipo de tile. */
export function decorFor(map: MapDef, type: string, tx: number, ty: number): Decor[] {
  const out: Decor[] = [];
  (map.tile_types[type]?.decorations ?? []).forEach((d, gi) => {
    const n = d.min + Math.floor(rand(tx, ty, gi * 100) * (d.max - d.min + 1));
    for (let i = 0; i < n; i++) {
      const k = gi * 100 + i * 3 + 1;
      out.push({
        assetId: d.asset_ids[Math.floor(rand(tx, ty, k) * d.asset_ids.length)],
        x: tx + 0.12 + rand(tx, ty, k + 1) * 0.76,
        y: ty + 0.12 + rand(tx, ty, k + 2) * 0.76,
      });
    }
  });
  return out;
}
