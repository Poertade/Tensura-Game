// Goblins no estilo "recorte de papel" (anime baixo/atarracado, ~4-5 cabecas). Mesmo contorno corrigido dos NPCs (ringF 'ff', sem linha clara).
// Uso: node tools/sketch_sheet/goblins_papel.mjs   (precisa de `playwright` resolvivel via require)
// Saida (somente esbocos): assets/sketches/goblins_papel/<id>.png|svg e assets/sketches/goblins_papel.png
// Desenho em quadro 64x64 (pes em y=60). Batedor/hobgoblin/anciao: logico 64x64 (PNG 128x128, ancora (64,120)).
// Rei Goblin: o mesmo quadro ampliado 1,5x = logico 96x96 (PNG 192x192, ancora (96;182,4)), contorno compensado para ter a mesma espessura em pixels.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { f, mix, mirX, symList, sm, rp, scal, ellD, strand, renderParts, filters, STYLES } from './papel_lib.mjs';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'goblins_papel');
const ink = STYLES[1].ink;

// estilo por escala: a espessura final em pixels e a mesma nos 4 sprites
export const cfg = { S: null }; // retratos_papel.mjs forca a escala para manter a espessura final em pixels
const MAIN = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
const style = (S) => {
  if (cfg.S) S = cfg.S;
  const b = STYLES[1];
  return { ...b, ringF: 'ff', outW: 1.85 / S, inW: 0.72 / S, dx: b.dx / S, dy: b.dy / S, fo: { ...b.fo, freq: b.fo.freq * S, scale: (b.fo.scale / S) * 0.8 }, ff: { ...b.ff, freq: b.ff.freq * S, scale: (b.ff.scale / S) * 0.8 } };
};

