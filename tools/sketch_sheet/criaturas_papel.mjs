// Criaturas dos biomas no estilo "recorte de papel" (mesmo dos goblins aprovados): bog_slime, giant_frog, cave_bat, stone_golem.
// Uso: node tools/sketch_sheet/criaturas_papel.mjs   (precisa de `playwright` resolvivel via require)
// Saida (somente esbocos): assets/sketches/criaturas_papel/<id>.png|svg e assets/sketches/criaturas_papel.png
// Quadro de desenho = quadro logico (64x64; golem 64x80), escala 1, PNG a 2x. Contorno fino dos goblins (outW 1,85, inW 0,72, ringF 'ff').
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { f, mix, mirX, sm, rp, scal, ellD, strand, renderParts, filters, STYLES } from './papel_lib.mjs';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'criaturas_papel');
const ink = STYLES[1].ink;
const style = () => { const b = STYLES[1]; return { ...b, ringF: 'ff', outW: 1.85, inW: 0.72, fo: { ...b.fo, scale: b.fo.scale * 0.8 }, ff: { ...b.ff, scale: b.ff.scale * 0.8 } }; };

function kit(ST) {
  const parts = [], iw = ST.inW;
  const add = (p) => parts.push({ k: 1, w: 1, out: true, ...p });
  const det = (post) => parts.push({ d: null, post, out: false, k: 0, w: 0 });
  const line = (d, w = 1, col = ink, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w * iw)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const dot = (x, y, r, fill, op = 1) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${fill}" opacity="${op}"/>`;
  let n = 0;
  // olho pequeno e expressivo (mesma construcao do jogador/goblins); lid = inclinacao da palpebra (sobrancelha)
  const eye = (cx, cy, o, iris, irisD, ES = 0.8) => {
    const rx = 2.7, ry = 3.35, id = `ey${++n}`;
    return `<g transform="translate(${cx} ${cy}) scale(${ES}) translate(${-cx} ${-cy})"><clipPath id="${id}"><path d="${ellD(cx, cy + 0.15, rx, ry)}"/></clipPath>` +
      `<path d="${ellD(cx, cy + 0.15, rx, ry)}" fill="#f1ecd8"/>` +
      `<g clip-path="url(#${id})"><path d="${ellD(cx + o * 0.15, cy + 0.5, 2.25, 3.0)}" fill="${irisD}"/><path d="${ellD(cx + o * 0.15, cy + 1.7, 1.75, 1.7)}" fill="${iris}"/>` +
      `<path d="${ellD(cx + o * 0.1, cy + 0.6, 0.95, 1.7)}" fill="${ink}"/></g>` +
      `<path d="${ellD(cx - 0.95, cy - 1.0, 0.95, 0.95)}" fill="#fff"/><path d="${ellD(cx + 0.9, cy + 1.8, 0.45, 0.45)}" fill="#fff" opacity="0.95"/>` +
      `<path d="M${f(cx - 2.95)} ${f(cy - 0.4)}Q${f(cx)} ${f(cy - 4.9)} ${f(cx + 2.95)} ${f(cy - 0.4)}" fill="none" stroke="${ink}" stroke-width="${f(1.7 * Math.max(iw, 0.9) + 0.3)}" stroke-linecap="round"/></g>`;
  };
  const studs = (list, col, r = 0.9) => list.map(([x, y]) => dot(x, y, r, col)).join('');
  const bubble = (x, y, r, out = true) => add({ d: ellD(x, y, r, r), fill: '#d6e6b0', k: 0, w: 0.7, out, post: `<ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.35)}" rx="${f(r * 0.28)}" ry="${f(r * 0.28)}" fill="#fff" opacity="0.9"/>` });
  const limb = (x0, y0, x1, y1, w0, w1) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    return rp([[x0 + (nx * w0) / 2, y0 + (ny * w0) / 2], [x1 + (nx * w1) / 2, y1 + (ny * w1) / 2], [x1 - (nx * w1) / 2, y1 - (ny * w1) / 2], [x0 - (nx * w0) / 2, y0 - (ny * w0) / 2]], Math.min(w0, w1) / 2.2);
  };
  return { parts, add, det, line, dot, eye, studs, bubble, limb };
}

