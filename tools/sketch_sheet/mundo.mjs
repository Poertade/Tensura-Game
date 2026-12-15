// Esbocos da Fase 6 (mapa grande): chao de floresta, cascalho e bloco de rocha, agua rasa/funda, estrada e praca, decoracoes de cidade.
// Uso: node tools/sketch_sheet/mundo.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/mundo/{folha.png, <tema>/folha.png, <tema>/opcao_N/<nome>.svg e .png (2x)}. NAO toca em assets/approved, data/ nem package.json.
// Tiles: quadro 64x42 logicos (128x84 px a 2x), ancora = centro do topo (32,16). Bloco de rocha: 64x62, ancora = centro da base (32,36).
// Decoracao: ancora = pe. Transicoes: overlays 64x42 gerados por par de materiais (o material de maior prioridade "vaza" para a borda do de menor).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'mundo');
const APP = join(ROOT, 'assets', 'approved');
const TW = 64, TH = 42, DEPTH = 10;

// Paleta (docs/design/arte.md) + extras de esboco (fora da paleta base, listados na folha).
const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossM: '#3f5e42', mossL: '#5f7f4b', bladeL: '#7a9a5a',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
  // extras ja usados em esbocos aprovados/pendentes
  earthL: '#3a2f2a', earthR: '#2a2222', stoneSideR: '#2a2a3a', dirt: '#5a4632', leaf: '#8a7440', leafWine: '#6b3040',
  woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22', bark: '#3a2e36', iron: '#4a4e5e', ember: '#d98a3a',
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const tone = (c, t = 0.7) => mix(c, C.ink, t);
// Cores novas deste tema (todas derivadas por mistura da paleta + extras)
const X = {
  forest1: mix(C.dirt, C.ink, 0.62), forest2: mix(C.mossD, C.ink, 0.55), root: '#4a3a2c',
  gravel1: mix(mix(C.dirt, C.stone, 0.5), C.plum, 0.3), gravel2: mix(C.dirt, C.ink, 0.28),
  shallow1: mix(C.slate, C.mossD, 0.5), deep1: mix(C.slate, C.ink, 0.6),
  shallow2: mix(mix(C.slate, C.dirt, 0.25), C.ink, 0.25), deep2: mix(C.plum, C.slate, 0.3),
  mud: '#2c2822', mortar: mix(C.plum, C.ink, 0.5),
};

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const rng = (seed) => { seed = Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 0; const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); for (let k = 0; k < 4; k++) r(); return r; };
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const ell = (cx, cy, rx, ry, a, rot = 0) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${rot ? `transform="rotate(${f1(rot)} ${f1(cx)} ${f1(cy)})"` : ''} ${a}/>`;
const poly = (pts) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
const S = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block">${inner}</svg>`;
const pU = (u, v) => [32 + (u - v) * 32, (u + v) * 16]; // coordenadas do losango (u,v em 0..1)
const pd = (R, m = 0.08) => pU(m + R() * (1 - 2 * m), m + R() * (1 - 2 * m));
const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
const TOP = 'M32 0L64 16L32 32L0 16Z';

// ---------------------------------------------------------------- tile base generico
function groundTile(m, variant) {
  const R = rng(m.seed + variant * 97);
  const d = DEPTH, g = [];
  const left = `M0 16L32 32L32 ${32 + d}L0 ${16 + d}Z`, right = `M64 16L32 32L32 ${32 + d}L64 ${16 + d}Z`;
  g.push(`<path d="${left}" fill="${m.sideL}"/><path d="${right}" fill="${m.sideR}"/>`);
  const sid = nid('s');
  const sd = [];
  m.side(R, d, sd, variant);
  sd.push(`<rect x="0" y="16" width="32" height="${d + 20}" fill="${C.mist}" opacity="0.07"/>`);
  g.push(`<clipPath id="${sid}"><path d="${left}"/><path d="${right}"/></clipPath><g clip-path="url(#${sid})">${sd.join('')}</g>`);
  if (m.lip) g.push(m.lip(R));
  g.push(`<path d="M0 16L0 ${16 + d}L32 ${32 + d}L64 ${16 + d}L64 16" fill="none" stroke="${m.line}" stroke-width="0.5" stroke-opacity="0.6" stroke-linejoin="round" stroke-linecap="round"/>`);
  g.push(`<path d="M32 35L32 ${32 + d}" stroke="${m.line}" stroke-width="0.5" stroke-opacity="0.42"/>`);
  const inner = [`<rect width="64" height="32" fill="${m.base}"/>`];
  m.paint(R, variant, inner);
  inner.push(`<path d="M0 16L32 0L64 16L32 25Z" fill="${m.hi ?? C.mist}" opacity="${m.hiOp ?? 0.08}"/>`);
  inner.push(`<path d="M64 16L32 32L0 16L32 25Z" fill="${C.ink}" opacity="0.16"/>`);
  const cid = nid('c');
  g.push(`<clipPath id="${cid}"><path d="${TOP}"/></clipPath><g clip-path="url(#${cid})">${inner.join('')}</g>`);
  return S(TW, TH, g.join(''));
}
const earthSide = (extra) => (R, d, sd) => {
  for (let i = 0; i < 6; i++) sd.push(ell(3 + R() * 58, 22 + R() * (d + 6), 1.5, 0.7, `fill="${C.ink}" opacity="0.3"`));
  for (let i = 0; i < 3; i++) sd.push(ell(3 + R() * 58, 24 + R() * (d + 4), 0.7, 0.5, `fill="${C.dirt}" opacity="0.7"`));
  if (extra) extra(R, d, sd);
};
const blotch = (R, inner, n, col, op, sx = 1) => { for (let i = 0; i < n; i++) { const [x, y] = pd(R, 0.05); inner.push(ell(x, y, (6 + R() * 7) * sx, (2.5 + R() * 2.5) * sx, `fill="${col}" opacity="${op}"`, R() * 20 - 10)); } };

// ---------------------------------------------------------------- materiais por opcao
const MAT = { 1: {}, 2: {} };

// grama aprovada (PNG), prioridade minima
const GRASS = { id: 'grass', prio: 0, nv: 3, png: (v) => join(APP, 'tile', `tile_grass_${v + 1}.png`) };

// --- Floresta
MAT[1].forest = {
  id: 'forest', prio: 1, nv: 3, seed: 7100, base: X.forest1, sideL: C.earthL, sideR: C.earthR, line: '#16110f',
  side: earthSide((R, d, sd) => { for (let i = 0; i < 4; i++) sd.push(ell(4 + R() * 56, 20 + R() * 8, 1.6, 0.6, `fill="${R() < 0.5 ? C.leaf : C.leafWine}" opacity="0.55"`)); }),
  paint(R, v, inner) {
    blotch(R, inner, 6, C.ink, 0.3); blotch(R, inner, 4, C.dirt, 0.22); blotch(R, inner, 3, C.mossD, 0.3);
    for (let i = 0; i < 4; i++) { const [x, y] = pd(R); inner.push(`<path d="M${f1(x)} ${f1(y)}l${f1(3 + R() * 3)} ${f1(R() * 2 - 1)}" stroke="${C.dirt}" stroke-width="0.5" opacity="0.7" stroke-linecap="round"/>`); }
    const n = 9 + v * 2;
    for (let i = 0; i < n; i++) { const [x, y] = pd(R, 0.1); inner.push(ell(x, y, 1.1 + R() * 0.7, 0.5 + R() * 0.2, `fill="${pick(R, [C.leaf, C.leaf, C.leafWine, C.mossL, mix(C.leaf, C.dirt, 0.5)])}" opacity="${f1(0.55 + R() * 0.3)}"`, R() * 120 - 60)); }
    if (v === 1) inner.push(ell(40, 14, 2.4, 0.9, `fill="${C.leafWine}" opacity="0.7"`, 20), ell(23, 19, 2, 0.8, `fill="${C.leaf}" opacity="0.75"`, -15));
    if (v === 2) inner.push(`<path d="M12 18Q26 10 38 17T56 14" stroke="${C.dirt}" stroke-width="1.1" fill="none" opacity="0.7" stroke-linecap="round"/>`);
  },
  spill: { col: X.forest1, shade: C.ink, specks: (R, x, y) => R() < 0.5 ? ell(x, y, 1.2, 0.5, `fill="${R() < 0.5 ? C.leaf : C.leafWine}" opacity="0.75"`, R() * 90 - 45) : ell(x, y, 0.6, 0.4, `fill="${C.dirt}"`) },
};
MAT[2].forest = {
  id: 'forest', prio: 1, nv: 3, seed: 7300, base: X.forest2, sideL: mix(C.earthL, C.ink, 0.3), sideR: mix(C.earthR, C.ink, 0.3), line: '#0f1411',
  side: earthSide((R, d, sd) => { for (let i = 0; i < 2; i++) sd.push(`<path d="M${f1(R() * 50)} 20q6 ${d} ${f1(6 + R() * 8)} ${d + 4}" stroke="${X.root}" stroke-width="1" fill="none" opacity="0.55"/>`); }),
  paint(R, v, inner) {
    blotch(R, inner, 5, C.mossD, 0.5); blotch(R, inner, 5, C.ink, 0.32); blotch(R, inner, 2, C.plum, 0.28);
    for (let k = 0; k < 2 + (v % 2); k++) { // raizes: contorno escuro por baixo
      const [x0, y0] = pd(R, 0.1), [x1, y1] = pd(R, 0.1), mx = (x0 + x1) / 2 + R() * 8 - 4, my = (y0 + y1) / 2 + R() * 5 - 2.5;
      const dd = `M${f1(x0)} ${f1(y0)}Q${f1(mx)} ${f1(my)} ${f1(x1)} ${f1(y1)}`;
      inner.push(`<path d="${dd}" stroke="${C.ink}" stroke-width="2.2" fill="none" opacity="0.5" stroke-linecap="round"/><path d="${dd}" stroke="${X.root}" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.9"/>`);
    }
    for (let i = 0; i < 7; i++) { const [x, y] = pd(R, 0.1); for (let q = 0; q < 3; q++) inner.push(`<path d="M${f1(x)} ${f1(y)}l${f1(1.6 + q * 0.4)} ${f1(-0.6 + q * 0.7)}" stroke="${C.leaf}" stroke-width="0.4" opacity="0.6"/>`); }
    for (let i = 0; i < 3 + v; i++) { const [x, y] = pd(R, 0.15); inner.push(ell(x, y, 0.55, 0.4, `fill="${C.mist}" opacity="0.55"`)); }
  },
  spill: { col: X.forest2, shade: C.ink, specks: (R, x, y) => R() < 0.5 ? `<path d="M${f1(x)} ${f1(y)}l2 0.6" stroke="${C.leaf}" stroke-width="0.4" opacity="0.7"/>` : ell(x, y, 0.5, 0.35, `fill="${C.mist}" opacity="0.5"`) },
};

