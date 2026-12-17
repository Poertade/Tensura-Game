// Chefes restantes no estilo "recorte de papel": plateau_ogre, bog_queen, ancient_golem (contorno fino dos goblins/criaturas).
// Uso: node tools/sketch_sheet/chefes_papel.mjs   (precisa de `playwright` resolvivel via require)
// Saida (somente esbocos): assets/sketches/chefes_papel/<id>.png|svg e assets/sketches/chefes_papel.png
// Desenho em quadro de 64 unidades de largura ampliado 1,75x (logico 112 de largura; PNG a 2x); contorno compensado para ter a mesma espessura em pixels.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { f, mix, mirX, sm, rp, scal, ellD, strand, renderParts, filters, STYLES } from './papel_lib.mjs';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'chefes_papel');
const ink = STYLES[1].ink;
const S = 1.75;
const style = () => { const b = STYLES[1]; return { ...b, ringF: 'ff', outW: 1.85 / S, inW: 0.72 / S, dx: b.dx / S, dy: b.dy / S, fo: { ...b.fo, freq: b.fo.freq * S, scale: (b.fo.scale / S) * 0.8 }, ff: { ...b.ff, freq: b.ff.freq * S, scale: (b.ff.scale / S) * 0.8 } }; };

function kit(ST) {
  const parts = [], iw = ST.inW;
  const add = (p) => parts.push({ k: 1, w: 1, out: true, ...p });
  const det = (post) => parts.push({ d: null, post, out: false, k: 0, w: 0 });
  const line = (d, w = 1, col = ink, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w * iw)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const dot = (x, y, r, fill, op = 1) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${fill}" opacity="${op}"/>`;
  let n = 0;
  const eye = (cx, cy, o, iris, irisD, ES = 0.72) => {
    const rx = 2.7, ry = 3.35, id = `ey${++n}`;
    return `<g transform="translate(${cx} ${cy}) scale(${ES}) translate(${-cx} ${-cy})"><clipPath id="${id}"><path d="${ellD(cx, cy + 0.15, rx, ry)}"/></clipPath>` +
      `<path d="${ellD(cx, cy + 0.15, rx, ry)}" fill="#f1ecd8"/>` +
      `<g clip-path="url(#${id})"><path d="${ellD(cx + o * 0.15, cy + 0.5, 2.25, 3.0)}" fill="${irisD}"/><path d="${ellD(cx + o * 0.15, cy + 1.7, 1.75, 1.7)}" fill="${iris}"/>` +
      `<path d="${ellD(cx + o * 0.1, cy + 0.6, 0.95, 1.7)}" fill="${ink}"/></g>` +
      `<path d="${ellD(cx - 0.95, cy - 1.0, 0.95, 0.95)}" fill="#fff"/><path d="${ellD(cx + 0.9, cy + 1.8, 0.45, 0.45)}" fill="#fff" opacity="0.95"/>` +
      `<path d="M${f(cx - 2.95)} ${f(cy - 0.4)}Q${f(cx)} ${f(cy - 4.9)} ${f(cx + 2.95)} ${f(cy - 0.4)}" fill="none" stroke="${ink}" stroke-width="${f(1.7 * Math.max(iw * S, 0.9) / S + 0.3)}" stroke-linecap="round"/></g>`;
  };
  const studs = (list, col, r = 0.9) => list.map(([x, y]) => dot(x, y, r, col) + `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="none" stroke="${ink}" stroke-width="0.25" opacity="0.7"/>`).join('');
  const limb = (x0, y0, x1, y1, w0, w1) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    return rp([[x0 + (nx * w0) / 2, y0 + (ny * w0) / 2], [x1 + (nx * w1) / 2, y1 + (ny * w1) / 2], [x1 - (nx * w1) / 2, y1 - (ny * w1) / 2], [x0 - (nx * w0) / 2, y0 - (ny * w0) / 2]], Math.min(w0, w1) / 2.2);
  };
  const bubble = (x, y, r, fill = '#d6e6a0', out = true) => add({ d: ellD(x, y, r, r), fill, k: 0, w: 0.7, out, post: `<ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.35)}" rx="${f(r * 0.28)}" ry="${f(r * 0.28)}" fill="#fff" opacity="0.9"/>` });
  // corrente: elos curtos ao longo de uma polilinha
  const chain = (pts, col) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], len = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.round(len / 2.6));
      for (let j = 0; j < steps; j++) {
        const t0 = j / steps, t1 = (j + 0.78) / steps;
        add({ d: limb(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0, x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1, 1.7, 1.7), fill: j % 2 ? mix(col, '#ffffff', 0.15) : col, k: 0.4, w: 0.7 });
      }
    }
  };
  return { parts, add, det, line, dot, eye, studs, limb, bubble, chain };
}