// ---------------------------------------------------------------- SLIME DO PANTANO
function bogSlime() {
  const ST = style(), K = kit(ST), c = { body: '#708c42', hi: '#9db95e', dark: '#3f5a30', bone: '#e2d8bc', gold: '#d3a74f', leaf: '#4e7a3a' };
  K.add({ d: strand(30.6, 20, 22.6, 35, 3.4, -2.4), fill: c.dark, k: 0.5, w: 0.8 });
  K.add({ d: strand(36, 19, 44, 35, 3.2, 2.4), fill: c.dark, k: 0.5, w: 0.8 });
  const body = sm([[9, 57, 1], [5.4, 50], [6, 40], [11.2, 31], [19.4, 24.4], [27.6, 20.2], [33.4, 14.4, 1], [37.4, 19.6], [45.4, 24.4], [53.4, 31.6], [58.4, 41], [58.6, 51.6], [54, 58, 1], [47.4, 59.8], [40.6, 57.6], [33, 60], [25.6, 57.8], [18.4, 60], [12.6, 58]]);
  K.add({ d: body, fill: c.body, k: 1.1, post: `<path d="M12.6 41Q14.6 31.6 24.6 28.4Q18.4 33 17.4 43Z" fill="${c.hi}" opacity="0.6"/><ellipse cx="46.4" cy="35.4" rx="2.6" ry="1.4" fill="${c.hi}" opacity="0.5" transform="rotate(40 46.4 35.4)"/>` + K.line('M10 54Q14 51 18 54', 0.5, ink, 0.35) });
  // algo preso dentro: osso e moeda, vistos pela gosma
  K.add({ d: K.limb(36, 55, 49, 49.6, 3, 3), fill: c.bone, k: 0.7, w: 0.7, out: false, post: K.dot(35.6, 54, 2, c.bone) + K.dot(36.4, 56.8, 2, c.bone) + K.dot(49.8, 48, 2, c.bone) + K.dot(48.6, 51.4, 2, c.bone) });
  K.add({ d: ellD(19.4, 50, 3.4, 3.4), fill: c.gold, k: 0.6, w: 0.7, out: false, post: K.line('M19.4 47.8L19.4 52.2M17.4 50L21.4 50', 0.5, ink, 0.45) });
  K.det(`<path d="${body}" fill="${c.body}" opacity="0.5"/>`);
  K.bubble(14, 36, 2.6, false); K.bubble(47, 41, 2.2, false); K.bubble(29, 52, 1.7, false);
  K.add({ d: sm([[33.4, 14.4], [39.4, 9.4], [46, 10.6, 1], [42, 17], [36.4, 18]]), fill: c.leaf, k: 0.8, post: K.line('M36 14.6Q40 12.6 44 11.2', 0.5, ink, 0.5) });
  K.bubble(52, 14, 2.9); K.bubble(12.4, 18.2, 2.2); K.bubble(58, 26, 1.6); K.bubble(7, 28, 1.4);
  K.det(K.eye(24.6, 38.2, -1, '#d9b445', '#8a6a1c', 0.82) + K.eye(39.4, 38.2, 1, '#d9b445', '#8a6a1c', 0.82) +
    `<path d="M27.6 46.4Q32 50 36.4 46.4" fill="none" stroke="${ink}" stroke-width="1" stroke-linecap="round"/><path d="M33.6 47.6L34.8 50.6L36 47.2Z" fill="#efe6c8" stroke="${ink}" stroke-width="0.4" stroke-linejoin="round"/>` +
    `<ellipse cx="19" cy="44" rx="2" ry="1" fill="#c9708a" opacity="0.3"/><ellipse cx="45" cy="44" rx="2" ry="1" fill="#c9708a" opacity="0.3"/>`);
  return { ST, parts: K.parts, W: 64, H: 64 };
}

