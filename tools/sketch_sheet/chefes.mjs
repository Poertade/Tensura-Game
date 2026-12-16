// Esbocos da Fase 12 (chefes): 4 chefes de bioma + 4 icones de item raro. 2 opcoes por tema.
// Uso: node tools/sketch_sheet/chefes.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/mundo/chefes/{folha.png, <tema>/folha.png, <tema>/opcao_N/<nome>.svg e .png (2x)}.
// NAO toca em assets/approved, data/ nem package.json. Sem texto na arte. Vetor reduzido (nao e pixel art desenhada a mao).
// Chefes (ancora (0.5, 0.95), pes em y = 0.95*h): goblin_king 96x96, plateau_ogre 112x112, bog_queen 112x96, ancient_golem 112x128. Icones 32x32.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'mundo', 'chefes');
const APP = join(ROOT, 'assets', 'approved');

// Paleta (docs/design/arte.md) + extras ja usados nos esbocos de biomas
const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossM: '#3f5e42', mossL: '#5f7f4b', bladeL: '#7a9a5a',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
  dirt: '#5a4632', woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22', iron: '#4a4e5e', leafGreen: '#46705a',
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const tone = (c, t = 0.7) => mix(c, C.ink, t);
// Cores novas (derivadas por mistura / ja usadas em biomas)
const X = {
  crysL: '#6fa8e6', crysM: '#4a86cf', crysD: '#2f5aa6', crysT: '#c4e2ff', glow: '#6fb6ff',
  froG: '#4f6e3a', froBelly: '#a8b080', cattail: '#5a3a28',
  gobSkinA: '#6f8f4a', gobSkinB: '#7d9758', ogreSkin: '#8a8a9a', ogreSkinD: mix(C.plum, C.slate, 0.3),
  bone: mix(C.skin, C.dirt, 0.28), sac: '#b9b878', pearl: '#7f9f6a', golemRock: mix(C.stone, C.plum, 0.52),
};

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const rng = (seed) => { seed = Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 0; const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); for (let k = 0; k < 4; k++) r(); return r; };
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const ell = (cx, cy, rx, ry, a, rot = 0) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${rot ? `transform="rotate(${f1(rot)} ${f1(cx)} ${f1(cy)})"` : ''} ${a}/>`;
const poly = (pts) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
const ellP = (cx, cy, rx, ry) => `M${f1(cx - rx)} ${f1(cy)}A${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx + rx)} ${f1(cy)}A${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx - rx)} ${f1(cy)}Z`;
const S = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block">${inner}</svg>`;
const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
const quad = (pts, fill, line = tone(fill), lw = 0.7) => `<path d="${poly(pts)}" fill="${fill}" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
const seg = (p, q, col, w, op = 1) => `<path d="M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}" stroke="${col}" stroke-width="${w}" opacity="${op}" stroke-linecap="round" fill="none"/>`;
const SH = (cx, cy, rx, ry, op = 0.35) => ell(cx, cy, rx, ry, `fill="#000" opacity="${op}"`);
const P = (d, a) => `<path d="${d}" ${a}/>`;

// Forma com cel-shading (luz alto-esquerda, faixa de sombra a direita de xCut) + detalhes internos recortados + contorno
function body(d, base, shade, xCut, inner = '', o = {}) {
  const id = nid('b'), sw = o.sw ?? 1.4, line = o.line ?? C.ink;
  return `<path d="${d}" fill="${base}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">` +
    `<rect x="${xCut}" y="-20" width="200" height="260" fill="${shade}" opacity="${o.op ?? 0.5}"/>${inner}</g>` +
    (sw > 0 ? `<path d="${d}" fill="none" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round"/>` : '');
}
function shp(d, fill, bb, o = {}) { // cel-shading estilo props (icones)
  const id = nid('k'), [x0, y0, x1, y1] = bb, w = x1 - x0, line = o.line ?? tone(fill), lw = o.lw ?? 0.8;
  return `<path d="${d}" fill="${fill}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">` +
    `<path d="M${f1(x0 + w * 0.6)} ${y0 - 2}L${x1 + 2} ${y0 - 2}L${x1 + 2} ${y1 + 2}L${f1(x0 + w * 0.42)} ${y1 + 2}Z" fill="${o.sh ?? dark(fill)}" opacity="${o.shOp ?? 0.6}"/>` +
    `<path d="M${x0 - 2} ${y0 - 2}L${f1(x0 + w * 0.3)} ${y0 - 2}L${f1(x0 + w * 0.14)} ${y1 + 2}L${x0 - 2} ${y1 + 2}Z" fill="${lite(fill, 0.5)}" opacity="${o.hlOp ?? 0.28}"/>${o.extra ?? ''}</g>` +
    `<path d="${d}" fill="none" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
}
function lump(cx, cy, rx, ry, R, n = 9, jit = 0.22) { // poligono irregular
  const pts = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + R() * 0.3, r = 1 - jit + R() * jit * 1.6; pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
  return poly(pts);
}
function animeEye(cx, cy, rx, ry, iris, o = {}) {
  const pup = o.slit ? `<ellipse cx="${f1(cx)}" cy="${f1(cy + 0.2)}" rx="${f1(rx * 0.7)}" ry="${f1(ry * 0.16)}" fill="${C.ink}"/>` : `<ellipse cx="${f1(cx)}" cy="${f1(cy + 0.4)}" rx="${f1(rx * 0.42)}" ry="${f1(ry * 0.55)}" fill="${C.ink}"/>`;
  return ell(cx, cy, rx, ry, `fill="${C.ink}"`) + ell(cx, cy + 0.3, rx * 0.8, ry * 0.82, `fill="${iris}"`) + pup + ell(cx - rx * 0.3, cy - ry * 0.35, Math.max(0.7, rx * 0.22), Math.max(0.7, rx * 0.22), `fill="#fff"`) + ell(cx + rx * 0.3, cy + ry * 0.35, rx * 0.1, rx * 0.1, `fill="#fff" opacity="0.8"`);
}
function blade(x0, y0, x1, y1, w, fill, bend = 0, lw = 0.8) {
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2;
  const d = `M${f1(x0 - w / 2)} ${f1(y0)}Q${f1(mx - w * 0.35)} ${f1(my)} ${f1(x1)} ${f1(y1)}Q${f1(mx + w * 0.45)} ${f1(my)} ${f1(x0 + w / 2)} ${f1(y0)}Z`;
  return `<path d="${d}" fill="${fill}" stroke="${tone(fill, 0.65)}" stroke-width="${lw}" stroke-linejoin="round"/><path d="M${f1(x0 + w * 0.1)} ${f1(y0)}Q${f1(mx)} ${f1(my)} ${f1(x1)} ${f1(y1)}" stroke="${lite(fill, 0.4)}" stroke-width="0.5" fill="none" opacity="0.6"/>`;
}
function crystal(cx, by, w, h, tilt, pal) {
  const hw = w / 2, sh = by - h * 0.74, lw = tone(pal.d, 0.6);
  const bl = [cx - hw, by], bm = [cx + tilt * 0.1, by + w * 0.2], br = [cx + hw, by];
  const sl = [cx - hw + tilt, sh], sm = [cx + tilt, sh + w * 0.2], sr = [cx + hw + tilt, sh], tip = [cx + tilt * 1.2, by - h];
  return quad([bl, bm, sm, sl], pal.l, lw, 0.8) + quad([bm, br, sr, sm], pal.d, lw, 0.8) + quad([sl, sm, tip], pal.t, lw, 0.7) + quad([sm, sr, tip], pal.m, lw, 0.7) +
    seg([cx - hw * 0.55 + tilt * 0.3, by - h * 0.15], [cx - hw * 0.55 + tilt * 0.85, sh - 0.5], C.mist, 0.6, 0.75);
}
const PB = { l: X.crysL, m: X.crysM, d: X.crysD, t: X.crysT, glow: X.glow };
const glowPath = (d, w = 1.2, op = 1) => `<path d="${d}" stroke="${X.glow}" stroke-width="${f1(w * 2.8)}" fill="none" opacity="${f1(0.2 * op)}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" stroke="${X.crysL}" stroke-width="${w}" fill="none" opacity="${op}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" stroke="${X.crysT}" stroke-width="${f1(w * 0.38)}" fill="none" opacity="${op}" stroke-linejoin="round" stroke-linecap="round"/>`;
const tusk = (x, y, h, s) => `<path d="M${x} ${y}L${f1(x + s * 1.1)} ${f1(y - h)}L${f1(x + s * 2.6)} ${y}Z" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.7" stroke-linejoin="round"/>`;

// ================================================================ CHEFES
// ---- Rei Goblin 96x96, pes em (48,91)
function goblinKing(k) {
  const A = k === 1, R = rng(30100 + k), g = [SH(48, 91, A ? 31 : 27, 5.6)];
  const skin = A ? X.gobSkinA : X.gobSkinB, skinD = C.mossD, sw = A ? 1.5 : 1.3, iron = C.iron;
  const wineC = mix(C.wine, C.ink, 0.25);
  const nails = (pts) => pts.map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})"><path d="M${x - 1.6} ${y}L${x} ${y - 4.4}L${x + 1.6} ${y}Z" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/></g>`).join('');
  if (A) {
    g.push(body('M31 40Q22 62 19 85L26 81L31 88L38 82L44 89L51 83L58 89L64 82L70 88L75 81L79 85Q76 62 65 40Z', wineC, C.ink, 52,
      `<path d="M34 50Q30 66 29 82M62 50Q64 66 67 80M47 56L47 84" stroke="${C.ink}" stroke-width="0.8" fill="none" opacity="0.45"/>${ell(26, 70, 1.6, 2.4, `fill="${C.ink}" opacity="0.6"`)}${ell(70, 62, 1.2, 1.8, `fill="${C.ink}" opacity="0.6"`)}`, { sw }));
    // clava gigante erguida (atras do corpo)
    g.push(body(poly([[69, 66], [77, 63], [87, 31], [79, 29]]), C.woodL, C.ink, 79, `<path d="M72 58l7 -2M74 50l7 -2M77 42l7 -2" stroke="${C.ink}" stroke-width="0.8" opacity="0.45"/>`, { sw }));
    g.push(body(lump(83, 17, 10.6, 14.4, R, 9, 0.1), mix(C.woodL, C.woodM, 0.3), C.ink, 86, `<path d="M72 12Q83 17 94 11M72 21Q83 26 94 20" stroke="${iron}" stroke-width="2.6" fill="none"/><path d="M72 11.4Q83 16.4 94 10.4" stroke="${lite(iron, 0.4)}" stroke-width="0.6" fill="none"/><path d="M78 6L77 24M89 6L91 24" stroke="${C.ink}" stroke-width="0.7" opacity="0.4"/>`, { sw }));
    g.push(nails([[75, 8, -25], [91, 8, 25], [94, 18, 70], [72, 20, -70], [83, 3.4, 0]]));
    // pernas
    g.push(body(poly([[34, 72], [47, 72], [48, 90], [26, 90], [30, 82]]), skin, skinD, 40, '', { sw }));
    g.push(body(poly([[50, 72], [63, 72], [69, 90], [49, 90]]), skin, skinD, 56, '', { sw }));
    g.push(`<path d="M30 90l0.6 -2.6M35 90.2l0.2 -2.6M41 90.2l-0.2 -2.6M54 90l0.2 -2.4M60 90.2l0.4 -2.4M65 90l0.8 -2.2" stroke="${C.ink}" stroke-width="1" stroke-linecap="round"/>`);
    // tronco
    g.push(body(ellP(48, 58, 21, 19), skin, skinD, 54, `${ell(43, 64, 12, 10, `fill="${lite(skin, 0.25)}" opacity="0.45"`)}<path d="M40 52Q48 56 56 52" stroke="${C.ink}" stroke-width="0.8" fill="none" opacity="0.4"/><path d="M58 46l4 8M56 48l4 8" stroke="${lite(skin, 0.55)}" stroke-width="1" opacity="0.75" stroke-linecap="round"/>`, { sw }));
    g.push(body(poly([[28, 68], [68, 68], [65, 80], [57, 86], [48, 83], [40, 87], [31, 80]]), '#6a4a36', C.ink, 50, `<path d="M36 74L34 84M58 74L62 83" stroke="${C.ink}" stroke-width="0.7" opacity="0.5"/>`, { sw }));
    g.push(`<path d="M27 66L69 66L69 71.4L27 71.4Z" fill="${C.woodD}" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/>`, ell(48, 68.7, 3.6, 3, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.9"`), ell(47, 67.8, 1, 0.7, `fill="${C.mist}" opacity="0.8"`));
    // braco esquerdo + ombreira de ferro; direito segura clava
    g.push(body(poly([[27, 46], [35, 45], [34, 68], [30, 74], [22, 72], [23, 60]]), skin, skinD, 31, '', { sw }), body(ellP(25.4, 75, 5.8, 5.4), skin, skinD, 27, '', { sw }));
    g.push(body(poly([[61, 46], [69, 47], [78, 56], [79, 64], [72, 67], [66, 58], [61, 55]]), skin, skinD, 68, '', { sw }), body(ellP(74, 62.4, 5.8, 5.8), skin, skinD, 76, `<path d="M70 61l7 0M70.6 64l6 0" stroke="${C.ink}" stroke-width="0.6" opacity="0.5"/>`, { sw: sw * 0.9 }));
    g.push(`<path d="M27 40L22 31L32 38Z" fill="${iron}" stroke="${C.ink}" stroke-width="1" stroke-linejoin="round"/>`);
    g.push(body(lump(30, 45, 10, 6.6, R, 8, 0.12), iron, C.ink, 32, `<path d="M22 44Q30 40 38 44" stroke="${lite(iron, 0.5)}" stroke-width="0.8" fill="none" opacity="0.6"/>${ell(25, 45, 0.9, 0.9, `fill="${C.mist}"`)}${ell(31, 42.6, 0.9, 0.9, `fill="${C.mist}"`)}${ell(36, 46, 0.9, 0.9, `fill="${C.mist}"`)}`, { sw }));
    // cabeca
    for (const s of [-1, 1]) g.push(body(poly([[48 + s * 11, 27], [48 + s * 31, 14], [48 + s * 28, 29], [48 + s * 11, 35]]), skin, skinD, 50, `<path d="${poly([[48 + s * 14, 28], [48 + s * 26, 19.6], [48 + s * 24.6, 28], [48 + s * 14, 32]])}" fill="${C.wine}" opacity="0.45"/>`, { sw }));
    g.push(body(ellP(48, 30, 13.6, 12), skin, skinD, 52, `<path d="M35 25.6Q48 21 61 25.6L61 29Q48 25.6 35 29Z" fill="${C.ink}" opacity="0.32"/><path d="M38 33l5 5M41 32l5 5" stroke="${C.ink}" stroke-width="0.9" opacity="0.5"/><path d="M38 33l5 5M41 32l5 5" stroke="${lite(skin, 0.6)}" stroke-width="0.4" opacity="0.8"/>`, { sw }));
    g.push(animeEye(42.6, 29.6, 3.4, 3.8, '#e0c24a'), animeEye(53.4, 29.6, 3.4, 3.8, '#e0c24a'));
    g.push(`<path d="M37.6 24.4L46 27.6M58.4 24.4L50 27.6" stroke="${C.ink}" stroke-width="1.8" stroke-linecap="round"/>`, ell(48, 33.4, 2.6, 1.6, `fill="${dark(skin, 0.4)}" stroke="${C.ink}" stroke-width="0.6"`));
    g.push(`<path d="M38 37Q48 42.6 58 37" fill="none" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round"/>`, tusk(40.4, 38, 6, 1), tusk(53.6, 38, 6, -1).replace(/L/, 'L'));
    // coroa torta de ferro
    const spikes = [[36, 12.6, 6.6], [42, 5.4, 6.6], [48, 9, 6.4], [54, 3.4, 6.4], [60, 11, 6.6]];
    g.push(`<g transform="rotate(-8 48 22)">` + body('M35.4 21.6L60.8 21.6L61 27.4L35.6 27.4Z', iron, C.ink, 50, '', { sw: 1.3 }) +
      spikes.map(([x, y, w]) => body(poly([[x - w / 2, 21.8], [x + (x === 54 ? 1.4 : -0.6), y], [x + w / 2, 21.8]]), iron, C.ink, x + 0.4, '', { sw: 1.2 })).join('') +
      `<path d="M37 23.2L59 23.2" stroke="${lite(iron, 0.55)}" stroke-width="0.7" opacity="0.7"/>${ell(48, 24.6, 1.8, 1.8, `fill="${C.wine}" stroke="${C.gold}" stroke-width="0.8"`)}${ell(40, 24.6, 0.8, 0.8, `fill="${C.mist}"`)}${ell(56, 24.6, 0.8, 0.8, `fill="${C.mist}"`)}</g>`);
  } else {
    // capa longa roxa com gola alta
    g.push(body(poly([[34, 40], [62, 40], [74, 66], [82, 90], [76, 92], [70, 87], [63, 91], [56, 87], [48, 92], [40, 87], [33, 91], [26, 87], [20, 92], [14, 90], [22, 66]]), C.plum, C.ink, 52, `<path d="M36 46L24 88M60 46L72 88M48 50L48 88" stroke="${C.ink}" stroke-width="0.9" fill="none" opacity="0.4"/><path d="M34 40L62 40L60 46L36 46Z" fill="${C.wine}" opacity="0.9"/>${ell(20, 82, 1.6, 2.6, `fill="${C.ink}" opacity="0.6"`)}`, { sw }));
    g.push(body(poly([[34, 38], [24, 8], [43, 26]]), C.plum, C.ink, 40, `<path d="M30 30L26 14L38 26Z" fill="${C.wine}" opacity="0.8"/>`, { sw: 1.1 }), body(poly([[62, 38], [72, 8], [53, 26]]), C.plum, C.ink, 64, `<path d="M66 30L70 14L58 26Z" fill="${C.wine}" opacity="0.8"/>`, { sw: 1.1 }));
    // clava cravada plantada no chao
    g.push(body(poly([[69, 50], [77, 52], [86, 82], [79, 84]]), C.woodL, C.ink, 79, `<path d="M72 56l6 2M75 64l6 2" stroke="${C.ink}" stroke-width="0.8" opacity="0.45"/>`, { sw }));
    g.push(ell(84, 92, 13, 3, `fill="#000" opacity="0.3"`));
    g.push(body(lump(84, 82, 11.4, 11.2, R, 9, 0.1), mix(C.woodL, C.woodM, 0.4), C.ink, 87, `<path d="M72 79Q84 86 96 79M73 87Q84 93 95 86" stroke="${iron}" stroke-width="2.4" fill="none"/>`, { sw }));
    g.push(nails([[74, 76, -70], [94, 76, 70], [84, 69.4, 0], [78, 92, 180], [91, 92, 180], [96, 86, 100]]));
    // pernas finas
    g.push(body(poly([[39, 66], [46, 66], [47, 90], [31, 90], [36, 82]]), skin, skinD, 42, `<path d="M38 74q4 3 8 0" stroke="${C.ink}" stroke-width="0.8" fill="none" opacity="0.5"/>`, { sw }));
    g.push(body(poly([[50, 66], [57, 66], [63, 90], [48, 90]]), skin, skinD, 54, '', { sw }));
    g.push(`<path d="M33 90l0.4 -2.6M38 90.2l0.2 -2.6M43 90.2l-0.2 -2.6M52 90l0.2 -2.4M57 90.2l0.4 -2.4M61 90l0.8 -2.2" stroke="${C.ink}" stroke-width="1" stroke-linecap="round"/>`);
    // tronco esqueletico
    g.push(body(ellP(48, 52, 14.6, 18), skin, skinD, 52, `<path d="M38 44Q48 47 58 44M39 50Q48 53 57 50M40 56Q48 59 56 56" stroke="${C.ink}" stroke-width="1" fill="none" opacity="0.5"/><path d="M48 40L48 64" stroke="${C.ink}" stroke-width="0.6" opacity="0.35"/>${ell(41, 56, 6, 5, `fill="${lite(skin, 0.2)}" opacity="0.3"`)}`, { sw }));
    g.push(body(poly([[34, 62], [62, 62], [60, 78], [55, 84], [50, 79], [45, 86], [40, 79], [36, 83]]), C.slate, C.ink, 50, `<path d="M40 66L38 80M56 66L58 80" stroke="${C.ink}" stroke-width="0.7" opacity="0.5"/>`, { sw }), `<path d="M33 62L63 62L63 66L33 66Z" fill="${C.woodD}" stroke="${C.ink}" stroke-width="1.1" stroke-linejoin="round"/>`, ell(48, 64, 2.8, 2.2, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.8"`));
    // bracos longos
    g.push(body(poly([[34, 40], [40, 41], [38, 66], [36, 78], [30, 77], [32, 62]]), skin, skinD, 37, '', { sw }), body(ellP(33.4, 79, 4.6, 4.2), skin, skinD, 35, '', { sw: sw * 0.9 }), `<path d="M30 82l-1.2 3M33 83l0 3M36 82l1 3" stroke="${C.ink}" stroke-width="1" stroke-linecap="round"/>`);
    g.push(body(poly([[58, 40], [64, 41], [72, 46], [76, 51], [71, 54], [64, 49], [58, 46]]), skin, skinD, 64, '', { sw }), body(ellP(73, 50.6, 4.8, 4.8), skin, skinD, 75, '', { sw: sw * 0.9 }));
    g.push(body(lump(34, 41, 8, 5, R, 7, 0.12), C.wine, C.ink, 36, '', { sw: 1.1 }), body(lump(63, 41, 8, 5, R, 7, 0.12), C.wine, C.ink, 65, '', { sw: 1.1 }));
    // cabeca com orelhas longas caidas
    for (const s of [-1, 1]) g.push(body(poly([[48 + s * 10, 26], [48 + s * 34, 28], [48 + s * 31, 36], [48 + s * 10, 33]]), skin, skinD, 50, `<path d="${poly([[48 + s * 13, 28.4], [48 + s * 28, 30], [48 + s * 26, 34], [48 + s * 13, 31.6]])}" fill="${C.wine}" opacity="0.4"/>`, { sw }));
    g.push(body(ellP(48, 29, 12.4, 11.4), skin, skinD, 52, `<path d="M36.6 25.4Q48 21 59.4 25.4L59.4 28.4Q48 25 36.6 28.4Z" fill="${C.ink}" opacity="0.32"/><path d="M52 24l3 9M54 24l3 9" stroke="${C.ink}" stroke-width="0.8" opacity="0.5"/>`, { sw }));
    g.push(animeEye(43, 29, 3.2, 3.8, C.wine), animeEye(53, 29, 3.2, 3.8, C.wine));
    g.push(`<path d="M38.6 23.6L46 27M57.4 23.6L50 27" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round"/>`, ell(48, 32.6, 2, 1.4, `fill="${dark(skin, 0.4)}" stroke="${C.ink}" stroke-width="0.6"`));
    g.push(`<path d="M40 36Q48 41 56 36" fill="none" stroke="${C.ink}" stroke-width="1.5" stroke-linecap="round"/>`, tusk(41.4, 37, 5, 1), tusk(53, 37, 5, -1).replace(/L/, 'L'));
    // coroa alta de espinhos
    g.push(body('M36 20.6L60 20.6L60.4 26L35.6 26Z', iron, C.ink, 50, '', { sw: 1.3 }));
    for (const [x, y, w] of [[37.6, 7, 6], [44, 2, 6.4], [50, 5, 6.4], [56, 1.4, 6.4], [60.4, 9, 5]]) g.push(body(poly([[x - w / 2, 20.8], [x + 0.4, y], [x + w / 2, 20.8]]), iron, C.ink, x + 0.4, '', { sw: 1.1 }));
    g.push(`<path d="M37 22.2L59 22.2" stroke="${lite(iron, 0.55)}" stroke-width="0.7" opacity="0.7"/>`, ell(48, 23.4, 2, 2, `fill="${C.wine}" stroke="${C.gold}" stroke-width="0.8"`), ell(47.4, 22.8, 0.6, 0.6, `fill="${C.mist}"`), ell(40, 23.4, 0.8, 0.8, `fill="${C.gold}"`), ell(56, 23.4, 0.8, 0.8, `fill="${C.gold}"`));
  }
  return S(96, 96, `<!-- ancora: pes em (48,91) = (0.5,0.95) -->${g.join('')}`);
}

// ---- Ogro do Planalto 112x112, pes em (56,106)
function plateauOgre(k) {
  const A = k === 1, R = rng(31100 + k), g = [SH(56, 106, A ? 38 : 34, 6.4)];
  const skin = X.ogreSkin, skinD = X.ogreSkinD, sw = 1.6, scarC = lite(skin, 0.55), hide = '#5a4632';
  const scar = (d) => `<path d="${d}" stroke="${C.ink}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.5"/><path d="${d}" stroke="${scarC}" stroke-width="1" fill="none" stroke-linecap="round"/>`;
  const stoneC = mix(C.stone, C.plum, 0.3);
  const horn = (d, w) => `<path d="${d}" stroke="${C.ink}" stroke-width="${w + 2.4}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${X.bone}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  if (A) {
    // porrete de pedra arrastado
    g.push(body(poly([[88, 72], [96, 74], [103, 98], [95, 100]]), C.woodL, C.ink, 96, `<path d="M90 78l6 2M93 86l6 2" stroke="${C.ink}" stroke-width="0.9" opacity="0.45"/>`, { sw }));
    g.push(body(lump(99, 97, 12.4, 10.6, R, 10, 0.14), stoneC, C.ink, 104, `<path d="M92 90L100 96L96 104M104 92L106 100" stroke="${C.ink}" stroke-width="0.9" fill="none" opacity="0.55"/><path d="M89 94Q99 99 110 93" stroke="${C.woodD}" stroke-width="2.6" fill="none"/>${ell(94, 91, 4, 2, `fill="${C.mist}" opacity="0.22"`)}`, { sw }));
    // pernas
    g.push(body(poly([[38, 80], [55, 80], [56, 105], [30, 105], [34, 92]]), skin, skinD, 46, '', { sw }));
    g.push(body(poly([[57, 80], [76, 80], [84, 105], [56, 105]]), skin, skinD, 68, '', { sw }));
    g.push(`<path d="M33 105l0.4 -3.4M39 105.4l0.2 -3.4M46 105.4l-0.2 -3.4M52 105l-0.4 -3M62 105l0.4 -3M69 105.4l0.8 -3.4M76 105.4l1.4 -3.2M82 105l1.6 -2.8" stroke="${C.ink}" stroke-width="1.4" stroke-linecap="round"/>`);
    // tronco curvado com corcunda
    g.push(body('M28 52Q30 34 56 31Q82 34 84 52Q91 70 82 90L30 90Q21 70 28 52Z', skin, skinD, 58,
      `${ell(46, 68, 16, 12, `fill="${lite(skin, 0.14)}" opacity="0.5"`)}${scar('M38 50L48 62M42 48L52 60')}${scar('M64 70L74 80')}<path d="M56 74L56 88" stroke="${C.ink}" stroke-width="0.8" opacity="0.4"/><path d="M52 78l8 0M52 82l8 0M52 86l8 0" stroke="${scarC}" stroke-width="0.8" opacity="0.7"/>`, { sw }));
    g.push(body(poly([[32, 82], [80, 82], [78, 98], [67, 102], [56, 96], [45, 102], [34, 98]]), hide, C.ink, 58, `<path d="M42 88L40 98M66 88L68 98" stroke="${C.ink}" stroke-width="0.8" opacity="0.5"/>`, { sw }));
    g.push(`<path d="M30 80L82 80L82 86L30 86Z" fill="${C.woodD}" stroke="${C.ink}" stroke-width="1.3" stroke-linejoin="round"/><path d="M34 83l44 0" stroke="${lite(C.woodD, 0.4)}" stroke-width="0.8" stroke-dasharray="3 2"/>`);
    // bracos enormes
    g.push(body('M18 52L38 50L36 74L32 94L12 92L14 72Z', skin, skinD, 30, scar('M20 60L28 72'), { sw }), body(ellP(22, 96, 10, 8.4), skin, skinD, 26, `<path d="M15 94l12 0M16 99l11 0" stroke="${C.ink}" stroke-width="0.8" opacity="0.45"/>`, { sw }));
    g.push(body('M76 50L92 52L101 74L94 86L82 80L76 64Z', skin, skinD, 88, '', { sw }), body(ellP(92, 82, 9, 8.4), skin, skinD, 95, '', { sw }));
    // chifres (um inteiro, um quebrado), cabeca baixa
    g.push(horn('M65 40Q76 34 76 18', 6.4), `<path d="M72 34Q76 30 77 24" stroke="${C.ink}" stroke-width="0.7" opacity="0.5" fill="none"/>`);
    g.push(`<path d="M49 40L44 29L46.6 26L49.4 31L52 27L55 40Z" fill="${X.bone}" stroke="${C.ink}" stroke-width="1.4" stroke-linejoin="round"/><path d="M46.6 26L49.4 31L52 27L51 33L48 33Z" fill="${C.ink}" opacity="0.5"/>`);
    g.push(body(ellP(56, 47, 15.4, 13), skin, skinD, 60, `<path d="M40 42Q56 36 72 42L72 47Q56 41 40 47Z" fill="${C.ink}" opacity="0.38"/>${scar('M46 38L50 54')}`, { sw }));
    g.push(animeEye(50, 46.6, 3, 3, '#d8c04a'), animeEye(62, 46.6, 3, 3, '#d8c04a'));
    g.push(`<path d="M44.6 41L53 44.4M67.4 41L59 44.4" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"/>`, ell(56, 51, 3, 2, `fill="${dark(skin, 0.4)}" stroke="${C.ink}" stroke-width="0.7"`));
    g.push(`<path d="M44 55Q56 61 68 55" fill="none" stroke="${C.ink}" stroke-width="1.8" stroke-linecap="round"/>`, tusk(46.4, 57, 6.4, 1.2), tusk(61.4, 57, 6.4, -1.2));
    // colar de dentes
    g.push(`<path d="M36 62Q56 76 76 62" stroke="${C.woodD}" stroke-width="1.4" fill="none"/>`);
    for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7, x = 36 + t * 40, y = 62 + Math.sin(t * Math.PI) * 10 + 1; g.push(`<path d="M${f1(x - 1.6)} ${f1(y)}L${f1(x)} ${f1(y + 5)}L${f1(x + 1.6)} ${f1(y)}Z" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/>`); }
  } else {
    // coluna de pedra erguida no ombro (atras)
    g.push(body(poly([[82, 58], [94, 56], [101, 16], [87, 12]]), stoneC, C.ink, 92, `<path d="M84 46L96 44M86 34L98 32M88 24L100 22" stroke="${C.ink}" stroke-width="1" opacity="0.5"/><path d="M85 52L90 20" stroke="${C.mist}" stroke-width="1" opacity="0.2"/>`, { sw }));
    g.push(body(poly([[83, 8], [105, 12], [103, 20], [85, 16]]), mix(stoneC, C.mist, 0.08), C.ink, 96, '', { sw }), body(poly([[80, 58], [96, 60], [96, 66], [80, 64]]), mix(stoneC, C.mist, 0.08), C.ink, 90, '', { sw: 1.2 }));
    g.push(`<path d="M86 20L84 14M96 22L97 14" stroke="${C.gold}" stroke-width="0.8" opacity="0.7"/>`);
    // pernas
    g.push(body(poly([[38, 82], [55, 82], [55, 105], [32, 105], [36, 94]]), skin, skinD, 47, `<path d="M34 90Q44 94 54 90" stroke="${C.woodD}" stroke-width="3" fill="none" opacity="0.9"/>`, { sw }));
    g.push(body(poly([[57, 82], [75, 82], [82, 105], [56, 105]]), skin, skinD, 67, '', { sw }));
    g.push(`<path d="M35 105l0.4 -3.4M42 105.4l0.2 -3.4M50 105.4l-0.2 -3.4M62 105l0.4 -3M70 105.4l0.8 -3.4M78 105l1.4 -3" stroke="${C.ink}" stroke-width="1.4" stroke-linecap="round"/>`);
    // tronco ereto, couraça de laje
    g.push(body('M32 48Q34 30 56 28Q78 30 80 48Q84 68 78 88L34 88Q28 68 32 48Z', skin, skinD, 58, `${scar('M62 40L72 56')}${scar('M34 70L40 80')}`, { sw }));
    g.push(body(poly([[36, 44], [76, 44], [74, 70], [66, 76], [46, 76], [38, 70]]), mix(C.stone, C.plum, 0.42), C.ink, 58, `<path d="M56 44L56 76M40 58L72 58" stroke="${C.ink}" stroke-width="1" opacity="0.6"/><path d="M38 46L54 46" stroke="${C.mist}" stroke-width="1" opacity="0.25"/>${[[41, 49], [71, 49], [41, 68], [71, 68]].map(([x, y]) => ell(x, y, 1.3, 1.3, `fill="${lite(C.stone, 0.4)}" stroke="${C.ink}" stroke-width="0.5"`)).join('')}<path d="M48 62l6 -4l6 6" stroke="${C.wine}" stroke-width="1.2" fill="none" opacity="0.7"/>`, { sw }));
    g.push(body(poly([[34, 80], [78, 80], [76, 96], [66, 100], [56, 94], [46, 100], [36, 96]]), hide, C.ink, 58, '', { sw }), `<path d="M32 78L80 78L80 84L32 84Z" fill="${C.woodD}" stroke="${C.ink}" stroke-width="1.3" stroke-linejoin="round"/>`, ell(56, 81, 4, 3.2, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.9"`));
    // bracos: esquerdo com bandagem, direito segura a coluna; ombreira de ferro com corrente
    g.push(body('M20 50L38 48L36 72L34 92L16 90L16 70Z', skin, skinD, 30, `<path d="M16 74l20 -4M16 80l20 -4M16 86l19 -4" stroke="${X.bone}" stroke-width="3" opacity="0.9"/><path d="M16 74l20 -4M16 80l20 -4M16 86l19 -4" stroke="${C.ink}" stroke-width="0.6" opacity="0.5"/>`, { sw }), body(ellP(25, 94, 10, 8.4), skin, skinD, 29, '', { sw }));
    g.push(body('M76 48L92 52L98 66L92 70L88 62L80 66L76 62Z', skin, skinD, 86, '', { sw }), body('M78 62L94 64L96 80L88 84L80 80Z', skin, skinD, 90, '', { sw }), body(ellP(88, 62, 8.6, 8.2), skin, skinD, 91, '', { sw }));
    g.push(body(lump(74, 46, 12, 8.6, R, 8, 0.1), C.iron, C.ink, 78, `<path d="M64 44Q74 38 84 44" stroke="${lite(C.iron, 0.5)}" stroke-width="0.9" fill="none" opacity="0.6"/>${ell(68, 46, 1.2, 1.2, `fill="${C.mist}"`)}${ell(80, 46, 1.2, 1.2, `fill="${C.mist}"`)}`, { sw }));
    g.push(`<path d="M74 54Q62 70 66 80" stroke="${C.ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M74 54Q62 70 66 80" stroke="${lite(C.iron, 0.2)}" stroke-width="1.6" fill="none" stroke-dasharray="3 1.6" stroke-linecap="round"/>`);
    // cabeca erguida: chifre inteiro e chifre quebrado, olho coberto por tapa-olho e cicatriz
    g.push(horn('M65 24Q72 20 73 8', 5.6));
    g.push(`<path d="M47 24L43 14L45.6 11.4L48 16L51 12L53 24Z" fill="${X.bone}" stroke="${C.ink}" stroke-width="1.4" stroke-linejoin="round"/><path d="M45.6 11.4L48 16L51 12L50 18L47 18Z" fill="${C.ink}" opacity="0.5"/>`);
    g.push(body(ellP(56, 33, 13.4, 13), skin, skinD, 60, `<path d="M42 28Q56 23 70 28L70 32Q56 27 42 32Z" fill="${C.ink}" opacity="0.38"/>`, { sw }));
    g.push(animeEye(62, 33, 3.2, 3.4, '#d8c04a'));
    g.push(`<path d="M58.6 27L66.6 30" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"/>`);
    g.push(`<path d="M42.6 26L58 40" stroke="${C.woodD}" stroke-width="3.4" stroke-linecap="round"/><path d="M42.6 26L58 40" stroke="${C.ink}" stroke-width="0.7" opacity="0.5" stroke-linecap="round"/>`, body(ellP(48.6, 33, 5, 4.4), C.woodD, C.ink, 51, `<path d="M45 29L52 37" stroke="${scarC}" stroke-width="1" opacity="0.8"/>`, { sw: 1.2 }));
    g.push(scar('M46 24L52 42'), ell(56.6, 38.6, 3, 2, `fill="${dark(skin, 0.4)}" stroke="${C.ink}" stroke-width="0.7"`));
    g.push(`<path d="M44.6 44Q56 50 68 44" fill="none" stroke="${C.ink}" stroke-width="1.8" stroke-linecap="round"/>`, tusk(46.6, 45, 6.4, 1.2), tusk(61.6, 45, 6.4, -1.2));
  }
  return S(112, 112, `<!-- ancora: pes em (56,106) = (0.5,0.95) -->${g.join('')}`);
}

// ---- Rainha do Brejo 112x96, pes em (56,91)
function bogQueen(k) {
  const A = k === 1, R = rng(32100 + k), g = [SH(56, 91, A ? 42 : 38, 6)];
  const skin = A ? X.froG : mix(C.mossM, C.slate, 0.3), skinD = A ? C.mossD : C.ink, sw = 1.5;
  const reeds = (cx, cy, list) => list.map(([ang, len, w, c], i) => { const a = ang * Math.PI / 180; return blade(cx + Math.sin(a) * 3, cy, cx + Math.sin(a) * len, cy - Math.cos(a) * len, w, c, ang / 14, 0.9); }).join('');
  const cattail = (x, y, h) => `<path d="M${x} ${y}L${x} ${y - h}" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><path d="M${x} ${y}L${x} ${y - h}" stroke="${C.mossM}" stroke-width="1.4" stroke-linecap="round"/>` + shp(`M${x - 2.6} ${y - h}Q${x - 3} ${y - h - 8} ${x} ${y - h - 10}Q${x + 3} ${y - h - 8} ${x + 2.6} ${y - h}Q${x} ${y - h + 1.6} ${x - 2.6} ${y - h}Z`, X.cattail, [x - 3, y - h - 10, x + 3, y - h + 2], { lw: 1, hlOp: 0.4 });
  const moss = (cx, cy, rx, ry) => ell(cx, cy, rx, ry, `fill="${C.mossL}" opacity="0.85"`) + ell(cx - rx * 0.2, cy - ry * 0.2, rx * 0.7, ry * 0.6, `fill="${C.bladeL}" opacity="0.6"`) + [-0.6, -0.2, 0.2, 0.6].map((t, i) => `<path d="M${f1(cx + t * rx)} ${f1(cy - ry * 0.5)}l${f1(t)} ${f1(-2.4 - (i % 2))}" stroke="${C.bladeL}" stroke-width="0.8" stroke-linecap="round"/>`).join('');
  if (A) {
    // pernas traseiras e pes palmados
    for (const s of [-1, 1]) {
      g.push(body(ellP(56 + s * 31, 72, 14, 16.4), skin, skinD, 56 + s * 31 + 1, `<path d="M${56 + s * 22} 66Q${56 + s * 31} 62 ${56 + s * 40} 68" stroke="${C.ink}" stroke-width="0.8" fill="none" opacity="0.4"/>`, { sw }));
      g.push(body(`M${56 + s * 20} 91L${56 + s * 24} 85L${56 + s * 27} 90L${56 + s * 31} 84L${56 + s * 34} 90L${56 + s * 39} 85L${56 + s * 41} 91Z`, skin, skinD, 62, '', { sw: 1.3 }));
    }
    // corpo e barriga
    g.push(body(ellP(56, 66, 33, 23), skin, skinD, 62, `${[[40, 56, 4], [50, 50, 3], [66, 52, 4.4], [74, 62, 3.4], [44, 70, 3]].map(([x, y, r]) => ell(x, y, r, r * 0.8, `fill="${C.ink}" opacity="0.28"`)).join('')}<path d="M30 58Q56 46 82 58" stroke="${lite(skin, 0.3)}" stroke-width="2" fill="none" opacity="0.4" stroke-linecap="round"/>`, { sw }));
    g.push(moss(42, 52, 9, 4), moss(72, 55, 7, 3.4));
    g.push(body(ellP(56, 82, 19, 9), X.froBelly, mix(X.froBelly, C.mossD, 0.5), 62, `<path d="M42 79Q56 84 70 79M44 85Q56 89 68 85" stroke="${C.ink}" stroke-width="0.7" fill="none" opacity="0.35"/>`, { sw: 1.1 }));
    // cabeca larga + olhos saltados
    g.push(body('M21 50Q22 33 56 33Q90 33 91 50Q91 63 56 64Q21 63 21 50Z', skin, skinD, 64, '', { sw }));
    for (const s of [-1, 1]) {
      g.push(body(ellP(56 + s * 20, 34, 11, 10), skin, skinD, 56 + s * 20 + 2.4, '', { sw }), animeEye(56 + s * 20, 34, 6.8, 7.2, '#e6b83c', { slit: true }), `<path d="M${56 + s * 20 - 8.6} 27.4Q${56 + s * 20} 22.6 ${56 + s * 20 + 8.6} 27.4" stroke="${C.ink}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`);
    }
    // papo inchado dourado-esverdeado
    g.push(body(ellP(56, 67, 17.6, 14.4), X.sac, mix(X.sac, C.mossD, 0.5), 62, `<path d="M46 60Q50 70 48 76M56 58L56 78M66 60Q62 70 64 76" stroke="${C.mossD}" stroke-width="0.8" fill="none" opacity="0.5"/>${[[48, 64], [64, 66], [56, 72]].map(([x, y]) => ell(x, y, 1.7, 1.7, `fill="${C.wine}" stroke="${C.gold}" stroke-width="0.4"`)).join('')}${ell(49, 61, 5, 2.6, `fill="${C.mist}" opacity="0.4"`, -20)}`, { sw: 1.3, op: 0.45 }));
    g.push(`<path d="M24 58Q56 70 88 58" fill="none" stroke="${C.ink}" stroke-width="1.8" stroke-linecap="round"/>`, `<circle cx="51" cy="46" r="0.8" fill="${C.ink}"/><circle cx="61" cy="46" r="0.8" fill="${C.ink}"/>`);
    // coroa de juncos, tifas e musgo
    g.push(reeds(56, 38, [[-52, 24, 4.6, C.mossM], [-32, 28, 4.6, C.mossL], [-12, 25, 4.4, C.bladeL], [12, 26, 4.4, C.mossL], [32, 28, 4.6, C.mossM], [52, 24, 4.6, C.mossL]]));
    g.push(cattail(44, 36, 20), cattail(68, 36, 22), cattail(56, 36, 26));
    g.push(body('M38 38Q56 31 74 38L72 43Q56 37 40 43Z', C.gold, mix(C.gold, C.wine, 0.4), 60, `${ell(48, 38.6, 1.2, 1.2, `fill="${C.wine}"`)}${ell(64, 38.6, 1.2, 1.2, `fill="${C.wine}"`)}`, { sw: 1.1 }), ell(56, 37.6, 2.4, 2.4, `fill="${C.wine}" stroke="${C.gold}" stroke-width="0.8"`));
    for (const s of [-1, 1]) g.push(`<path d="M${56 + s * 18} 40Q${56 + s * 28} 46 ${56 + s * 26} 56" stroke="${C.mossD}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${56 + s * 18} 40Q${56 + s * 28} 46 ${56 + s * 26} 56" stroke="${C.mossL}" stroke-width="1.6" fill="none" stroke-dasharray="2 2" stroke-linecap="round"/>`);
    // patas dianteiras
    for (const s of [-1, 1]) g.push(body(ellP(56 + s * 14, 87, 6.4, 5.4), skin, skinD, 56 + s * 14 + 1.5, '', { sw: 1.2 }), `<path d="M${56 + s * 14 - 4} 90.4l0.2 1.6M${56 + s * 14} 91l0 1.6M${56 + s * 14 + 4} 90.4l-0.2 1.6" stroke="${C.ink}" stroke-width="1" stroke-linecap="round"/>`);
  } else {
    // monte de raizes, vitoria-regia como saia
    g.push(body('M10 90Q12 80 28 78L84 78Q100 80 102 90Q56 96 10 90Z', C.woodD, C.ink, 60, `<path d="M20 86Q40 80 56 84T92 84" stroke="${C.ink}" stroke-width="1.2" fill="none" opacity="0.5"/><path d="M16 82l14 6M80 82l16 6" stroke="${C.woodL}" stroke-width="1" opacity="0.4"/>`, { sw: 1.4 }));
    g.push(`<path d="M24 80Q18 74 12 78M88 80Q96 72 102 76" stroke="${C.ink}" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M24 80Q18 74 12 78M88 80Q96 72 102 76" stroke="${C.woodM}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`);
    g.push(body('M56 64L90 76Q92 84 80 86L56 88L32 86Q20 84 22 76Z', C.leafGreen, tone(C.leafGreen, 0.5), 64, `<path d="M56 74L30 80M56 74L82 82M56 74L56 87" stroke="${tone(C.leafGreen, 0.5)}" stroke-width="0.8" opacity="0.7"/>${ell(40, 78, 7, 1.6, `fill="${lite(C.leafGreen, 0.4)}" opacity="0.4"`, -8)}`, { sw: 1.3 }));
    // pernas dobradas finas
    for (const s of [-1, 1]) {
      g.push(`<path d="M${56 + s * 14} 70Q${56 + s * 34} 64 ${56 + s * 30} 84" stroke="${C.ink}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${56 + s * 14} 70Q${56 + s * 34} 64 ${56 + s * 30} 84" stroke="${skin}" stroke-width="7.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
      g.push(`<path d="M${56 + s * 30} 84L${56 + s * 38} 87M${56 + s * 30} 85L${56 + s * 36} 90" stroke="${skin}" stroke-width="2.6" stroke-linecap="round"/>`, ell(56 + s * 38, 87, 1.5, 1.5, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.6"`), ell(56 + s * 36, 90, 1.4, 1.4, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.6"`));
    }
    // veu de musgo pendente atras
    g.push(body('M36 30Q18 52 16 82L24 76L28 84L34 76L38 66L56 62L74 66L78 76L84 84L88 76L96 82Q94 52 76 30Z', mix(C.mossD, C.ink, 0.25), C.ink, 56, `<path d="M26 48Q24 64 26 76M86 48Q88 64 86 76M40 44L38 64M72 44L74 64" stroke="${C.mossL}" stroke-width="1" fill="none" opacity="0.5" stroke-dasharray="3 2.4"/>${[[28, 62], [84, 58], [30, 78], [82, 76]].map(([x, y]) => ell(x, y, 3.4, 1.4, `fill="${C.mossM}" opacity="0.8"`)).join('')}`, { sw: 1.3 }));
    // tronco vertical
    g.push(body('M56 22Q76 22 78 44Q84 64 74 82Q56 90 38 82Q28 64 34 44Q36 22 56 22Z', skin, skinD, 60, `${[[46, 70, 3], [68, 72, 3.4], [44, 54, 2.6], [70, 56, 2.6]].map(([x, y, r]) => ell(x, y, r, r * 0.9, `fill="${C.mossD}" opacity="0.55"`)).join('')}<path d="M38 52Q40 40 48 34" stroke="${C.mist}" stroke-width="1.6" fill="none" opacity="0.3" stroke-linecap="round"/>`, { sw }));
    g.push(body(ellP(56, 76, 12, 8), X.froBelly, mix(X.froBelly, C.mossD, 0.5), 60, `<path d="M48 74Q56 78 64 74" stroke="${C.ink}" stroke-width="0.7" fill="none" opacity="0.35"/>`, { sw: 1 }));
    // papo luminoso
    g.push(`${ell(56, 54, 24, 18, `fill="${X.sac}" opacity="0.12"`)}`, body(ellP(56, 54, 16.4, 14), mix(X.sac, C.mist, 0.15), mix(X.sac, C.mossD, 0.5), 60, `<path d="M44 46Q48 56 46 64M56 42L56 66M68 46Q64 56 66 64" stroke="${C.mossD}" stroke-width="0.8" fill="none" opacity="0.5"/>${ell(49, 48, 5, 2.4, `fill="#fff" opacity="0.45"`, -22)}`, { sw: 1.3, op: 0.4 }));
    // cabeca e olhos laterais
    for (const s of [-1, 1]) g.push(body(ellP(56 + s * 16, 24, 8.4, 8), skin, skinD, 56 + s * 16 + 2, '', { sw }), animeEye(56 + s * 16, 24, 5.6, 6, '#e6b83c', { slit: true }), `<path d="M${56 + s * 16 - 7} 18.4Q${56 + s * 16} 14.6 ${56 + s * 16 + 7} 18.4" stroke="${C.ink}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`);
    g.push(body('M36 28Q38 18 56 18Q74 18 76 28Q74 38 56 38Q38 38 36 28Z', skin, skinD, 62, '', { sw: 0 }), `<path d="M36 28Q38 18 56 18Q74 18 76 28" stroke="${C.ink}" stroke-width="1.5" fill="none" stroke-linejoin="round"/>`);
    g.push(`<path d="M41 36Q56 42 71 36" fill="none" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round"/>`, `<circle cx="53" cy="29" r="0.7" fill="${C.ink}"/><circle cx="59" cy="29" r="0.7" fill="${C.ink}"/>`);
    // bracinhos com braceletes de ouro
    for (const s of [-1, 1]) g.push(`<path d="M${56 + s * 18} 56Q${56 + s * 28} 62 ${56 + s * 24} 74" stroke="${C.ink}" stroke-width="6.2" fill="none" stroke-linecap="round"/><path d="M${56 + s * 18} 56Q${56 + s * 28} 62 ${56 + s * 24} 74" stroke="${skin}" stroke-width="3.8" fill="none" stroke-linecap="round"/>`, ell(56 + s * 25.4, 68, 3, 1.6, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.7"`, s * 20), `<path d="M${56 + s * 24} 74l${s * 3} 2.6M${56 + s * 24} 74l${s * 0.4} 3.4M${56 + s * 24} 74l${s * -2} 2.8" stroke="${C.ink}" stroke-width="1.2" stroke-linecap="round"/>`);
    // coroa regia: aro de ouro, juncos e perola
    g.push(reeds(56, 20, [[-46, 16, 3.6, C.mossM], [-24, 20, 3.8, C.mossL], [0, 22, 3.8, C.bladeL], [24, 20, 3.8, C.mossL], [46, 16, 3.6, C.mossM]]));
    g.push(cattail(40, 20, 12), cattail(72, 20, 12));
    g.push(body('M39 21Q56 13 73 21L71 27Q56 20 41 27Z', C.gold, mix(C.gold, C.wine, 0.4), 58, '', { sw: 1.2 }));
    for (const [x, y, h] of [[44, 20.6, 7], [50, 17.4, 8], [62, 17.4, 8], [68, 20.6, 7]]) g.push(`<path d="M${x - 2} ${y + 1}L${x} ${y - h}L${x + 2} ${y + 1}Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.9" stroke-linejoin="round"/>`);
    g.push(ell(56, 19.4, 3.4, 3.4, `fill="${X.pearl}" stroke="${C.gold}" stroke-width="1"`), ell(55, 18.4, 1, 1, `fill="${C.mist}"`));
    g.push(moss(40, 28, 5, 2.4));
  }
  return S(112, 96, `<!-- ancora: pes em (56,91) = (0.5,0.95) -->${g.join('')}`);
}

// ---- Golem Ancestral 112x128, pes em (56,122)
function ancientGolem(k) {
  const A = k === 1, R = rng(33100 + k), g = [SH(56, 122, A ? 42 : 36, 6.6, 0.4)];
  const rock = X.golemRock, rockD = C.ink, sw = 1.6;
  const lumpP = (cx, cy, rx, ry, n = 8) => lump(cx, cy, rx, ry, R, n, 0.14);
  const crack = (x, y, n = 4, o = 0.8) => { let d = `M${f1(x)} ${f1(y)}`; for (let s = 0; s < n; s++) { x += R() * 5 - 2.5; y += 3 + R() * 3; d += `L${f1(x)} ${f1(y)}`; } return `<path d="${d}" stroke="${C.ink}" stroke-width="0.9" fill="none" stroke-linejoin="round" opacity="${o}"/>`; };
  const mossP = (x, y, w) => `<path d="M${x} ${y}Q${x + w / 2} ${y - 4} ${x + w} ${y}Q${x + w * 0.5} ${y + 2.6} ${x} ${y}Z" fill="${C.mossD}" opacity="0.9"/>`;
  if (A) {
    // pernas pilares
    for (const s of [-1, 1]) g.push(body(poly([[56 + s * 4, 82], [56 + s * 24, 82], [56 + s * 25, 112], [56 + s * 29, 122], [56 + s * 2, 122], [56 + s * 3, 106]]), rock, rockD, s < 0 ? 40 : 66, crack(56 + s * 14, 90, 4) + `<path d="M${56 + s * 4} 104l${s * 21} 1" stroke="${C.ink}" stroke-width="0.8" opacity="0.5"/>` + glowPath(`M${56 + s * 14} 92L${56 + s * 14} 100M${56 + s * 11} 96L${56 + s * 17} 96`, 1), { sw }));
    // bracos grossos
    for (const s of [-1, 1]) {
      g.push(body(lumpP(56 + s * 42, 70, 11.4, 25, 9), rock, rockD, s < 0 ? 18 : 98, crack(56 + s * 42, 54, 4) + glowPath(`M${56 + s * 42} 62L${56 + s * 42} 76M${56 + s * 38} 68L${56 + s * 46} 68`, 1) + (s < 0 ? mossP(5, 52, 10) : ''), { sw }));
      g.push(body(lumpP(56 + s * 44, 100, 12.6, 11, 9), mix(rock, C.mist, 0.06), rockD, s < 0 ? 12 : 100, `<path d="M${56 + s * 38} 96l${s * 12} 2M${56 + s * 38} 102l${s * 12} 2" stroke="${C.ink}" stroke-width="0.9" opacity="0.6"/>`, { sw }));
    }
    // tronco monumental
    g.push(body(poly([[24, 38], [88, 38], [94, 62], [82, 92], [30, 92], [18, 62]]), rock, rockD, 62, crack(34, 46, 5) + crack(76, 52, 4) + `<path d="M26 74Q56 82 86 74" stroke="${C.ink}" stroke-width="1" fill="none" opacity="0.5"/><path d="M28 42L50 42M62 44L82 42" stroke="${C.mist}" stroke-width="1.4" opacity="0.2"/>${mossP(60, 40, 18)}`, { sw: 1.7 }));
    g.push(`<path d="${poly([[56, 50], [70, 66], [56, 84], [42, 66]])}" fill="${C.ink}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`, `<path d="${poly([[56, 52], [68, 66], [56, 82], [44, 66]])}" fill="${mix(X.crysD, C.ink, 0.4)}"/>`, `<path d="${poly([[56, 56], [64, 66], [56, 77], [48, 66]])}" fill="${X.crysL}"/>`, `<path d="${poly([[56, 60], [60, 66], [56, 72], [52, 66]])}" fill="${X.crysT}"/>`, ell(56, 66, 20, 20, `fill="${X.glow}" opacity="0.14"`));
    g.push(glowPath('M30 52L36 52L36 60M82 52L76 52L76 60M32 80L40 80L40 74M80 80L72 80L72 74M44 48L44 54M68 48L68 54', 1.2));
    // ombros com cristais
    for (const s of [-1, 1]) {
      g.push(body(lumpP(56 + s * 31, 40, 17, 11.6, 9), mix(rock, C.mist, 0.06), rockD, s < 0 ? 28 : 90, crack(56 + s * 30, 34, 3), { sw }));
      g.push(crystal(56 + s * 36, 38, 8, 22, s * 3, PB), crystal(56 + s * 28, 40, 9, 32, -s * 2.4, PB), crystal(56 + s * 44, 42, 6, 14, s * 3, PB));
    }
    // cabeca ogival
    g.push(body('M40 40L40 20Q40 10 56 3Q72 10 72 20L72 40Q56 44 40 40Z', mix(rock, C.mist, 0.04), rockD, 62, `<path d="M56 4L56 16" stroke="${C.ink}" stroke-width="0.8" opacity="0.5"/>${crack(48, 28, 3, 0.7)}`, { sw: 1.7 }));
    g.push(`<path d="M44 21L53 24M68 21L59 24" stroke="${C.ink}" stroke-width="1.8" stroke-linecap="round"/>`);
    for (const x of [49, 63]) g.push(ell(x, 27, 5.6, 3.6, `fill="${X.glow}" opacity="0.28"`), `<path d="M${x - 3.6} 25.6L${x + 3.6} 26.4L${x + 3} 29L${x - 3} 28.4Z" fill="${X.crysT}" stroke="${C.ink}" stroke-width="0.8" stroke-linejoin="round"/>`);
    g.push(`<path d="M48 36L64 36" stroke="${C.ink}" stroke-width="1.4"/>` + glowPath('M50 33L54 36L58 33L62 36', 0.9));
  } else {
    // pernas esguias com runas em coluna
    for (const s of [-1, 1]) g.push(body(poly([[56 + s * 5, 88], [56 + s * 17, 88], [56 + s * 18, 112], [56 + s * 22, 122], [56 + s * 3, 122], [56 + s * 4, 108]]), rock, rockD, s < 0 ? 44 : 62, crack(56 + s * 11, 94, 3) + glowPath(`M${56 + s * 11} 92L${56 + s * 11} 104M${56 + s * 8} 96L${56 + s * 14} 96M${56 + s * 8} 101L${56 + s * 14} 101`, 0.9), { sw }));
    // tronco em arco gotico com janela de nucleo
    g.push(body('M30 96L26 56Q28 32 56 16Q84 32 86 56L82 96Z', rock, rockD, 62, crack(34, 40, 5) + crack(78, 46, 4) + `<path d="M30 80Q56 88 82 80" stroke="${C.ink}" stroke-width="1" fill="none" opacity="0.5"/>${mossP(32, 52, 14)}`, { sw: 1.7 }));
    g.push(`<path d="M44 86L44 60Q44 48 56 40Q68 48 68 60L68 86Z" fill="${C.ink}" stroke="${tone(rock, 0.2)}" stroke-width="1.4" stroke-linejoin="round"/>`, ell(56, 64, 18, 22, `fill="${X.glow}" opacity="0.14"`), `<path d="${poly([[56, 52], [64, 66], [56, 80], [48, 66]])}" fill="${X.crysM}" stroke="${X.crysT}" stroke-width="0.8" stroke-linejoin="round"/>`, `<path d="${poly([[56, 58], [61, 66], [56, 74], [51, 66]])}" fill="${X.crysT}"/>`);
    g.push(glowPath('M47 84L47 62M65 84L65 62M52 46L52 50M60 46L60 50', 1));
    g.push(glowPath('M34 60L34 72L40 72M78 60L78 72L72 72M36 50L42 50M76 50L70 50', 1.1));
    // ombros: pinaculos e cristais
    for (const s of [-1, 1]) {
      g.push(body(lumpP(56 + s * 30, 38, 14, 9, 9), mix(rock, C.mist, 0.06), rockD, s < 0 ? 28 : 90, '', { sw }));
      g.push(body(poly([[56 + s * 24, 34], [56 + s * 28, 14], [56 + s * 33, 34]]), rock, rockD, s < 0 ? 24 : 86, `<path d="M${56 + s * 28} 16L${56 + s * 28} 34" stroke="${C.ink}" stroke-width="0.7" opacity="0.5"/>`, { sw: 1.4 }));
      g.push(crystal(56 + s * 38, 36, 8, 24, s * 2.6, PB), crystal(56 + s * 45, 38, 6, 14, s * 3, PB));
    }
    // bracos de blocos com punhos flutuantes
    for (const s of [-1, 1]) {
      g.push(body(lumpP(56 + s * 38, 58, 9, 11, 8), rock, rockD, s < 0 ? 18 : 94, crack(56 + s * 38, 52, 3), { sw }), body(lumpP(56 + s * 40, 78, 8, 10, 8), mix(rock, C.mist, 0.04), rockD, s < 0 ? 16 : 96, crack(56 + s * 40, 72, 3), { sw }));
      g.push(glowPath(`M${56 + s * 40} 90L${56 + s * 40} 94`, 1.2), ell(56 + s * 40, 92, 6, 2.2, `fill="${X.glow}" opacity="0.3"`));
      g.push(body(lumpP(56 + s * 41, 106, 11, 10, 9), mix(rock, C.mist, 0.06), rockD, s < 0 ? 14 : 98, `<path d="M${56 + s * 36} 102l${s * 10} 1.4M${56 + s * 36} 108l${s * 10} 1.4" stroke="${C.ink}" stroke-width="0.9" opacity="0.6"/>`, { sw }));
    }
    // cabeca encapuzada com agulha
    g.push(body('M44 34L44 20Q44 10 56 4L56 0L58 4Q68 10 68 20L68 34Q56 38 44 34Z', mix(rock, C.mist, 0.04), rockD, 60, '', { sw: 1.6 }));
    g.push(body('M47 31L47 22Q47 17 56 14Q65 17 65 22L65 31Q56 34 47 31Z', C.ink, C.ink, 60, '', { sw: 0.8 }));
    for (const x of [51.6, 60.4]) g.push(ell(x, 24.4, 3.6, 3, `fill="${X.glow}" opacity="0.3"`), `<path d="M${x - 2.6} 23.6L${x + 2.6} 24.4L${x + 2} 26.6L${x - 2} 26Z" fill="${X.crysT}" stroke="${X.crysL}" stroke-width="0.6" stroke-linejoin="round"/>`);
    g.push(glowPath('M52 29L56 31L60 29', 0.8));
  }
  return S(112, 128, `<!-- ancora: pes em (56,122) = (0.5,0.95) -->${g.join('')}`);
}

// ================================================================ ICONES 32x32
function iconCrown() {
  const g = [ell(16, 28, 11, 2.4, `fill="#000" opacity="0.3"`)], iron = C.iron;
  g.push(`<g transform="rotate(-9 16 18)">`);
  const spikes = [[5.4, 9, 6], [10.6, 3.4, 6], [16, 7.4, 6], [21.6, 1.8, 6.4], [27, 8.6, 5.6]];
  for (const [x, y, w] of spikes) g.push(shp(poly([[x - w / 2, 18], [x + (x === 21.6 ? 1.6 : -0.4), y], [x + w / 2, 18]]), iron, [x - 3, y, x + 3, 18], { lw: 1.1, hlOp: 0.4 }));
  g.push(shp('M3.6 17.4L28.6 17.4L28 26L4.2 26Z', iron, [3, 17, 29, 27], { lw: 1.3, hlOp: 0.4, extra: `<path d="M6 20L27 20" stroke="${lite(iron, 0.5)}" stroke-width="0.8" opacity="0.7"/><path d="M12 17.4L10 26M22 17.4L24 26" stroke="${C.ink}" stroke-width="0.7" opacity="0.5"/>` }));
  g.push(ell(16, 22, 2.6, 2.6, `fill="${C.wine}" stroke="${C.gold}" stroke-width="1"`), ell(15.2, 21.2, 0.8, 0.8, `fill="${C.mist}"`), ell(7.4, 22, 1, 1, `fill="${C.mist}"`), ell(25, 22, 1, 1, `fill="${C.mist}"`));
  g.push(ell(21.6, 21, 3.6, 1.4, `fill="${C.wine}" opacity="0.5"`), `</g>`);
  return g.join('');
}
function iconHorn() {
  const g = [ell(16, 28.4, 11, 2.4, `fill="#000" opacity="0.3"`)];
  const d = 'M5 26Q4 14 12 8Q16 5 21 5L24 8L21 9.6L23.6 12Q18 12 15 16Q13 20 14.4 27Z';
  g.push(shp(d, X.bone, [4, 4, 25, 28], { lw: 1.3, hlOp: 0.4, shOp: 0.55, extra: `<path d="M5 22Q10 20 14 22M5.6 17Q10 14.6 14 16.6M8 12.4Q12 10 15 11.6" stroke="${C.dirt}" stroke-width="0.9" fill="none" opacity="0.7"/><path d="M12 10Q17 6 21 5.6L21.4 8.6Q16 9 13 13Z" fill="${C.mist}" opacity="0.25"/>` }));
  g.push(`<path d="M21 5L24 8L21 9.6L23.6 12L19.6 12.4L18 9Z" fill="${mix(C.wine, C.skin, 0.45)}" stroke="${C.ink}" stroke-width="1" stroke-linejoin="round"/><path d="M20.4 7.4L22 8.4L20.6 10" stroke="${C.ink}" stroke-width="0.6" fill="none" opacity="0.5"/>`);
  g.push(shp('M3 26.6Q4 24 16 24Q28 24 29 26.6Q29 29.4 16 29.6Q3 29.4 3 26.6Z', X.ogreSkin, [3, 24, 29, 30], { lw: 1.2, hlOp: 0.3 }), `<path d="M24 11l3 4l-3.4 3M26 13l2 1.6" stroke="${C.mist}" stroke-width="0.7" fill="none" opacity="0.5" stroke-linecap="round"/>`);
  return g.join('');
}
function iconPearl() {
  const g = [ell(16, 28.4, 10, 2.2, `fill="#000" opacity="0.3"`), ell(16, 16, 15, 14, `fill="${X.pearl}" opacity="0.18"`)];
  g.push(`<path d="M4 25Q10 21 16 24Q22 21 28 25Q22 29.4 16 28.4Q10 29.4 4 25Z" fill="${C.mossD}" stroke="${tone(C.mossD, 0.6)}" stroke-width="1" stroke-linejoin="round"/>`, `<path d="M8 25l-1 -3M12 24l0 -3M20 24l0 -3M24 25l1 -3" stroke="${C.mossL}" stroke-width="1.1" stroke-linecap="round"/>`);
  g.push(shp(`M16 4.6A10 10 0 1 1 15.9 4.6Z`, X.pearl, [6, 4, 26, 25], { lw: 1.4, hlOp: 0.3, shOp: 0.6, extra: `<path d="M9 18Q16 24 24 17" stroke="${C.mossD}" stroke-width="1.2" fill="none" opacity="0.5"/><path d="M10 12Q14 8 20 9" stroke="${C.mossL}" stroke-width="1" fill="none" opacity="0.5"/>${ell(14, 12, 6, 4.6, `fill="${lite(X.pearl, 0.4)}" opacity="0.45"`, -30)}` }));
  g.push(ell(12.4, 10.4, 3.2, 2, `fill="#fff" opacity="0.85"`, -35), ell(20.6, 19.6, 1.2, 0.8, `fill="${C.mist}" opacity="0.7"`));
  return g.join('');
}
function iconCore() {
  const g = [ell(16, 28.6, 11, 2.4, `fill="#000" opacity="0.3"`), ell(16, 16, 15, 14, `fill="${X.glow}" opacity="0.14"`)];
  const d = 'M16 3L25 7L29 16L25 25L16 29L7 25L3 16L7 7Z';
  g.push(shp(d, X.golemRock, [3, 3, 29, 29], { lw: 1.4, hlOp: 0.3, shOp: 0.65, extra: `<path d="M7 7L16 12L25 7M3 16L11 16M21 16L29 16M7 25L16 20L25 25" stroke="${C.ink}" stroke-width="0.9" fill="none" opacity="0.55"/><path d="M16 3L16 12" stroke="${C.mist}" stroke-width="0.8" opacity="0.2"/>` }));
  g.push(`<path d="${poly([[16, 9], [22, 16], [16, 23], [10, 16]])}" fill="${C.ink}" stroke="${C.ink}" stroke-width="1.4" stroke-linejoin="round"/>`, `<path d="${poly([[16, 10.6], [20.6, 16], [16, 21.4], [11.4, 16]])}" fill="${mix(X.crysD, C.ink, 0.35)}"/>`, glowPath('M16 11.4L16 20.4M13 14.6L19 14.6M13.6 18L16 16L18.4 18', 1.1));
  g.push(`<path d="M24 20l0.7 2l2 0.7l-2 0.7l-0.7 2l-0.7 -2l-2 -0.7l2 -0.7z" fill="${X.crysT}" opacity="0.9"/>`, `<path d="M5 20l1 -1l1 1.6" stroke="${C.mossD}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`);
  return g.join('');
}
const ICON_FN = { goblin_crown: iconCrown, ogre_horn: iconHorn, queen_pearl: iconPearl, ancient_core: iconCore };
function icon(kind, k) {
  const gl = ICON_FN[kind]();
  if (k === 1) return S(32, 32, `<!-- icone 32x32, sem moldura -->${gl}`);
  return S(32, 32, `<!-- icone 32x32, medalhao escuro -->` + `<circle cx="16" cy="16" r="15.4" fill="${C.ink}"/><circle cx="16" cy="16" r="14.2" fill="${mix(C.plum, C.ink, 0.25)}"/><path d="M16 2.6A13.4 13.4 0 0 0 4.4 9" fill="none" stroke="${lite(C.plum, 0.4)}" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>` +
    `<g transform="translate(16 16.4) scale(0.76) translate(-16 -16)">${gl}</g><circle cx="16" cy="16" r="15" fill="none" stroke="${C.gold}" stroke-width="0.8" opacity="0.85"/>`);
}

// ================================================================ registro de assets, cenas de escala e folhas
const css = [], classOf = new Map();
let cn = 0;
function regUri(key, uri) { if (!classOf.has(key)) { const c = `a${++cn}`; classOf.set(key, c); css.push(`.${c}{background-image:url(${uri})}`); } return classOf.get(key); }
const regSvg = (svg) => regUri(svg, `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
const regPng = (p) => regUri(p, `data:image/png;base64,${readFileSync(p).toString('base64')}`);
const scaleSvg = (svg, k) => svg.replace(/width="(\d+)" height="(\d+)"/, (m, w, h) => `width="${w * k}" height="${h * k}"`);
const PLAYER = join(APP, 'personagem', 'player_s.png'), GOBLIN = join(APP, 'inimigos', 'goblin_scout.png');

// Linha de escala: jogador (64x96, pes em y=92) e goblin (64x64, pes em y=60) aprovados ao lado do chefe, sobre piso liso do bioma.
function lineup(boss, bg, scale, sizeW, sizeH, fy) {
  const W = 64 + 8 + 64 + 12 + sizeW + 8, H = sizeH + 14, gy = fy + 8;
  const put = (cls, x, y, w, h) => `<div class="${cls}" style="left:${x * scale}px;top:${y * scale}px;width:${w * scale}px;height:${h * scale}px"></div>`;
  return `<div class="comp" style="width:${W * scale}px;height:${H * scale}px;background:${bg}"><div style="position:absolute;left:0;top:${(gy) * scale}px;width:100%;height:${(H - gy) * scale}px;background:rgba(20,18,28,0.35)"></div>` +
    put(regPng(PLAYER), 4, gy - 92, 64, 96) + put(regPng(GOBLIN), 72, gy - 60, 64, 64) + put(regSvg(boss), 148, gy - fy, sizeW, sizeH) + `</div>`;
}
const BOSSES = [
  { name: 'goblin_king', fn: goblinKing, w: 96, h: 96, k: 4, bg: '#34503f', rotulo: 'Rei Goblin (Floresta Sombria)' },
  { name: 'plateau_ogre', fn: plateauOgre, w: 112, h: 112, k: 3, bg: '#59586a', rotulo: 'Ogro do Planalto' },
  { name: 'bog_queen', fn: bogQueen, w: 112, h: 96, k: 3, bg: '#2f3a2c', rotulo: 'Rainha do Brejo' },
  { name: 'ancient_golem', fn: ancientGolem, w: 112, h: 128, k: 3, bg: '#2a2640', rotulo: 'Golem Ancestral (Cavernas)' },
];
const ICONS = ['goblin_crown', 'ogre_horn', 'queen_pearl', 'ancient_core'];
const THEMES = [
  {
    id: 'chefes', title: 'A. Chefes de bioma (sprites de frente, 3/4)', note: 'Pés em (0.5, 0.95) do quadro: Rei Goblin 96x96 (pés (48,91)), Ogro do Planalto 112x112 (pés (56,106)), Rainha do Brejo 112x96 (pés (56,91)), Golem Ancestral 112x128 (pés (56,122)). Contorno tinta da noite 1,3 a 1,7 px, cel-shading 2 tons (luz alto-esquerda), olhos grandes de anime com 1 ponto de brilho, sombra elíptica sob os pés. Cenas: jogador (64x96) e goblin batedor (64x64) aprovados só como régua de escala, mesma escala 1:1 entre eles e o chefe.',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'brutos e pesados: goblin gordo com coroa torta e clava erguida no ombro, ogro corcunda arrastando porrete de pedra, sapo largo e agachado de papo dourado, golem-bloco monumental com cristais nos ombros' : 'góticos e esguios: goblin magro de capa longa com gola alta, coroa de espinhos e clava plantada no chão; ogro ereto de couraça de laje com tapa-olho e coluna de pedra; rainha sentada em raízes com véu de musgo, coroa de ouro e pérola; golem em arco gótico com janela de núcleo e punhos flutuantes',
      items: BOSSES.map((b) => ({ name: b.name, svg: b.fn(o), w: b.w, h: b.h, k: b.k })),
      scene: () => BOSSES.map((b) => `<div class="cap2">${b.rotulo}, 1x e 2x com jogador e goblin batedor (aprovados) para escala</div><div class="row" style="align-items:flex-start">${[1, 2].map((s) => lineup(b.fn(o), b.bg, s, b.w, b.h, Math.round(b.h * 0.95))).join('')}</div>`).join(''),
    })),
  },
  {
    id: 'icones', title: 'B. Ícones de item raro (32x32, PNG 64x64)', note: 'Coroa de ferro torta, chifre quebrado, pérola verde-musgo, núcleo de pedra com runa azul. Opção 1 sem moldura (como os ícones de item aprovados, contorno fino e faces claras); opção 2 com medalhão escuro e aro de ouro (leitura melhor em UI clara/colorida). Âncora (0.5, 0.5). Mostrados em 1x, 2x e 4x.',
    opts: [1, 2].map((o) => ({
      o, desc: o === 1 ? 'sem moldura, silhueta recortada com contorno fino' : 'medalhão escuro com aro de ouro (mesmo desenho, reduzido a 76% dentro do aro)',
      items: ICONS.map((n) => ({ name: `icon_${n}`, svg: icon(n, o), w: 32, h: 32, k: 5, dark: true })),
      scene: () => {
        const cell = (n, k, bg) => `<div style="background:${bg};width:${32 * k + 8}px;height:${32 * k + 8}px;display:flex;align-items:center;justify-content:center;border:1px solid #14121c">${scaleSvg(icon(n, o), k)}</div>`;
        return [['#1a1722', 1], ['#1a1722', 2], ['#2f4a3a', 2], ['#3d4a6b', 2], ['#c4d0e4', 2], ['#1a1722', 4]].map(([bg, k]) => `<div class="row">${ICONS.map((n) => cell(n, k, bg)).join('')}<div class="cap2">${k}x sobre ${bg}</div></div>`).join('');
      },
    })),
  },
];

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
  const PAL = [['ink', C.ink], ['ameixa', C.plum], ['ardósia', C.slate], ['musgo esc.', C.mossD], ['musgo méd.', C.mossM], ['musgo claro', C.mossL], ['pedra', C.stone], ['vinho', C.wine], ['ouro', C.gold], ['névoa', C.mist], ['pele', C.skin],
    ['madeira #7a5c40/#5a4632/#3a2c22', C.woodL], ['ferro #4a4e5e', C.iron], ['folha #46705a', C.leafGreen], [`pele goblin ${X.gobSkinA}/${X.gobSkinB}`, X.gobSkinA], [`pele ogro ${X.ogreSkin}`, X.ogreSkin], [`osso/chifre ${X.bone}`, X.bone],
    [`sapo ${X.froG}`, X.froG], [`papo ${X.sac}`, X.sac], [`pérola ${X.pearl}`, X.pearl], [`rocha golem ${X.golemRock}`, X.golemRock], [`runa azul ${X.crysL}/${X.crysM}/${X.crysD}`, X.crysM]];
  const pal = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;
  const sub = 'Rótulo N.M = opção N, item M. PNGs em 2x (SVG ao lado). Chefes e ícones são esboços para escolha: nada aqui foi aprovado nem registrado em data/assets.json. Luz alto-esquerda, cel-shading 2 tons, contorno tinta da noite. Vetor reduzido, não pixel art desenhada à mão. Cores fora da paleta base: ver lista (derivadas por mistura).';
  const styleCss = `${css.join('')}body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:1260px}h2{color:#14121c;margin:0 0 4px}h3{font:bold 14px sans-serif;color:#fff;margin:16px 0 6px;background:#14121c;padding:3px 8px}h4{font:bold 12px sans-serif;margin:10px 0 4px;color:#14121c}
  .sub,.note{font:12px sans-serif;color:#14121c;margin-bottom:6px}.row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:8px}.it{border:2px solid #14121c;padding:6px 6px 4px;background:#6d727d}.cap{font:11px sans-serif;color:#fff;background:#14121c;margin:-6px -6px 4px;padding:1px 5px}.cap2{font:bold 11px sans-serif;color:#14121c;margin:6px 0 2px}
  .slot{background:#6d727d;display:inline-block}.slot.dk{background:#1a1722}.comp{position:relative;overflow:hidden}.comp div{position:absolute;background-size:100% 100%;background-repeat:no-repeat}
  .pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1300, height: 900 } });
  await page.setContent(`<html><head><style>${styleCss}</style></head><body><div class="sheet" id="sheet"><h2>Fase 12, chefes: esboços, 2 opções por tema</h2><div class="sub">${sub}</div>${pal}${full.join('')}</div></body></html>`);
  for (const T of THEMES) await page.locator(`#sec_${T.id}`).screenshot({ path: join(OUT, T.id, 'folha.png') });
  await page.setContent(`<html><head><style>${styleCss}</style></head><body><div class="sheet" id="sheet"><h2>Fase 12, chefes: folha geral, opções numeradas</h2><div class="sub">${sub} Cenas de escala estão nas folhas por tema (pasta de cada tema).</div>${pal}${overview.join('')}</div></body></html>`);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'folha.png') });
  await browser.close();
  console.log('ok', join(OUT, 'folha.png'));
}
await main();