// --- Cascalho
MAT[1].gravel = {
  id: 'gravel', prio: 1, nv: 3, seed: 8100, base: X.gravel1, sideL: C.earthL, sideR: C.earthR, line: '#16141f',
  side: earthSide((R, d, sd) => { for (let i = 0; i < 9; i++) sd.push(ell(2 + R() * 60, 20 + R() * (d + 4), 1 + R() * 0.8, 0.7, `fill="${C.stone}" opacity="0.65"`)); }),
  paint(R, v, inner) {
    blotch(R, inner, 5, C.ink, 0.22); blotch(R, inner, 3, C.dirt, 0.25);
    const tones = [C.stone, lite(C.stone, 0.18), mix(C.stone, C.dirt, 0.4), dark(C.stone, 0.3)];
    for (let i = 0; i < 40 + v * 4; i++) {
      const [x, y] = pd(R, 0.05), rx = 0.9 + R() * 1.4, ry = rx * 0.58, col = pick(R, tones);
      inner.push(ell(x + 0.4, y + 0.4, rx, ry, `fill="${C.ink}" opacity="0.4"`), ell(x, y, rx, ry, `fill="${col}"`), ell(x - rx * 0.3, y - ry * 0.35, rx * 0.35, ry * 0.3, `fill="${C.mist}" opacity="0.45"`));
    }
  },
  spill: { col: X.gravel1, shade: C.ink, specks: (R, x, y) => { const r = 0.8 + R() * 0.8; return ell(x, y, r, r * 0.58, `fill="${pick(R, [C.stone, mix(C.stone, C.dirt, 0.4)])}"`) + ell(x - r * 0.3, y - r * 0.2, r * 0.35, r * 0.25, `fill="${C.mist}" opacity="0.4"`); } },
};
MAT[2].gravel = {
  id: 'gravel', prio: 1, nv: 3, seed: 8300, base: X.gravel2, sideL: mix(C.dirt, C.ink, 0.45), sideR: mix(C.dirt, C.ink, 0.7), line: '#18120f',
  side: (R, d, sd) => { for (let k = 0; k < 3; k++) sd.push(`<path d="M0 ${20 + k * 4}L64 ${20 + k * 4}" stroke="${C.ink}" stroke-width="0.5" opacity="0.4"/>`); for (let i = 0; i < 5; i++) sd.push(ell(R() * 64, 22 + R() * (d + 4), 1.4, 0.6, `fill="${C.stone}" opacity="0.4"`)); },
  paint(R, v, inner) {
    blotch(R, inner, 6, C.dirt, 0.28); blotch(R, inner, 4, C.ink, 0.25);
    for (let k = 0; k < 4; k++) { // rachaduras ramificadas
      let [x, y] = pd(R, 0.1), dd = `M${f1(x)} ${f1(y)}`;
      for (let s = 0; s < 4; s++) { x += R() * 9 - 3; y += R() * 5 - 2; dd += `L${f1(x)} ${f1(y)}`; }
      inner.push(`<path d="${dd}" stroke="${C.ink}" stroke-width="0.55" fill="none" opacity="0.55" stroke-linejoin="round"/>`);
    }
    for (let i = 0; i < 6 + v; i++) { // lajes de pedra lascada
      const [x, y] = pd(R, 0.12), w = 3 + R() * 3.5, h = w * 0.5, col = pick(R, [C.stone, mix(C.stone, C.dirt, 0.35), dark(C.stone, 0.25)]);
      const pts = [[x - w, y], [x - w * 0.3, y - h], [x + w * 0.8, y - h * 0.6], [x + w, y + h * 0.3], [x, y + h]];
      inner.push(`<path d="${poly(pts)}" fill="${col}" stroke="${C.ink}" stroke-width="0.4" stroke-opacity="0.5" stroke-linejoin="round"/><path d="${poly([pts[0], pts[1], pts[2], [x, y]])}" fill="${C.mist}" opacity="0.18"/>`);
    }
    for (let i = 0; i < 18; i++) { const [x, y] = pd(R, 0.05); inner.push(ell(x, y, 0.4, 0.3, `fill="${C.stone}" opacity="0.7"`)); }
  },
  spill: { col: X.gravel2, shade: C.ink, specks: (R, x, y) => R() < 0.4 ? `<path d="M${f1(x)} ${f1(y)}l2.4 -0.8l1 1.2z" fill="${C.stone}" opacity="0.85"/>` : ell(x, y, 0.4, 0.3, `fill="${C.stone}" opacity="0.8"`) },
};

// --- Agua
const waterSides = (col1, col2) => (R, d, sd) => { sd.push(`<rect x="0" y="16" width="64" height="${d + 20}" fill="${col1}" opacity="0.55"/>`); for (let k = 0; k < 2; k++) sd.push(`<path d="M0 ${22 + k * 4}L64 ${22 + k * 4}" stroke="${col2}" stroke-width="0.5" opacity="0.5"/>`); };
function ripples(R, inner, n, col, op) {
  for (let i = 0; i < n; i++) { const [x, y] = pd(R, 0.12), w = 3 + R() * 5; inner.push(`<path d="M${f1(x)} ${f1(y)}q${f1(w / 2)} ${f1(-w * 0.28)} ${f1(w)} 0" stroke="${col}" stroke-width="0.55" fill="none" opacity="${op}" stroke-linecap="round"/>`); }
}
MAT[1].shallow = {
  id: 'shallow', water: true, prio: 2, nv: 2, seed: 9100, base: X.shallow1, sideL: mix(X.deep1, C.ink, 0.3), sideR: mix(X.deep1, C.ink, 0.6), line: '#0e1118', hi: C.mist, hiOp: 0.07,
  side: waterSides(X.deep1, C.slate),
  paint(R, v, inner) {
    blotch(R, inner, 5, mix(C.mossD, C.ink, 0.2), 0.32); blotch(R, inner, 4, C.slate, 0.3);
    for (let i = 0; i < 5; i++) { const [x, y] = pd(R, 0.1); inner.push(ell(x, y, 1.1, 0.55, `fill="${mix(C.stone, C.dirt, 0.4)}" opacity="0.45"`)); }
    ripples(R, inner, 6 + v * 2, C.mist, 0.3);
    for (let i = 0; i < 2; i++) { const [x, y] = pd(R, 0.2); inner.push(ell(x, y, 0.5, 0.35, `fill="${C.mist}" opacity="0.75"`)); }
  },
  spill: { col: X.mud, shade: C.ink, specks: (R, x, y) => R() < 0.5 ? ell(x, y, 0.9, 0.45, `fill="${C.stone}" opacity="0.7"`) : ell(x, y, 0.8, 0.35, `fill="${X.shallow1}" opacity="0.6"`) },
};
MAT[1].deep = {
  id: 'deep', water: true, prio: 3, nv: 2, seed: 9300, base: X.deep1, sideL: mix(X.deep1, C.ink, 0.3), sideR: mix(X.deep1, C.ink, 0.6), line: '#0a0c12', hi: C.mist, hiOp: 0.05,
  side: waterSides(X.deep1, C.slate),
  paint(R, v, inner) {
    blotch(R, inner, 5, C.ink, 0.35); blotch(R, inner, 4, C.plum, 0.4); blotch(R, inner, 3, C.slate, 0.22);
    ripples(R, inner, 5 + v * 2, C.mist, 0.22);
    const [x, y] = pd(R, 0.25); inner.push(ell(x, y, 3.5, 1.3, `fill="${C.mist}" opacity="0.1"`), ell(x, y, 0.6, 0.4, `fill="${C.mist}" opacity="0.8"`));
  },
  spill: { col: X.deep1, shade: C.ink, specks: (R, x, y) => ell(x, y, 2.2, 0.7, `fill="${C.slate}" opacity="0.35"`) },
};
function streaks(R, inner, n, col, op) { // brilho em faixas alinhadas ao eixo iso
  for (let i = 0; i < n; i++) { const u = 0.1 + R() * 0.8, v = 0.1 + R() * 0.7, l = 0.06 + R() * 0.12; const [x0, y0] = pU(u, v), [x1, y1] = pU(u + l, v); inner.push(`<path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}" stroke="${col}" stroke-width="0.7" opacity="${op}" stroke-linecap="round"/>`); }
}
MAT[2].shallow = {
  id: 'shallow', water: true, prio: 2, nv: 2, seed: 9500, base: X.shallow2, sideL: mix(X.deep2, C.ink, 0.3), sideR: mix(X.deep2, C.ink, 0.6), line: '#0e0e16', hiOp: 0.07,
  side: waterSides(X.deep2, C.slate),
  paint(R, v, inner) {
    blotch(R, inner, 5, C.dirt, 0.24); blotch(R, inner, 4, C.slate, 0.3); blotch(R, inner, 2, C.mossD, 0.3);
    for (let i = 0; i < 9; i++) { const [x, y] = pd(R, 0.08); inner.push(ell(x, y, 1 + R() * 0.8, 0.5, `fill="${mix(C.stone, C.dirt, 0.5)}" opacity="0.5"`)); }
    streaks(R, inner, 7 + v * 2, C.mist, 0.35);
  },
  spill: { col: X.mud, shade: C.ink, specks: (R, x, y) => ell(x, y, 0.9, 0.45, `fill="${mix(C.stone, C.dirt, 0.5)}" opacity="0.75"`) },
};
MAT[2].deep = {
  id: 'deep', water: true, prio: 3, nv: 2, seed: 9700, base: X.deep2, sideL: mix(X.deep2, C.ink, 0.3), sideR: mix(X.deep2, C.ink, 0.6), line: '#0a0a12', hiOp: 0.05,
  side: waterSides(X.deep2, C.slate),
  paint(R, v, inner) {
    blotch(R, inner, 5, C.ink, 0.35); blotch(R, inner, 3, C.slate, 0.2); blotch(R, inner, 1, C.wine, 0.18);
    streaks(R, inner, 6 + v * 2, C.mist, 0.22);
    const [x, y] = pd(R, 0.25); inner.push(ell(x, y, 3, 1.2, `fill="${C.wine}" opacity="0.14"`));
  },
  spill: { col: X.deep2, shade: C.ink, specks: (R, x, y) => ell(x, y, 2, 0.6, `fill="${C.slate}" opacity="0.35"`) },
};