// ---------------------------------------------------------------- SAPO GIGANTE
function frog() {
  const ST = style(), K = kit(ST), c = { skin: '#608c46', dark: '#3f6232', belly: '#d7d4a0', spot: '#3c5a2e', pink: '#c46a78', eye: '#e2c24a', eyeD: '#8a6a1c' };
  // coxas/pes traseiros
  const th = [[6, 42], [12, 35.6], [20.4, 40], [20.6, 52], [14, 58], [6, 56]];
  K.add({ d: sm(th), fill: c.skin, k: 1, post: K.line('M9 44Q12 48 11 54', 0.5, ink, 0.4) });
  K.add({ d: sm(mirX(th)), fill: c.skin, k: 1, post: K.line('M55 44Q52 48 53 54', 0.5, ink, 0.4) });
  const ft = [[1.6, 58.4], [7.6, 55.4], [18.6, 58], [21, 61], [8, 61.6], [1.4, 60.8, 1]];
  K.add({ d: sm(ft), fill: c.skin, k: 0.8, post: K.line('M5 59.4L4.4 61.2M9 58.4L8.8 61.2M13 58.4L13 61.2', 0.5, ink, 0.45) });
  K.add({ d: sm(mirX(ft)), fill: c.skin, k: 0.8, post: K.line('M59 59.4L59.6 61.2M55 58.4L55.2 61.2M51 58.4L51 61.2', 0.5, ink, 0.45) });
  // corpo gordo
  const body = sm([[10, 52], [8, 42], [11.6, 31.6], [19.6, 25.4], [32, 23.2], [44.4, 25.4], [52.4, 31.6], [56, 42], [54, 52], [49, 58, 1], [32, 60.4], [15, 58, 1]]);
  K.add({ d: body, fill: c.skin, k: 1.1, post: K.dot(15.4, 43, 2.1, c.spot, 0.9) + K.dot(18.8, 47.4, 1.4, c.spot, 0.9) + K.dot(48.6, 45, 2.3, c.spot, 0.9) + K.dot(44, 49.6, 1.3, c.spot, 0.9) + K.dot(26, 29.4, 1.2, c.spot, 0.9) + K.dot(39.6, 29, 1.5, c.spot, 0.9) });
  // verruga na bochecha
  K.add({ d: ellD(47, 34, 2.8, 2.6), fill: mix(c.skin, '#d8d89a', 0.25), k: 0.7, w: 0.8, post: K.dot(46.4, 33.4, 0.5, c.spot) + K.dot(48, 34.6, 0.5, c.spot) });
  // papo inflado
  K.add({ d: sm([[15.6, 44], [20.4, 40.6], [32, 39.6], [43.6, 40.6], [48.4, 44], [48, 52], [41, 58.4], [32, 60], [23, 58.4], [16, 52]]), fill: c.belly, k: 1, post: K.line('M20 48Q32 51 44 48M22 53Q32 56 42 53', 0.55, ink, 0.4) });
  K.det(`<path d="M12.4 37Q22 44 32 41.4Q42 44 51.6 37" fill="none" stroke="${ink}" stroke-width="1.1" stroke-linecap="round"/><path d="M12.4 37L11 35.2" stroke="${ink}" stroke-width="0.9" stroke-linecap="round"/><path d="M51.6 37L53 35.2" stroke="${ink}" stroke-width="0.9" stroke-linecap="round"/>` + K.dot(29.4, 30.4, 0.8, ink, 0.8) + K.dot(34.6, 30.4, 0.8, ink, 0.8));
  // bracos curtos com maos de 3 dedos
  const hand = (x) => sm([[x - 4.4, 57.2], [x + 4.4, 57.2], [x + 5.6, 60.6], [x + 3.2, 61.8], [x, 60.8], [x - 3.2, 61.8], [x - 5.6, 60.4]]);
  K.add({ d: K.limb(18, 48, 21.6, 58, 4.4, 3.8), fill: c.skin, k: 0.8 }); K.add({ d: hand(22), fill: c.skin, k: 0.8, post: K.line('M20 59.4L20 61M24 59.4L24 61', 0.45, ink, 0.45) });
  K.add({ d: K.limb(46, 48, 42.4, 58, 4.4, 3.8), fill: c.skin, k: 0.8 }); K.add({ d: hand(42), fill: c.skin, k: 0.8, post: K.line('M40 59.4L40 61M44 59.4L44 61', 0.45, ink, 0.45) });
  // olhos saltados com palpebra
  for (const [x, o] of [[20.6, -1], [43.4, 1]]) {
    K.add({ d: ellD(x, 21.4, 7.2, 7), fill: c.skin, k: 1 });
    K.add({ d: ellD(x, 21.8, 4.9, 4.8), fill: c.eye, k: 0.7, w: 0.8, post: `<ellipse cx="${x + o * 0.4}" cy="22.2" rx="3.3" ry="1.5" fill="${ink}"/><ellipse cx="${x - 1.5}" cy="20.2" rx="1.2" ry="1.2" fill="#fff"/><ellipse cx="${x + 1.6}" cy="23.4" rx="0.55" ry="0.55" fill="#fff"/>` });
    K.add({ d: sm([[x - 7, 21.6], [x - 5.6, 17], [x, 15.2], [x + 5.6, 17], [x + 7, 21.6], [x, 19.2]]), fill: c.dark, k: 0.6, w: 0.8 });
  }
  return { ST, parts: K.parts, W: 64, H: 64 };
}