// ---------------------------------------------------------------- OGRO DO PLANALTO (112x112)
function ogre() {
  const ST = style(), K = kit(ST), c = { skin: '#8e8277', belly: '#aa9e8d', dark: '#5f5550', cloth: '#5e452f', clothD: '#3f2e20', stone: '#717085', iron: '#5a5a6e', tusk: '#ece2c4', wood: '#7b5b3a', woodD: '#4f3a26', eye: '#d9b442', eyeD: '#8a6a1c', gold: '#c9a24b' };
  // tacape de tronco (atras, mao direita do observador)
  K.add({ d: sm([[49.6, 49], [48.8, 35], [49.2, 21], [47.8, 9, 1], [52.4, 4.6], [58, 5.2], [61.6, 9.6, 1], [60.2, 21], [58.8, 35], [57.8, 49]]), fill: c.wood, k: 1, post: K.line('M52 12Q51 28 52.6 44M57 12Q58 28 56.6 44', 0.6, ink, 0.4) + K.dot(53, 25, 1.5, c.woodD, 0.9) + K.dot(56.6, 36, 1.2, c.woodD, 0.9) });
  K.add({ d: ellD(54.8, 6.8, 6.8, 2.6), fill: mix(c.wood, '#ffffff', 0.18), k: 0.6, w: 0.8, post: K.line('M50 6.8Q54.8 5.4 59.6 6.8', 0.4, ink, 0.4) });
  for (const [x, y, a] of [[48.2, 14, -1], [61, 15, 1], [60.4, 27, 1], [48.8, 28, -1]]) K.add({ d: sm([[x, y - 1.4], [x + a * 3.2, y, 1], [x, y + 1.4]]), fill: '#8a8a98', k: 0.4, w: 0.7 });
  // pernas e pes
  const leg = [[17.4, 46], [30, 46], [30.4, 58.6], [15.6, 58.6]];
  K.add({ d: rp(leg, 2), fill: c.skin, k: 1 }); K.add({ d: rp(mirX(leg), 2), fill: c.skin, k: 1 });
  const foot = [[12.6, 56.4], [31, 56.4], [32.4, 60], [31.6, 61], [12, 61], [11.4, 59]];
  K.add({ d: rp(foot, 1.6), fill: c.dark, k: 0.8, post: K.line('M17 58.4L17 60.8M22 58.4L22 60.8M27 58.4L27 60.8', 0.5, ink, 0.45) });
  K.add({ d: rp(mirX(foot), 1.6), fill: c.dark, k: 0.8, post: K.line('M47 58.4L47 60.8M42 58.4L42 60.8M37 58.4L37 60.8', 0.5, ink, 0.45) });
  // corpo enorme
  K.add({ d: sm([[8, 38], [10, 26], [18, 19.4], [32, 17.4], [46, 19.4], [54, 26], [56, 38], [52, 50], [44, 56], [32, 58], [20, 56], [12, 50]]), fill: c.skin, k: 1.3, post: K.line('M22 24Q27 28 32 27Q37 28 42 24', 0.5, ink, 0.35) });
  K.add({ d: ellD(32, 42.4, 13.4, 12.4), fill: c.belly, k: 1, w: 0.8, post: K.line('M20.6 40Q32 46.4 43.4 40', 0.5, ink, 0.35) + K.line('M30.4 42.6Q32 44.4 33.6 42.6', 0.6, ink, 0.5) + K.line('M38 36.4L41 41.4M39.4 35.4L41.4 38.4', 0.5, ink, 0.45) });
  // tanga e cinto
  K.add({ d: `M16.6 48L47.4 48L49 56${scal(49, 15, 56, 8, 1.8)}Z`, fill: c.cloth, k: 1, post: K.line('M20 52L21 56M26 52L26.6 56M32 52L32 56M38 52L37.4 56M44 52L43 56', 0.5, ink, 0.35) });
  K.add({ d: rp([[15, 46], [49, 46], [49.4, 50], [14.6, 50]], 1.2), fill: c.clothD, k: 0.8, post: K.studs([[20, 48], [27, 48], [37, 48], [44, 48]], c.gold, 0.9) + `<path d="${sm([[30, 45.4], [34, 45.4], [34.6, 49], [32, 51.2], [29.4, 49]])}" fill="${c.tusk}" stroke="${ink}" stroke-width="${f(ST.inW * 0.9)}"/>` });
  // correntes e ombreira de pedra (lado esquerdo do observador)
  K.chain([[13, 29], [19, 36], [26, 41], [32, 45.6]], c.iron);
  K.chain([[51, 29], [45, 35], [39, 40.4], [33, 45.6]], c.iron);
  // bracos
  K.add({ d: K.limb(12.6, 26, 7.8, 38, 11.6, 10), fill: c.skin, k: 1.1 });
  K.add({ d: K.limb(7.8, 38, 8.6, 49, 10, 8.6), fill: c.skin, k: 1.1 });
  K.add({ d: ellD(8.8, 51.4, 6.2, 6), fill: c.skin, k: 1, post: K.line('M5 50.4L8.6 52.4M7.6 47.8L11 51.6', 0.5, ink, 0.45) });
  K.add({ d: K.limb(51.4, 26, 57.6, 34, 11.6, 10), fill: c.skin, k: 1.1 });
  K.add({ d: K.limb(57.6, 34, 55, 42.6, 10, 8.8), fill: c.skin, k: 1.1 });
  K.add({ d: ellD(54.2, 44.4, 6, 5.6), fill: c.skin, k: 1, post: K.line('M49.4 43.4L58.8 43.4M50 46.2L58.4 46.2', 0.5, ink, 0.45) });
  K.add({ d: rp([[1.6, 20], [14.6, 15.4], [23, 21], [21.4, 32.6], [6.6, 34.6], [0.6, 28]], 2.6), fill: c.stone, k: 1.2, post: K.line('M5 22L12 26.6L9.6 32M17 20L15.6 26', 0.6, ink, 0.55) + K.studs([[6, 24.6], [17, 22.6], [18.6, 29.4]], '#cfc9b6', 1) });
  K.add({ d: sm([[44, 22], [51, 19], [58, 23.4], [57.4, 29.6], [50, 31], [44.4, 28]]), fill: c.skin, k: 1, w: 0.9, out: false });
  // cabeca pequena e pesada
  K.add({ d: ellD(20.4, 17, 2.8, 3.2), fill: c.skin, k: 0.8, w: 0.8 }); K.add({ d: ellD(43.6, 17, 2.8, 3.2), fill: c.skin, k: 0.8, w: 0.8 });
  K.add({ d: strand(38, 10, 43.4, 1.8, 4.6, -1.8), fill: c.tusk, k: 0.8, w: 0.9, post: K.line('M39.6 8L42 4', 0.45, ink, 0.4) });
  K.add({ d: strand(24.6, 9.4, 22, 3, 2, -0.4), fill: '#2f2a30', k: 0.4, w: 0.7 }); K.add({ d: strand(28, 8.6, 27, 2.4, 2, 0), fill: '#2f2a30', k: 0.4, w: 0.7 });
  const face = sm([[32, 7.6], [38.6, 8.6], [42.6, 12.6], [43.2, 18], [40.4, 23.2], [36, 26.2], [32, 26.8, 1], [28, 26.2], [23.6, 23.2], [20.8, 18], [21.4, 12.6], [25.4, 8.6]]);
  K.add({ d: face, fill: c.skin, k: 1, w: 1 });
  K.add({ d: sm([[22.4, 12.6], [28, 10.8], [32, 11.8], [36, 10.8], [41.6, 12.6], [41.2, 14.2], [32, 13.2], [22.8, 14.2]]), fill: mix(c.skin, '#000000', 0.3), k: 0.8, w: 0.8 });
  K.add({ d: sm([[32, 15.6], [35.2, 19.4], [34, 21.4], [32, 20.8], [30, 21.4], [28.8, 19.4]]), fill: mix(c.skin, '#000000', 0.12), k: 0.8, w: 0.7 });
  K.det(K.eye(27.2, 16.4, -1, c.eye, c.eyeD, 0.68) + K.eye(36.8, 16.4, 1, c.eye, c.eyeD, 0.68));
  K.add({ d: sm([[24.4, 21.6], [32, 23.6], [39.6, 21.6], [38.4, 25.6], [32, 27.6], [25.6, 25.6]]), fill: c.belly, k: 0.7, w: 0.8, post: `<path d="M25.4 22.6Q32 25.4 38.6 22.6" fill="none" stroke="${ink}" stroke-width="${f(ST.inW * 1.2)}" stroke-linecap="round"/>` });
  K.add({ d: sm([[26, 24], [24.6, 15.6, 1], [29, 23]]), fill: c.tusk, k: 0.8, w: 0.8 }); K.add({ d: sm([[38, 24], [39.4, 15.6, 1], [35, 23]]), fill: c.tusk, k: 0.8, w: 0.8 });
  K.det(K.line('M24.6 12.4L30 13.6M39.4 12.4L34 13.6', 0.9, ink, 0.6));
  return { ST, parts: K.parts, W: 112, H: 112 };
}

