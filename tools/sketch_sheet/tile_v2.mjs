// Tiles V2: contorno tonal fino, grama base lisa com "sobras", decoracao de grama em sprites separados (layer superior).
// Uso: node tools/sketch_sheet/tile_v2.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/tile_v2/{tile_*.png, grass_tuft_1..4.png, grass_flower_1..2.png, folha.png}  (NAO toca em assets/approved)
// Tiles: quadro 64x42 logicos (128x84 px a 2x), centro do topo em (32,16) logicos = (64,32) px.
// Decoracao: quadro 24x24 logicos (48x48 px), ancora centro-baixo (12,22) logicos = (24,44) px.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'tile_v2');
const OLD = join(ROOT, 'assets', 'approved', 'tile');
const SCALE = 2, TW = 64, TH = 42, DW = 24, DH = 24, DEPTH = 10;

// Paleta (docs/design/arte.md). Novos: mossM (base lisa do tile) e bladeL (laminas). Resto fora da paleta base: terra, contornos tonais, sobras.
const C = {
  ink: '#14121c', plum: '#2a2238', mossD: '#2f4a3a', mossM: '#3f5e42', mossL: '#5f7f4b', bladeL: '#7a9a5a',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', mist: '#c4d0e4',
  earthL: '#3a2f2a', earthR: '#2a2222', stoneSideR: '#2a2a3a',
  lineG: '#121c16', lineS: '#16141f', // contorno tonal: tom mais escuro do proprio material
  dirt: '#5a4632', leaf: '#8a7440', leafWine: '#6b3040',
};
const LINE_W = 0.5, LINE_OP = 0.6;

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const f1 = (n) => n.toFixed(2);
const ell = (cx, cy, rx, ry, a, rot = 0) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${rot ? `transform="rotate(${rot} ${f1(cx)} ${f1(cy)})"` : ''} ${a}/>`;

const EDGES = { ne: [[32, 0], [64, 16]], nw: [[0, 16], [32, 0]], sw: [[0, 16], [32, 32]], se: [[32, 32], [64, 16]] };

function pebble(R, x, y, line) {
  const rx = 1.0 + R() * 0.8, ry = rx * 0.6;
  return ell(x, y, rx, ry, `fill="${C.stone}" stroke="${line}" stroke-width="0.3" stroke-opacity="0.5"`) + ell(x - rx * 0.3, y - ry * 0.3, rx * 0.35, ry * 0.3, `fill="${C.mist}" opacity="0.5"`);
}

// Tile base (quadro 64x42 logicos). nb = {nw:'stone', sw:'stone'} etc. (so grama com vizinho de pedra).
function tileSvg(kind, variant, nb = {}) {
  const R = rng(5100 + variant * 97 + (kind === 'stone' ? 900 : 0));
  const d = DEPTH, grass = kind === 'grass';
  const line = grass ? C.lineG : C.lineS;
  const sideL = grass ? C.earthL : C.plum, sideR = grass ? C.earthR : C.stoneSideR;
  const g = [];
  const top = 'M32 0L64 16L32 32L0 16Z';
  const left = `M0 16L32 32L32 ${32 + d}L0 ${16 + d}Z`, right = `M64 16L32 32L32 ${32 + d}L64 ${16 + d}Z`;
  g.push(`<path d="${left}" fill="${sideL}"/><path d="${right}" fill="${sideR}"/>`);

  // textura das laterais
  const sid = nid('s');
  g.push(`<clipPath id="${sid}"><path d="${left}"/><path d="${right}"/></clipPath>`);
  const sd = [];
  if (grass) {
    for (let i = 0; i < 6; i++) sd.push(ell(3 + R() * 58, 22 + R() * (d + 6), 1.5, 0.7, `fill="${C.ink}" opacity="0.3"`));
    for (let i = 0; i < 3; i++) sd.push(ell(3 + R() * 58, 24 + R() * (d + 4), 0.7, 0.5, `fill="${C.dirt}" opacity="0.7"`));
  } else {
    sd.push(`<path d="M0 21L32 37M64 21L32 37" stroke="${line}" stroke-width="0.5" opacity="0.35"/>`);
    sd.push(`<path d="M${12 + variant * 3} 22l0 ${d - 4}M${50 - variant * 3} 22l0 ${d - 4}" stroke="${line}" stroke-width="0.5" opacity="0.3"/>`);
  }
  sd.push(`<rect x="0" y="16" width="32" height="${d + 20}" fill="${C.mist}" opacity="0.07"/>`);
  g.push(`<g clip-path="url(#${sid})">${sd.join('')}</g>`);

  // borda de grama caindo sobre as laterais (sem contorno)
  if (grass) {
    const lip = (x0, y0, x1, y1, col) => {
      let p = `M${x0} ${y0}`;
      for (let t = 0; t <= 1.001; t += 0.125) p += `L${f1(x0 + (x1 - x0) * t)} ${f1(y0 + (y1 - y0) * t + 1.6 + R() * 2.2)}`;
      return `<path d="${p}L${x1} ${y1}Z" fill="${col}"/>`;
    };
    g.push(lip(0, 16, 32, 32, '#355340'), lip(32, 32, 64, 16, '#2a4334'));
  }

  // contorno tonal fino: so laterais externas e pe do bloco (nenhuma linha no topo do losango)
  g.push(`<path d="M0 16L0 ${16 + d}L32 ${32 + d}L64 ${16 + d}L64 16" fill="none" stroke="${line}" stroke-width="${LINE_W}" stroke-opacity="${LINE_OP}" stroke-linejoin="round" stroke-linecap="round"/>`);
  g.push(`<path d="M32 ${32 + 3}L32 ${32 + d}" stroke="${line}" stroke-width="${LINE_W}" stroke-opacity="${LINE_OP * 0.7}"/>`);

  // topo
  const inner = [];
  const rp = (m = 5) => [m + R() * (64 - 2 * m), 4 + R() * 24];
  inner.push(`<rect width="64" height="32" fill="${grass ? C.mossM : C.stone}"/>`);
  if (grass) {
    // manchas suaves de tom (grandes, baixo contraste)
    for (let i = 0; i < 7; i++) { const [x, y] = rp(); inner.push(ell(x, y, 7 + R() * 8, 3 + R() * 3, `fill="${C.mossL}" opacity="0.2"`, R() * 20 - 10)); }
    for (let i = 0; i < 5; i++) { const [x, y] = rp(); inner.push(ell(x, y, 6 + R() * 7, 2.5 + R() * 2.5, `fill="${C.mossD}" opacity="0.32"`, R() * 20 - 10)); }
  } else {
    for (let i = 0; i < 7; i++) { const [x, y] = rp(); inner.push(ell(x, y, 6 + R() * 7, 2.5 + R() * 2.5, `fill="${C.mist}" opacity="0.13"`, R() * 20 - 10)); }
    for (let i = 0; i < 6; i++) { const [x, y] = rp(); inner.push(ell(x, y, 5 + R() * 6, 2 + R() * 2, `fill="${C.plum}" opacity="0.28"`, R() * 20 - 10)); }
  }
  const hi = grass ? C.mossL : C.mist;
  inner.push(`<path d="M0 16L32 0L64 16L32 25Z" fill="${hi}" opacity="0.1"/>`);
  inner.push(`<path d="M64 16L32 32L0 16L32 25Z" fill="${C.ink}" opacity="0.16"/>`);

  if (grass) {
    // "sobras": pontinhos de terra e folhas caidas, discretos
    const n = 4 + variant;
    for (let i = 0; i < n; i++) {
      const [x, y] = rp(8);
      const r = R();
      if (r < 0.5) inner.push(ell(x, y, 0.6 + R() * 0.4, 0.4 + R() * 0.2, `fill="${C.dirt}" opacity="0.75"`));
      else inner.push(ell(x, y, 1.3, 0.55, `fill="${R() < 0.6 ? C.leaf : C.leafWine}" opacity="0.7"`, -25 + R() * 50));
    }
    if (variant === 2) inner.push(ell(40, 13, 1.1, 0.6, `fill="${C.dirt}" opacity="0.8"`), ell(22, 20, 1.6, 0.6, `fill="${C.leafWine}" opacity="0.65"`, 20));
  } else {
    if (variant === 0) {
      inner.push(`<path d="M16 8L48 24M48 8L16 24" stroke="${line}" stroke-width="0.5" opacity="0.3"/>`);
      for (let i = 0; i < 3; i++) { const [x, y] = rp(); inner.push(ell(x, y, 2, 0.8, `fill="${C.mist}" opacity="0.4"`)); }
    } else {
      inner.push(`<path d="M22 5L54 21M10 11L42 27" stroke="${line}" stroke-width="0.5" opacity="0.3"/>`);
      for (let i = 0; i < 3; i++) { const [x, y] = rp(); inner.push(`<path d="M${f1(x)} ${f1(y)}l4 2" stroke="${C.mist}" stroke-width="0.8" opacity="0.35" stroke-linecap="round"/>`); }
      inner.push(`<path d="M30 10l5 -2l3 2" stroke="${line}" stroke-width="0.5" fill="none" opacity="0.4"/>`);
    }
  }

  // transicao grama -> pedra: faixa fina de terra e seixos junto da aresta
  const cx = 32, cy = 16;
  if (grass) {
    for (const [dir, [a, b]] of Object.entries(EDGES)) {
      if (!nb[dir] || nb[dir] === 'grass') continue;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      let nx = cx - mx, ny = cy - my; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
      inner.push(`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${C.plum}" stroke-width="3" opacity="0.4" transform="translate(${f1(nx * 0.7)} ${f1(ny * 0.7)})"/>`);
      inner.push(`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${C.earthL}" stroke-width="1.4" opacity="0.65" transform="translate(${f1(nx * 0.8)} ${f1(ny * 0.8)})"/>`);
      for (let k = 0; k < 3; k++) {
        const t = 0.15 + (k + R() * 0.6) * 0.27, off = 1 + R() * 0.8;
        inner.push(pebble(R, a[0] + (b[0] - a[0]) * t + nx * off, a[1] + (b[1] - a[1]) * t + ny * off, line));
      }
    }
  }
  const cid = nid('c');
  g.push(`<clipPath id="${cid}"><path d="${top}"/></clipPath><g clip-path="url(#${cid})">${inner.join('')}</g>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TW} ${TH}" width="${TW}" height="${TH}" style="display:block">${g.join('')}</svg>`;
}

