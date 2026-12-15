// Esbocos dos biomas novos: PANTANO e CAVERNAS (tiles, recursos, criaturas, icones). 2 opcoes por tema.
// Uso: node tools/sketch_sheet/biomas.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/mundo/biomas/{folha.png, <tema>/folha.png, <tema>/opcao_N/<nome>.svg e .png (2x)}.
// NAO toca em assets/approved, data/ nem package.json. Sem texto na arte. Vetor reduzido (nao e pixel art desenhada a mao).
// Tiles: 64x42 logicos, ancora (32,16). Bloco de caverna 64x62, ancora (32,36). Recursos: ancora no pe. Criaturas 64x64 (pes (32,60)); golem 64x80 (pes (32,76)). Icones 32x32.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'mundo', 'biomas');
const APP = join(ROOT, 'assets', 'approved');
const TW = 64, TH = 42, DEPTH = 10;

// Paleta (docs/design/arte.md) + extras ja usados em esbocos aprovados
const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossM: '#3f5e42', mossL: '#5f7f4b', bladeL: '#7a9a5a',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
  earthL: '#3a2f2a', earthR: '#2a2222', dirt: '#5a4632', leaf: '#8a7440', woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22',
  iron: '#4a4e5e', leafGreen: '#46705a',
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const tone = (c, t = 0.7) => mix(c, C.ink, t);
// Cores novas dos biomas (derivadas por mistura da paleta; listadas na folha)
const X = {
  peat1: mix(mix(C.mossD, C.dirt, 0.3), C.ink, 0.5), peat2: mix(mix(C.mossD, C.dirt, 0.12), C.ink, 0.42),
  mud1: '#33281d', mud2: '#3a2f25',
  bog1: mix(mix(C.mossD, C.slate, 0.2), C.ink, 0.25), bog2: mix(mix(C.mossD, C.dirt, 0.3), C.ink, 0.3),
  bogDeep1: mix(C.mossD, C.ink, 0.65), bogDeep2: mix(mix(C.mossD, C.dirt, 0.2), C.ink, 0.7),
  cave1: mix(C.plum, C.ink, 0.4), cave2: mix(mix(C.stone, C.dirt, 0.35), C.ink, 0.66),
  crysL: '#6fa8e6', crysM: '#4a86cf', crysD: '#2f5aa6', crysT: '#c4e2ff', glow: '#6fb6ff',
  vioL: '#8f86ea', vioM: '#6a62c8', vioD: '#443d96', vioT: '#d6d2ff', vioGlow: '#8fa8ff',
  steel: '#9fb4d0', rust: '#8a4a36', peatD: '#3a2a20', peatL: '#5a4232', cattail: '#5a3a28',
  froG: '#4f6e3a', froBelly: '#a8b080', slimeG: '#4d7a56',
};

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const rng = (seed) => { seed = Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 0; const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); for (let k = 0; k < 4; k++) r(); return r; };
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const ell = (cx, cy, rx, ry, a, rot = 0) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${rot ? `transform="rotate(${f1(rot)} ${f1(cx)} ${f1(cy)})"` : ''} ${a}/>`;
const poly = (pts) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
const ellP = (cx, cy, rx, ry) => `M${f1(cx - rx)} ${f1(cy)}A${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx + rx)} ${f1(cy)}A${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx - rx)} ${f1(cy)}Z`;
const S = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block">${inner}</svg>`;
const pU = (u, v) => [32 + (u - v) * 32, (u + v) * 16];
const pd = (R, m = 0.08) => pU(m + R() * (1 - 2 * m), m + R() * (1 - 2 * m));
const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
const TOP = 'M32 0L64 16L32 32L0 16Z';
const seg = (p, q, col, w, op = 1) => `<path d="M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}" stroke="${col}" stroke-width="${w}" opacity="${op}" stroke-linecap="round" fill="none"/>`;
const quad = (pts, fill, line = tone(fill), lw = 0.7) => `<path d="${poly(pts)}" fill="${fill}" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
const shadowEll = (cx, cy, rx, ry, op = 0.35) => ell(cx, cy, rx, ry, `fill="${C.ink}" opacity="${op}"`);

// Forma com cel-shading (luz alto-esquerda, faixa de sombra a direita) + detalhes internos recortados + contorno
function body(d, base, shade, xCut, inner = '', o = {}) {
  const id = nid('b'), sw = o.sw ?? 1.2, line = o.line ?? C.ink;
  return `<path d="${d}" fill="${base}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">` +
    `<rect x="${xCut}" y="-20" width="140" height="220" fill="${shade}" opacity="${o.op ?? 0.5}"/>${inner}</g>` +
    (sw > 0 ? `<path d="${d}" fill="none" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round"/>` : '');
}
function shp(d, fill, bb, o = {}) { // cel-shading estilo props (mundo.mjs)
  const id = nid('k'), [x0, y0, x1, y1] = bb, w = x1 - x0, line = o.line ?? tone(fill), lw = o.lw ?? 0.8;
  return `<path d="${d}" fill="${fill}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">` +
    `<path d="M${f1(x0 + w * 0.6)} ${y0 - 2}L${x1 + 2} ${y0 - 2}L${x1 + 2} ${y1 + 2}L${f1(x0 + w * 0.42)} ${y1 + 2}Z" fill="${o.sh ?? dark(fill)}" opacity="${o.shOp ?? 0.6}"/>` +
    `<path d="M${x0 - 2} ${y0 - 2}L${f1(x0 + w * 0.3)} ${y0 - 2}L${f1(x0 + w * 0.14)} ${y1 + 2}L${x0 - 2} ${y1 + 2}Z" fill="${lite(fill, 0.5)}" opacity="${o.hlOp ?? 0.28}"/>${o.extra ?? ''}</g>` +
    `<path d="${d}" fill="none" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
}
function lump(cx, cy, rx, ry, R, n = 9, jit = 0.22) { // poligono irregular de pedra
  const pts = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + R() * 0.3, r = 1 - jit + R() * jit * 1.6; pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
  return poly(pts);
}
function isoBox(cx, cy, hw, h, cols) { // cx,cy = centro da base; hw = meia largura
  const hd = hw / 2, N = [cx, cy - h - hd], E = [cx + hw, cy - h], Sx = [cx, cy - h + hd], W = [cx - hw, cy - h];
  const Wb = [cx - hw, cy], Sb = [cx, cy + hd], Eb = [cx + hw, cy];
  return quad([W, Sx, Sb, Wb], cols.l, cols.line, 0.6) + quad([Sx, E, Eb, Sb], cols.r, cols.line, 0.6) + quad([N, E, Sx, W], cols.t, cols.line, 0.6);
}

// ---------------------------------------------------------------- tile base generico (igual a mundo.mjs)
function groundTile(m, variant) {
  const R = rng(m.seed + variant * 97);
  const d = DEPTH, g = [];
  const left = `M0 16L32 32L32 ${32 + d}L0 ${16 + d}Z`, right = `M64 16L32 32L32 ${32 + d}L64 ${16 + d}Z`;
  g.push(`<path d="${left}" fill="${m.sideL}"/><path d="${right}" fill="${m.sideR}"/>`);
  const sid = nid('s'), sd = [];
  m.side(R, d, sd, variant);
  sd.push(`<rect x="0" y="16" width="32" height="${d + 20}" fill="${C.mist}" opacity="0.07"/>`);
  g.push(`<clipPath id="${sid}"><path d="${left}"/><path d="${right}"/></clipPath><g clip-path="url(#${sid})">${sd.join('')}</g>`);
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
const blotch = (R, inner, n, col, op, sx = 1) => { for (let i = 0; i < n; i++) { const [x, y] = pd(R, 0.05); inner.push(ell(x, y, (6 + R() * 7) * sx, (2.5 + R() * 2.5) * sx, `fill="${col}" opacity="${op}"`, R() * 20 - 10)); } };
const earthSide = (extra) => (R, d, sd) => {
  for (let i = 0; i < 6; i++) sd.push(ell(3 + R() * 58, 22 + R() * (d + 6), 1.5, 0.7, `fill="${C.ink}" opacity="0.3"`));
  for (let i = 0; i < 3; i++) sd.push(ell(3 + R() * 58, 24 + R() * (d + 4), 0.7, 0.5, `fill="${C.dirt}" opacity="0.7"`));
  if (extra) extra(R, d, sd);
};
const waterSides = (col1, col2) => (R, d, sd) => { sd.push(`<rect x="0" y="16" width="64" height="${d + 20}" fill="${col1}" opacity="0.55"/>`); for (let k = 0; k < 2; k++) sd.push(`<path d="M0 ${22 + k * 4}L64 ${22 + k * 4}" stroke="${col2}" stroke-width="0.5" opacity="0.5"/>`); };
const tuftBlades = (R, inner, x, y, n, cols, len = 1.8, op = 0.75, w = 0.5) => { for (let q = 0; q < n; q++) inner.push(`<path d="M${f1(x + q * 0.7 - n * 0.35)} ${f1(y)}l${f1(R() * 1.8 - 0.9)} ${f1(-len * 0.6 - R() * len * 0.8)}" stroke="${pick(R, cols)}" stroke-width="${w}" opacity="${op}" stroke-linecap="round"/>`); };
function pad(inner, x, y, r, col, R) { // folha de vitoria-regia com entalhe
  const rx = r, ry = r * 0.5, na = R() * 6.28, pts = [[x, y]];
  for (let k = 0; k <= 16; k++) { const a = na + 0.28 + (k / 16) * (6.28 - 0.56); pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); }
  const dd = poly(pts);
  inner.push(`<path d="${dd}" fill="${col}" stroke="${tone(col, 0.6)}" stroke-width="0.5" stroke-linejoin="round"/><path d="${dd}" fill="${C.ink}" opacity="0.14" transform="translate(0.6 0.5)"/>`);
  inner.push(`<path d="M${f1(x)} ${f1(y)}L${f1(x + Math.cos(na + 1.5) * rx * 0.8)} ${f1(y + Math.sin(na + 1.5) * ry * 0.8)}M${f1(x)} ${f1(y)}L${f1(x + Math.cos(na + 3.4) * rx * 0.8)} ${f1(y + Math.sin(na + 3.4) * ry * 0.8)}" stroke="${tone(col, 0.5)}" stroke-width="0.35" opacity="0.7"/>`);
  inner.push(ell(x - r * 0.25, y - ry * 0.35, r * 0.35, ry * 0.2, `fill="${lite(col, 0.45)}" opacity="0.5"`));
}

// ---------------------------------------------------------------- materiais do pantano e da caverna
const MAT = { 1: {}, 2: {} };
// PANTANO: turfa musgosa
MAT[1].swamp = {
  id: 'swamp_floor', nv: 4, seed: 11100, base: X.peat1, sideL: C.earthL, sideR: C.earthR, line: '#121c16',
  side: earthSide((R, d, sd) => { for (let i = 0; i < 4; i++) sd.push(ell(4 + R() * 56, 20 + R() * 7, 2.4, 0.8, `fill="${C.mossD}" opacity="0.7"`)); }),
  paint(R, v, inner) {
    blotch(R, inner, 6, C.ink, 0.3); blotch(R, inner, 5, C.mossD, 0.5); blotch(R, inner, 3, C.dirt, 0.22);
    for (let i = 0; i < 9 + v * 2; i++) { const [x, y] = pd(R, 0.08); tuftBlades(R, inner, x, y, 4, [C.mossM, C.mossL, C.mossM]); }
    for (let i = 0; i < 1 + (v % 2); i++) { const [x, y] = pd(R, 0.22), r = 3.2 + R() * 2; inner.push(ell(x, y, r, r * 0.42, `fill="${C.ink}" opacity="0.5"`), ell(x - 0.5, y - 0.3, r * 0.65, r * 0.2, `fill="${X.bog1}" opacity="0.7"`), ell(x - r * 0.3, y - r * 0.15, r * 0.3, 0.25, `fill="${C.mist}" opacity="0.55"`)); }
    for (let i = 0; i < 4; i++) { const [x, y] = pd(R, 0.1); inner.push(ell(x, y, 0.7, 0.45, `fill="${C.bladeL}" opacity="0.5"`)); }
  },
};
MAT[2].swamp = {
  id: 'swamp_floor', nv: 4, seed: 11300, base: X.peat2, sideL: mix(C.earthL, C.ink, 0.25), sideR: mix(C.earthR, C.ink, 0.25), line: '#101712',
  side: earthSide((R, d, sd) => { for (let i = 0; i < 3; i++) sd.push(`<path d="M${f1(R() * 55)} 20q4 ${d - 2} ${f1(4 + R() * 6)} ${d + 4}" stroke="#4a3a2c" stroke-width="0.9" fill="none" opacity="0.6"/>`); }),
  paint(R, v, inner) {
    blotch(R, inner, 5, C.ink, 0.3); blotch(R, inner, 4, C.dirt, 0.26); blotch(R, inner, 3, C.plum, 0.25);
    for (let k = 0; k < 3; k++) { // fendas de agua escura entre touceiras
      let [x, y] = pd(R, 0.1), dd = `M${f1(x)} ${f1(y)}`;
      for (let s = 0; s < 3; s++) { x += R() * 9 - 1; y += R() * 5 - 2.5; dd += `L${f1(x)} ${f1(y)}`; }
      inner.push(`<path d="${dd}" stroke="${C.ink}" stroke-width="1.3" fill="none" opacity="0.6" stroke-linejoin="round" stroke-linecap="round"/><path d="${dd}" stroke="${X.bog1}" stroke-width="0.5" fill="none" opacity="0.7"/>`);
    }
    for (let i = 0; i < 5 + v; i++) { // touceiras radiais
      const [x, y] = pd(R, 0.14);
      inner.push(ell(x, y + 0.6, 3, 1.2, `fill="${C.mossD}" opacity="0.9"`));
      for (let q = 0; q < 8; q++) { const a = (-80 + q * 23 + R() * 10) * Math.PI / 180, l = 2.6 + R() * 2.4; inner.push(`<path d="M${f1(x)} ${f1(y)}L${f1(x + Math.sin(a) * l)} ${f1(y - Math.cos(a) * l * 0.85)}" stroke="${pick(R, [C.bladeL, C.mossL, C.mossM])}" stroke-width="0.55" stroke-linecap="round" opacity="0.9"/>`); }
    }
    if (v >= 2) for (let i = 0; i < 2; i++) { const [x, y] = pd(R, 0.2); inner.push(`<path d="M${f1(x)} ${f1(y)}l0 1.6" stroke="${C.mist}" stroke-width="0.5" opacity="0.7"/>`, ell(x, y, 1.4, 0.8, `fill="${C.wine}" stroke="${C.ink}" stroke-width="0.3"`), ell(x - 0.4, y - 0.2, 0.4, 0.25, `fill="${C.mist}" opacity="0.7"`)); }
  },
};
// PANTANO: lama
MAT[1].mud = {
  id: 'mud', nv: 3, seed: 12100, base: X.mud1, sideL: mix(C.earthL, C.ink, 0.2), sideR: C.earthR, line: '#16110f',
  side: earthSide((R, d, sd) => { sd.push(`<path d="M0 22Q8 28 14 22T30 24T48 22T64 25L64 20L0 20Z" fill="${X.mud2}" opacity="0.8"/>`); }),
  paint(R, v, inner) {
    blotch(R, inner, 6, C.dirt, 0.3); blotch(R, inner, 5, C.ink, 0.35); blotch(R, inner, 3, '#6a5238', 0.2);
    for (let i = 0; i < 5; i++) { const [x, y] = pd(R, 0.12), w = 4 + R() * 6; inner.push(`<path d="M${f1(x)} ${f1(y)}q${f1(w / 2)} ${f1(-w * 0.25)} ${f1(w)} ${f1(R() * 1.2 - 0.6)}" stroke="${C.mist}" stroke-width="0.8" fill="none" opacity="0.2" stroke-linecap="round"/>`); }
    for (let i = 0; i < 3 + v; i++) { const [x, y] = pd(R, 0.14); inner.push(ell(x, y, 1.3, 0.7, `fill="none" stroke="${lite(X.mud2, 0.35)}" stroke-width="0.4" opacity="0.8"`), ell(x - 0.3, y - 0.2, 0.3, 0.2, `fill="${C.mist}" opacity="0.7"`)); }
    if (v === 1) { const [x, y] = pd(R, 0.28); inner.push(ell(x, y, 6, 2.2, `fill="${C.ink}" opacity="0.45"`), ell(x - 1, y - 0.4, 4.4, 1.3, `fill="#4a4030" opacity="0.8"`), ell(x - 2, y - 0.8, 1.8, 0.4, `fill="${C.mist}" opacity="0.45"`)); }
    if (v === 2) for (let k = 0; k < 2; k++) inner.push(`<path d="M10 ${14 + k * 3.4}Q28 ${8 + k * 3.4} 54 ${16 + k * 3.4}" stroke="${C.ink}" stroke-width="1.5" fill="none" opacity="0.35"/><path d="M10 ${13.2 + k * 3.4}Q28 ${7.2 + k * 3.4} 54 ${15.2 + k * 3.4}" stroke="${lite(X.mud2, 0.3)}" stroke-width="0.5" fill="none" opacity="0.6"/>`);
  },
};
MAT[2].mud = {
  id: 'mud', nv: 3, seed: 12300, base: X.mud2, sideL: mix(C.earthL, C.ink, 0.15), sideR: mix(C.earthR, C.ink, 0.2), line: '#16110f',
  side: earthSide((R, d, sd) => { for (let i = 0; i < 5; i++) sd.push(ell(R() * 64, 22 + R() * d, 1.2, 0.5, `fill="${C.stone}" opacity="0.5"`)); }),
  paint(R, v, inner) {
    blotch(R, inner, 5, C.dirt, 0.26); blotch(R, inner, 4, C.ink, 0.3); blotch(R, inner, 2, C.mossD, 0.3);
    for (let i = 0; i < 4; i++) { const [x, y] = pd(R, 0.18); for (let q = 1; q <= 3; q++) inner.push(ell(x, y, q * 2.1, q * 0.95, `fill="none" stroke="${C.ink}" stroke-width="${f1(0.7 - q * 0.12)}" opacity="${f1(0.5 - q * 0.08)}"`)); }
    for (let i = 0; i < 7; i++) { const [x, y] = pd(R, 0.08), r = 0.7 + R() * 0.8; inner.push(ell(x + 0.3, y + 0.3, r, r * 0.6, `fill="${C.ink}" opacity="0.4"`), ell(x, y, r, r * 0.6, `fill="${pick(R, [C.stone, mix(C.stone, C.dirt, 0.5)])}"`), ell(x - r * 0.3, y - r * 0.2, r * 0.3, r * 0.2, `fill="${C.mist}" opacity="0.5"`)); }
    for (let i = 0; i < 1 + (v % 2); i++) { // pegadas cheias de agua
      const [x, y] = pd(R, 0.25);
      inner.push(ell(x, y, 2.6, 1.3, `fill="${C.ink}" opacity="0.55"`, -25), ell(x + 0.2, y + 0.1, 1.9, 0.8, `fill="${X.bog1}" opacity="0.9"`, -25), ell(x - 0.6, y - 0.2, 0.8, 0.3, `fill="${C.mist}" opacity="0.5"`));
    }
  },
};
// PANTANO: agua parada esverdeada (rasa) com folhas
MAT[1].bog = {
  id: 'bog_water', nv: 3, water: true, seed: 13100, base: X.bog1, sideL: mix(X.bogDeep1, C.ink, 0.3), sideR: mix(X.bogDeep1, C.ink, 0.6), line: '#0d1612', hiOp: 0.07,
  side: waterSides(X.bogDeep1, C.mossD),
  paint(R, v, inner) {
    blotch(R, inner, 5, C.ink, 0.28); blotch(R, inner, 4, C.mossD, 0.35); blotch(R, inner, 2, C.slate, 0.25);
    for (let i = 0; i < 4; i++) { const [x, y] = pd(R, 0.12), w = 3 + R() * 4; inner.push(`<path d="M${f1(x)} ${f1(y)}q${f1(w / 2)} ${f1(-w * 0.28)} ${f1(w)} 0" stroke="${C.mist}" stroke-width="0.5" fill="none" opacity="0.25" stroke-linecap="round"/>`); }
    const np = 3 + v;
    for (let i = 0; i < np; i++) { const [x, y] = pd(R, 0.2); pad(inner, x, y, 3 + R() * 2.6, pick(R, [C.leafGreen, mix(C.leafGreen, C.mossL, 0.3), mix(C.leafGreen, C.ink, 0.25)]), R); }
    if (v === 1) { const [x, y] = pd(R, 0.35); inner.push(ell(x, y, 1.5, 0.8, `fill="${C.wine}" stroke="${C.ink}" stroke-width="0.3"`), ell(x - 0.4, y - 0.3, 0.5, 0.3, `fill="${C.mist}" opacity="0.8"`)); }
  },
};
MAT[2].bog = {
  id: 'bog_water', nv: 3, water: true, seed: 13300, base: X.bog2, sideL: mix(X.bogDeep2, C.ink, 0.3), sideR: mix(X.bogDeep2, C.ink, 0.6), line: '#0d1410', hiOp: 0.06,
  side: waterSides(X.bogDeep2, C.dirt),
  paint(R, v, inner) {
    blotch(R, inner, 5, C.ink, 0.3); blotch(R, inner, 4, C.dirt, 0.22); blotch(R, inner, 3, C.mossD, 0.35);
    for (let i = 0; i < 30 + v * 6; i++) { const [x, y] = pd(R, 0.06); inner.push(ell(x, y, 0.5 + R() * 0.4, 0.3, `fill="${pick(R, [C.bladeL, C.mossL, C.mossM])}" opacity="${f1(0.55 + R() * 0.35)}"`)); }
    for (let i = 0; i < 3; i++) { const [x, y] = pd(R, 0.15); inner.push(ell(x, y, 2 + R() * 1.4, 0.8, `fill="${C.leaf}" stroke="${tone(C.leaf, 0.6)}" stroke-width="0.4" opacity="0.85"`, R() * 60 - 30), `<path d="M${f1(x - 1.6)} ${f1(y)}l3.2 0" stroke="${tone(C.leaf, 0.5)}" stroke-width="0.3" opacity="0.7"/>`); }
    for (let i = 0; i < 4 + v; i++) { const [x, y] = pd(R, 0.15); inner.push(ell(x, y, 1, 0.55, `fill="none" stroke="${C.mist}" stroke-width="0.4" opacity="0.55"`), ell(x - 0.3, y - 0.2, 0.25, 0.15, `fill="${C.mist}" opacity="0.85"`)); }
    for (let i = 0; i < 2; i++) { const [x, y] = pd(R, 0.2), w = 2 + R() * 3; inner.push(`<path d="M${f1(x)} ${f1(y)}q${f1(w / 2)} ${f1(-w * 0.3)} ${f1(w)} 0" stroke="${C.mist}" stroke-width="0.5" fill="none" opacity="0.22"/>`); }
  },
};
// CAVERNA: piso
MAT[1].cave = {
  id: 'cave_floor', nv: 4, seed: 14100, base: X.cave1, sideL: mix(C.plum, C.stone, 0.18), sideR: mix(C.plum, C.ink, 0.55), line: '#0f0d16',
  side: (R, d, sd) => { for (let k = 0; k < 3; k++) sd.push(`<path d="M0 ${20 + k * 4}L64 ${20 + k * 4}" stroke="${C.ink}" stroke-width="0.5" opacity="0.4"/>`); for (let i = 0; i < 5; i++) sd.push(ell(R() * 64, 22 + R() * (d + 4), 1.4, 0.6, `fill="${C.stone}" opacity="0.3"`)); },
  paint(R, v, inner) {
    blotch(R, inner, 5, C.plum, 0.4); blotch(R, inner, 4, C.slate, 0.14); blotch(R, inner, 4, C.ink, 0.3);
    inner.push(ell(24, 11, 15, 4.4, `fill="${C.mist}" opacity="0.07"`, -26));
    for (let k = 0; k < 2 + (v % 2); k++) { let [x, y] = pd(R, 0.1), dd = `M${f1(x)} ${f1(y)}`; for (let s = 0; s < 4; s++) { x += R() * 8 - 2; y += R() * 4 - 2; dd += `L${f1(x)} ${f1(y)}`; } inner.push(`<path d="${dd}" stroke="${C.ink}" stroke-width="0.6" fill="none" opacity="0.7" stroke-linejoin="round"/>`); }
    for (let i = 0; i < 7; i++) { const [x, y] = pd(R, 0.08), r = 0.7 + R() * 0.9; inner.push(ell(x + 0.3, y + 0.3, r, r * 0.55, `fill="${C.ink}" opacity="0.4"`), ell(x, y, r, r * 0.55, `fill="${mix(C.stone, C.plum, 0.4)}"`), ell(x - r * 0.3, y - r * 0.2, r * 0.3, r * 0.2, `fill="${C.mist}" opacity="0.4"`)); }
    if (v % 2) for (let i = 0; i < 2; i++) { const [x, y] = pd(R, 0.2); inner.push(ell(x, y, 3, 1.2, `fill="${X.glow}" opacity="0.1"`), ell(x, y, 0.6, 0.35, `fill="${X.crysT}" opacity="0.9"`)); }
  },
};
MAT[2].cave = {
  id: 'cave_floor', nv: 4, seed: 14300, base: X.cave2, sideL: mix(C.dirt, C.ink, 0.5), sideR: mix(C.dirt, C.ink, 0.72), line: '#14100e',
  side: (R, d, sd) => { for (let k = 0; k < 2; k++) sd.push(`<path d="M0 ${21 + k * 5}Q16 ${24 + k * 5} 32 ${21 + k * 5}T64 ${22 + k * 5}" stroke="${C.ink}" stroke-width="0.6" fill="none" opacity="0.45"/>`); for (let i = 0; i < 7; i++) sd.push(ell(R() * 64, 22 + R() * (d + 4), 1.2, 0.6, `fill="${C.stone}" opacity="0.35"`)); },
  paint(R, v, inner) {
    blotch(R, inner, 6, C.dirt, 0.3); blotch(R, inner, 5, C.ink, 0.35); blotch(R, inner, 2, C.plum, 0.3);
    for (let i = 0; i < 26; i++) { const [x, y] = pd(R, 0.05); inner.push(ell(x, y, 0.35 + R() * 0.35, 0.25, `fill="${pick(R, [C.stone, mix(C.stone, C.dirt, 0.5), C.ink])}" opacity="0.8"`)); }
    for (let i = 0; i < 2 + (v % 3); i++) { // tocos de estalagmite
      const [x, y] = pd(R, 0.15), w = 1.6 + R() * 1.4, h = 2.6 + R() * 2.6;
      inner.push(ell(x, y + 0.4, w + 0.8, (w + 0.8) * 0.5, `fill="${C.ink}" opacity="0.4"`), `<path d="M${f1(x - w)} ${f1(y)}L${f1(x - w * 0.2)} ${f1(y - h)}L${f1(x + w * 0.5)} ${f1(y - h * 0.8)}L${f1(x + w)} ${f1(y)}Z" fill="${mix(C.stone, C.dirt, 0.3)}" stroke="${C.ink}" stroke-width="0.4" stroke-linejoin="round"/><path d="M${f1(x + w * 0.1)} ${f1(y)}L${f1(x + w * 0.5)} ${f1(y - h * 0.8)}L${f1(x + w)} ${f1(y)}Z" fill="${C.ink}" opacity="0.35"/>`);
    }
    for (let i = 0; i < 1 + (v % 2); i++) { const [x, y] = pd(R, 0.22); inner.push(ell(x, y, 2.6, 1, `fill="${C.ink}" opacity="0.5"`), ell(x - 0.4, y - 0.2, 1.6, 0.5, `fill="${C.slate}" opacity="0.7"`), ell(x - 0.7, y - 0.4, 0.6, 0.22, `fill="${C.mist}" opacity="0.6"`)); }
  },
};

// CAVERNA: bloco alto de parede (64x62, ancora (32,36)), silhueta irregular
function caveBlock(style, variant) {
  const R = rng((style === 1 ? 15100 : 15300) + variant * 77);
  const H = 30, g = [];
  const chips = (side) => { const a = []; for (let y = 20; y < 44; y += 5 + R() * 3) a.push([side < 0 ? R() * 2.4 : 64 - R() * 2.4, y + R() * 1.5]); return a; };
  const cl = chips(-1), cr = chips(1);
  const silL = `M0 16L32 32L32 62L0 46${[...cl].reverse().map(([x, y]) => `L${f1(x)} ${f1(y)}`).join('')}Z`;
  const silR = `M64 16L32 32L32 62L64 46${[...cr].reverse().map(([x, y]) => `L${f1(x)} ${f1(y)}`).join('')}Z`;
  const line = '#0d0b14';
  const sideLc = style === 1 ? mix(C.plum, C.stone, 0.14) : mix(C.plum, C.slate, 0.12), sideRc = mix(C.ink, C.plum, 0.45);
  g.push(`<path d="${silL}" fill="${sideLc}"/><path d="${silR}" fill="${sideRc}"/>`);
  const sd = [], sid = nid('s');
  if (style === 1) { // facetas angulosas + fissuras
    for (const [x0, x1, sgn] of [[0, 32, 1], [32, 64, -1]]) {
      let x = x0;
      while (x < x1) {
        const w = 5 + R() * 7, xe = Math.min(x1, x + w), t = R();
        sd.push(`<path d="${poly([[x, 14], [xe, 14], [xe + (R() * 4 - 2), 64], [x + (R() * 4 - 2), 64]])}" fill="${t < 0.5 ? C.mist : C.ink}" opacity="${f1(t < 0.5 ? 0.04 + R() * 0.06 : 0.1 + R() * 0.15)}"/>`);
        sd.push(`<path d="M${f1(xe)} ${f1(18 + R() * 6)}l${f1(R() * 3 - 1.5)} ${f1(6 + R() * 8)}l${f1(R() * 3 - 1.5)} ${f1(5 + R() * 8)}l${f1(R() * 3 - 1.5)} ${f1(5 + R() * 6)}" stroke="${C.ink}" stroke-width="${f1(0.6 + R() * 0.6)}" fill="none" opacity="0.7" stroke-linejoin="round"/>`);
        x = xe;
      }
    }
    for (let i = 0; i < 10; i++) sd.push(`<path d="${poly([[R() * 64, 22 + R() * 30], [R() * 64 + 4, 22 + R() * 30], [R() * 64 + 2, 26 + R() * 30]])}" fill="${C.ink}" opacity="0.22"/>`);
    sd.push(`<path d="M0 22L32 38L64 22L64 16L32 32L0 16Z" fill="${C.ink}" opacity="0.4"/>`);
    for (let i = 0; i < 4; i++) { const x = 3 + R() * 58; sd.push(`<path d="M${f1(x)} ${f1(26 + R() * 6)}l0 ${f1(5 + R() * 8)}" stroke="${C.mist}" stroke-width="0.5" opacity="0.18"/>`); }
    sd.push(ell(48, 40, 6, 1.4, `fill="${C.mossD}" opacity="0.55"`));
  } else { // estratos ondulados + veios de cristal azul
    const bands = [[24, 31, C.dirt, 0.28], [31, 38, C.mist, 0.06], [38, 47, C.dirt, 0.2], [47, 64, C.ink, 0.25]];
    for (const [y0, y1, col, op] of bands) {
      let d0 = `M0 ${y0}`, d1 = '';
      for (let x = 0; x <= 64; x += 8) d0 += `L${x} ${f1(y0 + (R() - 0.5) * 3 + (x < 32 ? x / 2 : 32 - (x - 32) / 2) - 0)}`;
      for (let x = 64; x >= 0; x -= 8) d1 += `L${x} ${f1(y1 + (R() - 0.5) * 3 + (x < 32 ? x / 2 : 32 - (x - 32) / 2))}`;
      sd.push(`<path d="${d0}${d1}Z" fill="${col}" opacity="${op}"/>`);
    }
    for (let k = 0; k < 5; k++) { const x = 3 + R() * 58; sd.push(`<path d="M${f1(x)} ${f1(20 + R() * 8)}l${f1(R() * 2 - 1)} ${f1(10 + R() * 14)}" stroke="${C.ink}" stroke-width="0.8" fill="none" opacity="0.5" stroke-linecap="round"/>`); }
    for (const [x, y, len] of [[10, 26, 14], [22, 34, 10], [47, 30, 16]]) { // veios luminosos
      let dd = `M${x} ${y}`, px = x, py = y;
      for (let s = 0; s < 4; s++) { px += R() * 4 - 2; py += len / 4 + R() * 2; dd += `L${f1(px)} ${f1(py)}`; }
      sd.push(`<path d="${dd}" stroke="${X.glow}" stroke-width="3" fill="none" opacity="0.14" stroke-linejoin="round"/><path d="${dd}" stroke="${X.crysM}" stroke-width="1.1" fill="none" opacity="0.95" stroke-linejoin="round"/><path d="${dd}" stroke="${X.crysT}" stroke-width="0.4" fill="none" opacity="0.9"/>`);
    }
    for (const [x, y] of [[8, 30], [24, 36], [50, 34]]) sd.push(`<path d="${poly([[x - 1.2, y + 2], [x, y - 2.6], [x + 1.4, y + 2]])}" fill="${X.crysL}" stroke="${tone(X.crysD, 0.6)}" stroke-width="0.4"/>`);
    for (let i = 0; i < 4; i++) sd.push(ell(R() * 64, 21 + R() * 6, 3, 1, `fill="${C.mossD}" opacity="0.4"`));
  }
  sd.push(`<rect x="0" y="16" width="32" height="${H + 20}" fill="${C.mist}" opacity="0.08"/>`);
  g.push(`<clipPath id="${sid}"><path d="${silL}"/><path d="${silR}"/></clipPath><g clip-path="url(#${sid})">${sd.join('')}</g>`);
  const outline = `M32 32L0 16${cl.map(([x, y]) => `L${f1(x)} ${f1(y)}`).join('')}L0 46L32 62L64 46${[...cr].reverse().map(([x, y]) => `L${f1(x)} ${f1(y)}`).join('')}L64 16L32 32`;
  g.push(`<path d="${outline}" fill="none" stroke="${line}" stroke-width="0.8" stroke-opacity="0.8" stroke-linejoin="round"/><path d="M32 32L32 62" stroke="${line}" stroke-width="0.8" stroke-opacity="0.7"/>`);
  // topo
  const baseTop = style === 1 ? mix(C.stone, C.plum, 0.62) : mix(C.stone, C.plum, 0.7);
  const inner = [`<rect width="64" height="34" fill="${baseTop}"/>`];
  blotch(R, inner, 6, C.mist, 0.07); blotch(R, inner, 6, C.ink, 0.3);
  if (style === 1) {
    for (let i = 0; i < 4; i++) { const [x, y] = pd(R, 0.2), w = 4 + R() * 3; inner.push(`<path d="${poly([[x - w, y + 1], [x - w * 0.5, y - 3.2], [x + w * 0.2, y - 3.8], [x + w, y - 0.5], [x + w * 0.6, y + 2.4], [x - w * 0.3, y + 3]])}" fill="${mix(C.stone, C.plum, 0.4)}" stroke="${line}" stroke-width="0.5" stroke-opacity="0.7" stroke-linejoin="round"/><path d="${poly([[x - w, y + 1], [x - w * 0.5, y - 3.2], [x + w * 0.2, y - 3.8], [x - w * 0.3, y]])}" fill="${C.mist}" opacity="0.2"/>`); }
    let [x, y] = pd(R, 0.25), dd = `M${f1(x)} ${f1(y)}`; for (let s = 0; s < 4; s++) { x += R() * 8 - 2; y += R() * 4 - 2; dd += `L${f1(x)} ${f1(y)}`; }
    inner.push(`<path d="${dd}" stroke="${C.ink}" stroke-width="0.9" fill="none" opacity="0.8" stroke-linejoin="round"/>`);
  } else {
    for (const [u, v] of [[0.3, 0.3], [0.68, 0.55], [0.45, 0.75]]) { const [x, y] = pU(u, v), h = 3.5 + R() * 2.5; inner.push(ell(x, y + 0.5, 3.6, 1.6, `fill="${X.glow}" opacity="0.14"`), `<path d="${poly([[x - 1.6, y + 1.2], [x - 0.3, y - h], [x + 1.8, y + 1.2]])}" fill="${X.crysL}" stroke="${tone(X.crysD, 0.6)}" stroke-width="0.4" stroke-linejoin="round"/><path d="${poly([[x + 0.1, y + 1.2], [x - 0.3, y - h], [x + 1.8, y + 1.2]])}" fill="${X.crysD}" opacity="0.8"/>`); }
    for (let i = 0; i < 3; i++) { const [x, y] = pd(R, 0.2); inner.push(ell(x, y, 3 + R() * 2, 1.2, `fill="${C.ink}" opacity="0.3"`)); }
  }
  inner.push(`<path d="M0 16L32 0L64 16L32 25Z" fill="${C.mist}" opacity="0.1"/><path d="M64 16L32 32L0 16L32 25Z" fill="${C.ink}" opacity="0.16"/>`);
  const cid = nid('c');
  g.push(`<clipPath id="${cid}"><path d="${TOP}"/></clipPath><g clip-path="url(#${cid})">${inner.join('')}</g>`);
  g.push(`<path d="M0 16L32 0L64 16L32 32Z" fill="none" stroke="${line}" stroke-width="0.5" stroke-opacity="0.45" stroke-linejoin="round"/>`);
  return S(64, 62, g.join(''));
}
MAT[1].block = { id: 'cave_block', block: true, nv: 3, svg: (v) => caveBlock(1, v), under: 'c' };
MAT[2].block = { id: 'cave_block', block: true, nv: 3, svg: (v) => caveBlock(2, v), under: 'c' };

// ---------------------------------------------------------------- recursos coletaveis
function blade(x0, y0, x1, y1, w, fill, bend = 0, lw = 0.6) {
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2;
  const d = `M${f1(x0 - w / 2)} ${f1(y0)}Q${f1(mx - w * 0.35)} ${f1(my)} ${f1(x1)} ${f1(y1)}Q${f1(mx + w * 0.45)} ${f1(my)} ${f1(x0 + w / 2)} ${f1(y0)}Z`;
  return `<path d="${d}" fill="${fill}" stroke="${tone(fill, 0.65)}" stroke-width="${lw}" stroke-linejoin="round"/><path d="M${f1(x0 + w * 0.1)} ${f1(y0)}Q${f1(mx)} ${f1(my)} ${f1(x1)} ${f1(y1)}" stroke="${lite(fill, 0.4)}" stroke-width="0.35" fill="none" opacity="0.6"/>`;
}
function reeds(style, stub) {
  const g = [shadowEll(16, 36, 11, 3)];
  const mound = `M5 36Q6 32 16 31.4Q26 32 27 36Q16 38.4 5 36Z`;
  g.push(shp(mound, X.mud1, [5, 31, 27, 38], { lw: 0.7, hlOp: 0.2 }));
  if (style === 1) {
    if (!stub) {
      const bl = [[10, 34, 4, 10, 2.2, -2], [13, 34, 11, 2, 2.4, 1], [17, 34, 19, 5, 2.4, 1.5], [21, 34, 27, 12, 2.2, 2.5], [15, 34, 8, 14, 2, -1.5], [19, 34, 24, 18, 2, 1]];
      for (const [x0, y0, x1, y1, w, b] of bl) g.push(blade(x0, y0, x1, y1, w, pick(rng(x0 * 7 + y1), [C.mossL, C.mossM, mix(C.mossL, C.bladeL, 0.4)]), b));
      for (const [x0, x1, y1] of [[14, 12.5, 7], [18, 20, 4], [16.4, 16, 10]]) { // tifas (maria-mole)
        g.push(`<path d="M${x0 - 0.1} 34Q${f1((x0 + x1) / 2)} 20 ${x1} ${y1 + 8}" stroke="${tone(C.mossM, 0.4)}" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M${x0} 34Q${f1((x0 + x1) / 2)} 20 ${x1} ${y1 + 8}" stroke="${C.mossM}" stroke-width="0.8" fill="none" stroke-linecap="round"/>`);
        g.push(shp(`M${x1 - 1.9} ${y1 + 9}Q${x1 - 2.2} ${y1 + 3} ${x1} ${y1 + 1.5}Q${x1 + 2.2} ${y1 + 3} ${x1 + 1.9} ${y1 + 9}Q${x1} ${y1 + 10.2} ${x1 - 1.9} ${y1 + 9}Z`, X.cattail, [x1 - 2, y1 + 1, x1 + 2, y1 + 10], { lw: 0.7, hlOp: 0.4 }));
        g.push(`<path d="M${x1} ${y1 + 1.8}L${x1} ${y1 - 3}" stroke="${tone(C.dirt, 0.4)}" stroke-width="0.7" stroke-linecap="round"/>`);
      }
    }
  } else if (!stub) {
    const fan = [[16, -34, 5, 3], [16, -22, 11, 1.5], [16, -8, 15, 0], [16, 8, 15, 0], [16, 22, 11, -1.5], [16, 34, 5, -3]];
    for (const [x0, ang, len, b] of fan) { const a = ang * Math.PI / 180, x1 = x0 + Math.sin(a) * 18, y1 = 34 - Math.cos(a) * 28 + len * 0.3; g.push(blade(x0 + ang / 25, 34, x1, y1, 3.6, pick(rng(ang + 9), [C.mossL, mix(C.mossL, C.bladeL, 0.35), C.mossM]), b * 1.5)); }
    g.push(`<path d="M16 34Q15.5 20 16.4 6" stroke="${tone(C.bladeL, 0.55)}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M16 34Q15.5 20 16.4 6" stroke="${C.bladeL}" stroke-width="0.8" fill="none" stroke-linecap="round"/>`);
    g.push(shp('M16.4 5Q13 7 13.6 13Q15 18 16.4 20Q18 18 19.4 13Q19.8 7 16.4 5Z', lite(C.stone, 0.45), [13, 5, 20, 20], { lw: 0.6, shOp: 0.4 }));
    for (let k = 0; k < 6; k++) g.push(`<path d="M16.4 ${8 + k * 2}l${k % 2 ? 3.6 : -3.4} ${f1(-1.4)}" stroke="${C.mist}" stroke-width="0.5" opacity="0.8" stroke-linecap="round"/>`);
    g.push(ell(16, 35.5, 11, 2.6, `fill="none" stroke="${C.mist}" stroke-width="0.5" opacity="0.4"`));
  }
  if (stub) { // restolhos cortados rente + palhas deitadas
    for (const [x, h, a] of [[9.5, 4, 0.7], [13, 6, 0.5], [16.6, 5, 0.9], [20, 7, 0.6], [23, 4, 0.8]]) {
      const top = 33.4 - h;
      g.push(`<path d="${poly([[x - 1.3, 33.6], [x - 1.1, top + a], [x + 1.3, top - a + 0.6], [x + 1.4, 33.6]])}" fill="${C.mossM}" stroke="${tone(C.mossM, 0.65)}" stroke-width="0.6" stroke-linejoin="round"/>`);
      g.push(ell(x + 0.1, top + 0.2, 1.3, 0.55, `fill="${C.bladeL}" stroke="${tone(C.mossM, 0.65)}" stroke-width="0.4"`, a * -25));
    }
    for (const [x, y, rot] of [[8, 36.8, -12], [24, 37, 10]]) g.push(`<path d="M${x - 4} ${y}l8 ${f1(rot / 20)}" stroke="${tone(C.mossM, 0.6)}" stroke-width="1.7" stroke-linecap="round"/><path d="M${x - 4} ${y}l8 ${f1(rot / 20)}" stroke="${C.mossL}" stroke-width="0.8" stroke-linecap="round"/>`);
  }
  return S(32, 40, `<!-- ancora (16,36) = (0.5,0.9) -->${g.join('')}`);
}
function peat(style, dug) {
  const g = [shadowEll(16, 17.4, 13.5, 3.4)];
  if (style === 1) {
    if (!dug) {
      const d = 'M3 17.4Q2.6 9 11 5.4Q16 4 21 5.4Q29.4 9 29 17.4Q16 21 3 17.4Z';
      g.push(shp(d, X.peatD, [3, 4, 29, 20], { hlOp: 0.2, shOp: 0.7, extra: `<path d="M5 14Q10 11 15 13T27 12" stroke="${X.peatL}" stroke-width="0.6" fill="none" opacity="0.8"/><path d="M6 17Q12 14 17 16T28 15" stroke="${X.peatL}" stroke-width="0.5" fill="none" opacity="0.6"/>${[[8, 10], [20, 9], [14, 16]].map(([x, y]) => `<path d="M${x} ${y}l2.6 -1M${x + 1} ${y + 1}l2 0.4" stroke="${C.ink}" stroke-width="0.5" opacity="0.5"/>`).join('')}` }));
      g.push(`<path d="M8 8.6Q12 4.6 18.6 5.2Q22 6 23.4 8.4Q18 8 15 10Q10 9 8 8.6Z" fill="${C.mossD}" stroke="${tone(C.mossD, 0.6)}" stroke-width="0.4"/>`);
      for (const [x, y] of [[11, 7], [16, 6.4], [20, 7.4]]) g.push(`<path d="M${x} ${y}l-0.8 -2.2M${x + 0.4} ${y}l0.6 -2.4M${x} ${y}l1.4 -1.6" stroke="${C.mossL}" stroke-width="0.5" stroke-linecap="round"/>`);
      g.push(ell(11, 9, 1.8, 0.7, `fill="${C.mist}" opacity="0.18"`, -20));
    } else {
      g.push(ell(16, 15, 13, 5.6, `fill="${X.peatL}" stroke="${tone(X.peatL, 0.6)}" stroke-width="0.7"`));
      g.push(ell(16, 15.6, 10.4, 4.3, `fill="${C.ink}" opacity="0.8"`), ell(16, 16.4, 8.6, 3, `fill="${X.peatD}"`), ell(13, 15, 3, 0.9, `fill="${C.mist}" opacity="0.1"`));
      for (const [x, y, r] of [[4.6, 19.4, 1.5], [26, 18.6, 1.2], [9, 20.4, 1], [22, 20.8, 1.4], [28, 13.6, 1]]) g.push(`<path d="${lump(x, y, r * 1.3, r * 0.8, rng(x * 13 + y), 6, 0.2)}" fill="${X.peatL}" stroke="${tone(X.peatL, 0.6)}" stroke-width="0.5"/>`);
      g.push(`<path d="M5 12.4Q9 9 14 8.6" stroke="${C.mossD}" stroke-width="1.2" fill="none" opacity="0.8" stroke-linecap="round"/>`);
    }
  } else {
    const brick = { t: lite(X.peatL, 0.12), l: X.peatL, r: X.peatD, line: tone(X.peatD, 0.6) };
    if (!dug) {
      g.push(isoBox(10.4, 17, 8, 5.6, brick), isoBox(22, 17.2, 8, 5.6, brick), isoBox(16, 12.4, 8, 5.4, { ...brick, t: lite(X.peatL, 0.2) }));
      for (const [x, y] of [[16, 5.6], [10.4, 10.6], [22, 10.8]]) g.push(`<path d="M${x - 3} ${y + 0.6}l6 0.3M${x - 2.6} ${y - 0.8}l4.6 -0.2" stroke="${C.ink}" stroke-width="0.4" opacity="0.5"/>`);
      g.push(`<path d="M9 6.4Q13 3.6 18 4.4Q22 5.2 22.6 7.2Q17 7.6 14 9.2Q10.6 8.6 9 6.4Z" fill="${C.mossD}" stroke="${tone(C.mossD, 0.6)}" stroke-width="0.4"/>`);
      g.push(`<path d="M5.4 11L9.6 9.6M23 9.6L27 11" stroke="${C.mossM}" stroke-width="1" stroke-linecap="round" opacity="0.8"/>`);
    } else {
      g.push(`<path d="${poly([[16, 7], [29.4, 14], [16, 21], [2.6, 14]])}" fill="${X.peatL}" stroke="${tone(X.peatL, 0.6)}" stroke-width="0.7" stroke-linejoin="round"/>`);
      g.push(`<path d="${poly([[16, 9.6], [25.4, 14.4], [16, 19.2], [6.6, 14.4]])}" fill="${C.ink}" opacity="0.85"/>`);
      g.push(`<path d="${poly([[6.6, 14.4], [16, 19.2], [16, 21.4], [6.6, 16.6]])}" fill="${X.peatD}"/><path d="${poly([[25.4, 14.4], [16, 19.2], [16, 21.4], [25.4, 16.6]])}" fill="${mix(X.peatD, C.ink, 0.4)}"/>`);
      g.push(isoBox(20.4, 16.6, 4.4, 2.6, { t: X.peatL, l: X.peatD, r: tone(X.peatD, 0.3), line: tone(X.peatD, 0.6) }));
      for (const [x, y, r] of [[4.4, 18.6, 1.4], [27, 17.6, 1.2], [11, 21, 1], [22.4, 21.2, 1.2]]) g.push(`<path d="${lump(x, y, r * 1.3, r * 0.8, rng(x * 11 + y), 6, 0.2)}" fill="${X.peatL}" stroke="${tone(X.peatL, 0.6)}" stroke-width="0.5"/>`);
      g.push(seg([5, 12], [9, 10.2], C.mossD, 1.2, 0.8));
    }
  }
  return S(32, 24, `<!-- ancora (16,16.8) = (0.5,0.7) -->${g.join('')}`);
}
function oreRock(style, depleted) {
  const g = [shadowEll(32, 39.4, 27, 6)];
  const rockC = style === 1 ? mix(C.stone, C.plum, 0.42) : mix(C.stone, C.plum, 0.3);
  const oreC = style === 1 ? C.gold : X.steel;
  const R = rng(style === 1 ? 16100 : 16300);
  let d, veins, nug;
  if (style === 1) {
    d = 'M5 39Q2.6 25 13 16Q22 7.6 34 8.6Q47 9.6 55 20Q61.4 29 59 39Q32 44.6 5 39Z';
    veins = ['M12 31Q19 24 24 27T35 20', 'M40 13Q43 22 38 28T47 37', 'M48 23Q53 28 52 34'];
    nug = [[24, 27, 3], [38, 28, 3.4], [18, 29.4, 2.2], [50, 29, 2.6], [31, 22, 2.2], [45, 34, 2]];
  } else {
    d = 'M3 40L6 27L14 19L19 9L31 5.4L40 11L47 9.6L56 19L61 30L59 40L44 43.6L20 43Z';
    veins = ['M10 34L18 27L22 30L30 21', 'M38 16L40 24L36 30L42 38', 'M50 26L54 31L52 37'];
    nug = [[22, 30, 3.4], [30, 21, 3], [36, 30, 3.8], [52, 31, 3], [14, 31, 2.4], [42, 37, 2.6]];
  }
  let inner = '';
  if (style === 2) { // facetas de plano
    inner += `<path d="${poly([[6, 27], [14, 19], [19, 9], [31, 5.4], [28, 22], [22, 36], [4, 41]])}" fill="${C.mist}" opacity="0.1"/><path d="${poly([[40, 11], [47, 9.6], [56, 19], [61, 30], [59, 42], [44, 44], [38, 32]])}" fill="${C.ink}" opacity="0.2"/><path d="M31 5.4L28 22L22 36M40 11L38 32L44 44" stroke="${C.ink}" stroke-width="0.7" fill="none" opacity="0.5"/>`;
  } else {
    inner += `<path d="M14 16Q26 9 40 12Q30 18 18 24Z" fill="${C.mossD}" opacity="0.85"/><path d="M26 24L22 36M42 30L46 38" stroke="${C.ink}" stroke-width="0.7" fill="none" opacity="0.5"/>`;
  }
  for (let i = 0; i < 6; i++) inner += ell(6 + R() * 52, 14 + R() * 26, 2.6, 0.9, `fill="${C.ink}" opacity="0.22"`);
  if (!depleted) {
    for (const v of veins) inner += `<path d="${v}" stroke="${C.ink}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/><path d="${v}" stroke="${style === 1 ? mix(C.gold, C.dirt, 0.25) : mix(X.steel, C.slate, 0.3)}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${v}" stroke="${lite(oreC, 0.55)}" stroke-width="0.5" fill="none" stroke-linecap="round" transform="translate(-0.4 -0.5)" opacity="0.9"/>`;
    for (const [x, y, r] of nug) {
      if (style === 1) inner += `<path d="${lump(x, y, r * 1.2, r, rng(x * 3 + y), 6, 0.2)}" fill="${C.gold}" stroke="${tone(C.gold, 0.7)}" stroke-width="0.6"/><path d="${poly([[x - r, y], [x - r * 0.3, y - r * 0.9], [x + r * 0.2, y - r * 0.5], [x - r * 0.3, y + r * 0.1]])}" fill="${lite(C.gold, 0.6)}" opacity="0.9"/><path d="M${f1(x + r * 0.1)} ${f1(y + r * 0.9)}L${f1(x + r * 1.1)} ${f1(y)}" stroke="${mix(C.gold, C.wine, 0.4)}" stroke-width="0.6"/>`;
      else inner += `<path d="${poly([[x - r, y + r * 0.4], [x - r * 0.6, y - r * 0.8], [x + r * 0.5, y - r], [x + r, y + r * 0.1], [x + r * 0.2, y + r * 0.9]])}" fill="${X.steel}" stroke="${tone(X.steel, 0.75)}" stroke-width="0.6" stroke-linejoin="round"/><path d="${poly([[x - r * 0.6, y - r * 0.8], [x + r * 0.5, y - r], [x + r * 0.1, y - r * 0.1], [x - r * 0.7, y + r * 0.1]])}" fill="${C.mist}" opacity="0.7"/><path d="${poly([[x + r * 0.3, y], [x + r, y + r * 0.1], [x + r * 0.2, y + r * 0.9]])}" fill="${C.slate}" opacity="0.6"/>`;
    }
    for (const [x, y] of [[22, 25], [37, 26]]) inner += `<path d="M${x} ${y - 4}l0.7 2.8l2.8 0.7l-2.8 0.7l-0.7 2.8l-0.7 -2.8l-2.8 -0.7l2.8 -0.7z" fill="${C.mist}" opacity="0.9"/>`;
    if (style === 2) inner += ell(30, 36, 3, 1, `fill="${X.rust}" opacity="0.7"`) + ell(48, 36, 2.4, 0.8, `fill="${X.rust}" opacity="0.7"`);
  } else {
    for (const v of veins) inner += `<path d="${v}" stroke="${C.ink}" stroke-width="0.6" fill="none" opacity="0.5" stroke-dasharray="3 2.4"/>`;
    for (const [x, y, r] of nug) inner += `<path d="${lump(x, y, r * 1.6, r * 1.2, rng(x * 5 + y), 7, 0.25)}" fill="${C.ink}" stroke="${lite(rockC, 0.35)}" stroke-width="0.6"/><path d="${lump(x + 0.4, y + 0.8, r * 1.1, r * 0.7, rng(x * 7 + y), 6, 0.2)}" fill="${mix(C.ink, C.plum, 0.5)}"/>`;
    inner += `<path d="${poly([[20, 34], [27, 30], [30, 36], [24, 39]])}" fill="${lite(rockC, 0.3)}" opacity="0.5"/><path d="${poly([[40, 25], [46, 22], [48, 28], [42, 30]])}" fill="${lite(rockC, 0.3)}" opacity="0.5"/>`;
  }
  g.push(shp(d, rockC, [2, 5, 61, 44], { lw: 1, hlOp: 0.26, shOp: 0.65, extra: inner }));
  if (depleted) for (const [x, y, w, c] of [[8, 41.6, 2.6, 0], [15, 43, 2, 1], [26, 44.6, 2.8, 2], [38, 45, 2.2, 0], [47, 43.6, 3, 1], [55, 42, 2, 2], [31, 41.4, 1.8, 1], [51, 45.4, 1.6, 2]]) {
    const rc = [rockC, lite(rockC, 0.15), dark(rockC, 0.3)][c];
    g.push(`<path d="${lump(x, y, w * 1.3, w * 0.85, rng(x * 17 + y), 6, 0.22)}" fill="${rc}" stroke="${tone(rc, 0.7)}" stroke-width="0.6"/><path d="M${f1(x - w * 0.8)} ${f1(y - w * 0.3)}l${f1(w * 0.8)} ${f1(-w * 0.4)}" stroke="${C.mist}" stroke-width="0.5" opacity="0.4" stroke-linecap="round"/>`);
  }
  return S(64, 48, `<!-- ancora (32,38.4) = (0.5,0.8) -->${g.join('')}`);
}
function crystal(cx, by, w, h, tilt, pal) {
  const hw = w / 2, sh = by - h * 0.74, lw = tone(pal.d, 0.6);
  const bl = [cx - hw, by], bm = [cx + tilt * 0.1, by + w * 0.2], br = [cx + hw, by];
  const sl = [cx - hw + tilt, sh], sm = [cx + tilt, sh + w * 0.2], sr = [cx + hw + tilt, sh], tip = [cx + tilt * 1.2, by - h];
  return quad([bl, bm, sm, sl], pal.l, lw, 0.6) + quad([bm, br, sr, sm], pal.d, lw, 0.6) + quad([sl, sm, tip], pal.t, lw, 0.5) + quad([sm, sr, tip], pal.m, lw, 0.5) +
    seg([cx - hw * 0.55 + tilt * 0.3, by - h * 0.15], [cx - hw * 0.55 + tilt * 0.85, sh - 0.5], C.mist, 0.5, 0.75);
}
function crystalStump(cx, by, w, h, tilt, pal, R) {
  const hw = w / 2, th = by - h, lw = tone(pal.d, 0.6);
  const bl = [cx - hw, by], bm = [cx + tilt * 0.1, by + w * 0.2], br = [cx + hw, by];
  const tl = [cx - hw + tilt, th + 1.6], tm = [cx + tilt, th + w * 0.2 - 1.2], tr = [cx + hw + tilt, th];
  const brk = poly([tl, [cx - hw * 0.3 + tilt, th - 1.8 - R()], [cx + hw * 0.2 + tilt, th + 0.6], [cx + hw * 0.6 + tilt, th - 1.4], tr, tm]);
  return quad([bl, bm, tm, tl], mix(pal.l, C.stone, 0.45), lw, 0.6) + quad([bm, br, tr, tm], mix(pal.d, C.plum, 0.4), lw, 0.6) +
    `<path d="${brk}" fill="${mix(pal.t, C.stone, 0.5)}" stroke="${lw}" stroke-width="0.5" stroke-linejoin="round"/>`;
}
function crystals(style, broken) {
  const P = style === 1 ? { l: X.crysL, m: X.crysM, d: X.crysD, t: X.crysT, glow: X.glow } : { l: X.vioL, m: X.vioM, d: X.vioD, t: X.vioT, glow: X.vioGlow };
  const g = [shadowEll(24, 41, 18, 4.4)];
  const rockC = mix(C.stone, C.plum, 0.55);
  g.push(ell(24, 30, 22, 14, `fill="${P.glow}" opacity="${broken ? 0.05 : 0.1}"`), ell(24, 32, 15, 9, `fill="${P.glow}" opacity="${broken ? 0.06 : 0.12}"`), ell(24, 40, 14, 3.4, `fill="${P.glow}" opacity="${broken ? 0.08 : 0.2}"`));
  g.push(shp('M6 41Q5 36 11 34.4Q16 33 24 33.6Q33 33 38 35Q43 37 42 41Q24 44 6 41Z', rockC, [5, 33, 43, 44], { lw: 0.8, hlOp: 0.2 }));
  const R = rng(17100 + style);
  const set = style === 1 ? [[24, 39, 9, 30, 1.5], [14, 39, 7, 18, -3], [34, 39.5, 7, 22, 2.6], [19, 41, 5.4, 11, -1], [29.4, 41.4, 5.2, 9, 1.6]] : [[24, 39, 8, 22, -1], [11, 39.4, 6.6, 17, -7], [37, 39.4, 6.6, 19, 8], [17.6, 41, 5, 9, -4], [31, 41.2, 5.2, 11, 5], [24, 41.6, 4, 6, 1]];
  set.sort((a, b) => a[1] - b[1]);
  if (!broken) { for (const [x, y, w, h, t] of set) g.push(crystal(x, y, w, h, t, P)); }
  else { set.forEach(([x, y, w, h, t], i) => { if (i % 2 === 0) g.push(crystalStump(x, y, w, h * 0.32, t * 0.3, P, R)); }); }
  if (broken) { // cacos no chao
    for (const [x, y, s, r] of [[9, 42.4, 3.2, -20], [40, 42, 3.6, 18], [16, 44, 2.4, 40], [33, 44.2, 2.8, -35]]) g.push(`<g transform="rotate(${r} ${x} ${y})">${quad([[x - s, y + 1], [x - s * 0.2, y - s * 1.4], [x + s * 0.8, y + 1]], mix(P.l, C.stone, 0.35), tone(P.d, 0.6), 0.5)}${quad([[x - s * 0.2, y - s * 1.4], [x + s * 0.8, y + 1], [x + s * 0.2, y + 1]], mix(P.d, C.plum, 0.3), tone(P.d, 0.6), 0.4)}</g>`);
  } else {
    for (const [x, y, r] of [[8, 14, 1.2], [41, 10, 1], [36, 22, 0.8], [13, 26, 0.8]]) g.push(`<path d="M${x} ${y - r * 2.6}l${f1(r * 0.7)} ${f1(r * 1.9)}l${f1(r * 1.9)} ${f1(r * 0.7)}l${f1(-r * 1.9)} ${f1(r * 0.7)}l${f1(-r * 0.7)} ${f1(r * 1.9)}l${f1(-r * 0.7)} ${f1(-r * 1.9)}l${f1(-r * 1.9)} ${f1(-r * 0.7)}l${f1(r * 1.9)} ${f1(-r * 0.7)}z" fill="${P.t}" opacity="0.85"/>`);
  }
  return S(48, 48, `<!-- ancora (24,40.8) = (0.5,0.85) -->${g.join('')}`);
}

