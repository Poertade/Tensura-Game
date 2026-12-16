// Esbocos da Fase 13 (forja e equipamentos): icones de item 32x32 (PNG 64x64, 2x). 2 opcoes por tema.
// Uso: node tools/sketch_sheet/equipamentos.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/vila/equipamentos/{folha.png, <tema>/folha.png, <tema>/opcao_N/icon_<id>.svg e .png (64x64)}.
// NAO toca em assets/approved, data/ nem package.json. Sem texto na arte. Vetor reduzido (nao e pixel art desenhada a mao).
// Opcao 1 = silhueta limpa por tipo, recolorida por tier. Opcao 2 = ornamentada (gravuras, filigranas, gemas que mudam por tier).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'vila', 'equipamentos');
const APP = join(ROOT, 'assets', 'approved', 'vila', 'icones');

// Paleta base (docs/design/arte.md)
const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossM: '#3f5e42', mossL: '#5f7f4b', bladeL: '#7a9a5a',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
  woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22', iron: '#4a4e5e',
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const tone = (c, t = 0.7) => mix(c, C.ink, t);

// Tiers: c = cor base (do pedido), lv = nivel (0..7), gem = gema da opcao 2, eng = cor de gravura/filigrana da opcao 2
const TIERS = {
  wood: { id: 'wood', nome: 'madeira', c: '#8a6a3a', lv: 0, gem: '#c9a24b', eng: '#4a3620', wood: true },
  stone: { id: 'stone', nome: 'pedra', c: '#8a8a92', lv: 0, gem: '#c9a24b', eng: '#3a3a44' },
  low: { id: 'low', nome: 'Low Magisteel', c: '#6a7a8a', lv: 1, gem: '#8aa4c0', eng: '#2c3844' },
  high: { id: 'high', nome: 'High Magisteel', c: '#7a90a8', lv: 2, gem: '#9ccaf0', eng: '#2c4462' },
  mithril: { id: 'mithril', nome: 'Mithril', c: '#c8d4e0', lv: 3, gem: '#5a9ae6', eng: '#5a7aa0' },
  orichalcum: { id: 'orichalcum', nome: 'Orichalcum', c: '#d4a63a', lv: 4, gem: '#d03a30', eng: '#7a4210' },
  pure: { id: 'pure', nome: 'Pure Magisteel', c: '#9ab0e8', lv: 5, gem: '#f2f6ff', eng: '#f4f8ff' },
  adamantite: { id: 'adamantite', nome: 'Adamantite', c: '#6a3f9a', lv: 6, gem: '#d878ff', eng: '#dcc8ff' },
  hihi: { id: 'hihi', nome: 'Hihi\'irokane', c: '#f0cf6a', lv: 7, gem: '#ff8fae', eng: '#b8506a' },
};
const TK = ['low', 'high', 'mithril', 'orichalcum', 'pure', 'adamantite', 'hihi'];
const WOODH = '#8a6a3a';
const GLOW = { pure: '#bcd0ff', adamantite: '#b070ff', hihi: '#ffe08a' };

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const ell = (cx, cy, rx, ry, a, rot = 0) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${rot ? `transform="rotate(${f1(rot)} ${f1(cx)} ${f1(cy)})"` : ''} ${a}/>`;
const poly = (pts) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
const S = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block">${inner}</svg>`;
const st = (d, col, w, op = 1, extra = '') => `<path d="${d}" stroke="${col}" stroke-width="${w}" opacity="${op}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const fl = (d, col, line = C.ink, lw = 0.8, op = 1) => `<path d="${d}" fill="${col}" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round" opacity="${op}"/>`;

// Forma com cel-shading como nos icones aprovados (luz alto-esquerda; faixa de sombra a direita; realce a esquerda)
function shp(d, fill, bb, o = {}) {
  const id = nid('k'), [x0, y0, x1, y1] = bb, w = x1 - x0, line = o.line ?? tone(fill), lw = o.lw ?? 0.9;
  return `<path d="${d}" fill="${fill}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">` +
    `<path d="M${f1(x0 + w * 0.6)} ${y0 - 2}L${x1 + 2} ${y0 - 2}L${x1 + 2} ${y1 + 2}L${f1(x0 + w * 0.42)} ${y1 + 2}Z" fill="${o.sh ?? dark(fill)}" opacity="${o.shOp ?? 0.6}"/>` +
    `<path d="M${x0 - 2} ${y0 - 2}L${f1(x0 + w * 0.3)} ${y0 - 2}L${f1(x0 + w * 0.14)} ${y1 + 2}L${x0 - 2} ${y1 + 2}Z" fill="${lite(fill, 0.5)}" opacity="${o.hlOp ?? 0.28}"/>${o.extra ?? ''}</g>` +
    (lw > 0 ? `<path d="${d}" fill="none" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>` : '');
}
// Metal do tier: brilho do realce cresce com o tier
const ln = (t) => mix(t.c, C.ink, 0.78);
const shd = (t) => mix(t.c, '#1a1030', t.lv === 6 ? 0.5 : 0.42);
const hlOf = (t) => 0.16 + t.lv * 0.05;
const M = (d, t, bb, o = {}) => shp(d, o.fill ?? t.c, bb, { line: o.line ?? ln(t), lw: o.lw ?? 0.9, sh: o.sh ?? shd(t), shOp: o.shOp ?? 0.6, hlOp: o.hlOp ?? hlOf(t), extra: o.extra });
const gem = (x, y, r, col) => `<path d="${poly([[x, y - r], [x + r * 0.85, y], [x, y + r * 1.1], [x - r * 0.85, y]])}" fill="${col}" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/><path d="${poly([[x, y - r], [x + r * 0.85, y], [x, y]])}" fill="${lite(col, 0.55)}" opacity="0.7"/>${ell(x - r * 0.28, y - r * 0.35, 0.3, 0.3, 'fill="#fff"')}`;
const rivet = (x, y, t) => ell(x, y, 0.55, 0.55, `fill="${lite(t.c, 0.55)}" stroke="${ln(t)}" stroke-width="0.35"`);
const spark = (x, y, r, col = '#fff', op = 0.95) => `<path d="M${x} ${f1(y - r)}Q${x} ${y} ${f1(x + r)} ${y}Q${x} ${y} ${x} ${f1(y + r)}Q${x} ${y} ${f1(x - r)} ${y}Q${x} ${y} ${x} ${f1(y - r)}Z" fill="${col}" opacity="${op}"/>`;
// brilhos: opcao 1 so nos tiers altos; opcao 2 desde o orichalcum
function sparks(t, o, pts) {
  const n = o === 1 ? (t.lv >= 7 ? 2 : t.lv >= 5 ? 1 : 0) : (t.lv >= 7 ? 3 : t.lv >= 6 ? 2 : t.lv >= 4 ? 1 : 0);
  return pts.slice(0, n).map(([x, y, r]) => spark(x, y, r, t.lv === 7 ? '#fff6d0' : t.lv === 6 ? '#e8d4ff' : '#fff')).join('');
}
function halo(t, o) {
  const col = GLOW[t.id] ?? t.c, a = o === 1 ? (t.lv === 7 ? 0.5 : 0) : (t.lv === 7 ? 0.55 : t.lv === 6 ? 0.4 : t.lv === 5 ? 0.3 : 0);
  if (!a) return '';
  const id = nid('h');
  return `<defs><radialGradient id="${id}"><stop offset="0.35" stop-color="${col}" stop-opacity="${a}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs><circle cx="16" cy="16" r="15.6" fill="url(#${id})"/>`;
}
// linha de brilho de gume (tiers altos)
const edge = (d, t, w = 0.7) => st(d, t.lv === 6 ? '#e8d4ff' : t.lv === 7 ? '#fff6d0' : lite(t.c, 0.7), w, Math.min(0.95, 0.5 + t.lv * 0.07));
const rot = (a, inner) => `<g transform="rotate(${a} 16 16)">${inner}</g>`;
const handleCol = (t) => (t.wood ? '#6a4e2c' : WOODH);