function kit(ST) {
  const parts = [];
  const ink = ST.ink, iw = ST.inW;
  const add = (p) => parts.push({ k: 1, w: 1, out: true, ...p });
  const det = (post) => parts.push({ d: null, post, out: false, k: 0, w: 0 });
  const line = (d, w = 1, col = ink, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w * iw)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const dot = (x, y, r, fill, op = 1) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${fill}" opacity="${op}"/>`;
  let n = 0;
  const castShadow = (faceD, casters, dy, col) => {
    const id = `cs${++n}`;
    return `<clipPath id="${id}"><path d="${faceD}"/></clipPath><g clip-path="url(#${id})" opacity="0.8">${casters.map((d) => `<path d="${d}" transform="translate(0.5 ${dy})" fill="${col}"/>`).join('')}</g>`;
  };
  // olho pequeno (mesma construcao do jogador), centro (cx,cy), o = lado de fora, ES = escala
  const eye = (cx, cy, o, iris, irisD, ES = 0.7) => {
    const rx = 2.7, ry = 3.35, id = `ey${++n}`;
    return `<g transform="translate(${cx} ${cy}) scale(${ES}) translate(${-cx} ${-cy})"><clipPath id="${id}"><path d="${ellD(cx, cy + 0.15, rx, ry)}"/></clipPath>` +
      `<path d="${ellD(cx, cy + 0.15, rx, ry)}" fill="#f1ecd8"/>` +
      `<g clip-path="url(#${id})"><path d="${ellD(cx + o * 0.15, cy + 0.5, 2.25, 3.0)}" fill="${irisD}"/><path d="${ellD(cx + o * 0.15, cy + 1.7, 1.75, 1.7)}" fill="${iris}"/>` +
      `<path d="${ellD(cx + o * 0.1, cy + 0.6, 0.95, 1.7)}" fill="${ink}"/></g>` +
      `<path d="${ellD(cx - 0.95, cy - 1.0, 0.95, 0.95)}" fill="#fff"/><path d="${ellD(cx + 0.9, cy + 1.8, 0.45, 0.45)}" fill="#fff" opacity="0.95"/>` +
      `<path d="M${f(cx - 2.95)} ${f(cy - 0.4)}Q${f(cx)} ${f(cy - 4.9)} ${f(cx + 2.95)} ${f(cy - 0.4)}" fill="none" stroke="${ink}" stroke-width="${f(1.7 * Math.max(iw, 0.9) + 0.3)}" stroke-linecap="round"/></g>`;
  };
  const limb = (x0, y0, x1, y1, w0, w1) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    return rp([[x0 + (nx * w0) / 2, y0 + (ny * w0) / 2], [x1 + (nx * w1) / 2, y1 + (ny * w1) / 2], [x1 - (nx * w1) / 2, y1 - (ny * w1) / 2], [x0 - (nx * w0) / 2, y0 - (ny * w0) / 2]], Math.min(w0, w1) / 2.2);
  };
  // braco: ombro -> cotovelo -> mao grande (pele ou manga)
  const arm = ({ s, e, h, fill, skin, w0 = 5.4, w1 = 4.6, hr = 3.2, cuff }) => {
    add({ d: limb(s[0], s[1], e[0], e[1], w0, w1), fill });
    add({ d: limb(e[0], e[1], h[0], h[1], w1, w1 - 0.8), fill });
    if (cuff) add({ d: limb(h[0] + (e[0] - h[0]) * 0.15, h[1] + (e[1] - h[1]) * 0.15, h[0], h[1], w1 + 0.6, w1 + 0.6), fill: cuff, k: 0.6 });
    add({ d: ellD(h[0], h[1] + 0.6, hr, hr * 1.05), fill: skin, k: 0.8 });
  };
  const ears = (o) => {
    const e = [[o.x0 ?? 24.4, 10.6], [17, 8.6], [o.tipx ?? 9.2, o.tipy ?? 4.4, 1], [15, 14.4], [19.6, 17.8], [o.x0 ?? 24.4, 17.6]];
    add({ d: sm(e), fill: o.skin, k: 0.8, post: line('M21 12.6Q16 10.6 12.4 7', 0.6, ink, 0.45) });
    add({ d: sm(mirX(e)), fill: o.skin, k: 0.8, post: line('M43 12.6Q48 10.6 51.6 7', 0.6, ink, 0.45) });
    add({ d: sm([[22.8, 12.6], [17.6, 10.4], [13, 7, 1], [16, 13.6], [20.4, 15.8]]), fill: o.inner, k: 0, w: 0.5, out: false });
    add({ d: sm(mirX([[22.8, 12.6], [17.6, 10.4], [13, 7, 1], [16, 13.6], [20.4, 15.8]])), fill: o.inner, k: 0, w: 0.5, out: false });
  };
  // rosto goblin: testa larga, queixo pontudo, olhos pequenos, sobrancelha pesada, nariz pontudo, boca com presas
  const face = (o) => {
    const wf = o.wf ?? 1, cy = o.cy ?? 0;
    const P = [[32, 6], [37.6, 6.8], [40.6, 10], [40.8, 14], [38.8, 17.6], [35.6, 19.8], [32, 20.6, 1], [28.4, 19.8], [25.2, 17.6], [23.2, 14], [23.4, 10], [26.4, 6.8]].map(([x, y, c]) => [32 + (x - 32) * wf, y + cy, c]);
    const fd = sm(P);
    add({ d: fd, fill: o.skin, k: 0.9, post: (o.cast ? castShadow(fd, o.cast, 2, mix(o.skin, ST.shadeTo, 0.42)) : '') });
    const ey = 12.8 + cy, ex = 3.9 * wf + 0.2;
    det(eye(32 - ex, ey, -1, o.iris, o.irisD, o.es) + eye(32 + ex, ey, 1, o.iris, o.irisD, o.es) +
      `<path d="M${f(32 - ex - 3.2)} ${f(ey - 3.4)}L${f(32 - 1.2)} ${f(ey - 2.2)}" fill="none" stroke="${o.browC ?? ink}" stroke-width="${o.browW ?? 1.5}" stroke-linecap="round"/><path d="M${f(32 + ex + 3.2)} ${f(ey - 3.4)}L${f(32 + 1.2)} ${f(ey - 2.2)}" fill="none" stroke="${o.browC ?? ink}" stroke-width="${o.browW ?? 1.5}" stroke-linecap="round"/>`);
    add({ d: sm([[32, 13.8 + cy], [34.4, 16.8 + cy], [32, 17.6 + cy], [29.6, 16.8 + cy]]), fill: mix(o.skin, '#000', 0.06), k: 1, w: 0.7 });
    det(`<path d="M${f(32 - 4.6 * wf)} ${f(18 + cy)}Q32 ${f(20 + cy)} ${f(32 + 4.6 * wf)} ${f(18 + cy)}" fill="none" stroke="${ink}" stroke-width="1" stroke-linecap="round"/>` +
      `<path d="M${f(32 - 3.6 * wf)} ${f(18.3 + cy)}L${f(32 - 2.9 * wf)} ${f(16.4 + cy)}L${f(32 - 2 * wf)} ${f(18.9 + cy)}Z" fill="#efe6c8" stroke="${ink}" stroke-width="0.4" stroke-linejoin="round"/>` +
      `<path d="M${f(32 + 3.6 * wf)} ${f(18.3 + cy)}L${f(32 + 2.9 * wf)} ${f(16.4 + cy)}L${f(32 + 2 * wf)} ${f(18.9 + cy)}Z" fill="#efe6c8" stroke="${ink}" stroke-width="0.4" stroke-linejoin="round"/>`);
    return fd;
  };
  const legs = (o) => {
    const L = [[25.8, 41], [31.4, 41], [31.6, 56], [26.2, 56]];
    add({ d: rp(L, 1.2), fill: o.legFill ?? o.skin, k: 0.7 }); add({ d: rp(mirX(L), 1.2), fill: o.legFill ?? o.skin, k: 0.7 });
    // pes grandes
    const F = [[22.6, 56], [31.8, 56], [32.8, 59.4], [32, 60.8], [22.8, 60.8], [21.8, 58.6]];
    const foot = (pts, fill) => add({ d: rp(pts, 1.3), fill, k: 0.7 });
    foot(F, o.footFill ?? o.skin); foot(mirX(F), o.footFill ?? o.skin);
    if (!o.footFill) det(line('M25.4 58.2L25.4 60.4M28.2 58.2L28.2 60.4', 0.5, ink, 0.5) + line('M38.6 58.2L38.6 60.4M35.8 58.2L35.8 60.4', 0.5, ink, 0.5));
  };
  const studs = (list, col, r = 0.9) => list.map(([x, y]) => dot(x, y, r, col) + `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="none" stroke="${ink}" stroke-width="0.3" opacity="0.7"/>`).join('');
  return { parts, add, det, line, dot, limb, arm, ears, face, legs, castShadow, studs, ST };
}

