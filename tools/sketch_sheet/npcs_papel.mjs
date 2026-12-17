// NPCs da vila no estilo "recorte de papel" do jogador v4 (anime alto, contorno fino irregular, cores chapadas, 1 faixa de sombra cel).
// Uso: node tools/sketch_sheet/npcs_papel.mjs   (precisa de `playwright` resolvivel via require)
// Saida (somente esbocos): assets/sketches/npcs_papel/<id>.png (154x230, pes em (77; 220,8), sem sombra no chao), assets/sketches/npcs_papel.png
// Reusa as funcoes e a paleta de papel_lib.mjs (copiadas de personagem_papel.mjs). Sprite unico de frente, cores finais (sem tinta por camada).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { f, mix, mirX, symList, sm, rp, scal, ellD, strand, faceScale, renderParts, wrap, STYLES, LW, LH, PW, PH } from './papel_lib.mjs';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'npcs_papel');
let ST = { ...STYLES[1], ringF: 'ff', outW: 2.3 }; // contorno grosso usa o mesmo deslocamento do preenchimento: sem fresta nem segundo contorno
let ink = ST.ink, iw = ST.inW;
// permite reaproveitar os construtores em outro gerador (retratos_papel.mjs) com outro estilo/escala
export const setStyle = (s) => { ST = s; ink = s.ink; iw = s.inW; };
const MAIN = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