// --- Estrada e praca
const STN = [C.stone, mix(C.stone, C.plum, 0.3), mix(C.stone, C.dirt, 0.25), lite(C.stone, 0.12)];
function cobbles(R, inner, n, tonesArr, dm) {
  const c = 1 / n;
  for (let b = -1; b <= n; b++) for (let a = -1; a <= n; a++) {
    const u0 = (a + 0.5 * (((b % 2) + 2) % 2)) * c, v0 = b * c, g = 0.016, j = () => (R() - 0.5) * 0.04;
    const pts = [[u0 + g + j(), v0 + g + j()], [u0 + c - g + j(), v0 + g + j()], [u0 + c - g + j(), v0 + c - g + j()], [u0 + g + j(), v0 + c - g + j()]].map(([u, v]) => pU(u, v));
    const col = pick(R, tonesArr), dd = poly(pts);
    inner.push(`<path d="${dd}" fill="${col}" stroke="${col}" stroke-width="1.3" stroke-linejoin="round"/>`);
    const [cx, cy] = pU(u0 + c * 0.5, v0 + c * 0.5);
    inner.push(`<path d="M${f1(pts[3][0])} ${f1(pts[3][1])}L${f1(pts[2][0])} ${f1(pts[2][1])}L${f1(pts[1][0])} ${f1(pts[1][1])}" stroke="${C.ink}" stroke-width="0.7" opacity="${dm}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`);
    inner.push(ell(cx - 1.2, cy - 0.7, 1.5, 0.6, `fill="${C.mist}" opacity="0.2"`));
  }
}
function slabs(R, inner, rows, tonesArr, dm) {
  for (let b = 0; b < rows; b++) {
    let u = -R() * 0.3;
    while (u < 1) {
      const len = 0.28 + R() * 0.3, v0 = b / rows, v1 = (b + 1) / rows, g = 0.012, col = pick(R, tonesArr);
      const pts = [pU(Math.max(0, u) + g, v0 + g), pU(Math.min(1, u + len) - g, v0 + g), pU(Math.min(1, u + len) - g, v1 - g), pU(Math.max(0, u) + g, v1 - g)];
      inner.push(`<path d="${poly(pts)}" fill="${col}" stroke="${col}" stroke-width="0.8" stroke-linejoin="round"/>`);
      inner.push(`<path d="M${f1(pts[3][0])} ${f1(pts[3][1])}L${f1(pts[2][0])} ${f1(pts[2][1])}L${f1(pts[1][0])} ${f1(pts[1][1])}" stroke="${C.ink}" stroke-width="0.6" opacity="${dm}" fill="none"/>`);
      if (R() < 0.5) { const [x, y] = pU(u + len * R(), v0 + (v1 - v0) * 0.5); inner.push(ell(x, y, 1.3, 0.5, `fill="${C.mist}" opacity="0.16"`)); }
      u += len;
    }
  }
}
const roadSide = (R, d, sd) => { sd.push(`<path d="M0 21L32 37M64 21L32 37" fill="none" stroke="${C.ink}" stroke-width="0.5" opacity="0.35"/>`); for (let i = 0; i < 4; i++) sd.push(`<path d="M${f1(6 + R() * 52)} 22l0 ${d - 4}" stroke="${C.ink}" stroke-width="0.5" opacity="0.3"/>`); };
const spillStone = (col) => ({ col, shade: C.ink, specks: (R, x, y) => { const r = 0.9 + R() * 0.9; return ell(x, y, r, r * 0.55, `fill="${pick(R, STN)}"`) + ell(x - r * 0.3, y - r * 0.2, r * 0.3, r * 0.2, `fill="${C.mist}" opacity="0.35"`); } });
MAT[1].road = {
  id: 'road', prio: 2, nv: 3, seed: 6100, base: X.mortar, sideL: C.plum, sideR: C.stoneSideR, line: '#16141f', side: roadSide,
  paint(R, v, inner) { cobbles(R, inner, 5, STN.map((c) => mix(c, C.plum, 0.12)), 0.35); blotch(R, inner, 3, C.ink, 0.15); },
  spill: spillStone(mix(X.mortar, C.dirt, 0.5)),
};
MAT[2].road = {
  id: 'road', prio: 2, nv: 3, seed: 6300, base: X.mortar, sideL: C.plum, sideR: C.stoneSideR, line: '#16141f', side: roadSide,
  paint(R, v, inner) { slabs(R, inner, 4, STN.map((c) => mix(c, C.plum, 0.15)), 0.3); blotch(R, inner, 3, C.ink, 0.15); for (let i = 0; i < 2 + v; i++) { const [x, y] = pd(R, 0.1); inner.push(ell(x, y, 2, 0.7, `fill="${C.mossD}" opacity="0.55"`)); } },
  spill: spillStone(mix(X.mortar, C.dirt, 0.5)),
};
function medallion(inner, col, op) { const [cx, cy] = pU(0.5, 0.5); inner.push(ell(cx, cy, 13, 6.5, `fill="none" stroke="${col}" stroke-width="1" opacity="${op}"`), ell(cx, cy, 8, 4, `fill="none" stroke="${col}" stroke-width="0.6" opacity="${op * 0.8}"`), ell(cx, cy, 2, 1, `fill="${col}" opacity="${op}"`)); }
MAT[1].plaza = {
  id: 'plaza', prio: 3, nv: 2, seed: 6500, base: X.mortar, sideL: C.plum, sideR: C.stoneSideR, line: '#16141f', side: roadSide,
  paint(R, v, inner) {
    const A = lite(C.stone, 0.1), B = mix(C.stone, C.plum, 0.25);
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) {
      const g = 0.014, pts = [pU(a / 2 + g, b / 2 + g), pU((a + 1) / 2 - g, b / 2 + g), pU((a + 1) / 2 - g, (b + 1) / 2 - g), pU(a / 2 + g, (b + 1) / 2 - g)], col = (a + b) % 2 ? B : A;
      inner.push(`<path d="${poly(pts)}" fill="${col}" stroke="${col}" stroke-width="0.8" stroke-linejoin="round"/><path d="M${f1(pts[3][0])} ${f1(pts[3][1])}L${f1(pts[2][0])} ${f1(pts[2][1])}L${f1(pts[1][0])} ${f1(pts[1][1])}" stroke="${C.ink}" stroke-width="0.6" opacity="0.3" fill="none"/>`);
    }
    blotch(R, inner, 4, C.mist, 0.08);
    if (v === 1) medallion(inner, C.gold, 0.55);
  },
  spill: spillStone(mix(X.mortar, C.dirt, 0.5)),
};
MAT[2].plaza = {
  id: 'plaza', prio: 3, nv: 2, seed: 6700, base: X.mortar, sideL: C.plum, sideR: C.stoneSideR, line: '#16141f', side: roadSide,
  paint(R, v, inner) { // trancado (basket weave)
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) {
      const horiz = (a + b) % 2 === 0;
      for (let k = 0; k < 3; k++) {
        const g = 0.012, u0 = a / 2, v0 = b / 2, col = pick(R, [lite(C.stone, 0.1), mix(C.stone, C.plum, 0.2), C.stone]);
        const [uu0, uu1, vv0, vv1] = horiz ? [u0, u0 + 0.5, v0 + k / 6, v0 + (k + 1) / 6] : [u0 + k / 6, u0 + (k + 1) / 6, v0, v0 + 0.5];
        const pts = [pU(uu0 + g, vv0 + g), pU(uu1 - g, vv0 + g), pU(uu1 - g, vv1 - g), pU(uu0 + g, vv1 - g)];
        inner.push(`<path d="${poly(pts)}" fill="${col}" stroke="${col}" stroke-width="0.7" stroke-linejoin="round"/><path d="M${f1(pts[3][0])} ${f1(pts[3][1])}L${f1(pts[2][0])} ${f1(pts[2][1])}L${f1(pts[1][0])} ${f1(pts[1][1])}" stroke="${C.ink}" stroke-width="0.5" opacity="0.3" fill="none"/>`);
      }
    }
    if (v === 1) { const [cx, cy] = pU(0.5, 0.5); inner.push(ell(cx, cy, 6, 3, `fill="${C.ink}" stroke="${C.iron}" stroke-width="0.8"`)); for (let k = -2; k <= 2; k++) inner.push(`<path d="M${cx + k * 2} ${f1(cy - 2.2 + Math.abs(k) * 0.3)}L${cx + k * 2} ${f1(cy + 2.2 - Math.abs(k) * 0.3)}" stroke="${C.iron}" stroke-width="0.6"/>`); }
  },
  spill: spillStone(mix(X.mortar, C.dirt, 0.5)),
};