// ============================================================ A) LINGOTES
function ingot(t, o) {
  const g = [halo(t, o)];
  const top = [[10, 7.4], [25, 7.4], [29.4, 14.6], [4.6, 14.6]], front = [[4.6, 14.6], [29.4, 14.6], [27.2, 25], [6.8, 25]];
  g.push(M(poly(front), t, [4, 14, 30, 26], { extra: `<path d="M5 17L27.6 17" stroke="${lite(t.c, 0.6)}" stroke-width="0.8" opacity="0.55"/>` }));
  // topo mais claro, com cavidade rasa
  g.push(M(poly(top), t, [4, 7, 30, 15], { fill: lite(t.c, 0.3), sh: t.c, shOp: 0.45, hlOp: 0.2 }));
  g.push(fl(poly([[11.6, 9.2], [23.4, 9.2], [26.2, 13], [8.8, 13]]), mix(t.c, C.plum, 0.28), tone(t.c, 0.6), 0.6, 0.95));
  g.push(st('M12 9.8L23 9.8', lite(t.c, 0.6), 0.7, 0.7));
  if (o === 2) {
    // marca estampada + chanfros
    const e = t.eng;
    g.push(fl(poly([[16, 17.6], [19.4, 20], [16, 22.6], [12.6, 20]]), 'none', e, 0.8, 1));
    g.push(st('M16 18.8L16 21.6M14.2 20.1L17.8 20.1', e, 0.6, 0.9));
    g.push(st('M7.4 22.8L9.4 22.8M22.6 22.8L24.6 22.8', e, 0.7, 0.8));
    if (t.lv >= 3) g.push(st('M9.8 17.8L11.6 17.8M20.4 17.8L22.2 17.8', e, 0.6, 0.8));
    if (t.lv >= 4) g.push(gem(16, 11, 1.1, t.gem));
    if (t.lv >= 5) g.push(st('M6.4 23.4L27.6 23.4', GLOW[t.id] ?? lite(t.c, 0.7), 0.5, 0.7));
    if (t.lv <= 2) g.push(rivet(6.6, 16.4, t), rivet(27.4, 16.4, t));
  }
  g.push(edge('M5.6 15.6L28.4 15.6', t));
  g.push(sparks(t, o, [[26, 8, 2.6], [6.6, 10, 2], [22, 19, 1.8]]));
  return g.join('');
}

// ============================================================ B) MACHADOS
function axe(t, o) {
  const g = [halo(t, o)], inn = [], W = handleCol(t), wood = !!t.wood;
  inn.push(shp('M14.6 29 L14.9 5 L17.1 5 L17.4 29 Q16 30.8 14.6 29Z', W, [14, 4, 18, 31], { extra: `<path d="M15.7 9L15.9 27" stroke="${C.ink}" stroke-width="0.5" opacity="0.35"/>` }));
  if (o === 1) inn.push(st('M14.7 22.4H17.3M14.7 25H17.3', C.wine, 1.1, 0.9));
  else inn.push(st('M14.7 21.6H17.3M14.7 23.2H17.3M14.7 26H17.3', wood ? '#c8b080' : C.gold, 0.9, 1), fl('M14.6 28.2L17.4 28.2L17.2 30L16 30.8L14.8 30Z', wood ? '#4a3620' : C.gold, C.ink, 0.7));
  // lamina + colar + espigao gotico
  const spike = o === 1 ? 'M18.2 6.2L23.2 5.4L18.2 10.4Z' : 'M18.2 5.6Q22 5.6 24.6 3.8Q23.4 7.4 18.2 11Z';
  inn.push(M(spike, t, [18, 3, 25, 11], { lw: 0.8 }));
  inn.push(M('M15.6 4.4 Q11 4.2 5.6 2 Q1.8 10.6 5.8 19.4 Q10.8 17.6 15.6 16.6Z', t, [3, 2, 16, 20], { extra: o === 2 ? st('M7.6 7Q5.6 11.4 7.4 15.4', t.eng, 0.7, 0.9) + (t.lv >= 4 ? st('M9.6 8.4Q12.6 8.4 12.8 11.2Q12.2 13.8 9.6 13.4', t.eng, 0.6, 0.9) : '') + (t.lv >= 5 ? st('M8.6 5.4Q6.6 9 7.4 13.6', GLOW[t.id] ?? t.eng, 0.8, 0.5) : '') : '' }));
  inn.push(edge('M5.8 3.6Q3.4 10.6 6.4 18', t));
  inn.push(M('M14 4.4H18.4V19.4H14Z', t, [14, 4, 19, 20], { fill: mix(t.c, C.ink, 0.18), lw: 0.9 }));
  if (wood) inn.push(st('M14.2 7L18.2 8.6M14.2 9.6L18.2 11.2M14.2 14L18.2 15.6M14.2 16.6L18.2 18.2', '#d8c090', 0.9, 0.95));
  if (o === 2) {
    if (t.lv >= 3) inn.push(gem(16.2, 11.6, 1.6, t.gem));
    else if (!wood) inn.push(rivet(16.2, 7.4, t), rivet(16.2, 15.8, t));
    if (wood) inn.push(st('M16.2 10Q18 12.6 16.2 14.6', '#d8c090', 0.9, 0.9));
  }
  g.push(rot(40, inn.join('')));
  g.push(sparks(t, o, [[27, 7, 2.8], [5, 23, 2], [28, 24, 1.8]]));
  return g.join('');
}