// ---------------------------------------------------------------- BATEDOR
function scout() {
  const ST = style(1), K = kit(ST), c = { skin: '#7f9b55', inner: '#a0646a', leather: '#7a5a3c', leatherD: '#4f3a28', hood: '#4d4252', rope: '#c8b080', wood: '#8a6a48', iris: '#d9852f', irisD: '#8a4a1c', steel: '#9a9aa8' };
  // clava pequena (atras, mao direita do observador)
  K.add({ d: strand(48.6, 33, 49.6, 9, 3.2, 0.4), fill: c.wood, k: 0.6 });
  K.add({ d: ellD(49.8, 8.2, 4.6, 4.2), fill: c.wood, k: 0.8, post: K.line('M47 6.6L52.6 9.6', 0.5, ink, 0.4) });
  for (const [x, y, a] of [[49.8, 3.2, 0], [45.2, 6.2, -1], [54.4, 6.2, 1], [53.8, 11.6, 1], [45.8, 11.4, -1]]) K.add({ d: sm([[x - 1.1, y + 1.2], [x + a * 1.6, y - 1.6, 1], [x + 1.1, y + 1.2]]), fill: c.steel, k: 0.4, w: 0.7 });
  // capuz/capa de farrapos por tras
  K.add({ d: sm([[22, 12], [21.4, 20], [19.6, 30], [20.8, 36, 1], [23.4, 33], [26, 38, 1], [29, 33], [32, 32], [35, 33], [38, 38, 1], [40.6, 33], [43.2, 36, 1], [44.4, 30], [42.6, 20], [42, 12]]), fill: c.hood, k: 0.9 });
  K.legs({ skin: c.skin });
  // tunica de couro esfarrapada
  K.add({ d: `M25.2 22L38.8 22Q41 31 40.4 38L42.6 46${scal(42.6, 21.4, 46, 6, 2.4)}L23.6 38Q23 31 25.2 22Z`, fill: c.leather, post: K.line('M29 27L28 40M35 26L36.4 41', 0.55, ink, 0.4) + K.line('M26 31L30.4 32.4M33.6 36.6L38 35.4', 0.5, c.rope, 0.9) });
  K.add({ d: rp([[24, 36.6], [40, 36.6], [40.4, 39.6], [23.6, 39.6]], 0.8), fill: c.rope, k: 0.7, post: K.line('M26 36.8L26.4 39.4M30 36.8L30.4 39.4M34 36.8L34.4 39.4M38 36.8L38.4 39.4', 0.4, ink, 0.4) });
  K.add({ d: rp([[34.6, 38.6], [40.6, 38.6], [40.6, 44], [34.6, 44]], 0.9), fill: c.leatherD, k: 0.6, post: K.dot(37.6, 40.4, 0.8, '#d3a74f') });
  K.arm({ s: [24.6, 24.2], e: [21, 32.6], h: [20.6, 40.6], fill: c.skin, skin: c.skin });
  K.arm({ s: [39.4, 24.2], e: [44, 30.2], h: [48.2, 33.6], fill: c.skin, skin: c.skin });
  K.ears({ skin: c.skin, inner: c.inner });
  K.face({ skin: c.skin, iris: c.iris, irisD: c.irisD, browC: '#3b4a2a', cast: [sm([[22, 11], [22.4, 6.6], [32, 3.6], [41.6, 6.6], [42, 11], [32, 7.6]])] });
  // capuz na frente da testa
  K.add({ d: sm([[22, 13], [22, 6.6], [26.2, 2.6], [32, 1.4], [37.8, 2.6], [42, 6.6], [42, 13], [40.4, 9.6], [36, 8], [32, 7.6], [28, 8], [23.6, 9.6]]), fill: c.hood, post: K.line('M32 2.4Q31 5 32 7.4', 0.6, ink, 0.5) + K.line('M26.6 4Q25.6 7 26.4 9', 0.55, ink, 0.4) + K.line('M37.4 4Q38.4 7 37.6 9', 0.55, ink, 0.4) });
  return { ST, parts: K.parts, W: 64, S: 1 };
}