// ---------------------------------------------------------------- RAINHA DO PANTANO (112x96)
function queen() {
  const ST = style(), K = kit(ST), c = { skin: '#587f5c', skinD: '#3e5f46', belly: '#c3d092', cloak: '#2f5240', cloakL: '#3f6a50', root: '#5a4328', rootL: '#7a5c38', mud: '#56522f', reed: '#6b8a3a', cat: '#6b4a30', bone: '#e6dcbc', gold: '#c9a24b', tox: '#c8e060', toxD: '#7a9a2a', eye: '#d6dc4a', eyeD: '#7a7a1c' };
  // trono de raizes retorcidas (atras)
  const root = [[3, 52], [0.8, 36], [3, 18], [9.6, 6, 1], [10.2, 18], [8.4, 34], [11.4, 52]];
  K.add({ d: sm(root), fill: c.root, k: 1.1, post: K.line('M5 44Q3.6 30 6 18', 0.6, ink, 0.45) });
  K.add({ d: sm(mirX(root)), fill: c.root, k: 1.1, post: K.line('M59 44Q60.4 30 58 18', 0.6, ink, 0.45) });
  K.add({ d: sm([[10, 50], [8, 38], [11, 26], [17, 18, 1], [16, 28], [15, 40], [17, 51]]), fill: c.rootL, k: 1, w: 0.9 });
  K.add({ d: sm(mirX([[10, 50], [8, 38], [11, 26], [17, 18, 1], [16, 28], [15, 40], [17, 51]])), fill: c.rootL, k: 1, w: 0.9 });
  // manto de algas atras do corpo
  const cl = [[15, 22], [8.4, 30], [4.6, 42], [6, 51, 1], [10, 45], [12.8, 52, 1], [17, 44], [20.6, 38], [21, 26]];
  K.add({ d: sm(cl), fill: c.cloak, k: 1, post: K.line('M10 32Q7.4 40 8 48M15 32Q13.6 40 14.6 47', 0.5, c.cloakL, 0.8) });
  K.add({ d: sm(mirX(cl)), fill: c.cloak, k: 1, post: K.line('M54 32Q56.6 40 56 48M49 32Q50.4 40 49.4 47', 0.5, c.cloakL, 0.8) });
  // corpo e barriga
  K.add({ d: sm([[15.6, 34], [21.6, 27], [32, 24.6], [42.4, 27], [48.4, 34], [50, 43], [45.6, 50], [32, 52.4], [18.4, 50], [14, 43]]), fill: c.skin, k: 1.2 });
  K.add({ d: sm([[22, 38], [32, 35.4], [42, 38], [43, 45.6], [38, 51], [32, 52], [26, 51], [21, 45.6]]), fill: c.belly, k: 0.9, w: 0.8, post: K.line('M24 42Q32 45 40 42M25 46.4Q32 49 39 46.4', 0.5, ink, 0.35) + K.dot(28, 40.4, 0.9, c.toxD, 0.8) + K.dot(36, 44, 1.1, c.toxD, 0.8) + K.dot(31, 48.4, 0.8, c.toxD, 0.8) });
  // base de lodo e bolhas
  K.add({ d: sm([[1.6, 50], [8, 47], [22, 48.6], [32, 47], [44, 48.6], [56, 47], [62.6, 50], [60, 53.4], [40, 54.6], [24, 54.6], [4, 53.6]]), fill: c.mud, k: 1, post: K.line('M8 51Q14 49.6 20 51M42 51.4Q50 50 56 51.4', 0.5, ink, 0.35) });
  // bracos: esquerdo sobre a barriga, direito segura o cetro de junco com orbe toxico
  K.add({ d: strand(53.6, 52, 53.2, 7, 2.6, -0.6), fill: c.reed, k: 0.8, w: 0.9, post: K.line('M53.4 30L53.4 46', 0.4, ink, 0.3) });
  K.add({ d: K.limb(17, 33, 19.6, 43.4, 6.4, 5.4), fill: c.skin, k: 1 });
  K.add({ d: sm([[15.6, 42.6], [24, 42.4], [25.4, 46.6], [22.6, 48.2], [20, 47], [17.4, 48.4], [14.6, 46]]), fill: c.skin, k: 0.9, post: K.line('M17.6 46.4L17.6 48M20.4 46.4L20.4 48M23 46.4L23.2 48', 0.45, ink, 0.45) });
  K.add({ d: K.limb(46.6, 33, 52.6, 34, 6.4, 5.4), fill: c.skin, k: 1 });
  K.add({ d: ellD(53.2, 33.8, 3.6, 3.4), fill: c.skin, k: 0.9, post: K.line('M50.6 31.6L55.8 31.6M50.6 35.6L55.8 35.6', 0.45, ink, 0.45) });
  K.add({ d: ellD(53.6, 6.4, 4.6, 4.6), fill: c.tox, k: 0.7, w: 0.8, post: `<ellipse cx="52.2" cy="4.8" rx="1.3" ry="1.3" fill="#fff" opacity="0.8"/>` + K.dot(55, 8, 0.8, c.toxD, 0.7) });
  // cabeca de sapo imponente
  K.add({ d: ellD(18.6, 10.6, 5.4, 5.4), fill: c.skin, k: 1 }); K.add({ d: ellD(45.4, 10.6, 5.4, 5.4), fill: c.skin, k: 1 });
  K.add({ d: sm([[9, 21], [12, 14], [20, 11.4], [32, 10.6], [44, 11.4], [52, 14], [55, 21], [51, 28], [41, 31.4], [32, 32], [23, 31.4], [13, 28]]), fill: c.skin, k: 1.2, post: K.dot(14.6, 21.4, 1.1, c.skinD, 0.8) + K.dot(49.4, 22.4, 1.3, c.skinD, 0.8) + K.dot(20, 28, 0.8, c.skinD, 0.8) });
  K.det(K.eye(18.6, 11.4, -1, c.eye, c.eyeD, 0.74) + K.eye(45.4, 11.4, 1, c.eye, c.eyeD, 0.74) +
    `<path d="M13 22.6Q22 28.8 32 27Q42 28.8 51 22.6" fill="none" stroke="${ink}" stroke-width="${f(ST.inW * 1.3)}" stroke-linecap="round"/><path d="M29.6 27.2L30.4 30.6L31.8 27.4Z" fill="${c.bone}" stroke="${ink}" stroke-width="0.3" stroke-linejoin="round"/>` +
    K.dot(29.6, 19.4, 0.7, ink, 0.8) + K.dot(34.4, 19.4, 0.7, ink, 0.8) + K.line('M13.6 19.4L16.6 18.4M50.4 19.4L47.4 18.4', 0.9, ink, 0.6));
  // coroa de juncos e ossos
  for (const [x, h, b, cat] of [[24.4, 10, -2.2, true], [28.4, 12, -1, false], [32, 12.8, 0, true], [35.6, 12, 1, false], [39.6, 10, 2.2, true]]) {
    K.add({ d: strand(x, 11, x + b * 1.4, 11 - h, 1.9, 0), fill: c.reed, k: 0.7, w: 0.8 });
    if (cat) K.add({ d: sm([[x + b * 1.4 - 1.5, 4.6 + (12 - h) * 0.2], [x + b * 1.4, 0.6 + (12 - h) * 0.2], [x + b * 1.4 + 1.5, 4.6 + (12 - h) * 0.2], [x + b * 1.4, 7 + (12 - h) * 0.2]]), fill: c.cat, k: 0.8, w: 0.8 });
  }
  for (const x of [26.4, 37.6]) K.add({ d: strand(x, 11, x + (x < 32 ? -1.2 : 1.2), 5, 2.2, 0), fill: c.bone, k: 0.7, w: 0.8 });
  K.add({ d: rp([[21, 10.4], [43, 10.4], [43.4, 13.6], [20.6, 13.6]], 1), fill: c.root, k: 0.8, post: K.studs([[25, 12], [39, 12]], c.gold, 0.8) + `<path d="${sm([[30.6, 11.4], [32, 9.6], [33.4, 11.4], [32, 14]])}" fill="${c.tox}" stroke="${ink}" stroke-width="${f(ST.inW * 0.8)}"/>` });
  // veneno: bolhas e vapor
  K.det(`<path d="M3 36Q7 31 5 26Q9 30 8 36Z" fill="${c.tox}" opacity="0.28"/><path d="M60 40Q56 35 58 30Q54 34 56 40Z" fill="${c.tox}" opacity="0.28"/>`);
  K.bubble(5.4, 22, 2.4, c.tox); K.bubble(58, 18, 2, c.tox); K.bubble(9, 12, 1.5, c.tox); K.bubble(60.6, 29, 1.4, c.tox); K.bubble(10, 46, 2, '#d6e6a0'); K.bubble(54, 44.6, 1.6, '#d6e6a0'); K.bubble(26, 50.4, 1.2, '#d6e6a0', false);
  return { ST, parts: K.parts, W: 112, H: 96 };
}