// --- Bloco de rocha (64x62, ancora (32,36)): topo elevado 20 px (2 camadas de 10) acima do plano do chao
function rockBlock(style, variant) {
  const R = rng((style === 1 ? 4100 : 4300) + variant * 77);
  const H = 30; // 20 visiveis acima do chao + 10 de profundidade
  const left = `M0 16L32 32L32 ${32 + H}L0 ${16 + H}Z`, right = `M64 16L32 32L32 ${32 + H}L64 ${16 + H}Z`;
  const g = [];
  const sideLc = mix(C.plum, C.stone, 0.32), sideRc = mix(C.stoneSideR, C.stone, 0.12), line = '#16141f';
  g.push(`<path d="${left}" fill="${sideLc}"/><path d="${right}" fill="${sideRc}"/>`);
  const sid = nid('s'), sd = [];
  if (style === 1) { // alvenaria em fiadas
    for (const [y0] of [[16 + 10], [16 + 20]]) sd.push(`<path d="M0 ${y0}L32 ${y0 + 16}L64 ${y0}" fill="none" stroke="${C.ink}" stroke-width="0.6" opacity="${y0 === 26 ? 0.55 : 0.35}"/>`);
    for (let row = 0; row < 3; row++) for (const sgn of [-1, 1]) for (let k = 0; k < 3; k++) {
      const off = (row % 2) * 5 + R() * 4, x = sgn < 0 ? 4 + k * 10 + off : 34 + k * 10 + off; if (x > 62) continue;
      const yy = (sgn < 0 ? 16 + x / 2 : 32 - (x - 32) / 2) + row * 10; sd.push(`<path d="M${f1(x)} ${f1(yy)}l0 10" stroke="${C.ink}" stroke-width="0.6" opacity="0.4"/>`);
    }
    for (let i = 0; i < 6; i++) sd.push(ell(R() * 64, 20 + R() * 30, 1.8, 0.8, `fill="${C.ink}" opacity="0.22"`));
  } else { // rocha bruta: fissuras verticais, lascas e musgo
    for (let k = 0; k < 6; k++) { const x = 3 + R() * 58; sd.push(`<path d="M${f1(x)} ${f1(18 + R() * 10)}l${f1(R() * 3 - 1.5)} ${f1(10 + R() * 14)}l${f1(R() * 3 - 1.5)} ${f1(4 + R() * 6)}" stroke="${C.ink}" stroke-width="${f1(0.6 + R() * 0.5)}" fill="none" opacity="0.55" stroke-linejoin="round"/>`); }
    for (let i = 0; i < 9; i++) { const x = R() * 64, y = 22 + R() * 28; sd.push(`<path d="${poly([[x, y], [x + 4 + R() * 3, y - 1], [x + 3, y + 2.5]])}" fill="${C.ink}" opacity="0.25"/>`); }
    for (let i = 0; i < 3; i++) sd.push(ell(R() * 64, 21 + R() * 8, 4 + R() * 3, 1.3, `fill="${C.mossD}" opacity="0.7"`));
    sd.push(`<path d="M0 26L32 42L64 26" fill="none" stroke="${C.ink}" stroke-width="0.6" opacity="0.4"/>`);
  }
  sd.push(`<rect x="0" y="16" width="32" height="${H + 20}" fill="${C.mist}" opacity="0.09"/>`);
  g.push(`<clipPath id="${sid}"><path d="${left}"/><path d="${right}"/></clipPath><g clip-path="url(#${sid})">${sd.join('')}</g>`);
  g.push(`<path d="M0 16L0 ${16 + H}L32 ${32 + H}L64 ${16 + H}L64 16" fill="none" stroke="${line}" stroke-width="0.7" stroke-opacity="0.75" stroke-linejoin="round"/>`);
  g.push(`<path d="M32 32L32 ${32 + H}" stroke="${line}" stroke-width="0.7" stroke-opacity="0.65"/>`);
  const inner = [`<rect width="64" height="34" fill="${style === 1 ? mix(C.stone, C.plum, 0.1) : mix(C.stone, C.plum, 0.2)}"/>`];
  blotch(R, inner, 6, C.mist, 0.12); blotch(R, inner, 5, C.plum, 0.3);
  if (style === 1) {
    inner.push(`<path d="M16 8L48 24M48 8L16 24M32 0L32 32" stroke="${line}" stroke-width="0.5" opacity="0.4"/>`);
    inner.push(`<path d="M${22 + variant * 4} 9l5 3l-2 3" stroke="${line}" stroke-width="0.5" fill="none" opacity="0.5"/>`);
  } else {
    for (let i = 0; i < 4; i++) { const [x, y] = pd(R, 0.22), w = 4 + R() * 3; inner.push(`<path d="${poly([[x - w, y + 1], [x - w * 0.4, y - 3.5], [x + w * 0.7, y - 2.5], [x + w, y + 1.5], [x, y + 3]])}" fill="${mix(C.stone, C.plum, 0.1)}" stroke="${line}" stroke-width="0.5" stroke-opacity="0.6" stroke-linejoin="round"/><path d="${poly([[x - w, y + 1], [x - w * 0.4, y - 3.5], [x + w * 0.1, y - 2.8], [x - w * 0.2, y + 1]])}" fill="${C.mist}" opacity="0.22"/>`); }
    inner.push(ell(19, 17, 4, 1.4, `fill="${C.mossD}" opacity="0.65"`));
  }
  inner.push(`<path d="M0 16L32 0L64 16L32 25Z" fill="${C.mist}" opacity="0.1"/><path d="M64 16L32 32L0 16L32 25Z" fill="${C.ink}" opacity="0.14"/>`);
  const cid = nid('c');
  g.push(`<clipPath id="${cid}"><path d="${TOP}"/></clipPath><g clip-path="url(#${cid})">${inner.join('')}</g>`);
  return S(64, 62, g.join(''));
}
MAT[1].block = { id: 'block', block: true, prio: 5, nv: 2, svg: (v) => rockBlock(1, v), spill: { col: C.ink, op: 0.34, shade: C.ink, noSpecks: true } };
MAT[2].block = { id: 'block', block: true, prio: 5, nv: 2, svg: (v) => rockBlock(2, v), spill: { col: C.ink, op: 0.34, shade: C.ink, noSpecks: true } };