// ---------------------------------------------------------------- HOBGOBLIN
function hobgoblin() {
  const ST = style(1), K = kit(ST), c = { skin: '#78883f', inner: '#9a5a4a', leather: '#6a4a32', leatherD: '#3f2c20', iron: '#6f6e80', ironD: '#4a4a58', rust: '#8a5a3a', wood: '#7a5a3a', iris: '#c4453a', irisD: '#7a1f1c', strap: '#2e2420', cream: '#e6dcc4' };
  // clava grande apoiada no ombro (atras)
  K.add({ d: strand(46.4, 46, 51.4, 12, 5.2, 1), fill: c.wood, k: 0.6, post: K.line('M47.6 40L50 20', 0.5, ink, 0.4) });
  K.add({ d: sm([[47, 6], [51, 2.6], [57, 4.6], [59.2, 10.4], [56.6, 16.4], [50.6, 17.4], [46.4, 13]]), fill: c.wood, k: 0.8, post: K.line('M48 9Q52 7 57 9M48.6 13Q52 12 57 13.6', 0.5, ink, 0.4) });
  for (const [x, y, a, b] of [[52.4, 2.4, 0, -1], [58.4, 5.4, 1, -1], [60.4, 11.6, 1, 0], [57.6, 17.2, 1, 1], [46.2, 8, -1, -1], [45.4, 14.6, -1, 0]]) K.add({ d: sm([[x - 1.4 * (b ? 1 : 0), y - 1.4 * (a ? 1 : 0)], [x + a * 2.6, y + b * 2.6, 1], [x + 1.4 * (b ? 1 : 0), y + 1.4 * (a ? 1 : 0)]]), fill: c.iron, k: 0.4, w: 0.7 });
  K.legs({ skin: c.skin, legFill: c.leatherD, footFill: c.leather });
  K.add({ d: rp([[23.4, 49], [32, 49], [32.2, 54], [23.6, 54]], 1), fill: c.leather, k: 0.6, post: K.line('M24 51.4L31.4 51.4', 0.6, c.rust, 0.9) });
  K.add({ d: rp(mirX([[23.4, 49], [32, 49], [32.2, 54], [23.6, 54]]), 1), fill: c.leather, k: 0.6, post: K.line('M32.6 51.4L40 51.4', 0.6, c.rust, 0.9) });
  // torso largo: peitoral de couro com placas rebitadas
  K.add({ d: `M21.8 22L42.2 22Q44 32 42.4 40L43.4 47${scal(43.4, 20.6, 47, 5, 1.8)}L21.6 40Q20 32 21.8 22Z`, fill: c.leather, post: K.line('M32 24L32 46', 0.7, ink, 0.45) });
  K.add({ d: rp([[24.4, 24], [39.6, 24], [38.6, 38], [25.4, 38]], 1.4), fill: c.iron, k: 0.9, post: K.line('M32 24.4L32 37.6M25.4 31L38.6 31', 0.6, ink, 0.55) + K.studs([[26.4, 26], [37.6, 26], [26.8, 35.6], [37.2, 35.6]], '#cfc9b6', 0.8) });
  K.add({ d: rp([[22, 38.4], [42, 38.4], [42.2, 42], [21.8, 42]], 0.8), fill: c.strap, k: 0.6, post: `<path d="${rp([[30, 37.8], [34, 37.8], [34, 42.6], [30, 42.6]], 0.5)}" fill="${c.iron}" stroke="${ink}" stroke-width="${f(ST.inW * 0.8)}"/>` });
  // bracos fortes com braceletes e ombreiras de ferro
  K.arm({ s: [22.6, 25], e: [17.4, 34], h: [18.2, 43.6], fill: c.skin, skin: c.skin, w0: 7, w1: 6, hr: 3.8, cuff: c.iron });
  K.arm({ s: [41.4, 25], e: [45.8, 31.4], h: [47, 41.4], fill: c.skin, skin: c.skin, w0: 7, w1: 6, hr: 3.8, cuff: c.iron });
  K.add({ d: sm([[15.6, 24], [20.6, 20.6], [26.2, 23], [26, 29.6], [20, 30.6], [15.2, 28.4]]), fill: c.iron, k: 0.9, post: K.line('M17 25.4Q20.6 23.4 24.6 25.2', 0.5, ink, 0.5) + K.studs([[18, 27.6], [23, 27.8]], '#cfc9b6', 0.7) });
  K.add({ d: sm(mirX([[15.6, 24], [20.6, 20.6], [26.2, 23], [26, 29.6], [20, 30.6], [15.2, 28.4]])), fill: c.iron, k: 0.9, post: K.line('M47 25.4Q43.4 23.4 39.4 25.2', 0.5, ink, 0.5) + K.studs([[46, 27.6], [41, 27.8]], '#cfc9b6', 0.7) });
  K.add({ d: ellD(47.4, 41.6, 3.4, 3.4), fill: c.skin, k: 0.8 });
  K.ears({ skin: c.skin, inner: c.inner, tipx: 8, tipy: 5 });
  K.face({ skin: c.skin, wf: 1.1, iris: c.iris, irisD: c.irisD, browC: '#2f3a1c', browW: 1.9, es: 0.72, cast: [sm([[22, 11], [22.4, 6], [32, 3], [41.6, 6], [42, 11], [32, 8.2]])] });
  // capacete de ferro tosco com viseira e espigoes
  K.add({ d: sm([[22.6, 10.4], [22.8, 5.4], [27, 2], [32, 1.2], [37, 2], [41.2, 5.4], [41.4, 10.4], [38, 8.6], [32, 8], [26, 8.6]]), fill: c.iron, k: 0.9, post: K.line('M32 1.6L32 8M27 3Q26 6 26.4 8.4M37 3Q38 6 37.6 8.4', 0.55, ink, 0.55) + K.studs([[24.2, 8.2], [39.8, 8.2], [32, 3.6]], '#cfc9b6', 0.8) });
  K.add({ d: sm([[22.6, 10], [18.8, 7.6, 1], [20.6, 12]]), fill: c.cream, k: 0.5, w: 0.8 });
  K.add({ d: sm([[41.4, 10], [45.2, 7.6, 1], [43.4, 12]]), fill: c.cream, k: 0.5, w: 0.8 });
  return { ST, parts: K.parts, W: 64, S: 1 };
}