// ---------------------------------------------------------------- MORCEGO DA CAVERNA
function bat() {
  const ST = style(), K = kit(ST), c = { fur: '#4f4160', furL: '#6c5c7c', wing: '#7a5a82', bone: '#3a2d4a', ear: '#b8788a', eye: '#d9506a', eyeD: '#7a1f3a', claw: '#2a2230' };
  const wing = [[26, 27], [18, 20.4], [9, 15.6], [1.8, 15.2, 1], [5.6, 25.6], [3.4, 31.2, 1], [10.6, 32], [8.6, 40.4, 1], [16, 36.4], [16.4, 45.4, 1], [23, 38], [27, 37]];
  K.add({ d: sm(wing), fill: c.wing, k: 0.9, post: K.line('M26 28L9 16.4M26 29L5.6 26M26.6 31L10.6 33.4M27 33.4L16 38.4', 0.8, c.bone, 0.95) + K.dot(26, 28, 1.6, c.bone) });
  K.add({ d: sm(mirX(wing)), fill: c.wing, k: 0.9, post: K.line('M38 28L55 16.4M38 29L58.4 26M37.4 31L53.4 33.4M37 33.4L48 38.4', 0.8, c.bone, 0.95) + K.dot(38, 28, 1.6, c.bone) });
  // patas penduradas com garras
  K.add({ d: K.limb(28.6, 42, 26.4, 55.6, 2.4, 1.8), fill: c.fur, k: 0.6 }); K.add({ d: K.limb(35.4, 42, 37.6, 55.6, 2.4, 1.8), fill: c.fur, k: 0.6 });
  K.add({ d: sm([[24, 55], [26.4, 56], [29.4, 55.4], [28.6, 58.4, 1], [26.6, 57], [25.6, 59.6, 1], [24.4, 57.6, 1]]), fill: c.claw, k: 0.4, w: 0.7 });
  K.add({ d: sm(mirX([[24, 55], [26.4, 56], [29.4, 55.4], [28.6, 58.4, 1], [26.6, 57], [25.6, 59.6, 1], [24.4, 57.6, 1]])), fill: c.claw, k: 0.4, w: 0.7 });
  // corpo e barriga
  K.add({ d: sm([[24, 34], [26.6, 28], [32, 26], [37.4, 28], [40, 34], [38.4, 42.4], [32, 46], [25.6, 42.4]]), fill: c.fur, k: 1.1 });
  K.add({ d: ellD(32, 38.6, 5.2, 6), fill: c.furL, k: 0.6, w: 0.7, post: K.line('M28.6 36.6Q32 38.6 35.4 36.6M28.4 40.4Q32 42.4 35.6 40.4', 0.45, ink, 0.4) });
  // orelhas grandes
  const e = [[25.4, 20], [21.6, 5.4, 1], [24.8, 7, 1], [31, 14.4]];
  K.add({ d: sm([[25, 19.6], [20.4, 4.6, 1], [31, 13]]), fill: c.fur, k: 0.9, post: `<path d="M24.6 16.6L22 8.4L28 13.4Z" fill="${c.ear}" opacity="0.9"/>` });
  K.add({ d: sm(mirX([[25, 19.6], [20.4, 4.6, 1], [31, 13]])), fill: c.fur, k: 0.9, post: `<path d="M39.4 16.6L42 8.4L36 13.4Z" fill="${c.ear}" opacity="0.9"/>` });
  // cabeca com focinho, olhos pequenos e presas
  K.add({ d: sm([[24, 24.4], [26, 17.6], [32, 15.4], [38, 17.6], [40, 24.4], [37.4, 31.4], [32, 33.6], [26.6, 31.4]]), fill: c.fur, k: 1 });
  K.add({ d: sm([[28.2, 26.4], [32, 25], [35.8, 26.4], [35.6, 30.4], [32, 32.4], [28.4, 30.4]]), fill: c.furL, k: 0.6, w: 0.7 });
  K.det(K.eye(27.6, 23, -1, c.eye, c.eyeD, 0.72) + K.eye(36.4, 23, 1, c.eye, c.eyeD, 0.72) +
    `<path d="M24.6 19.2L29.6 21" stroke="${ink}" stroke-width="1.1" stroke-linecap="round"/><path d="M39.4 19.2L34.4 21" stroke="${ink}" stroke-width="1.1" stroke-linecap="round"/>` +
    `<path d="M31 26.4L33 26.4L32 27.8Z" fill="${ink}"/><path d="M28.8 29.2Q32 31.4 35.2 29.2" fill="none" stroke="${ink}" stroke-width="0.9" stroke-linecap="round"/>` +
    `<path d="M29.6 29.6L30.4 32.4L31.4 30Z" fill="#efe6c8" stroke="${ink}" stroke-width="0.4" stroke-linejoin="round"/><path d="M34.4 29.6L33.6 32.4L32.6 30Z" fill="#efe6c8" stroke="${ink}" stroke-width="0.4" stroke-linejoin="round"/>`);
  return { ST, parts: K.parts, W: 64, H: 64 };
}

