// Esbocos do TILE: mistura das opcoes 1 (pintado, sem contorno) e 2 (bloco com contorno e laterais).
// Uso: node tools/sketch_sheet/tile_mistura.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/tile_mistura/{opcao_1..3.svg, folha.png}
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'tile_mistura');

// Paleta (ver docs/design/arte.md). Terra das laterais da grama fica fora da paleta base (registrada aqui).
const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossL: '#5f7f4b',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', mist: '#c4d0e4',
  bladeL: '#7a9a5a', earthL: '#3a2f2a', earthR: '#2a2222', stoneSideR: '#2a2a3a',
};

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const ell = (cx, cy, rx, ry, a) => `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" ${a}/>`;
const f1 = (n) => n.toFixed(1);

// Tres variacoes da mistura. Todas: topo pintado (manchas, sem contorno interno forte) + bloco com laterais (+10 px).
export const STYLES = [
  { name: 'A. Pintado com bloco leve: contorno so nas laterais e no pe do bloco, topo sem linha, brilho na borda de luz',
    depth: 10, topLine: 0.0, sideSw: 1.1, outline: 'ink', blade: 'curve', lip: false, stoneDetail: 'cracks' },
  { name: 'B. Pintado com bloco marcado: contorno de tinta completo, borda de grama caindo sobre a lateral, lajes na pedra',
    depth: 10, topLine: 1.2, sideSw: 1.3, outline: 'ink', blade: 'leaf', lip: true, stoneDetail: 'slabs' },
  { name: 'C. Pintado com contorno tonal: linha na cor escura do proprio material (suave), flores e tufos curtos',
    depth: 10, topLine: 0.9, sideSw: 1.0, outline: 'tonal', blade: 'dash', lip: false, stoneDetail: 'joints' },
];

// vizinhos -> arestas do losango (coordenadas relativas ao topo-esquerdo do quadro 64x32)
const EDGES = {
  ne: [[32, 0], [64, 16]], nw: [[0, 16], [32, 0]], sw: [[0, 16], [32, 32]], se: [[32, 32], [64, 16]],
};

function tuft(R, x, y, h, style, o = {}) {
  const cols = o.cols ?? [C.mossL, C.bladeL, C.mossD];
  const out = [];
  if (style.blade === 'curve') {
    out.push(ell(x, y + 0.6, 3, 1, `fill="${C.ink}" opacity="0.28"`));
    const n = 3 + (R() > 0.5 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const dx = (k - (n - 1) / 2) * 1.7, bend = (k - (n - 1) / 2) * 1.6 + (R() - 0.5) * 2, hh = h * (0.75 + R() * 0.4);
      out.push(`<path d="M${f1(x + dx)} ${f1(y)}Q${f1(x + dx + bend * 0.2)} ${f1(y - hh * 0.6)} ${f1(x + dx + bend)} ${f1(y - hh)}" stroke="${cols[k % 2]}" stroke-width="1.1" stroke-linecap="round" fill="none"/>`);
    }
  } else if (style.blade === 'leaf') {
    // laminas curvas preenchidas, base larga e ponta curva (leque), sem triangulo
    const n = 3;
    for (let k = 0; k < n; k++) {
      const s = k - 1, hh = h * (k === 1 ? 1.05 : 0.8), tx = x + s * 3.2 + s * 0.8, ty = y - hh;
      const w = 1.5;
      out.push(`<path d="M${f1(x + s * 1.2 - w)} ${f1(y)}Q${f1(x + s * 1.5 - w - 0.5)} ${f1(y - hh * 0.55)} ${f1(tx)} ${f1(ty)}Q${f1(x + s * 2 + w)} ${f1(y - hh * 0.5)} ${f1(x + s * 1.2 + w)} ${f1(y)}Z" fill="${k === 2 ? cols[2] : cols[k % 2]}" stroke="${C.ink}" stroke-width="0.5" stroke-linejoin="round" opacity="0.95"/>`);
    }
  } else {
    // tracos curtos e retos, ao estilo pontilhado
    out.push(ell(x, y + 0.4, 2.2, 0.8, `fill="${C.ink}" opacity="0.22"`));
    const n = 3;
    for (let k = 0; k < n; k++) {
      const dx = (k - 1) * 1.8 + (R() - 0.5), hh = h * (0.6 + R() * 0.5);
      out.push(`<path d="M${f1(x + dx)} ${f1(y)}l${f1((k - 1) * 0.6)} ${f1(-hh)}" stroke="${cols[(k + 1) % 2]}" stroke-width="1.3" stroke-linecap="round"/>`);
    }
  }
  return out.join('');
}