// ---- decoracao de grama (quadro 24x24 logicos, ancora (12,22)) ----
const AX = 12, AY = 22;
const BL = { D: C.mossD, M: C.mossL, L: C.bladeL };
function blade(x, y, h, lean, w, col) {
  const tx = x + lean, ty = y - h;
  return `<path d="M${f1(x - w)} ${f1(y)}Q${f1(x - w * 0.4 + lean * 0.15)} ${f1(y - h * 0.6)} ${f1(tx)} ${f1(ty)}Q${f1(x + w * 0.5 + lean * 0.7)} ${f1(y - h * 0.5)} ${f1(x + w)} ${f1(y)}Z" fill="${col}"/>`;
}
// [dx, altura, inclinacao, largura, tom]
const TUFTS = [
  { sh: 3.6, b: [[-2.6, 6, -2.5, 1.0, 'D'], [2.6, 6.5, 2.5, 1.0, 'D'], [0, 9.5, 0.6, 1.1, 'M'], [-1.2, 7.5, -1.8, 1.0, 'L'], [1.3, 7, 2, 1.0, 'L']] },
  { sh: 4.6, b: [[-3.4, 7, -3, 1.0, 'D'], [3.2, 8, 4, 1.1, 'D'], [-1.8, 10, 1, 1.1, 'M'], [0.2, 13.5, 3.5, 1.2, 'M'], [1.8, 11, 4.5, 1.0, 'L'], [-0.4, 9, -1, 1.0, 'L'], [3.6, 6, 5, 0.9, 'M']] },
  { sh: 5, b: [[-5, 3.6, -3.5, 1.0, 'D'], [5, 3.8, 3.5, 1.0, 'D'], [-2.8, 5.6, -3, 1.1, 'M'], [2.8, 6, 3.2, 1.1, 'M'], [-0.8, 7, -0.8, 1.1, 'L'], [1.2, 6, 1.5, 1.0, 'L']] },
  { sh: 2.6, b: [[-1.6, 11, -3, 0.9, 'D'], [1.6, 9, 2.5, 0.9, 'D'], [-0.4, 16.5, -3.8, 1.0, 'M'], [0.6, 13, 1.2, 0.9, 'L'], [-1.6, 8.5, -2, 0.8, 'L']] },
];
function tuftBody(t, ox = 0, oy = 0) {
  const order = { D: 0, M: 1, L: 2 };
  const bl = [...t.b].sort((a, b) => order[a[4]] - order[b[4]]);
  return ell(AX + ox, AY + 0.5 + oy, t.sh, 1.1, `fill="${C.ink}" opacity="0.22"`) + bl.map(([dx, h, ln, w, c]) => blade(AX + ox + dx, AY + oy, h, ln, w, BL[c])).join('');
}
function flower(x, y, petal) {
  const p = [];
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; p.push(ell(x + Math.cos(a) * 1.35, y + Math.sin(a) * 1.35, 1.05, 1.05, `fill="${petal}"`)); }
  return p.join('') + ell(x, y, 0.85, 0.85, `fill="${C.gold}"`);
}
const DECOR = {
  grass_tuft_1: () => tuftBody(TUFTS[0]),
  grass_tuft_2: () => tuftBody(TUFTS[1]),
  grass_tuft_3: () => tuftBody(TUFTS[2]),
  grass_tuft_4: () => tuftBody(TUFTS[3]),
  grass_flower_1: () => {
    const t = TUFTS[0];
    return tuftBody({ ...t, b: t.b.slice(0, 3).concat([[-1.2, 5.5, -1.5, 0.9, 'L']]) }) +
      `<path d="M${AX + 0.8} ${AY}Q${AX + 1.8} ${AY - 6} ${AX + 2.6} ${AY - 10.5}" stroke="${C.mossL}" stroke-width="0.8" fill="none" stroke-linecap="round"/>` + flower(AX + 2.6, AY - 11, C.wine);
  },
  grass_flower_2: () => {
    const t = TUFTS[2];
    return tuftBody({ ...t, b: t.b.slice(0, 5) }) +
      `<path d="M${AX - 0.5} ${AY}Q${AX - 2.2} ${AY - 5} ${AX - 2.6} ${AY - 9.5}" stroke="${C.mossL}" stroke-width="0.8" fill="none" stroke-linecap="round"/>` + flower(AX - 2.6, AY - 10, C.mist);
  },
};
const decorSvg = (name) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${DW} ${DH}" width="${DW}" height="${DH}" style="display:block">${DECOR[name]()}</svg>`;