// ---------------------------------------------------------------- GOLEM DE PEDRA
function golem() {
  const ST = style(), K = kit(ST), c = { stone: '#6f6d7e', stoneL: '#86849a', stoneD: '#55536a', moss: '#5a7c3e', mossL: '#78a04c', glow: '#7fd6e8', glowL: '#e6faff' };
  const blockLines = (pts) => K.line(pts, 0.55, ink, 0.45);
  // pernas e pes
  K.add({ d: rp([[18.4, 54], [31, 54], [31.2, 72], [17.6, 72]], 2), fill: c.stone, k: 1, post: blockLines('M18.6 63L31 63M24 54L24.6 63') });
  K.add({ d: rp(mirX([[18.4, 54], [31, 54], [31.2, 72], [17.6, 72]]), 2), fill: c.stone, k: 1, post: blockLines('M33 63L45.4 63M40 54L39.4 63') });
  K.add({ d: rp([[14.6, 70], [31.4, 70], [32, 76.4], [13.6, 76.4]], 2), fill: c.stoneL, k: 0.9 });
  K.add({ d: rp(mirX([[14.6, 70], [31.4, 70], [32, 76.4], [13.6, 76.4]]), 2), fill: c.stoneL, k: 0.9 });
  // bracos grossos e punhos
  const arm = [[4.4, 38], [14.6, 38], [16, 60], [3.4, 62]];
  K.add({ d: rp(arm, 3), fill: c.stone, k: 1, post: blockLines('M4.4 49L15 49M9 38L9.6 49') });
  K.add({ d: rp(mirX(arm), 3), fill: c.stone, k: 1, post: blockLines('M59.6 49L49 49M55 38L54.4 49') });
  const fist = [[0.8, 58], [16.4, 57], [18.4, 68], [9.4, 72.4], [0.6, 69]];
  K.add({ d: rp(fist, 2.6), fill: c.stoneL, k: 1, post: blockLines('M2 63L16.6 63M9 58L9.4 63') });
  K.add({ d: rp(mirX(fist), 2.6), fill: c.stoneL, k: 1, post: blockLines('M62 63L47.4 63M55 58L54.6 63') });
  // tronco
  K.add({ d: rp([[15.8, 28], [48.2, 28], [51.6, 44], [46.4, 57], [17.6, 57], [12.4, 44]], 3), fill: c.stone, k: 1.2, post: blockLines('M14 41L50 41M20 28L19 41M44 28L45 41M32 41L31 57') });
  K.det(`<path d="M33 31L28.6 39.4L35 43.4L29.4 52.6" fill="none" stroke="${c.glow}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"/><path d="M33 31L28.6 39.4L35 43.4L29.4 52.6" fill="none" stroke="${c.glow}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M33 31L28.6 39.4L35 43.4L29.4 52.6" fill="none" stroke="${c.glowL}" stroke-width="0.5" stroke-linecap="round" stroke-linejoin="round"/>`);
  // ombros
  const sh = [[2.4, 31], [14.4, 25.4], [20, 28.6], [18.6, 41.4], [7, 43.8], [1.6, 38]];
  K.add({ d: rp(sh, 3), fill: c.stoneL, k: 1.1, post: blockLines('M4 36L16.6 33') });
  K.add({ d: rp(mirX(sh), 3), fill: c.stoneL, k: 1.1, post: blockLines('M60 36L47.4 33') });
  // musgo
  K.add({ d: sm([[3, 31.6], [6, 27.4], [12, 25.8], [15.6, 27.4], [11.4, 30], [8.8, 33.4, 1], [6.2, 31], [4.4, 34.2, 1]]), fill: c.moss, k: 0.8, w: 0.8 });
  K.add({ d: sm([[44.6, 38.6], [48, 36.2], [52, 38.8], [50.6, 42.4, 1], [47.4, 40.6], [45.6, 43.8, 1]]), fill: c.moss, k: 0.8, w: 0.8 });
  // cabeca pequena com testa pesada
  K.add({ d: rp([[23.4, 11.6], [40.6, 11.6], [42.6, 27.4], [21.4, 27.4]], 3), fill: c.stone, k: 1.1, post: blockLines('M25 24L39 24M32 12.4L31.6 16') });
  K.add({ d: rp([[22.2, 16.4], [41.8, 16.4], [42, 20.2], [22, 20.2]], 1.2), fill: c.stoneD, k: 0.8, w: 0.8 });
  K.det(`<ellipse cx="28.2" cy="22.4" rx="3.6" ry="2.6" fill="${c.glow}" opacity="0.35"/><ellipse cx="35.8" cy="22.4" rx="3.6" ry="2.6" fill="${c.glow}" opacity="0.35"/>` +
    `<path d="M25.6 22.8Q28.2 20 30.8 22.8Q28.2 24 25.6 22.8Z" fill="${c.glow}" stroke="${ink}" stroke-width="0.6" stroke-linejoin="round"/><path d="M33.2 22.8Q35.8 20 38.4 22.8Q35.8 24 33.2 22.8Z" fill="${c.glow}" stroke="${ink}" stroke-width="0.6" stroke-linejoin="round"/>` +
    `<ellipse cx="28.2" cy="22.2" rx="0.9" ry="0.7" fill="${c.glowL}"/><ellipse cx="35.8" cy="22.2" rx="0.9" ry="0.7" fill="${c.glowL}"/>` +
    `<path d="M24.6 17.2L30.6 18.4M39.4 17.2L33.4 18.4" stroke="${ink}" stroke-width="1" stroke-linecap="round" opacity="0.8"/>` +
    `<path d="M28 25.6L36 25.6" stroke="${ink}" stroke-width="0.8" stroke-linecap="round" opacity="0.7"/>`);
  K.add({ d: sm([[24, 12.4], [27.6, 8.6], [33, 9.6], [38, 8.4], [41, 12.6], [36.4, 12.2, 1], [33.6, 14.2, 1], [30, 12.4, 1], [27, 14, 1]]), fill: c.moss, k: 0.8, w: 0.8 });
  K.add({ d: sm([[24, 30], [28, 28], [32, 31, 1], [36, 28], [41, 30]]), fill: 'none', k: 0, w: 0, out: false });
  return { ST, parts: K.parts, W: 64, H: 80 };
}

