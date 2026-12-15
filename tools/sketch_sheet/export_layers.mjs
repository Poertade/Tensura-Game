// Exporta as camadas FINAIS de personalizacao como PNG transparente 128x192 (2x, ancora (64,184) px). Sem dependencias novas.
// Uso: node tools/sketch_sheet/export_layers.mjs [--estilos <png>]   (precisa de `playwright` resolvivel via require)
// Reusa personalizacao.mjs (formas das camadas). Camadas tingiveis saem em tons neutros (branco + cinza), contorno fixo;
// o jogo tinge por multiplicacao (PixiJS sprite.tint). Camadas de cor fixa saem coloridas.
// Saida: assets/approved/personagem/camadas/<camada>_<s|e|n|w>.png e assets/sketches/personalizacao/verificacao.png
// --estilos <png>: folha extra (6 estilos x cabelo mais claro e mais escuro x 4 direcoes), so para conferencia.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { single, STYLES, HAIR_COLORS, SKINS } from './personalizacao.mjs';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'approved', 'personagem', 'camadas');
const SHEET = join(ROOT, 'assets', 'sketches', 'personalizacao', 'verificacao.png');
const DIRS = ['s', 'e', 'n', 'w'];
const hairC = (name) => HAIR_COLORS.find(([n]) => n.startsWith(name))[1];
const skinC = (race, name) => SKINS[race].find(([n]) => n.startsWith(name))[1];

// [nome do arquivo, id da camada no gerador, estilo usado para desenhar]
const jobs = [
  ['outfit_back', 'roupa_tras', 'short'], ['outfit', 'roupa', 'short'], ['skin', 'pele', 'short'],
  ['gloss', 'brilho', 'short'], ['eyes', 'olhos', 'short'], ['ears_goblin', 'orelhas', 'short'],
  ...STYLES.flatMap((s) => [[`hair_${s.id}_back`, 'cabelo_tras', s.id], [`hair_${s.id}_front`, 'cabelo_frente', s.id]]),
];

const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 64, height: 96 } });
mkdirSync(OUT, { recursive: true });
let count = 0;
for (const [name, layer, style] of jobs) {
  for (const d of DIRS) {
    const svg = single(d.toUpperCase(), style, { skin: '#ffffff', hairColor: '#ffffff', only: [layer], ears: true, gel: true, neutral: true });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    const buf = await page.screenshot({ clip: { x: 0, y: 0, width: 64, height: 96 }, omitBackground: true });
    writeFileSync(join(OUT, `${name}_${d}.png`), buf);
    count++;
  }
}
console.log('ok', count, 'PNG em', OUT);

// ---- remontagem: ordem z do jogo, tint por multiplicacao RGB (igual a sprite.tint), pele com alpha (slime)
const ORDER = ['outfit_back', 'hair_back', 'ears', 'outfit', 'skin', 'gloss', 'eyes', 'hair_front'];
const combo = (label, race, skin, style, hair) => ({ label, race, skin, style, hair });
const COMBOS = [
  combo('humano porcelana / comprido / névoa', 'human', skinC('humano', 'porcelana'), 'long', hairC('névoa')),
  combo('humano ébano / trança / preto azulado', 'human', skinC('humano', 'ébano'), 'braid', hairC('preto')),
  combo('goblin musgo / coque / ruivo', 'goblin', skinC('goblin', 'musgo'), 'bun', hairC('ruivo')),
  combo('goblin pântano / chiquinhas / castanho', 'goblin', skinC('goblin', 'pântano'), 'pigtails', hairC('castanho')),
  combo('slime gelatina / rabo / rosa pálido', 'slime', skinC('slime', 'gelatina'), 'ponytail', hairC('rosa')),
  combo('slime profundo / curto / loiro', 'slime', skinC('slime', 'profundo'), 'short', hairC('loiro')),
];
const extra = process.argv.indexOf('--estilos');
const EXTRA = STYLES.flatMap((s) => [
  combo(`${s.nome} / névoa`, 'human', skinC('humano', 'pálida'), s.id, hairC('névoa')),
  combo(`${s.nome} / preto azulado`, 'goblin', skinC('goblin', 'musgo escuro'), s.id, hairC('preto')),
]);

async function sheet(combos, cols, outPath, k) {
  const files = new Map();
  const need = (n) => { if (!files.has(n)) files.set(n, `data:image/png;base64,${require('node:fs').readFileSync(join(OUT, n)).toString('base64')}`); return files.get(n); };
  const spec = combos.map((c) => ({
    ...c,
    layers: ORDER.map((z) => {
      const base = z === 'hair_back' ? `hair_${c.style}_back` : z === 'hair_front' ? `hair_${c.style}_front` : z === 'ears' ? 'ears_goblin' : z;
      if (z === 'ears' && c.race !== 'goblin') return null;
      if (z === 'gloss' && c.race !== 'slime') return null;
      const tint = z === 'skin' || z === 'ears' ? c.skin : z.startsWith('hair') ? c.hair : null;
      return { tint, alpha: z === 'skin' && c.race === 'slime' ? 0.82 : 1, files: DIRS.map((d) => need(`${base}_${d}.png`)) };
    }).filter(Boolean),
  }));
  const rowsN = Math.ceil(combos.length / cols);
  const W = 128 * k, H = 192 * k, LAB = 16;
  const p = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: cols * W, height: rowsN * (4 * H + LAB) } });
  await p.setContent('<html><body style="margin:0"><canvas id="c"></canvas></body></html>');
  const url = await p.evaluate(async ({ spec, cols, rowsN, W, H, LAB }) => {
    const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
    const cv = document.getElementById('c'); cv.width = cols * W; cv.height = rowsN * (4 * H + LAB);
    const g = cv.getContext('2d'); g.fillStyle = '#8a8f99'; g.fillRect(0, 0, cv.width, cv.height);
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const tmp = document.createElement('canvas'); tmp.width = 128; tmp.height = 192;
    const t = tmp.getContext('2d', { willReadFrequently: true });
    for (let ci = 0; ci < spec.length; ci++) {
      const ox = (ci % cols) * W, oy = Math.floor(ci / cols) * (4 * H + LAB);
      g.fillStyle = '#14121c'; g.font = '12px sans-serif'; g.fillText(`${ci + 1}. ${spec[ci].label}`, ox + 4, oy + 12);
      for (let d = 0; d < 4; d++) {
        for (const L of spec[ci].layers) {
          const img = await load(L.files[d]);
          t.clearRect(0, 0, 128, 192); t.drawImage(img, 0, 0);
          if (L.tint) { const m = hex(L.tint), id = t.getImageData(0, 0, 128, 192), a = id.data; for (let i = 0; i < a.length; i += 4) { a[i] *= m[0]; a[i + 1] *= m[1]; a[i + 2] *= m[2]; } t.putImageData(id, 0, 0); }
          g.globalAlpha = L.alpha; g.drawImage(tmp, ox, oy + LAB + d * H, W, H); g.globalAlpha = 1;
        }
      }
    }
    return cv.toDataURL('image/png');
  }, { spec, cols, rowsN, W, H, LAB });
  writeFileSync(outPath, Buffer.from(url.split(',')[1], 'base64'));
  console.log('ok', outPath);
}
await sheet(COMBOS, 6, SHEET, 1.25);
if (extra > 0) await sheet(EXTRA, 6, resolve(process.argv[extra + 1]), 1);
await browser.close();
