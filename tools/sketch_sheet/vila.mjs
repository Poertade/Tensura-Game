// Esbocos da Fase 4 (vila e construcao): nos de recurso, construcoes em grade e icones de item. 2 opcoes por item.
// Uso: node tools/sketch_sheet/vila.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/vila/{recursos,construcoes,icones,folha}.png + <tema>/opcao_N/<nome>.svg e .png (2x). NAO toca em assets/approved.
// Convencao: coordenadas em px logicos; ancora = ponto no chao (centro do tile / centro do footprint). Projecao 2:1: P(u,v,z).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'vila');
const APP = join(ROOT, 'assets', 'approved');

// Paleta (docs/design/arte.md). Fora da paleta base (registrado na folha): madeira, ferro, brasa.
const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossM: '#3f5e42', mossL: '#5f7f4b', bladeL: '#7a9a5a',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
  woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22', bark: '#3a2e36', iron: '#4a4e5e', ember: '#d98a3a', plaster: '#4b5472',
};

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const tone = (c, t = 0.7) => mix(c, C.ink, t); // contorno tonal
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const ell = (cx, cy, rx, ry, a, rot = 0) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${rot ? `transform="rotate(${rot} ${f1(cx)} ${f1(cy)})"` : ''} ${a}/>`;
const poly = (pts) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
const S = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block">${inner}</svg>`;
const shadowEll = (cx, cy, rx, ry, op = 0.35) => ell(cx, cy, rx, ry, `fill="${C.ink}" opacity="${op}"`);

// Forma com cel-shading em 2 tons (sombra a direita, luz a esquerda) e contorno tonal.
function shape(d, fill, bb, o = {}) {
  const lw = o.lw ?? 0.8, line = o.line ?? tone(fill);
  const id = nid('k'); const [x0, y0, x1, y1] = bb, w = x1 - x0;
  let s = `<path d="${d}" fill="${fill}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">`;
  if (o.shade !== false) s += `<path d="M${f1(x0 + w * 0.6)} ${y0 - 2}L${x1 + 2} ${y0 - 2}L${x1 + 2} ${y1 + 2}L${f1(x0 + w * 0.42)} ${y1 + 2}Z" fill="${o.sh ?? dark(fill)}" opacity="${o.shOp ?? 0.6}"/>`;
  if (o.hl !== false) s += `<path d="M${x0 - 2} ${y0 - 2}L${f1(x0 + w * 0.3)} ${y0 - 2}L${f1(x0 + w * 0.14)} ${y1 + 2}L${x0 - 2} ${y1 + 2}Z" fill="${o.hlc ?? lite(fill, 0.5)}" opacity="${o.hlOp ?? 0.3}"/>`;
  if (o.extra) s += o.extra;
  return s + `</g><path d="${d}" fill="none" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
}
const quad = (pts, fill, line = tone(fill), lw = 0.7) => `<path d="${poly(pts)}" fill="${fill}" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
// Membro (galho/linha grossa) com contorno por uniao: contorno largo por baixo, cor por cima.
function limb(d, w, fill, line = tone(fill), hl = true) {
  return { out: `<path d="${d}" fill="none" stroke="${line}" stroke-width="${f1(w + 1.6)}" stroke-linecap="round" stroke-linejoin="round"/>`,
    in: `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"/>` + (hl && w > 2 ? `<path d="${d}" fill="none" stroke="${lite(fill, 0.3)}" stroke-width="${f1(w * 0.28)}" stroke-linecap="round" opacity="0.5" transform="translate(${f1(-w * 0.22)} 0)"/>` : '') };
}
const limbs = (arr) => arr.map((l) => l.out).join('') + arr.map((l) => l.in).join('');
// Folhagem: uniao de circulos com contorno, sombra/luz por clip.
function foliage(circles, fill, extra = '') {
  const id = nid('f'); const line = tone(fill, 0.75);
  const cs = circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"`);
  const bb = circles.reduce((b, [x, y, r]) => [Math.min(b[0], x - r), Math.min(b[1], y - r), Math.max(b[2], x + r), Math.max(b[3], y + r)], [99, 99, -99, -99]);
  const w = bb[2] - bb[0];
  return cs.map((c) => `${c} fill="${line}" stroke="${line}" stroke-width="1.6"/>`).join('') + cs.map((c) => `${c} fill="${fill}"/>`).join('') +
    `<clipPath id="${id}">${cs.map((c) => `${c}/>`).join('')}</clipPath><g clip-path="url(#${id})">` +
    `<path d="M${f1(bb[0] + w * 0.58)} ${bb[1] - 2}L${bb[2] + 2} ${bb[1] - 2}L${bb[2] + 2} ${bb[3] + 2}L${f1(bb[0] + w * 0.38)} ${bb[3] + 2}Z" fill="${C.ink}" opacity="0.32"/>` +
    circles.filter((c, i) => i % 2 === 0).map(([x, y, r]) => ell(x - r * 0.3, y - r * 0.35, r * 0.55, r * 0.4, `fill="${C.mossL}" opacity="0.28"`)).join('') + extra + `</g>`;
}

// ---------------- Projecao isometrica para construcoes ----------------
const iso = (cx, cy) => (u, v, z = 0) => [cx + (u - v) * 32, cy + (u + v) * 16 - z];
function box(P, u0, u1, v0, v1, z0, z1, c) {
  const L = [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)];
  const R = [P(u1, v1, z0), P(u1, v0, z0), P(u1, v0, z1), P(u1, v1, z1)];
  const T = [P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)];
  return quad(L, c.l, c.line) + quad(R, c.r, c.line) + (c.noTop ? '' : quad(T, c.t, c.line));
}
const boxCols = (base, line) => ({ l: base, r: dark(base, 0.5), t: lite(base, 0.22), line: line ?? tone(base, 0.75) });
// Mapa de face: 'L' (v=v1, s ao longo de u) e 'R' (u=u1, s do v1 para v0). Ambos s cresce para a direita da tela.
const fmap = (P, face, u0, u1, v0, v1) => (s, z) => (face === 'L' ? P(u0 + s, v1, z) : P(u1, v1 - s, z));
const fpoly = (F, pts) => pts.map(([s, z]) => F(s, z));
function arch(s0, s1, z0, zTop, n = 8) { // porta com topo em arco, pontos (s,z)
  const cs = (s0 + s1) / 2, r = (s1 - s0) / 2, zc = zTop - r; const pts = [[s0, z0], [s1, z0], [s1, zc]];
  for (let i = 1; i < n; i++) { const a = (i / n) * Math.PI; pts.push([cs + Math.cos(a) * r, zc + Math.sin(a) * r]); }
  pts.push([s0, zc]); return pts;
}
// Grade de linhas sobre uma face (tabuas/tijolos), pontos (s,z) -> tela
function faceLines(F, lines, col, op = 0.35, w = 0.5) { return lines.map(([a, b]) => { const p = F(...a), q = F(...b); return `<path d="M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}" stroke="${col}" stroke-width="${w}" opacity="${op}" stroke-linecap="round"/>`; }).join(''); }
function bricks(F, sMax, z0, z1, bh, bw, col, op = 0.4) {
  const ls = []; let row = 0;
  for (let z = z0 + bh; z < z1; z += bh, row++) { ls.push([[0, z], [sMax, z]]); for (let s = (row % 2) * bw / 2 + bw / 2; s < sMax; s += bw) if (s > 0.01) ls.push([[s, z - bh], [s, z]]); }
  return faceLines(F, ls, col, op);
}
function shingles(a, b, c, d, col) { // faixas paralelas ao beiral entre arestas (a->b = cumeeira, d->c = beiral)
  let s = ''; for (const t of [0.25, 0.5, 0.75]) { const p = [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t], q = [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t]; s += `<path d="M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}" stroke="${col}" stroke-width="0.6" opacity="0.5"/>`; }
  return s;
}
const groundShadow = (P, n, op = 0.3) => `<path d="${poly([P(-n / 2 - 0.05, -n / 2 - 0.05), P(n / 2 + 0.05, -n / 2 - 0.05), P(n / 2 + 0.05, n / 2 + 0.05), P(-n / 2 - 0.05, n / 2 + 0.05)])}" fill="${C.ink}" opacity="${op}"/>`;

// ---------------- 1. NOS DE RECURSO ----------------
const NODE_DEF = {
  tree: { w: 64, h: 96, ax: 32, ay: 88 }, tree_stump: { w: 64, h: 96, ax: 32, ay: 88 },
  boulder: { w: 64, h: 48, ax: 32, ay: 40 }, boulder_rubble: { w: 64, h: 48, ax: 32, ay: 40 },
  fallen_branch: { w: 32, h: 24, ax: 16, ay: 18 }, loose_stones: { w: 32, h: 24, ax: 16, ay: 18 },
  grass_clump: { w: 32, h: 32, ax: 16, ay: 29 }, grass_clump_cut: { w: 32, h: 32, ax: 16, ay: 29 },
};
const blade = (x, y, h, lean, w, col) => { const tx = x + lean, ty = y - h; return `<path d="M${f1(x - w)} ${f1(y)}Q${f1(x - w * 0.4 + lean * 0.15)} ${f1(y - h * 0.6)} ${f1(tx)} ${f1(ty)}Q${f1(x + w * 0.5 + lean * 0.7)} ${f1(y - h * 0.5)} ${f1(x + w)} ${f1(y)}Z" fill="${col}" stroke="${tone(col, 0.55)}" stroke-width="0.35" stroke-linejoin="round"/>`; };
const BL = { D: C.mossD, M: C.mossL, L: C.bladeL };
const bladesOf = (arr, ox, oy) => [...arr].sort((a, b) => 'DML'.indexOf(a[4]) - 'DML'.indexOf(b[4])).map(([dx, h, ln, w, c]) => blade(ox + dx, oy, h, ln, w, BL[c])).join('');

