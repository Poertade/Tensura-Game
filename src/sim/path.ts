import type { MapDef } from "../data/types.ts";
import { tileTypeAt } from "./world.ts";

const walkable = (map: MapDef, blocked: Set<string>, tx: number, ty: number): boolean => {
  const t = tileTypeAt(map, tx, ty);
  return !!t && !!map.tile_types[t]?.walkable && !blocked.has(`${tx},${ty}`);
};

/**
 * A* em tiles (8 vizinhos, sem cortar quinas). Termina quando o centro de um tile esta a `reach` de (gx,gy).
 * Devolve os centros dos tiles do caminho (sem o ponto de partida) ou null se nao houver caminho dentro do limite.
 */
export function findPath(map: MapDef, blocked: Set<string>, sx: number, sy: number, gx: number, gy: number, reach: number, limit = 4000): { x: number; y: number }[] | null {
  const key = (x: number, y: number) => `${x},${y}`;
  const start = { x: Math.floor(sx), y: Math.floor(sy) };
  const h = (x: number, y: number) => Math.max(0, Math.hypot(x + 0.5 - gx, y + 0.5 - gy) - reach);
  const open: { x: number; y: number; g: number; f: number }[] = [{ ...start, g: 0, f: h(start.x, start.y) }];
  const best = new Map<string, number>([[key(start.x, start.y), 0]]);
  const from = new Map<string, string>();
  let expanded = 0;
  while (open.length && expanded++ < limit) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (cur.g > (best.get(key(cur.x, cur.y)) ?? Infinity)) continue;
    if (Math.hypot(cur.x + 0.5 - gx, cur.y + 0.5 - gy) <= reach) {
      const out: { x: number; y: number }[] = [];
      for (let k: string | undefined = key(cur.x, cur.y); k && k !== key(start.x, start.y); k = from.get(k)) {
        const [x, y] = k.split(",").map(Number);
        out.push({ x: x + 0.5, y: y + 0.5 });
      }
      return out.reverse();
    }
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue;
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!walkable(map, blocked, nx, ny)) continue;
      if (dx && dy && (!walkable(map, blocked, cur.x + dx, cur.y) || !walkable(map, blocked, cur.x, cur.y + dy))) continue;
      const g = cur.g + (dx && dy ? Math.SQRT2 : 1), k = key(nx, ny);
      if (g >= (best.get(k) ?? Infinity)) continue;
      best.set(k, g); from.set(k, key(cur.x, cur.y));
      open.push({ x: nx, y: ny, g, f: g + h(nx, ny) });
    }
  }
  return null;
}