// ---------------------------------------------------------------- transicoes (overlay 64x42)
const EDGES = { ne: [[32, 0], [64, 16]], nw: [[0, 16], [32, 0]], sw: [[0, 16], [32, 32]], se: [[32, 32], [64, 16]] };
function overlaySvg(self, dirs, seed) {
  const R = rng(seed), inner = [];
  for (const [dir, nb] of Object.entries(dirs)) {
    const [a, b] = EDGES[dir], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ix = 32 - mx, iy = 16 - my;
    const pt = (t, s = 0) => [a[0] + (b[0] - a[0]) * t + ix * s, a[1] + (b[1] - a[1]) * t + iy * s];
    if (self.water && !nb.water) { // espuma fina na borda da agua
      const [p0, p1] = [pt(0, 0.1), pt(1, 0.1)];
      inner.push(`<path d="M${f1(p0[0])} ${f1(p0[1])}L${f1(p1[0])} ${f1(p1[1])}" stroke="${C.mist}" stroke-width="0.7" opacity="0.28"/>`);
      continue;
    }
    const sp = nb.spill, base = sp.col, N = 12, widths = [];
    const wBase = nb.block ? 0.28 : 0.34;
    for (let k = 0; k <= N; k++) { const t = k / N; widths.push(wBase * (0.45 + 0.55 * Math.sin(Math.PI * t)) * (0.75 + R() * 0.5)); }
    let dd = `M${f1(pt(0)[0] - ix * 0.02)} ${f1(pt(0)[1] - iy * 0.02)}`;
    for (let k = 0; k <= N; k++) { const p = pt(k / N, -0.04); dd += `L${f1(p[0])} ${f1(p[1])}`; }
    for (let k = N; k >= 0; k--) { const p = pt(k / N, widths[k]); dd += `L${f1(p[0])} ${f1(p[1])}`; }
    const op = sp.op ?? 1;
    if (!nb.block) { // sombra/contorno externo da mancha
      let sh = ''; for (let k = 0; k <= N; k++) { const p = pt(k / N, widths[k] + 0.06); sh += `${k ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`; }
      inner.push(`<path d="${sh}" stroke="${sp.shade}" stroke-width="1.1" fill="none" opacity="0.3" stroke-linejoin="round"/>`);
    }
    inner.push(`<path d="${dd}Z" fill="${base}" opacity="${op}" stroke="${base}" stroke-width="0.6" stroke-opacity="${op}" stroke-linejoin="round"/>`);
    if (!sp.noSpecks) for (let k = 0; k < 4; k++) { const t = 0.12 + (k + R() * 0.7) * 0.22, p = pt(t, widths[Math.round(t * N)] * (0.45 + R() * 0.5)); inner.push(sp.specks(R, p[0], p[1])); }
  }
  const cid = nid('c');
  return S(TW, TH, `<clipPath id="${cid}"><path d="${TOP}"/></clipPath><g clip-path="url(#${cid})">${inner.join('')}</g>`);
}
function needsOverlay(self, nb) {
  if (!nb || nb.id === self.id) return false;
  if (self.block) return false;
  if (self.water && !nb.water) return true;
  return nb.prio > self.prio;
}

