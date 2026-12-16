// Esbocos dos icones das 4 essencias de chefe (Fase 16, skills dos chefes): 32x32 logicos (PNG 2x = 64x64), fundo transparente, sem moldura. 2 opcoes de familia.
// Uso: node tools/sketch_sheet/essencias.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/vila/essencias.png + essencias/opcao_N_<chefe>.{svg,png}. NAO toca em assets/approved nem data/assets.json.
// Opcao 1: orbe de cristal flutuante com simbolo. Opcao 2: frasco de vidro com liquido, rolha e simbolo. Vetor reduzido, nao pixel art a mao.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'vila');
const DIR = join(OUT, 'essencias');
const APP = join(ROOT, 'assets', 'approved', 'vila', 'icones');

const C = { ink: '#14121c', plum: '#2a2238', mossD: '#2f4a3a', stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', mist: '#c4d0e4', woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22', iron: '#4a4e5e' };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const tone = (c, t = 0.7) => mix(c, C.ink, t);
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const ell = (cx, cy, rx, ry, a, rot = 0) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${rot ? `transform="rotate(${f1(rot)} ${f1(cx)} ${f1(cy)})"` : ''} ${a}/>`;
const S = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" style="display:block">${inner}</svg>`;
let uid = 0;
function shp(d, fill, bb, o = {}) { // cel-shading como nos icones aprovados (luz alto-esquerda, faixa de sombra a direita)
  const id = `k${++uid}`, [x0, y0, x1, y1] = bb, w = x1 - x0, line = o.line ?? tone(fill), lw = o.lw ?? 1;
  return `<path d="${d}" fill="${fill}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">` +
    `<path d="M${f1(x0 + w * 0.6)} ${y0 - 2}L${x1 + 2} ${y0 - 2}L${x1 + 2} ${y1 + 2}L${f1(x0 + w * 0.42)} ${y1 + 2}Z" fill="${o.sh ?? dark(fill)}" opacity="${o.shOp ?? 0.6}"/>` +
    `<path d="M${x0 - 2} ${y0 - 2}L${f1(x0 + w * 0.3)} ${y0 - 2}L${f1(x0 + w * 0.14)} ${y1 + 2}L${x0 - 2} ${y1 + 2}Z" fill="${lite(fill, 0.5)}" opacity="${o.hlOp ?? 0.3}"/>${o.extra ?? ''}</g>` +
    (lw > 0 ? `<path d="${d}" fill="none" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>` : '');
}
const spark = (x, y, r, col = '#fff', op = 0.95) => `<path d="M${x} ${f1(y - r)}Q${x} ${y} ${f1(x + r)} ${y}Q${x} ${y} ${x} ${f1(y + r)}Q${x} ${y} ${f1(x - r)} ${y}Q${x} ${y} ${x} ${f1(y - r)}Z" fill="${col}" opacity="${op}"/>`;

// Chefes: cor da essencia (pedida) + simbolo desenhado em torno de (0,0), ~9 px de largura
const BOSSES = [
  { id: 'goblin_king', nome: 'Rei Goblin', col: '#d4a93a', sym: 'crown' },
  { id: 'plateau_ogre', nome: 'Ogro do Planalto', col: '#c0562e', sym: 'horn' },
  { id: 'bog_queen', nome: 'Rainha do Brejo', col: '#5fbf8a', sym: 'drop' },
  { id: 'ancient_golem', nome: 'Golem Ancestral', col: '#6a8ad8', sym: 'rune' },
];
// simbolo: preenchido claro com contorno fino (a runa e traco brilhante)
function symbol(kind, x, y, fill, line, sc = 1) {
  const T = (inner) => `<g transform="translate(${x} ${y}) scale(${sc})">${inner}</g>`;
  const fl = (d) => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${f1(0.9 / sc)}" stroke-linejoin="round"/>`;
  if (kind === 'crown') return T(fl('M-4.4 3.4L-4.8 -2.6L-2.4 0L0 -4.6L2.4 0L4.8 -2.6L4.4 3.4Z') + `<path d="M-3.4 1.4L3.4 1.4" stroke="${line}" stroke-width="${f1(0.6 / sc)}" opacity="0.6"/>`);
  if (kind === 'horn') return T(fl('M-3.6 4.4Q-5 -1.6 0 -4Q2.6 -5 4.6 -4.2Q1.6 -2.6 1.2 0.2Q1 2.6 2.2 4.4Z') + `<path d="M-2.6 1.8Q-0.6 1 0.4 1.6" stroke="${line}" stroke-width="${f1(0.55 / sc)}" fill="none" opacity="0.6"/>`);
  if (kind === 'drop') return T(fl('M0 -5Q4.4 -0.4 4.1 2Q3.8 4.8 0 4.8Q-3.8 4.8 -4.1 2Q-4.4 -0.4 0 -5Z') + `<ellipse cx="-1.3" cy="1.4" rx="0.9" ry="1.5" fill="#fff" opacity="0.8" transform="rotate(20 -1.3 1.4)"/>`);
  return T(`<path d="M0 -5.2L-3.8 0L0 5.2L3.8 0Z" fill="none" stroke="${line}" stroke-width="${f1(2.3 / sc)}" stroke-linejoin="round"/><path d="M0 -5.2L-3.8 0L0 5.2L3.8 0Z" fill="none" stroke="${fill}" stroke-width="${f1(1 / sc)}" stroke-linejoin="round"/><path d="M0 -2.6L0 2.8M-2.4 -0.8L2.4 -0.8" stroke="${line}" stroke-width="${f1(2.2 / sc)}" stroke-linecap="round"/><path d="M0 -2.6L0 2.8M-2.4 -0.8L2.4 -0.8" stroke="${fill}" stroke-width="${f1(0.9 / sc)}" stroke-linecap="round"/>`);
}

// ---------- Opcao 1: orbe de cristal flutuante ----------
function orb(b) {
  const col = b.col, g = [];
  g.push(ell(16, 14.4, 13.4, 12.4, `fill="${col}" opacity="0.14"`));
  g.push(ell(16, 29, 7.4, 1.7, `fill="#000" opacity="0.3"`), ell(16, 29, 4.2, 1, `fill="${col}" opacity="0.25"`));
  // estilhacos de cristal orbitando
  const shard = (x, y, s, r) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x} ${y - s * 1.5}L${f1(x + s * 0.8)} ${y}L${x} ${f1(y + s * 1.5)}L${f1(x - s * 0.8)} ${y}Z" fill="${lite(col, 0.2)}" stroke="${tone(col, 0.7)}" stroke-width="0.7" stroke-linejoin="round"/><path d="M${x} ${f1(y - s * 1.5)}L${f1(x + s * 0.8)} ${y}L${x} ${y}Z" fill="${lite(col, 0.6)}" opacity="0.8"/></g>`;
  g.push(shard(4.4, 22.6, 1.5, 20), shard(27.6, 8.2, 1.3, -15));
  const d = 'M16 4.2A10.2 10.2 0 1 1 15.9 4.2Z';
  g.push(shp(d, mix(col, C.ink, 0.3), [5.8, 4, 26.2, 24.6], { lw: 1.4, line: tone(col, 0.78), hlOp: 0.22, shOp: 0.55, sh: mix(col, C.ink, 0.65) }));
  // nucleo escuro com a cor viva + simbolo
  g.push(ell(16, 14.6, 7.2, 7.2, `fill="${mix(col, C.ink, 0.62)}" stroke="${C.ink}" stroke-width="1"`), ell(16, 14.6, 6.4, 6.4, `fill="${col}" opacity="0.28"`));
  g.push(ell(16, 14.6, 5.2, 5.2, `fill="${col}" opacity="0.2"`));
  g.push(symbol(b.sym, 16, 14.8, lite(col, 0.5), tone(col, 0.82), 1));
  // aro fino de ouro velho em arco (leitura de "essencia" preciosa)
  g.push(`<path d="M7.8 21.4A10.2 10.2 0 0 0 24.2 21.4" fill="none" stroke="${lite(col, 0.45)}" stroke-width="0.7" opacity="0.7" stroke-linecap="round"/>`);
  g.push(ell(11.8, 8.8, 3.1, 1.8, `fill="#fff" opacity="0.8"`, -38), ell(21.2, 20.6, 1, 0.7, `fill="${C.mist}" opacity="0.7"`), spark(22, 8.6, 1.6, '#fff', 0.85));
  return S(`<!-- essencia (${b.id}) opcao 1: orbe de cristal, 32x32, sem moldura -->${g.join('')}`);
}