// ---------------------------------------------------------------- ANCIAO
function elder() {
  const ST = style(1), K = kit(ST), c = { skin: '#93a463', inner: '#b08a78', robe: '#6a4a5e', patch1: '#7a3a3a', patch2: '#3f5a6a', patch3: '#8a7440', patch4: '#4f6a46', wood: '#7a5a3a', beard: '#dad6c8', iris: '#cfc98a', irisD: '#8a8654', gold: '#d3a74f', rope: '#c8b080', cord: '#8a5a3a' };
  // cajado com talisma (lado esquerdo do observador)
  K.add({ d: strand(12.6, 60.4, 12.2, 4, 2.8, -1.2), fill: c.wood, k: 0.6, post: K.line('M12.4 46Q13.6 42 12.6 38M12 24Q11 20 12.4 16', 0.5, ink, 0.45) });
  K.add({ d: sm([[8.6, 5.2], [10.4, 1.2], [14.8, 0.8], [17, 4], [14.4, 6.6], [12.6, 4.4], [10.8, 6.6]]), fill: c.wood, k: 0.6 });
  K.add({ d: strand(15, 5, 15.6, 13, 0.7, 0.4), fill: c.cord, k: 0, w: 0.5, out: false });
  K.add({ d: sm([[15.6, 12], [18.6, 13.6], [18.6, 17.4], [15.6, 19.4], [12.6, 17.4], [12.6, 13.6]]), fill: c.gold, k: 0.8, post: K.line('M15.6 14L15.6 18M13.8 15.2L17.4 17.2M17.4 15.2L13.8 17.2', 0.45, '#7a1f3a', 0.95) });
  K.legs({ skin: c.skin });
  // manto de retalhos (corcunda: ombros altos, cabeca baixa)
  K.add({ d: `M22 22L42 22Q45.4 32 44 42L46 52${scal(46, 19, 52, 7, 2.6)}L20 42Q18.6 32 22 22Z`, fill: c.robe, post: K.line('M32 26L32 52', 0.7, ink, 0.4) });
  K.add({ d: rp([[24, 33], [30, 33], [30, 39.6], [24, 39.6]], 0.6), fill: c.patch1, k: 0.5, w: 0.8, post: K.line('M24.6 34.2L29.4 34.2M24.6 38.4L29.4 38.4', 0.35, ink, 0.55) });
  K.add({ d: rp([[34.6, 40.6], [41, 40.6], [41, 47], [34.6, 47]], 0.6), fill: c.patch2, k: 0.5, w: 0.8, post: K.line('M35.2 41.8L40.4 41.8M35.2 45.8L40.4 45.8', 0.35, ink, 0.55) });
  K.add({ d: rp([[23.6, 44.6], [29.6, 44.6], [29.6, 50], [23.6, 50]], 0.6), fill: c.patch3, k: 0.5, w: 0.8 });
  K.add({ d: rp([[33, 28.6], [38.4, 28.6], [38.4, 33.6], [33, 33.6]], 0.6), fill: c.patch4, k: 0.5, w: 0.8 });
  K.add({ d: rp([[22.6, 40.4], [41.4, 40.4], [41.6, 43.4], [22.4, 43.4]], 0.8), fill: c.rope, k: 0.7, post: K.dot(32, 42, 1.3, c.gold) });
  K.add({ d: sm([[19.4, 21.6], [26, 19.4], [38, 19.4], [44.6, 21.6], [45, 28], [32, 25.4], [19, 28]]), fill: mix(c.robe, '#000', 0.1), k: 0.8 });
  // bracos: esquerdo segura o cajado, direito encolhido
  K.arm({ s: [22.8, 25.2], e: [17.4, 34], h: [13.6, 37.4], fill: c.robe, skin: c.skin, hr: 3.1, cuff: mix(c.robe, '#fff', 0.15) });
  K.arm({ s: [41.2, 25.2], e: [44.6, 34], h: [42.4, 42.4], fill: c.robe, skin: c.skin, hr: 3.1, cuff: mix(c.robe, '#fff', 0.15) });
  // cabeca baixa e levemente deslocada (corcunda); orelhas longas e caidas
  const cy = 2.4;
  const eL = [[24.4, 14], [16.4, 15], [8.6, 22.4, 1], [14.4, 21.6], [20, 20.6], [24.4, 20.6]];
  K.add({ d: sm(eL), fill: c.skin, k: 0.8, post: K.line('M21 16.6Q14 17.6 10.4 21', 0.6, ink, 0.45) });
  K.add({ d: sm(mirX(eL)), fill: c.skin, k: 0.8, post: K.line('M43 16.6Q50 17.6 53.6 21', 0.6, ink, 0.45) });
  K.face({ skin: c.skin, cy, wf: 0.97, iris: c.iris, irisD: c.irisD, browC: c.beard, browW: 2.2, es: 0.66, cast: [] });
  // sobrancelhas longas, bigode ralo e barba rala (fios finos)
  K.add({ d: strand(28.2, 11.6 + cy, 21.4, 16.4 + cy, 2, 0.6), fill: c.beard, k: 0.3, w: 0.6 });
  K.add({ d: strand(35.8, 11.6 + cy, 42.6, 16.4 + cy, 2, -0.6), fill: c.beard, k: 0.3, w: 0.6 });
  K.add({ d: strand(30.4, 18.6 + cy, 24.6, 30, 2, 1.4), fill: c.beard, k: 0.3, w: 0.6 });
  K.add({ d: strand(33.6, 18.6 + cy, 39.4, 30, 2, -1.4), fill: c.beard, k: 0.3, w: 0.6 });
  K.add({ d: strand(32, 20.4 + cy, 32, 35, 3, 0.6), fill: c.beard, k: 0.3, w: 0.6 });
  K.add({ d: strand(31, 20 + cy, 28.4, 33, 1.8, 0.8), fill: c.beard, k: 0.3, w: 0.6 });
  K.add({ d: strand(33, 20 + cy, 35.8, 33, 1.8, -0.8), fill: c.beard, k: 0.3, w: 0.6 });
  // fios de cabelo no topo e faixa com contas
  K.add({ d: rp([[24.4, 9.4 + cy], [39.6, 9.4 + cy], [39.8, 11.8 + cy], [24.2, 11.8 + cy]], 0.8), fill: c.cord, k: 0.6, post: K.dot(28, 10.6 + cy, 0.9, c.gold) + K.dot(32, 10.6 + cy, 0.9, '#7a1f3a') + K.dot(36, 10.6 + cy, 0.9, c.gold) });
  K.add({ d: strand(29, 8 + cy, 25.4, 1.4 + cy, 1.6, -1), fill: c.beard, k: 0.2, w: 0.6 });
  K.add({ d: strand(32, 7.6 + cy, 31.6, 0.6 + cy, 1.6, 0.4), fill: c.beard, k: 0.2, w: 0.6 });
  K.add({ d: strand(35, 8 + cy, 38.6, 1.8 + cy, 1.6, 1), fill: c.beard, k: 0.2, w: 0.6 });
  return { ST, parts: K.parts, W: 64, S: 1 };
}