// ---------------------------------------------------------------- GOLEM ANCIAO (112x128)
function golem() {
  const ST = style(), K = kit(ST), c = { stone: '#5f5d72', stoneL: '#7a788f', stoneD: '#47455a', moss: '#587a3c', mossL: '#79a04c', cry: '#86bcec', cryD: '#4f86c4', cryL: '#d6efff', glow: '#7fd6e8' };
  const bl = (d) => K.line(d, 0.6, ink, 0.45);
  // pernas e pes
  const leg = [[17, 47], [30.6, 47], [31, 66], [15.4, 66]];
  K.add({ d: rp(leg, 2), fill: c.stone, k: 1, post: bl('M16.4 57L30.8 57M24 47L24.4 57') });
  K.add({ d: rp(mirX(leg), 2), fill: c.stone, k: 1, post: bl('M47.6 57L33.2 57M40 47L39.6 57') });
  const ft = [[11.6, 64], [31.8, 64], [32.6, 69.8], [10.6, 69.8]];
  K.add({ d: rp(ft, 2), fill: c.stoneL, k: 0.9 }); K.add({ d: rp(mirX(ft), 2), fill: c.stoneL, k: 0.9 });
  // bracos monumentais e punhos gigantes
  const arm = [[0.8, 30], [13.4, 30], [15, 52], [0.4, 54]];
  K.add({ d: rp(arm, 3), fill: c.stone, k: 1, post: bl('M1 41L14 41M7 30L7.6 41') });
  K.add({ d: rp(mirX(arm), 3), fill: c.stone, k: 1, post: bl('M63 41L50 41M57 30L56.4 41') });
  const fist = [[0, 50], [16.6, 49], [18.6, 62], [9.6, 67.4], [0, 62.6]];
  K.add({ d: rp(fist, 2.6), fill: c.stoneL, k: 1, post: bl('M1 56L17 55.6M9 50L9.4 56') + K.line('M3 59L8 63', 0.5, c.glow, 0.9) });
  K.add({ d: rp(mirX(fist), 2.6), fill: c.stoneL, k: 1, post: bl('M63 56L47 55.6M55 50L54.6 56') + K.line('M61 59L56 63', 0.5, c.glow, 0.9) });
  // tronco com nucleo de cristal e runas
  K.add({ d: rp([[14, 21], [50, 21], [55, 36], [48, 50], [16, 50], [9, 36]], 3), fill: c.stone, k: 1.2, post: bl('M11 36L53 36M19 21L18 36M45 21L46 36M32 36L32 50') });
  K.add({ d: rp([[20, 44], [44, 44], [44.4, 48.6], [19.6, 48.6]], 1.2), fill: c.stoneD, k: 0.8, w: 0.8 });
  K.add({ d: sm([[32, 23.4, 1], [40.4, 32.6, 1], [32, 42, 1], [23.6, 32.6, 1]]), fill: c.cry, k: 0.9, post: `<path d="M32 23.4L40.4 32.6L32 42Z" fill="${c.cryD}" opacity="0.45"/>` + K.line('M32 23.4L32 42M23.6 32.6L40.4 32.6', 0.5, c.cryL, 0.8) });
  K.det(`<path d="M32 23.4L40.4 32.6L32 42L23.6 32.6Z" fill="none" stroke="${c.glow}" stroke-width="2.4" opacity="0.3" stroke-linejoin="round"/>` +
    K.line('M18 26L18 24L20.4 24M46 26L46 24L43.6 24M18 41L18 43L20.4 43M46 41L46 43L43.6 43', 0.8, c.glow, 0.95) +
    K.line('M14 32L14 36M12 34L16 34M50 32L50 36M48 34L52 34M24 46.4L26 46.4M31 46.4L33 46.4M38 46.4L40 46.4', 0.9, c.glow, 0.95));
  // ombros enormes com cristais
  const sh = [[0.8, 28], [12, 19], [21, 22], [20, 36], [5, 39], [0.2, 33]];
  const crystal = (x, y, w, h, t) => K.add({ d: sm([[x - w / 2, y], [x - w * 0.32, y - h * 0.72, 1], [x + t, y - h, 1], [x + w * 0.34, y - h * 0.7, 1], [x + w / 2, y]]), fill: c.cry, k: 0.9, w: 0.9, post: K.line(`M${x} ${y}L${x + t * 0.6} ${y - h * 0.9}`, 0.4, c.cryL, 0.9) + `<path d="M${x} ${y}L${x + t} ${y - h}L${x + w / 2} ${y}Z" fill="${c.cryD}" opacity="0.4"/>` });
  crystal(4.6, 24, 4.4, 12, -1); crystal(9, 20, 4.8, 14, 0.4); crystal(14.4, 20, 4, 10, 1);
  crystal(59.4, 24, 4.4, 12, 1); crystal(55, 20, 4.8, 14, -0.4); crystal(49.6, 20, 4, 10, -1);
  K.add({ d: rp(sh, 3), fill: c.stoneL, k: 1.2, post: bl('M2 31L19 29M8 22L10 35') });
  K.add({ d: rp(mirX(sh), 3), fill: c.stoneL, k: 1.2, post: bl('M62 31L45 29M56 22L54 35') });
  K.add({ d: sm([[1.8, 29], [5, 24.6], [11, 22.4], [16, 24.2], [12, 27], [9.6, 31, 1], [7, 28], [4.4, 32, 1]]), fill: c.moss, k: 0.8, w: 0.8 });
  K.add({ d: sm([[46, 47], [50, 44.4], [54, 46.8], [52.4, 50.4, 1], [49, 48.6], [47, 51.6, 1]]), fill: c.moss, k: 0.8, w: 0.8 });
  K.add({ d: sm([[10.4, 62], [13.6, 60], [17, 63], [15, 66, 1], [12, 64.6]]), fill: c.mossL, k: 0.6, w: 0.7 });
  // cabeca pequena com crista
  K.add({ d: rp([[24, 6.4], [40, 6.4], [42.4, 20.4], [21.6, 20.4]], 3), fill: c.stone, k: 1.1, post: bl('M25 17L39 17M32 7L31.6 11') });
  K.add({ d: rp([[22.6, 10.6], [41.4, 10.6], [41.8, 14.2], [22.2, 14.2]], 1.2), fill: c.stoneD, k: 0.8, w: 0.8 });
  K.det(`<ellipse cx="28" cy="15.8" rx="3.4" ry="2.4" fill="${c.glow}" opacity="0.35"/><ellipse cx="36" cy="15.8" rx="3.4" ry="2.4" fill="${c.glow}" opacity="0.35"/>` +
    `<path d="M25.4 16.2Q28 13.6 30.6 16.2Q28 17.4 25.4 16.2Z" fill="${c.glow}" stroke="${ink}" stroke-width="0.5" stroke-linejoin="round"/><path d="M33.4 16.2Q36 13.6 38.6 16.2Q36 17.4 33.4 16.2Z" fill="${c.glow}" stroke="${ink}" stroke-width="0.5" stroke-linejoin="round"/>` +
    `<ellipse cx="28" cy="15.6" rx="0.8" ry="0.6" fill="${c.cryL}"/><ellipse cx="36" cy="15.6" rx="0.8" ry="0.6" fill="${c.cryL}"/><path d="M28.6 19L35.4 19" stroke="${ink}" stroke-width="0.7" stroke-linecap="round" opacity="0.7"/>`);
  K.add({ d: sm([[24.4, 7.6], [28, 4.2], [33, 5], [38, 4], [41, 8], [36.4, 7.6, 1], [33.4, 9.4, 1], [30, 8, 1], [27, 9.2, 1]]), fill: c.moss, k: 0.8, w: 0.8 });
  K.add({ d: sm([[30, 6.4], [31.2, 1.4, 1], [33, 6.4]]), fill: c.cry, k: 0.6, w: 0.8 });
  return { ST, parts: K.parts, W: 112, H: 128 };
}