// ---------------------------------------------------------------- decoracoes
const shadowEll = (cx, cy, rx, ry, op = 0.35) => ell(cx, cy, rx, ry, `fill="${C.ink}" opacity="${op}"`);
function shp(d, fill, bb, o = {}) { // cel-shading: luz a esquerda, sombra a direita, contorno tonal
  const id = nid('k'), [x0, y0, x1, y1] = bb, w = x1 - x0, line = o.line ?? tone(fill), lw = o.lw ?? 0.8;
  return `<path d="${d}" fill="${fill}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">` +
    `<path d="M${f1(x0 + w * 0.6)} ${y0 - 2}L${x1 + 2} ${y0 - 2}L${x1 + 2} ${y1 + 2}L${f1(x0 + w * 0.42)} ${y1 + 2}Z" fill="${o.sh ?? dark(fill)}" opacity="${o.shOp ?? 0.6}"/>` +
    `<path d="M${x0 - 2} ${y0 - 2}L${f1(x0 + w * 0.3)} ${y0 - 2}L${f1(x0 + w * 0.14)} ${y1 + 2}L${x0 - 2} ${y1 + 2}Z" fill="${lite(fill, 0.5)}" opacity="${o.hlOp ?? 0.28}"/>${o.extra ?? ''}</g>` +
    `<path d="${d}" fill="none" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
}
const quad = (pts, fill, line = tone(fill), lw = 0.7) => `<path d="${poly(pts)}" fill="${fill}" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
function isoBox(cx, cy, hw, h, cols, planks = true) { // cx,cy = centro da base; hw = meia largura em x
  const hd = hw / 2, N = [cx, cy - h - hd], E = [cx + hw, cy - h], Sx = [cx, cy - h + hd], W = [cx - hw, cy - h];
  const Wb = [cx - hw, cy], Sb = [cx, cy + hd], Eb = [cx + hw, cy];
  let s = quad([W, Sx, Sb, Wb], cols.l) + quad([Sx, E, Eb, Sb], cols.r) + quad([N, E, Sx, W], cols.t);
  if (planks) {
    for (let k = 1; k < 3; k++) { const y = h * k / 3; s += `<path d="M${cx - hw} ${f1(cy - y)}L${cx} ${f1(cy - y + hd)}" stroke="${tone(cols.l)}" stroke-width="0.5" opacity="0.7"/><path d="M${cx} ${f1(cy - y + hd)}L${cx + hw} ${f1(cy - y)}" stroke="${tone(cols.r)}" stroke-width="0.5" opacity="0.7"/>`; }
  }
  return s;
}
const WOOD = { t: C.woodL, l: C.woodM, r: C.woodD };
const IR = C.iron;

// Lampioes (32x64, ancora (16,60))
function lampPost(style) {
  const g = [shadowEll(16, 60, 8, 2.6)];
  const glow = (x, y, r) => ell(x, y, r * 1.9, r * 1.9, `fill="${C.gold}" opacity="0.1"`) + ell(x, y, r * 1.3, r * 1.3, `fill="${C.gold}" opacity="0.14"`);
  if (style === 1) { // poste de ferro com braco curvo e lanterna pendurada
    g.push(glow(24, 22, 6));
    g.push(`<path d="M9 60L10.5 55L21.5 55L23 60Z" fill="${tone(IR, 0.3)}" stroke="${tone(IR)}" stroke-width="0.7" stroke-linejoin="round"/>`);
    g.push(shp('M13 55L14 50L18 50L19 55Z', IR, [13, 50, 19, 55]));
    g.push(shp('M14.6 50L15 14Q15 9 20 8L25 8.2L25 10.2L21 10.2Q17 10.5 17.2 14L17.4 50Z', IR, [14, 8, 25, 50], { hlOp: 0.2 }));
    g.push(`<path d="M17 38Q22 36 24 28" stroke="${tone(IR)}" stroke-width="0.8" fill="none"/><circle cx="16" cy="13" r="1.7" fill="${C.gold}" stroke="${tone(C.gold)}" stroke-width="0.5"/>`);
    g.push(`<path d="M24.6 10L24.6 14" stroke="${tone(IR)}" stroke-width="0.7"/>`);
    g.push(shp('M24.6 13.5L28.6 17L28.6 19L20.6 19L20.6 17Z', tone(IR, 0.1), [20, 13, 29, 19]));
    g.push(shp('M21.4 19L27.8 19L27.8 27L21.4 27Z', C.gold, [21, 19, 28, 27], { line: tone(IR), shOp: 0.5, hlOp: 0.4 }));
    g.push(`<path d="M24.6 19L24.6 27M22.9 19L22.9 27M26.3 19L26.3 27" stroke="${tone(IR)}" stroke-width="0.5"/>`);
    g.push(shp('M21 27L28.2 27L26.8 29.4L22.4 29.4Z', tone(IR, 0.1), [21, 27, 28, 29.4]));
  } else { // poste reto com lanterna-gaiola no topo e fita vinho
    g.push(glow(16, 14, 6.5));
    g.push(shp('M8.5 60L10 55L22 55L23.5 60Z', mix(C.stone, C.plum, 0.3), [8, 55, 24, 60]));
    g.push(shp('M12 55L13 50L19 50L20 55Z', mix(C.stone, C.plum, 0.3), [12, 50, 20, 55]));
    g.push(shp('M14.8 50L15.2 22L16.8 22L17.2 50Z', IR, [14, 22, 18, 50], { hlOp: 0.2 }));
    g.push(`<path d="M12 38L20 38M13 34L19 34" stroke="${tone(IR)}" stroke-width="0.8" stroke-linecap="round"/><path d="M13 24Q16 27 19 24" stroke="${tone(IR)}" stroke-width="0.9" fill="none"/>`);
    g.push(`<path d="M17 36Q22 37 21 45L22.4 43.6L22.8 47L20 45.4Q20.2 40 17 38Z" fill="${C.wine}" stroke="${tone(C.wine)}" stroke-width="0.5" stroke-linejoin="round"/>`);
    g.push(shp('M11 23L21 23L20 21.5L12 21.5Z', tone(IR, 0.1), [11, 21, 21, 23]));
    g.push(shp('M12.4 21.5L19.6 21.5L19.6 10.5L12.4 10.5Z', C.gold, [12, 10, 20, 22], { line: tone(IR), shOp: 0.5, hlOp: 0.4 }));
    g.push(`<path d="M16 10.5L16 21.5M12.4 16L19.6 16" stroke="${tone(IR)}" stroke-width="0.55"/>`);
    g.push(shp('M10.6 10.5L21.4 10.5L16 4.2Z', tone(IR, 0.1), [10, 4, 22, 11]));
    g.push(`<path d="M16 4.2L16 1.6" stroke="${tone(IR)}" stroke-width="0.8" stroke-linecap="round"/><circle cx="16" cy="1.8" r="0.9" fill="${C.gold}"/>`);
  }
  return S(32, 64, g.join(''));
}
function barrel(style) {
  const g = [shadowEll(16, 28, style === 1 ? 9 : 11, 2.8)];
  if (style === 1) {
    g.push(shp('M8 9Q5.6 18 8 26Q16 29 24 26Q26.4 18 24 9Q16 7 8 9Z', C.woodM, [5, 7, 27, 29], { hlOp: 0.25 }));
    for (const y of [12, 23]) g.push(`<path d="M${y === 12 ? 7.2 : 6.6} ${y}Q16 ${y + 2.4} ${y === 12 ? 24.8 : 25.4} ${y}" stroke="${IR}" stroke-width="1.5" fill="none"/><path d="M${y === 12 ? 7.2 : 6.6} ${y - 0.4}Q16 ${y + 2} ${y === 12 ? 24.8 : 25.4} ${y - 0.4}" stroke="${lite(IR, 0.3)}" stroke-width="0.4" fill="none" opacity="0.6"/>`);
    g.push(`<path d="M12.6 8.4Q12 18 12.8 27.6M19.4 8.4Q20 18 19.2 27.6" stroke="${C.woodD}" stroke-width="0.5" fill="none" opacity="0.8"/>`);
    g.push(ell(16, 9, 8, 2.7, `fill="${C.woodL}" stroke="${tone(C.woodL)}" stroke-width="0.7"`), `<path d="M10 8.4Q16 7.6 22 8.4M9.6 9.8Q16 10.8 22.4 9.8" stroke="${C.woodD}" stroke-width="0.5" opacity="0.7" fill="none"/>`, ell(13, 8.4, 2.6, 0.7, `fill="${C.mist}" opacity="0.18"`));
  } else { // tonel deitado com torneira e mancha vinho
    g.push(shp('M4 12Q3 19 4.4 26Q16 28.6 27.6 26Q29 19 28 12Q16 9.6 4 12Z', C.woodL, [3, 10, 29, 28], { hlOp: 0.3 }));
    for (const x of [9, 23]) g.push(`<path d="M${x} ${x === 9 ? 11.4 : 11.2}Q${x - 0.8} 19 ${x} ${x === 9 ? 26.6 : 26.8}" stroke="${IR}" stroke-width="1.5" fill="none"/>`);
    g.push(`<path d="M13 10.6Q12.4 19 13 27M17 10.4Q17 19 17 27.4M21 10.6Q21.6 19 21 27" stroke="${C.woodD}" stroke-width="0.5" fill="none" opacity="0.7"/>`);
    g.push(ell(4.4, 19, 2, 7, `fill="${C.woodM}" stroke="${tone(C.woodM)}" stroke-width="0.7"`), ell(4.2, 19, 1, 4.5, `fill="none" stroke="${C.woodD}" stroke-width="0.5"`));
    g.push(`<path d="M23 21L28.8 21L28.8 23.2L23 23.2Z" fill="${IR}" stroke="${tone(IR)}" stroke-width="0.5"/><path d="M28.4 23.2L28.4 27" stroke="${C.wine}" stroke-width="1.3" opacity="0.8"/>`);
    g.push(ell(25.6, 28, 3, 0.9, `fill="${C.wine}" opacity="0.55"`));
  }
  return S(32, 32, g.join(''));
}
function crate(style) {
  const g = [shadowEll(16, 28, style === 1 ? 12 : 12, 3.4)];
  if (style === 1) {
    g.push(isoBox(16, 26, 11, 14, WOOD));
    g.push(`<path d="M5 12L16 26.2L16 21L5 6.8Z" fill="none"/><path d="M5.6 14.6L15.4 24.4M15.4 14.6L5.6 24.4" stroke="${C.woodD}" stroke-width="1.2" opacity="0.8"/>`);
    g.push(`<path d="M18 17L27 12.6M18 24L27 19.6" stroke="${C.ink}" stroke-width="0.5" opacity="0.4"/>`);
    g.push(`<path d="M10 7.5L16 10.5L22 7.5L16 4.5Z" fill="none" stroke="${C.woodD}" stroke-width="0.6" opacity="0.8"/>`);
  } else { // duas caixas empilhadas com cintas de ferro e uma fresta escura
    g.push(isoBox(15, 26, 10, 11, WOOD, false));
    for (const k of [0.3, 0.7]) g.push(`<path d="M${5 + 0} ${26 - 11 * k}L15 ${31 - 11 * k}" stroke="${IR}" stroke-width="1.3"/><path d="M15 ${31 - 11 * k}L25 ${26 - 11 * k}" stroke="${tone(IR)}" stroke-width="1.3"/>`);
    g.push(isoBox(18, 15, 7, 8, { t: lite(C.woodL, 0.1), l: C.woodM, r: C.woodD }, false));
    g.push(`<path d="M11 8L18 11.5" stroke="${C.ink}" stroke-width="1.4" opacity="0.55"/><path d="M11 6.8L18 10.4" stroke="${IR}" stroke-width="0.9"/>`);
  }
  return S(32, 32, g.join(''));
}
function sign(style) { // placa de madeira (32x40, ancora (16,36))
  const g = [shadowEll(16, 36, 7, 2.2)];
  if (style === 1) { // placa pendurada em braco
    g.push(shp('M14.4 36L14.8 5L17.2 5L17.6 36Z', C.woodM, [14, 5, 18, 36]));
    g.push(shp('M14.6 7L28 7L28 9L14.6 9.4Z', C.woodM, [14, 7, 28, 9.4]));
    g.push(`<path d="M16.8 9.4L18 15M26.4 9L25.2 15" stroke="${IR}" stroke-width="0.7"/>`);
    g.push(shp('M16.4 15L27.2 15L27.2 27L16.4 27Z', C.woodL, [16, 15, 27, 27], { shOp: 0.5 }));
    g.push(`<path d="M17.4 19.4L26.2 19.4M17.4 22.4L26.2 22.4" stroke="${C.woodD}" stroke-width="0.5" opacity="0.8"/>`);
    g.push(`<path d="M21.8 16.6L24.2 19.5L21.8 22.4L19.4 19.5Z" fill="${C.gold}" stroke="${tone(C.gold)}" stroke-width="0.5"/>`);
    g.push(`<path d="M10 36Q9 32 12 30M20 36Q22 32 18.5 30" stroke="${C.mossD}" stroke-width="1" fill="none"/>`);
  } else { // poste com duas tabuas de seta
    g.push(shp('M14.2 36L14.6 4L17.4 4L17.8 36Z', C.woodD, [14, 4, 18, 36]));
    g.push(shp('M5 7L22 7L26.6 10.6L22 14.2L5 14.2Z', C.woodL, [5, 7, 27, 14.2], { shOp: 0.5 }));
    g.push(shp('M27 17L10 17L5.4 20.6L10 24.2L27 24.2Z', mix(C.woodL, C.woodM, 0.4), [5, 17, 27, 24.2], { shOp: 0.5 }));
    g.push(`<path d="M8 10.6L19 10.6M12 20.6L24 20.6" stroke="${C.woodD}" stroke-width="0.5" opacity="0.8"/>`);
    for (const [x, y] of [[7.2, 10.6], [21, 10.6], [24.6, 20.6], [9.4, 20.6]]) g.push(`<circle cx="${x}" cy="${y}" r="0.7" fill="${C.gold}"/>`);
    g.push(`<path d="M11 36l1.2 -3M20 36l-1 -2.6" stroke="${C.mossL}" stroke-width="0.8"/>`);
  }
  return S(32, 40, g.join(''));
}
// Decoracao de floresta (32x40, ancora (16,36))
function thicket(style) {
  const g = [shadowEll(16, 36, style === 1 ? 12 : 10, 3.2)];
  if (style === 1) { // arbusto denso e escuro
    const L0 = mix(C.mossD, C.ink, 0.45), L1 = mix(C.mossD, C.ink, 0.15);
    const bl = [[10, 29, 7.5], [22, 29, 7.5], [16, 31, 6.5], [7, 22, 6], [25, 22, 6], [16, 20, 8.5], [11, 14, 6], [21, 13, 6.2], [16, 8, 5.4]];
    const cs = bl.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"`);
    const id = nid('f'), line = tone(L0, 0.8);
    g.push(`<path d="M13 34L12 26M19 34L20 25M16 34L16 28" stroke="${C.bark}" stroke-width="1.8"/>`);
    g.push(cs.map((c) => `${c} fill="${line}" stroke="${line}" stroke-width="1.5"/>`).join('') + cs.map((c) => `${c} fill="${L0}"/>`).join(''));
    g.push(`<clipPath id="${id}">${cs.map((c) => `${c}/>`).join('')}</clipPath><g clip-path="url(#${id})">` +
      bl.map(([x, y, r], i) => ell(x - r * 0.3, y - r * 0.35, r * 0.6, r * 0.45, `fill="${i % 2 ? L1 : mix(L1, C.mossL, 0.25)}" opacity="${i % 2 ? 0.85 : 0.6}"`)).join('') +
      `<path d="M18 0L40 0L40 40L14 40Z" fill="${C.ink}" opacity="0.28"/>` + `</g>`);
    for (const [x, y] of [[11, 24], [20, 17], [17, 27], [24, 25]]) g.push(`<circle cx="${x}" cy="${y}" r="1" fill="${C.wine}"/><circle cx="${x - 0.3}" cy="${y - 0.3}" r="0.3" fill="${C.mist}" opacity="0.7"/>`);
    g.push(`<path d="M6 17L11 19M25 12L29 9" stroke="${C.bark}" stroke-width="1.1" stroke-linecap="round"/>`);
  } else { // tronco grosso retorcido com raizes e oco
    const B1 = C.bark, B2 = mix(C.bark, C.woodM, 0.4);
    g.push(shp('M5 36Q8 33 10 28Q8 20 11 12Q10 6 14 2Q17 0.6 21 2Q24 6 22 12Q25 20 22 28Q24 33 28 36Q23 35.4 19 34Q16 35 13 34Q9 35.4 5 36Z', B1, [5, 0, 28, 36], { hlOp: 0.2, shOp: 0.65 }));
    g.push(`<path d="M12 8Q11 18 13 30M16 4Q15 16 17 30M20 8Q21 18 19 28" stroke="${C.ink}" stroke-width="0.6" fill="none" opacity="0.5" stroke-linecap="round"/>`);
    g.push(`<path d="M11 14L5 11L3 8M22 12L28 8L30 5" stroke="${tone(B1)}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M11 14L5 11L3 8M22 12L28 8L30 5" stroke="${B2}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    g.push(`<path d="M14.6 18Q13.4 21.4 14.6 25.4Q17.6 26.6 18.4 22.6Q18 19.4 14.6 18Z" fill="${C.ink}"/><path d="M14.6 18Q16.6 17.4 18 19.2" stroke="${C.mossD}" stroke-width="0.8" fill="none"/>`);
    g.push(ell(7, 7.6, 3.2, 1.6, `fill="${mix(C.mossD, C.ink, 0.2)}"`, -20), ell(29, 4.4, 3, 1.5, `fill="${mix(C.mossD, C.ink, 0.2)}"`, 20), ell(15, 3.6, 3, 1.3, `fill="${C.mossD}" opacity="0.8"`));
    g.push(`<path d="M7 35Q5 34 4 36M26 35Q28 34 29 36" stroke="${B1}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  }
  return S(32, 40, g.join(''));
}

// ---------------------------------------------------------------- registro de assets (classes CSS)
const css = [];
const classOf = new Map();
let cn = 0;
function regUri(key, uri) { if (!classOf.has(key)) { const c = `a${++cn}`; classOf.set(key, c); css.push(`.${c}{background-image:url(${uri})}`); } return classOf.get(key); }
const svgUri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const regSvg = (svg) => regUri(svg, svgUri(svg));
const pngCache = new Map();
const regPng = (p) => regUri(p, `data:image/png;base64,${(pngCache.get(p) ?? (pngCache.set(p, readFileSync(p).toString('base64')), pngCache.get(p)))}`);
const tileCache = new Map();
const tileSvgOf = (m, v) => { const k = `${m.seed}:${v}`; if (!tileCache.has(k)) tileCache.set(k, m.svg ? m.svg(v) : groundTile(m, v)); return tileCache.get(k); };
const baseClass = (m, v) => (m.png ? regPng(m.png(v)) : regSvg(tileSvgOf({ ...m, seed: m.seed ?? m.id }, v)));

// ---------------------------------------------------------------- mosaico 6x6
const PAD = 50, MW = 384, MH = 5 * 32 + TH + PAD + 6;
const PLAYER = join(APP, 'personagem', 'player_s.png'), GOBLIN = join(APP, 'inimigos', 'goblin_scout.png');
const DECOR_G = ['grass_tuft_1', 'grass_tuft_2', 'grass_tuft_3', 'grass_tuft_4', 'grass_flower_1', 'grass_flower_2'].map((n) => join(APP, 'decor', `${n}.png`));
function mosaic(rows, legend, scale, o = {}) {
  const N = rows.length, at = (i, j) => (i < 0 || j < 0 || i >= N || j >= rows[0].length ? null : legend[rows[i][j]]);
  const cells = []; for (let i = 0; i < N; i++) for (let j = 0; j < rows[0].length; j++) cells.push([i, j]);
  cells.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  const parts = [], X0 = (rows[0].length - 1) * 32;
  const put = (cls, x, y, w, h) => `<div class="${cls}" style="left:${f1(x * scale)}px;top:${f1(y * scale)}px;width:${w * scale}px;height:${h * scale}px"></div>`;
  for (const [i, j] of cells) {
    const m = at(i, j), x = (j - i) * 32 + X0, y = (i + j) * 16 + PAD;
    const v = m.id === 'plaza' ? ((i * 2 + j) % 7 === 0 ? 1 : 0) : ((i * 7 + j * 3) % 3) % m.nv;
    if (m.block) {
      parts.push(put(baseClass(GRASS, v), x, y, TW, TH));
      parts.push(put(baseClass(m, (i + j) % 2), x, y - 20, 64, 62));
    } else {
      parts.push(put(baseClass(m, v), x, y, TW, TH));
      const dirs = {}; let key = '';
      for (const [dir, [di, dj]] of Object.entries({ ne: [-1, 0], nw: [0, -1], sw: [1, 0], se: [0, 1] })) { const nb = at(i + di, j + dj); if (needsOverlay(m, nb)) { dirs[dir] = nb; key += `${dir}${nb.id}`; } }
      if (key) { const seed = 3000 + i * 31 + j * 7, sv = overlaySvg(m, dirs, seed); parts.push(put(regSvg(sv), x, y, TW, TH)); }
    }
    const R = rng(9000 + i * 131 + j * 17);
    // decoracao sobre grama (aprovada) e sobre outros chaos
    if (m.id === 'grass') {
      const n = 2 + Math.floor(R() * 3), pts = [];
      for (let t = 0; pts.length < n && t < 40; t++) { const u = R() * 2 - 1, w = R() * 2 - 1; if (Math.abs(u) + Math.abs(w) > 0.82) continue; const px = u * 32, py = w * 16; if (pts.some((p) => Math.hypot(p[0] - px, (p[1] - py) * 2) < 10)) continue; pts.push([px, py]); }
      pts.sort((a, b) => a[1] - b[1]);
      for (const [px, py] of pts) { const r = R(), k = r < 0.1 ? 4 : r < 0.2 ? 5 : Math.floor(R() * 4); parts.push(put(regPng(DECOR_G[k]), x + 32 + px - 12, y + 16 + py - 22, 24, 24)); }
    }
    if (o.decor && o.decor.cells.includes(m.id) && R() < o.decor.p) {
      const px = (R() * 2 - 1) * 14, py = (R() * 2 - 1) * 6;
      parts.push(put(regSvg(o.decor.svg), x + 32 + px - 16, y + 16 + py - 36, 32, 40));
    }
    for (const it of o.items ?? []) if (it.i === i && it.j === j) parts.push(put(regSvg(it.svg), x + 32 + (it.dx ?? 0) - it.ax, y + 16 + (it.dy ?? 0) - it.ay, it.w, it.h));
    if (o.player && o.player[0] === i && o.player[1] === j) parts.push(put(regPng(PLAYER), x, y + 16 - 92, 64, 96));
    if (o.goblin && o.goblin[0] === i && o.goblin[1] === j) parts.push(put(regPng(GOBLIN), x, y + 16 - 60, 64, 64));
  }
  return `<div class="comp" style="width:${MW * scale}px;height:${MH * scale}px">${parts.join('')}</div>`;
}

// ---------------------------------------------------------------- temas
const LEG = (o, extra) => ({ g: GRASS, ...Object.fromEntries(Object.entries(extra).map(([k, name]) => [k, MAT[o][name]])) });
const THEMES = [
  {
    id: 'floresta', title: '1. Floresta sombria', note: 'Solo jogável escuro de terra e folhas (3 variações por opção) + arbusto/tronco denso 32x40 como decoração por cima (âncora no pé (16,36)). Transição: a floresta "vaza" para a borda da grama vizinha.',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'terra marrom-escura com folhas caídas (ouro velho e vinho) e gravetos; decoração: arbusto denso escuro com frutos vinho' : 'solo musgoso quase preto com raízes e agulhas; decoração: tronco grosso retorcido com oco e raízes',
      items: [...[0, 1, 2].map((v) => ({ name: `tile_forest_floor_${v + 1}`, svg: tileSvgOf(MAT[o].forest, v), w: 64, h: 42, k: 3 })), { name: 'decor_forest_thicket', svg: thicket(o), w: 32, h: 40, k: 4 }],
      mos: { rows: ['ggggfg', 'gggfff', 'ggffff', 'gfffff', 'gfffgg', 'gggggg'], legend: LEG(o, { f: 'forest' }), o: { decor: { cells: ['forest'], p: 0.3, svg: thicket(o) }, player: [3, 3], goblin: [1, 4] } },
    })),
  },
  {
    id: 'rocha', title: '2. Terra rochosa e pedra bruta', note: 'Cascalho jogável (3 variações) e bloco de pedra intransponível, 64x62 com 2 camadas (20 px acima do chão + 10 de profundidade), âncora no centro da base (32,36). Transição: sombra de contato do bloco sobre o chão; cascalho vaza para a grama.',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'cascalho de seixos soltos sobre terra; bloco de alvenaria bruta em fiadas com rachaduras' : 'terra seca rachada com lajes lascadas; bloco de rocha natural com fissuras verticais, lascas e musgo',
      items: [...[0, 1, 2].map((v) => ({ name: `tile_gravel_${v + 1}`, svg: tileSvgOf(MAT[o].gravel, v), w: 64, h: 42, k: 3 })), ...[0, 1].map((v) => ({ name: `tile_rock_block_${v + 1}`, svg: rockBlock(o, v), w: 64, h: 62, k: 3 }))],
      mos: { rows: ['gggggg', 'ggccgg', 'gcccRg', 'gccRRg', 'ggcRgg', 'gggggg'], legend: LEG(o, { c: 'gravel', R: 'block' }), o: { player: [3, 1], goblin: [1, 4] } },
    })),
  },
  {
    id: 'agua', title: '3. Água rasa e funda', note: 'Superfície escura gótica com brilho sutil; 2 variações cada. Rasa = atravessável (leito visível), funda = intransponível. Transições: lama + espuma na margem, banda escura funda sobre a rasa. Âncora do tile (32,16); sem animação nos esboços (o brilho pode ser animado em 2 quadros).',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'ondulações em arcos de névoa, rasa verde-ardósia com seixos, funda azul-tinta' : 'brilho em faixas alinhadas ao eixo isométrico, rasa com leito de lama e seixos, funda ameixa com reflexo vinho fraco',
      items: [...[0, 1].map((v) => ({ name: `tile_water_shallow_${v + 1}`, svg: tileSvgOf(MAT[o].shallow, v), w: 64, h: 42, k: 3 })), ...[0, 1].map((v) => ({ name: `tile_water_deep_${v + 1}`, svg: tileSvgOf(MAT[o].deep, v), w: 64, h: 42, k: 3 }))],
      mos: { rows: ['gggggg', 'ggssgg', 'gsddsg', 'gsddsg', 'ggsssg', 'gggggg'], legend: LEG(o, { s: 'shallow', d: 'deep' }), o: { player: [0, 3], goblin: [4, 1] } },
    })),
  },
  {
    id: 'estrada', title: '4. Estrada de pedra e praça', note: 'Estrada para ligar à cidade (3 variações) e piso de praça (2 variações). Estrada e praça compartilham o rejunte escuro. Transição: pedrinhas e rejunte vazam para a grama; só bordas retas (sem peças de curva/T).',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'paralelepípedo arredondado em fiadas deslocadas; praça de lajes grandes em xadrez de 2 tons, variação com medalhão de ouro' : 'lajes retangulares alinhadas com musgo nas juntas; praça em trançado (basket weave), variação com bueiro de ferro',
      items: [...[0, 1, 2].map((v) => ({ name: `tile_road_${v + 1}`, svg: tileSvgOf(MAT[o].road, v), w: 64, h: 42, k: 3 })), ...[0, 1].map((v) => ({ name: `tile_plaza_${v + 1}`, svg: tileSvgOf(MAT[o].plaza, v), w: 64, h: 42, k: 3 }))],
      mos: { rows: ['ggrggg', 'ggrggg', 'ggrggg', 'gppprr', 'gpppgg', 'ggrggg'], legend: LEG(o, { r: 'road', p: 'plaza' }), o: { player: [3, 2], goblin: [1, 2] } },
    })),
  },
  {
    id: 'cidade', title: '5. Decorações de cidade', note: 'Poste de lampião 32x64 (âncora (16,60)), barril 32x32 e caixote 32x32 (âncora (16,28)), placa de madeira 32x40 (âncora (16,36)). Mesma paleta; madeira/ferro/brasa já usados na Fase 4. Cena: praça da estrada da mesma opção.',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'lampião de ferro com braço curvo, barril em pé com aros, caixote com travessas em X, placa pendurada com losango de ouro' : 'poste reto com lanterna-gaiola e fita vinho, tonel deitado com torneira, pilha de 2 caixotes com cintas, poste com 2 setas',
      items: [{ name: 'decor_lamp_post', svg: lampPost(o), w: 32, h: 64, k: 4 }, { name: 'decor_barrel', svg: barrel(o), w: 32, h: 32, k: 4 }, { name: 'decor_crate', svg: crate(o), w: 32, h: 32, k: 4 }, { name: 'decor_sign', svg: sign(o), w: 32, h: 40, k: 4 }],
      mos: {
        rows: ['gggggg', 'gppppg', 'gppppg', 'gppppg', 'gppppg', 'gggggg'], legend: LEG(o, { p: 'plaza' }), o: {
          player: [3, 2], goblin: [4, 4],
          items: [
            { i: 1, j: 1, dx: -4, dy: 0, svg: lampPost(o), w: 32, h: 64, ax: 16, ay: 60 }, { i: 1, j: 4, dx: 4, dy: 2, svg: lampPost(o), w: 32, h: 64, ax: 16, ay: 60 },
            { i: 2, j: 3, dx: -2, dy: 2, svg: barrel(o), w: 32, h: 32, ax: 16, ay: 28 }, { i: 2, j: 3, dx: 9, dy: 3, svg: crate(o), w: 32, h: 32, ax: 16, ay: 28 },
            { i: 4, j: 1, dx: 0, dy: 2, svg: sign(o), w: 32, h: 40, ax: 16, ay: 36 }, { i: 4, j: 3, dx: 2, dy: 3, svg: barrel(o), w: 32, h: 32, ax: 16, ay: 28 },
          ],
        },
      },
    })),
  },
];