function stumpBody(jag) {
  const top = jag ? `M23 72L26 68L29 73L33 67L37 73L41 69L41 74` : `M23 74`;
  const d = jag ? `${top}Q42 82 45 88Q32 92 19 88Q22 82 23 72Z` : `M23 74Q22 82 19 88Q32 92 45 88Q42 82 41 74A9 4 0 0 1 23 74Z`;
  let s = shadowEll(32, 89, 18, 5) + shape(d, C.bark, [19, 66, 45, 92], { sh: C.ink, shOp: 0.4 });
  if (jag) s += `<path d="M23 72L26 68L29 73L33 67L37 73L41 69L41 74L23 74Z" fill="${C.woodL}" stroke="${tone(C.woodL)}" stroke-width="0.7" stroke-linejoin="round"/><path d="M29 73L33 67L37 73" fill="none" stroke="${C.woodD}" stroke-width="0.5" opacity="0.6"/>`;
  else s += ell(32, 74, 9, 4, `fill="${C.woodL}" stroke="${tone(C.woodL)}" stroke-width="0.7"`) + ell(32, 74, 5.6, 2.4, `fill="none" stroke="${C.woodM}" stroke-width="0.5"`) + ell(32, 74, 2.2, 1, `fill="none" stroke="${C.woodM}" stroke-width="0.5"`);
  s += `<path d="M26 80Q25 84 23 87M36 79Q37 84 38 88" stroke="${C.ink}" stroke-width="0.5" opacity="0.45" fill="none"/>`;
  return s;
}

const NODES = {
  1: {
    tree() {
      const trunk = `M22 89Q27 85 26 76Q27 66 28 58Q27 50 22 44L27 41Q31 47 32 53Q34 47 38 41L42 44Q37 50 36 58Q38 68 38 78Q38 85 43 89Q32 92 22 89Z`;
      let s = shadowEll(32, 89, 20, 5.5) + shape(trunk, C.bark, [22, 41, 43, 92], { sh: C.ink, shOp: 0.4 });
      s += ell(31, 68, 2.6, 5, `fill="${C.ink}"`) + ell(30.2, 66.5, 0.7, 0.9, `fill="${C.gold}"`) + ell(32.2, 66.5, 0.7, 0.9, `fill="${C.gold}"`);
      s += `<path d="M26 78Q28 72 27 66M37 80Q36 74 38 70" stroke="${C.ink}" stroke-width="0.5" opacity="0.5" fill="none"/>`;
      const cir = [[32, 22, 13], [19, 31, 10], [45, 31, 10.5], [30, 36, 11], [10, 42, 6.5], [54, 41, 6.5], [22, 44, 6], [41, 44, 6.5], [32, 10, 7]];
      s += foliage(cir, C.mossD, [[22, 20], [38, 28], [14, 36], [48, 38], [30, 42]].map(([x, y]) => `<path d="M${x} ${y}q2 -3 4 0q-2 1 -4 0" fill="${C.mossL}" opacity="0.35"/>`).join('') + ell(36, 17, 1.3, 0.8, `fill="${C.wine}" opacity="0.8"`) + ell(18, 36, 1.3, 0.8, `fill="${C.wine}" opacity="0.8"`) + ell(44, 36, 1.3, 0.8, `fill="${C.wine}" opacity="0.7"`));
      return s;
    },
    tree_stump: () => stumpBody(false),
    boulder() {
      const d = 'M6 40Q3 28 13 18Q21 8 34 9Q50 10 57 24Q62 33 58 40Q46 46 32 46Q16 46 6 40Z';
      const moss = `<path d="M10 24Q18 10 34 10Q48 12 54 22Q46 17 38 19Q30 15 24 20Q16 18 10 24Z" fill="${C.mossM}" opacity="0.9"/><path d="M14 22Q20 14 30 14" stroke="${C.mossL}" stroke-width="0.8" fill="none" opacity="0.6"/>` +
        `<path d="M30 26L34 33L31 40M44 30L41 36" stroke="${C.ink}" stroke-width="0.7" fill="none" opacity="0.55" stroke-linecap="round"/>`;
      return shadowEll(32, 43, 28, 6) + shape(d, C.stone, [3, 8, 62, 46], { extra: moss }) + ell(10, 44, 3, 1.6, `fill="${C.stone}" stroke="${tone(C.stone)}" stroke-width="0.5"`) + ell(56, 43, 2.2, 1.2, `fill="${dark(C.stone)}" stroke="${tone(C.stone)}" stroke-width="0.5"`);
    },
    boulder_rubble() {
      const R = rng(17); let s = shadowEll(32, 42, 24, 5, 0.3);
      for (const [x, y, r] of [[18, 40, 5], [30, 43, 4], [42, 40, 6], [50, 44, 3], [34, 38, 4.5], [25, 36, 3]]) {
        const d = `M${x - r} ${y}Q${x - r} ${y - r * 0.9} ${x - r * 0.3} ${y - r}Q${x + r} ${y - r * 0.9} ${x + r} ${y}Q${x} ${y + r * 0.4} ${x - r} ${y}Z`;
        s += shape(d, C.stone, [x - r, y - r, x + r, y + r * 0.4], { lw: 0.7 });
      }
      return s + ell(32, 45, 22, 2.5, `fill="${C.ink}" opacity="0.12"`) + `<path d="M8 44q4 -2 8 0M48 45q5 -2 9 0" stroke="${C.mist}" stroke-width="0.7" opacity="0.25" fill="none"/>`;
    },
    fallen_branch() {
      const main = limb('M4 18Q12 15 20 12Q25 10 29 9', 3.4, C.woodM), t1 = limb('M13 16Q16 11 19 8', 1.6, C.woodM), t2 = limb('M20 12Q23 14 28 13', 1.5, C.woodM), t3 = limb('M9 17Q8 20 6 21', 1.3, C.woodM);
      return shadowEll(16, 19.5, 12.5, 2.6) + limbs([t3, t1, t2, main]) + ell(4.2, 18, 1.6, 1.9, `fill="${C.woodL}" stroke="${tone(C.woodL)}" stroke-width="0.5"`) + `<path d="M8 17l2 -1M14 14.5l2 -1" stroke="${C.ink}" stroke-width="0.5" opacity="0.5"/>` + ell(22, 11.5, 1.4, 0.7, `fill="${C.leafWine}" opacity="0.8"`, -30);
    },
    loose_stones() {
      let s = shadowEll(16, 19, 11, 2.8);
      for (const [x, y, r] of [[22, 17, 3.6], [11, 16, 4.4], [17, 19, 3.2]]) s += shape(`M${x - r} ${y}Q${x - r} ${y - r * 1.05} ${x} ${y - r * 1.05}Q${x + r} ${y - r * 1.05} ${x + r} ${y}Q${x} ${y + r * 0.5} ${x - r} ${y}Z`, C.stone, [x - r, y - r, x + r, y + r * 0.5], { lw: 0.7 });
      return s;
    },
    grass_clump() {
      const b = [[-8, 12, -6, 1.5, 'D'], [8, 13, 6.5, 1.5, 'D'], [-4, 17, -4, 1.7, 'D'], [4, 18, 4.5, 1.7, 'D'], [-6, 14, -2, 1.5, 'M'], [5, 15, 3, 1.5, 'M'], [-1.5, 22, -1, 1.8, 'M'], [1, 20, 2.5, 1.6, 'M'], [-3, 18, -2, 1.5, 'L'], [3, 17, 2, 1.5, 'L'], [0, 15, 0.5, 1.4, 'L']];
      return shadowEll(16, 29.8, 10, 2.2) + bladesOf(b, 16, 29) + `<path d="M17.5 29Q18.5 22 19.5 17" stroke="${C.mossL}" stroke-width="0.8" fill="none"/>` + ell(19.8, 15.5, 1.1, 2.2, `fill="${C.gold}" stroke="${tone(C.gold)}" stroke-width="0.4"`, 10) + `<path d="M13.5 29Q12.5 23 11 19" stroke="${C.mossL}" stroke-width="0.8" fill="none"/>` + ell(10.8, 17.8, 1, 2, `fill="${C.gold}" stroke="${tone(C.gold)}" stroke-width="0.4"`, -10);
    },
    grass_clump_cut() {
      const b = [[-5, 3.4, -2.5, 1.3, 'D'], [5, 3.8, 2.5, 1.3, 'D'], [-2, 4.6, -1, 1.4, 'M'], [2, 4.2, 1, 1.4, 'M'], [0, 3.2, 0, 1.2, 'L']];
      return shadowEll(16, 29.8, 9, 2) + bladesOf(b, 16, 29) + ell(11, 29.5, 1.2, 0.5, `fill="${C.dirt}"`);
    },
  },
  2: {
    tree() {
      const T = limb('M32 90C31 76 33 64 31 50C30 40 31 30 30 22', 6.5, C.bark);
      const arr = [
        limb('M31 62C26 54 20 48 15 42C12 36 10 30 8 26', 3, C.bark), limb('M15 42C18 36 20 30 21 24', 2, C.bark), limb('M12 36C8 34 5 34 3 32', 1.4, C.bark),
        limb('M32 54C38 48 45 44 50 38C54 32 56 28 57 22', 3, C.bark), limb('M50 38C48 32 46 28 44 23', 1.8, C.bark), limb('M54 31C57 30 60 31 62 29', 1.3, C.bark),
        limb('M30 30C27 24 25 18 23 12', 2.2, C.bark), limb('M30 28C33 22 36 16 39 11', 2, C.bark), limb('M30 40C34 36 38 34 40 30', 1.5, C.bark), limb('M22 18C18 16 14 15 12 12', 1.2, C.bark),
      ];
      const root = `<path d="M24 90Q28 84 29 78L35 78Q36 84 41 90Q32 93 24 90Z" fill="${C.bark}" stroke="${tone(C.bark)}" stroke-width="0.8"/>`;
      let s = shadowEll(32, 90, 20, 5.5) + root + limbs([...arr, T]);
      s += ell(31, 70, 2.2, 4.4, `fill="${C.ink}" opacity="0.9"`) + ell(30.4, 69, 0.6, 0.8, `fill="${C.gold}"`) + ell(32, 69, 0.6, 0.8, `fill="${C.gold}"`);
      for (const [x, y] of [[8, 27], [21, 24], [44, 23], [57, 23], [23, 12], [39, 11], [12, 12]]) s += ell(x, y, 2.4, 1.3, `fill="${C.wine}" stroke="${tone(C.wine)}" stroke-width="0.4"`, -30) + ell(x + 2, y + 1.5, 1.7, 0.9, `fill="${dark(C.wine, 0.2)}"`, 25);
      for (const [x, y, l] of [[18, 40, 12], [50, 38, 10], [14, 36, 9], [40, 31, 8], [26, 46, 7]]) s += `<path d="M${x} ${y}q1 ${l / 2} -0.5 ${l}M${x + 2} ${y + 1}q1 ${l / 3} 0 ${l * 0.6}" stroke="${C.mossL}" stroke-width="0.8" opacity="0.6" fill="none" stroke-linecap="round"/>`;
      return s;
    },
    tree_stump: () => stumpBody(true),
    boulder() {
      const A = [8, 38], B = [11, 22], Cc = [24, 9], D = [41, 7], E = [55, 20], F = [59, 36], G = [45, 45], H = [21, 45], O = [34, 27];
      const fc = (pts, col) => quad(pts, col, tone(C.stone, 0.8), 0.7);
      return shadowEll(32, 43, 28, 6) + fc([H, A, B, O], mix(C.stone, C.mist, 0.12)) + fc([B, Cc, O], lite(C.stone, 0.38)) + fc([Cc, D, O], lite(C.stone, 0.22)) + fc([D, E, O], C.stone) +
        fc([E, F, G, O], dark(C.stone, 0.4)) + fc([G, H, O], dark(C.stone, 0.55)) + `<path d="M${Cc[0]} ${Cc[1]}L${D[0]} ${D[1]}L${E[0]} ${E[1]}" stroke="${C.mist}" stroke-width="0.8" opacity="0.5" fill="none"/>` +
        `<path d="M12 24Q20 18 30 22Q24 14 16 18Z" fill="${C.mossM}" opacity="0.85"/><path d="M${O[0]} ${O[1]}l3 5l-2 6" stroke="${C.ink}" stroke-width="0.6" fill="none" opacity="0.5"/>`;
    },
    boulder_rubble() {
      let s = shadowEll(32, 42, 24, 5, 0.3);
      const sh = (pts, col) => quad(pts, col, tone(C.stone, 0.8), 0.6);
      s += sh([[12, 42], [15, 36], [22, 38], [24, 43]], dark(C.stone, 0.3)) + sh([[24, 42], [27, 33], [36, 32], [39, 42]], C.stone) + sh([[27, 33], [36, 32], [39, 36], [30, 37]], lite(C.stone, 0.3));
      s += sh([[40, 44], [44, 38], [51, 40], [52, 45]], dark(C.stone, 0.4)) + sh([[8, 45], [11, 42], [15, 43], [14, 46]], C.stone) + sh([[46, 36], [49, 33], [53, 35], [51, 38]], C.stone);
      return s + `<path d="M9 46q8 -2 16 0M36 46q8 -2 17 0" stroke="${C.mist}" stroke-width="0.7" opacity="0.22" fill="none"/>`;
    },
    fallen_branch() {
      const a = limb('M3 17L25 11', 2.8, C.woodM), b = limb('M6 12L26 19', 2.4, C.woodL), c = limb('M14 14.5L17 9', 1.2, C.woodM);
      return shadowEll(16, 19.5, 13, 2.6) + limbs([b, c, a]) + ell(3.4, 17, 1.4, 1.6, `fill="${C.woodL}" stroke="${tone(C.woodL)}" stroke-width="0.4"`) + ell(6, 12, 1.2, 1.4, `fill="${lite(C.woodL, 0.2)}" stroke="${tone(C.woodL)}" stroke-width="0.4"`) +
        ell(11, 15, 1.7, 0.9, `fill="${C.leaf}"`, 20) + ell(20, 14, 1.5, 0.8, `fill="${C.leafWine}"`, -15) + ell(24, 17.5, 1.5, 0.8, `fill="${C.leaf}"`, 30);
    },
    loose_stones() {
      const sh = (pts, col) => quad(pts, col, tone(C.stone, 0.8), 0.6);
      return shadowEll(16, 19, 12, 2.8) + sh([[4, 18], [6, 14], [13, 13], [16, 17], [13, 19]], dark(C.stone, 0.15)) + sh([[6, 14], [13, 13], [16, 15], [9, 16]], lite(C.stone, 0.3)) +
        sh([[14, 19], [16, 12], [22, 11], [25, 16], [23, 19]], C.stone) + sh([[16, 12], [22, 11], [24, 14], [18, 14]], lite(C.stone, 0.28)) + sh([[22, 20], [24, 17], [28, 18], [28, 20]], dark(C.stone, 0.3)) + sh([[8, 21], [10, 19], [13, 20], [12, 22]], C.stone);
    },
    grass_clump() {
      const b = [[-7, 16, -7, 1.1, 'D'], [7, 15, 7.5, 1.1, 'D'], [-3, 22, -5, 1.2, 'D'], [3, 23, 6, 1.2, 'D'], [-5, 19, -3, 1.1, 'M'], [5, 20, 4, 1.1, 'M'], [-1, 26, -3, 1.2, 'M'], [1.5, 24, 4, 1.1, 'M'], [-2.5, 20, -1, 1, 'L'], [2.5, 19, 1.5, 1, 'L'], [0, 21, 0, 1, 'L']];
      let s = shadowEll(16, 29.8, 9, 2) + bladesOf(b, 16, 29);
      for (const [x, y] of [[8.4, 14.2], [24.2, 13.4], [11.2, 7.5], [19.2, 5.5]]) s += ell(x, y, 1.2, 0.6, `fill="${C.wine}" stroke="${tone(C.wine)}" stroke-width="0.3"`, -35);
      return s;
    },
    grass_clump_cut() {
      const b = [[-4, 2.6, -1.5, 1.1, 'D'], [4, 2.8, 1.5, 1.1, 'D'], [-1.5, 3.8, -0.5, 1.2, 'M'], [1.5, 3.2, 1, 1.2, 'M']];
      return shadowEll(16, 29.8, 8, 1.8) + bladesOf(b, 16, 29) + `<path d="M12 29.5l-3 0.8M20 29.5l3.4 0.5" stroke="${C.mossL}" stroke-width="0.8" stroke-linecap="round"/>`;
    },
  },
};
C.leaf = '#8a7440'; C.leafWine = '#6b3040'; C.dirt = '#5a4632';

