// Esbocos do icone do item de moeda "marco de cinza" (moeda de Cinzalto), 16x16 finais, 3 opcoes.
// Uso: node tools/sketch_sheet/marco_cinza.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/vila/marco_cinza.png + assets/sketches/vila/marco_cinza/opcao_N/currency_marco_cinza.{svg,png} (PNG 2x = 32x32).
// NAO toca em assets/approved nem em data/assets.json. Sem texto na arte.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'vila');
const DIR = join(OUT, 'marco_cinza');

// Paleta base (docs/design/arte.md). Sem cores novas: o metal acinzentado e mistura de pedra fria + nevoa.
const C = { ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', mist: '#c4d0e4' };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const ASH = mix(C.stone, C.mist, 0.38), ASH_L = mix(C.stone, C.mist, 0.7), ASH_D = mix(C.stone, C.plum, 0.4), ASH_DD = mix(C.stone, C.ink, 0.6);
const S = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" style="display:block">${inner}</svg>`;
const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const shadow = `<ellipse cx="8" cy="14.6" rx="5.6" ry="1.1" fill="${C.ink}" opacity="0.35"/>`;

// Opcao 1: moeda redonda de metal acinzentado com muralha gravada (duas torres ameadas e portao).
function coin1() {
  const wall = 'M3.9 5.2h1.2v.8h.9v-.8h1.2v1.9h1.6v-1.2h.9v-.7h.9v.7h.9v1.2h1.6v-1.9h1.2v.8h.9v-.8h1.2' ; // nao usado
  const g = `<circle cx="8" cy="8" r="7.5" fill="${C.ink}"/><circle cx="8" cy="8" r="6.8" fill="${ASH}"/>` +
    `<path d="M8 1.2A6.8 6.8 0 0 0 2.2 11.4" fill="none" stroke="${ASH_L}" stroke-width="0.8" stroke-linecap="round"/>` +
    `<path d="M8 14.8A6.8 6.8 0 0 0 14.8 8" fill="none" stroke="${ASH_D}" stroke-width="0.9" stroke-linecap="round" opacity="0.8"/>` +
    `<circle cx="8" cy="8" r="5.3" fill="${ASH_D}" stroke="${ASH_DD}" stroke-width="0.4"/>` +
    // muralha gravada em relevo claro: torres (ameias) + pano de muro + portao em arco
    P('M4.1 11.6V5.6h.9v.7h.8v-.7h.9v.7h.6v-.7h.0V11.6Z', ASH_L) +
    P('M9.7 11.6V5.6h.9v.7h.8v-.7h.9v.7h.6v-.7h.1V11.6Z', ASH_L) +
    P('M5.9 11.6V7.6h4.2v4Z', ASH) +
    P('M7 11.6V9.6Q8 8.2 9 9.6V11.6Z', C.ink) +
    `<path d="M4.1 11.6H12" stroke="${ASH_DD}" stroke-width="0.5"/>`;
  return S(`<!-- icone 16x16: moeda de metal cinza com muralha -->${g}`);
}

// Opcao 2: moeda gotica com furo central, amarrada num cordao vinho.
function coin2() {
  const cx = 8, cy = 9.2, r = 5.5;
  const cord = `<path d="M6.6 8.4C4.6 5 4.8 1.2 8 1.2S11.4 5 9.4 8.4" fill="none" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<path d="M6.6 8.4C4.6 5 4.8 1.2 8 1.2S11.4 5 9.4 8.4" fill="none" stroke="${C.wine}" stroke-width="1.1" stroke-linecap="round"/>`;
  let ticks = '';
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; ticks += `<path d="M${(cx + Math.cos(a) * 4.2).toFixed(2)} ${(cy + Math.sin(a) * 4.2).toFixed(2)}L${(cx + Math.cos(a) * 4.9).toFixed(2)} ${(cy + Math.sin(a) * 4.9).toFixed(2)}" stroke="${ASH_DD}" stroke-width="0.7" stroke-linecap="round"/>`; }
  const coin = `<circle cx="${cx}" cy="${cy}" r="${r + 0.8}" fill="${C.ink}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${ASH}"/>` +
    `<path d="M${cx} ${cy - r}A${r} ${r} 0 0 0 ${cx - r * 0.75} ${cy + r * 0.66}" fill="none" stroke="${ASH_L}" stroke-width="0.8" stroke-linecap="round"/>` +
    `<path d="M${cx} ${cy + r}A${r} ${r} 0 0 0 ${cx + r} ${cy}" fill="none" stroke="${ASH_D}" stroke-width="0.9" stroke-linecap="round" opacity="0.85"/>` + ticks +
    // furo ogival (arco ponteagudo) com o cordao passando
    P(`M${cx - 1.5} ${cy + 2.2}V${cy - 0.2}Q${cx - 1.5} ${cy - 1.4} ${cx} ${cy - 2.6}Q${cx + 1.5} ${cy - 1.4} ${cx + 1.5} ${cy - 0.2}V${cy + 2.2}Z`, C.ink) +
    P(`M${cx - 0.6} ${cy - 2}H${cx + 0.6}V${cy + 0.6}H${cx - 0.6}Z`, C.wine) +
    // no do cordao com dois lacos
    `<circle cx="8" cy="2.4" r="0.9" fill="${C.wine}" stroke="${C.ink}" stroke-width="0.5"/><circle cx="${cx}" cy="${cy + 3.6}" r="0.5" fill="${C.gold}"/>`.replace(`<circle cx="${cx}" cy="${cy + 3.6}" r="0.5" fill="${C.gold}"/>`, '');
  return S(`<!-- icone 16x16: moeda furada ogival no cordao vinho -->${cord}${coin}`);
}

