// Retratos de dialogo (busto, plano medio) no estilo "recorte de papel": mesmos personagens aprovados, recortados e ampliados.
// Uso: node tools/sketch_sheet/retratos_papel.mjs   (precisa de `playwright` resolvivel via require)
// Saida (somente esbocos): assets/sketches/retratos_papel/<id>.png|.svg (192x192, fundo transparente, sem moldura) e assets/sketches/retratos_papel.png
// Reaproveita os construtores de npcs_papel.mjs e goblins_papel.mjs (identidade identica: cabelo, roupa, cores) e o estilo de papel_lib.mjs.
// O busto e um recorte quadrado do desenho de corpo inteiro, ampliado em S = 96 / lado; o contorno e compensado por S (mesma espessura em px dos goblins).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { f, renderParts, filters, STYLES } from './papel_lib.mjs';
import { setStyle, selaA, selaB, odoA, odoB, miraA, miraB } from './npcs_papel.mjs';
import { cfg, elder } from './goblins_papel.mjs';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'retratos_papel');
const LOG = 96; // lado logico do retrato (192 px a 2x)
const EYE = 0.92; // olhos ainda pequenos, um pouco mais expressivos que no corpo inteiro (0,78)

// estilo por escala: espessura final em px igual a dos goblins/criaturas (outW 1,85/S, inW 0,72/S, ringF 'ff')
const style = (S) => {
  const b = STYLES[1];
  return { ...b, ringF: 'ff', eyeScale: EYE, lidW: 1.9 / S, outW: 1.85 / S, inW: 0.72 / S, dx: b.dx / S, dy: b.dy / S, fo: { ...b.fo, freq: b.fo.freq * S, scale: (b.fo.scale / S) * 0.8 }, ff: { ...b.ff, freq: b.ff.freq * S, scale: (b.ff.scale / S) * 0.8 } };
};

// crop = [x0, y0, lado] no quadro de projeto (64 de largura, rosto centrado em x 32); drop = partes iniciais a omitir (adereco que nao cabe no busto)
const PORTRAITS = [
  { id: 'portrait_innkeeper', nome: 'Sela', old: 'mundo/portrait_innkeeper.png', crop: [14, 0.5, 36], build: selaA },
  { id: 'portrait_innkeeper_b', nome: 'Sela (b)', old: 'mundo/portrait_innkeeper_b.png', crop: [14, 0.5, 36], build: selaB },
  { id: 'portrait_merchant', nome: 'Odo', old: 'mundo/portrait_merchant.png', crop: [13.5, -1, 37], build: odoA },
  { id: 'portrait_merchant_b', nome: 'Odo (b)', old: 'mundo/portrait_merchant_b.png', crop: [14, 2, 36], build: odoB },
  { id: 'portrait_traveler', nome: 'Mira', old: 'npcs/portrait_traveler.png', crop: [13, -1, 38], build: miraA },
  { id: 'portrait_traveler_b', nome: 'Mira (b)', old: 'npcs/portrait_traveler_b.png', crop: [14, -0.5, 36], build: miraB },
  { id: 'portrait_goblin_elder', nome: 'Ancião goblin', old: null, crop: [10.5, 2, 43], goblin: true, drop: 4 },
];

function build(p) {
  const S = LOG / p.crop[2];
  const ST = style(S);
  let parts;
  if (p.goblin) { cfg.S = S; const r = elder(); parts = r.parts.slice(p.drop ?? 0); cfg.S = null; return { ST: r.ST, parts, S }; }
  setStyle(ST);
  parts = p.build();
  return { ST, parts: parts.slice(p.drop ?? 0), S };
}

mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const browser = await chromium.launch();
const b64 = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const IMG = {};
for (const p of PORTRAITS) {
  const { ST, parts, S } = build(p);
  const r = renderParts(parts, ST);
  const [x0, y0] = p.crop;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LOG} ${LOG}" width="${LOG}" height="${LOG}"><defs>${filters(ST)}</defs><g transform="scale(${f(S)}) translate(${-x0} ${-y0})">${r.ring + r.fills}</g></svg>`;
  writeFileSync(join(OUT, `${p.id}.svg`), svg);
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: LOG, height: LOG } });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: LOG, height: LOG }, omitBackground: true });
  await page.close();
  writeFileSync(join(OUT, `${p.id}.png`), buf);
  IMG[p.id] = b64(buf);
}