// ---------------------------------------------------------------- REI GOBLIN
function king() {
  const S = 1.5, ST = style(S), K = kit(ST), c = { skin: '#6f9048', inner: '#a0646a', fur: '#6e5a46', furD: '#4a3a2c', cape: '#7a2a3a', iron: '#6f6e80', ironD: '#4a4a58', bone: '#e2d8bc', wood: '#6a4a30', leather: '#5a3f2c', gold: '#d3a74f', iris: '#d98a2a', irisD: '#8a3a1c', belly: '#86a45a' };
  // maca grande (atras, mao direita do observador)
  K.add({ d: strand(47.6, 46, 50, 12, 3.6, 0.6), fill: c.wood, k: 0.6, post: K.line('M48.4 40L49.6 20', 0.5, ink, 0.4) });
  K.add({ d: ellD(50.4, 9.6, 6.4, 6), fill: c.iron, k: 0.9, post: K.line('M45.8 6.6Q50.4 4.6 55 6.8M45.4 12Q50.4 14 55.4 12', 0.5, ink, 0.5) });
  for (const [x, y, dx, dy] of [[50.4, 3.6, 0, -1], [56.4, 6.2, 1, -0.7], [57.2, 12.6, 1, 0.3], [53.8, 15.8, 0.7, 1], [46.2, 15.4, -0.7, 1], [44.2, 8.4, -1, -0.4]]) K.add({ d: sm([[x - 1.4 * dy, y + 1.4 * dx], [x + dx * 3.2, y + dy * 3.2, 1], [x + 1.4 * dy, y - 1.4 * dx]]), fill: c.ironD, k: 0.4, w: 0.7 });
  // capa vinho por tras
  K.add({ d: `M17 22L47 22Q51 38 50.4 56${scal(50.4, 13.6, 56, 6, 2.2)}Q12.6 38 17 22Z`, fill: c.cape, k: 0.9, post: K.line('M22 28Q19 42 18.4 54M42 28Q45 42 45.6 54', 0.6, ink, 0.4) });
  // pernas grossas com botas de couro e pes grandes
  const L = [[24.4, 41], [31.6, 41], [31.8, 55], [24.8, 55]];
  K.add({ d: rp(L, 1.2), fill: c.leather, k: 0.7 }); K.add({ d: rp(mirX(L), 1.2), fill: c.leather, k: 0.7 });
  const F = [[21.4, 54.6], [32.2, 54.6], [33.2, 59], [32.4, 60.8], [21.6, 60.8], [20.4, 58]];
  K.add({ d: rp(F, 1.4), fill: c.leather, k: 0.7, post: K.line('M21 57.4L32.4 57.4', 0.7, c.gold, 0.9) });
  K.add({ d: rp(mirX(F), 1.4), fill: c.leather, k: 0.7, post: K.line('M31.6 57.4L43 57.4', 0.7, c.gold, 0.9) });
  K.add({ d: sm([[22, 53], [24, 49.8], [26, 52], [28, 49.6], [30, 52.4], [32, 51], [32, 55.4], [22, 55.4]]), fill: c.fur, k: 0.8, w: 0.8, out: false });
  K.add({ d: sm(mirX([[22, 53], [24, 49.8], [26, 52], [28, 49.6], [30, 52.4], [32, 51], [32, 55.4], [22, 55.4]])), fill: c.fur, k: 0.8, w: 0.8, out: false });
  // torso: barrigudo, peito nu, arreio de couro e cinto largo com fivela de ferro
  K.add({ d: sm([[22, 22], [32, 21], [42, 22], [46, 28], [46.6, 36], [44.4, 45], [38, 49], [32, 49.6], [26, 49], [19.6, 45], [17.4, 36], [18, 28]]), fill: c.skin, k: 1, post: K.line('M32 30L32 36', 0.5, ink, 0.4) + K.line('M26 32Q29 34 31.4 33.6M38 32Q35 34 32.6 33.6', 0.5, ink, 0.35) + `<path d="${ellD(32, 41.4, 2.2, 1.6)}" fill="none" stroke="${ink}" stroke-width="${f(ST.inW * 0.7)}" opacity="0.45"/>` });
  K.add({ d: limb2(K, 23, 22, 40.6, 45.6, 3.2), fill: c.leather, k: 0.6, w: 0.8, post: K.studs([[28, 30], [33, 35], [37.6, 41]], c.gold, 0.7) });
  K.add({ d: rp([[19.2, 43.2], [44.8, 43.2], [45.2, 48], [18.8, 48]], 1), fill: c.leather, k: 0.8, post: `<path d="${rp([[29.2, 42.6], [34.8, 42.6], [34.8, 48.6], [29.2, 48.6]], 0.8)}" fill="${c.iron}" stroke="${ink}" stroke-width="${f(ST.inW * 0.9)}"/>` + K.dot(32, 45.6, 1.4, c.gold) });
  // manto de pele ao redor dos ombros
  const furD = sm([[13.2, 26], [14, 21], [19.4, 18.4], [26, 19.8], [32, 20.6], [38, 19.8], [44.6, 18.4], [50, 21], [50.8, 26], [47.4, 30.4, 1], [45.4, 27], [43.6, 32, 1], [41, 27.6], [39, 31, 1], [36, 26.6], [32, 30, 1], [28, 26.6], [25, 31, 1], [23, 27.6], [20.4, 32, 1], [18.6, 27], [16.6, 30.4, 1]]);
  K.add({ d: furD, fill: c.fur, k: 1, post: K.line('M17 24Q20 26.6 23 25M24 24.6Q27 27 30 25M34 25Q37 27 40 24.6M41 25Q44 26.6 47 24' , 0.6, ink, 0.5) });
  K.arm({ s: [16.4, 26], e: [12.8, 36], h: [13.4, 46.2], fill: c.skin, skin: c.skin, w0: 8, w1: 6.8, hr: 4.2, cuff: c.iron });
  K.arm({ s: [47.6, 26], e: [50.6, 33.6], h: [48.6, 43.6], fill: c.skin, skin: c.skin, w0: 8, w1: 6.8, hr: 4.2, cuff: c.iron });
  K.add({ d: ellD(48.8, 43.6, 4.2, 4.2), fill: c.skin, k: 0.8 });
  K.ears({ skin: c.skin, inner: c.inner, tipx: 6, tipy: 6, x0: 23.2 });
  const crownBand = sm([[22.4, 9.4], [22.6, 6.4], [32, 4.6], [41.4, 6.4], [41.6, 9.4], [32, 7.6]]);
  K.face({ skin: c.skin, wf: 1.18, iris: c.iris, irisD: c.irisD, browC: '#2a3a1c', browW: 2.1, es: 0.74, cast: [crownBand] });
  // presas grandes
  K.det(`<path d="M25.6 19L24.2 15.4L28 18.2Z" fill="${c.bone}" stroke="${ink}" stroke-width="0.45" stroke-linejoin="round"/><path d="M38.4 19L39.8 15.4L36 18.2Z" fill="${c.bone}" stroke="${ink}" stroke-width="0.45" stroke-linejoin="round"/>`);
  // coroa tosca: aro de ferro com espigoes de osso
  for (const [x, h, w, b] of [[24.4, 7, 2.6, -1], [28.2, 9.6, 2.8, -0.4], [32, 10.8, 3, 0], [35.8, 9.6, 2.8, 0.4], [39.6, 7, 2.6, 1]]) K.add({ d: strand(x, 6, x + b * 1.6, 6 - h, w, 0), fill: c.bone, k: 0.8, w: 0.9 });
  K.add({ d: rp([[22, 5.6], [42, 5.6], [42.2, 9.6], [21.8, 9.6]], 0.9), fill: c.iron, k: 0.9, post: K.studs([[25, 7.6], [32, 7.6], [39, 7.6]], c.gold, 0.8) + K.line('M22.4 7.6L41.6 7.6', 0.4, ink, 0.35) });
  return { ST, parts: K.parts, W: 96, S };
}
function limb2(K, x0, y0, x1, y1, w) { return K.limb(x0, y0, x1, y1, w, w); }