// ---------------------------------------------------------------- criaturas (vista 3/4 de frente, contorno 1 a 1,5 px)
const SH = (cx = 32, cy = 59, rx = 14, ry = 4, op = 0.35) => ell(cx, cy, rx, ry, `fill="#000" opacity="${op}"`);
function animeEye(cx, cy, rx, ry, iris, o = {}) {
  const pup = o.slit ? `<ellipse cx="${f1(cx)}" cy="${f1(cy + 0.2)}" rx="${f1(rx * 0.7)}" ry="${f1(ry * 0.16)}" fill="${C.ink}"/>` : `<ellipse cx="${f1(cx)}" cy="${f1(cy + 0.4)}" rx="${f1(rx * 0.42)}" ry="${f1(ry * 0.55)}" fill="${C.ink}"/>`;
  return ell(cx, cy, rx, ry, `fill="${C.ink}"`) + ell(cx, cy + 0.3, rx * 0.8, ry * 0.82, `fill="${iris}"`) + pup + ell(cx - rx * 0.3, cy - ry * 0.35, Math.max(0.7, rx * 0.22), Math.max(0.7, rx * 0.22), `fill="#fff"`) + ell(cx + rx * 0.3, cy + ry * 0.35, rx * 0.1, rx * 0.1, `fill="#fff" opacity="0.8"`);
}
const mudC = '#5b4630';
function bogSlime(k) {
  const g = [SH(32, 59, 18, 4.4)];
  if (k === 1) { // massa de lama opaca com olhos
    const d = 'M9 56Q5 47 12 39Q13 28 25 24Q32 19 40 24Q51 28 52 40Q59 47 55 56Q46 60.4 32 60.4Q18 60.4 9 56Z';
    let inner = ''; const R = rng(18100);
    for (let i = 0; i < 9; i++) inner += ell(10 + R() * 44, 28 + R() * 30, 3 + R() * 4, 1.6 + R() * 2, `fill="${pick(R, [mix(mudC, C.ink, 0.35), lite(mudC, 0.12), mix(mudC, C.mossD, 0.4)])}" opacity="0.7"`, R() * 40 - 20);
    inner += `<path d="M16 34Q18 28 26 26" stroke="${C.mist}" stroke-width="1.6" fill="none" opacity="0.32" stroke-linecap="round"/><ellipse cx="17" cy="42" rx="1.4" ry="2.4" fill="${C.mist}" opacity="0.18"/>`;
    inner += `<path d="M13 52Q22 48 32 52T52 51" stroke="${C.ink}" stroke-width="1" fill="none" opacity="0.3"/>`;
    g.push(body(d, mudC, C.ink, 36, inner, { sw: 1.4, op: 0.5 }));
    g.push(body('M30 22Q34 15 41 14Q41 19 38 24Z', X.slimeG, C.ink, 36, '', { sw: 0.9 }), `<path d="M33 22L38 17" stroke="${C.ink}" stroke-width="0.5" opacity="0.6"/>`); // folha na cabeca
    g.push(`<path d="M18 33L14 27" stroke="${C.woodM}" stroke-width="2" stroke-linecap="round"/><path d="M18 33L14 27" stroke="${C.woodL}" stroke-width="0.8" stroke-linecap="round"/>`);
    g.push(animeEye(25, 41, 4.4, 5.6, '#d8c04a'), animeEye(39, 41, 4.4, 5.6, '#d8c04a'));
    g.push(`<path d="M27 50Q32 53.4 37 50" fill="none" stroke="${C.ink}" stroke-width="1.2" stroke-linecap="round"/>`, `<path d="M30.6 51.6l0.8 2l0.8 -2z" fill="${C.mist}"/>`);
    for (const [x, y, r] of [[6, 59, 2.6], [58, 59.4, 2.2], [47, 61, 1.8]]) g.push(body(ellP(x, y, r * 1.3, r), mudC, C.ink, x + 0.4, '', { sw: 0.9 }));
    for (const [x, y, r] of [[53, 24, 2.8], [57, 33, 1.6], [10, 24, 2]]) g.push(ell(x, y, r, r, `fill="${mudC}" stroke="${C.ink}" stroke-width="0.9"`), ell(x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, `fill="${C.mist}" opacity="0.5"`));
    g.push(`<circle cx="46" cy="16" r="3" fill="none" stroke="${C.mist}" stroke-width="0.8" opacity="0.7"/><circle cx="45" cy="15" r="0.7" fill="${C.mist}" opacity="0.8"/>`);
  } else { // gota translucida verde com ossos e vitoria-regia como chapeu
    const d = 'M32 11Q36 22 44 33Q54 45 50 54Q44 60 32 60Q20 60 14 54Q10 45 20 33Q28 22 32 11Z';
    let inner = ell(32, 48, 14, 9, `fill="${lite(X.slimeG, 0.3)}" opacity="0.45"`) + ell(24, 34, 4, 9, `fill="${lite(X.slimeG, 0.5)}" opacity="0.35"`, 20);
    inner += `<path d="M24 52L38 46" stroke="${C.mist}" stroke-width="2.2" stroke-linecap="round"/><circle cx="23" cy="53" r="2" fill="${C.mist}"/><circle cx="39" cy="45" r="2" fill="${C.mist}"/><path d="M24 52L38 46" stroke="${C.ink}" stroke-width="0.4" opacity="0.5"/>`;
    inner += `<path d="M44 44Q40 49 43 55M18 40Q22 45 19 50" stroke="${C.mossD}" stroke-width="1.4" fill="none" opacity="0.8" stroke-linecap="round"/>`;
    inner += `<circle cx="42" cy="38" r="1.8" fill="none" stroke="${C.mist}" stroke-width="0.6" opacity="0.7"/><circle cx="20" cy="46" r="1.2" fill="none" stroke="${C.mist}" stroke-width="0.6" opacity="0.7"/>`;
    g.push(body(d, X.slimeG, C.mossD, 34, inner, { sw: 1.2, op: 0.7 }));
    g.push(`<path d="M24 34Q26 24 32 17" stroke="${C.mist}" stroke-width="1.6" fill="none" opacity="0.4" stroke-linecap="round"/>`);
    g.push(animeEye(26.4, 41, 4, 5.4, C.wine), animeEye(38.6, 41, 4, 5.4, C.wine));
    g.push(`<ellipse cx="32.5" cy="49.6" rx="2.2" ry="1.7" fill="${C.ink}"/><ellipse cx="32.5" cy="50.2" rx="1.2" ry="0.7" fill="${C.wine}"/>`);
    g.push(`<path d="M31 14Q29 8 26 5M33 14Q35 7 39 5M32 13Q32 6 31 2" stroke="${tone(C.mossM, 0.5)}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M31 14Q29 8 26 5M33 14Q35 7 39 5M32 13Q32 6 31 2" stroke="${C.mossL}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`);
    g.push(ell(32, 17, 9, 3.4, `fill="${C.leafGreen}" stroke="${C.ink}" stroke-width="1"`, -8), `<path d="M32 17l6 -2.4" stroke="${C.ink}" stroke-width="0.5" opacity="0.5"/>`, ell(29, 15.8, 3, 0.9, `fill="${C.mist}" opacity="0.3"`));
    g.push(ell(52, 58.4, 3, 1.4, `fill="${X.slimeG}" stroke="${C.ink}" stroke-width="0.9"`), ell(10, 59, 2.4, 1.2, `fill="${X.slimeG}" stroke="${C.ink}" stroke-width="0.9"`));
  }
  return S(64, 64, `<!-- ancora: pes em (32,60) = (0.5,0.9375) -->${g.join('')}`);
}
function giantFrog(k) {
  const g = [SH(32, 59, 22, 4.6)];
  const skin = k === 1 ? X.froG : mix(C.slate, C.ink, 0.35), skinD = k === 1 ? C.mossD : C.ink;
  if (k === 1) { // sapo agachado, largo, olhos saltados
    for (const s of [-1, 1]) { // coxas traseiras + pes palmados
      g.push(body(ellP(32 + s * 19, 49, 9, 10.4), skin, skinD, 32 + s * 19 + 1, '', { sw: 1.3, op: 0.5 }));
      g.push(body(`M${32 + s * 12} 59.6L${32 + s * 15} 55.6L${32 + s * 17} 59L${32 + s * 20} 55.2L${32 + s * 22} 59L${32 + s * 26} 56L${32 + s * 27} 60.4Z`, skin, skinD, 38, '', { sw: 1, op: 0.45 }));
    }
    let inner = '';
    for (const [x, y, r] of [[22, 36, 3], [30, 30, 2.4], [42, 34, 3.2], [37, 42, 2.4], [26, 44, 2.2]]) inner += ell(x, y, r, r * 0.8, `fill="${C.ink}" opacity="0.3"`);
    inner += `<path d="M19 38Q32 31 45 38" stroke="${lite(skin, 0.3)}" stroke-width="1.6" fill="none" opacity="0.4" stroke-linecap="round"/>`;
    g.push(body(ellP(32, 44, 20, 15), skin, skinD, 36, inner, { sw: 1.4, op: 0.5 }));
    g.push(body(ellP(32, 52.6, 11.4, 6.4), X.froBelly, mix(X.froBelly, C.mossD, 0.5), 36, `<path d="M24 50Q32 53 40 50M26 55Q32 57 38 55" stroke="${C.ink}" stroke-width="0.5" fill="none" opacity="0.35"/>`, { sw: 0.9, op: 0.5 }));
    g.push(body('M14 33Q16 24 32 24Q48 24 50 33Q50 41 32 41.4Q14 41 14 33Z', skin, skinD, 37, '', { sw: 1.4, op: 0.5 }));
    for (const s of [-1, 1]) { g.push(body(ellP(32 + s * 11.4, 24, 7, 6.6), skin, skinD, 32 + s * 11.4 + 2, '', { sw: 1.3, op: 0.5 })); g.push(animeEye(32 + s * 11.4, 24, 4.4, 4.8, '#e0c24a')); g.push(`<path d="M${32 + s * 11.4 - 5} ${s < 0 ? 20.8 : 20.4}Q${32 + s * 11.4} 17.6 ${32 + s * 11.4 + 5} 20.8" stroke="${C.ink}" stroke-width="1" fill="none"/>`); }
    g.push(`<path d="M15 35Q32 46 49 35" fill="none" stroke="${C.ink}" stroke-width="1.5" stroke-linecap="round"/>`);
    g.push(`<path d="M29 40.6Q32 49 36 42.4Q34 41 29 40.6Z" fill="${C.wine}" stroke="${C.ink}" stroke-width="0.9" stroke-linejoin="round"/>`, `<path d="M32.4 42.4L32.6 46" stroke="${C.ink}" stroke-width="0.4" opacity="0.6"/>`);
    g.push(`<circle cx="28" cy="31.6" r="0.55" fill="${C.ink}"/><circle cx="36" cy="31.6" r="0.55" fill="${C.ink}"/>`);
    for (const s of [-1, 1]) g.push(body(ellP(32 + s * 11, 56.6, 4.4, 4.2), skin, skinD, 32 + s * 11 + 1, '', { sw: 1.1, op: 0.5 }), `<path d="M${32 + s * 11 - 3} 59.4l0.2 1.6M${32 + s * 11} 59.8l0 1.6M${32 + s * 11 + 3} 59.4l-0.2 1.6" stroke="${C.ink}" stroke-width="0.8" stroke-linecap="round"/>`);
  } else { // sapo venenoso sentado, saco vocal inflado, olhos dourados de fenda
    const wineP = mix(C.wine, C.skin, 0.12);
    for (const s of [-1, 1]) { // pernas dobradas finas
      g.push(`<path d="M${32 + s * 12} 52Q${32 + s * 25} 48 ${32 + s * 23} 58" stroke="${C.ink}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${32 + s * 12} 52Q${32 + s * 25} 48 ${32 + s * 23} 58" stroke="${skin}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
      g.push(`<path d="M${32 + s * 23} 58L${32 + s * 28.6} 59.6M${32 + s * 23} 58.4L${32 + s * 27} 61.2" stroke="${skin}" stroke-width="2" stroke-linecap="round"/><circle cx="${32 + s * 28.6}" cy="59.6" r="1.2" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"/><circle cx="${32 + s * 27}" cy="61" r="1.1" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"/>`);
    }
    let inner = '';
    const R = rng(19300);
    for (const [x, y, r] of [[22, 40, 3], [41, 38, 3.4], [26, 50, 2.6], [39, 50, 2.4], [32, 33, 2.4], [20, 32, 2]]) inner += ell(x, y, r, r * 0.9, `fill="${C.wine}" stroke="${C.gold}" stroke-width="0.5"`) + ell(x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, `fill="${C.mist}" opacity="0.5"`);
    inner += `<path d="M16 36Q20 30 26 29" stroke="${C.mist}" stroke-width="1.4" fill="none" opacity="0.3" stroke-linecap="round"/>`;
    g.push(body('M32 15Q45 15 47 29Q53 41 47 55Q32 60.6 17 55Q11 41 17 29Q19 15 32 15Z', skin, C.ink, 35, inner, { sw: 1.4, op: 0.5 }));
    g.push(body(ellP(32, 40, 8.6, 8), wineP, mix(C.wine, C.ink, 0.4), 34, `<path d="M26 36Q32 33 38 36" stroke="${C.mist}" stroke-width="1" fill="none" opacity="0.4"/><path d="M27 43Q32 46 37 43M28 40Q32 42 36 40" stroke="${C.ink}" stroke-width="0.4" fill="none" opacity="0.35"/>`, { sw: 1.1, op: 0.45 }));
    for (const s of [-1, 1]) { g.push(body(ellP(32 + s * 9.4, 20.6, 6.6, 6.6), skin, C.ink, 32 + s * 9.4 + 1.6, '', { sw: 1.3, op: 0.5 })); g.push(animeEye(32 + s * 9.4, 20.6, 4.2, 4.6, C.gold, { slit: true })); }
    g.push(`<path d="M20 29Q32 34 44 29" fill="none" stroke="${C.ink}" stroke-width="1.3" stroke-linecap="round"/>`, `<circle cx="30" cy="25" r="0.5" fill="${C.ink}"/><circle cx="34" cy="25" r="0.5" fill="${C.ink}"/>`);
    for (const s of [-1, 1]) g.push(`<path d="M${32 + s * 9} 54L${32 + s * 12} 59" stroke="${C.ink}" stroke-width="3.8" stroke-linecap="round"/><path d="M${32 + s * 9} 54L${32 + s * 12} 59" stroke="${skin}" stroke-width="2.2" stroke-linecap="round"/><circle cx="${32 + s * 12.4}" cy="59.6" r="1.4" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"/>`);
  }
  return S(64, 64, `<!-- ancora: pes em (32,60) = (0.5,0.9375) -->${g.join('')}`);
}
function caveBat(k) {
  const g = [SH(32, 59.4, k === 1 ? 11 : 9, 3, 0.22)];
  const fur = k === 1 ? mix(C.plum, C.slate, 0.35) : mix(C.plum, C.ink, 0.15), mem = k === 1 ? mix(C.plum, C.wine, 0.3) : mix(C.plum, C.slate, 0.25);
  const wing = (s) => { // s=-1 esquerda, +1 direita; ombro em (32+s*6, 30)
    const X0 = (x) => 32 + s * (x - 32);
    if (k === 1) {
      const d = `M${X0(38)} 27L${X0(62)} 13Q${X0(63)} 20 ${X0(58)} 23Q${X0(59)} 28 ${X0(54)} 29Q${X0(53)} 36 ${X0(48)} 38Q${X0(47)} 44 ${X0(42)} 44Q${X0(41)} 38 ${X0(38)} 37Z`;
      const bones = `<path d="M${X0(38)} 27L${X0(62)} 13M${X0(38)} 29L${X0(58)} 25M${X0(38)} 31L${X0(52)} 38M${X0(38)} 33L${X0(44)} 44" stroke="${C.ink}" stroke-width="0.9" fill="none" stroke-linecap="round"/>`;
      return body(d, mem, C.ink, s < 0 ? 0 : 36, bones, { sw: 1.3, op: s < 0 ? 0.15 : 0.5 }) + `<path d="M${X0(44)} 22L${X0(56)} 16" stroke="${C.mist}" stroke-width="0.8" opacity="0.25"/>`;
    }
    const d = `M${X0(38)} 28L${X0(58)} 4Q${X0(58)} 12 ${X0(54)} 16Q${X0(60)} 18 ${X0(56)} 24Q${X0(55)} 30 ${X0(50)} 32Q${X0(50)} 39 ${X0(44)} 40Q${X0(42)} 36 ${X0(38)} 36Z`;
    const bones = `<path d="M${X0(38)} 28L${X0(58)} 4M${X0(38)} 30L${X0(56)} 24M${X0(38)} 32L${X0(50)} 32" stroke="${C.ink}" stroke-width="0.9" fill="none" stroke-linecap="round"/>${ell(X0(50), 21, 2, 1.4, `fill="${C.ink}" opacity="0.6"`)}${ell(X0(46), 33.4, 1.4, 1, `fill="${C.ink}" opacity="0.6"`)}`;
    return body(d, mem, C.ink, s < 0 ? 0 : 36, bones, { sw: 1.3, op: s < 0 ? 0.15 : 0.5 });
  };
  g.push(wing(-1), wing(1));
  g.push(`<path d="M29 40l-1.2 5M35 40l1.2 5" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M29 40l-1.2 5M35 40l1.2 5" stroke="${fur}" stroke-width="1" stroke-linecap="round"/>`);
  if (k === 1) {
    g.push(body(ellP(32, 32, 6.6, 9.4), fur, C.ink, 34, `<path d="M28 31Q32 35 36 31M28 35Q32 39 36 35" stroke="${C.ink}" stroke-width="0.6" fill="none" opacity="0.45"/>`, { sw: 1.3 }));
    for (const s of [-1, 1]) g.push(body(`M${32 + s * 3} 21L${32 + s * 8} 9L${32 + s * 9.4} 22Z`, fur, C.ink, 33, `<path d="M${32 + s * 5} 20L${32 + s * 7.6} 13L${32 + s * 8} 20Z" fill="${C.wine}" opacity="0.8"/>`, { sw: 1.2 }));
    g.push(body(ellP(32, 22.6, 8, 7.2), fur, C.ink, 35, '', { sw: 1.3 }));
    g.push(animeEye(28.6, 22, 2.5, 3, C.wine), animeEye(35.4, 22, 2.5, 3, C.wine));
    g.push(`<path d="M30 26.6Q32 28.6 34 26.6" fill="none" stroke="${C.ink}" stroke-width="1"/>`, `<path d="M30.4 27l0.5 2.2l0.7 -2zM33.4 27l0.5 2l0.7 -2.2z" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.3"/>`, `<path d="M26 19L30 20.6M38 19L34 20.6" stroke="${C.ink}" stroke-width="1"/>`);
  } else {
    g.push(body(ellP(32, 37, 5, 6), mix(fur, C.mist, 0.1), C.ink, 34, `<ellipse cx="32" cy="38" rx="3" ry="4" fill="${C.mist}" opacity="0.5"/>`, { sw: 1.2 }));
    for (const s of [-1, 1]) g.push(body(`M${32 + s * 5} 22L${32 + s * 13} 4L${32 + s * 13.4} 25Z`, fur, C.ink, 33, `<path d="M${32 + s * 7.6} 21L${32 + s * 12} 9L${32 + s * 12} 21Z" fill="${C.mist}" opacity="0.35"/>`, { sw: 1.2 }));
    g.push(body(ellP(32, 27, 11.4, 10.2), fur, C.ink, 36, `<ellipse cx="32" cy="32" rx="6.4" ry="4.4" fill="${C.mist}" opacity="0.28"/>`, { sw: 1.4 }));
    g.push(animeEye(26.6, 26, 3.8, 4.6, C.gold), animeEye(37.4, 26, 3.8, 4.6, C.gold));
    g.push(`<path d="M24.6 20.4L29 22.4M39.4 20.4L35 22.4" stroke="${C.ink}" stroke-width="1.1" stroke-linecap="round"/>`, `<path d="M29.4 32Q32 34.4 34.6 32" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`, `<path d="M30.4 32.6l0.7 2.6l0.8 -2.4z" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.35"/>`, `<ellipse cx="32" cy="29.4" rx="1" ry="0.6" fill="${C.ink}"/>`);
  }
  return S(64, 64, `<!-- ancora: pes (chao) em (32,60) = (0.5,0.9375); morcego paira ~28 px acima da sombra -->${g.join('')}`);
}
function stoneGolem(k) {
  const g = [SH(32, 75.4, 24, 5.6, 0.38)];
  const R = rng(20100 + k);
  const rock = k === 1 ? mix(C.stone, C.plum, 0.38) : mix(C.stone, C.slate, 0.12), rockD = C.ink;
  const lumpP = (cx, cy, rx, ry, n = 8) => lump(cx, cy, rx, ry, R, n, 0.16);
  const crack = (x, y, n = 4) => { let d = `M${f1(x)} ${f1(y)}`; for (let s = 0; s < n; s++) { x += R() * 5 - 2.5; y += 3 + R() * 3; d += `L${f1(x)} ${f1(y)}`; } return `<path d="${d}" stroke="${C.ink}" stroke-width="0.8" fill="none" stroke-linejoin="round" opacity="0.8"/>`; };
  const glowC = k === 1 ? X.crysL : C.wine;
  if (k === 1) { // bloco pesado, ombros enormes, nucleo azul
    for (const s of [-1, 1]) g.push(body(poly([[32 + s * 3, 56], [32 + s * 14, 56], [32 + s * 15, 72], [32 + s * 17, 75.6], [32 + s * 2, 75.6]]), rock, rockD, s < 0 ? 24 : 40, crack(32 + s * 8, 60, 3), { sw: 1.4 }));
    for (const s of [-1, 1]) { // bracos grossos pendendo
      g.push(body(lumpP(32 + s * 24.4, 51, 6.4, 13, 8), rock, rockD, 32 + s * 24.4 + 1, crack(32 + s * 24, 44, 3), { sw: 1.4 }));
      g.push(body(lumpP(32 + s * 25, 64, 8.4, 7.4, 9), mix(rock, C.mist, 0.06), rockD, 32 + s * 25 + 1.5, `<path d="M${32 + s * 22} 60l${s * 6} 1M${32 + s * 22} 64l${s * 6} 1" stroke="${C.ink}" stroke-width="0.7" opacity="0.6"/>`, { sw: 1.4 }));
    }
    g.push(body(poly([[16, 28], [48, 28], [52, 44], [46, 60], [18, 60], [12, 44]]), rock, rockD, 36, crack(24, 34, 5) + crack(40, 40, 4) + `<path d="M18 46Q32 50 46 46" stroke="${C.ink}" stroke-width="0.8" fill="none" opacity="0.5"/>` + `<path d="M20 31L26 31M36 32L44 31" stroke="${C.mist}" stroke-width="1.2" opacity="0.2"/>`, { sw: 1.5, op: 0.5 }));
    g.push(`<path d="M30 40L33 45L30 49L33 54" stroke="${X.glow}" stroke-width="3.4" fill="none" opacity="0.2" stroke-linejoin="round"/><path d="M30 40L33 45L30 49L33 54" stroke="${X.crysL}" stroke-width="1.4" fill="none" stroke-linejoin="round"/><path d="M30 40L33 45L30 49L33 54" stroke="${X.crysT}" stroke-width="0.5" fill="none"/>`);
    for (const s of [-1, 1]) g.push(body(lumpP(32 + s * 16, 30, 9, 6.4, 8), mix(rock, C.mist, 0.06), rockD, 32 + s * 16 + 2, s < 0 ? `<path d="M2 28Q10 24 18 28Q12 32 4 32Z" fill="${C.mossD}" opacity="0.9"/>` : `<path d="M50 28Q56 25 60 29Q54 32 49 31Z" fill="${C.mossD}" opacity="0.8"/>`, { sw: 1.4 }));
    g.push(body(poly([[23, 14], [41, 14], [44, 24], [40, 30], [24, 30], [20, 24]]), mix(rock, C.mist, 0.04), rockD, 36, '', { sw: 1.5 }));
    g.push(`<path d="M24 20L30 21.6M40 20L34 21.6" stroke="${C.ink}" stroke-width="1.4" stroke-linecap="round"/>`);
    for (const x of [27.4, 36.6]) g.push(ell(x, 23.4, 4, 2.8, `fill="${X.glow}" opacity="0.25"`), `<path d="M${x - 2.6} 22.4L${x + 2.6} 23L${x + 2.2} 25L${x - 2.2} 24.6Z" fill="${X.crysT}" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/>`);
    g.push(`<path d="M28 27.4L36 27.4" stroke="${C.ink}" stroke-width="1" opacity="0.7"/>`);
  } else { // estatua gotica esguia, pedras empilhadas, olhos dourados, fenda vinho
    for (const s of [-1, 1]) g.push(body(poly([[32 + s * 2, 54], [32 + s * 9, 54], [32 + s * 9.4, 70], [32 + s * 11.6, 75.6], [32 + s * 1.6, 75.6]]), rock, rockD, s < 0 ? 27 : 38, crack(32 + s * 5.6, 60, 3) + `<path d="M${32 + s * 2} 62l${s * 7} 0.6" stroke="${C.ink}" stroke-width="0.6" opacity="0.5"/>`, { sw: 1.3 }));
    g.push(body(lumpP(32, 49, 15, 8.6, 9), dark(rock, 0.18), rockD, 36, crack(26, 44, 2), { sw: 1.4 }));
    g.push(body(lumpP(32, 38, 12.6, 9, 9), rock, rockD, 36, crack(38, 33, 3), { sw: 1.4 }));
    g.push(body(lumpP(32, 28.4, 15.6, 7.6, 9), mix(rock, C.mist, 0.05), rockD, 37, `<path d="M20 26Q32 23 44 26" stroke="${C.mist}" stroke-width="1" fill="none" opacity="0.25"/>`, { sw: 1.4 }));
    g.push(`<path d="M32 33L30 40L33 46" stroke="${C.wine}" stroke-width="3.6" fill="none" opacity="0.25" stroke-linejoin="round"/><path d="M32 33L30 40L33 46" stroke="${mix(C.wine, C.ember ?? '#d98a3a', 0.45)}" stroke-width="1.4" fill="none" stroke-linejoin="round"/><path d="M32 33L30 40L33 46" stroke="${C.gold}" stroke-width="0.5" fill="none"/>`);
    // bracos longos: esquerdo inteiro, direito quebrado
    g.push(body(lumpP(15.4, 46, 4.4, 16, 8), rock, rockD, 16.6, crack(15, 36, 4), { sw: 1.4 }));
    g.push(body(lumpP(15.6, 64.6, 6.4, 6, 8), mix(rock, C.mist, 0.06), rockD, 17.6, '', { sw: 1.4 }));
    g.push(body(poly([[44, 30], [52, 31], [53, 46], [51, 52], [47, 49], [45, 53], [43, 44]]), rock, rockD, 49, crack(48, 36, 3), { sw: 1.4 }));
    g.push(`<path d="M46 53L45 56L48 55L50 58L51 54" stroke="${C.ink}" stroke-width="0.7" fill="none"/>`, body(lumpP(52.6, 66, 2.6, 2, 6), rock, rockD, 53, '', { sw: 1 }), body(lumpP(46, 70, 2.8, 1.8, 6), rock, rockD, 47, '', { sw: 1 }));
    // cabeca com elmo ogival
    g.push(body('M23 20Q23 10 32 3Q41 10 41 20L40 27Q32 31 24 27Z', mix(rock, C.mist, 0.05), rockD, 36, `<path d="M32 4L32 14" stroke="${C.ink}" stroke-width="0.6" opacity="0.5"/><path d="M26 22L38 22" stroke="${C.ink}" stroke-width="1.6"/>`, { sw: 1.5 }));
    for (const x of [28, 36]) g.push(ell(x, 22.4, 3.4, 2.6, `fill="${C.gold}" opacity="0.3"`), `<path d="M${x - 2.2} 21.4L${x + 2.2} 21.4L${x + 1.4} 23.8L${x - 1.4} 23.8Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5" stroke-linejoin="round"/>`);
    g.push(`<path d="M28 6.4Q32 3 36 6.4" stroke="${C.gold}" stroke-width="0.9" fill="none" opacity="0.8"/>`, `<path d="M26 14L30 16M38 14L34 16" stroke="${C.gold}" stroke-width="0.6" opacity="0.7"/>`);
  }
  return S(64, 80, `<!-- ancora: pes em (32,76) = (0.5,0.95); quadro 64x80 -->${g.join('')}`);
}

// ---------------------------------------------------------------- icones 32x32
function iconReed(k) {
  const g = [];
  if (k === 1) { // feixe amarrado de juncos com uma tifa
    for (const [x1, y1, w, b, c] of [[5, 9, 3.4, -2, C.mossM], [24, 6, 3.4, 2, C.mossL], [9, 4, 3.6, -1, C.mossL], [21, 3, 3.4, 1.5, C.mossM]]) g.push(blade(15 + (x1 < 15 ? -1 : 1), 28, x1, y1, w, c, b, 0.9));
    g.push(`<path d="M16.4 28Q15 18 16.2 8" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M16.4 28Q15 18 16.2 8" stroke="${C.mossM}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`);
    g.push(shp('M13.6 14Q13.2 6 16.2 3Q19.2 6 18.8 14Q16.2 15.6 13.6 14Z', X.cattail, [13, 3, 19, 15.6], { lw: 1, hlOp: 0.4 }), `<path d="M16.2 3L16.2 0.6" stroke="${C.ink}" stroke-width="1.2" stroke-linecap="round"/>`);
    g.push(`<path d="M8 24Q16 27.4 24 24L24.4 28Q16 31.6 7.6 28Z" fill="${C.wine}" stroke="${C.ink}" stroke-width="1" stroke-linejoin="round"/><path d="M9 25L23 25" stroke="${lite(C.wine, 0.4)}" stroke-width="0.6" opacity="0.7"/><circle cx="16" cy="27.6" r="1.3" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"/>`);
  } else { // junco unico com pluma e folhas largas
    for (const [x1, y1, w, b, c] of [[3, 14, 5, -3, C.mossM], [29, 14, 5, 3, C.mossL], [8, 20, 5, -2, C.mossL], [24, 20, 5, 2, C.mossM]]) g.push(blade(16 + (x1 < 16 ? -1 : 1), 29, x1, y1, w, c, b, 1));
    g.push(`<path d="M16 29Q15.4 18 16.2 6" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M16 29Q15.4 18 16.2 6" stroke="${C.bladeL}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`);
    g.push(shp('M16.4 2Q11 5 12 13Q14 20 16.4 22Q19 20 20.8 13Q21.6 5 16.4 2Z', lite(C.stone, 0.45), [11, 2, 22, 22], { lw: 1, shOp: 0.45 }));
    for (let q = 0; q < 6; q++) g.push(`<path d="M16.4 ${6 + q * 2.8}l${q % 2 ? 4.6 : -4.4} -1.6" stroke="${C.mist}" stroke-width="0.7" stroke-linecap="round"/>`);
  }
  return g.join('');
}
function iconPeat(k) {
  const g = [];
  if (k === 1) { // torrao esfarelado com musgo e fibras
    const d = 'M3 22Q2 13 10 9.6Q16 7 23 9.6Q31 13 29.6 22Q28 27.6 16 28.4Q4.4 27.6 3 22Z';
    g.push(shp(d, X.peatD, [2, 8, 30, 29], { lw: 1.2, hlOp: 0.25, shOp: 0.75, extra: `<path d="M5 18Q11 14 17 17T28 16M6 23Q12 20 18 22T29 21" stroke="${X.peatL}" stroke-width="0.9" fill="none" opacity="0.9"/><path d="M8 14l4 -1.4M18 12l4 1M12 25l4 0.6M23 25l3 -1" stroke="${C.ink}" stroke-width="0.8" opacity="0.6"/>` }));
    g.push(`<path d="M7 13Q10 8 17 8.6Q23 9 25 12.6Q19 12 15 14.6Q10 14 7 13Z" fill="${C.mossD}" stroke="${tone(C.mossD, 0.6)}" stroke-width="0.8" stroke-linejoin="round"/>`);
    for (const [x, y] of [[11, 10.6], [17, 10], [22, 11.6]]) g.push(`<path d="M${x} ${y}l-1.2 -3M${x + 0.5} ${y}l0.8 -3.4M${x} ${y}l2 -2.4" stroke="${C.mossL}" stroke-width="0.9" stroke-linecap="round"/>`);
    g.push(ell(11.4, 15.4, 2.6, 1, `fill="${C.mist}" opacity="0.2"`, -20));
  } else { // tijolos de turfa empilhados
    const brick = (a) => ({ t: lite(X.peatL, 0.1 + a), l: X.peatL, r: X.peatD, line: C.ink });
    g.push(isoBox(10, 25, 8.4, 6, brick(0)), isoBox(22.4, 25.4, 8.4, 6, brick(0)), isoBox(16.2, 18, 8.4, 6, brick(0.08)));
    for (const [x, y] of [[16.2, 8.4], [10, 16], [22.4, 16.4]]) g.push(`<path d="M${x - 3.6} ${y + 1}l7 0.4M${x - 3} ${y - 1}l5.4 -0.2" stroke="${C.ink}" stroke-width="0.6" opacity="0.5"/>`);
    g.push(`<path d="M10.4 8.6Q14 4.4 19.4 5.4Q23.6 6.4 24 9Q18 9.4 15.6 11.4Q12 10.6 10.4 8.6Z" fill="${C.mossD}" stroke="${tone(C.mossD, 0.6)}" stroke-width="0.8" stroke-linejoin="round"/>`);
    g.push(`<path d="M5.6 15L9.4 14M25.6 15L28.6 14.6" stroke="${C.mossL}" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/>`);
  }
  return g.join('');
}
function iconOre(k) {
  const oreC = k === 1 ? C.gold : X.steel, rockC = k === 1 ? mix(C.stone, C.plum, 0.42) : mix(C.stone, C.plum, 0.3);
  const g = [];
  const d = k === 1 ? 'M4 22L6 12L14 5L24 6L29 14L28 24L20 29L9 28Z' : 'M3 21L8 10L16 4L25 8L30 17L26 27L15 30L6 27Z';
  let inner = `<path d="M6 12L14 5L16 14L9 28Z" fill="${C.mist}" opacity="0.12"/><path d="M14 5L16 14L24 6M16 14L20 29" stroke="${C.ink}" stroke-width="0.9" fill="none" opacity="0.6"/><path d="M28 24L20 29L16 14L29 14Z" fill="${C.ink}" opacity="0.25"/>`;
  g.push(shp(d, rockC, [3, 4, 30, 30], { lw: 1.3, hlOp: 0.25, shOp: 0.6, extra: inner }));
  if (k === 1) { for (const [x, y, r] of [[11, 15, 3.4], [21, 18, 4], [15, 23.6, 2.8], [23, 10, 2.4]]) g.push(`<path d="${lump(x, y, r * 1.2, r, rng(x * 3 + y), 6, 0.2)}" fill="${C.gold}" stroke="${tone(C.gold, 0.75)}" stroke-width="1"/><path d="${poly([[x - r, y], [x - r * 0.3, y - r * 0.9], [x + r * 0.2, y - r * 0.5], [x - r * 0.3, y + r * 0.1]])}" fill="${lite(C.gold, 0.6)}"/>`); }
  else { for (const [x, y, r] of [[11, 14, 3.8], [21, 17, 4.4], [14, 23, 3], [23, 9, 2.6]]) g.push(`<path d="${poly([[x - r, y + r * 0.4], [x - r * 0.6, y - r * 0.8], [x + r * 0.5, y - r], [x + r, y + r * 0.1], [x + r * 0.2, y + r * 0.9]])}" fill="${X.steel}" stroke="${tone(X.steel, 0.8)}" stroke-width="1" stroke-linejoin="round"/><path d="${poly([[x - r * 0.6, y - r * 0.8], [x + r * 0.5, y - r], [x + r * 0.1, y - r * 0.1], [x - r * 0.7, y + r * 0.1]])}" fill="${C.mist}" opacity="0.75"/><path d="${poly([[x + r * 0.3, y], [x + r, y + r * 0.1], [x + r * 0.2, y + r * 0.9]])}" fill="${C.slate}" opacity="0.6"/>`); }
  g.push(`<path d="M24 20l0.8 2.4l2.4 0.8l-2.4 0.8l-0.8 2.4l-0.8 -2.4l-2.4 -0.8l2.4 -0.8z" fill="${C.mist}" opacity="0.9"/>`);
  return g.join('');
}
function iconCrystal(k) {
  const P = k === 1 ? { l: X.crysL, m: X.crysM, d: X.crysD, t: X.crysT, glow: X.glow } : { l: X.vioL, m: X.vioM, d: X.vioD, t: X.vioT, glow: X.vioGlow };
  const g = [ell(16, 18, 14, 12, `fill="${P.glow}" opacity="0.14"`)];
  const set = k === 1 ? [[16, 28, 10, 24, 1], [8, 28.6, 7, 14, -2.4], [24, 28.6, 7, 17, 2.4]] : [[16, 28, 9, 17, -1], [7, 28.6, 7, 12, -5], [25, 28.6, 7, 14, 5], [16, 29.6, 5, 24, 1]];
  set.sort((a, b) => a[3] > b[3] ? -1 : 1);
  for (const [x, y, w, h, t] of (k === 1 ? set : [set[3], set[1], set[2], set[0]].reverse().reverse())) g.push(crystal(x, y, w, h, t, P).replace(/stroke-width="0.6"/g, 'stroke-width="0.9"').replace(/stroke-width="0.5"/g, 'stroke-width="0.8"'));
  return g.join('');
}
function icon(kind, k) {
  const gl = { reed: iconReed, peat: iconPeat, ore: iconOre, crystal: iconCrystal }[kind](k);
  if (k === 1) return S(32, 32, `<!-- icone 32x32, sem moldura -->${gl}`);
  return S(32, 32, `<!-- icone 32x32, medalhao escuro -->` + `<circle cx="16" cy="16" r="15.4" fill="${C.ink}"/><circle cx="16" cy="16" r="14.2" fill="${mix(C.plum, C.ink, 0.25)}"/><path d="M16 2.6A13.4 13.4 0 0 0 4.4 9" fill="none" stroke="${lite(C.plum, 0.4)}" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>` +
    `<g transform="translate(16 16.6) scale(0.74) translate(-16 -16)">${gl}</g><circle cx="16" cy="16" r="15" fill="none" stroke="${C.gold}" stroke-width="0.8" opacity="0.8"/>`);
}

// ---------------------------------------------------------------- registro de assets (classes CSS) e mosaico
const css = [], classOf = new Map();
let cn = 0;
function regUri(key, uri) { if (!classOf.has(key)) { const c = `a${++cn}`; classOf.set(key, c); css.push(`.${c}{background-image:url(${uri})}`); } return classOf.get(key); }
const regSvg = (svg) => regUri(svg, `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
const pngCache = new Map();
const regPng = (p) => regUri(p, `data:image/png;base64,${(pngCache.get(p) ?? (pngCache.set(p, readFileSync(p).toString('base64')), pngCache.get(p)))}`);
const tileCache = new Map();
const tileSvgOf = (m, v) => { const k = `${m.seed}:${v}`; if (!tileCache.has(k)) tileCache.set(k, groundTile(m, v)); return tileCache.get(k); };
const PAD = 70, MW = 384, MH = 5 * 32 + TH + PAD + 6;
const PLAYER = join(APP, 'personagem', 'player_s.png'), GOBLIN = join(APP, 'inimigos', 'goblin_scout.png');
const scaleSvg = (svg, k) => svg.replace(/width="(\d+)" height="(\d+)"/, (m, w, h) => `width="${w * k}" height="${h * k}"`);
function mosaic(rows, legend, scale, o = {}) {
  const N = rows.length, at = (i, j) => legend[rows[i][j]];
  const cells = []; for (let i = 0; i < N; i++) for (let j = 0; j < rows[0].length; j++) cells.push([i, j]);
  cells.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  const parts = [], X0 = (rows[0].length - 1) * 32;
  const put = (cls, x, y, w, h) => `<div class="${cls}" style="left:${f1(x * scale)}px;top:${f1(y * scale)}px;width:${w * scale}px;height:${h * scale}px"></div>`;
  for (const [i, j] of cells) {
    const m = at(i, j), x = (j - i) * 32 + X0, y = (i + j) * 16 + PAD, v = ((i * 7 + j * 3) % 3) % m.nv;
    if (m.block) {
      const u = legend[m.under];
      parts.push(put(regSvg(tileSvgOf(u, (i * 5 + j) % u.nv)), x, y, TW, TH), put(regSvg(m.svg((i + j) % m.nv)), x, y - 20, 64, 62));
    } else parts.push(put(regSvg(tileSvgOf(m, v)), x, y, TW, TH));
    for (const it of o.items ?? []) if (it.i === i && it.j === j) parts.push(put(regSvg(it.svg), x + 32 + (it.dx ?? 0) - it.ax, y + 16 + (it.dy ?? 0) - it.ay, it.w, it.h));
    if (o.player && o.player[0] === i && o.player[1] === j) parts.push(put(regPng(PLAYER), x, y + 16 - 92, 64, 96));
    if (o.goblin && o.goblin[0] === i && o.goblin[1] === j) parts.push(put(regPng(GOBLIN), x, y + 16 - 60, 64, 64));
  }
  return `<div class="comp" style="width:${MW * scale}px;height:${MH * scale}px">${parts.join('')}</div>`;
}
const scenePair = (rows, legend, o) => `<div class="row" style="align-items:flex-start"><div><div class="cap2">1x</div>${mosaic(rows, legend, 1, o)}</div><div><div class="cap2">2x</div>${mosaic(rows, legend, 2, o)}</div></div>`;
const it = (svg, ax, ay, w, h, i, j, dx = 0, dy = 0) => ({ svg, ax, ay, w, h, i, j, dx, dy });

// ---------------------------------------------------------------- temas
const L = (o, ex) => Object.fromEntries(Object.entries(ex).map(([k, n]) => [k, MAT[o][n]]));
const tl = (name, svg, k = 3, w = 64, h = 42) => ({ name, svg, w, h, k });
const THEMES = [
  {
    id: 'pantano_tiles', title: 'A. Pântano: tiles', note: 'Losango 64x42 (âncora (0.5, 0.381) = (32,16)), sem contorno marcado, laterais de 10 px. Turfa (4 var.), lama (3 var.), água parada rasa (3 var.). Sem peças de transição nos esboços (a mistura com grama/outros chãos fica para o gerador de transições, como na floresta/água aprovadas).',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'pintado suave: turfa escura com tufos de musgo e poças, lama lisa e brilhante com bolhas, água esverdeada com vitórias-régias' : 'gráfico: turfa em touceiras radiais com fendas d’água e cogumelos vinho, lama com marcas concêntricas, seixos e pegadas, água coberta de lentilha-d’água com folhas mortas e bolhas',
      items: [...[0, 1, 2, 3].map((v) => tl(`swamp_floor_${v + 1}`, tileSvgOf(MAT[o].swamp, v))), ...[0, 1, 2].map((v) => tl(`mud_${v + 1}`, tileSvgOf(MAT[o].mud, v))), ...[0, 1, 2].map((v) => tl(`bog_water_${v + 1}`, tileSvgOf(MAT[o].bog, v)))],
      scene: () => scenePair(['sssssm', 'ssmmbs', 'smmbbs', 'sbbbms', 'sbbsss', 'ssssss'], L(o, { s: 'swamp', m: 'mud', b: 'bog' }), { player: [3, 2], goblin: [1, 4] }),
    })),
  },
  {
    id: 'caverna_tiles', title: 'B. Cavernas: piso e parede', note: 'Piso 64x42 (4 var., âncora (32,16)); bloco alto de parede 64x62 (3 var., âncora (0.5, 0.58) = (32,36), 20 px acima do chão + 10 de profundidade, como tile_rock_block) mais escuro e com silhueta lascada nas arestas verticais.',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'piso de lajes lisas ameixa-escuro com brilho suave e fissuras finas; parede facetada em colunas angulosas com fissuras e lascas' : 'piso de rocha natural poeirenta com tocos de estalagmite e poças de gotejamento; parede em estratos ondulados com veios de cristal azul luminoso',
      items: [...[0, 1, 2, 3].map((v) => tl(`cave_floor_${v + 1}`, tileSvgOf(MAT[o].cave, v))), ...[0, 1, 2].map((v) => tl(`cave_block_${v + 1}`, caveBlock(o, v), 3, 64, 62))],
      scene: () => scenePair(['cccccc', 'ccRRcc', 'cRRRRc', 'ccRccc', 'cccccc', 'cccccc'], L(o, { c: 'cave', R: 'block' }), { player: [3, 3], goblin: [4, 1] }),
    })),
  },
  {
    id: 'recursos', title: 'C. Recursos coletáveis (e versão esgotada)', note: 'Âncora no pé: juncos 32x40 (0.5,0.9); turfa 32x24 (0.5,0.7); veio de minério 64x48 (0.5,0.8); cristal 48x48 (0.5,0.85). Cada par: cheio / esgotado. Cena: juncos e turfa no pântano, minério e cristal na caverna (jogador aprovado como escala).',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'juncos com tifas e feixe de lâminas; turfa em monte arredondado com musgo; veio de ouro em rocha-domo com pepitas; cristal azul em prismas altos' : 'juncos em leque com pluma de sementes e anel d’água; turfa em tijolos empilhados; veio de aço azulado em rocha angular com ferrugem; cristal violeta-azulado em estilhaços inclinados',
      items: [{ name: 'reeds', svg: reeds(o, false), w: 32, h: 40, k: 4 }, { name: 'reeds_stub', svg: reeds(o, true), w: 32, h: 40, k: 4 }, { name: 'peat_mound', svg: peat(o, false), w: 32, h: 24, k: 4 }, { name: 'peat_dug', svg: peat(o, true), w: 32, h: 24, k: 4 },
        { name: 'ore_vein', svg: oreRock(o, false), w: 64, h: 48, k: 3 }, { name: 'ore_vein_depleted', svg: oreRock(o, true), w: 64, h: 48, k: 3 }, { name: 'crystal_cluster', svg: crystals(o, false), w: 48, h: 48, k: 3 }, { name: 'crystal_broken', svg: crystals(o, true), w: 48, h: 48, k: 3 }],
      scene: () => scenePair(['sssccc', 'sssccc', 'sssccc', 'sssccc', 'sssccc', 'sssccc'], L(o, { s: 'swamp', c: 'cave' }), {
        player: [3, 2],
        items: [it(reeds(o, false), 16, 36, 32, 40, 1, 1, 0, 2), it(reeds(o, true), 16, 36, 32, 40, 1, 2, 0, 2), it(peat(o, false), 16, 16.8, 32, 24, 4, 0, 0, 2), it(peat(o, true), 16, 16.8, 32, 24, 4, 1, 0, 2),
          it(oreRock(o, false), 32, 38.4, 64, 48, 1, 4, 0, 4), it(oreRock(o, true), 32, 38.4, 64, 48, 2, 5, 0, 4), it(crystals(o, false), 24, 40.8, 48, 48, 4, 3, 0, 4), it(crystals(o, true), 24, 40.8, 48, 48, 4, 5, 0, 4)],
      }),
    })),
  },
  {
    id: 'criaturas', title: 'D. Criaturas inimigas', note: 'Quadro 64x64, pés em (32,60) = (0.5, 0.9375), vista 3/4 de frente, contorno 1 a 1,5 px, cel-shading 2 tons, olhos grandes com 1 ponto de brilho (como o goblin aprovado). Golem 64x80, pés em (32,76) = (0.5, 0.95). O morcego paira: a âncora marca a sombra no chão.',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'lodo = massa de lama opaca com folha e graveto; sapo = gordo e agachado de olhos saltados com língua; morcego = clássico plum de orelhas vinho; golem = bloco pesado de ombros musgosos com núcleo azul' : 'lodo = gota translúcida verde com ossos e vitória-régia de chapéu; sapo = venenoso sentado com saco vocal vinho e olhos de fenda dourados; morcego = cabeçudo de barriga clara e asas rasgadas; golem = estátua gótica esguia de pedras empilhadas, braço quebrado e fenda vinho',
      items: [{ name: 'bog_slime', svg: bogSlime(o), w: 64, h: 64, k: 5 }, { name: 'giant_frog', svg: giantFrog(o), w: 64, h: 64, k: 5 }, { name: 'cave_bat', svg: caveBat(o), w: 64, h: 64, k: 5 }, { name: 'stone_golem', svg: stoneGolem(o), w: 64, h: 80, k: 4 }],
      scene: () => scenePair(['sssccc', 'sssccc', 'sssccc', 'sssccc', 'sssccc', 'sssccc'], L(o, { s: 'swamp', c: 'cave' }), {
        player: [3, 2], goblin: [5, 1],
        items: [it(bogSlime(o), 32, 60, 64, 64, 1, 1), it(giantFrog(o), 32, 60, 64, 64, 2, 0, 0, 6), it(caveBat(o), 32, 60, 64, 64, 1, 4), it(stoneGolem(o), 32, 76, 64, 80, 3, 4, 0, 2)],
      }),
    })),
  },
  {
    id: 'icones', title: 'E. Ícones de item (32x32, PNG 64x64)', note: 'Legíveis sobre fundo escuro: junco, turfa, minério bruto, cristal. Opção 1 sem moldura (como os ícones de item aprovados, contorno fino e faces claras); opção 2 com medalhão escuro e aro de ouro (leitura melhor em UI muito clara/colorida). Mostrados em 1x, 2x e 4x.',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'sem moldura; junco amarrado com fita vinho, torrão de turfa com musgo, pedra com pepitas de ouro, prismas azuis' : 'medalhão escuro com aro de ouro; junco com pluma, tijolos de turfa, pedra com pedaços de aço azulado, estilhaços violeta-azulados',
      items: ['reed', 'peat', 'ore', 'crystal'].map((n) => ({ name: `icon_${n}`, svg: icon(n, o), w: 32, h: 32, k: 4, dark: true })),
      scene: () => {
        const names = ['reed', 'peat', 'ore', 'crystal'], cell = (n, k, bg) => `<div style="background:${bg};width:${32 * k + 8}px;height:${32 * k + 8}px;display:flex;align-items:center;justify-content:center;border:1px solid #14121c">${scaleSvg(icon(n, o), k)}</div>`;
        return [['#1a1722', 1], ['#1a1722', 2], ['#2f4a3a', 2], ['#3d4a6b', 2], ['#1a1722', 4]].map(([bg, k]) => `<div class="row">${names.map((n) => cell(n, k, bg)).join('')}<div class="cap2">${k}x sobre ${bg}</div></div>`).join('');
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
  const full = [], overview = [];
  for (const T of THEMES) {
    let hf = `<div class="sec" id="sec_${T.id}"><h3>${T.title}</h3><div class="note">${T.note}</div>`, ho = `<div class="ov"><h3>${T.title}</h3>`;
    for (const op of T.opts) {
      const dir = join(OUT, T.id, `opcao_${op.o}`); mkdirSync(dir, { recursive: true });
      for (const i of op.items) { writeFileSync(join(dir, i.name + '.svg'), i.svg); await png(i.svg, i.w, i.h, join(dir, i.name + '.png')); }
      const cards = op.items.map((i, n) => `<div class="it"><div class="cap">${op.o}.${n + 1} ${i.name}</div><div class="slot${i.dark ? ' dk' : ''}">${scaleSvg(i.svg, i.k)}</div></div>`).join('');
      hf += `<h4>Opção ${op.o}: ${op.desc}</h4><div class="row">${cards}</div>${op.scene()}`;
      ho += `<h4>Opção ${op.o}: ${op.desc}</h4><div class="row">${cards}</div>`;
    }
    full.push(hf + '</div>'); overview.push(ho + '</div>');
  }
  const PAL = [['ink', C.ink], ['ameixa', C.plum], ['ardósia', C.slate], ['musgo esc.', C.mossD], ['musgo méd.', C.mossM], ['musgo claro', C.mossL], ['pedra', C.stone], ['vinho', C.wine], ['ouro', C.gold], ['névoa', C.mist],
    ['terra #5a4632', C.dirt], ['madeira #7a5c40/#5a4632/#3a2c22', C.woodL], ['folha #46705a', C.leafGreen], [`turfa ${X.peat1}/${X.peat2}`, X.peat1], [`lama ${X.mud1}/${X.mud2}`, X.mud1], [`água de brejo ${X.bog1}/${X.bog2}`, X.bog1],
    [`chão caverna ${X.cave1}/${X.cave2}`, X.cave1], [`cristal azul ${X.crysL}/${X.crysM}/${X.crysD}`, X.crysM], [`cristal violeta ${X.vioL}/${X.vioM}/${X.vioD}`, X.vioM], [`aço ${X.steel}`, X.steel], [`ferrugem ${X.rust}`, X.rust], [`turfa tijolo ${X.peatL}/${X.peatD}`, X.peatL], [`tifa ${X.cattail}`, X.cattail],
    [`sapo ${X.froG}`, X.froG], [`lodo verde ${X.slimeG}`, X.slimeG], [`lama criatura ${mudC}`, mudC]];
  const pal = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;
  const sub = 'Rótulo N.M = opção N, item M. PNGs em 2x (SVG ao lado). Mosaicos com grama/jogador/goblin aprovados só para escala. Luz alto-esquerda, cel-shading 2 tons, contorno tonal fino. Vetor reduzido, não pixel art desenhada à mão. Cores fora da paleta base: ver lista (derivadas por mistura).';
  const styleCss = `${css.join('')}body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:1260px}h2{color:#14121c;margin:0 0 4px}h3{font:bold 14px sans-serif;color:#fff;margin:16px 0 6px;background:#14121c;padding:3px 8px}h4{font:bold 12px sans-serif;margin:10px 0 4px;color:#14121c}
  .sub,.note{font:12px sans-serif;color:#14121c;margin-bottom:6px}.row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:8px}.it{border:2px solid #14121c;padding:6px 6px 4px;background:#6d727d}.cap{font:11px sans-serif;color:#fff;background:#14121c;margin:-6px -6px 4px;padding:1px 5px}.cap2{font:bold 11px sans-serif;color:#14121c;margin-bottom:2px}
  .slot{background:#6d727d;display:inline-block}.slot.dk{background:#1a1722}.comp{position:relative;background:#6d727d;overflow:hidden}.comp div{position:absolute;background-size:100% 100%;background-repeat:no-repeat}
  .pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1300, height: 900 } });
  await page.setContent(`<html><head><style>${styleCss}</style></head><body><div class="sheet" id="sheet"><h2>Biomas novos: pântano e cavernas, 2 opções por tema</h2><div class="sub">${sub}</div>${pal}${full.join('')}</div></body></html>`);
  for (const T of THEMES) await page.locator(`#sec_${T.id}`).screenshot({ path: join(OUT, T.id, 'folha.png') });
  await page.setContent(`<html><head><style>${styleCss}</style></head><body><div class="sheet" id="sheet"><h2>Biomas novos (pântano e cavernas): folha geral, opções numeradas</h2><div class="sub">${sub} Cenas e escala estão nas folhas por tema (pasta de cada tema).</div>${pal}${overview.join('')}</div></body></html>`);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'folha.png') });
  await browser.close();
  console.log('ok', join(OUT, 'folha.png'));
}
await main();