// ============================================================ C) PICARETAS
function pickaxe(t, o) {
  const g = [halo(t, o)], inn = [], W = handleCol(t), wood = !!t.wood;
  inn.push(shp('M14.6 29 L14.9 9 L17.1 9 L17.4 29 Q16 30.8 14.6 29Z', W, [14, 8, 18, 31], { extra: `<path d="M15.7 11L15.9 27" stroke="${C.ink}" stroke-width="0.5" opacity="0.35"/>` }));
  if (o === 1) inn.push(st('M14.7 23.4H17.3M14.7 26H17.3', C.wine, 1.1, 0.9));
  else inn.push(st('M14.7 22.6H17.3M14.7 24.2H17.3M14.7 27H17.3', wood ? '#c8b080' : C.gold, 0.9, 1), fl('M14.6 29L17.4 29L17.2 30.4L16 31L14.8 30.4Z', wood ? '#4a3620' : C.gold, C.ink, 0.7));
  const arc = o === 1 ? 'M4.4 13Q16 -1 27.6 13L25 13.6Q16 5.4 7 13.6Z' : 'M4 14.6Q5 12.4 6.4 12Q16 -1.4 25.6 12Q27 12.4 28 14.6Q26.4 13.8 24.8 13.8Q16 5.2 7.2 13.8Q5.6 13.8 4 14.6Z';
  inn.push(M(arc, t, [3, 3, 29, 15], { lw: 0.9, extra: o === 2 ? st('M7.6 11.4Q16 2.4 24.4 11.4', t.eng, 0.7, 0.85) + (t.lv >= 4 ? st('M9 12.4Q12 9.4 14.4 8.6M23 12.4Q20 9.4 17.6 8.6', t.eng, 0.55, 0.9) : '') + (t.lv >= 5 ? st('M5.6 12.6Q16 1.4 26.4 12.6', GLOW[t.id] ?? t.eng, 0.7, 0.45) : '') : '' }));
  inn.push(edge('M6 12.2Q16 1.2 26 12.2', t, 0.6));
  inn.push(M('M13 6.4H19V12.4H13Z', t, [13, 6, 19, 13], { fill: mix(t.c, C.ink, 0.18), lw: 0.9 }));
  if (wood) inn.push(st('M13.2 8.4L18.8 8.4M13.2 10.4L18.8 10.4', '#d8c090', 0.9, 0.95));
  if (o === 2) {
    if (t.lv >= 3) inn.push(gem(16, 9.2, 1.5, t.gem));
    else if (!wood) inn.push(rivet(14.4, 9.4, t), rivet(17.6, 9.4, t));
  }
  g.push(rot(40, inn.join('')));
  g.push(sparks(t, o, [[27, 5, 2.8], [4, 22, 2], [26, 27, 1.8]]));
  return g.join('');
}

// ============================================================ D) KATANAS E CLAVAS
function katana(t, o) {
  const g = [halo(t, o)], inn = [];
  // cabo envolto, depois guarda e lamina
  inn.push(shp('M14.6 25 L14.4 32.6 Q16 34 17.6 32.6 L17.4 25Z', '#4a2438', [14, 25, 18, 34], { lw: 0.9, shOp: 0.55, hlOp: 0.25, extra: `<path d="M14 27L18 29M14 29.6L18 31.6M18 27L14 29M18 29.6L14 31.6" stroke="${lite('#4a2438', 0.45)}" stroke-width="0.6" opacity="0.8"/>` }));
  inn.push(fl('M14.2 32.2L17.8 32.2L17.6 34L16 34.8L14.4 34L14.2 32.2Z', o === 1 ? mix(t.c, C.ink, 0.5) : C.gold, C.ink, 0.8));
  inn.push(M('M14.3 24.6 L14.4 10.6 Q14.8 4.2 19 -1.4 Q17.8 4.6 17.8 10.6 L17.7 24.6Z', t, [14, -2, 19, 25], { lw: 0.8, hlOp: hlOf(t) + 0.06, extra: st('M14.9 23L15 11Q15.4 6 17.4 2', lite(t.c, 0.65), 0.55, 0.65) + (o === 2 ? st('M16.6 23Q17.4 20.8 16.8 18.4Q16.2 15.8 17.2 13.2', t.eng, 0.5, 0.85) + (t.lv >= 5 ? st('M16.4 22Q17.2 19 16.6 15', GLOW[t.id] ?? t.eng, 0.9, 0.5) : '') : '') }));
  // hamon
  inn.push(st('M17.4 23.4Q16.4 20 17.4 16.8Q16.6 13.4 17.5 10.6', lite(t.c, 0.8), 0.5, 0.75));
  const tsubaFill = o === 1 ? mix(t.c, C.ink, 0.55) : mix(C.gold, C.ink, 0.45);
  if (o === 1) inn.push(fl('M11.2 24.8Q11.2 23.4 16 23.4Q20.8 23.4 20.8 24.8Q20.8 26.4 16 26.4Q11.2 26.4 11.2 24.8Z', tsubaFill, C.ink, 0.9), st('M12.4 24.2Q16 23.4 19.6 24.2', lite(tsubaFill, 0.5), 0.5, 0.8));
  else {
    inn.push(fl('M10.4 24.8Q10.4 23.2 13 23Q14 22.6 16 22.8Q18 22.6 19 23Q21.6 23.2 21.6 24.8Q21.6 26.4 19 26.6Q18 27 16 26.8Q14 27 13 26.6Q10.4 26.4 10.4 24.8Z', tsubaFill, C.gold, 0.9));
    inn.push(ell(12.2, 24.8, 0.8, 0.8, `fill="${C.ink}"`), ell(19.8, 24.8, 0.8, 0.8, `fill="${C.ink}"`));
    inn.push(fl('M14.2 22.6L17.8 22.6L17.6 23.8L14.4 23.8Z', C.gold, C.ink, 0.6));
    if (t.lv >= 3) inn.push(gem(16, 25.4, 1.05, t.gem));
    if (t.lv >= 6) inn.push(ell(16, 25, 8.6, 3, `fill="none" stroke="${GLOW[t.id]}" stroke-width="0.4" opacity="0.5"`));
  }
  g.push(rot(45, inn.join('')));
  g.push(sparks(t, o, [[5, 8, 2.8], [27, 24, 2], [9, 26, 1.8]]));
  return g.join('');
}
function gobClub(t, o) {
  const g = [], inn = [];
  const d = 'M14.2 32 L17.8 32 L18.4 21 Q23.6 16 22.6 8 Q21 1.4 16 1.2 Q11 1.4 9.4 8 Q8.4 16 13.6 21Z';
  inn.push(shp(d, C.woodL, [9, 1, 23, 33], { lw: 1, hlOp: 0.3, extra: `<path d="M12 8Q11.6 14 14.4 19M17 4Q18.6 10 17.6 16" stroke="${C.ink}" stroke-width="0.6" fill="none" opacity="0.4"/>` + (o === 2 ? `<path d="M11.4 11Q16 9 20.6 11M12 16Q16 14.4 20 16" stroke="${C.wine}" stroke-width="1.1" fill="none" opacity="0.75"/>` : '') }));
  inn.push(st('M14.3 23.4L17.9 24.4M14.2 25.6L17.8 26.6M14.2 27.8L17.8 28.8M14.3 30L17.7 30.8', '#c8b080', 1, 0.95));
  const nail = (x, y, a, s = 1) => `<g transform="rotate(${a} ${x} ${y})"><path d="M${x - 1.1 * s} ${y}L${x} ${y - 3.6 * s}L${x + 1.1 * s} ${y}Z" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/>${ell(x, y, 1.3 * s, 0.7 * s, `fill="${mix(C.iron, C.mist, 0.3)}" stroke="${C.ink}" stroke-width="0.5"`)}</g>`;
  const list = o === 1 ? [[11.4, 8, -62], [20.6, 7.6, 62], [16, 4.4, 0], [13.6, 14.4, -74], [19.4, 14, 76]] : [[11.2, 7, -62], [20.8, 6.8, 62], [16, 3.4, 0], [10.6, 12.6, -76], [21.6, 12, 76], [13.4, 17.6, -86], [19.6, 17.4, 86], [16, 9.6, 8, 0.8]];
  list.forEach(([x, y, a, s]) => inn.push(nail(x, y, a, s ?? 1)));
  if (o === 2) {
    inn.push(`<path d="M18 21.6Q21.4 23 20.6 27M18.2 21.8Q22.6 22.4 22.4 26" stroke="${C.wine}" stroke-width="1" fill="none" stroke-linecap="round"/>`);
    inn.push(fl('M12.6 20.8L11.2 24.4L13.6 23.4Z', C.skin, C.ink, 0.6), ell(12, 26, 0.9, 0.9, `fill="${C.skin}" stroke="${C.ink}" stroke-width="0.5"`));
  }
  g.push(rot(40, inn.join('')));
  return g.join('');
}
function kanabo(t, o) {
  const g = [], inn = [], ir = '#5a5f72';
  const d = 'M14.4 32.4 L17.6 32.4 L18.6 22 L21.8 16 L22.6 5.6 L19.6 1 L12.4 1 L9.4 5.6 L10.2 16 L13.4 22Z';
  inn.push(shp(d, ir, [9, 1, 23, 33], { lw: 1, hlOp: 0.3, shOp: 0.62, extra: o === 2 ? `<path d="M9.6 2.4L22.4 2.4M10 12.2L22 12.2M13.2 21.6L18.8 21.6" stroke="${C.gold}" stroke-width="1.2" opacity="0.95"/>` : '' }));
  // cravos (cones com ponta clara)
  const stud = (x, y, r) => `<path d="M${f1(x - r)} ${y}L${x} ${f1(y - r * 1.9)}L${f1(x + r)} ${y}Z" fill="${lite(ir, 0.5)}" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/>${ell(x, y, r, r * 0.55, `fill="${mix(ir, C.ink, 0.2)}" stroke="${C.ink}" stroke-width="0.5"`)}`;
  const rows = o === 1 ? [[13.4, 5.4], [18.6, 5.4], [11.8, 11], [16, 9.6], [20.2, 11], [12.6, 16.6], [19.4, 16.6]] : [[13, 4.8], [19, 4.8], [11.6, 9.6], [16, 8.4], [20.4, 9.6], [12.4, 14.6], [16, 13.6], [19.6, 14.6]];
  rows.forEach(([x, y]) => inn.push(stud(x, y, 1.5)));
  // pontas laterais na silhueta
  inn.push(fl('M9.8 7.4L5.4 6L9.8 11.4Z', lite(ir, 0.5), C.ink, 0.7), fl('M22.2 7.4L26.6 6L22.2 11.4Z', lite(ir, 0.5), C.ink, 0.7));
  if (o === 2) inn.push(fl('M10.4 15.6L6.6 15.6L10.8 19.6Z', lite(ir, 0.5), C.ink, 0.7), fl('M21.6 15.6L25.4 15.6L21.2 19.6Z', lite(ir, 0.5), C.ink, 0.7), gem(16, 20.2, 1.3, '#d03a30'), st('M14.4 22.6Q16 21.6 17.6 22.6', C.gold, 0.8, 1));
  inn.push(`<path d="M14.6 23.6L17.6 24.4M14.5 26L17.5 26.8M14.4 28.4L17.5 29.2M14.4 30.8L17.5 31.6" stroke="${o === 1 ? '#6a4a38' : C.wine}" stroke-width="1.2" stroke-linecap="round"/>`);
  g.push(rot(40, inn.join('')));
  return g.join('');
}

