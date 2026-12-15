import type { GameData, MapDef } from "../data/types.ts";
import type { GameState } from "./types.ts";

export interface MapBounds { minX: number; minY: number; w: number; h: number }
const boundsCache = new WeakMap<MapDef, MapBounds>();

/** Retangulo (em tiles) coberto pelos chunks do mapa. */
export function mapBounds(map: MapDef): MapBounds {
  let b = boundsCache.get(map);
  if (b) return b;
  const s = map.chunk_size;
  const cxs = map.chunks.map((c) => c.cx), cys = map.chunks.map((c) => c.cy);
  const minCx = Math.min(...cxs), minCy = Math.min(...cys);
  b = { minX: minCx * s, minY: minCy * s, w: (Math.max(...cxs) - minCx + 1) * s, h: (Math.max(...cys) - minCy + 1) * s };
  boundsCache.set(map, b);
  return b;
}

/** Dimensoes (em celulas) da grade de nevoa. */
export function exploredDims(map: MapDef, cell: number): { cw: number; ch: number } {
  const b = mapBounds(map);
  return { cw: Math.ceil(b.w / cell), ch: Math.ceil(b.h / cell) };
}

export function newExplored(map: MapDef, cell: number): Uint8Array {
  const { cw, ch } = exploredDims(map, cell);
  return new Uint8Array(cw * ch);
}

export function isExplored(state: GameState, map: MapDef, cell: number, x: number, y: number): boolean {
  const b = mapBounds(map), { cw, ch } = exploredDims(map, cell);
  const cx = Math.floor((x - b.minX) / cell), cy = Math.floor((y - b.minY) / cell);
  return cx >= 0 && cy >= 0 && cx < cw && cy < ch && state.explored[cy * cw + cx] === 1;
}

/** Revela as celulas dentro do raio ao redor do jogador. */
export function revealAround(state: GameState, data: GameData, map: MapDef): void {
  const { map_cell: cell, reveal_radius: r } = data.balance.world;
  const b = mapBounds(map), { cw, ch } = exploredDims(map, cell);
  const px = state.player.x, py = state.player.y;
  const x0 = Math.max(0, Math.floor((px - r - b.minX) / cell)), x1 = Math.min(cw - 1, Math.floor((px + r - b.minX) / cell));
  const y0 = Math.max(0, Math.floor((py - r - b.minY) / cell)), y1 = Math.min(ch - 1, Math.floor((py + r - b.minY) / cell));
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const mx = b.minX + (cx + 0.5) * cell, my = b.minY + (cy + 0.5) * cell;
    if (Math.hypot(mx - px, my - py) <= r + cell / 2) state.explored[cy * cw + cx] = 1;
  }
}
