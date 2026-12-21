// Paineis de conferencia do esboco personagem_flat: 1x (tamanho do jogo), 3x (suave), recortes 8x (vizinho mais proximo) e teste sobre tiles reais.
// Uso: node tools/sketch_sheet/personagem_flat_painel.mjs [pasta_esboco] [--refs=<ref1>,<ref2> --out=<arquivo>]
//  - sem --refs: gera <pasta>/painel_1x_3x.png e <pasta>/teste_tiles.png (nada privado).
//  - com --refs: gera so o painel PRIVADO em --out (refs na mesma altura de personagem); NUNCA aponte --out para dentro do repositorio.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const DIR = resolve(args.find((a) => !a.startsWith('--')) ?? join(ROOT, 'assets', 'sketches', 'personagem_flat'));
const refs = opt('refs')?.split(',');
const OUT = opt('out');
const PAL = JSON.parse(readFileSync(join(HERE, 'personagem_flat_paletas.json'), 'utf8'));
const b64 = (p) => `data:image/${p.endsWith('.webp') ? 'webp' : 'png'};base64,${readFileSync(p).toString('base64')}`;
const ap = (n) => b64(join(ROOT, 'assets', 'approved', n));
const me = b64(join(DIR, 'opcao_1_s.png'));
const variants = PAL.variants.map((v) => ({ id: v.id, src: b64(join(DIR, `var_${v.id}.png`)) }));

// recortes 8x [rotulo, x, y, w, h]
const CROPS = [['rosto', 44, 12, 40, 40], ['ponta do cabelo', 22, 84, 40, 36], ['maos e cintura', 38, 72, 62, 32], ['barra da saia', 28, 98, 72, 22], ['pernas e meia', 50, 118, 28, 30], ['pes e contorno', 46, 166, 36, 24]];
const css = `body{margin:0;background:#2b2f36;color:#e8e6ee;font:12px sans-serif}.row{display:flex;gap:16px;align-items:flex-start;padding:10px 14px}.cap{font:12px sans-serif;color:#cfd3dc;margin:0 0 4px}
.px{image-rendering:pixelated}.ck{background:#46604a}.crop{display:inline-block;overflow:hidden;background:#46604a;position:relative}`;
const crop = (src, [lab, x, y, w, h], s) => `<div style="display:inline-block;margin:0 10px 10px 0"><div class="cap">${lab} (${s}x)</div><div class="crop" style="width:${w * s}px;height:${h * s}px"><img class="px" src="${src}" style="position:absolute;left:${-x * s}px;top:${-y * s}px;width:${128 * s}px;height:${192 * s}px"></div></div>`;
// cena: grade de tiles em losango (128x84, centro do losango em (64,32)), pes do sprite no centro do tile
function scene(tile, label, extra = '') {
  const t = ap(`mundo/${tile}.png`), ox = 250, oy = 150, cells = [], sp = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) cells.push(`<img class="px" src="${t}" style="position:absolute;left:${ox + (j - i) * 64}px;top:${oy + (i + j) * 32}px;z-index:${(i + j) * 10}">`);
  const ent = (i, j, src, w, h, ax, ay) => `<img class="px" src="${src}" width="${w}" height="${h}" style="position:absolute;left:${ox + (j - i) * 64 + 64 - ax}px;top:${oy + (i + j) * 32 + 32 - ay}px;z-index:${(i + j) * 10 + 5}">`;
  sp.push(ent(3, 1, ap('personagem/player_s.png'), 128, 192, 64, 184.3), ent(2, 2, me, 128, 192, 64, 184.3), ent(1, 3, ap('mundo/npc_merchant.png'), 154, 230, 77, 220.8), ent(2, 1, ap('mundo/forest_bush_1.png'), 64, 80, 32, 73.6), ent(1, 2, ap('mundo/prop_barrel.png'), 64, 64, 32, 56));
  return `<div><div class="cap">${label}: jogador atual | novo | mercador aprovado | arbusto, barril (1x = pixels do PNG)</div><div style="position:relative;width:640px;height:430px;overflow:hidden;background:#1d2128">${cells.join('')}${sp.join('')}${extra}</div></div>`;
}

const { chromium } = require('playwright');
const browser = await chromium.launch();
const shot = async (html, file, w) => {
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: w, height: 800 } });
  await page.setContent(`<html><head><style>${css}</style></head><body><div id="root" style="width:${w}px">${html}</div></body></html>`);
  await page.waitForTimeout(300);
  await page.locator('#root').screenshot({ path: file });
  await page.close();
};