// ---------------------------------------------------------------- KIT
function kit() {
  const parts = [];
  const add = (p) => parts.push({ k: 1, w: 1, out: true, ...p });
  const det = (post) => parts.push({ d: null, post, out: false, k: 0, w: 0 });
  const line = (d, w = 1, col = ink, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w * iw)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const dot = (x, y, r, fill, op = 1) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${fill}" opacity="${op}"/>`;
  let n = 0;
  const castShadow = (faceD, casters, dy, col) => {
    const id = `cs${++n}`;
    return `<clipPath id="${id}"><path d="${faceD}"/></clipPath><g clip-path="url(#${id})" opacity="0.8">${casters.map((d) => `<path d="${d}" transform="translate(0.7 ${dy})" fill="${col}"/>`).join('')}</g>`;
  };
  const eye = (cx, cy, o, iris, irisD, sx = 1) => {
    const rx = 2.7 * sx, ry = 3.35, ES = ST.eyeScale ?? 1, id = `ey${++n}`;
    const lidW = ST.lidW ?? (1.45 * Math.max(iw, 0.9) + 0.3); // pálpebra; retratos passam ST.lidW compensado pela escala
    return `<g transform="translate(${cx} ${cy}) scale(${ES}) translate(${-cx} ${-cy})"><clipPath id="${id}"><path d="${ellD(cx, cy + 0.15, rx, ry)}"/></clipPath>` +
      `<path d="${ellD(cx, cy + 0.15, rx, ry)}" fill="#f4efe9"/>` +
      `<g clip-path="url(#${id})"><path d="${ellD(cx + o * 0.15 * sx, cy + 0.5, 2.25 * sx, 3.0)}" fill="${irisD}"/>` +
      `<path d="${ellD(cx + o * 0.15 * sx, cy + 1.7, 1.75 * sx, 1.7)}" fill="${iris}"/>` +
      `<path d="${ellD(cx + o * 0.1 * sx, cy + 0.6, 0.95 * sx, 1.7)}" fill="${ink}"/></g>` +
      `<path d="${ellD(cx - 0.95 * sx, cy - 1.0, 0.95 * sx, 0.95)}" fill="#fff"/><path d="${ellD(cx + 0.9 * sx, cy + 1.8, 0.45 * sx, 0.45)}" fill="#fff" opacity="0.95"/>` +
      `<path d="M${f(cx - 2.95 * sx)} ${f(cy - 0.4)}Q${f(cx)} ${f(cy - 4.9)} ${f(cx + 2.95 * sx)} ${f(cy - 0.4)}" fill="none" stroke="${ink}" stroke-width="${f(lidW)}" stroke-linecap="round"/>` +
      `<path d="M${f(cx + o * 2.7 * sx)} ${f(cy - 0.6)}l${f(o * 1.25)} -1.2" stroke="${ink}" stroke-width="${f((0.9 * lidW) / 1.605)}" stroke-linecap="round"/></g>`;
  };
  const brow = (d, col, w = 0.95) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity="0.92"/>`;
  const limb = (x0, y0, x1, y1, w0, w1) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    return rp([[x0 + (nx * w0) / 2, y0 + (ny * w0) / 2], [x1 + (nx * w1) / 2, y1 + (ny * w1) / 2], [x1 - (nx * w1) / 2, y1 - (ny * w1) / 2], [x0 - (nx * w0) / 2, y0 - (ny * w0) / 2]], Math.min(w0, w1) / 2.2);
  };
  // braco: ombro -> cotovelo -> mao; sleeve = cor da manga; forearm = cor do antebraco (pele se arregacado)
  const arm = ({ s, e, h, sleeve, fore, skin, cuff }) => {
    add({ d: limb(s[0], s[1], e[0], e[1], 5.6, 4.6), fill: sleeve });
    add({ d: ellD(s[0], s[1] + 1.2, 3.5, 3.2), fill: sleeve });
    add({ d: limb(e[0], e[1], h[0], h[1], 4.6, 3.8), fill: fore ?? sleeve });
    if (cuff) add({ d: limb(h[0] + (e[0] - h[0]) * 0.12, h[1] + (e[1] - h[1]) * 0.12 - 2.6, h[0], h[1] - 1.6, 5.4, 5.6), fill: cuff, k: 0.6 });
    add({ d: ellD(h[0], h[1] + 1.2, 2.3, 2.75), fill: skin, k: 0.8 });
  };
  const neck = (skin) => add({ d: rp([[29.4, 20], [34.6, 20], [34.8, 25.6], [29.2, 25.6]], 1), fill: skin, k: 1.4 });
  const legs = (fill, y = 60) => {
    const L = [[27.4, y], [31.2, y], [31, 86], [27, 86]];
    add({ d: rp(L, 1), fill, k: 0.6 }); add({ d: rp(mirX(L), 1), fill, k: 0.6 });
  };
  const boots = (fill, trim) => {
    const B = [[26.3, 83], [31.4, 83], [31.7, 88.5], [32.6, 91.4], [31.4, 92.8], [24.4, 92.8], [24.2, 89.6]];
    add({ d: rp(B, 1.1), fill, post: trim ? line('M26.2 85.6L31.6 85.6', 0.8, trim, 0.95) : '' });
    add({ d: rp(mirX(B), 1.1), fill, post: trim ? line('M32.4 85.6L37.8 85.6', 0.8, trim, 0.95) : '' });
  };
  // rosto: mesma construcao do jogador (face 7% maior, olhos pequenos, sobrancelha, boca de 1 traco, nariz minimo)
  const face = (o) => {
    const wf = o.wf ?? 1;
    const fd = sm(faceScale([[32, 6.8], [37.4, 7.6], [40.6, 11], [40.9, 15.5], [39.4, 19.6], [36.2, 22.8], [32, 24.1, 1], [27.8, 22.8], [24.6, 19.6], [23.1, 15.5], [23.4, 11], [26.6, 7.6]]).map(([x, y, c]) => [32 + (x - 32) * wf, y, c]));
    add({ d: fd, fill: o.skin, k: 0.9, post: o.cast ? castShadow(fd, o.cast, 2.4, mix(o.skin, ST.shadeTo, 0.42)) : '' });
    const sx = o.eyeSx ?? 1;
    const bw = o.browW ?? 0.95;
    det((o.blush === false ? '' : `<ellipse cx="26.8" cy="21" rx="2.1" ry="1.05" fill="${ST.c.blush}" opacity="0.38"/><ellipse cx="37.2" cy="21" rx="2.1" ry="1.05" fill="${ST.c.blush}" opacity="0.38"/>`) +
      eye(28.3, 17.8, -1, o.iris, o.irisD, sx) + eye(35.7, 17.8, 1, o.iris, o.irisD, sx) +
      brow('M25.9 13.1Q28.2 11.7 30.6 12.7', o.browC, bw) + brow('M33.4 12.7Q35.8 11.7 38.1 13.1', o.browC, bw) +
      (o.mouth === false ? '' : `<path d="M30.5 22.5Q32 23.5 33.5 22.5" fill="none" stroke="${ink}" stroke-width="0.95" stroke-linecap="round"/>`) +
      `<path d="M32.1 20.1l0.55 0.9" fill="none" stroke="${ink}" stroke-width="0.6" stroke-linecap="round" opacity="0.7"/>`);
    return fd;
  };
  // franja e mechas laterais iguais as do jogador (v2)
  const bangsD = () => sm([[23.4, 13.4], [22.7, 8.8], [26.1, 5.2], [32, 4], [38, 5.2], [41.3, 8.8], [40.8, 13.6], [41, 17.2, 1], [38.4, 10.6, 1], [36.6, 10.9, 1], [34.5, 9, 1], [31.8, 10.7, 1], [29.5, 9, 1], [27.5, 11, 1], [25.6, 10.6, 1], [24.2, 16.2, 1]]);
  const locks = (fill, long = true, ox = 0) => {
    const lp = long ? [[24.5, 12], [22.7, 18], [21.5, 26], [21.6, 34], [22.4, 42, 1], [24.5, 35], [25.7, 27], [26, 19]] : [[24.5, 12], [22.9, 17], [22.3, 22.5], [23, 28.5, 1], [24.9, 23.5], [25.9, 18]];
    add({ d: sm(lp), fill, k: 0.8, post: line(long ? 'M23.4 16Q22.8 26 23 36' : 'M23.6 16Q23.4 21 23.6 25', 0.55, ink, 0.55) });
    add({ d: sm(mirX(lp)), fill, k: 0.8, post: line(long ? 'M40.6 16Q41.2 26 41 36' : 'M40.4 16Q40.6 21 40.4 25', 0.55, ink, 0.55) });
  };
  const bangs = (fill) => add({ d: bangsD(), fill, post: line('M32.4 4.8Q31.4 8.8 31.8 12.2', 0.65, ink, 0.7) + line('M37.2 5.6Q36.8 9.6 36.5 12.8', 0.65, ink, 0.7) + line('M27.2 6Q27.6 9.6 27.6 13', 0.65, ink, 0.7) + line('M24.8 9Q24.4 12.4 24.4 15.2', 0.55, ink, 0.55) });
  const ahoge = (fill, cx = 31) => add({ d: sm([[cx, 4.6], [cx - 2.4, 1.6], [cx + 0.6, 0.4, 1], [cx - 0.3, 2.6], [cx + 2.6, 4.4]]), fill, k: 0.5, w: 0.8 });
  const capBack = (fill, tail = 24) => add({ d: sm(symList([32, 3.4], [[38, 4.2], [42.2, 8], [43.8, 15], [44.4, 22], [43.4, tail + 3.5, 1], [40.4, tail + 0.5, 1]], [[32, tail, 1]])), fill, post: line('M43 14Q44 20 43.4 25', 0.6, ink, 0.6) + line('M21 14Q20 20 20.6 25', 0.6, ink, 0.6) });
  const longBack = (fill) => add({ d: sm(symList([32, 3.4], [[38, 4.1], [42.4, 7.8], [43.8, 15], [45, 24], [46.3, 35], [47.4, 47.5, 1], [44.4, 43.5, 1], [43.6, 52.5, 1], [40.2, 45, 1]], [[32, 47, 1]])), fill, post: line('M44 18Q45.6 32 45.4 42', 0.8) + line('M20 18Q18.4 32 18.6 42', 0.8) + line('M42 28Q43.6 38 42.2 46', 0.6, ink, 0.6) + line('M22 28Q20.4 38 21.8 46', 0.6, ink, 0.6) });
  const button = (x, y, gold) => dot(x, y, 1.35, gold) + `<path d="M${x} ${y - 0.85}v1.7M${x - 0.85} ${y}h1.7" stroke="${ink}" stroke-width="0.42" stroke-linecap="round"/>` + `<ellipse cx="${x}" cy="${y}" rx="1.35" ry="1.35" fill="none" stroke="${ink}" stroke-width="0.35" opacity="0.8"/>`;
  const mug = (x, y, s, body, foam, gold) => {
    add({ d: sm([[x - 3.2 * s, y - 4.2 * s], [x - 1.2 * s, y - 6.2 * s], [x + 1 * s, y - 5.2 * s], [x + 3.2 * s, y - 6 * s], [x + 3.4 * s, y - 3.6 * s]]), fill: foam, k: 0.6 });
    add({ d: `M${f(x + 3 * s)} ${f(y - 1.6 * s)}Q${f(x + 6.6 * s)} ${f(y - 0.6 * s)} ${f(x + 3.4 * s)} ${f(y + 2.6 * s)}L${f(x + 3 * s)} ${f(y + 1.4 * s)}Q${f(x + 4.6 * s)} ${f(y)} ${f(x + 3 * s)} ${f(y - 0.6 * s)}Z`, fill: body, k: 0.5 });
    add({ d: rp([[x - 3.4 * s, y - 4.4 * s], [x + 3.4 * s, y - 4.4 * s], [x + 3 * s, y + 3.4 * s], [x - 3 * s, y + 3.4 * s]], 0.8), fill: body, post: line(`M${f(x - 3.2 * s)} ${f(y - 0.6 * s)}L${f(x + 3.2 * s)} ${f(y - 0.6 * s)}`, 0.9, gold, 0.9) });
  };
  const crate = (x0, y0, x1, y1, wood, dark, rope) => {
    add({ d: rp([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 0.9), fill: wood, post: line(`M${x0} ${f(y0 + (y1 - y0) / 3)}L${x1} ${f(y0 + (y1 - y0) / 3)}M${x0} ${f(y0 + (2 * (y1 - y0)) / 3)}L${x1} ${f(y0 + (2 * (y1 - y0)) / 3)}`, 0.7, ink, 0.6) + line(`M${x0 + 0.8} ${y0 + 0.8}L${x1 - 0.8} ${y1 - 0.8}`, 0.6, dark, 0.7) + (rope ? line(`M${f((x0 + x1) / 2)} ${y0}L${f((x0 + x1) / 2)} ${y1}`, 1.2, rope, 0.95) : '') });
  };
  return { parts, add, det, line, dot, limb, arm, neck, legs, boots, face, bangsD, locks, bangs, ahoge, capBack, longBack, button, mug, crate, castShadow };
}

// ---------------------------------------------------------------- SELA (estalajadeira)
function selaA() {
  const K = kit(), c = { dress: '#4a6853', apron: '#dccdaa', hair: '#c9a96b', skin: '#f1d6be', blouse: '#eadfcb', wood: '#8a6a48', foam: '#f6f1e8', boots: '#4a3a30', gold: '#d3a74f', tie: '#8a5a3a', stock: '#3a2f35' };
  K.add({ d: sm(symList([32, 3.4], [[38, 4.2], [42.2, 8], [43.8, 15], [44.6, 24], [45.2, 34], [43.4, 41, 1], [40.4, 35, 1]], [[32, 36, 1]])), fill: c.hair, post: K.line('M44 18Q45.2 28 44.6 36', 0.7, ink, 0.6) + K.line('M20 18Q18.8 28 19.4 36', 0.7, ink, 0.6) });
  K.add({ d: ellD(32, 5.4, 5.8, 3.3), fill: c.hair, post: K.line('M28.5 5Q32 3.4 35.5 5', 0.6, ink, 0.6) });
  K.add({ d: ellD(32, 2.7, 1.5, 1.5), fill: c.gold, k: 0.6, w: 0.8 });
  K.legs(c.stock, 66); K.boots(c.boots, null);
  K.add({ d: `M25 27.5L39 27.5Q40.3 34 37.6 40.5L37.2 42Q41 53 44.6 66L46 71.4Q32 74 18 71.4L19.4 66Q23 53 26.8 42L26.4 40.5Q23.7 34 25 27.5Z`, fill: c.dress, post: K.line('M20.6 68Q32 70.6 43.4 68', 1, ink, 0.4) });
  // avental: peitilho, saia, bolso, tiras
  K.add({ d: rp([[26.4, 27], [28.4, 27.4], [28.6, 31], [26.6, 30]], 0.6), fill: c.apron, k: 0.4, w: 0.8 }); K.add({ d: rp(mirX([[26.4, 27], [28.4, 27.4], [28.6, 31], [26.6, 30]]), 0.6), fill: c.apron, k: 0.4, w: 0.8 });
  K.add({ d: rp([[28.4, 31], [35.6, 31], [36.6, 40], [43.4, 69], [20.6, 69], [27.4, 40]], 1.2), fill: c.apron, post: K.line('M28 41.5L36 41.5', 1, ink, 0.35) + `<path d="${rp([[27.4, 53], [36.6, 53], [36.2, 60], [27.8, 60]], 0.8)}" fill="${mix(c.apron, '#8a6a48', 0.12)}" stroke="${ink}" stroke-width="${f(iw * 0.8)}"/>` + K.line('M27.6 55L36.4 55', 0.5, ink, 0.4) });
  K.add({ d: rp([[26.6, 40], [37.4, 40], [37.8, 43.4], [26.2, 43.4]], 0.8), fill: c.tie, k: 0.8, post: K.dot(32, 41.7, 1.2, c.gold) });
  K.add({ d: rp([[26.6, 24.4], [30, 28.4], [34, 28.4], [37.4, 24.4], [38.4, 29.4], [32, 32.2], [25.6, 29.4]], 1.1), fill: c.blouse, k: 0.8 });
  // braco esquerdo (do observador): segura a caneca; direito: pendurado
  K.arm({ s: [24.6, 29.6], e: [20.8, 39.4], h: [22.4, 44.4], sleeve: c.blouse, fore: c.skin, skin: c.skin });
  K.arm({ s: [39.4, 29.6], e: [41.4, 41], h: [42.2, 52.4], sleeve: c.blouse, fore: c.skin, skin: c.skin });
  K.mug(18.2, 41.6, 1.05, c.wood, c.foam, c.gold);
  K.add({ d: ellD(22.4, 44.4, 2.3, 2.7), fill: c.skin, k: 0.8 });
  K.neck(c.skin);
  const bangs = K.bangsD();
  K.face({ skin: c.skin, iris: '#6a9a5c', irisD: '#3f6a38', browC: '#8a6a4a', cast: [bangs] });
  K.locks(c.hair, true); K.bangs(c.hair); K.ahoge(c.hair, 31);
  return K.parts;
}
function selaB() {
  const K = kit(), c = { dress: '#40485f', apron: '#d8c8a4', hair: '#3b3441', skin: '#f1d6be', blouse: '#e6dccb', band: '#c8793e', wood: '#5a4332', mug: '#9a7a54', foam: '#f6f1e8', book: '#5d7088', boots: '#3a2f35', gold: '#d3a74f', stock: '#2e2531' };
  K.capBack(c.hair, 24);
  K.add({ d: sm(symList([32, 3.4], [[40.6, 10], [44.4, 15], [46.6, 24], [46, 32, 1], [42, 27, 1]], [[32, 26, 1]])), fill: c.hair, k: 0.7 });
  K.legs(c.stock, 66); K.boots(c.boots, c.gold);
  K.add({ d: `M25 27.5L39 27.5Q40.3 34 37.6 40.5L37.2 42Q41 53 44.6 66L46 71.4Q32 74 18 71.4L19.4 66Q23 53 26.8 42L26.4 40.5Q23.7 34 25 27.5Z`, fill: c.dress, post: K.line('M32 43L32 70', 0.8, ink, 0.45) + K.line('M20.6 68Q32 70.6 43.4 68', 1, ink, 0.4) });
  K.add({ d: rp([[28.4, 31], [35.6, 31], [36.6, 40], [43, 69], [21, 69], [27.4, 40]], 1.2), fill: c.apron, post: K.line('M28 41.5L36 41.5', 1, ink, 0.35) + K.line('M25.5 62L38.5 62', 0.5, ink, 0.35) });
  K.add({ d: rp([[26.6, 40], [37.4, 40], [37.8, 43.4], [26.2, 43.4]], 0.8), fill: '#8a5a3a', k: 0.8 });
  K.add({ d: rp([[26.6, 24.4], [30, 28.4], [34, 28.4], [37.4, 24.4], [38.4, 29.4], [32, 32.2], [25.6, 29.4]], 1.1), fill: c.blouse, k: 0.8 });
  // bandeja na mao direita (do observador), caderno na esquerda
  K.arm({ s: [24.6, 29.6], e: [21.6, 39.6], h: [22.4, 47.6], sleeve: c.dress, fore: c.dress, skin: c.skin, cuff: c.blouse });
  K.add({ d: rp([[15.6, 40], [22.6, 38.6], [24, 49], [17, 50.4]], 0.7), fill: c.book, post: K.line('M16.8 41.4L22.6 40.4', 0.5, '#e8e1d0', 0.9) + K.line('M17.4 44.4L23 43.4', 0.5, '#e8e1d0', 0.9) });
  K.add({ d: ellD(23, 48.6, 2.3, 2.7), fill: c.skin, k: 0.8 });
  K.add({ d: sm([[38.4, 43.2], [41, 42.4], [49.5, 43.4], [57.6, 42.4], [60, 43.2], [57.6, 45.4], [49.5, 46.2], [41, 45.4]]), fill: c.wood, k: 0.8, post: K.line('M41 44.6Q49.5 46 58 44.4', 0.5, ink, 0.4) });
  K.arm({ s: [39.4, 29.6], e: [42.6, 38.4], h: [46.4, 44.4], sleeve: c.dress, fore: c.dress, skin: c.skin, cuff: c.blouse });
  K.mug(45, 39.4, 0.82, c.mug, c.foam, c.gold); K.mug(52.6, 39.4, 0.82, c.mug, c.foam, c.gold);
  K.neck(c.skin);
  const band = sm([[22.4, 12.6], [22.1, 8], [26, 4.4], [32, 3.2], [38, 4.4], [41.9, 8], [41.6, 12.6], [38, 9.8], [32, 8.8], [26, 9.8]]);
  K.face({ skin: c.skin, iris: '#8a6a5a', irisD: '#4f3a34', browC: '#4a3f4a', cast: [band] });
  K.locks(c.hair, false);
  K.add({ d: sm([[23.2, 12.4], [24, 9.4], [32, 8.2], [40, 9.4], [40.8, 12.4], [40.4, 14.8, 1], [38.4, 10.8, 1], [36, 12, 1], [34, 9.8, 1], [31.4, 11.2, 1], [29, 9.6, 1], [27, 11.6, 1], [25.4, 10.6, 1], [23.6, 14.8, 1]]), fill: c.hair });
  K.add({ d: band, fill: c.band, post: K.dot(26.8, 7.2, 0.9, c.blouse, 0.9) + K.dot(32, 5.8, 0.9, c.blouse, 0.9) + K.dot(37.2, 7.2, 0.9, c.blouse, 0.9) + K.line('M23.4 10.6Q32 8.6 40.6 10.6', 0.7, ink, 0.45) });
  K.add({ d: sm([[22.6, 9.4], [15.4, 6.4, 1], [16.6, 12.6], [21.6, 11.6]]), fill: c.band, k: 0.8 });
  K.add({ d: sm([[22.2, 10.6], [16.4, 15.6, 1], [20.4, 17.6], [23, 13]]), fill: c.band, k: 0.8 });
  K.add({ d: ellD(22.4, 10.4, 1.8, 1.8), fill: mix(c.band, '#000000', 0.12), k: 0.6, w: 0.8 });
  return K.parts;
}

// ---------------------------------------------------------------- ODO (mercador)
function odoFace(K, c, o) {
  K.neck(c.skin);
}
function odoA() {
  const K = kit(), c = { coat: '#8c7840', coatD: '#5b4a2a', hat: '#44603f', hatD: '#2a3a28', feather: '#d8c06a', hair: '#b7b2a8', skin: '#e2bf9c', pants: '#4a3a30', boots: '#382b27', wood: '#8a6840', woodD: '#5a4328', rope: '#cdb88a', gold: '#d3a74f', patchG: '#4f7a56', patchR: '#8c3a3a', cream: '#e6dcc4' };
  // caixotes nas costas (atras)
  K.crate(37, 41, 58, 67, c.wood, c.woodD, c.rope);
  K.crate(39.6, 19, 56, 41, mix(c.wood, '#ffffff', 0.06), c.woodD, c.rope);
  K.add({ d: rp([[41.6, 12.6], [54, 12.6], [54, 19], [41.6, 19]], 0.8), fill: mix(c.wood, '#000000', 0.08), post: K.line('M41.6 15.8L54 15.8', 0.6, ink, 0.5) });
  K.legs(c.pants, 66); K.boots(c.boots, null);
  K.add({ d: `M22 27.5L42 27.5Q43.4 34 41.8 41L42.2 44Q45.6 58 47.4 72.4Q32 75 16.6 72.4Q18.4 58 21.8 44L22.2 41Q20.6 34 22 27.5Z`, fill: c.coat, post: K.line('M32 31L32 73', 0.9) + K.button(29, 49, c.gold) + K.button(29.4, 58, c.gold) + K.line('M18.4 70Q32 72.6 45.6 70', 1, c.coatD, 0.9) });
  // remendos
  K.add({ d: rp([[23.4, 50], [28, 50], [28, 55.6], [23.4, 55.6]], 0.5), fill: c.patchG, k: 0.5, w: 0.8, post: K.line('M24 51L27.4 51M24 54.6L27.4 54.6', 0.4, ink, 0.5) });
  K.add({ d: rp([[36, 57], [41, 57], [41, 63], [36, 63]], 0.5), fill: c.patchR, k: 0.5, w: 0.8, post: K.line('M36.6 58L40.4 58M36.6 62L40.4 62', 0.4, ink, 0.5) });
  K.add({ d: rp([[24.4, 63], [29, 63], [29, 67.6], [24.4, 67.6]], 0.5), fill: c.cream, k: 0.5, w: 0.8 });
  K.add({ d: rp([[21.4, 41.6], [42.6, 41.6], [42.8, 45.4], [21.2, 45.4]], 0.8), fill: c.coatD, k: 0.8, post: `<path d="${rp([[30.4, 41.1], [33.6, 41.1], [33.6, 46], [30.4, 46]], 0.5)}" fill="${c.gold}" stroke="${ink}" stroke-width="${f(iw * 0.8)}"/>` });
  K.add({ d: rp([[21.8, 45.6], [27.4, 45.6], [27.2, 51], [21.6, 51]], 0.8), fill: c.coatD, k: 0.6, post: K.line('M22 47.2L27 47.2', 0.5, ink, 0.5) });
  K.add({ d: rp([[36.6, 45.6], [42.2, 45.6], [42.4, 51], [36.8, 51]], 0.8), fill: c.coatD, k: 0.6, post: K.line('M37 47.2L42 47.2', 0.5, ink, 0.5) });
  // alcas dos caixotes cruzando o peito
  K.add({ d: limb2(K, 38.4, 26.6, 30.4, 42, 2.2), fill: c.coatD, k: 0.5, w: 0.8 });
  K.arm({ s: [22.6, 29.6], e: [19.8, 41.4], h: [19.8, 53], sleeve: c.coat, skin: c.skin, cuff: c.coatD });
  K.arm({ s: [41.4, 29.6], e: [44.2, 41.4], h: [44.2, 53], sleeve: c.coat, skin: c.skin, cuff: c.coatD });
  K.add({ d: rp([[24, 22.6], [29.6, 26.4], [34.4, 26.4], [40, 22.6], [42, 28.4], [32, 33], [22, 28.4]], 1.1), fill: c.coatD, k: 0.8 });
  K.neck(c.skin);
  // cabelo cinza nas laterais (atras do rosto) e rosto largo
  K.add({ d: sm([[24.4, 9], [21.4, 14], [21.4, 21], [23.6, 23.4, 1], [25, 17]]), fill: c.hair, k: 0.7 });
  K.add({ d: sm(mirX([[24.4, 9], [21.4, 14], [21.4, 21], [23.6, 23.4, 1], [25, 17]])), fill: c.hair, k: 0.7 });
  const brim = ellD(32, 9.4, 15.4, 3.6);
  K.face({ skin: c.skin, wf: 1.05, iris: '#6a9a5c', irisD: '#3f6a38', browC: '#8f8a82', browW: 1.5, eyeSx: 0.92, mouth: false, blush: false, cast: [brim] });
  // barba e bigode
  K.add({ d: sm([[24.2, 17.4], [25, 22], [28, 26.6], [32, 31.4, 1], [36, 26.6], [39, 22], [39.8, 17.4], [37.6, 20.8], [34, 22.6], [32, 22], [30, 22.6], [26.4, 20.8]]), fill: c.hair, k: 0.9, post: K.line('M29 26Q32 29 35 26', 0.55, ink, 0.5) + K.line('M26.6 22Q28 25 30 27', 0.55, ink, 0.45) + K.line('M37.4 22Q36 25 34 27', 0.55, ink, 0.45) });
  K.add({ d: sm([[32, 20], [35.6, 19.4], [39.4, 21.4], [38.4, 23.2], [34.4, 21.8], [32, 22]]), fill: mix(c.hair, '#000000', 0.04), k: 0.7, w: 0.8 });
  K.add({ d: sm(mirX([[32, 20], [35.6, 19.4], [39.4, 21.4], [38.4, 23.2], [34.4, 21.8], [32, 22]])), fill: mix(c.hair, '#000000', 0.04), k: 0.7, w: 0.8 });
  // chapeu verde com pena
  K.add({ d: sm([[23.6, 9], [24.2, 4.4], [27.6, 2], [32, 1.4], [36.4, 2], [39.8, 4.4], [40.4, 9], [32, 10.6]]), fill: c.hat, post: K.line('M30 2.6Q29 5.6 29.4 8.6', 0.6, ink, 0.5) });
  K.add({ d: rp([[23.8, 6.4], [40.2, 6.4], [40.4, 9.4], [23.6, 9.4]], 0.8), fill: c.hatD, k: 0.6, post: K.dot(33, 7.9, 1.1, c.gold) });
  K.add({ d: strand(38.8, 3.4, 46, 0.6, 2.6, 1.2), fill: c.feather, k: 0.6 });
  K.add({ d: brim, fill: c.hat, post: K.line('M20 10.4Q32 13.2 44 10.4', 0.6, ink, 0.4) });
  return K.parts;
}
function limb2(K, x0, y0, x1, y1, w) { return K.limb(x0, y0, x1, y1, w, w); }
function odoB() {
  const K = kit(), c = { coat: '#41696a', coatD: '#2a4647', scarf: '#8c3a44', hair: '#3a2f33', skin: '#e8c6a2', pants: '#8a7556', boots: '#3a2c28', wood: '#9a7848', woodD: '#5a4328', wheel: '#4a3a2e', rope: '#cdb88a', gold: '#d3a74f', patch: '#b5986a', cream: '#e6dcc4' };
  // carrinho (atras, a direita)
  K.add({ d: rp([[40, 62], [62, 62], [60, 77], [42, 77]], 1), fill: c.wood, post: K.line('M40.8 67L61.4 67M41.4 72L60.6 72', 0.6, ink, 0.5) + K.line('M51 62L51 77', 0.6, ink, 0.4) });
  K.crate(41.6, 51, 52, 62, c.wood, c.woodD, c.rope);
  K.crate(52, 45, 62, 62, mix(c.wood, '#ffffff', 0.06), c.woodD, c.rope);
  K.add({ d: K.limb(41.4, 66, 46, 74, 2.2, 2.2), fill: c.woodD, k: 0.5, w: 0.8 });
  K.add({ d: ellD(52, 81.4, 9.4, 9.4), fill: c.wheel, k: 0.8, post: K.line('M52 72.4L52 90.4M43 81.4L61 81.4M45.6 75L58.4 87.8M58.4 75L45.6 87.8', 0.7, c.wood, 0.9) + K.dot(52, 81.4, 1.6, c.woodD) });
  K.legs(c.pants, 62); K.boots(c.boots, null);
  K.add({ d: `M22.4 27.5L41.6 27.5Q43 34 41.4 41L42 44Q44.6 55 45.6 66.4Q32 69 18.4 66.4Q19.4 55 22 44L22.6 41Q21 34 22.4 27.5Z`, fill: c.coat, post: K.line('M32 31L32 67.6', 0.9) + K.button(29, 47, c.gold) + K.button(29.2, 55, c.gold) + K.line('M19.4 64Q32 66.6 44.6 64', 1, c.coatD, 0.9) });
  K.add({ d: rp([[34.4, 51], [41.6, 51], [41.8, 60], [34.2, 60]], 0.8), fill: c.patch, k: 0.6, post: K.line('M34.6 53.6L41.4 53.6', 0.6, ink, 0.5) + K.line('M35.2 52L34.8 59', 0.4, ink, 0.3) });
  K.add({ d: rp([[21.6, 41.6], [42.4, 41.6], [42.6, 45], [21.4, 45]], 0.8), fill: c.coatD, k: 0.8, post: `<path d="${rp([[30.4, 41.1], [33.6, 41.1], [33.6, 45.6], [30.4, 45.6]], 0.5)}" fill="${c.gold}" stroke="${ink}" stroke-width="${f(iw * 0.8)}"/>` });
  K.arm({ s: [22.8, 29.6], e: [20, 41.4], h: [20, 53], sleeve: c.coat, skin: c.skin, cuff: c.coatD });
  // braco direito segura o cabo do carrinho
  K.arm({ s: [41.2, 29.6], e: [43.2, 42], h: [42.2, 56.4], sleeve: c.coat, skin: c.skin, cuff: c.coatD });
  K.add({ d: rp([[24.4, 23.8], [29.4, 28], [34.6, 28], [39.6, 23.8], [41, 29.6], [32, 33.4], [23, 29.6]], 1.2), fill: c.scarf, k: 0.8 });
  K.add({ d: sm([[28.6, 30], [34.4, 31.4], [35.6, 42], [32.4, 40.4], [30, 43.6], [28.4, 34]]), fill: c.scarf, k: 0.8, post: K.line('M31.6 33L32.4 40', 0.5, ink, 0.4) });
  K.neck(c.skin);
  K.add({ d: sm([[24, 10.6], [21.2, 15], [21.4, 21.4], [23.6, 21, 1], [25, 15.6]]), fill: c.hair, k: 0.7 });
  K.add({ d: sm(mirX([[24, 10.6], [21.2, 15], [21.4, 21.4], [23.6, 21, 1], [25, 15.6]])), fill: c.hair, k: 0.7 });
  const fd = K.face({ skin: c.skin, wf: 1.04, iris: '#6a9a5c', irisD: '#3f6a38', browC: '#3a2f33', browW: 1.4, eyeSx: 0.95, mouth: false, blush: false });
  K.det(K.line('M27 19.6Q26.6 21.6 27.6 23', 0.55, ink, 0.4) + K.line('M37 19.6Q37.4 21.6 36.4 23', 0.55, ink, 0.4) + `<path d="M30.2 22.8Q32 23.6 33.8 22.8" fill="none" stroke="${ink}" stroke-width="0.9" stroke-linecap="round"/>`);
  K.add({ d: sm([[32, 20.2], [35.8, 19.6], [39.6, 21.2], [38.6, 22.8], [34.6, 21.8], [32, 22]]), fill: c.hair, k: 0.7, w: 0.8 });
  K.add({ d: sm(mirX([[32, 20.2], [35.8, 19.6], [39.6, 21.2], [38.6, 22.8], [34.6, 21.8], [32, 22]])), fill: c.hair, k: 0.7, w: 0.8 });
  // topo careca com fios penteados
  K.det(K.line('M26.4 9.4Q32 5.6 37.6 9.4', 0.8, c.hair, 0.9) + K.line('M27.4 7.6Q32 4.6 36.8 7.6', 0.7, c.hair, 0.8) + `<path d="M26 8.6Q29 6.4 31 6.2Q29 7.6 27 9.4Z" fill="#fff" opacity="0.28"/>`);
  K.add({ d: ellD(42.2, 56.6, 2.3, 2.75), fill: c.skin, k: 0.8 });
  return K.parts;
}

// ---------------------------------------------------------------- MIRA (viajante)
function miraA() {
  const K = kit(), c = { cloak: '#6e2c40', cloakD: '#4a1e2e', dress: '#6b563f', hat: '#3d3352', band: '#8c3049', hair: '#8a4e3a', skin: '#f1d6be', pack: '#a88a60', packD: '#6a5238', roll: '#c2ae86', boots: '#3a2a26', gold: '#d3a74f', stock: '#352b2c', cream: '#e6dcc4' };
  // mochila e saco de dormir (atras, a direita)
  K.add({ d: rp([[36, 22], [57, 22], [58, 31], [36, 31]], 3), fill: c.roll, post: K.line('M42 22.4L42 30.6M52 22.4L52 30.6', 1.1, c.packD, 0.9) });
  K.add({ d: rp([[37, 29], [56, 29], [58.4, 62], [37.6, 64]], 1.6), fill: c.pack, post: K.line('M38 40Q47 43 57 40', 0.7, ink, 0.5) + K.dot(47.4, 41.8, 1.3, c.gold) });
  K.longBack(c.hair);
  K.add({ d: `M21.5 27L42.5 27Q47 45 49 67${scal(49, 15, 67, 5, 1.6)}Q17 45 21.5 27Z`, fill: c.cloak, k: 0.8, post: K.line('M25 33Q22 50 18.6 66', 0.6, ink, 0.4) + K.line('M39 33Q42 50 45.4 66', 0.6, ink, 0.4) });
  K.legs(c.stock, 66); K.boots(c.boots, c.gold);
  K.add({ d: `M25.4 27.5L38.6 27.5Q40 34 37.6 40.5L37.2 42Q40.6 54 43.4 66L44.2 72.4Q32 75 19.8 72.4L20.6 66Q23.4 54 26.8 42L26.4 40.5Q24 34 25.4 27.5Z`, fill: c.dress, post: K.line('M20.4 69.6Q32 72.2 43.6 69.6', 1, ink, 0.4) });
  K.add({ d: rp([[26.4, 40], [37.6, 40], [38, 43.8], [26, 43.8]], 0.8), fill: '#4a382c', k: 0.8, post: `<path d="${rp([[30.6, 39.6], [33.4, 39.6], [33.4, 44.2], [30.6, 44.2]], 0.5)}" fill="${c.gold}" stroke="${ink}" stroke-width="${f(iw * 0.8)}"/>` });
  K.add({ d: sm([[40, 44], [45.6, 45.6], [45.4, 52.4], [40.6, 52.2]]), fill: '#4a382c', k: 0.7, post: K.line('M40.6 47L45.2 47.6', 0.5, c.gold, 0.9) });
  // cordoes de lacre no peito
  K.det(K.line('M29.4 31L34.6 36M34.6 31L29.4 36M29.4 36L34.6 41', 0.55, c.cream, 0.9));
  K.add({ d: limb2(K, 27.6, 27, 29.4, 40, 2.4), fill: c.pack, k: 0.5, w: 0.8 }); K.add({ d: limb2(K, 36.4, 27, 34.6, 40, 2.4), fill: c.pack, k: 0.5, w: 0.8 });
  // capa: abas laterais cobrindo os bracos e gola alta
  K.add({ d: `M21 27.6L28.4 28.2Q28.4 44 26.6 62L24 66${scal(24, 14.4, 66, 2, 1.4)}Q16.6 46 21 27.6Z`, fill: c.cloak, k: 0.9, post: K.line('M24 34Q22.6 48 20.6 62', 0.55, ink, 0.4) });
  K.add({ d: `M43 27.6L35.6 28.2Q35.6 44 37.4 62L40 66${scal(40, 49.6, 66, 2, 1.4)}Q47.4 46 43 27.6Z`, fill: c.cloak, k: 0.9, post: K.line('M40 34Q41.4 48 43.4 62', 0.55, ink, 0.4) });
  K.add({ d: ellD(22.4, 60.4, 2.3, 2.75), fill: c.skin, k: 0.8 }); K.add({ d: ellD(41.6, 60.4, 2.3, 2.75), fill: c.skin, k: 0.8 });
  K.add({ d: rp([[24.6, 22.4], [29.4, 26], [34.6, 26], [39.4, 22.4], [40.8, 29], [32, 32], [23.2, 29]], 1.2), fill: c.cloakD, k: 0.8 });
  K.add({ d: ellD(32, 31.2, 1.6, 1.6), fill: c.gold, k: 0.6, w: 0.8 });
  K.neck(c.skin);
  const bangs = K.bangsD();
  const brim = sm([[14, 9.2], [19, 6.6], [26, 5.4], [34, 5.2], [43, 6.4], [50, 9], [44, 11.2], [34, 12], [22, 11.6]]);
  K.face({ skin: c.skin, iris: '#6a9a5c', irisD: '#3f6a38', browC: '#7a4a3a', cast: [brim] });
  K.locks(c.hair, true); K.bangs(c.hair);
  K.add({ d: sm([[24.8, 7.6], [26.4, 4.2], [30.6, 1.8], [36.6, 0.6, 1], [34.2, 3.6], [38.6, 5.6], [40.4, 8]]), fill: c.hat, k: 0.8 });
  K.add({ d: brim, fill: c.hat, post: K.line('M15 9.8Q32 12.8 49 9.8', 0.6, ink, 0.4) });
  K.add({ d: rp([[24.6, 6.6], [40, 7.2], [40.2, 9.6], [24.4, 9.2]], 0.8), fill: c.band, k: 0.7, post: `<path d="${rp([[30.2, 6.6], [33.8, 6.8], [33.8, 9.8], [30.2, 9.6]], 0.5)}" fill="${c.gold}" stroke="${ink}" stroke-width="${f(iw * 0.7)}"/>` });
  return K.parts;
}
function miraB() {
  const K = kit(), c = { cape: '#b58f5c', capeD: '#8a6a3e', dress: '#6e2c40', bodice: '#3d2c33', sleeve: '#4a3238', hair: '#2f2939', skin: '#f1d6be', pack: '#a88a60', packD: '#6a5238', roll: '#c2ae86', boots: '#3a2a26', gold: '#d3a74f', brass: '#bd9650', lens: '#7fb0b3', glow: '#f3d97c', strap: '#5a3a2a', ribbon: '#8c3049', stock: '#352b2c', cream: '#e6dcc4' };
  // mochila com rolos nos dois lados
  K.add({ d: rp([[23, 26], [41, 26], [42.4, 60], [21.8, 60]], 1.6), fill: c.pack, post: K.line('M23 42Q32 45 41.6 42', 0.7, ink, 0.5) });
  K.add({ d: rp([[12.6, 25], [20.4, 25], [20.8, 56], [13, 56]], 3), fill: c.roll, post: K.line('M13 33L20.4 33M13 48L20.4 48', 1.1, c.packD, 0.9) });
  K.add({ d: rp([[43.6, 25], [51.4, 25], [51, 56], [43.2, 56]], 3), fill: c.roll, post: K.line('M43.6 33L51.2 33M43.2 48L51 48', 1.1, c.packD, 0.9) });
  K.add({ d: ellD(32, 4.4, 4.6, 3), fill: c.hair, post: K.line('M29 4.4Q32 2.6 35 4.4', 0.5, ink, 0.5) });
  K.add({ d: sm([[28.4, 2.8], [24.6, 0.6, 1], [25.4, 5, 1]]), fill: c.ribbon, k: 0.6, w: 0.8 });
  K.add({ d: sm([[35.6, 2.8], [39.4, 0.6, 1], [38.6, 5, 1]]), fill: c.ribbon, k: 0.6, w: 0.8 });
  K.capBack(c.hair, 24);
  K.add({ d: sm(symList([32, 3.4], [[40.6, 10], [44.4, 15], [46.6, 24], [46.8, 34], [45, 40, 1], [42, 31, 1]], [[32, 30, 1]])), fill: c.hair, k: 0.7 });
  K.legs(c.stock, 66); K.boots(c.boots, c.gold);
  K.add({ d: `M25.4 27.5L38.6 27.5Q40 34 37.6 40.5L37.2 42Q41 54 44.6 66L45.6 72.8Q32 75.6 18.4 72.8L19.4 66Q23 54 26.8 42L26.4 40.5Q24 34 25.4 27.5Z`, fill: c.dress, post: K.line('M19.8 69.6Q32 72.4 44.2 69.6', 1.2, c.gold, 0.9) + K.line('M32 44L32 71', 0.8, ink, 0.4) });
  K.add({ d: rp([[26.4, 30], [37.6, 30], [38, 43.8], [26, 43.8]], 1), fill: c.bodice, post: K.line('M29.8 33L34.2 37M34.2 33L29.8 37M29.8 37L34.2 41M34.2 37L29.8 41', 0.55, c.cream, 0.8) });
  K.add({ d: rp([[26.2, 41.6], [37.8, 41.6], [38, 44.4], [26, 44.4]], 0.8), fill: c.capeD, k: 0.8, post: K.dot(32, 43, 1.1, c.gold) });
  // bracos de manga escura; mao esquerda (do observador) segura a lanterna
  K.arm({ s: [24.4, 29.8], e: [20.6, 40.4], h: [20, 52], sleeve: c.sleeve, skin: c.skin, cuff: c.cream });
  K.arm({ s: [39.6, 29.8], e: [43.4, 40.4], h: [44, 52], sleeve: c.sleeve, skin: c.skin, cuff: c.cream });
  K.add({ d: `M20 54.4L20 56.6`, fill: 'none', out: false, k: 0, w: 0 });
  K.det(`<path d="M17.8 56.8Q20 52.2 22.2 56.8" fill="none" stroke="${ink}" stroke-width="${f(iw * 1.4)}" stroke-linecap="round"/><path d="M17.8 56.8Q20 52.2 22.2 56.8" fill="none" stroke="${c.brass}" stroke-width="${f(iw * 0.7)}"/>`);
  K.add({ d: rp([[16.6, 56.8], [23.4, 56.8], [24.4, 58.4], [15.6, 58.4]], 0.5), fill: c.brass, k: 0.6 });
  K.add({ d: rp([[16.8, 58.4], [23.2, 58.4], [23.8, 67], [16.2, 67]], 0.6), fill: c.glow, k: 0.5, post: K.line('M20 58.6L20 66.8', 0.6, c.brass, 0.9) + `<ellipse cx="20" cy="63" rx="2.2" ry="2.8" fill="#fff6c8" opacity="0.7"/>` });
  K.add({ d: rp([[16, 67], [24, 67], [23.2, 68.6], [16.8, 68.6]], 0.5), fill: c.brass, k: 0.6 });
  K.add({ d: ellD(20, 54, 2.3, 2.5), fill: c.skin, k: 0.8 });
  // capelete curto com franja recortada e botoes
  K.add({ d: `M21.6 27.4L42.4 27.4Q45.6 32 46 41${scal(46, 18, 41, 7, 1.6)}Q18.4 32 21.6 27.4Z`, fill: c.cape, post: K.line('M20 38.4Q32 41.6 44 38.4', 0.9, c.capeD, 0.95) + K.dot(32, 33, 1.3, c.gold) + K.dot(32, 37.6, 1.1, c.gold) + K.line('M26 29Q25 34 24 38', 0.5, ink, 0.4) + K.line('M38 29Q39 34 40 38', 0.5, ink, 0.4) });
  K.add({ d: rp([[27.2, 23.6], [30.4, 26.8], [33.6, 26.8], [36.8, 23.6], [37.8, 29.2], [32, 31.4], [26.2, 29.2]], 1.1), fill: c.capeD, k: 0.8 });
  K.neck(c.skin);
  const bangs = K.bangsD();
  const strap = rp([[22.4, 7.4], [41.6, 7.4], [41.8, 10], [22.2, 10]], 1);
  K.face({ skin: c.skin, iris: '#c4607a', irisD: '#7a2f46', browC: '#4a3f4a', cast: [bangs, strap] });
  K.locks(c.hair, true); K.bangs(c.hair);
  K.add({ d: strap, fill: c.strap, k: 0.6, w: 0.8 });
  for (const x of [28.4, 35.6]) { K.add({ d: ellD(x, 8.8, 3.5, 3.5), fill: c.brass, k: 0.6 }); K.add({ d: ellD(x, 8.8, 2.3, 2.3), fill: c.lens, k: 0.4, w: 0.7, post: `<path d="${ellD(x - 0.7, 8, 0.8, 0.9)}" fill="#fff" opacity="0.8"/>` }); }
  K.add({ d: rp([[31.4, 8.2], [32.6, 8.2], [32.6, 9.6], [31.4, 9.6]], 0.3), fill: c.brass, k: 0, w: 0.7 });
  return K.parts;
}

// ---------------------------------------------------------------- SAIDA
const NPCS = [
  ['npc_innkeeper', 'Sela', selaA], ['npc_innkeeper_b', 'Sela (b)', selaB],
  ['npc_merchant', 'Odo', odoA], ['npc_merchant_b', 'Odo (b)', odoB],
  ['npc_traveler', 'Mira', miraA], ['npc_traveler_b', 'Mira (b)', miraB],
];
export { selaA, selaB, odoA, odoB, miraA, miraB };
if (MAIN) {
mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: LW, height: LH } });
const b64 = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const IMG = {};
for (const [id, , fn] of NPCS) {
  const r = renderParts(fn(), ST);
  const svg = wrap(ST, r.ring + r.fills);
  writeFileSync(join(OUT, `${id}.svg`), svg);
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: LW, height: LH }, omitBackground: true });
  writeFileSync(join(OUT, `${id}.png`), buf);
  IMG[id] = b64(buf);
}
// folha: 6 NPCs lado a lado a 2x e, embaixo, sobre o tile aprovado ao lado do jogador v4 e do goblin atual (escala)
const read = (p) => b64(readFileSync(join(ROOT, 'assets', 'approved', p)));
const tile = read('tile/tile_grass_1.png'), goblin = read('inimigos/goblin_scout.png');
const playerV4 = b64(readFileSync(join(ROOT, 'assets', 'sketches', 'personagem_papel', 'opcao_1_s.png')));
const cellW = 170;
const row1 = NPCS.map(([id, nome], i) => `<div style="position:absolute;left:${i * cellW}px;top:0;width:${cellW}px;text-align:center"><img src="${IMG[id]}" width="${PW}" height="${PH}" style="background:#8d919b"><div class="cap">${nome}</div></div>`).join('');
const row2 = [...NPCS.map(([id]) => ['n', IMG[id]]), ['p', playerV4], ['g', goblin]].map(([k, src], i) => {
  const cx = i * 124 + 64, ty = 200;
  const tileImg = `<img src="${tile}" style="position:absolute;left:${cx - 64}px;top:${ty}px">`;
  const w = k === 'g' ? 128 : PW, h = k === 'g' ? 128 : PH, ay = k === 'g' ? 120 : 220.8;
  const ent = `<img src="${src}" width="${w}" height="${h}" style="position:absolute;left:${cx - w / 2}px;top:${ty + 32 - ay}px">`;
  return tileImg + ent;
}).join('');
const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div id="root" style="padding:12px;width:${cellW * 6 + 4}px">
<div class="cap" style="font-size:13px;margin-bottom:6px">NPCs da vila no estilo recorte de papel (esboço, nada em assets/approved). 154x230 por sprite, pés em (77; 220,8). Abaixo: escala sobre o tile aprovado, com o jogador v4 e o goblin atual.</div>
<div style="position:relative;height:${PH + 24}px">${row1}</div>
<div style="position:relative;height:300px;margin-top:6px;background:#3a3f4a;overflow:hidden">${row2}</div>
<style>.cap{font:12px sans-serif;color:#14121c;margin-top:2px}</style></div></body></html>`;
const sheet = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: cellW * 6 + 40, height: 700 } });
await sheet.setContent(html);
await sheet.locator('#root').screenshot({ path: join(ROOT, 'assets', 'sketches', 'npcs_papel.png') });
writeFileSync(join(OUT, 'README.md'), `# NPCs da vila em recorte de papel (esboço, não aprovado)
- 6 PNGs finais (sem tinta por camada), 154×230 px (lógico 77×115), de frente, fundo transparente, pés em (77; 220,8) px = âncora x 0,5, y 0,96. Sem sombra no chão (o jogo adiciona).
- Ids iguais aos atuais: npc_innkeeper(_b) Sela, npc_merchant(_b) Odo, npc_traveler(_b) Mira. Folha: ../npcs_papel.png. Os .svg são a fonte vetorial.
- Mesmo estilo do jogador v4 (contorno fino irregular, olhos pequenos, 1 faixa de sombra cel); gerado por tools/sketch_sheet/npcs_papel.mjs com as funções de papel_lib.mjs.
- Limites: só vista de frente; props (carrinho, mochila, bandeja) estão no próprio PNG e alargam a silhueta; sem animação nem camadas.
`);
await browser.close();
console.log('ok');
}