function pebble(R, x, y, style) {
  const rx = 1.6 + R() * 1.4, ry = rx * 0.6;
  const sw = style.outline === 'ink' ? `stroke="${C.ink}" stroke-width="0.6"` : '';
  return ell(x, y, rx, ry, `fill="${C.stone}" ${sw}`) + ell(x - rx * 0.3, y - ry * 0.35, rx * 0.4, ry * 0.3, `fill="${C.mist}" opacity="0.6"`);
}

// Um tile (topo em ox,oy). nb = tipos dos vizinhos {ne,nw,sw,se} ('grass'|'stone'|undefined)
export function tile(style, kind, variant, ox, oy, nb = {}) {
  const R = rng(2000 + variant * 91 + (kind === 'stone' ? 700 : 0) + style.name.charCodeAt(0));
  const d = style.depth;
  const grass = kind === 'grass';
  const id = nid('t');
  const g = [];
  const top = `M${ox + 32} ${oy}L${ox + 64} ${oy + 16}L${ox + 32} ${oy + 32}L${ox} ${oy + 16}Z`;
  const tonal = grass ? '#1d2c24' : '#1c1a2a';
  const lineCol = style.outline === 'ink' ? C.ink : tonal;
  const sideL = grass ? C.earthL : C.plum, sideR = grass ? C.earthR : C.stoneSideR;

  // laterais
  const left = `M${ox} ${oy + 16}L${ox + 32} ${oy + 32}L${ox + 32} ${oy + 32 + d}L${ox} ${oy + 16 + d}Z`;
  const right = `M${ox + 64} ${oy + 16}L${ox + 32} ${oy + 32}L${ox + 32} ${oy + 32 + d}L${ox + 64} ${oy + 16 + d}Z`;
  g.push(`<path d="${left}" fill="${sideL}"/><path d="${right}" fill="${sideR}"/>`);
  // textura das laterais
  const sideId = nid('s');
  g.push(`<clipPath id="${sideId}"><path d="${left}"/><path d="${right}"/></clipPath>`);
  const sd = [];
  if (grass) {
    for (let i = 0; i < 5; i++) {
      const x = ox + 3 + R() * 58, y = oy + 20 + R() * (d + 8);
      sd.push(ell(x, y, 1.8, 0.9, `fill="${C.ink}" opacity="0.35"`));
    }
  } else {
    // juntas de pedra nas laterais
    sd.push(`<path d="M${ox} ${oy + 21}L${ox + 32} ${oy + 37}M${ox + 64} ${oy + 21}L${ox + 32} ${oy + 37}" stroke="${C.ink}" stroke-width="0.7" opacity="0.45"/>`);
    sd.push(`<path d="M${ox + 12} ${oy + 22}l0 ${d - 4}M${ox + 50} ${oy + 22}l0 ${d - 4}" stroke="${C.ink}" stroke-width="0.7" opacity="0.4"/>`);
  }
  // sombra do topo (oclusao) e realce lado esquerdo (luz alto-esquerda)
  sd.push(`<rect x="${ox}" y="${oy + 16}" width="32" height="${d + 20}" fill="${C.mist}" opacity="0.07"/>`);
  g.push(`<g clip-path="url(#${sideId})">${sd.join('')}</g>`);
  // borda de grama caindo sobre as laterais
  if (grass && style.lip) {
    const lipPts = (x0, y0, x1, y1) => {
      const pts = [];
      for (let t = 0; t <= 1.001; t += 0.125) pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 2.2 + R() * 2.6]);
      return `M${f1(x0)} ${f1(y0)}` + pts.map((p) => `L${f1(p[0])} ${f1(p[1])}`).join('') + `L${f1(x1)} ${f1(y1)}Z`;
    };
    g.push(`<path d="${lipPts(ox, oy + 16, ox + 32, oy + 32)}" fill="${C.mossD}" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/>`);
    g.push(`<path d="${lipPts(ox + 32, oy + 32, ox + 64, oy + 16)}" fill="#264033" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/>`);
  }
  // contorno das laterais (silhueta do bloco)
  g.push(`<path d="M${ox} ${oy + 16}L${ox} ${oy + 16 + d}L${ox + 32} ${oy + 32 + d}L${ox + 64} ${oy + 16 + d}L${ox + 64} ${oy + 16}" fill="none" stroke="${lineCol}" stroke-width="${style.sideSw}" stroke-linejoin="round" stroke-linecap="round"/>`);
  g.push(`<path d="M${ox + 32} ${oy + 32}L${ox + 32} ${oy + 32 + d}" stroke="${lineCol}" stroke-width="${style.sideSw * 0.8}" opacity="0.8"/>`);

  // topo pintado
  const inner = [];
  const baseCol = grass ? C.mossD : C.stone;
  inner.push(`<rect x="${ox}" y="${oy}" width="64" height="32" fill="${baseCol}"/>`);
  const rp = () => [ox + 5 + R() * 54, oy + 3 + R() * 26];
  const hi = grass ? C.mossL : C.mist;
  for (let i = 0; i < 9; i++) { const [x, y] = rp(); inner.push(ell(x, y, 6 + R() * 7, 2.5 + R() * 2.5, `fill="${hi}" opacity="${grass ? 0.26 : 0.2}"`)); }
  for (let i = 0; i < 6; i++) { const [x, y] = rp(); inner.push(ell(x, y, 5 + R() * 6, 2 + R() * 2, `fill="${C.plum}" opacity="0.3"`)); }
  // luz do alto-esquerda: faixa clara nas arestas nw/ne, sombra nas sw/se
  inner.push(`<path d="M${ox} ${oy + 16}L${ox + 32} ${oy}L${ox + 64} ${oy + 16}L${ox + 32} ${oy + 25}Z" fill="${hi}" opacity="0.12"/>`);
  inner.push(`<path d="M${ox + 64} ${oy + 16}L${ox + 32} ${oy + 32}L${ox} ${oy + 16}L${ox + 32} ${oy + 25}Z" fill="${C.ink}" opacity="0.2"/>`);

  if (grass) {
    const nT = 11 + variant * 2;
    const pts = [];
    for (let i = 0; i < nT; i++) pts.push(rp());
    pts.sort((a, b) => a[1] - b[1]); // de tras para frente
    for (const [x, y] of pts) inner.push(tuft(R, x, y, 4 + R() * 3, style));
    if (variant === 2) {
      const fx = ox + 40, fy = oy + 13;
      inner.push(ell(fx, fy, 2, 1.4, `fill="${C.wine}"`), ell(fx + 6, fy + 5, 1.6, 1.2, `fill="${C.mist}"`));
    }
    if (style.blade === 'dash' && variant !== 2) inner.push(ell(ox + 24, oy + 12, 1.6, 1.1, `fill="${C.gold}"`));
  } else {
    if (style.stoneDetail === 'cracks') {
      for (let i = 0; i < 3 + variant; i++) {
        const [x, y] = rp();
        inner.push(`<path d="M${f1(x)} ${f1(y)}l${f1(6 + R() * 7)} ${f1(2 + R() * 3)}l${f1(R() * 5)} ${f1(-3 - R() * 3)}" stroke="${C.ink}" stroke-width="0.9" opacity="0.55" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    } else if (style.stoneDetail === 'slabs') {
      // lajes: duas fileiras de juntas na direcao isometrica
      inner.push(`<path d="M${ox + 16} ${oy + 8}L${ox + 48} ${oy + 24}M${ox + 48} ${oy + 8}L${ox + 16} ${oy + 24}" stroke="${C.ink}" stroke-width="0.9" opacity="${0.35 + variant * 0.05}"/>`);
      for (let i = 0; i < 2 + variant; i++) { const [x, y] = rp(); inner.push(ell(x, y, 2.2, 1, `fill="${C.mist}" opacity="0.5"`)); }
    } else {
      inner.push(`<path d="M${ox + 22} ${oy + 5}L${ox + 54} ${oy + 21}M${ox + 10} ${oy + 11}L${ox + 42} ${oy + 27}" stroke="${tonal}" stroke-width="0.8" opacity="0.55"/>`);
      for (let i = 0; i < 3; i++) { const [x, y] = rp(); inner.push(`<path d="M${f1(x)} ${f1(y)}l4 2" stroke="${C.mist}" stroke-width="1" opacity="0.4" stroke-linecap="round"/>`); }
      if (variant === 1) inner.push(`<path d="M${ox + 30} ${oy + 10}l5 -2l3 2" stroke="${tonal}" stroke-width="0.9" fill="none" opacity="0.6"/>`);
    }
  }

  // transicao de borda
  const cx = ox + 32, cy = oy + 16;
  for (const [dir, [a, b]] of Object.entries(EDGES)) {
    const other = nb[dir];
    if (!other || other === kind) continue;
    const A = [ox + a[0], oy + a[1]], B = [ox + b[0], oy + b[1]];
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    let nx = cx - mx, ny = cy - my; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
    if (grass) {
      // grama encosta em pedra: faixa de terra/cascalho junto da aresta (style.thinEdge = faixa fina, so no export)
      const th = style.thinEdge;
      inner.push(`<path d="M${A[0]} ${A[1]}L${B[0]} ${B[1]}" stroke="${C.plum}" stroke-width="${th ? 3 : 7}" opacity="0.5" transform="translate(${f1(nx * (th ? 0.7 : 1.5))} ${f1(ny * (th ? 0.7 : 1.5))})"/>`);
      inner.push(`<path d="M${A[0]} ${A[1]}L${B[0]} ${B[1]}" stroke="${C.earthL}" stroke-width="${th ? 1.6 : 3.5}" opacity="0.7" transform="translate(${f1(nx * (th ? 0.8 : 1.6))} ${f1(ny * (th ? 0.8 : 1.6))})"/>`);
      for (let k = 0; k < (th ? 3 : 4); k++) {
        const t = 0.12 + (k + R() * 0.6) * (th ? 0.28 : 0.22);
        const off = th ? 0.9 + R() * 0.8 : 2.5 + R() * 2;
        const pb = pebble(R, A[0] + (B[0] - A[0]) * t + nx * off, A[1] + (B[1] - A[1]) * t + ny * off, style);
        inner.push(th ? `<g transform="translate(${f1(A[0] + (B[0] - A[0]) * t + nx * off)} ${f1(A[1] + (B[1] - A[1]) * t + ny * off)}) scale(0.6) translate(${f1(-(A[0] + (B[0] - A[0]) * t + nx * off))} ${f1(-(A[1] + (B[1] - A[1]) * t + ny * off))})">${pb}</g>` : pb);
      }
    } else {
      // pedra encosta em grama: grama invade a pedra (franja irregular) e sombra suave
      inner.push(`<path d="M${A[0]} ${A[1]}L${B[0]} ${B[1]}" stroke="${C.mossD}" stroke-width="6" opacity="0.85" transform="translate(${f1(nx * 1.5)} ${f1(ny * 1.5)})"/>`);
      const steps = 9;
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.3 + R() * 0.4) / steps;
        const inset = 2.2 + R() * 3.2;
        const px = A[0] + (B[0] - A[0]) * t + nx * inset, py = A[1] + (B[1] - A[1]) * t + ny * inset;
        inner.push(ell(px, py, 2.4 + R() * 1.6, 1.3 + R() * 0.7, `fill="${R() > 0.5 ? C.mossD : C.mossL}" opacity="0.9"`));
        inner.push(tuft(R, px, py + 0.8, 3.5 + R() * 2.5, style));
      }
    }
  }
  g.push(`<clipPath id="${id}"><path d="${top}"/></clipPath>`);
  g.push(`<g clip-path="url(#${id})">${inner.join('')}</g>`);

  // contorno do topo, por aresta (mais fraco onde ha troca de material)
  if (style.topLine > 0) {
    for (const [dir, [a, b]] of Object.entries(EDGES)) {
      const other = nb[dir];
      const diff = other && other !== kind;
      const front = dir === 'sw' || dir === 'se';
      const op = (front ? 1 : 0.55) * (diff ? 0.35 : 1);
      g.push(`<path d="M${ox + a[0]} ${oy + a[1]}L${ox + b[0]} ${oy + b[1]}" stroke="${lineCol}" stroke-width="${style.topLine}" stroke-linecap="round" opacity="${op}"/>`);
    }
  } else {
    // A: sem linha no topo; apenas luz fina na borda nw/ne e fio escuro leve na frente
    g.push(`<path d="M${ox} ${oy + 16}L${ox + 32} ${oy}L${ox + 64} ${oy + 16}" fill="none" stroke="${hi}" stroke-width="0.8" opacity="0.35" stroke-linejoin="round"/>`);
    g.push(`<path d="M${ox} ${oy + 16}L${ox + 32} ${oy + 32}L${ox + 64} ${oy + 16}" fill="none" stroke="${C.ink}" stroke-width="0.8" opacity="0.5" stroke-linejoin="round"/>`);
  }
  return g.join('');
}

const W = 430;
function sheetSvg(style) {
  const g = [];
  const kinds = [['grass', 0], ['grass', 1], ['grass', 2], ['stone', 0], ['stone', 1]];
  kinds.forEach(([k, v], i) => g.push(tile(style, k, v, 4 + i * 68, 4)));
  // transicao: pedra com grama nas arestas nw e sw
  g.push(tile(style, 'stone', 2, 4 + 5 * 68, 4, { nw: 'grass', sw: 'grass' }));

  // bloco 3x3 montado
  const map = [['g', 'g', 'g'], ['g', 's', 's'], ['g', 'g', 's']];
  const kindAt = (i, j) => (map[i]?.[j] === 'g' ? 'grass' : map[i]?.[j] === 's' ? 'stone' : undefined);
  const cells = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cells.push([i, j]);
  cells.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  const cx0 = W / 2, oy0 = 66;
  for (const [i, j] of cells) {
    const ox = cx0 - 32 + (j - i) * 32, oy = oy0 + (i + j) * 16;
    const nb = { ne: kindAt(i - 1, j), nw: kindAt(i, j - 1), sw: kindAt(i + 1, j), se: kindAt(i, j + 1) };
    g.push(tile(style, kindAt(i, j), (i * 3 + j) % 3, ox, oy, nb));
  }
  const H = oy0 + 4 * 16 + 32 + style.depth + 8;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><!-- tile 64x32 + lateral ${style.depth}px; fileira: grama x3, pedra x2, transicao pedra/grama; abaixo: bloco 3x3 montado. Ancora do tile: centro do losango (32,16) -->${g.join('')}</svg>`, w: W, h: H };
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const items = STYLES.map((s, i) => ({ n: i + 1, name: s.name, ...sheetSvg(s) }));
  for (const it of items) writeFileSync(join(OUT, `opcao_${it.n}.svg`), it.svg);

  const sc = 3;
  const cards = items.map((it) => {
    const b64 = Buffer.from(it.svg).toString('base64');
    return `<div class="card"><div class="n">${it.n}</div><div class="t">${it.name}</div>
      <div class="row"><img src="data:image/svg+xml;base64,${b64}" width="${it.w * sc}" height="${it.h * sc}">
      <div class="one"><img src="data:image/svg+xml;base64,${b64}" width="${it.w}" height="${it.h}"><div class="cap">tamanho real 1x</div></div></div></div>`;
  }).join('');
  const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div style="padding:16px;width:fit-content">
    <h2 style="color:#14121c;margin:0 0 12px">Tile (mistura de 1 e 2): grama sombria e pedra, 64x32 + lateral 10 px</h2>
    <div style="display:flex;flex-direction:column;gap:14px">${cards}</div></div>
    <style>.card{background:#a7abb4;border:2px solid #14121c;padding:10px;position:relative}.n{position:absolute;top:-2px;left:-2px;background:#14121c;color:#fff;font:bold 22px sans-serif;padding:2px 12px}.t{margin:0 0 8px 44px;font:13px sans-serif;color:#14121c;min-height:18px}.row{display:flex;gap:20px;align-items:flex-end}.cap{font:11px sans-serif;color:#14121c}</style></body></html>`;

  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.locator('body > div').screenshot({ path: join(OUT, 'folha.png') });
  await browser.close();
  console.log('ok', pathToFileURL(OUT).href);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