// Opcao 3: pequeno lingote de cinza prensada com selo de cera vinho.
function ingot3() {
  const top = 'M5 4.2H12L13.6 7.4H3.4Z', front = 'M3.4 7.4H13.6L14.9 12.2H2.1Z';
  let spk = ''; for (const [x, y] of [[6, 5.4], [9.6, 5], [11, 6.4], [7.6, 6.6], [4.8, 6.6]]) spk += `<rect x="${x}" y="${y}" width="0.8" height="0.6" fill="${ASH_D}"/>`;
  const g = shadow +
    `<path d="${top}" fill="${ASH_L}" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<path d="${front}" fill="${ASH}" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<path d="${top}" fill="${ASH_L}"/><path d="${front}" fill="${ASH}"/>` +
    P('M10.6 7.4H13.6L14.9 12.2H11.7Z', ASH_D, 'opacity="0.55"') + spk +
    `<path d="M5.4 4.9H11.6" stroke="${C.mist}" stroke-width="0.6" stroke-linecap="round" opacity="0.8"/><path d="M3.9 8.2H8" stroke="${C.mist}" stroke-width="0.5" stroke-linecap="round" opacity="0.6"/>` +
    // selo: disco vinho com torre ameada em ouro
    `<circle cx="8.4" cy="9.8" r="2.3" fill="${C.ink}"/><circle cx="8.4" cy="9.8" r="1.8" fill="${C.wine}"/>` +
    P('M7.5 11V8.9h.5v.4h.4v-.4h.5v.4h.4v-.4h.5V11Z', C.gold);
  return S(`<!-- icone 16x16: lingote de cinza prensada com selo -->${g}`);
}

const OPTS = [
  { k: 1, svg: coin1(), nome: 'moeda redonda de metal acinzentado com gravura de muralha (duas torres ameadas e portao)' },
  { k: 2, svg: coin2(), nome: 'moeda gótica com furo ogival, amarrada num cordão vinho' },
  { k: 3, svg: ingot3(), nome: 'lingote pequeno de cinza prensada com selo vinho e torre dourada' },
];

async function main() {
  mkdirSync(DIR, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const sc = (svg, k) => svg.replace(/width="16" height="16"/, `width="${16 * k}" height="${16 * k}"`);
  let html = '';
  for (const o of OPTS) {
    const dir = join(DIR, `opcao_${o.k}`); mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'currency_marco_cinza.svg'), o.svg);
    const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 16, height: 16 } });
    await page.setContent(`<html><body style="margin:0;background:transparent">${o.svg}</body></html>`);
    await page.screenshot({ path: join(dir, 'currency_marco_cinza.png'), clip: { x: 0, y: 0, width: 16, height: 16 }, omitBackground: true });
    await page.close();
    const cell = (kk, bg, cap) => `<div class="it"><div class="cap">${o.k} ${cap}</div><div style="background:${bg};width:${16 * kk}px;height:${16 * kk}px">${sc(o.svg, kk)}</div></div>`;
    const slot = (kk) => `<div class="it"><div class="cap">${o.k} slot de inventário ${kk}x</div><div style="background:${C.plum};border:${kk}px solid ${C.ink};padding:${2 * kk}px;width:${16 * kk}px;height:${16 * kk}px;box-sizing:content-box">${sc(o.svg, kk)}</div></div>`;
    html += `<h4>Opção ${o.k}: ${o.nome}</h4><div class="row">${cell(1, '#2f4a3a', '1x musgo')}${cell(1, C.plum, '1x ameixa')}${cell(1, C.ink, '1x tinta')}${cell(4, C.plum, '4x')}${cell(8, '#2f4a3a', '8x')}${slot(3)}</div>`;
  }
  const PAL = [['tinta', C.ink], ['ameixa', C.plum], ['pedra fria', C.stone], ['vinho', C.wine], ['ouro', C.gold], ['névoa', C.mist], ['cinza claro = pedra+névoa 38%', ASH], ['cinza realce = pedra+névoa 70%', ASH_L], ['cinza sombra = pedra+ameixa 40%', ASH_D]];
  const pal = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;
  const css = `body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:760px}h2{color:#14121c;margin:0 0 4px}h4{font:bold 12px sans-serif;margin:12px 0 4px;color:#14121c}.sub{font:12px sans-serif;color:#14121c;margin-bottom:6px}
  .row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}.it{border:2px solid #14121c;padding:6px 6px 4px;background:#6d727d}.cap{font:11px sans-serif;color:#fff;background:#14121c;margin:-6px -6px 4px;padding:1px 5px}
  .pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}`;
  const head = `<h2>Ícone do marco de cinza (moeda de Cinzalto), 3 opções</h2><div class="sub">16x16 finais (PNG 2x = 32x32 em assets/sketches/vila/marco_cinza/opcao_N/). Sem texto na arte. Esboço vetorial reduzido, não é pixel art feita pixel a pixel; sem cores novas além dos cinzas misturados da paleta.</div>${pal}`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 800, height: 700 } });
  await page.setContent(`<html><head><style>${css}</style></head><body><div class="sheet" id="sheet">${head}${html}</div></body></html>`);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'marco_cinza.png') });
  await browser.close();
  console.log('ok', join(OUT, 'marco_cinza.png'));
}
await main();
