// Paineis de conferencia do esboco personagem_flat (rodada 2), SEM navegador: ampliacao sempre por vizinho mais proximo (nada e suavizado).
// Uso: node tools/sketch_sheet/personagem_flat_painel.mjs [pasta_esboco]
// Gera em <pasta>: painel_1x_3x.png, variantes.png, teste_tiles.png (3x, 6 variantes x 4 tiles), teste_tiles_1x.png, teste_tiles_ew.png (vistas E e W em floresta e lama, 3x).
// O painel PRIVADO com as referencias fica fora do repositorio (scratchpad); este script nao as le.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canvas, paste, decodePng, encodePng } from './flat_lib.mjs';
import { PAL } from './personagem_flat.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const DIR = resolve(process.argv[2] ?? join(ROOT, 'assets', 'sketches', 'personagem_flat'));
const img = (p) => decodePng(readFileSync(p));
const ap = (n) => img(join(ROOT, 'assets', 'approved', n));
const me = (id, view) => img(join(DIR, `${id}_${view}.png`));
const save = (cv, name) => writeFileSync(join(DIR, name), encodePng({ w: cv.w, h: cv.h, px: cv.px }));
const BG = [58, 66, 58, 255];

// celula 1x: tiles isometricos (losangos 128x84) ao redor do tile central, sprite com os pes (64,184) no centro do losango
function cell(cv, tileName, sprite, ox, oy, sc, w = 168, h = 250) {
  const tile = ap(`mundo/${tileName}.png`);
  const sub = canvas(w, h, [20, 22, 28, 255]);
  // tile central: origem (20,158) => centro (84,200); vizinhos pela malha isometrica
  for (const [dx, dy] of [[-128, 0], [128, 0], [0, -84], [0, 84], [-64, -42], [64, -42], [-64, 42], [64, 42], [-192, 42], [192, 42], [-64, -126], [64, -126], [-128, -84], [128, -84], [0, 0], [-192, -42], [192, -42], [-128, 84], [128, 84]].sort((p, q) => p[1] - q[1])) paste(sub, tile, 20 + dx, 158 + dy, 1);
  paste(sub, sprite, 20, 200 - 184, 1);
  paste(cv, sub, ox, oy, sc);
}

// ---------------------------------------------------------------- teste_tiles: TODAS as variantes (S), 3x, 4 tiles; e 1x
const TILES = ['tile_forest_1', 'tile_road_1', 'tile_plaza_1', 'tile_mud_1'];
{
  const sc = 3, w = 168, h = 250, gap = 6, V = PAL.variants;
  const cv = canvas(V.length * (w * sc + gap) + gap, TILES.length * (h * sc + gap) + gap, [8, 8, 10, 255]);
  TILES.forEach((t, r) => V.forEach((v, c) => cell(cv, t, me(v.id, 's'), gap + c * (w * sc + gap), gap + r * (h * sc + gap), sc)));
  save(cv, 'teste_tiles.png');
  const c1 = canvas(V.length * (w + 4) + 4, TILES.length * (h + 4) + 4, [8, 8, 10, 255]);
  TILES.forEach((t, r) => V.forEach((v, c) => cell(c1, t, me(v.id, 's'), 4 + c * (w + 4), 4 + r * (h + 4), 1)));
  save(c1, 'teste_tiles_1x.png');
  // vistas E e W, floresta e lama
  const ce = canvas(V.length * (w * sc + gap) + gap, 4 * (h * sc + gap) + gap, [8, 8, 10, 255]);
  [['tile_forest_1', 'e'], ['tile_forest_1', 'w'], ['tile_mud_1', 'e'], ['tile_mud_1', 'w']].forEach(([t, vw], r) => V.forEach((v, c) => cell(ce, t, me(v.id, vw), gap + c * (w * sc + gap), gap + r * (h * sc + gap), sc)));
  save(ce, 'teste_tiles_ew.png');
}

// ---------------------------------------------------------------- variantes.png: 6 variantes x (S, E, W) a 2x sobre fundo neutro
{
  const sc = 2, V = PAL.variants, cw = 128 * sc + 6, ch = 192 * sc + 6;
  const cv = canvas(V.length * cw + 6, 3 * ch + 6, BG);
  V.forEach((v, c) => ['s', 'e', 'w'].forEach((vw, r) => paste(cv, me(v.id, vw), 6 + c * cw, 6 + r * ch, sc)));
  save(cv, 'variantes.png');
}

// ---------------------------------------------------------------- painel_1x_3x.png
{
  const V = PAL.variants, pS = ap('personagem/player_s.png'), pE = ap('personagem/player_e.png'), merc = ap('mundo/npc_merchant.png'), inn = ap('mundo/npc_innkeeper.png');
  const cv = canvas(2760, 2150, BG);
  // linha 1 (1x, tamanho do jogo): jogador atual (S, E), mercador, estalajadeira, e as 6 variantes S + 3 vistas da 1a
  let x = 10; const y1 = 10;
  for (const s of [pS, pE, merc, inn]) { paste(cv, s, x, y1 + (240 - s.h), 1); x += s.w + 8; }
  x += 20;
  for (const v of V) { paste(cv, me(v.id, 's'), x, y1 + 48, 1); x += 136; }
  paste(cv, me(V[0].id, 'e'), x, y1 + 48, 1); x += 136; paste(cv, me(V[0].id, 'w'), x, y1 + 48, 1);
  // linha 2 (3x vizinho mais proximo): jogador atual, mercador, novo S/E/W (var 1), novo S (var 2, 3)
  let x2 = 10; const y2 = 280;
  for (const s of [pS, merc]) { paste(cv, s, x2, y2 + 600 - s.h * 3 + 0, 3); x2 += s.w * 3 + 10; }
  for (const [id, vw] of [[V[0].id, 's'], [V[0].id, 'e'], [V[0].id, 'w'], [V[1].id, 's'], [V[2].id, 's']]) { paste(cv, me(id, vw), x2, y2 + 24, 3); x2 += 128 * 3 + 6; }
  // linha 3: recortes 8x [rosto S var1, rosto S var3, rosto S var4, rosto E var1, ponta do cabelo, maos, barra]
  const y3 = y2 + 640; const crops = [[V[0].id, 's', [46, 12, 36, 40]], [V[2].id, 's', [46, 12, 36, 40]], [V[3].id, 's', [46, 12, 36, 40]], [V[4].id, 's', [46, 12, 36, 40]], [V[0].id, 'e', [50, 12, 36, 40]], [V[0].id, 's', [14, 92, 40, 36]]];
  let x3 = 10; for (const [id, vw, cr] of crops) { paste(cv, me(id, vw), x3, y3, 8, cr); x3 += cr[2] * 8 + 10; if (x3 > 2400) break; }
  const y4 = y3 + 330; x3 = 10;
  for (const [id, vw, cr] of [[V[0].id, 's', [34, 70, 64, 36]], [V[0].id, 's', [30, 98, 68, 40]], [V[0].id, 's', [46, 160, 36, 28]], [V[0].id, 'e', [40, 96, 40, 40]]]) { paste(cv, me(id, vw), x3, y4, 6, cr); x3 += cr[2] * 6 + 10; }
  // linha 5: quatro variantes extremas a 3x lado a lado com o mercador aprovado (estilo)
  save(cv, 'painel_1x_3x.png');
}
console.log('ok');