// ============================================================ E) ARMADURAS
function armor(t, o) {
  const g = [halo(t, o)];
  const body = 'M12 3.6 L8.2 5.2 L7.6 12.6 Q8.4 17.8 8.2 21.4 L6.2 28 Q16 30.6 25.8 28 L23.8 21.4 Q23.6 17.8 24.4 12.6 L23.8 5.2 L20 3.6 Q16 9 12 3.6Z';
  const x = [];
  x.push(st('M16 7.6L16 27.4', ln(t), 0.8, 0.6), st('M9.2 15Q16 20.6 22.8 15', ln(t), 0.8, 0.6), st('M7.8 23.2Q16 26.4 24.2 23.2', ln(t), 0.8, 0.6), st('M12.6 24.6L12.2 28.4M19.4 24.6L19.8 28.4', ln(t), 0.7, 0.55));
  x.push(st('M10 8.6Q10.6 13 9.6 16M22 8.6Q21.4 13 22.4 16', lite(t.c, 0.55), 0.7, 0.5));
  if (o === 2) {
    const e = t.eng;
    x.push(st('M9.4 24.4Q16 27.4 22.6 24.4', e, 0.5, 0.8));
    // cruz gotica no peito
    x.push(fl(poly([[16, 9.4], [17.1, 11.6], [19.6, 12.2], [17.1, 12.8], [16, 15.4], [14.9, 12.8], [12.4, 12.2], [14.9, 11.6]]), t.lv >= 3 ? lite(t.c, 0.1) : 'none', e, 0.7, 1));
    if (t.lv >= 3) x.push(gem(16, 12.2, 1.2, t.gem));
    x.push(st('M8.6 19.4Q10.4 20 11.4 22M23.4 19.4Q21.6 20 20.6 22', e, 0.6, 0.85));
    if (t.lv >= 4) x.push(st('M10.6 17.6Q12.6 17.4 12.4 19.6M21.4 17.6Q19.4 17.4 19.6 19.6', e, 0.55, 0.9));
    if (t.lv <= 2) for (const [px, py] of [[9.2, 20.6], [22.8, 20.6], [16, 26]]) x.push(rivet(px, py, t));
    if (t.lv >= 5) x.push(st('M7.8 27Q16 29.6 24.2 27', GLOW[t.id] ?? e, 0.7, 0.55));
  }
  g.push(M(body, t, [6, 3, 26, 30], { extra: x.join('') }));
  // gola escura
  g.push(fl('M12.2 3.8Q16 9 19.8 3.8Q16 6 12.2 3.8Z', C.plum, C.ink, 0.6));
  // ombreiras sobrepostas
  const pl = (s) => {
    const px = (v) => (s < 0 ? v : 32 - v);
    const sp = o === 1 ? `M${px(5.2)} 7.4L${px(3.6)} 4.4L${px(7.4)} 6.2Z` : `M${px(5)} 7.2Q${px(3)} 3.6 ${px(1.6)} 1.8Q${px(6.6)} 2.4 ${px(8)} 6Z`;
    return M(sp, t, [1, 1, 9, 8], { lw: 0.8 }).replace(/^/, '') + M(`M${px(3.2)} 11.6Q${px(2.2)} 6.4 ${px(8.2)} 5.2L${px(11.2)} 6.6L${px(10.6)} 13.8Q${px(6)} 15 ${px(3.2)} 11.6Z`, t, s < 0 ? [2, 5, 12, 15] : [20, 5, 30, 15], { extra: st(`M${px(4.4)} 9.2Q${px(8)} 8.4 ${px(10.8)} 9.6M${px(4.6)} 11.8Q${px(8)} 11.2 ${px(10.6)} 12`, ln(t), 0.6, 0.6) + (o === 2 ? st(`M${px(5.2)} 7.8Q${px(4.4)} 10.6 ${px(5.8)} 13`, t.eng, 0.6, 0.9) + (t.lv >= 4 ? gem(px(7.8), 10.6, 0.9, t.gem) : rivet(px(7.8), 10.6, t)) : '') });
  };
  g.push(pl(-1), pl(1));
  g.push(sparks(t, o, [[27, 5, 2.8], [4, 21, 2], [27, 22, 1.8]]));
  return g.join('');
}
function reedArmor(t, o) {
  const g = [], base = '#5f7f4b', dk = '#2f4a3a';
  const body = 'M11 3.4 L7.4 5.2 L7 13.6 Q8 18.6 7.6 23 L6.6 28.4 L9 30.2 L11 28.6 L13.4 30.6 L16 28.8 L18.6 30.6 L21 28.6 L23 30.2 L25.4 28.4 L24.4 23 Q24 18.6 25 13.6 L24.6 5.2 L21 3.4 Q16 9.4 11 3.4Z';
  const hatch = `<path d="M2 10L26 34M2 4L30 32M2 16L20 34M8 2L32 26M14 2L32 20M-2 22L12 36" stroke="${tone(base, 0.35)}" stroke-width="0.8" opacity="0.55"/><path d="M30 8L6 32M30 14L10 34M30 2L2 30M24 2L2 24M18 2L2 18" stroke="${lite(base, 0.35)}" stroke-width="0.8" opacity="0.5"/>`;
  const bands = `<path d="M7.2 14.6Q16 18.6 24.8 14.6M7 21.4Q16 25.4 25 21.4" stroke="${C.woodD}" stroke-width="1.8" fill="none"/><path d="M7.2 14Q16 18 24.8 14M7 20.8Q16 24.8 25 20.8" stroke="${lite(C.woodM, 0.4)}" stroke-width="0.5" fill="none" opacity="0.8"/>`;
  g.push(shp(body, base, [6, 3, 26, 31], { line: tone(dk, 0.7), lw: 1, sh: dk, shOp: 0.62, hlOp: 0.3, extra: hatch + bands + (o === 2 ? `<path d="M16 6L16 29" stroke="${C.wine}" stroke-width="1.2" opacity="0.85"/><path d="M13.4 9.4L18.6 12.6M18.6 9.4L13.4 12.6M13.4 14.2L18.6 17.4M18.6 14.2L13.4 17.4M13.4 19L18.6 22.2M18.6 19L13.4 22.2" stroke="${C.wine}" stroke-width="0.8" opacity="0.9"/>` : `<path d="M16 7L16 28" stroke="${tone(base, 0.5)}" stroke-width="0.8" opacity="0.6"/>`) }));
  g.push(fl('M12 3.8Q16 9 20 3.8Q16 6 12 3.8Z', C.plum, C.ink, 0.6));
  if (o === 2) {
    g.push(ell(16, 14, 1.6, 1.6, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.7"`), ell(15.5, 13.5, 0.4, 0.4, `fill="${C.mist}"`));
    g.push(`<path d="M8.6 5.6L5.6 3.6L9.6 4.4ZM23.4 5.6L26.4 3.6L22.4 4.4Z" fill="${base}" stroke="${tone(dk, 0.7)}" stroke-width="0.7" stroke-linejoin="round"/>`);
    g.push(gem(16, 27.4, 1.1, '#e0c24a'));
  } else g.push(ell(16, 14.4, 1.2, 1.2, `fill="${C.woodM}" stroke="${C.ink}" stroke-width="0.6"`));
  return g.join('');
}

// ============================================================ F) AMULETOS
function mask(t, o) {
  const g = [], face = '#ecebf2', fs = '#b4b2c8', gold = C.gold;
  const d = 'M16 3Q25 3 25.6 12Q25.6 19.6 21.4 24.6Q18.6 28 16 29Q13.4 28 10.6 24.6Q6.4 19.6 6.4 12Q7 3 16 3Z';
  if (o === 2) g.push(`<path d="M7 10.6Q3 12.6 3.4 19.6M25 10.6Q29 12.6 28.6 19.6" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M7 10.6Q3 12.6 3.4 19.6M25 10.6Q29 12.6 28.6 19.6" stroke="${C.wine}" stroke-width="0.9" fill="none" stroke-linecap="round"/>`);
  g.push(shp(d, face, [6, 3, 26, 29], { line: C.ink, lw: 1.1, sh: fs, shOp: 0.85, hlOp: 0.3 }));
  g.push(`<path d="M16 4.6Q23.8 4.6 24.2 12.2Q24.2 19 20.6 23.6Q18.2 26.6 16 27.6Q13.8 26.6 11.4 23.6Q7.8 19 7.8 12.2Q8.2 4.6 16 4.6Z" fill="none" stroke="${gold}" stroke-width="0.9" stroke-linejoin="round"/>`);
  // feicoes neutras
  g.push(`<path d="M9.6 12.6Q12.4 11 14.6 12.8Q12.4 14.4 9.6 12.6Z" fill="${C.ink}"/><path d="M17.4 12.8Q19.6 11 22.4 12.6Q19.6 14.4 17.4 12.8Z" fill="${C.ink}"/>`);
  g.push(st('M16 14.6L15.2 19.2L16.8 19.2', fs, 0.8, 0.9), st('M14 23.2Q16 24 18 23.2', C.ink, 0.8, 0.9));
  g.push(st('M9 11.2Q12 9.8 14.8 11.4M17.2 11.4Q20 9.8 23 11.2', C.ink, 0.5, 0.5));
  if (o === 2) {
    g.push(st('M11 6.6Q16 4.4 21 6.6', gold, 0.7, 1), st('M16 4.8L16 8.2M13 5.4Q14 8 16 8.6Q18 8 19 5.4', gold, 0.6, 0.95), gem(16, 9.6, 1.1, C.wine));
    g.push(st('M8.4 16Q10.4 18 10.2 20.6M23.6 16Q21.6 18 21.8 20.6', gold, 0.6, 0.9), `<path d="M12 15.6L12 17.4" stroke="${C.wine}" stroke-width="0.8" stroke-linecap="round" opacity="0.8"/>`);
    g.push(st('M12.4 25.4Q16 27.6 19.6 25.4', gold, 0.6, 0.9));
  } else g.push(st('M7 12L9.4 12M22.6 12L25 12', gold, 0.5, 0.0));
  return g.join('');
}
function wingedShoes(t, o) {
  const g = [], leather = o === 1 ? '#5a4632' : '#4a2e36', lg = lite(leather, 0.28);
  const wingCol = '#c9a24b', wingL = '#e8cc7c', wingD = '#8a6a30';
  const feather = (ox, oy, ang, len, w, col) => {
    const a = ang * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const tip = [ox + ux * len, oy + uy * len], m1 = [ox + ux * len * 0.5 + nx * w, oy + uy * len * 0.5 + ny * w], m2 = [ox + ux * len * 0.5 - nx * w, oy + uy * len * 0.5 - ny * w];
    return `<path d="M${f1(ox)} ${f1(oy)}Q${f1(m1[0])} ${f1(m1[1])} ${f1(tip[0])} ${f1(tip[1])}Q${f1(m2[0])} ${f1(m2[1])} ${f1(ox)} ${f1(oy)}Z" fill="${col}" stroke="${C.ink}" stroke-width="0.7" stroke-linejoin="round"/><path d="M${f1(ox + ux * 1.4)} ${f1(oy + uy * 1.4)}L${f1(ox + ux * len * 0.82)} ${f1(oy + uy * len * 0.82)}" stroke="${wingD}" stroke-width="0.45" opacity="0.8"/>`;
  };
  // asa atras da bota
  const wing = o === 1 ? [[-166, 9.6, 2.3], [-142, 11, 2.5], [-118, 10.6, 2.4]] : [[-172, 10.4, 2.1], [-152, 12, 2.4], [-132, 12.6, 2.5], [-112, 11.4, 2.3], [-94, 8.6, 2]];
  wing.slice().reverse().forEach(([a, l, w], i) => g.push(feather(10, 13.4, a, l, w, i % 2 ? wingL : wingCol)));
  if (o === 2) g.push(feather(10, 14.6, -190, 6.6, 1.8, wingD));
  const d = 'M10 4.4L19 4.4L19.6 14.6Q20.4 18.6 25 20.4Q30 22.4 30 25.6Q30 27.8 28 27.8L9.4 27.8Q7.8 27.8 7.8 25.6L8.8 14Z';
  g.push(shp(d, leather, [7, 4, 30, 28], { lw: 1.1, hlOp: 0.3, shOp: 0.62, extra: `<path d="M7 25.6L30.4 25.6L30.4 29L7 29Z" fill="${C.ink}" opacity="0.7"/><path d="M13 9.6L17 11M13 12.4L17 13.8M13.4 15.2L17.2 16.4" stroke="${C.mist}" stroke-width="0.6" opacity="0.6"/>` + (o === 2 ? `<path d="M10.6 21Q13.6 19 17.6 20.6L22 22.4" stroke="${C.gold}" stroke-width="0.7" fill="none" opacity="0.9"/>` : '') }));
  g.push(fl('M9.6 4.4L19.2 4.4L19.4 7.6L9.4 7.6Z', o === 1 ? C.gold : mix(C.gold, C.wine, 0.1), C.ink, 0.8));
  g.push(st('M10 5.6L18.6 5.6', lite(C.gold, 0.5), 0.5, 0.8));
  if (o === 2) {
    g.push(fl('M17.2 22.8L21.4 23.8L21.2 26L17 25.2Z', C.gold, C.ink, 0.6), gem(14.4, 9.2, 1.1, '#6fa8e6'), rivet(10.6, 24, TIERS.hihi));
    g.push(`<path d="M25.4 22.4Q28.4 23.2 28.8 25" stroke="${lg}" stroke-width="0.7" fill="none" opacity="0.7"/>`);
  } else g.push(ell(14.2, 9.4, 0.9, 0.9, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"`));
  return g.join('');
}
function pendant(t, o) {
  const g = [ell(16, 22.6, 14, 9, `fill="${'#6fb6ff'}" opacity="0.1"`)];
  const chain = 'M4.6 1.8Q7.4 14.4 16 14.8Q24.6 14.4 27.4 1.8';
  const silver = '#aebdd2';
  g.push(st(chain, C.ink, 2.4, 1), st(chain, silver, 1.4, 1), st(chain, C.ink, 1.4, 0.8, 'stroke-dasharray="0.7 1.6"'));
  if (o === 2) { for (const [x, y] of [[8.2, 8.8], [23.8, 8.8], [12, 12.8], [20, 12.8]]) g.push(ell(x, y, 0.9, 0.9, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"`)); }
  g.push(`<circle cx="16" cy="15.8" r="1.6" fill="none" stroke="${C.ink}" stroke-width="2"/><circle cx="16" cy="15.8" r="1.6" fill="none" stroke="${o === 2 ? C.gold : silver}" stroke-width="1"/>`);
  const faces = (cx, top, bot, hw, mid) => [
    fl(poly([[cx, top], [cx - hw, mid - 2], [cx - hw * 0.6, bot - 2], [cx, bot]]), '#6fa8e6', '#1f3f78', 0.8),
    fl(poly([[cx, top], [cx + hw, mid - 2], [cx + hw * 0.6, bot - 2], [cx, bot]]), '#2f5aa6', '#1f3f78', 0.8),
    fl(poly([[cx, top], [cx - hw * 0.34, mid - 1], [cx - hw * 0.2, bot - 2.4], [cx, bot - 0.4]]), '#c4e2ff', '#1f3f78', 0.5, 0.85),
    st(`M${f1(cx - hw * 0.72)} ${mid - 0.4}L${f1(cx - hw * 0.4)} ${f1(bot - 4.4)}`, '#e8f4ff', 0.6, 0.8),
  ].join('');
  if (o === 1) {
    g.push(faces(16, 17.4, 30.6, 5.4, 22));
  } else {
    g.push(faces(16, 19, 30.6, 5, 23.4));
    g.push(fl('M12.6 19.6L19.4 19.6L18.2 17.6L13.8 17.6Z', C.gold, C.ink, 0.7), st('M12.8 19.6Q11.4 21.6 11.8 23.6M19.2 19.6Q20.6 21.6 20.2 23.6', C.gold, 0.9, 1));
    g.push(`<path d="M8.4 22.4Q6.2 24 7.2 27M23.6 22.4Q25.8 24 24.8 27" stroke="${C.gold}" stroke-width="0.8" fill="none" stroke-linecap="round"/>`, gem(7.2, 27.6, 1.1, '#6fa8e6'), gem(24.8, 27.6, 1.1, '#6fa8e6'));
    g.push(spark(22.4, 21.4, 1.8, '#fff', 0.9));
  }
  g.push(spark(o === 1 ? 20.4 : 20.6, o === 1 ? 20.6 : 25.6, 1.5, '#fff', 0.9));
  return g.join('');
}
function hornCharm(t, o) {
  const g = [], bone = mix(C.skin, '#5a4632', 0.28), cord = '#a88a5a';
  const loop = 'M12.4 12.6Q7.4 6 11.6 3Q16 0.8 20.4 3Q24.6 6 19.6 12.6';
  g.push(st(loop, C.ink, 2.6, 1), st(loop, cord, 1.4, 1), st(loop, tone(cord, 0.5), 1.4, 0.7, 'stroke-dasharray="0.8 1.4"'));
  const d = 'M11 12.4L12.4 10.4L14.4 12L16.2 9.8L18.2 11.8L20.6 10.4L21.6 13Q22 21 18.8 25.6Q17.2 28 19 30.4Q11.2 28.8 10.4 21Q10 16 11 12.4Z';
  g.push(shp(d, bone, [10, 9, 22, 31], { lw: 1.1, hlOp: 0.4, shOp: 0.55, extra: `<path d="M10.6 24Q15 22.6 18 24.4M10.4 19.4Q15 17.6 19 19.4M10.8 15Q14 13.8 17.4 15" stroke="${C.woodM}" stroke-width="0.8" fill="none" opacity="0.7"/><path d="M13 15Q15 21 14 28" stroke="${C.mist}" stroke-width="0.9" fill="none" opacity="0.4"/>` + (o === 2 ? `<path d="M15 17L15 19.6M13.4 21.4L16.8 21.4M14 24.6L16.6 27" stroke="${C.wine}" stroke-width="0.7" fill="none" opacity="0.8"/>` : '') }));
  // cordao amarrado no toco
  g.push(`<path d="M10.8 13L21.8 14.4L21.6 17L10.6 15.6Z" fill="#4a2438" stroke="${C.ink}" stroke-width="0.8" stroke-linejoin="round"/><path d="M12.4 13.4L12.2 15.9M14.8 13.8L14.6 16.3M17.2 14.1L17 16.6M19.6 14.4L19.4 16.9" stroke="${lite('#4a2438', 0.5)}" stroke-width="0.5" opacity="0.8"/>`);
  g.push(ell(16, 12.4, 1.5, 1.5, `fill="${cord}" stroke="${C.ink}" stroke-width="0.7"`));
  if (o === 1) g.push(ell(11.4, 6.6, 1, 1, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"`), ell(20.6, 6.6, 1, 1, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"`));
  else {
    g.push(ell(10.6, 7.6, 1.1, 1.1, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"`), ell(21.4, 7.6, 1.1, 1.1, `fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"`), ell(13.2, 3.8, 0.9, 0.9, `fill="${bone}" stroke="${C.ink}" stroke-width="0.5"`), ell(18.8, 3.8, 0.9, 0.9, `fill="${bone}" stroke="${C.ink}" stroke-width="0.5"`));
    g.push(`<path d="M20.4 17.4Q25 18 24.4 25" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M20.4 17.4Q25 18 24.4 25" stroke="${cord}" stroke-width="1" fill="none" stroke-linecap="round"/>`, fl('M24.4 24.4L22.6 28.6L25 27.6L26.4 29Z', C.wine, C.ink, 0.6), gem(16.2, 15.6, 1.1, '#d03a30'));
  }
  return g.join('');
}

// ============================================================ itens e temas
const ITEMS = [];
const add = (theme, id, fn, t, label) => ITEMS.push({ theme, id: `icon_${id}`, fn, t: typeof t === 'string' ? TIERS[t] : t, label });
const NAMES = { low: 'Low Magisteel', high: 'High Magisteel', mithril: 'Mithril', orichalcum: 'Orichalcum', pure: 'Pure Magisteel', adamantite: 'Adamantite', hihi: 'Hihi\'irokane', wood: 'Madeira' };
const ID = (k) => (k === 'hihi' ? 'hihiirokane' : k === 'pure' ? 'pure_magisteel' : k === 'low' ? 'low_magisteel' : k === 'high' ? 'high_magisteel' : k);
for (const k of ['low', 'high', 'mithril', 'orichalcum', 'pure']) add('lingotes', `${ID(k)}_ingot`, ingot, k, `Lingote de ${NAMES[k]}`);
for (const k of ['wood', ...TK]) add('machados', k === 'wood' ? 'wooden_axe' : `${ID(k)}_axe`, axe, k, `Machado de ${NAMES[k]}`);
for (const k of ['wood', ...TK]) add('picaretas', k === 'wood' ? 'wooden_pickaxe' : `${ID(k)}_pickaxe`, pickaxe, k, `Picareta de ${NAMES[k]}`);
for (const k of TK) add('katanas_clavas', `${ID(k)}_katana`, katana, k, `Katana de ${NAMES[k]}`);
add('katanas_clavas', 'goblin_club', gobClub, 'wood', 'Clava goblin');
add('katanas_clavas', 'kanabo', kanabo, 'low', 'Kanabo');
for (const k of TK) add('armaduras', `${ID(k)}_armor`, armor, k, `Armadura de ${NAMES[k]}`);
add('armaduras', 'reed_armor', reedArmor, 'wood', 'Armadura de juncos');
add('amuletos', 'anti_magic_mask', mask, 'low', 'Máscara anti-magia');
add('amuletos', 'winged_shoes', wingedShoes, 'low', 'Botas aladas');
add('amuletos', 'crystal_pendant', pendant, 'low', 'Pingente de cristal');
add('amuletos', 'ogre_horn_charm', hornCharm, 'low', 'Talismã de chifre de ogro');
const svgOf = (it, o) => S(32, 32, `<!-- icone 32x32, ancora (0.5,0.5), fundo transparente, opcao ${o} -->${it.fn(it.t, o)}`);

const THEMES = [
  { id: 'lingotes', title: 'A. Lingotes (5 tiers)', note: 'Barra trapezoidal em perspectiva (topo claro com cavidade rasa, frente em 2 tons). Opção 1: só recolorida por tier. Opção 2: carimbo em losango na frente, rebites nos tiers baixos, gema no topo (orichalcum em diante), fio luminoso nos tiers puros.' },
  { id: 'machados', title: 'B. Machados (madeira + 7 tiers; o de pedra já está aprovado: icon_axe)', note: 'Cabo de madeira a 40 graus, lâmina curva com espigão gótico atrás. Opção 1: silhueta única recolorida. Opção 2: lâmina com gravura em meia-lua (filigrana nos tiers altos), gema no colar (mithril em diante), cabo com anéis de ouro e pomo; espigão curvo e mais longo.' },
  { id: 'picaretas', title: 'C. Picaretas (madeira + 7 tiers; a de pedra já está aprovada: icon_pickaxe)', note: 'Cabeça em arco com bloco central. Opção 2: ponta alongada, gravura no arco, filigrana (orichalcum+), gema central (mithril+), anéis de ouro no cabo.' },
  { id: 'katanas_clavas', title: 'D. Katanas (7 tiers), clava goblin e kanabo', note: 'Katana a 45 graus: lâmina curva com hamon, guarda e cabo envolto em vinho. Opção 2: guarda gótica de ouro com gema (mithril+), canal gravado, aro luminoso nos tiers altos, pomo de ouro. Clava goblin: madeira tosca com pregos (opção 2: mais pregos, pintura de guerra, amuleto de dente). Kanabo: ferro com cravos (opção 2: faixas de ouro, pontas extras, gema vermelha e cordão vinho).' },
  { id: 'armaduras', title: 'E. Armaduras (7 tiers) e colete de juncos', note: 'Peitoral gótico de frente com ombreiras sobrepostas, crista central e saia de placas. Opção 1: espigas curtas. Opção 2: cruz gótica no peito (gema do tier em mithril+), espigões longos nas ombreiras, gravuras no quadril, rebites nos tiers baixos, aro luminoso nos tiers puros. Colete de juncos: trançado verde-musgo (opção 2: laços vinho cruzados, fecho de ouro, tufos nos ombros).' },
  { id: 'amuletos', title: 'F. Amuletos e acessórios', note: 'Máscara anti-magia (porcelana branca, aro de ouro), botas aladas (asas douradas), pingente de cristal azul em corrente, talismã com chifre de ogro quebrado em cordão. Opção 2 acrescenta fitas e filigrana de ouro, mais penas, engaste de ouro com gemas, runas e gema vermelha.' },
];

// ============================================================ renderizacao e folhas
const PAL = [['madeira #8a6a3a', '#8a6a3a'], ['pedra #8a8a92', '#8a8a92'], ['Low Magisteel #6a7a8a', '#6a7a8a'], ['High Magisteel #7a90a8', '#7a90a8'], ['Mithril #c8d4e0', '#c8d4e0'], ['Orichalcum #d4a63a', '#d4a63a'], ['Pure Magisteel #9ab0e8', '#9ab0e8'], ['Adamantite #6a3f9a', '#6a3f9a'], ['Hihi\'irokane #f0cf6a', '#f0cf6a'],
  ['ink', C.ink], ['ameixa', C.plum], ['vinho', C.wine], ['ouro', C.gold], ['névoa', C.mist], ['junco #5f7f4b/#2f4a3a', C.mossL], ['ferro kanabo #5a5f72', '#5a5f72'], ['porcelana #ecebf2', '#ecebf2'], ['cristal #6fa8e6/#2f5aa6', '#6fa8e6'], ['osso do chifre', mix(C.skin, '#5a4632', 0.28)]];
const scaleSvg = (svg, k) => svg.replace(/width="(\d+)" height="(\d+)"/, (m, w, h) => `width="${w * k}" height="${h * k}"`);

async function main() {
  mkdirSync(OUT, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const pg = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 32, height: 32 } });
  const svgs = {}; // [theme][o] -> [{it, svg}]
  for (const T of THEMES) {
    svgs[T.id] = {};
    for (const o of [1, 2]) {
      const dir = join(OUT, T.id, `opcao_${o}`); mkdirSync(dir, { recursive: true });
      svgs[T.id][o] = [];
      for (const it of ITEMS.filter((i) => i.theme === T.id)) {
        const svg = svgOf(it, o);
        writeFileSync(join(dir, it.id + '.svg'), svg);
        await pg.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
        await pg.screenshot({ path: join(dir, it.id + '.png'), clip: { x: 0, y: 0, width: 32, height: 32 }, omitBackground: true });
        svgs[T.id][o].push({ it, svg });
      }
    }
  }
  await pg.close();
  // referencia aprovada (so leitura) para comparar escala/contorno
  const refs = ['icon_axe', 'icon_pickaxe', 'icon_stone_brick', 'icon_ore', 'icon_crystal'].map((n) => ({ n, uri: `data:image/png;base64,${readFileSync(join(APP, n + '.png')).toString('base64')}` }));
  const refRow = (k, bg) => `<div class="row">${refs.map((r) => `<div style="background:${bg};padding:4px;border:1px solid #14121c"><img src="${r.uri}" width="${32 * k}" height="${32 * k}" style="display:block;image-rendering:pixelated"></div>`).join('')}<div class="cap2">aprovados (só referência de contorno e escala), ${k}x sobre ${bg}</div></div>`;
  const card = (svg, name, k, label) => `<div class="it"><div class="cap">${name.replace('icon_', '')}</div><div class="slot">${scaleSvg(svg, k)}</div>${label ? `<div class="lb">${label}</div>` : ''}</div>`;
  const styleCss = `body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:1260px}h2{color:#14121c;margin:0 0 4px}h3{font:bold 14px sans-serif;color:#fff;margin:16px 0 6px;background:#14121c;padding:3px 8px}h4{font:bold 12px sans-serif;margin:10px 0 4px;color:#14121c}
  .sub,.note{font:12px sans-serif;color:#14121c;margin-bottom:6px;line-height:1.35}.row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-bottom:8px}.it{border:2px solid #14121c;padding:6px 6px 4px;background:#6d727d}.cap{font:10px sans-serif;color:#fff;background:#14121c;margin:-6px -6px 4px;padding:1px 4px}.cap2{font:bold 11px sans-serif;color:#14121c;margin:6px 4px 2px}.lb{font:9px sans-serif;color:#14121c;margin-top:2px;max-width:140px}
  .slot{background:#1a1722;display:inline-block}.pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}
  .lim{font:12px sans-serif;color:#14121c;background:#c4d0e4;border:2px solid #14121c;padding:6px 10px;margin:8px 0;line-height:1.4}.lim b{display:block;margin-bottom:2px}`;
  const pal = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c};${['#c8d4e0', '#ecebf2', '#f0cf6a', '#c4d0e4'].includes(c) ? 'color:#14121c;text-shadow:none' : ''}">${n}</span>`).join('')}</div>`;
  const sub = 'Fase 13: esboços de ícones de equipamento (42 ícones por opção, listados abaixo). Nada aqui foi aprovado nem registrado em data/assets.json. 32x32 lógico, PNG 64x64 (2x), fundo transparente, âncora (0.5, 0.5), nome do arquivo = id do ícone. Luz alto-esquerda, cel-shading 2 tons, contorno tinta da noite. Vetor reduzido, não pixel art desenhada à mão. Opção 1 = silhueta limpa recolorida por tier; opção 2 = ornamentada (gravuras, filigranas, gemas que mudam por tier).';
  const limits = `<div class="lim"><b>Limitações</b>Contorno escuro some em fundo escuro (ink sobre ameixa/preto): os ícones leem melhor sobre fundo médio/claro ou com moldura de slot. Em 32 px os tiers vizinhos de azul-aço (Low x High) e de claros (Mithril x Pure) diferem pouco: a gema e o brilho da opção 2 ajudam. Gravuras e filigranas da opção 2 (traços de 0,5 px lógico) viram textura em 1x; no 2x do PNG aparecem. Mithril e Hihi'irokane são claros: o contorno escuro carrega a leitura. Vetor reduzido: não substitui pixel art desenhada à mão se a UI exigir arestas duras no pixel. Botas aladas, máscara, pingente e talismã usam cores fixas (não há tier).</div>`;
  const labels = (T, o) => svgs[T.id][o].map(({ it, svg }, n) => card(svg, it.id, 4, `${o}.${n + 1} ${it.label}`)).join('');
  const strips = (T, o) => [['#1a1722', 1], ['#1a1722', 2], ['#2f4a3a', 2], ['#3d4a6b', 2], ['#c4d0e4', 2], ['#8a8f99', 2]].map(([bg, k]) => `<div class="row" style="gap:3px">${svgs[T.id][o].map(({ svg }) => `<div style="background:${bg};width:${32 * k + 4}px;height:${32 * k + 4}px;display:flex;align-items:center;justify-content:center;border:1px solid #14121c">${scaleSvg(svg, k)}</div>`).join('')}<div class="cap2">${k}x sobre ${bg}</div></div>`).join('');
  const sections = [], overview = [];
  for (const T of THEMES) {
    let hs = `<div class="sec" id="sec_${T.id}"><h3>${T.title}</h3><div class="note">${T.note}</div>`, ho = `<div><h3>${T.title}</h3>`;
    for (const o of [1, 2]) {
      const desc = o === 1 ? 'silhueta limpa, recolorida por tier' : 'ornamentada: gravuras, filigranas e gemas por tier';
      hs += `<h4>Opção ${o}: ${desc}</h4><div class="row">${labels(T, o)}</div>${strips(T, o)}`;
      ho += `<h4>Opção ${o}: ${desc}</h4><div class="row" style="gap:4px">${svgs[T.id][o].map(({ it, svg }, n) => card(svg, it.id, 3, '').replace('<div class="cap">', `<div class="cap">${o}.${n + 1} `)).join('')}</div>`;
    }
    sections.push(hs + refRow(2, '#1a1722') + '</div>'); overview.push(ho + '</div>');
  }
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1300, height: 900 } });
  await page.setContent(`<html><head><style>${styleCss}</style></head><body><div class="sheet"><h2>Fase 13, equipamentos: folhas por tema</h2><div class="sub">${sub}</div>${pal}${limits}${sections.join('')}</div></body></html>`);
  for (const T of THEMES) await page.locator(`#sec_${T.id}`).screenshot({ path: join(OUT, T.id, 'folha.png') });
  await page.setContent(`<html><head><style>${styleCss}</style></head><body><div class="sheet" id="sheet"><h2>Fase 13, equipamentos: folha geral, opções numeradas (N.M = opção N, item M)</h2><div class="sub">${sub}</div>${pal}${limits}${refRow(3, '#1a1722')}${overview.join('')}</div></body></html>`);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'folha.png') });
  await browser.close();
  console.log('ok', ITEMS.length, 'icones por opcao;', join(OUT, 'folha.png'));
}
await main();