// ---------------------------------------------------------------- SAIDA
const MONS = [['bog_slime', 'Slime do pântano', bogSlime], ['giant_frog', 'Sapo gigante', frog], ['cave_bat', 'Morcego da caverna', bat], ['stone_golem', 'Golem de pedra', golem]];
mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const browser = await chromium.launch();
const b64 = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const IMG = {};
for (const [id, , fn] of MONS) {
  const { ST, parts, W, H } = fn();
  const r = renderParts(parts, ST);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${filters(ST)}</defs>${r.ring + r.fills}</svg>`;
  writeFileSync(join(OUT, `${id}.svg`), svg);
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: W, height: H } });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: W, height: H }, omitBackground: true });
  await page.close();
  writeFileSync(join(OUT, `${id}.png`), buf);
  IMG[id] = { src: b64(buf), W: W * 2, H: H * 2 };
}
const read = (p) => b64(readFileSync(join(ROOT, 'assets', 'approved', p)));
const tile = read('tile/tile_grass_1.png');
const player = b64(readFileSync(join(ROOT, 'assets', 'sketches', 'personagem_papel', 'opcao_1_s.png')));
const old = (id) => read(`inimigos/${id}.png`);
const ANCH = { bog_slime: 120, giant_frog: 120, cave_bat: 120, stone_golem: 152 };
const items = [['player v4', player, 154, 230, 77, 220.8]];
for (const [id, nome] of MONS) { items.push([`${id} atual`, old(id), 128, id === 'stone_golem' ? 160 : 128, 64, ANCH[id]]); items.push([`${id}`, IMG[id].src, IMG[id].W, IMG[id].H, 64, ANCH[id]]); }
const cellW = 130;
const scene = items.map(([label, src, w, h, ax, ay], i) => {
  const cx = i * cellW + 65, ty = 300;
  return `<img src="${tile}" style="position:absolute;left:${cx - 64}px;top:${ty}px"><img src="${src}" width="${w}" height="${h}" style="position:absolute;left:${cx - ax}px;top:${ty + 32 - ay}px"><div class="cap" style="position:absolute;left:${cx - 64}px;top:${ty + 92}px;width:128px;text-align:center">${label}</div>`;
}).join('');
const row1 = MONS.map(([id, nome], i) => `<div style="position:absolute;left:${i * 240}px;top:0;text-align:center;width:232px"><img src="${IMG[id].src}" width="${IMG[id].W}" height="${IMG[id].H}" style="background:#8d919b"><div class="cap">${nome} — ${IMG[id].W}x${IMG[id].H}</div></div>`).join('');
const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div id="root" style="padding:12px;width:${cellW * items.length}px">
<div class="cap" style="font-size:13px;margin-bottom:6px">Criaturas dos biomas em recorte de papel (esboço, nada em assets/approved). Em cima: PNGs finais. Embaixo: escala 2x sobre o tile aprovado, com o jogador v4 e cada sprite atual ao lado do novo.</div>
<div style="position:relative;height:${160 + 26}px">${row1}</div>
<div style="position:relative;height:420px;margin-top:6px;background:#3a3f4a;overflow:hidden">${scene}</div>
<style>.cap{font:12px sans-serif;color:#14121c;margin-top:2px}</style></div></body></html>`;
const sheet = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: cellW * items.length + 40, height: 900 } });
await sheet.setContent(html);
await sheet.locator('#root').screenshot({ path: join(ROOT, 'assets', 'sketches', 'criaturas_papel.png') });
writeFileSync(join(OUT, 'README.md'), `# Criaturas dos biomas em recorte de papel (esboço, não aprovado)
- 4 PNGs finais, frente ou 3/4 frontal, fundo transparente, sem sombra no chão: bog_slime, giant_frog, cave_bat 128×128 px (lógico 64×64, âncora (64,120) = y 0,9375); stone_golem 128×160 px (lógico 64×80, âncora (64,152) = y 0,95). Os .svg são a fonte vetorial.
- Mesmo estilo e contorno fino dos goblins (outW 1,85, inW 0,72, ringF 'ff'); a folha ../criaturas_papel.png compara cada um com o sprite atual sobre o tile aprovado.
- Gerado por tools/sketch_sheet/criaturas_papel.mjs com papel_lib.mjs. Limites: só uma vista, sem animação nem camadas; detalhes (bolhas, verrugas, rachaduras) simplificados a 1×.
`);
await browser.close();
console.log('ok');