// ---------------- 2. CONSTRUCOES ----------------
const BLD_DEF = { workbench: { w: 64, h: 64, ax: 32, ay: 48, n: 1 }, house: { w: 128, h: 128, ax: 64, ay: 96, n: 2 }, forge: { w: 128, h: 112, ax: 64, ay: 80, n: 2 }, palisade_wall: { w: 64, h: 64, ax: 32, ay: 48, n: 1 } };

function bottle(x, y, h, liq, w = 2.6) {
  return `<path d="M${x - 0.7} ${y - h}h1.4v${h * 0.35}l${w / 2 + 0.1} ${h * 0.25}v${h * 0.4}h${-(w + 0.2)}v${-h * 0.4}l${w / 2 + 0.1} ${-h * 0.25}z" fill="${mix(liq, C.mist, 0.35)}" stroke="${tone(liq)}" stroke-width="0.5" opacity="0.95"/>` +
    `<path d="M${x - w / 2} ${y - h * 0.38}h${w}v${h * 0.38}h${-w}z" fill="${liq}"/><rect x="${x - 0.8}" y="${y - h - 1.4}" width="1.6" height="1.5" fill="${C.woodL}" stroke="${tone(C.woodL)}" stroke-width="0.3"/>`;
}
const BLD = {
  1: {
    workbench() {
      const P = iso(32, 48); let s = groundShadow(P, 1, 0.28);
      const wood = boxCols(C.woodM);
      // pernas
      for (const [u, v] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) s += box(P, u - 0.07, u + 0.07, v - 0.07, v + 0.07, 0, 14, boxCols(C.woodD));
      // prateleira baixa
      s += box(P, -0.45, 0.45, -0.45, 0.45, 5, 7, boxCols(C.woodD));
      // tampo
      s += box(P, -0.55, 0.55, -0.5, 0.5, 14, 18, { ...wood, t: C.woodL });
      // tabua sobre o tampo: livro aberto, alambique e frascos
      s += quad([P(-0.3, -0.1, 18), P(0.05, -0.1, 18), P(0.05, 0.28, 18), P(-0.3, 0.28, 18)], C.wine, tone(C.wine), 0.6) + quad([P(-0.28, -0.07, 18.6), P(0.02, -0.07, 18.6), P(0.02, 0.25, 18.6), P(-0.28, 0.25, 18.6)], lite(C.skin, 0.1), tone(C.skin), 0.5) + `<path d="M${f1(P(-0.13, -0.07, 18.6)[0])} ${f1(P(-0.13, -0.07, 18.6)[1])}L${f1(P(-0.13, 0.25, 18.6)[0])} ${f1(P(-0.13, 0.25, 18.6)[1])}" stroke="${C.ink}" stroke-width="0.5" opacity="0.6"/>`;
      const [fx, fy] = P(0.3, -0.25, 18);
      s += `<circle cx="${fx}" cy="${fy - 6.5}" r="5.2" fill="${mix(C.wine, C.mist, 0.3)}" stroke="${tone(C.wine)}" stroke-width="0.6"/><path d="M${fx - 4.8} ${fy - 5.5}a5 5 0 0 0 9.6 0z" fill="${C.wine}"/><rect x="${fx - 1.3}" y="${fy - 15}" width="2.6" height="4.6" fill="${mix(C.wine, C.mist, 0.4)}" stroke="${tone(C.wine)}" stroke-width="0.5"/><path d="M${fx + 1.3} ${fy - 14}q5 -2 6 4" stroke="${C.gold}" stroke-width="0.8" fill="none"/>`;
      s += bottle(...P(-0.35, -0.3, 18).map((v, i) => (i ? v : v)), 9, '#3d6a8a') ;
      s += bottle(...(([x, y]) => [x + 5, y + 1])(P(-0.35, -0.3, 18)), 7, C.ember) + bottle(...(([x, y]) => [x + 10, y + 2.5])(P(-0.35, -0.3, 18)), 8, C.mossL);
      // morsa lateral
      s += box(P, 0.55, 0.7, -0.15, 0.15, 12, 20, boxCols(C.iron));
      return S(64, 64, s);
    },
    house() {
      const P = iso(64, 96); let s = groundShadow(P, 2, 0.3);
      const u0 = -0.8, u1 = 0.8, v0 = -0.8, v1 = 0.8, zw = 34, zs = 9;
      s += box(P, u0 - 0.04, u1 + 0.04, v0 - 0.04, v1 + 0.04, 0, zs, { ...boxCols(C.stone), noTop: true });
      const FL = fmap(P, 'L', u0, u1, v0, v1), FR = fmap(P, 'R', u0, u1, v0, v1), len = u1 - u0;
      s += bricks(fmap(P, 'L', u0 - 0.04, u1 + 0.04, v0, v1 + 0.04), len + 0.08, 0, zs, 4.5, 0.18 * 1, C.ink, 0.4);
      s += box(P, u0, u1, v0, v1, zs, zw, { l: C.plaster, r: dark(C.plaster, 0.5), t: C.plum, line: tone(C.plaster, 0.75) });
      // madeiramento escuro
      const beams = (F, sMax) => { const ls = []; for (let k = 0; k <= 4; k++) ls.push([[sMax * k / 4, zs], [sMax * k / 4, zw]]); ls.push([[0, zs + 1], [sMax, zs + 1]], [[0, zw - 1], [sMax, zw - 1]], [[0, zs + 12], [sMax / 4, zw]], [[sMax, zs + 12], [sMax * 3 / 4, zw]]); return faceLines(F, ls, C.woodD, 0.95, 1.5); };
      s += beams(FL, len) + beams(FR, v1 - v0);
      // porta (face L) e janelas
      const door = fpoly(FL, arch(0.6, 1.0, zs - 1, zs + 20)); s += quad(door, C.wine, tone(C.wine), 0.8);
      const dc = FL(0.9, zs + 9); s += `<circle cx="${f1(dc[0])}" cy="${f1(dc[1])}" r="0.8" fill="${C.gold}"/>` + `<path d="M${f1(FL(0.8, zs + 10)[0])} ${f1(FL(0.8, zs + 10)[1])}L${f1(FL(0.8, zs - 1)[0])} ${f1(FL(0.8, zs - 1)[1])}" stroke="${C.ink}" stroke-width="0.5" opacity="0.6"/>`;
      const win = (F, s0, s1, z0, z1) => quad(fpoly(F, [[s0, z0], [s1, z0], [s1, z1], [s0, z1]]), C.gold, C.woodD, 1) + faceLines(F, [[[(s0 + s1) / 2, z0], [(s0 + s1) / 2, z1]], [[s0, (z0 + z1) / 2], [s1, (z0 + z1) / 2]]], C.woodD, 0.9, 0.6);
      s += win(FL, 0.18, 0.42, zs + 8, zs + 20) + win(FL, 1.18, 1.42, zs + 8, zs + 20) + win(FR, 0.35, 0.65, zs + 8, zs + 20) + win(FR, 0.95, 1.25, zs + 8, zs + 20);
      // chamine (atras)
      s += box(P, 0.15, 0.5, -0.65, -0.35, zw, zw + 28, boxCols(C.stone)) + box(P, 0.1, 0.55, -0.7, -0.3, zw + 28, zw + 31, boxCols(dark(C.stone, 0.2)));
      // telhado de duas aguas, cumeeira ao longo de u
      const o = 0.14, zr = zw + 24, A = P(u0 - o, 0, zr), B = P(u1 + o, 0, zr), E1 = P(u1 + o, v1 + o, zw - 3), E0 = P(u0 - o, v1 + o, zw - 3);
      s += quad([P(u1 + 0.02, v0 - 0.02, zw), P(u1 + 0.02, v1 + 0.02, zw), P(u1 + 0.02, 0, zr)], dark(C.plaster, 0.5), tone(C.plaster, 0.75), 0.8);
      s += faceLines(fmap(P, 'R', u0, u1 + 0.02, v0, v1), [[[0.1, zw], [0.8, zw]]], C.woodD, 0, 0);
      const rc = '#3b3050';
      s += quad([A, B, E1, E0], rc, tone(rc), 0.9) + shingles(A, B, E1, E0, C.ink) + `<path d="M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}" stroke="${C.wine}" stroke-width="1.6" stroke-linecap="round"/>` + `<path d="M${f1(E0[0])} ${f1(E0[1])}L${f1(E1[0])} ${f1(E1[1])}" stroke="${C.ink}" stroke-width="1.2" opacity="0.6"/>`;
      s += `<path d="M${f1(A[0])} ${f1(A[1])}L${f1(E0[0])} ${f1(E0[1])}" stroke="${lite(rc, 0.4)}" stroke-width="0.7" opacity="0.5"/>`;
      return S(128, 128, s);
    },
    forge() {
      const P = iso(64, 80); let s = groundShadow(P, 2, 0.3);
      const u0 = -0.78, u1 = 0.78, v0 = -0.78, v1 = 0.78, zw = 28, st = boxCols(C.stone);
      s += box(P, u0, u1, v0, v1, 0, zw, st);
      const FL = fmap(P, 'L', u0, u1, v0, v1), FR = fmap(P, 'R', u0, u1, v0, v1);
      s += bricks(FL, u1 - u0, 0, zw, 5, 0.22, C.ink, 0.4) + bricks(FR, v1 - v0, 0, zw, 5, 0.22, C.ink, 0.45);
      // chamine
      s += box(P, -0.45, 0.05, -0.55, -0.05, zw, zw + 34, st) + bricks(fmap(P, 'L', -0.45, 0.05, -0.55, -0.05), 0.5, zw, zw + 34, 5, 0.2, C.ink, 0.4) + box(P, -0.5, 0.1, -0.6, 0.0, zw + 34, zw + 38, boxCols(dark(C.stone, 0.15)));
      // bocal da fornalha (arco) com brasa
      const mouth = fpoly(FL, arch(0.45, 1.1, 0, 20));
      s += `<path d="${poly(mouth)}" fill="${C.ink}"/>` + `<clipPath id="fm"><path d="${poly(mouth)}"/></clipPath><g clip-path="url(#fm)">${ell(...FL(0.78, 4), 15, 11, `fill="${C.wine}"`)}${ell(...FL(0.78, 3), 11, 7, `fill="${C.ember}"`)}${ell(...FL(0.78, 2), 6, 4, `fill="${C.gold}"`)}</g><path d="${poly(mouth)}" fill="none" stroke="${C.ink}" stroke-width="1.4" stroke-linejoin="round"/>`;
      s += ell(...P(0.2, 0.9, 0), 14, 6, `fill="${C.ember}" opacity="0.12"`);
      // fole de couro na face R
      s += box(P, 0.78, 0.98, 0.0, 0.5, 4, 14, { l: '#5c3a30', r: '#3e2824', t: '#7a5042', line: tone('#5c3a30', 0.8) }) + box(P, 0.98, 1.06, 0.1, 0.4, 7, 10, boxCols(C.iron));
      // bigorna
      const ax = P(-0.05, 1.0, 0); const [x, y] = ax;
      s += shadowEll(x, y + 0.5, 8, 2.2, 0.35) + shape(`M${x - 7} ${y - 11}L${x + 7} ${y - 11}L${x + 9} ${y - 9}L${x + 4} ${y - 8}Q${x + 2} ${y - 6} ${x + 3} ${y - 4}L${x + 5} ${y}L${x - 5} ${y}L${x - 3} ${y - 4}Q${x - 2} ${y - 6} ${x - 4} ${y - 8}L${x - 9} ${y - 9}Z`, C.iron, [x - 9, y - 11, x + 9, y], { lw: 0.7 }) + `<path d="M${x - 7} ${y - 10.6}L${x + 7} ${y - 10.6}" stroke="${C.mist}" stroke-width="0.7" opacity="0.5"/>`;
      return S(128, 112, s);
    },
    palisade_wall() {
      const P = iso(32, 48); let s = groundShadow(P, 1, 0.22);
      const heights = [34, 37, 35, 38, 35, 34];
      for (let k = 0; k < 6; k++) {
        const u = -0.5 + k * 0.2 + 0.1, [x, y] = P(u, 0, 0), w = 4.2, h = heights[k];
        const left = `M${f1(x - w)} ${y}L${f1(x - w)} ${f1(y - h + 7)}L${f1(x)} ${f1(y - h)}L${f1(x)} ${y}Z`, right = `M${f1(x)} ${y}L${f1(x)} ${f1(y - h)}L${f1(x + w)} ${f1(y - h + 7)}L${f1(x + w)} ${y}Z`;
        s += `<path d="${left}" fill="${C.woodM}" stroke="${tone(C.woodM)}" stroke-width="0.8" stroke-linejoin="round"/><path d="${right}" fill="${dark(C.woodM, 0.5)}" stroke="${tone(C.woodM)}" stroke-width="0.8" stroke-linejoin="round"/>`;
        s += `<path d="M${x - w + 1} ${y - 5}L${x - w + 1} ${y - h + 9}" stroke="${C.woodL}" stroke-width="0.6" opacity="0.55"/><path d="M${x - w} ${y - 10}h${w}M${x} ${y - 20}h${w}" stroke="${C.ink}" stroke-width="0.4" opacity="0.45"/>`;
      }
      // travessas na frente (v+) com corda
      const rail = (z) => quad([P(-0.55, 0.1, z), P(0.55, 0.1, z), P(0.55, 0.1, z + 3.4), P(-0.55, 0.1, z + 3.4)], C.woodL, tone(C.woodL), 0.7);
      s += rail(7) + rail(21);
      for (const u of [-0.3, 0.1, 0.5]) s += `<path d="M${f1(P(u, 0.1, 6)[0])} ${f1(P(u, 0.1, 6)[1])}l1.5 0.7M${f1(P(u, 0.1, 21)[0])} ${f1(P(u, 0.1, 21)[1])}l1.5 0.7" stroke="${C.gold}" stroke-width="0.8" opacity="0.8"/>`;
      return S(64, 64, s);
    },
  },
  2: {
    workbench() {
      const P = iso(32, 48); let s = groundShadow(P, 1, 0.28);
      const wood = boxCols(C.woodM);
      // gabinete com gavetas (face frontal)
      s += box(P, -0.55, 0.5, -0.4, 0.4, 0, 16, { ...wood, t: C.woodL });
      const FL = fmap(P, 'L', -0.55, 0.5, -0.4, 0.4);
      for (const [a, b] of [[0.08, 0.5], [0.55, 0.98]]) s += quad(fpoly(FL, [[a, 2.5], [b, 2.5], [b, 13.5], [a, 13.5]]), C.woodL, tone(C.woodL), 0.7) + quad(fpoly(FL, [[(a + b) / 2 - 0.05, 8], [(a + b) / 2 + 0.05, 8], [(a + b) / 2 + 0.05, 9.4], [(a + b) / 2 - 0.05, 9.4]]), C.gold, tone(C.gold), 0.4);
      s += box(P, -0.62, 0.58, -0.46, 0.46, 16, 19.5, { ...wood, t: lite(C.woodL, 0.08) });
      // morsa de bancada + serra pendurada atras + lampiao
      s += box(P, 0.3, 0.5, -0.45, -0.25, 19.5, 26, boxCols(C.iron));
      s += `<path d="M${f1(P(-0.4, -0.35, 19.5)[0])} ${f1(P(-0.4, -0.35, 19.5)[1])}l0 -18" stroke="${C.woodD}" stroke-width="1.4"/>`;
      const [lx, ly] = P(-0.35, -0.3, 19.5);
      s += `<path d="M${lx} ${ly - 18}h8" stroke="${C.woodD}" stroke-width="1.4"/><path d="M${lx + 6} ${ly - 18}v3" stroke="${C.ink}" stroke-width="0.6"/>` + shape(`M${lx + 3} ${ly - 15}h6v7h-6z`, C.iron, [lx + 3, ly - 15, lx + 9, ly - 8], { lw: 0.6 }) + `<rect x="${lx + 4}" y="${ly - 14}" width="4" height="5" fill="${C.gold}"/><rect x="${lx + 4.8}" y="${ly - 13}" width="1.6" height="3" fill="${lite(C.gold, 0.6)}"/>`;
      // livro e pergaminho + frasco
      s += quad([P(-0.1, 0.0, 19.5), P(0.2, 0.0, 19.5), P(0.2, 0.3, 19.5), P(-0.1, 0.3, 19.5)], lite(C.skin, 0.05), tone(C.skin), 0.5);
      const [bx, by] = P(-0.3, 0.2, 19.5); s += bottle(bx, by, 8, C.wine);
      s += `<path d="M${f1(P(0.0, 0.05, 19.9)[0])} ${f1(P(0.0, 0.05, 19.9)[1])}l9 3.5M${f1(P(0.0, 0.12, 19.9)[0])} ${f1(P(0.0, 0.12, 19.9)[1])}l9 3.5" stroke="${C.ink}" stroke-width="0.5" opacity="0.5"/>`;
      return S(64, 64, s);
    },
    house() {
      const P = iso(64, 96); let s = groundShadow(P, 2, 0.3);
      const u0 = -0.72, u1 = 0.72, v0 = -0.85, v1 = 0.85, zw = 32;
      const wc = { l: '#4a3a34', r: '#2e2428', t: C.plum, line: tone('#4a3a34', 0.8) };
      s += box(P, u0 - 0.04, u1 + 0.04, v0 - 0.04, v1 + 0.04, 0, 6, { ...boxCols(C.stone), noTop: true });
      s += box(P, u0, u1, v0, v1, 6, zw, wc);
      const FL = fmap(P, 'L', u0, u1, v0, v1), FR = fmap(P, 'R', u0, u1, v0, v1);
      const bat = (F, sMax) => { const ls = []; for (let k = 1; k < Math.round(sMax / 0.18); k++) ls.push([[k * 0.18, 6], [k * 0.18, zw]]); return faceLines(F, ls, C.ink, 0.5, 0.5) + faceLines(F, [[[0, 14], [sMax, 14]], [[0, 24], [sMax, 24]]], C.ink, 0.6, 0.7); };
      s += bat(FL, u1 - u0) + bat(FR, v1 - v0);
      const win = (F, s0, s1, z0, z1) => quad(fpoly(F, [[s0, z0], [s1, z0], [s1, z1], [s0, z1]]), C.gold, C.ink, 1) + faceLines(F, [[[(s0 + s1) / 2, z0], [(s0 + s1) / 2, z1]]], C.ink, 0.9, 0.6);
      s += win(FR, 0.2, 0.5, 14, 26) + win(FR, 0.95, 1.25, 14, 26) + win(FR, 1.4, 1.62, 14, 26);
      // telhado com cumeeira ao longo de v (empena na face L)
      const o = 0.12, zr = zw + 30, A = P(0, v0 - o, zr), B = P(0, v1 + o, zr), E1 = P(u1 + o, v1 + o, zw - 2), E0 = P(u1 + o, v0 - o, zw - 2);
      // empena (face L): triangulo
      s += quad([P(u0, v1, zw), P(u1, v1, zw), P(0, v1, zr)], '#4a3a34', tone('#4a3a34', 0.8), 0.8) + faceLines(FL, [[[0.3, zw], [0.72, zw + 24]], [[1.14, zw], [0.72, zw + 24]]], C.ink, 0.5, 0.5);
      // porta na empena e oculo
      const door = fpoly(FL, arch(0.55, 0.9, 5, 22)); s += quad(door, C.wine, C.ink, 0.8) + `<circle cx="${f1(FL(0.83, 13)[0])}" cy="${f1(FL(0.83, 13)[1])}" r="0.8" fill="${C.gold}"/>`;
      const oc = FL(0.72, zw + 11); s += ell(oc[0], oc[1], 2.8, 3.4, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.9"`) + `<path d="M${oc[0]} ${oc[1] - 3.4}v6.8M${oc[0] - 2.8} ${oc[1]}h5.6" stroke="${C.ink}" stroke-width="0.5"/>`;
      // chamine no beiral direito
      s += box(P, 0.3, 0.6, -0.45, -0.15, zw + 8, zw + 34, boxCols(C.stone)) + box(P, 0.26, 0.64, -0.49, -0.11, zw + 34, zw + 37, boxCols(dark(C.stone, 0.2)));
      const rc = '#2f3a58';
      s += quad([A, B, E1, E0], rc, tone(rc), 0.9) + shingles(A, B, E1, E0, C.ink) + `<path d="M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}" stroke="${C.gold}" stroke-width="1.2" stroke-linecap="round"/>`;
      s += `<path d="M${f1(B[0])} ${f1(B[1])}L${f1(E1[0])} ${f1(E1[1])}" stroke="${C.ink}" stroke-width="1.2" opacity="0.5"/>` + `<path d="M${f1(B[0])} ${f1(B[1])}l0 -5" stroke="${C.gold}" stroke-width="1"/><circle cx="${f1(B[0])}" cy="${f1(B[1] - 6)}" r="1.4" fill="${C.gold}"/>`;
      return S(128, 128, s);
    },
    forge() {
      const P = iso(64, 80); let s = groundShadow(P, 2, 0.3);
      const u0 = -0.8, u1 = 0.7, v0 = -0.7, v1 = 0.8, zw = 22;
      s += box(P, u0 - 0.03, u1 + 0.03, v0 - 0.03, v1 + 0.03, 0, 7, { ...boxCols(C.stone), noTop: true });
      const wc = { l: '#4a3a34', r: '#2e2428', t: C.plum, line: tone('#4a3a34', 0.8) };
      s += box(P, u0, u1, v0, v1, 7, zw, wc);
      const FL = fmap(P, 'L', u0, u1, v0, v1), FR = fmap(P, 'R', u0, u1, v0, v1);
      s += faceLines(FL, Array.from({ length: 8 }, (_, k) => [[(k + 1) * 0.18, 7], [(k + 1) * 0.18, zw]]), C.ink, 0.5, 0.5) + faceLines(FR, Array.from({ length: 7 }, (_, k) => [[(k + 1) * 0.2, 7], [(k + 1) * 0.2, zw]]), C.ink, 0.5, 0.5);
      // janela-fornalha na face R (brilho de brasa) e porta aberta na face L
      const gl = fpoly(FR, [[0.3, 6], [0.9, 6], [0.9, 16], [0.3, 16]]);
      s += `<path d="${poly(gl)}" fill="${C.ember}" stroke="${C.ink}" stroke-width="1.2"/>` + `<clipPath id="fg"><path d="${poly(gl)}"/></clipPath><g clip-path="url(#fg)">${ell(...FR(0.6, 5), 9, 8, `fill="${C.gold}" opacity="0.9"`)}${ell(...FR(0.3, 16), 9, 6, `fill="${C.wine}" opacity="0.6"`)}</g>`;
      s += quad(fpoly(FL, arch(0.35, 0.72, 6, 20)), C.ink, C.ink, 0.6) + quad(fpoly(FL, arch(0.5, 0.72, 6, 18)), C.woodM, tone(C.woodM), 0.6);
      // chamine alta atras com cano de ferro
      s += box(P, 0.1, 0.5, -0.55, -0.15, zw, zw + 40, boxCols(C.stone)) + bricks(fmap(P, 'L', 0.1, 0.5, -0.55, -0.15), 0.4, zw + 12, zw + 40, 5, 0.2, C.ink, 0.35) + box(P, 0.06, 0.54, -0.59, -0.11, zw + 40, zw + 43, boxCols(dark(C.stone, 0.2)));
      // telhado de uma agua, cumeeira ao longo de v
      const o = 0.12, zr = zw + 22, A = P(0, v0 - o, zr), B = P(0, v1 + o, zr), E1 = P(u1 + o, v1 + o, zw - 1), E0 = P(u1 + o, v0 - o, zw - 1);
      s += quad([P(u0, v1, zw), P(u1, v1, zw), P(0.1, v1, zr)], '#4a3a34', tone('#4a3a34', 0.8), 0.8);
      const rc = '#3b3050'; const Wl = P(u0 - o, v0 - o, zw - 1), Wl2 = P(u0 - o, v1 + o, zw - 1);
      s += quad([A, B, E1, E0], rc, tone(rc), 0.9) + shingles(A, B, E1, E0, C.ink) + `<path d="M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}" stroke="${C.wine}" stroke-width="1.6" stroke-linecap="round"/>`;
      // bigorna na frente
      const [x, y] = P(-0.1, 1.0, 0);
      s += shadowEll(x, y + 0.5, 8, 2.2, 0.35) + box(P, -0.26, 0.06, 0.88, 1.12, 0, 7, boxCols(C.woodM)) + shape(`M${x - 7} ${y - 17}L${x + 7} ${y - 17}L${x + 9} ${y - 15}L${x + 4} ${y - 14}Q${x + 2} ${y - 12} ${x + 3} ${y - 10}L${x + 5} ${y - 7}L${x - 5} ${y - 7}L${x - 3} ${y - 10}Q${x - 2} ${y - 12} ${x - 4} ${y - 14}L${x - 9} ${y - 15}Z`, C.iron, [x - 9, y - 17, x + 9, y - 7], { lw: 0.7 }) + `<path d="M${x - 7} ${y - 16.6}L${x + 7} ${y - 16.6}" stroke="${C.mist}" stroke-width="0.7" opacity="0.5"/>`;
      return S(128, 112, s);
    },
    palisade_wall() {
      const P = iso(32, 48); let s = groundShadow(P, 1, 0.22);
      const spec = [[36, 0], [30, 2], [40, 1], [33, 3], [38, 0], [31, 2]];
      for (let k = 0; k < 6; k++) {
        const u = -0.5 + k * 0.2 + 0.1, [x, y] = P(u, 0, 0), w = 4.4, [h, jag] = spec[k];
        const top = jag ? `L${f1(x - w)} ${f1(y - h + 4)}L${f1(x - w * 0.4)} ${f1(y - h)}L${f1(x + w * 0.2)} ${f1(y - h + 3)}L${f1(x + w)} ${f1(y - h + 1)}` : `L${f1(x - w)} ${f1(y - h + 2)}L${f1(x - 1.2)} ${f1(y - h)}L${f1(x + 1.2)} ${f1(y - h)}L${f1(x + w)} ${f1(y - h + 2)}`;
        const d = `M${f1(x - w)} ${y}${top}L${f1(x + w)} ${y}Z`, col = k % 2 ? C.woodM : '#4e3c2e';
        s += shape(d, col, [x - w, y - h, x + w, y], { lw: 0.8 }) + `<path d="M${x - 1} ${y - 3}L${x - 1} ${y - h + 6}M${x + 2} ${y - 6}L${x + 2} ${y - h + 8}" stroke="${C.ink}" stroke-width="0.4" opacity="0.5"/>`;
        if (!jag) s += `<path d="M${f1(x - 1.2)} ${f1(y - h)}L${f1(x)} ${f1(y - h - 4)}L${f1(x + 1.2)} ${f1(y - h)}Z" fill="${C.iron}" stroke="${tone(C.iron)}" stroke-width="0.5"/>`;
      }
      const band = (z) => quad([P(-0.55, 0.1, z), P(0.55, 0.1, z), P(0.55, 0.1, z + 2.6), P(-0.55, 0.1, z + 2.6)], C.iron, tone(C.iron), 0.6);
      s += band(9) + band(23);
      const [fx, fy] = P(0.25, 0.1, 22); s += `<path d="M${f1(fx)} ${f1(fy)}q-1 6 2 11q2 3 -1 6l-4 -2q2 -5 -1 -9z" fill="${C.wine}" stroke="${tone(C.wine)}" stroke-width="0.5"/>`;
      return S(64, 64, s);
    },
  },
};

// ---------------- 3. ICONES 32x32 ----------------
const ic = (d, fill, o = {}) => `<path d="${d}" fill="${fill}" stroke="${o.line ?? tone(fill, 0.75)}" stroke-width="${o.lw ?? 1}" stroke-linejoin="round" stroke-linecap="round"/>`;
function icLog(x, y, len, r, rot = 0, cx = 16, cy = 16) {
  const body = shape(`M${x} ${y - r}H${x + len}Q${x + len + 1.5} ${y} ${x + len} ${y + r}H${x}Z`, C.woodM, [x, y - r, x + len, y + r], { lw: 1, hl: false, extra: `<path d="M${x + 3} ${y - r * 0.4}h${len * 0.5}M${x + len * 0.4} ${y + r * 0.3}h${len * 0.5}" stroke="${C.ink}" stroke-width="0.6" opacity="0.5"/>` });
  const end = ell(x, y, r * 0.55, r, `fill="${C.woodL}" stroke="${tone(C.woodL)}" stroke-width="1"`) + ell(x, y, r * 0.28, r * 0.5, `fill="none" stroke="${C.woodM}" stroke-width="0.6"`);
  return `<g ${rot ? `transform="rotate(${rot} ${cx} ${cy})"` : ''}>${body}${end}</g>`;
}
const ICONS = {
  1: {
    wood: () => icLog(8, 21, 18, 4) + icLog(8, 13, 18, 4) .replace('', '') + icLog(11, 7.5, 16, 3.4),
    stone: () => shape('M4 22Q2 14 8 10Q13 5 20 7Q28 9 29 18Q29 25 22 27Q10 28 4 22Z', C.stone, [2, 5, 29, 28], { lw: 1 }) + `<path d="M8 12Q12 8 18 9" stroke="${C.mist}" stroke-width="1" fill="none" opacity="0.5" stroke-linecap="round"/><path d="M17 17l3 4l-2 3" stroke="${C.ink}" stroke-width="0.8" fill="none" opacity="0.5"/>`,
    fiber: () => `<g>${[[-6, -3], [6, 3], [-3, -1], [3, 1], [0, 0], [-8, -5], [8, 5]].map(([dx, ln], i) => blade(16 + dx * 0.7, 26, 19 - Math.abs(dx) * 0.6 + (i % 2) * 2, ln * 0.7, 1.7, BL['DML'[i % 3]]).replace('stroke-width="0.35"', 'stroke-width="0.7"')).join('')}</g><path d="M9 21Q16 24 23 21L23 24Q16 27 9 24Z" fill="${C.wine}" stroke="${tone(C.wine)}" stroke-width="0.8" stroke-linejoin="round"/>`,
    plank: () => `<g transform="rotate(-16 16 16)">${shape('M3 17H29V23H3Z', C.woodL, [3, 17, 29, 23], { lw: 1 })}${shape('M3 9H29V15H3Z', C.woodM, [3, 9, 29, 15], { lw: 1 })}<path d="M7 11h8M18 13h8M6 20h10M20 19h7" stroke="${C.ink}" stroke-width="0.5" opacity="0.4"/><circle cx="5.8" cy="12" r="0.8" fill="${C.ink}"/><circle cx="26" cy="20" r="0.8" fill="${C.ink}"/></g>`,
    stone_brick: () => quad([[5, 12], [22, 12], [28, 7], [11, 7]], lite(C.stone, 0.28), tone(C.stone), 1) + quad([[22, 12], [28, 7], [28, 19], [22, 24]], dark(C.stone, 0.45), tone(C.stone), 1) + quad([[5, 12], [22, 12], [22, 24], [5, 24]], C.stone, tone(C.stone), 1) + `<path d="M5 18h17" stroke="${C.ink}" stroke-width="0.7" opacity="0.45"/><path d="M13 12v6M17 18v6" stroke="${C.ink}" stroke-width="0.7" opacity="0.45"/>`,
    axe: () => `<g transform="rotate(38 16 16)">${shape('M14.4 5H17.8V30H14.4Z', C.woodL, [14, 5, 18, 30], { lw: 1 })}${shape('M17.6 5Q22 2 26 3Q29 9 26 17Q22 17 17.6 15Z', C.stone, [17, 2, 29, 17], { lw: 1 })}<path d="M26 4Q28 9 26 16" stroke="${C.mist}" stroke-width="1.2" fill="none" opacity="0.7"/><rect x="14" y="4" width="4.2" height="12" fill="${C.iron}" stroke="${tone(C.iron)}" stroke-width="0.8" rx="1"/></g>`,
    pickaxe: () => `<g transform="rotate(38 16 16)">${shape('M14.4 6H17.8V30H14.4Z', C.woodL, [14, 6, 18, 30], { lw: 1 })}${shape('M2 12Q8 2 16 3Q24 2 30 12L28.5 13.5Q23 6 16 6.6Q9 6 3.5 13.5Z', C.stone, [2, 2, 30, 14], { lw: 1 })}<rect x="14" y="3.5" width="4.2" height="6" fill="${C.iron}" stroke="${tone(C.iron)}" stroke-width="0.8" rx="1"/></g>`,
  },
  2: {
    wood: () => icLog(6, 22, 20, 4.4, -22) + icLog(5, 13, 20, 3.8, -22).replace('', '') + `<path d="M8 22Q16 26 25 21M9 14Q17 18 26 12" stroke="${C.gold}" stroke-width="0.01" fill="none"/>` + `<path d="M19 24l2 -3l2 3z" fill="${C.mossL}" stroke="${tone(C.mossL)}" stroke-width="0.7"/>`,
    stone: () => { const pts = { A: [3, 20], B: [7, 11], Cc: [15, 5], D: [24, 8], E: [29, 17], F: [24, 26], G: [11, 27], O: [16, 17] }; const f = (a, col) => quad(a.map((k) => pts[k]), col, tone(C.stone), 1);
      return f(['G', 'A', 'B', 'O'], C.stone) + f(['B', 'Cc', 'O'], lite(C.stone, 0.4)) + f(['Cc', 'D', 'O'], lite(C.stone, 0.22)) + f(['D', 'E', 'O'], C.stone) + f(['E', 'F', 'G', 'O'], dark(C.stone, 0.45)); },
    fiber: () => { const st = [[0, 12, 7, 5, C.mossL], [1, 15, 4, 3, C.bladeL], [2, 18, 6, 4, '#9aa86a'], [3, 21, 8, 6, C.mossL], [4, 14, 5, 2, '#9aa86a']]; const d = ([k, y, a, b]) => `M2 ${y + k - 2}Q10 ${y - a} 16 ${y}Q22 ${y + b} 30 ${y - 2 + k}`; return `<g fill="none" stroke-linecap="round">` + st.map((q) => `<path d="${d(q)}" stroke="${tone(q[4], 0.7)}" stroke-width="4.2"/>`).join('') + st.map((q) => `<path d="${d(q)}" stroke="${q[4]}" stroke-width="2.6"/><path d="${d(q)}" stroke="${C.mist}" stroke-width="0.6" opacity="0.35" transform="translate(0 -0.8)"/>`).join('') + `</g><rect x="13" y="8" width="6" height="17" rx="1.5" fill="${C.wine}" stroke="${tone(C.wine)}" stroke-width="0.9"/><path d="M13.5 13h5M13.5 19h5" stroke="${C.ink}" stroke-width="0.6" opacity="0.4"/>`; },
    plank: () => shape('M4 21H28V27H4Z', C.woodM, [4, 21, 28, 27], { lw: 1 }) + shape('M5 14H29V20H5Z', C.woodL, [5, 14, 29, 20], { lw: 1 }) + shape('M3 7H27V13H3Z', C.woodM, [3, 7, 27, 13], { lw: 1 }) + `<path d="M7 9.5h9M20 16.5h6M8 23.5h8" stroke="${C.ink}" stroke-width="0.5" opacity="0.4"/><circle cx="5.5" cy="10" r="0.8" fill="${C.iron}"/><circle cx="26.5" cy="17" r="0.8" fill="${C.iron}"/>`,
    stone_brick: () => { let s = ''; const rows = [[[2, 8, 15, 15], [15, 8, 29, 15]], [[7, 15, 20, 22], [20, 15, 30, 22]], [[0, 22, 11, 29], [11, 22, 25, 29]]]; rows.forEach((r, ri) => r.forEach(([x0, y0, x1, y1], bi) => { const col = (ri + bi) % 2 ? C.stone : lite(C.stone, 0.16); s += shape(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`, col, [x0, y0, x1, y1], { lw: 0.9, hl: false, shOp: 0.4 }); })); return s.replace(/M2 8H15V15H2Z/, 'M2 8H15V15H2Z'); },
    axe: () => `<g transform="rotate(-38 16 16)">${shape('M14.6 8H17.6V30H14.6Z', C.woodL, [14, 8, 18, 30], { lw: 1 })}<path d="M14.6 21H17.6V29H14.6Z" fill="${C.wine}" stroke="${tone(C.wine)}" stroke-width="0.8"/><path d="M14.4 4H6Q1 4 2 11Q3 18 8 18H14.4Z" fill="${C.stone}" stroke="${tone(C.stone, 0.75)}" stroke-width="1" stroke-linejoin="round"/><path d="M3 7Q3.5 15 8 16.5" stroke="${C.mist}" stroke-width="1.1" fill="none" opacity="0.7"/><rect x="14" y="4" width="4.2" height="13" fill="${C.iron}" stroke="${tone(C.iron)}" stroke-width="0.8" rx="1"/></g>`,
    pickaxe: () => `<g transform="rotate(-38 16 16)">${shape('M14.6 9H17.6V30H14.6Z', C.woodL, [14, 9, 18, 30], { lw: 1 })}<path d="M16.1 8V26" stroke="${C.ink}" stroke-width="0.01"/>${shape('M16 4L30 7.5L30 10.5L16 9L4 10.5Q0 8 4 5.5Z', C.stone, [0, 4, 30, 11], { lw: 1 })}<rect x="14" y="3" width="4.2" height="8.4" fill="${C.iron}" stroke="${tone(C.iron)}" stroke-width="0.8" rx="1"/><rect x="14" y="12.5" width="4.2" height="2" fill="${C.gold}" stroke="${tone(C.gold)}" stroke-width="0.6"/></g>`,
  },
};
const ICON_NAMES = ['wood', 'stone', 'fiber', 'plank', 'stone_brick', 'axe', 'pickaxe'];
const NODE_NAMES = Object.keys(NODE_DEF), BLD_NAMES = Object.keys(BLD_DEF);

// ---------------- fantasma (previa de colocacao) ----------------
function ghost(def, inner, ok) {
  const fid = nid('g'); const P = iso(def.ax, def.ay), n = def.n, col = ok ? '#4fb06a' : '#c0394f';
  const m = ok ? '0.30 0.59 0.11 0 0.02  0.35 0.7 0.15 0 0.2  0.18 0.35 0.1 0 0.05  0 0 0 1 0' : '0.45 0.7 0.15 0 0.2  0.2 0.35 0.08 0 0.02  0.2 0.3 0.1 0 0.05  0 0 0 1 0';
  const fp = `<path d="${poly([P(-n / 2, -n / 2), P(n / 2, -n / 2), P(n / 2, n / 2), P(-n / 2, n / 2)])}" fill="${col}" opacity="0.4" stroke="${col}" stroke-width="1.2" stroke-opacity="0.9"/>`;
  return S(def.w, def.h, `<defs><filter id="${fid}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${m}"/></filter></defs>${fp}<g filter="url(#${fid})" opacity="0.62">${inner}</g>`);
}

// ---------------- cenas sobre grama V2 ----------------
const b64 = (p) => readFileSync(p).toString('base64');
const TILEIMG = Object.fromEntries(['tile_grass_1', 'tile_grass_2', 'tile_grass_3', 'tile_rock_1'].map((n) => [n, b64(join(APP, 'tile', n + '.png'))]));
const DECORIMG = ['grass_tuft_1', 'grass_tuft_2', 'grass_tuft_3', 'grass_tuft_4', 'grass_flower_1'].map((n) => [n, b64(join(APP, 'decor', n + '.png'))]);
const PLAYER = b64(join(APP, 'personagem', 'player_s.png'));
const sx = (wi, wj) => (wj - wi) * 32, sy = (wi, wj) => (wi + wj) * 16;
function scene(items, nI, nJ, scale, opts = {}) {
  const rock = opts.rock ?? new Set(); const draws = []; const rects = [];
  for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) {
    const x = sx(i + 0.5, j + 0.5) - 32, y = sy(i + 0.5, j + 0.5) - 16; rects.push([x, y, x + 64, y + 42]);
    const cls = rock.has(`${i},${j}`) ? 'tile_rock_1' : `tile_grass_${((i * 7 + j * 3) % 3) + 1}`;
    draws.push({ d: -100 + i + j, h: `<div class="a bg_${cls}" style="left:@Lpx;top:@Tpx;width:64px;height:42px" data-x="${x}" data-y="${y}"></div>`, x, y });
    if (!rock.has(`${i},${j}`)) {
      const R = rng(333 + i * 31 + j * 7); const n = 2 + Math.floor(R() * 3);
      for (let k = 0; k < n; k++) {
        const u = R() * 0.8 + 0.1, v = R() * 0.8 + 0.1, wi = i + u, wj = j + v;
        if (items.some((it) => Math.abs(wi - it.wi) < it.fp / 2 + 0.15 && Math.abs(wj - it.wj) < it.fp / 2 + 0.15)) continue;
        const [nm] = DECORIMG[Math.floor(R() * (R() < 0.15 ? 5 : 4))];
        const px = sx(wi, wj) - 12, py = sy(wi, wj) - 22; draws.push({ d: wi + wj, h: `<div class="a bg_${nm}" style="left:@Lpx;top:@Tpx;width:24px;height:24px" data-x="${px}" data-y="${py}"></div>`, x: px, y: py });
      }
    }
  }
  for (const it of items) {
    const x = sx(it.wi, it.wj) - it.ax, y = sy(it.wi, it.wj) - it.ay; rects.push([x, y, x + it.w, y + it.h]);
    draws.push({ d: it.wi + it.wj + (it.dz ?? 0), h: `<div class="a" style="left:@Lpx;top:@Tpx;width:${it.w}px;height:${it.h}px">${it.svg}</div>`, x, y });
  }
  const minX = Math.min(...rects.map((r) => r[0])) - 4, minY = Math.min(...rects.map((r) => r[1])) - 4, maxX = Math.max(...rects.map((r) => r[2])) + 4, maxY = Math.max(...rects.map((r) => r[3])) + 4;
  draws.sort((a, b) => a.d - b.d);
  const body = draws.map((e) => e.h.replace('@L', f1(e.x - minX)).replace('@T', f1(e.y - minY))).join('');
  const W = maxX - minX, H = maxY - minY;
  return `<div class="scene" style="width:${W * scale}px;height:${H * scale}px"><div style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform:scale(${scale});transform-origin:0 0">${body}</div></div>`;
}
const player = (wi, wj) => ({ svg: `<img src="data:image/png;base64,${PLAYER}" width="64" height="96">`, w: 64, h: 96, ax: 32, ay: 92, wi, wj, fp: 0.6 });
const place = (name, defs, opt, wi, wj, fp = 0.8, extra = {}) => ({ svg: opt, w: defs[name].w, h: defs[name].h, ax: defs[name].ax, ay: defs[name].ay, wi, wj, fp, ...extra });

// ---------------- exportacao e folhas ----------------
async function main() {
  mkdirSync(OUT, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const png = async (svg, w, h, path, sc = 2) => {
    const page = await browser.newPage({ deviceScaleFactor: sc, viewport: { width: w, height: h } });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.screenshot({ path, clip: { x: 0, y: 0, width: w, height: h }, omitBackground: true });
    await page.close();
  };
  const dump = async (tema, opt, name, svg, w, h) => {
    const dir = join(OUT, tema, `opcao_${opt}`); mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, name + '.svg'), svg); await png(svg, w, h, join(dir, name + '.png'));
  };
  const built = { nodes: {}, bld: {}, icons: {} };
  for (const o of [1, 2]) {
    built.nodes[o] = {}; built.bld[o] = {}; built.icons[o] = {};
    for (const n of NODE_NAMES) { const d = NODE_DEF[n]; built.nodes[o][n] = S(d.w, d.h, NODES[o][n]()); await dump('recursos', o, n, built.nodes[o][n], d.w, d.h); }
    for (const n of BLD_NAMES) { const d = BLD_DEF[n]; built.bld[o][n] = BLD[o][n](); await dump('construcoes', o, n, built.bld[o][n], d.w, d.h); }
    for (const n of ICON_NAMES) { built.icons[o][n] = S(32, 32, ICONS[o][n]()); await dump('icones', o, n, built.icons[o][n], 32, 32); }
    // fantasmas (workbench e house, valido/invalido)
    for (const n of ['workbench', 'house', 'palisade_wall']) for (const ok of [true, false]) {
      const d = BLD_DEF[n]; const inner = BLD[o][n]().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
      const g = ghost(d, inner, ok); built.bld[o][`ghost_${n}_${ok ? 'ok' : 'invalido'}`] = g; await dump('construcoes', o, `ghost_${n}_${ok ? 'ok' : 'invalido'}`, g, d.w, d.h);
    }
  }
  const scale = (svg, k) => svg.replace(/width="(\d+)" height="(\d+)"/, (m, w, h) => `width="${w * k}" height="${h * k}"`);
  const box = (label, svg, k, bg = 'gray') => `<div class="it ${bg}"><div class="cap">${label}</div>${scale(svg, k)}</div>`;

  const css = [`.a{position:absolute}.scene{position:relative;overflow:hidden;background:#2b3b31}.scene img{display:block}`];
  for (const [n, b] of Object.entries(TILEIMG)) css.push(`.bg_${n}{background:url(data:image/png;base64,${b}) 0 0/100% 100% no-repeat}`);
  for (const [n, b] of DECORIMG) css.push(`.bg_${n}{background:url(data:image/png;base64,${b}) 0 0/100% 100% no-repeat}`);
  const baseCss = `${css.join('')}body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:1180px}h2{color:#14121c;margin:0 0 4px}h3{font:bold 14px sans-serif;color:#14121c;margin:14px 0 6px;background:#14121c;color:#fff;padding:3px 8px}h4{font:bold 12px sans-serif;margin:8px 0 4px;color:#14121c}
  .sub{font:12px sans-serif;color:#14121c;margin-bottom:6px}.row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-bottom:8px}.it{position:relative;border:2px solid #14121c;padding:6px 6px 4px}.gray{background:#6d727d}.slot{background:#2a2238}.cap{font:11px sans-serif;color:#fff;background:#14121c;margin:-6px -6px 4px;padding:1px 5px}
  .pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}.note{font:12px sans-serif;color:#14121c;margin:4px 0}`;
  const PAL = [['ink', C.ink], ['ameixa', C.plum], ['ardosia', C.slate], ['musgo esc.', C.mossD], ['musgo claro', C.mossL], ['pedra', C.stone], ['vinho', C.wine], ['ouro', C.gold], ['nevoa', C.mist], ['madeira L #7a5c40', C.woodL], ['madeira M #5a4632', C.woodM], ['madeira D #3a2c22', C.woodD], ['ferro #4a4e5e', C.iron], ['brasa #d98a3a', C.ember], ['reboco #4b5472', C.plaster]];
  const palHtml = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;

  // --- Tema 1: recursos ---
  const optTitle = { recursos: { 1: 'Opção 1: árvore densa e copa escura, pedra arredondada com musgo, galho e pedras simples', 2: 'Opção 2: árvore esquelética com musgo pendente, pedra facetada, galhos cruzados com folhas, pedras lascadas' } };
  const nodeBlock = (o) => {
    const N = built.nodes[o];
    const row = NODE_NAMES.map((n, i) => box(`${o}.${i + 1} ${n}${n.includes('stump') || n.includes('rubble') || n.includes('_cut') ? ' (colhido)' : ''}`, N[n], NODE_DEF[n].w >= 64 ? 3 : 4)).join('');
    const items = (wiOff) => [
      place('tree', NODE_DEF, N.tree, 1.5, 1.5, 1), place('tree_stump', NODE_DEF, N.tree_stump, 1.5, 3.5, 1),
      place('boulder', NODE_DEF, N.boulder, 3.5, 1.5, 1.2), place('boulder_rubble', NODE_DEF, N.boulder_rubble, 3.5, 3.5, 1.2),
      place('fallen_branch', NODE_DEF, N.fallen_branch, 5.5, 1.5, 0.6), place('loose_stones', NODE_DEF, N.loose_stones, 5.5, 2.5, 0.6),
      place('grass_clump', NODE_DEF, N.grass_clump, 5.5, 3.5, 0.6), place('grass_clump_cut', NODE_DEF, N.grass_clump_cut, 5.5, 4.5, 0.6), player(4.5, 5.2),
    ];
    return `<h3>${optTitle.recursos[o]}</h3><div class="row">${row}</div><div class="row" style="align-items:flex-start"><div><h4>1x (escala de jogo)</h4>${scene(items(), 7, 6, 1)}</div><div><h4>2x</h4>${scene(items(), 7, 6, 2)}</div></div>`;
  };
  const recHtml = `<div class="sheet"><h2>Nós de recurso (Fase 4)</h2><div class="sub">Sobre a grama V2 aprovada, com o personagem aprovado para escala. Âncora = pé/centro do tile 64x32: árvore (32,88) em 64x96; pedra (32,40) em 64x48; galho e pedras soltas (16,18) em 32x24; touceira (16,29) em 32x32. Colhido: toco, cascalho, restolho (galho e pedras somem ao coletar). Rótulo N.M = opção N, item M.</div>${palHtml}${nodeBlock(1)}${nodeBlock(2)}</div>`;

  // --- Tema 2: construcoes ---
  const bldTitle = { 1: 'Opção 1: ateliê de alquimia (bancada com frascos), casa de enxaimel com telhado ao longo de x, forja de pedra aberta, paliçada de troncos com travessas de madeira', 2: 'Opção 2: bancada de marceneiro com gavetas e lampião, casa de tábuas com empena para a frente, forja com oficina de telhado, paliçada de tábuas com cintas de ferro' };
  const bldBlock = (o) => {
    const B = built.bld[o];
    const mag = BLD_NAMES.map((n, i) => box(`${o}.${i + 1} ${n} (${BLD_DEF[n].w}x${BLD_DEF[n].h}, ${BLD_DEF[n].n}x${BLD_DEF[n].n})`, B[n], BLD_DEF[n].w >= 128 ? 2 : 3)).join('');
    const gh = ['workbench', 'house'].flatMap((n) => [true, false].map((ok) => box(`${o} ghost ${n} ${ok ? 'válido' : 'inválido'}`, B[`ghost_${n}_${ok ? 'ok' : 'invalido'}`], n === 'house' ? 2 : 3))).join('');
    const items = () => [
      place('house', BLD_DEF, B.house, 2, 2, 2), place('forge', BLD_DEF, B.forge, 2, 5.5 - 0.5 + 0.5, 2), place('workbench', BLD_DEF, B.workbench, 4.5, 1.5, 1),
      ...[3.5, 4.5, 5.5].map((i) => place('palisade_wall', BLD_DEF, B.palisade_wall, i, 6.5, 1)), player(5, 4),
    ];
    // casa e forja precisam de footprints sem sobreposicao: casa em (2,2) cobre i,j 1..2; forja em (2,5) cobre j 4..5
    const items2 = () => items().map((it) => (it.fp === 2 && it.h === 112 ? { ...it, wi: 2, wj: 5 } : it));
    const prev = () => [place('house', BLD_DEF, B.ghost_house_ok, 2, 2, 2), place('house', BLD_DEF, B.ghost_house_invalido, 2, 5, 2), place('workbench', BLD_DEF, B.ghost_workbench_ok, 4.5, 1.5, 1), place('workbench', BLD_DEF, B.ghost_workbench_invalido, 4.5, 4.5, 1), place('palisade_wall', BLD_DEF, B.ghost_palisade_wall_ok, 6.5, 1.5, 1), place('palisade_wall', BLD_DEF, B.ghost_palisade_wall_invalido, 6.5, 4.5, 1)];
    const rock = new Set(['3,4', '3,5', '4,4', '1,4', '6,4']);
    return `<h3>${bldTitle[o]}</h3><div class="row">${mag}</div><div class="row">${gh}</div><div class="row" style="align-items:flex-start"><div><h4>1x</h4>${scene(items2(), 7, 7, 1)}</div><div><h4>2x</h4>${scene(items2(), 7, 7, 2)}</div></div><h4>Prévia de colocação (2x): verde = válido, vermelho = inválido (aqui: pedra no footprint; a casa inválida cobre o tile de pedra)</h4>${scene(prev(), 7, 7, 2, { rock })}`;
  };
  const bldHtml = `<div class="sheet"><h2>Construções em grade de tiles (Fase 4)</h2><div class="sub">Âncora = centro do footprint no chão, base do sprite alinhada ao fundo do quadro: workbench (32,48) em 64x64; house (64,96) em 128x128; forge (64,80) em 128x112; palisade_wall (32,48) em 64x64. Paliçada desenhada ao longo do eixo +x do mapa (NO-SE na tela); o eixo +y é o espelho horizontal. Fantasma = mesmo sprite achatado em verde/vermelho + losango de footprint (feito em tempo de execução no jogo).</div>${palHtml}${bldBlock(1)}${bldBlock(2)}</div>`;

  // --- Tema 3: icones ---
  const iconBlock = (o) => {
    const I = built.icons[o];
    const row = ICON_NAMES.map((n, i) => `<div class="it slot"><div class="cap">${o}.${i + 1} ${n}</div><div style="display:flex;gap:8px;align-items:flex-end">${I[n]}${scale(I[n], 2)}${scale(I[n], 6)}</div></div>`).join('');
    const items = () => ICON_NAMES.map((n, i) => ({ svg: I[n], w: 32, h: 32, ax: 16, ay: 24, wi: 0.5 + (i % 4) * 1, wj: 0.5 + Math.floor(i / 4) * 1.2 + 0.0, fp: 0.8, dz: 0 }));
    return `<h3>Opção ${o}: ${o === 1 ? 'ícones diretos, silhueta simples' : 'ícones com mais detalhe e variação de forma'}</h3><div class="row">${row}</div><h4>1x e 2x sobre grama V2 (ícones soltos no chão, como item largado) </h4><div class="row" style="align-items:flex-start">${scene(items(), 4, 4, 1)}${scene(items(), 4, 4, 2)}</div>`;
  };
  const icHtml = `<div class="sheet"><h2>Ícones de item 32x32 (Fase 4)</h2><div class="sub">Fundo transparente, contorno tonal de ~1 px (tom escuro do próprio material), luz alto-esquerda, sombra em 2 tons. Mostrados em 1x, 2x e 6x sobre slot de inventário (ameixa) e sobre a grama.</div>${palHtml}${iconBlock(1)}${iconBlock(2)}</div>`;

  const shotSheet = async (inner, path) => {
    const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1220, height: 800 } });
    await page.setContent(`<html><head><meta charset="utf-8"><style>${baseCss}</style></head><body>${inner}</body></html>`);
    await page.locator('.sheet').first().screenshot({ path });
    await page.close(); console.log('ok', path);
  };
  await shotSheet(recHtml, join(OUT, 'recursos.png'));
  await shotSheet(bldHtml, join(OUT, 'construcoes.png'));
  await shotSheet(icHtml, join(OUT, 'icones.png'));
  // folha geral: resumo para aprovacao (sem as cenas grandes)
  const sum = (title, o1, o2) => `<h3>${title}</h3><div class="row">${o1}</div><div class="row">${o2}</div>`;
  const rowN = (o) => NODE_NAMES.map((n, i) => box(`${o}.${i + 1} ${n}`, built.nodes[o][n], 2)).join('');
  const rowB = (o) => BLD_NAMES.map((n, i) => box(`${o}.${i + 1} ${n}`, built.bld[o][n], BLD_DEF[n].w >= 128 ? 1.5 : 2)).join('') + ['workbench', 'house'].map((n) => box(`${o} ghost ${n}`, built.bld[o][`ghost_${n}_ok`], n === 'house' ? 1 : 2)).join('') + box(`${o} ghost inválido`, built.bld[o].ghost_house_invalido, 1);
  const rowI = (o) => ICON_NAMES.map((n, i) => `<div class="it slot"><div class="cap">${o}.${i + 1} ${n}</div>${scale(built.icons[o][n], 3)}</div>`).join('');
  const general = `<div class="sheet"><h2>Fase 4 (vila e construção): folha de aprovação</h2><div class="sub">Duas opções por tema, numeradas. Detalhes e cenas sobre a grama: recursos.png, construcoes.png, icones.png. Aprovar por item (ex.: tree 2, house 1) ou por opção inteira.</div>${palHtml}` +
    sum('1. Nós de recurso (opção 1 / opção 2)', rowN(1), rowN(2)) + sum('2. Construções (opção 1 / opção 2)', rowB(1), rowB(2)) + sum('3. Ícones (opção 1 / opção 2)', rowI(1), rowI(2)) + `</div>`;
  await shotSheet(general, join(OUT, 'folha.png'));
  await browser.close();
}
await main();