// ---------------------------------------------------------------- exportacao e folhas
async function main() {
  mkdirSync(OUT, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const png = async (svg, w, h, path) => {
    const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: w, height: h } });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.screenshot({ path, clip: { x: 0, y: 0, width: w, height: h }, omitBackground: true });
    await page.close();
  };
  const scaleSvg = (svg, k) => svg.replace(/width="(\d+)" height="(\d+)"/, (m, w, h) => `width="${w * k}" height="${h * k}"`);
  const sections = [];
  for (const T of THEMES) {
    let html = `<div class="sec" id="sec_${T.id}"><h3>${T.title}</h3><div class="note">${T.note}</div>`;
    for (const op of T.opts) {
      const dir = join(OUT, T.id, `opcao_${op.o}`); mkdirSync(dir, { recursive: true });
      for (const it of op.items) { writeFileSync(join(dir, it.name + '.svg'), it.svg); await png(it.svg, it.w, it.h, join(dir, it.name + '.png')); }
      const cards = op.items.map((it, i) => `<div class="it"><div class="cap">${op.o}.${i + 1} ${it.name}</div><div class="slot">${scaleSvg(it.svg, it.k)}</div></div>`).join('');
      const m1 = mosaic(op.mos.rows, op.mos.legend, 1, op.mos.o), m2 = mosaic(op.mos.rows, op.mos.legend, 2, op.mos.o);
      html += `<h4>Opção ${op.o}: ${op.desc}</h4><div class="row">${cards}</div><div class="row" style="align-items:flex-start"><div><div class="cap2">1x</div>${m1}</div><div><div class="cap2">2x</div>${m2}</div></div>`;
    }
    sections.push(html + '</div>');
  }
  const PAL = [['ink', C.ink], ['ameixa', C.plum], ['ardosia', C.slate], ['musgo esc.', C.mossD], ['musgo méd. #3f5e42', C.mossM], ['musgo claro', C.mossL], ['pedra', C.stone], ['vinho', C.wine], ['ouro', C.gold], ['nevoa', C.mist],
    ['terra #5a4632', C.dirt], ['folha #8a7440', C.leaf], ['folha vinho #6b3040', C.leafWine], ['madeira #7a5c40/#5a4632/#3a2c22', C.woodL], ['ferro #4a4e5e', C.iron], ['casca #3a2e36', C.bark],
    [`solo floresta ${X.forest1}/${X.forest2}`, X.forest1], [`raiz ${X.root}`, X.root], [`cascalho ${X.gravel1}/${X.gravel2}`, X.gravel1], [`lama ${X.mud}`, X.mud], [`água rasa ${X.shallow1}/${X.shallow2}`, X.shallow1], [`água funda ${X.deep1}/${X.deep2}`, X.deep1], [`rejunte ${X.mortar}`, X.mortar]];
  const pal = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;
  const head = `<h2>Mapa grande (Fase 6): tiles de mundo, 2 opções por tema</h2><div class="sub">Rótulo N.M = opção N, item M. Mosaicos 6x6 em 1x e 2x com grama, personagem e goblin aprovados (PNGs de assets/approved). Escala 2:1, luz alto-esquerda, contorno tonal fino, base lisa. Cores fora da paleta base: ver lista (derivadas por mistura da paleta).</div>${pal}`;
  const styleCss = `${css.join('')}body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:1260px}h2{color:#14121c;margin:0 0 4px}h3{font:bold 14px sans-serif;color:#fff;margin:16px 0 6px;background:#14121c;padding:3px 8px}h4{font:bold 12px sans-serif;margin:10px 0 4px;color:#14121c}
  .sub,.note{font:12px sans-serif;color:#14121c;margin-bottom:6px}.row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:8px}.it{border:2px solid #14121c;padding:6px 6px 4px;background:#6d727d}.cap{font:11px sans-serif;color:#fff;background:#14121c;margin:-6px -6px 4px;padding:1px 5px}.cap2{font:bold 11px sans-serif;color:#14121c;margin-bottom:2px}
  .slot{background:#6d727d;display:inline-block}.comp{position:relative;background:#6d727d;overflow:hidden}.comp div{position:absolute;background-size:100% 100%;background-repeat:no-repeat}
  .pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1300, height: 900 } });
  await page.setContent(`<html><head><style>${styleCss}</style></head><body><div class="sheet" id="sheet">${head}${sections.join('')}</div></body></html>`);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'folha.png') });
  for (const T of THEMES) { await page.locator(`#sec_${T.id}`).screenshot({ path: join(OUT, T.id, 'folha.png') }); }
  await browser.close();
  console.log('ok', join(OUT, 'folha.png'));
}
await main();