if (!refs) {
  // ---- painel publico: 1x, 3x, recortes 8x, todas as variantes
  const html = `<div class="row"><div><div class="cap">1x (128x192, tamanho do PNG do jogo) sobre cor de grama escura</div><div class="ck" style="padding:8px"><img class="px" src="${me}" width="128" height="192"></div></div>
<div><div class="cap">3x (suave, como o jogo escalaria)</div><div class="ck" style="padding:8px"><img src="${me}" width="384" height="576"></div></div>
<div><div class="cap">jogador atual (1x) e mercador aprovado (1x)</div><div class="ck" style="padding:8px;display:flex;gap:6px;align-items:flex-end"><img class="px" src="${ap('personagem/player_s.png')}" width="128" height="192"><img class="px" src="${ap('mundo/npc_merchant.png')}" width="154" height="230"></div></div></div>
<div class="row" style="flex-wrap:wrap">${CROPS.map((c) => crop(me, c, 8)).join('')}</div>
<div class="row"><div><div class="cap">todas as variantes, 1x</div><div class="ck" style="padding:8px;display:flex;gap:4px">${variants.map((v) => `<img class="px" src="${v.src}" width="128" height="192">`).join('')}</div></div></div>
<div class="row"><div><div class="cap">todas as variantes, 3x (suave)</div><div class="ck" style="padding:8px;display:flex;gap:6px">${variants.slice(0, 3).map((v) => `<img src="${v.src}" width="384" height="576">`).join('')}</div></div></div>
<div class="row"><div class="ck" style="padding:8px;display:flex;gap:6px">${variants.slice(3).map((v) => `<img src="${v.src}" width="384" height="576">`).join('')}</div></div>`;
  await shot(html, join(DIR, 'painel_1x_3x.png'), 1280);
  await shot(`<div class="row">${scene('tile_forest_1', 'tile_forest_1')}${scene('tile_road_1', 'tile_road_1')}</div><div class="row">${scene('tile_plaza_1', 'tile_plaza_1')}${scene('tile_mud_1', 'tile_mud_1')}</div>
<div class="row"><div><div class="cap">3x sobre tile_forest_1 (3x3 tiles)</div><div style="position:relative;width:1150px;height:820px;overflow:hidden;background:#1d2128;zoom:1">${(() => {
    const t = ap('mundo/tile_forest_1.png'); let s = '';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += `<img src="${t}" style="position:absolute;left:${500 + (j - i) * 192}px;top:${290 + (i + j) * 96}px;width:384px;height:252px;z-index:${(i + j) * 10}">`;
    return s + `<img src="${me}" style="position:absolute;left:500px;top:${290 + 192 + 96 - 553}px;width:384px;height:576px;z-index:50">`;
  })()}</div></div></div>`, join(DIR, 'teste_tiles.png'), 1320);
} else {
  // ---- painel privado: refs na mesma altura de personagem (170 px de altura util do esboco a 1x)
  const r1 = b64(refs[0]), r2 = b64(refs[1]);
  const H1 = 170; // altura (pixels do esboco) do personagem de 15 a 185
  const R1 = { x: 150, y: 140, w: 410, h: 660, ch: 635 }; // recorte da ref 1 e altura do personagem nela
  const R2 = { x: 52, y: 22, w: 46, h: 62, ch: 56 };
  const refBox = (src, R, s, label) => { const k = (H1 * s) / R.ch; return `<div><div class="cap">${label}</div><div class="ck" style="padding:8px"><div style="width:${R.w * k}px;height:${R.h * k}px;overflow:hidden;position:relative"><img src="${src}" style="position:absolute;left:${-R.x * k}px;top:${-R.y * k}px;width:${(src === r1 ? 721 : 261) * k}px"></div></div></div>`; };
  const html = `<div class="row">${refBox(r1, R1, 1, 'ref 1 (1x, mesma altura)')}${refBox(r2, R2, 1, 'ref 2 DST (1x)')}<div><div class="cap">novo (1x)</div><div class="ck" style="padding:8px"><img class="px" src="${me}" width="128" height="192"></div></div><div><div class="cap">atual (1x)</div><div class="ck" style="padding:8px"><img class="px" src="${ap('personagem/player_s.png')}" width="128" height="192"></div></div></div>
<div class="row">${refBox(r1, R1, 3, 'ref 1 (3x)')}${refBox(r2, R2, 3, 'ref 2 DST (3x)')}<div><div class="cap">novo (3x)</div><div class="ck" style="padding:8px"><img src="${me}" width="384" height="576"></div></div></div>
<div class="row" style="flex-wrap:wrap">${CROPS.map((c) => crop(me, c, 8)).join('')}</div>`;
  await shot(html, resolve(OUT), 1700);
}
await browser.close();
console.log('ok');
