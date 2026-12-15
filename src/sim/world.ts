import type { MapDef } from "../data/types.ts";

/** Consulta de tiles por chunk: o mapa grande podera carregar chunks sob demanda. */
export function tileTypeAt(map: MapDef, tx: number, ty: number): string | null {
  const s = map.chunk_size;
  const cx = Math.floor(tx / s), cy = Math.floor(ty / s);
  const chunk = map.chunks.find((c) => c.cx === cx && c.cy === cy);
  if (!chunk) return null;
  const ch = chunk.rows[ty - cy * s]?.[tx - cx * s];
  return ch === undefined ? null : map.legend[ch] ?? null;
}

export function isWalkable(map: MapDef, x: number, y: number, radius: number, blocked?: Set<string>): boolean {
  for (const [dx, dy] of [[-radius, -radius], [radius, -radius], [-radius, radius], [radius, radius]]) {
    const t = tileTypeAt(map, Math.floor(x + dx), Math.floor(y + dy));
    if (!t || !map.tile_types[t]?.walkable) return false;
    if (blocked?.has(`${Math.floor(x + dx)},${Math.floor(y + dy)}`)) return false;
  }
  return true;
}

/** Move com colisao por eixo (desliza em paredes). */
export function moveWithCollision(map: MapDef, x: number, y: number, dx: number, dy: number, radius: number, blocked?: Set<string>): [number, number] {
  let nx = x, ny = y;
  if (isWalkable(map, x + dx, y, radius, blocked)) nx = x + dx;
  if (isWalkable(map, nx, y + dy, radius, blocked)) ny = y + dy;
  return [nx, ny];
}
