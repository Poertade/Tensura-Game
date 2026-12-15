// Exporta os tiles aprovados (opcao 2 / B da folha tile_mistura) como PNG transparente a 2x. Sem dependencias novas.
// Uso: node tools/sketch_sheet/export_tiles.mjs   (precisa de `playwright` resolvivel via require)
// Quadro 64x42 logicos (128x84 px): losango 64x32 + lateral 10; centro do topo em (32,16) logicos = (64,32) px.
// Saida: assets/approved/tile/{tile_grass_1..3, tile_rock_1..2, tile_grass_rock_edge}.png
// A transicao e o tile de grama com pedra nas arestas nw e sw (orientacao da folha), com faixa de terra/seixos fina.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STYLES, tile } from './tile_mistura.mjs';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'approved', 'tile');
const SCALE = 2, W = 64, H = 42;
const style = { ...STYLES[1], thinEdge: true }; // opcao 2 = B (contorno de tinta completo)

const jobs = [
  ['tile_grass_1', 'grass', 0], ['tile_grass_2', 'grass', 1], ['tile_grass_3', 'grass', 2],
  ['tile_rock_1', 'stone', 0], ['tile_rock_2', 'stone', 1],
  ['tile_grass_rock_edge', 'grass', 0, { nw: 'stone', sw: 'stone' }],
];

const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: SCALE, viewport: { width: W, height: H } });
mkdirSync(OUT, { recursive: true });
for (const [name, kind, variant, nb] of jobs) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block">${tile(style, kind, variant, 0, 0, nb)}</svg>`;
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await page.screenshot({ path: join(OUT, `${name}.png`), clip: { x: 0, y: 0, width: W, height: H }, omitBackground: true });
  console.log('ok', `assets/approved/tile/${name}.png`, `${W * SCALE}x${H * SCALE}`);
}
await browser.close();