// ---------- Opcao 2: frasco de vidro com liquido e rolha ----------
function flask(b) {
  const col = b.col, g = [];
  const glass = 'M12.8 8.2L12.8 11.6Q6.6 13.4 6.6 19.6A9.4 9 0 0 0 25.4 19.6Q25.4 13.4 19.2 11.6L19.2 8.2Z';
  g.push(ell(16, 19, 12.6, 11, `fill="${col}" opacity="0.13"`));
  g.push(ell(16, 29.4, 9, 1.8, `fill="#000" opacity="0.32"`));
  // vidro (fundo translucido)
  g.push(`<path d="${glass}" fill="${C.mist}" opacity="0.22"/>`);
  // liquido recortado pelo vidro
  const id = `lq${++uid}`;
  g.push(`<clipPath id="${id}"><path d="${glass}"/></clipPath><g clip-path="url(#${id})"><path d="M4 16.4Q8 15 12 16.2Q16 17.6 20 16.2Q24 15 28 16.4L28 31L4 31Z" fill="${col}"/>` +
    `<path d="M17.4 14L28 14L28 31L14 31Z" fill="${dark(col, 0.5)}" opacity="0.55"/><path d="M4 16.4Q8 15 12 16.2Q16 17.6 20 16.2Q24 15 28 16.4" fill="none" stroke="${lite(col, 0.6)}" stroke-width="0.9" opacity="0.9"/>` +
    `<path d="M8 22L8.8 27" stroke="${lite(col, 0.55)}" stroke-width="1.1" stroke-linecap="round" opacity="0.5"/></g>`);
  // simbolo flutuando no liquido
  g.push(symbol(b.sym, 16, 21.6, lite(col, 0.62), tone(col, 0.82), 0.92));
  // bolhas
  g.push(ell(21.6, 18.4, 0.7, 0.7, `fill="${C.mist}" opacity="0.7"`), ell(10.8, 24.6, 0.55, 0.55, `fill="${C.mist}" opacity="0.6"`));
  // contorno do vidro, borda e brilho
  g.push(`<path d="${glass}" fill="none" stroke="${C.ink}" stroke-width="1.4" stroke-linejoin="round"/>`);
  g.push(`<path d="M9.2 17Q8.8 21 10.8 24.4" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.7"/><path d="M13.9 9L13.9 11" stroke="#fff" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>`);
  // faixa/lacre na boca e rolha de madeira
  g.push(shp('M11.8 7.4L20.2 7.4L20.2 9.4L11.8 9.4Z', C.gold, [11, 7, 21, 10], { lw: 1, hlOp: 0.45 }));
  g.push(shp('M12.8 2.4L19.2 2.4L19.8 7.6L12.2 7.6Z', C.woodM, [12, 2, 20, 8], { lw: 1.2, line: C.ink, hlOp: 0.3, extra: `<path d="M14.4 3.6L14.8 6.8M17.4 3.4L17.6 6" stroke="${C.woodD}" stroke-width="0.7" opacity="0.7"/>` }));
  g.push(`<path d="M11.8 9.4L20.2 9.4" stroke="${col}" stroke-width="0.9" opacity="0.9"/>`, spark(23, 12.4, 1.5, '#fff', 0.85));
  return S(`<!-- essencia (${b.id}) opcao 2: frasco de vidro com liquido e rolha, 32x32, sem moldura -->${g.join('')}`);
}

