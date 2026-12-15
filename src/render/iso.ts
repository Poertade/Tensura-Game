/** Projecao isometrica 2:1: mundo (tiles) <-> tela (px). Tile 64x32. */
export const TILE_W = 64;
export const TILE_H = 32;

export const toScreen = (x: number, y: number) => ({ x: ((x - y) * TILE_W) / 2, y: ((x + y) * TILE_H) / 2 });

export const toWorld = (sx: number, sy: number) => {
  const a = sx / (TILE_W / 2), b = sy / (TILE_H / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
};