// folha: 7 retratos lado a lado (fundo cinza liso, sem moldura) e, embaixo, cada novo ao lado do atual (quando existe), na moldura de teste
const read = (rel) => b64(readFileSync(join(ROOT, 'assets', 'approved', rel)));
const cell = 200;
const row1 = PORTRAITS.map((p, i) => `<div style="position:absolute;left:${i * cell}px;top:0;width:${cell}px;text-align:center"><img src="${IMG[p.id]}" width="192" height="192" style="background:#8d919b"><div class="cap">${p.nome} — 192x192</div></div>`).join('');
const frame = (src, label, bg) => `<div style="display:inline-block;margin:0 8px;text-align:center"><div style="width:192px;height:192px;border:4px solid #3d3626;border-radius:6px;box-sizing:border-box;background:${bg};position:relative;overflow:hidden"><img src="${src}" width="184" height="184" style="position:absolute;left:0;top:0"></div><div class="cap" style="color:#e6e2da">${label}</div></div>`;
const elderRef = read('inimigos/goblin_elder.png');
const row2 = PORTRAITS.map((p) => {
  const bg = '#26402f';
  if (p.old) return `<div style="display:inline-block;vertical-align:top;margin:6px 6px;padding:4px;background:#2f3440">${frame(read(p.old), 'atual', bg)}${frame(IMG[p.id], 'novo (na moldura de teste)', bg)}</div>`;
  return `<div style="display:inline-block;vertical-align:top;margin:6px 6px;padding:4px;background:#2f3440">${frame(elderRef, 'goblin_elder (corpo, sem retrato atual)', bg)}${frame(IMG[p.id], 'novo (na moldura de teste)', bg)}</div>`;
}).join('');
const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div id="root" style="padding:12px;width:${cell * 7}px">
<div class="cap" style="font-size:13px;margin-bottom:6px">Retratos de diálogo em recorte de papel (esboço, nada em assets/approved). Em cima: PNGs finais transparentes. Embaixo: cada novo ao lado do atual, numa moldura de teste (a moldura real é do jogo).</div>
<div style="position:relative;height:${192 + 26}px">${row1}</div>
<div style="margin-top:8px;background:#3a3f4a;padding:6px;line-height:0">${row2}</div>
<style>.cap{font:12px sans-serif;color:#14121c;margin-top:2px;line-height:1.3}</style></div></body></html>`;
const sheet = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: cell * 7 + 40, height: 1200 } });
await sheet.setContent(html);
await sheet.locator('#root').screenshot({ path: join(ROOT, 'assets', 'sketches', 'retratos_papel.png') });
writeFileSync(join(OUT, 'README.md'), `# Retratos de diálogo em recorte de papel (esboço, não aprovado)
- 7 PNGs de 192×192 px (lógico 96×96), busto/plano médio, fundo transparente e sem moldura (o jogo desenha a moldura): portrait_innkeeper(_b), portrait_merchant(_b), portrait_traveler(_b), portrait_goblin_elder (este é novo, não há retrato atual). Os .svg são a fonte vetorial. Folha: ../retratos_papel.png.
- Identidade idêntica à dos corpos já aprovados: cada retrato é um recorte ampliado do mesmo desenho (mesmos construtores de npcs_papel.mjs / goblins_papel.mjs), com contorno fino compensado pela escala (outW 1,85/S, inW 0,72/S, ringF 'ff'), cores chapadas e 1 faixa de sombra cel.
- Expressão neutra-amistosa única (a boca é o traço do corpo inteiro); olhos pequenos (escala 0,92 contra 0,78 no corpo).
- Gerado por tools/sketch_sheet/retratos_papel.mjs. Limites: uma expressão só, sem variações; o corte inferior é reto (ombros saem do quadro); adereços grandes (caneca, caixotes, mochila) aparecem parcialmente.
`);
await browser.close();
console.log('ok');