// ---- exportacao ----
const TILE_JOBS = [
  ['tile_grass_1', 'grass', 0], ['tile_grass_2', 'grass', 1], ['tile_grass_3', 'grass', 2],
  ['tile_rock_1', 'stone', 0], ['tile_rock_2', 'stone', 1],
  ['tile_grass_rock_edge', 'grass', 0, { nw: 'stone', sw: 'stone' }],
];
const DECOR_NAMES = Object.keys(DECOR);
const b64 = (p) => readFileSync(p).toString('base64');

// ---- composicao 8x8 ----
const STONE_CELLS = new Set(['3,2', '4,2', '4,3', '5,2', '5,3', '1,5', '6,6', '2,1', '1,6']);
const kindAt = (i, j) => (i < 0 || j < 0 || i > 7 || j > 7 ? undefined : STONE_CELLS.has(`${i},${j}`) ? 'stone' : 'grass');
function composition(files, scale, withDecor) {
  // files: nome -> data uri base64
  const PADTOP = 24, W = 512, H = 266 + PADTOP + 4;
  const parts = [];
  const cells = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) cells.push([i, j]);
  cells.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  const place = (cls, x, y, w, h) => `<div class="${cls}" style="left:${f1(x * scale)}px;top:${f1(y * scale)}px;width:${w * scale}px;height:${h * scale}px"></div>`;
  for (const [i, j] of cells) {
    const x = (j - i) * 32 + 224, y = (i + j) * 16 + PADTOP;
    const k = kindAt(i, j), h = (i * 7 + j * 3) % 3;
    let name;
    if (k === 'stone') name = (i * 5 + j) % 2 === 0 ? 'tile_rock_1' : 'tile_rock_2';
    else if (kindAt(i, j - 1) === 'stone' && kindAt(i + 1, j) === 'stone') name = 'tile_grass_rock_edge';
    else name = `tile_grass_${h + 1}`;
    parts.push(place(`t_${name}`, x, y, TW, TH));
    if (withDecor && k === 'grass') {
      const R = rng(9000 + i * 131 + j * 17);
      const n = 2 + Math.floor(R() * 3), pts = [];
      for (let tries = 0; pts.length < n && tries < 40; tries++) {
        const u = R() * 2 - 1, v = R() * 2 - 1;
        if (Math.abs(u) + Math.abs(v) > 0.82) continue;
        const px = u * 32, py = v * 16;
        if (pts.some((p) => Math.hypot(p[0] - px, (p[1] - py) * 2) < 10)) continue;
        pts.push([px, py]);
      }
      pts.sort((a, b) => a[1] - b[1]);
      for (const [px, py] of pts) {
        const r = R();
        const dn = r < 0.1 ? 'grass_flower_1' : r < 0.2 ? 'grass_flower_2' : `grass_tuft_${1 + Math.floor(R() * 4)}`;
        parts.push(place(`t_${dn}`, x + 32 + px - AX, y + 16 + py - AY, DW, DH));
      }
    }
  }
  return `<div class="comp" style="width:${W * scale}px;height:${H * scale}px">${parts.join('')}</div>`;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const shot = async (svg, w, h, path) => {
    const page = await browser.newPage({ deviceScaleFactor: SCALE, viewport: { width: w, height: h } });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.screenshot({ path, clip: { x: 0, y: 0, width: w, height: h }, omitBackground: true });
    await page.close();
    console.log('ok', path, `${w * SCALE}x${h * SCALE}`);
  };
  for (const [name, kind, v, nb] of TILE_JOBS) await shot(tileSvg(kind, v, nb), TW, TH, join(OUT, `${name}.png`));
  for (const name of DECOR_NAMES) await shot(decorSvg(name), DW, DH, join(OUT, `${name}.png`));

  // classes CSS com os PNGs (novos e antigos)
  const css = [];
  for (const [name] of TILE_JOBS) css.push(`.t_${name}{background-image:url(data:image/png;base64,${b64(join(OUT, name + '.png'))})}`, `.o_${name}{background-image:url(data:image/png;base64,${b64(join(OLD, name + '.png'))})}`);
  for (const name of DECOR_NAMES) css.push(`.t_${name}{background-image:url(data:image/png;base64,${b64(join(OUT, name + '.png'))})}`);
  const oldFiles = {};
  const oldComp = composition(oldFiles, 1, false).replaceAll('class="t_', 'class="o_');

  const strip = [
    ...TILE_JOBS.map(([n, k, v, nb], i) => `<div class="it"><div class="n">${i + 1}</div>${tileSvg(k, v, nb).replace('width="64" height="42"', 'width="192" height="126"')}<div class="cap">${n}</div></div>`),
  ].join('');
  const dstrip = DECOR_NAMES.map((n, i) => `<div class="it"><div class="n">${i + 1}</div><div class="dbox">${decorSvg(n).replace('width="24" height="24"', 'width="144" height="144"')}</div><div class="cap">${n}</div></div>`).join('');
  const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div id="sheet" style="padding:16px;width:1060px">
    <h2 style="color:#14121c;margin:0 0 4px">Tile V2: contorno tonal fino, grama lisa com sobras, decoracao em layer superior</h2>
    <div class="sub">Grama base verde lisa; lâminas e flores sao sprites separados (24x24 logicos, ancora no pe) espalhados por script.</div>
    <h3>(a) Tiles base (arte vetorial ampliada 3x) e decoracoes (6x)</h3>
    <div class="row">${strip}</div><div class="row">${dstrip}</div>
    <h3>Comparacao em 1x: ANTIGA (esquerda, aprovada antes, tufos assados no tile) x V2 (direita)</h3>
    <div class="row" style="gap:12px;align-items:flex-start"><div><div class="cap">ANTIGA 1x</div>${oldComp}</div><div><div class="cap">V2 1x (c)</div>${composition({}, 1, true)}</div></div>
    <h3>(b) V2: composicao 8x8 em 2x</h3>${composition({}, 2, true)}
    </div><style>${css.join('')}
    .comp{position:relative;background:#6d727d;overflow:hidden}.comp div{position:absolute;background-size:100% 100%;background-repeat:no-repeat}
    .row{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px}.it{position:relative;background:#a7abb4;border:2px solid #14121c;padding:6px}
    .n{position:absolute;top:-2px;left:-2px;background:#14121c;color:#fff;font:bold 14px sans-serif;padding:1px 7px}.cap{font:11px sans-serif;color:#14121c;margin-top:3px}
    .sub{font:12px sans-serif;color:#14121c;margin-bottom:6px}h3{font:bold 13px sans-serif;color:#14121c;margin:10px 0 6px}.dbox{background:#6d727d}</style></body></html>`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1100, height: 800 } });
  await page.setContent(html);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'folha.png') });
  await browser.close();
  console.log('ok', join(OUT, 'folha.png'));
}

await main();
