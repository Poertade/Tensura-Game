// Exporta os assets aprovados como PNG transparente a 2x. Sem dependencias novas.
// Uso: node tools/sketch_sheet/export_approved.mjs   (precisa de `playwright` resolvivel via require)
// Fontes: assets/sketches/personagem/opcao_1.svg (folha 256x96: S, E, N, W), assets/sketches/inimigo_goblin_batedor/opcao_2.svg (64x64).
// Saida: assets/approved/personagem/player_{s,e,n,w}.png (128x192), assets/approved/inimigos/goblin_scout.png (128x128).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SK = join(ROOT, 'assets', 'sketches');
const OUT = join(ROOT, 'assets', 'approved');
const SCALE = 2;

const jobs = [
  { src: join(SK, 'personagem', 'opcao_1.svg'), w: 64, h: 96, dir: 'personagem',
    frames: [['player_s', 0], ['player_e', 64], ['player_n', 128], ['player_w', 192]] },
  { src: join(SK, 'inimigo_goblin_batedor', 'opcao_2.svg'), w: 64, h: 64, dir: 'inimigos',
    frames: [['goblin_scout', 0]] },
];

const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: SCALE });
for (const j of jobs) {
  const svg = readFileSync(j.src, 'utf8');
  const m = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  const [vw, vh] = [Number(m[1]), Number(m[2])];
  await page.setViewportSize({ width: vw, height: vh });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  mkdirSync(join(OUT, j.dir), { recursive: true });
  for (const [name, x] of j.frames) {
    await page.screenshot({
      path: join(OUT, j.dir, `${name}.png`),
      clip: { x, y: 0, width: j.w, height: j.h },
      omitBackground: true,
    });
    console.log('ok', `assets/approved/${j.dir}/${name}.png`, `${j.w * SCALE}x${j.h * SCALE}`);
  }
}
await browser.close();