const OPTS = [
  { k: 1, fn: orb, nome: 'orbe de cristal flutuante com símbolo (núcleo escuro, halo, estilhaços)' },
  { k: 2, fn: flask, nome: 'frasco de vidro com líquido, símbolo flutuando, lacre de ouro e rolha' },
];
const b64 = (p) => readFileSync(p).toString('base64');
const scaleSvg = (svg, k) => svg.replace('width="32" height="32"', `width="${32 * k}" height="${32 * k}"`);

async function main() {
  mkdirSync(DIR, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const png = async (svg, path) => {
    const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 32, height: 32 } });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.screenshot({ path, clip: { x: 0, y: 0, width: 32, height: 32 }, omitBackground: true });
    await page.close();
  };
  for (const o of OPTS) for (const b of BOSSES) { const svg = o.fn(b); o.svgs = o.svgs ?? {}; o.svgs[b.id] = svg; writeFileSync(join(DIR, `opcao_${o.k}_${b.id}.svg`), svg); await png(svg, join(DIR, `opcao_${o.k}_${b.id}.png`)); }
  const REF = ['goblin_crown', 'ogre_horn', 'queen_pearl', 'ancient_core'].map((n) => `data:image/png;base64,${b64(join(APP, `icon_${n}.png`))}`);
  const refImg = (i, k) => `<img src="${REF[i]}" style="width:${32 * k}px;height:${32 * k}px;display:block">`;
  const slot = (inner, k, bg) => `<div style="background:${bg};width:${32 * k + 8}px;height:${32 * k + 8}px;display:flex;align-items:center;justify-content:center;border:1px solid #14121c">${inner}</div>`;
  const css = `body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:1230px}h2{color:#14121c;margin:0 0 4px}h3{font:bold 14px sans-serif;color:#fff;margin:14px 0 6px;background:#14121c;padding:3px 8px}.sub{font:12px sans-serif;color:#14121c;margin-bottom:8px}
  .row{display:flex;gap:10px;align-items:flex-end;margin-bottom:8px}.cap{font:11px sans-serif;color:#fff;background:#14121c;padding:1px 5px;margin-bottom:2px}.cell{display:flex;flex-direction:column}.lb{font:bold 11px sans-serif;color:#14121c;align-self:center;margin:0 6px}
  .pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}.two{display:block}`;
  const big = OPTS.map((o) => `<div><h3>Opção ${o.k}: ${o.nome}</h3><div class="row">${BOSSES.map((b, i) => `<div class="cell"><div class="cap">${o.k}.${i + 1} ${b.nome}</div>${slot(scaleSvg(o.svgs[b.id], 5), 5, '#1a1722')}</div>`).join('')}</div></div>`).join('');
  const refRow = `<h3>Conferência de escala: ícones aprovados (coroa, chifre, pérola, núcleo) em cima, essências embaixo, mesma escala</h3>` +
    [[4, '#1a1722'], [2, '#1a1722'], [2, '#3d4a6b'], [2, '#c4d0e4'], [1, '#1a1722']].map(([k, bg]) => `<div class="row"><span class="lb" style="width:60px">${k}x aprov.</span>${REF.map((_, i) => slot(refImg(i, k), k, bg)).join('')}<span class="lb">op.1</span>${BOSSES.map((b) => slot(scaleSvg(OPTS[0].svgs[b.id], k), k, bg)).join('')}</div><div class="row"><span class="lb" style="width:60px">${k}x op.2</span>${BOSSES.map((b) => slot(scaleSvg(OPTS[1].svgs[b.id], k), k, bg)).join('')}</div>`).join('');
  const PAL = [['tinta', C.ink], ['ameixa', C.plum], ['névoa', C.mist], ['ouro velho', C.gold], ['madeira da rolha #5a4632', C.woodM], ['Rei Goblin #d4a93a', '#d4a93a'], ['Ogro #c0562e', '#c0562e'], ['Rainha do Brejo #5fbf8a', '#5fbf8a'], ['Golem #6a8ad8', '#6a8ad8']];
  const pal = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1270, height: 900 } });
  await page.setContent(`<html><head><style>${css}</style></head><body><div class="sheet" id="sheet"><h2>Essências de chefe (skills dos chefes), 2 opções de família</h2><div class="sub">32x32 lógicos (PNG 2x = 64x64 em assets/sketches/vila/essencias/opcao_N_&lt;chefe&gt;.png), sem moldura, fundo transparente, luz alto-esquerda, cel-shading 2 tons. Família: mesmo formato-base, cor e símbolo por chefe (coroa/espinho, chifre, gota, runa). As 4 cores dos chefes são novas, fora da paleta base. Esboço vetorial reduzido, não pixel art à mão. Nada aprovado nem registrado.</div>${pal}<div class="two">${big}</div>${refRow}</div></body></html>`);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'essencias.png') });
  await browser.close();
  console.log('ok', join(OUT, 'essencias.png'));
}
await main();
