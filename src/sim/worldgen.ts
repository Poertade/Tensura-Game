import type { GameData, MapDef, RegionInfo, StampDef, WorldDef } from "../data/types.ts";
import { rand } from "./rng.ts";

/** Ruido de valor suave em [0,1): determinista por (x, y, sal). */
function vnoise(x: number, y: number, salt: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = rand(xi, yi, salt), b = rand(xi + 1, yi, salt), c = rand(xi, yi + 1, salt), d = rand(xi + 1, yi + 1, salt);
  const u = s(fx), v = s(fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x: number, y: number, salt: number) => 0.65 * vnoise(x, y, salt) + 0.35 * vnoise(x * 2.1, y * 2.1, salt + 17);

/** Indice da regiao no tile (x, y): centro mais proximo apos deformar as coordenadas com ruido. */
export function regionIndexAt(world: WorldDef, x: number, y: number): number {
  const w = world.warp, s = w?.scale ?? 0.05, k = w?.amount ?? 0;
  const wx = x + (vnoise(x * s, y * s, world.seed + 1) - 0.5) * 2 * k, wy = y + (vnoise(x * s, y * s, world.seed + 2) - 0.5) * 2 * k;
  let best = 0, bestD = Infinity;
  world.regions.forEach((r, i) => {
    for (const c of r.centers) {
      const d = (c.x - wx) ** 2 + (c.y - wy) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  });
  return best;
}

/** Regiao em coordenadas de mundo (usa os dados guardados no MapDef gerado). */
export function regionAt(map: MapDef, x: number, y: number): RegionInfo | null {
  const world = (map as MapDef & { __world?: WorldDef }).__world;
  if (!world || !map.regions) return null;
  return map.regions[regionIndexAt(world, Math.floor(x), Math.floor(y))] ?? null;
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

function carve(world: WorldDef, grid: string[][], tileChar: Record<string, string>, tile: string, points: { x: number; y: number }[], width: number, locked: boolean[][]): void {
  const ch = tileChar[tile], N = grid.length, M = grid[0].length;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], len = Math.max(1, Math.ceil(dist(a.x, a.y, b.x, b.y) * 2));
    for (let k = 0; k <= len; k++) {
      const x = Math.floor(a.x + ((b.x - a.x) * k) / len), y = Math.floor(a.y + ((b.y - a.y) * k) / len);
      for (let dx = 0; dx < width; dx++) for (let dy = 0; dy < width; dy++) {
        const tx = x + dx, ty = y + dy;
        if (tx >= 0 && ty >= 0 && ty < N && tx < M) { grid[ty][tx] = ch; locked[ty][tx] = true; }
      }
    }
  }
}

/**
 * Monta um MapDef completo (chunks, nos de recurso, spawns, NPCs, cenario) a partir de uma definicao de mundo:
 * regioes e pontos-chave vem do JSON; o terreno entre eles sai de ruido com semente.
 */
export function generateWorld(world: WorldDef, stamps: Record<string, StampDef>, data: Pick<GameData, "buildings">): MapDef {
  const cs = world.chunk_size, M = world.size_chunks.w * cs, N = world.size_chunks.h * cs;
  const tileChar: Record<string, string> = {};
  for (const [ch, tile] of Object.entries(world.legend)) tileChar[tile] = ch;
  const grid: string[][] = Array.from({ length: N }, () => Array(M).fill("."));
  const locked: boolean[][] = Array.from({ length: N }, () => Array(M).fill(false)); // estrada/estampa/borda: sem recurso nem feicao
  const plain: boolean[][] = Array.from({ length: N }, () => Array(M).fill(false)); // chao puro da regiao
  const regionOf: number[][] = Array.from({ length: N }, () => Array(M).fill(0));
  const arenas = [...(world.clearings ?? []), ...(world.lairs ?? []).map((l) => ({ x: l.x, y: l.y, radius: l.radius, no_resources: true }))];
  const nearClearing = (x: number, y: number) => arenas.find((c) => dist(x + 0.5, y + 0.5, c.x, c.y) <= c.radius);

  for (let y = 0; y < N; y++) for (let x = 0; x < M; x++) {
    const ri = regionIndexAt(world, x, y), r = world.regions[ri];
    regionOf[y][x] = ri;
    let tile = r.ground;
    if (!nearClearing(x, y)) {
      for (const f of r.features ?? []) if (fbm(x * f.scale, y * f.scale, world.seed + f.salt) >= f.min) { tile = f.tile; break; }
    }
    grid[y][x] = tileChar[tile];
    plain[y][x] = tile === r.ground;
  }

  for (const road of world.roads ?? []) carve(world, grid, tileChar, road.tile, road.points, road.width ?? 1, locked);

  const out: MapDef = {
    id: world.id, chunk_size: cs, tile_types: world.tile_types, legend: world.legend, chunks: [],
    resource_nodes: [], player_spawn: world.player_spawn, spawns: [], npcs: [...(world.npcs ?? [])], props: [], buildings: [],
    regions: world.regions.map((r) => ({ id: r.id, name_key: r.name_key, centers: r.centers })),
  };

  for (const st of world.stamps ?? []) {
    const s = stamps[st.stamp_id];
    s.rows.forEach((row, j) => [...row].forEach((ch, i) => {
      const x = st.x + i, y = st.y + j;
      if (x >= 0 && y >= 0 && y < N && x < M) { grid[y][x] = ch; locked[y][x] = true; }
    }));
    for (const p of s.props ?? []) out.props!.push({ ...p, x: st.x + p.x, y: st.y + p.y });
    for (const n of s.npcs ?? []) out.npcs!.push({ ...n, x: st.x + n.x, y: st.y + n.y });
    for (const b of s.buildings ?? []) out.buildings!.push({ ...b, tx: st.x + b.tx, ty: st.y + b.ty });
  }

  // borda do mundo
  const border = 3;
  for (let y = 0; y < N; y++) for (let x = 0; x < M; x++) {
    if (x < border || y < border || x >= M - border || y >= N - border) { grid[y][x] = tileChar[world.border_tile]; locked[y][x] = true; }
  }

  const walkable = (ch: string) => world.tile_types[world.legend[ch]]?.walkable;
  const sp = world.player_spawn, safe = world.safe_radius ?? 0;
  const reserved = new Set<string>(); // tiles de props e construcoes
  for (const p of out.props!) reserved.add(`${Math.floor(p.x)},${Math.floor(p.y)}`);
  for (const b of out.buildings!) { const f = data.buildings[b.building_id].footprint; for (let i = 0; i < f.w; i++) for (let j = 0; j < f.h; j++) reserved.add(`${b.tx + i},${b.ty + j}`); }

  // recursos e inimigos selvagens por regiao (so em chao puro)
  for (let y = 0; y < N; y++) for (let x = 0; x < M; x++) {
    if (locked[y][x] || !plain[y][x] || !walkable(grid[y][x]) || reserved.has(`${x},${y}`)) continue;
    const r = world.regions[regionOf[y][x]], cl = nearClearing(x, y);
    if (!cl?.no_resources) {
      const roll = rand(x, y, world.seed + 100);
      let acc = 0;
      for (const res of r.resources ?? []) {
        acc += res.density;
        if (roll < acc) { out.resource_nodes.push({ resource_id: res.resource_id, x: x + 0.5, y: y + 0.5 }); break; }
      }
    }
    if (!cl && dist(x + 0.5, y + 0.5, sp.x, sp.y) > safe) {
      const roll = rand(x, y, world.seed + 200);
      let acc = 0;
      for (const sw of r.spawns ?? []) {
        acc += sw.density;
        if (roll < acc) { out.spawns.push({ enemy_id: sw.enemy_id, x: x + 0.5, y: y + 0.5, respawn_seconds: sw.respawn_seconds }); break; }
      }
    }
  }
  // covis de chefes: o chefe nasce no centro da arena limpa
  for (const l of world.lairs ?? []) {
    out.spawns.push({ enemy_id: l.enemy_id, x: l.x, y: l.y, respawn_seconds: l.respawn_seconds, requires_defeated: l.requires_defeated, variants: l.variants });
    (out.lairs ??= []).push({ enemy_id: l.enemy_id, x: l.x, y: l.y, requires_defeated: l.requires_defeated });
  }
  // um no de recurso nunca fica em cima de um spawn ou de um bloqueio de cenario
  const spawnTiles = new Set(out.spawns.map((s) => `${Math.floor(s.x)},${Math.floor(s.y)}`));
  out.resource_nodes = out.resource_nodes.filter((n) => !spawnTiles.has(`${Math.floor(n.x)},${Math.floor(n.y)}`));

  for (let cy = 0; cy < world.size_chunks.h; cy++) for (let cx = 0; cx < world.size_chunks.w; cx++) {
    out.chunks.push({ cx, cy, rows: Array.from({ length: cs }, (_, r) => grid[cy * cs + r].slice(cx * cs, (cx + 1) * cs).join("")) });
  }
  (out as MapDef & { __world?: WorldDef }).__world = world;
  return out;
}