// ---------------------------------------------------------------- SAIDA
const MONS = [['plateau_ogre', 'Ogro do planalto', ogre], ['bog_queen', 'Rainha do Pântano', queen], ['ancient_golem', 'Golem Ancião', golem]];
mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const browser = await chromium.launch();
const b64 = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const IMG = {};
for (const [id, , fn] of MONS) {
  const { ST, parts, W, H } = fn();
  const r = renderParts(parts, ST);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${filters(ST)}</defs><g transform="scale(${S})">${r.ring + r.fills}</g></svg>`;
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
const kingNew = b64(readFileSync(join(ROOT, 'assets', 'sketches', 'goblins_papel', 'goblin_king.png')));
const ANCH = { plateau_ogre: [112, 212.8], bog_queen: [112, 182.4], ancient_golem: [112, 243.2] };
const items = [['player v4', player, 154, 230, 77, 220.8], ['goblin_king novo', kingNew, 192, 192, 96, 182.4]];
for (const [id] of MONS) { const a = ANCH[id]; items.push([`${id} atual`, read(`inimigos/${id}.png`), IMG[id].W, IMG[id].H, a[0], a[1]]); items.push([id, IMG[id].src, IMG[id].W, IMG[id].H, a[0], a[1]]); }
const cellW = 232;
const scene = items.map(([label, src, w, h, ax, ay], i) => {
  const cx = i * cellW + 116, ty = 260;
  return `<img src="${tile}" style="position:absolute;left:${cx - 64}px;top:${ty}px"><img src="${src}" width="${w}" height="${h}" style="position:absolute;left:${cx - ax}px;top:${ty + 32 - ay}px"><div class="cap" style="position:absolute;left:${cx - 100}px;top:${ty + 92}px;width:200px;text-align:center">${label}</div>`;
}).join('');
const row1 = MONS.map(([id, nome], i) => `<div style="position:absolute;left:${i * 300}px;top:0;text-align:center;width:290px"><img src="${IMG[id].src}" width="${IMG[id].W}" height="${IMG[id].H}" style="background:#8d919b"><div class="cap">${nome} — ${IMG[id].W}x${IMG[id].H}</div></div>`).join('');
const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div id="root" style="padding:12px;width:${cellW * items.length}px">
<div class="cap" style="font-size:13px;margin-bottom:6px">Chefes restantes em recorte de papel (esboço, nada em assets/approved). Em cima: PNGs finais. Embaixo: escala 2x sobre o tile aprovado, com o jogador v4, o Rei Goblin novo e cada chefe atual ao lado do novo.</div>
<div style="position:relative;height:${256 + 26}px">${row1}</div>
<div style="position:relative;height:390px;margin-top:6px;background:#3a3f4a;overflow:hidden">${scene}</div>
<style>.cap{font:12px sans-serif;color:#14121c;margin-top:2px}</style></div></body></html>`;
const sheet = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: cellW * items.length + 40, height: 1000 } });
await sheet.setContent(html);
await sheet.locator('#root').screenshot({ path: join(ROOT, 'assets', 'sketches', 'chefes_papel.png') });
writeFileSync(join(OUT, 'README.md'), `# Chefes restantes em recorte de papel (esboço, não aprovado)
- 3 PNGs finais, frente/3-4 frontal, fundo transparente, sem sombra no chão: plateau_ogre 224×224 px (lógico 112×112, âncora (112; 212,8) = y 0,95); bog_queen 224×192 (112×96, âncora (112; 182,4)); ancient_golem 224×256 (112×128, âncora (112; 243,2)). Os .svg são a fonte vetorial.
- Mesmo estilo e contorno fino dos goblins/criaturas (outW 1,85 e inW 0,72 em px finais, ringF 'ff'); desenho em quadro de 64 unidades ampliado 1,75×. A folha ../chefes_papel.png compara cada chefe com o atual sobre o tile aprovado.
- Gerado por tools/sketch_sheet/chefes_papel.mjs com papel_lib.mjs. Limites: só uma vista, sem animação nem camadas; detalhes finos (correntes, runas, bolhas) simplificados a 1×.
`);
await browser.close();
console.log('ok');