// ---------------------------------------------------------------- SAIDA
const MONS = [['goblin_scout', 'Batedor', scout], ['hobgoblin', 'Hobgoblin', hobgoblin], ['goblin_elder', 'Ancião', elder], ['goblin_king', 'Rei Goblin', king]];
export { scout, hobgoblin, elder, king };
if (MAIN) {
mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const browser = await chromium.launch();
const b64 = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const IMG = {};
for (const [id, , fn] of MONS) {
  const { ST, parts, W, S } = fn();
  const r = renderParts(parts, ST);
  const off = id === 'goblin_king' ? 0.8 : 0; // rei: pes em y logico 91,2 (ancora 0,95)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}"><defs>${filters(ST)}</defs><g transform="scale(${S}) translate(0 ${off})">${r.ring + r.fills}</g></svg>`;
  writeFileSync(join(OUT, `${id}.svg`), svg);
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: W, height: W } });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: W, height: W }, omitBackground: true });
  await page.close();
  writeFileSync(join(OUT, `${id}.png`), buf);
  IMG[id] = { src: b64(buf), W: W * 2 };
}
const read = (p) => b64(readFileSync(join(ROOT, 'assets', 'approved', p)));
const tile = read('tile/tile_grass_1.png'), oldGob = read('inimigos/goblin_scout.png'), oldKing = read('inimigos/goblin_king.png');
const player = b64(readFileSync(join(ROOT, 'assets', 'sketches', 'personagem_papel', 'opcao_1_s.png')));
// escala real (2x): hobgoblin x1,25 e anciao x1,1 como no jogo; pes no centro do losango do tile (64,32)
const items = [
  ['player v4', player, 154, 230, 77, 220.8, 1], ['batedor atual', oldGob, 128, 128, 64, 120, 1],
  ['goblin_scout', IMG.goblin_scout.src, 128, 128, 64, 120, 1], ['hobgoblin (x1,25)', IMG.hobgoblin.src, 128, 128, 64, 120, 1.25],
  ['goblin_elder (x1,1)', IMG.goblin_elder.src, 128, 128, 64, 120, 1.1], ['rei atual', oldKing, 192, 192, 96, 182.4, 1], ['goblin_king', IMG.goblin_king.src, 192, 192, 96, 182.4, 1],
];
const cellW = 150;
const scene = items.map(([label, src, w, h, ax, ay, k], i) => {
  const cx = i * cellW + 75, ty = 300;
  return `<img src="${tile}" style="position:absolute;left:${cx - 64}px;top:${ty}px"><img src="${src}" width="${w * k}" height="${h * k}" style="position:absolute;left:${cx - ax * k}px;top:${ty + 32 - ay * k}px"><div class="cap" style="position:absolute;left:${cx - 70}px;top:${ty + 92}px;width:140px;text-align:center">${label}</div>`;
}).join('');
const row1 = MONS.map(([id, nome], i) => `<div style="position:absolute;left:${i * 230}px;top:0;text-align:center;width:224px"><img src="${IMG[id].src}" width="${IMG[id].W}" height="${IMG[id].W}" style="background:#8d919b"><div class="cap">${nome} — ${IMG[id].W}x${IMG[id].W}</div></div>`).join('');
const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div id="root" style="padding:12px;width:${cellW * 7}px">
<div class="cap" style="font-size:13px;margin-bottom:6px">Goblins no estilo recorte de papel (esboço, nada em assets/approved). Em cima: PNGs finais. Embaixo: escala 2x sobre o tile aprovado, com o jogador v4 e os atuais.</div>
<div style="position:relative;height:${192 + 26}px">${row1}</div>
<div style="position:relative;height:420px;margin-top:6px;background:#3a3f4a;overflow:hidden">${scene}</div>
<style>.cap{font:12px sans-serif;color:#14121c;margin-top:2px}</style></div></body></html>`;
const sheet = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: cellW * 7 + 40, height: 900 } });
await sheet.setContent(html.replace('.cap{font:12px sans-serif;color:#14121c', '.cap{font:12px sans-serif;color:#14121c'));
await sheet.locator('#root').screenshot({ path: join(ROOT, 'assets', 'sketches', 'goblins_papel.png') });
writeFileSync(join(OUT, 'README.md'), `# Goblins em recorte de papel (esboço, não aprovado)
- 4 PNGs finais de frente, fundo transparente, sem sombra no chão: goblin_scout, hobgoblin e goblin_elder 128×128 px (lógico 64×64, âncora (64,120) px = y 0,9375); goblin_king 192×192 px (lógico 96×96, âncora (96; 182,4) px = y 0,95). Os .svg são a fonte vetorial.
- O jogo escala hobgoblin ×1,25 e ancião ×1,1; a folha ../goblins_papel.png mostra isso sobre o tile aprovado, com o jogador v4 e os goblins atuais.
- Proporção anime baixa (~4 cabeças), pele verde-musgo, orelhas longas, olhos pequenos; contorno fino corrigido (ringF 'ff', sem linha clara nem contorno duplo), mesma espessura em pixels nos 4.
- Gerado por tools/sketch_sheet/goblins_papel.mjs com papel_lib.mjs. Limites: só vista de frente, sem animação nem camadas; armas e cajado estão no PNG (silhueta mais larga).
`);
await browser.close();
console.log('ok');
}
