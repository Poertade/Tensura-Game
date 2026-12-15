// Esbocos da Fase 6: 2 NPCs da cidade (Odo, mascate; Sela, estalajadeira), 2 opcoes cada, sprite 64x96 + retrato 96x96.
// Uso: node tools/sketch_sheet/npcs_cidade.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/mundo/npcs_cidade.png + assets/sketches/mundo/npcs_cidade/<odo|sela>/opcao_N/{npc_*.svg|png, portrait_*.svg|png} (2x). NAO toca em assets/approved.
// Formato do viajante aprovado: 64x96, ancora (32,92) = (0.5, 0.9583), 1 direcao (S, 3/4 frontal); retrato 96x96. Helpers copiados de npcs.mjs.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'mundo');
const APP = join(ROOT, 'assets', 'approved');

const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossM: '#3f5e42', mossL: '#5f7f4b', bladeL: '#7a9a5a',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
  woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22', iron: '#4a4e5e', ember: '#d98a3a',
  cream: '#c8b898', tan: '#9a7a50', pack: '#6a4a34', ocher: '#8a7440', skinSh: '#a98a7a',
  // novos (NPCs da cidade)
  mustard: '#a8842e', teal: '#3f6a6a', hairGrey: '#8a8478', hairBrown: '#5a4a3a', blonde: '#cfae6a', raven: '#2c2634', russet: '#8a5a3a', leafGreen: '#46705a', kerchief: '#b4682e',
};
let uid = 0;
const nid = (p) => `${p}${++uid}`;
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const ell = (cx, cy, rx, ry, a, rot = 0) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${rot ? `transform="rotate(${rot} ${f1(cx)} ${f1(cy)})"` : ''} ${a}/>`;
const ellD = (cx, cy, rx, ry) => `M${f1(cx - rx)} ${f1(cy)}A${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx + rx)} ${f1(cy)}A${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx - rx)} ${f1(cy)}Z`;
const S = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block">${inner}</svg>`;
function part(d, fill, o = {}) {
  const id = nid('p'), sw = o.sw ?? 1.3, cut = o.cut ?? 34;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>` +
    `<g clip-path="url(#${id})">${o.sh === false ? '' : `<rect x="${cut}" y="-10" width="140" height="240" fill="${o.sh ?? dark(fill, 0.5)}" opacity="${o.op ?? 0.5}"/>`}${o.extra ?? ''}</g>` +
    (sw > 0 ? `<path d="${d}" fill="none" stroke="${o.line ?? C.ink}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>` : '');
}
const pe = (cx, cy, rx, ry, fill, o = {}) => part(ellD(cx, cy, rx, ry), fill, { cut: cx + rx * 0.2, ...o });
const ln = (d, col, w, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
const rect = (x, y, w, h, fill, o = {}) => part(`M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`, fill, { cut: x + w * 0.62, ...o });
function eyePair(lx, rx, y, er, iris) {
  let s = '';
  for (const [x, k] of [[lx, 1], [rx, 0.9]]) {
    const w = er * k, h = er * 1.4 * k;
    s += ell(x, y, w, h, `fill="${C.ink}"`) + ell(x, y + 0.4, w * 0.78, h * 0.86, `fill="${iris}"`) + ell(x, y - h * 0.25, w * 0.78, h * 0.4, `fill="${dark(iris, 0.5)}" opacity="0.6"`) + ell(x - w * 0.3, y - h * 0.4, 0.75, 0.75, 'fill="#fff"') +
      ln(`M${f1(x - w - 0.3)} ${f1(y - h * 0.35)}Q${f1(x)} ${f1(y - h - 0.8)} ${f1(x + w + 0.5)} ${f1(y - h * 0.5)}`, C.ink, 1.3);
  }
  return s;
}
const sw = 1.3;
const boots = (col) => part('M24.5 80L31 80L31 88.5Q33.4 89.5 33 92L22 92Q21.6 89.8 24.5 88.5Z', col, { cut: 28, sw }) + part('M33.5 80L40 80L40 88.5Q42.6 89.6 42.6 92L32 92Q31.6 89.5 33.5 88.5Z', col, { cut: 37, sw });
// cabeca 64x96 (mesma geometria do viajante)
function head(o) {
  let s = o.hairBackD ? part(o.hairBackD, o.hairC, { cut: 34, sh: dark(o.hairC, 0.6), op: 0.6, sw }) : '';
  s += part('M30 37L36 37L36.6 43L29.4 43Z', C.skin, { cut: 32, sh: C.skinSh, op: 0.6, sw: 1 });
  s += part('M24.3 28.5Q24 21 33 20.5Q42 21 41.7 28.5Q41.5 37 33 38.8Q24.5 37 24.3 28.5Z', C.skin, { cut: 37, sh: C.skinSh, op: 0.5, sw });
  s += ell(33, 26.5, 8.4, 3.2, `fill="${C.ink}" opacity="0.25"`);
  s += eyePair(29.2, 37.4, 30.4, 2.15, o.eye);
  s += ell(26.6, 34, 1.6, 0.9, `fill="${C.wine}" opacity="0.2"`) + ell(39.4, 34, 1.6, 0.9, `fill="${C.wine}" opacity="0.2"`);
  s += ln('M31.6 35.4Q33.6 36.7 35.6 35.4', C.wine, 0.9) + ln('M33.4 32.4l0.4 1.4', C.skinSh, 0.7);
  if (o.mid) s += ln('M27 33.4Q28 34.6 29.6 34.4M39 34.4Q40.6 34.6 41 33.2', C.skinSh, 0.6, 0.8) + ln('M27.4 32.4Q29 33.2 30.8 32.6', C.skinSh, 0.5, 0.7); // olheiras/rugas
  if (o.after) s += o.after;
  if (o.fringeD) s += part(o.fringeD, o.hairC, { cut: 35, sh: dark(o.hairC, 0.6), op: 0.6, sw });
  return s;
}
const shadow = () => ell(32, 91.5, 16, 4.8, 'fill="#000" opacity="0.35"');
const patch = (x, y, w, h, col, rot = 0) => `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}" stroke="${C.ink}" stroke-width="0.5"/><path d="M${x + 0.8} ${y + 0.8}L${x + w - 0.8} ${y + 0.8}M${x + 0.8} ${y + h - 0.8}L${x + w - 0.8} ${y + h - 0.8}" stroke="${C.cream}" stroke-width="0.4" stroke-dasharray="1 0.8" opacity="0.8"/></g>`;
const crateS = (x, y, w, h, o = {}) => part(`M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`, o.col ?? C.woodL, { cut: x + w * 0.6, sw: 1.1, extra: `<path d="M${x} ${y + h * 0.33}L${x + w} ${y + h * 0.33}M${x} ${y + h * 0.66}L${x + w} ${y + h * 0.66}" stroke="${C.woodD}" stroke-width="0.6" opacity="0.8"/>` + (o.x ? `<path d="M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}" stroke="${C.woodD}" stroke-width="1"/>` : '') });

// ---------------------------------------------------------------- ODO (mascate, meia-idade)
function odo(k) {
  const g = [shadow()];
  if (k === 1) { // casaco mostarda remendado, caixotes empilhados as costas, bone de aba
    g.push(crateS(37, 30, 19, 19, { x: true }) + crateS(38.4, 49, 17, 17) + crateS(40, 17, 13, 13, { col: C.woodM }));
    g.push(ln('M36 30L36 66M57 30L57 66', C.pack, 1.4) + `<circle cx="56" cy="22" r="0" />`);
    g.push(part('M52 66Q56 74 54 82L51 81Q52.4 74 49.4 67Z', C.pack, { sw: 0.9 }) + pe(50.6, 83.4, 3.1, 3.1, C.stone, { sw: 1 }) + ln('M48.4 82.6Q50.6 81 52.8 82.6', C.ink, 0.6));
    g.push(boots(C.woodD));
    g.push(part('M24.5 56L39.5 56L40.4 82L25 82Z', '#4a4036', { cut: 33, sw }));
    g.push(part('M23.4 42Q32 39 41.6 42L44.6 82Q32 87 20 82Z', C.mustard, { cut: 34, sw, extra: patch(24, 62, 7, 7, C.mossD, -6) + patch(36, 70, 7, 6, C.wine, 5) + patch(26.5, 74, 6, 5, C.cream, 3) + ln('M32.8 46L32.8 82', C.ink, 0.7, 0.7) + [51, 56, 61].map((y) => `<circle cx="32.8" cy="${y}" r="0.9" fill="${C.woodD}"/>`).join('') + ln('M20.4 81Q32 86 44.2 81', C.woodD, 1.2, 0.7) }));
    g.push(part('M22.6 44Q19.6 52 20 62L24.4 62.6Q24.6 52 26.2 46Z', C.mustard, { cut: 22, sw, extra: patch(20.4, 52, 4, 4, C.mossD) }) + part('M42.4 44Q45.4 52 45 62L40.6 62.6Q40.4 52 38.8 46Z', C.mustard, { cut: 41, sw }));
    g.push(pe(22.2, 63.6, 2.5, 2.8, C.skin, { sw: 1.1, sh: C.skinSh }) + pe(42.8, 63.6, 2.5, 2.8, C.skin, { sw: 1.1, sh: C.skinSh }));
    g.push(part('M24 59.4L41 59.4L41.4 62.6L23.6 62.6Z', C.woodD, { cut: 34, sw: 1 }) + `<rect x="30.6" y="58.8" width="4.4" height="4.4" fill="none" stroke="${C.gold}" stroke-width="1"/>`);
    g.push(part('M36 60L42 60L42.6 68L35.6 68Z', C.pack, { cut: 39, sw: 1, extra: ln('M36 63.4L42.4 63.4', C.ink, 0.5, 0.6) }));
    g.push(part('M27 40.4Q33 43 39 40.4L38 46L33 48.4L28 46Z', C.cream, { cut: 33, sw: 1 }) + part('M23.8 42.6Q32 38 41.2 42.6L39.4 45Q32 41.6 25.6 45Z', mix(C.mustard, C.woodM, 0.35), { cut: 34, sw }));
    g.push(head({ hairBackD: 'M23.4 28Q23 19.6 33 19Q43 19.6 42.6 28L42.4 34L40 30L26 30L23.8 34Z', hairC: C.hairGrey, eye: '#a8843a', mid: true,
      after: part('M25.4 31Q26 38.6 33 41.6Q40 38.6 40.6 31Q37.4 36.6 33 35.8Q28.6 36.6 25.4 31Z', C.hairGrey, { cut: 34, sh: dark(C.hairGrey, 0.6), op: 0.6, sw: 1 }) + part('M28.4 35.2Q30.8 33.4 33 35Q35.2 33.4 37.6 35.2Q35.2 37.2 33 36Q30.8 37.2 28.4 35.2Z', C.hairGrey, { cut: 34, sh: dark(C.hairGrey, 0.6), op: 0.6, sw: 0.9 }) + ln('M26.6 27.4Q29.4 25.6 32 27M34.4 27Q37.2 25.6 39.6 27.4', C.hairGrey, 1.4),
      fringeD: 'M24.4 26.6Q24.6 22 33 21.6Q41.4 22 41.6 26.6Q38 24.4 33 25.2Q28 24.4 24.4 26.6Z' }));
    g.push(part('M23 22.4Q24 14 33 13.6Q42 14 43 22.4Q33 25 23 22.4Z', C.mossD, { cut: 36, sw, extra: ln('M25 21Q33 23.4 41 21', C.ink, 0.6, 0.5) }) + part('M22 22L44.6 22Q45.4 24.4 43 25.4L24 25.6Q21.4 24.6 22 22Z', C.mossD, { cut: 36, sw: 1.1 }) + `<path d="M36 16L40.6 12" stroke="${C.gold}" stroke-width="1.2" stroke-linecap="round"/>`);
  } else { // carroça de mao puxada, casaco verde-azulado com colete, careca com costeletas
    g.push(part('M41 60L62 57L62 75L41 79Z', C.woodM, { cut: 54, sw, extra: ln('M41 66L62 63M41 72L62 69', C.woodD, 0.7, 0.8) }));
    g.push(crateS(43, 49, 9.6, 10, { x: true }) + crateS(53, 46.6, 8.4, 10.6, { col: C.woodM }) + part('M44 42L52 42L52 49L44 49Z', C.pack, { cut: 49, sw: 1, extra: ln('M44.6 44.6L51.6 44.6', C.ink, 0.5, 0.6) }));
    g.push(ln('M42 58L47 53M55 55L58 49', C.pack, 1) + ln('M40 62.6L33 63.6', C.woodL, 2.6) + ln('M40 62.6L33 63.6', C.ink, 0.6, 0.6));
    g.push(boots(C.woodD));
    g.push(part('M24.5 56L39.5 56L40.4 82L25 82Z', '#3a3a44', { cut: 33, sw }));
    g.push(part('M23.4 42Q32 39 41.6 42L45 80Q32 86 19 80Z', C.teal, { cut: 34, sw, extra: patch(22, 66, 7, 7, C.ocher, 5) + patch(37, 58, 6, 6, C.cream, -4) + ln('M32.8 46L32.8 82', C.ink, 0.7, 0.6) + ln('M19.6 79.6Q32 85 44.6 79.6', C.woodD, 1.2, 0.7) }));
    g.push(part('M26 47L39.6 47L40 62L25.6 62Z', C.woodD, { cut: 34, sw, extra: [50, 54, 58].map((y) => `<circle cx="32.8" cy="${y}" r="0.9" fill="${C.gold}"/>`).join('') }));
    g.push(part('M22.6 44Q19.6 50 20.4 58L24.4 58.6Q24.4 51 26.2 46Z', C.teal, { cut: 22, sw }) + part('M42.4 44Q45 50 43.6 57L39.8 57.4Q40.4 51 38.8 46Z', C.teal, { cut: 41, sw }));
    g.push(part('M20.4 57.4L24.4 58L24.2 61L20.4 60.6Z', C.cream, { sw: 0.9 }) + pe(22, 63, 2.5, 2.8, C.skin, { sw: 1.1, sh: C.skinSh }) + pe(40.6, 61.6, 2.5, 2.8, C.skin, { sw: 1.1, sh: C.skinSh }));
    g.push(part('M24 43L33 51L42 43L40 41Q33 44 26 41Z', C.cream, { cut: 33, sw: 1 }) + part('M24.4 40.6Q33 44.4 41.6 40.6L42 43.4Q33 47 24 43.4Z', C.wine, { cut: 34, sw: 1, extra: '' }));
    g.push(head({ hairBackD: 'M24 33Q22 26 24.6 22.4L27 26L26.4 33Z', hairC: C.hairBrown, eye: C.mossL, mid: true,
      after: part('M25 31Q25.6 36.4 29 37.6Q27.6 35.6 28 33.6Z', C.hairBrown, { cut: 34, sw: 0.8 }) + part('M26.4 35.4Q29.6 33 33 35Q36.4 33 39.6 35.4Q38 38.6 35 37Q33 36.4 31 37Q28 38.6 26.4 35.4Z', C.hairBrown, { cut: 34, sh: dark(C.hairBrown, 0.6), op: 0.6, sw: 0.9 }) + ln('M27 27.2Q29.6 25.6 32 27.2M34.4 27.2Q37 25.6 39.6 27.2', C.hairBrown, 1.5),
      fringeD: 'M30.6 21.4Q33 20.8 35.4 21.4Q33 21.8 30.6 21.4Z' }));
    g.push(part('M41.4 25Q43.4 26 42.6 31L40.8 31.4L40.6 26Z', C.hairBrown, { cut: 41, sw: 0.8 }));
    // roda (a frente, ao lado da carroca)
    g.push(`<circle cx="51.5" cy="84" r="7.6" fill="${C.ink}"/><circle cx="51.5" cy="84" r="6.2" fill="${C.woodL}"/><circle cx="51.5" cy="84" r="4.4" fill="${C.woodD}"/>` + ln('M51.5 77.8L51.5 90.2M45.3 84L57.7 84M47.1 79.6L55.9 88.4M55.9 79.6L47.1 88.4', C.woodL, 0.9) + `<circle cx="51.5" cy="84" r="1.3" fill="${C.iron}"/>`);
  }
  return S(64, 96, `<!-- Ancora: pes em (32,92) (x0.5, y0.9583), quadro 64x96; 1 direcao (S, 3/4 frontal) -->${g.join('')}`);
}

// ---------------------------------------------------------------- SELA (estalajadeira, adulta)
function sela(k) {
  const g = [shadow()];
  if (k === 1) { // vestido verde, avental creme, coque loiro, caneca espumante
    g.push(part('M21 29Q20 13 33 12.6Q46 13 45 29L46 40Q41 44 40 36L26 36Q25 44 20 40Z', C.blonde, { cut: 35, sh: dark(C.blonde, 0.55), op: 0.6, sw: 0 }));
    g.push(boots(C.woodD));
    g.push(part('M25.6 54L39.4 54Q47 68 49.6 83Q41 87 33 85Q25 87 16.4 83Q19 68 25.6 54Z', C.leafGreen, { cut: 34, sw, extra: ln('M18 80Q25 84 33 82Q41 84 48.6 80', C.mossD, 1.2, 0.8) }));
    g.push(part('M24.6 41Q33 38.6 40.6 41L40.2 56L25.4 56Z', C.leafGreen, { cut: 34, sw }));
    g.push(part('M22.4 42.4Q19.6 50 20 58L24.2 58.6Q24.4 50 26 44Z', C.cream, { cut: 22, sw }) + part('M42.6 42.4Q45.4 50 45 58L41 58.6Q40.8 50 39 44Z', C.cream, { cut: 41, sw }));
    g.push(part('M26.8 50L38.8 50L40.4 56.6L44.2 83.6Q33 87.4 21.6 83.6L25.4 56.6Z', C.cream, { cut: 34, sw, extra: `<rect x="28.4" y="66" width="9.4" height="7.4" fill="none" stroke="${C.tan}" stroke-width="0.8"/>` + ell(41.6, 74, 1.4, 0.8, `fill="${C.tan}" opacity="0.6"`) + ln('M25.6 56.6Q33 59.2 40.4 56.6', C.tan, 0.7, 0.8) }));
    g.push(ln('M27.4 50Q33 46.4 38.2 50', C.cream, 1.4) + ln('M27 50L27.6 43M38.4 50L38 43', C.cream, 1.2) + part('M24 42.4L29 40.6L28 45Z M42 42.4L37 40.6L38 45Z', C.leafGreen, { sw: 0.8 }));
    g.push(part('M38 56L44.6 56L45 61L38.4 60.6Z M24 58L19.6 58.6L19.4 63L24 62.2Z', C.cream, { sw: 0, sh: false }));
    g.push(pe(42.6, 61, 2.6, 2.8, C.skin, { sw: 1.1, sh: C.skinSh }));
    // caneca na mao esquerda (lado da luz), erguida
    g.push(pe(21.6, 61.6, 2.6, 2.8, C.skin, { sw: 1.1, sh: C.skinSh }));
    g.push(part('M15.8 54.6L23 54.6L22.4 63.4L16.4 63.4Z', C.woodL, { cut: 20, sw: 1, extra: ln('M15.8 58L23 58', C.iron, 0.8) }) + ln('M23 56Q26.4 57.4 23 61.4', C.ink, 1.6) + ln('M23 56Q26 57.4 23 61', C.woodL, 0.8));
    g.push(`<circle cx="17.4" cy="54" r="2" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.7"/><circle cx="20.4" cy="53.2" r="2.2" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.7"/><circle cx="22.2" cy="54.4" r="1.5" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.7"/>`);
    g.push(pe(22, 63.6, 1.8, 1.8, C.skin, { sw: 1, sh: C.skinSh }));
    g.push(head({ hairC: C.blonde, eye: C.mossL,
      fringeD: 'M24.4 28.4Q24 21.4 33 20.8Q42 21.4 41.6 28.4Q38.4 23.4 34.6 25.2Q31.4 27 28.2 24.8Q26 25.6 24.4 28.4Z' }));
    g.push(`<circle cx="33" cy="12.6" r="5.6" fill="${C.ink}"/>` + pe(33, 12.6, 5, 5, C.blonde, { cut: 34, sw: 0, sh: dark(C.blonde, 0.6), op: 0.6 }) + ln('M29.6 11.6Q32 9.6 35 10.4', C.mist, 0.8, 0.5));
    g.push(part('M23.4 19.6Q33 15 42.6 19.6L42.6 22.4Q33 18.4 23.4 22.4Z', C.cream, { cut: 37, sw: 1 }));
  } else { // vestido ferrugem, lenco laranja, pano no ombro, bandeja com canecas
    g.push(part('M22.6 29Q22 15 33 14.4Q44 15 43.4 29L44 38Q40.6 40 39 36L27 36Q25.4 40 22 38Z', C.raven, { cut: 35, sh: C.ink, op: 0.6, sw: 0 }));
    g.push(boots(C.plum));
    g.push(part('M25.6 54L39.4 54Q47 68 49 84Q41 87.6 33 85.6Q25 87.6 17 84Q19 68 25.6 54Z', C.russet, { cut: 34, sw, extra: ln('M18.4 81Q25 85 33 83Q41 85 47.6 81', C.woodD, 1.2, 0.8) }));
    g.push(part('M24.6 41Q33 38.6 40.6 41L40.2 56L25.4 56Z', C.russet, { cut: 34, sw }));
    g.push(part('M22.4 42.4Q19.6 50 20.4 57L24.2 57.6Q24.4 50 26 44Z', C.cream, { cut: 22, sw }) + part('M42.6 42.4Q45.4 49 44.6 55L41 55.6Q41 50 39 44Z', C.cream, { cut: 41, sw }));
    g.push(part('M25 52.4L40 52.4L41 58L44.4 84Q33 88 21.4 84L24.4 58Z', C.cream, { cut: 34, sw, extra: ln('M25 58Q33 60.4 41 58', C.tan, 0.7, 0.8) + ln('M33 60L33 86', C.tan, 0.5, 0.5) }));
    g.push(ln('M29 52.4L27.6 43M37 52.4L38.6 43', C.cream, 1.5) + part('M25.6 43L30.4 41.4L28.6 46.6Z M41.4 43L36.6 41.4L38.4 46.6Z', C.russet, { sw: 0.8 }));
    g.push(part('M20 43.4L26.6 42L28 55L21.4 56.6Z', C.mist, { cut: 24, sw: 1, sh: dark(C.mist, 0.5), op: 0.6, extra: ln('M21 48L27 47M21.4 52L27.4 51', C.slate, 0.6, 0.7) }));
    // bandeja na mao direita (a frente)
    g.push(pe(42.2, 58.6, 2.5, 2.7, C.skin, { sw: 1.1, sh: C.skinSh }) + pe(21.4, 61, 2.5, 2.7, C.skin, { sw: 1.1, sh: C.skinSh }));
    g.push(ell(46, 56.4, 12, 3, `fill="${C.ink}"`) + ell(46, 55.6, 11, 2.5, `fill="${C.iron}"`) + ell(44, 55.2, 6, 1.2, `fill="${C.mist}" opacity="0.2"`));
    g.push(part('M41.4 46.6L47 46.6L46.6 55L41.8 55Z', C.woodL, { cut: 45, sw: 0.9, extra: ln('M41.4 50L47 50', C.iron, 0.6) }) + part('M49.4 49.6L54.4 49.6L54 55.4L49.8 55.4Z', C.woodL, { cut: 52, sw: 0.9 }) + ln('M47 48.4Q49.4 49.4 47.2 52.4', C.ink, 1.2));
    g.push(`<circle cx="43.4" cy="46" r="1.8" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.6"/><circle cx="45.8" cy="45.6" r="1.7" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.6"/>`);
    g.push(head({ hairC: C.raven, eye: '#8a5a3a',
      fringeD: 'M24.8 28Q24.4 21.6 33 21Q41.6 21.6 41.2 28Q39 24.2 34.4 25.6Q31 23.8 28 26Q26 25.6 24.8 28Z' }));
    // lenco laranja amarrado
    g.push(part('M23.2 22.6Q23.8 13.6 33 13.2Q42.2 13.6 42.8 22.6Q33 19 23.2 22.6Z', C.kerchief, { cut: 36, sw, extra: ln('M26 20.6Q33 18 40 20.6', C.cream, 0.7, 0.8) + [28, 33, 38].map((x) => `<circle cx="${x}" cy="${x === 33 ? 16.4 : 18.2}" r="0.7" fill="${C.cream}"/>`).join('') }));
    g.push(part('M41 17.6L48 14L47 20.4L42.6 21Z', C.kerchief, { cut: 44, sw: 1.1 }) + part('M42.4 20L46 25.4L43.4 25.4L40.6 21.6Z', C.kerchief, { cut: 42, sw: 1 }));
  }
  return S(64, 96, `<!-- Ancora: pes em (32,92) (x0.5, y0.9583), quadro 64x96; 1 direcao (S, 3/4 frontal) -->${g.join('')}`);
}

// ---------------------------------------------------------------- RETRATOS 96x96
function portrait(spec) {
  const g = [], id = nid('fr'), opt = spec.opt;
  g.push(`<clipPath id="${id}">${opt === 1 ? '<rect x="3" y="3" width="90" height="90" rx="7"/>' : '<ellipse cx="48" cy="48" rx="44" ry="45"/>'}</clipPath>`);
  const inner = [`<rect width="96" height="96" fill="${spec.bg}"/>`];
  if (opt === 1) inner.push(`<circle cx="48" cy="44" r="38" fill="${spec.bg2}" opacity="0.6"/><circle cx="48" cy="44" r="38" fill="none" stroke="${C.ink}" stroke-width="1.2" opacity="0.5"/><rect x="0" y="82" width="96" height="14" fill="${C.ink}" opacity="0.35"/>`);
  else inner.push(`<ellipse cx="48" cy="48" rx="36" ry="38" fill="${spec.bg2}"/><path d="M48 4L52 18L48 14L44 18Z M92 48L78 52L82 48L78 44Z M48 92L44 78L48 82L52 78Z M4 48L18 44L14 48L18 52Z" fill="${C.gold}" opacity="0.35"/>`);
  const eyes = (iris) => {
    let s = '';
    for (const [x, kk] of [[38.6, 1], [58.6, 0.92]]) {
      const w = 5.2 * kk, h = 6.9 * kk, y = 46.6, eid = nid('e');
      s += ell(x, y, w + 0.8, h + 0.8, `fill="${C.ink}"`) + ell(x, y, w, h, 'fill="#f0f2f8"') +
        `<clipPath id="${eid}">${ell(x, y, w, h, '')}</clipPath><g clip-path="url(#${eid})">${ell(x + 0.3, y + 0.8, w * 0.82, h * 0.88, `fill="${iris}"`)}${ell(x + 0.3, y - h * 0.3, w * 0.82, h * 0.5, `fill="${dark(iris, 0.55)}" opacity="0.7"`)}${ell(x + 0.3, y + 1.2, w * 0.38, h * 0.42, `fill="${C.ink}"`)}</g>` +
        ell(x - w * 0.32, y - h * 0.38, 1.6, 1.6, 'fill="#fff"') + ell(x + w * 0.3, y + h * 0.4, 0.8, 0.8, 'fill="#fff"') +
        ln(`M${f1(x - w - 1.2)} ${f1(y - h * 0.2)}Q${f1(x - w * 0.4)} ${f1(y - h - 1.8)} ${f1(x + w + 1.4)} ${f1(y - h * 0.45)}`, C.ink, 2.4) + ln(`M${f1(x + w + 0.4)} ${f1(y - h * 0.45)}l1.8 -0.6`, C.ink, 1.4);
    }
    return s;
  };
  const psw = 1.8;
  inner.push(spec.back ?? '');
  inner.push(part('M3 96Q6 78 30 72L48 80L66 72Q90 78 93 96Z', spec.cloth, { cut: 52, sw: psw, extra: spec.clothX ?? '' }));
  inner.push(spec.mid ?? '');
  let f = part('M41.4 62L54.6 62L56 78L40 78Z', C.skin, { cut: 46, sh: C.skinSh, op: 0.7, sw: psw });
  f += part('M29 44Q28 26 48 24Q68 26 67 44Q66 62 48 66Q30 62 29 44Z', C.skin, { cut: 54, sh: C.skinSh, op: 0.5, sw: psw });
  f += ell(48, 31, 17, 5, `fill="${C.ink}" opacity="0.22"`);
  f += ell(34.4, 54.6, 4.4, 2.4, `fill="${C.wine}" opacity="0.18"`) + ell(62.4, 54.6, 4.4, 2.4, `fill="${C.wine}" opacity="0.18"`);
  f += ln('M32 38.6Q38 35.6 44.4 38', spec.brow, 2.2) + ln('M53 38Q59 35.4 64.6 38.8', spec.brow, 2.2);
  f += eyes(spec.iris);
  if (spec.mid) f += ln('M30.6 51Q33 54.4 35.4 55.6M66 51Q63.4 54.4 61 55.6', C.skinSh, 1, 0.8) + ln('M31.4 52.2Q35 53.6 38 52.6', C.skinSh, 0.8, 0.6);
  f += ln('M48.6 52.4L47.6 55.4Q48.6 56.2 50 55.6', C.skinSh, 1.2);
  f += `<path d="M43.6 59.6Q48.6 62.4 53.6 59.6Q48.6 60.6 43.6 59.6Z" fill="${C.wine}" stroke="${C.wine}" stroke-width="1.4" stroke-linejoin="round"/>`;
  f += spec.faceX ?? '';
  f += part(spec.fringe, spec.hairC, { cut: 52, sh: dark(spec.hairC, 0.6), op: 0.6, sw: psw });
  inner.push(f);
  inner.push(spec.front ?? '');
  g.push(`<g clip-path="url(#${id})">${inner.join('')}</g>`);
  g.push(opt === 1
    ? `<rect x="3" y="3" width="90" height="90" rx="7" fill="none" stroke="${C.ink}" stroke-width="3"/><rect x="5.6" y="5.6" width="84.8" height="84.8" rx="5" fill="none" stroke="${C.gold}" stroke-width="1"/>`
    : `<ellipse cx="48" cy="48" rx="44" ry="45" fill="none" stroke="${C.ink}" stroke-width="3.4"/><ellipse cx="48" cy="48" rx="41.4" ry="42.4" fill="none" stroke="${C.gold}" stroke-width="1.6"/>`);
  return S(96, 96, g.join(''));
}
const beard = (c) => part('M31 52Q32 68 48 72Q64 68 65 52Q58 62 48 60.4Q38 62 31 52Z', c, { cut: 54, sh: dark(c, 0.6), op: 0.6, sw: 1.4 }) + part('M38 57.6Q43 54.4 48 57.4Q53 54.4 58 57.6Q55 62.6 48 60Q41 62.6 38 57.6Z', c, { cut: 52, sh: dark(c, 0.6), op: 0.6, sw: 1.2 });
const PORT = {
  'odo-1': { opt: 1, bg: '#2a3a2e', bg2: C.mossM, hairC: C.hairGrey, brow: C.hairGrey, iris: '#a8843a', mid: true, cloth: C.mustard,
    clothX: `<path d="M30 76L48 90L66 76" fill="none" stroke="${C.woodD}" stroke-width="2"/>`,
    mid_: '', fringe: 'M28.6 44Q26.6 24 48 22Q69.4 24 67.4 44Q63 34 56 34Q48 40 40 34Q33 34 28.6 44Z',
    back: part('M20 30Q22 16 48 14Q74 16 76 30L74 48L22 48Z', C.hairGrey, { cut: 56, sh: dark(C.hairGrey, 0.6), op: 0.6, sw: 1.8 }),
    mid: part('M58 36L80 30L84 62L58 66Z', C.woodL, { cut: 70, sw: 1.8, extra: ln('M58 46L84 42M58 56L84 52', C.woodD, 1.2, 0.8) }) + part('M64 20L82 16L84 32L64 34Z', C.woodM, { cut: 74, sw: 1.8 }),
    faceX: beard(C.hairGrey) + ln('M31 40.6Q38 37.6 44.4 40', C.hairGrey, 2.4) + ln('M53 40Q59 37.4 64.6 40.8', C.hairGrey, 2.4),
    front: part('M22 24Q26 6 48 5Q70 6 74 24Q48 31 22 24Z', C.mossD, { cut: 56, sw: 1.8 }) + part('M18 26Q48 36 78 26L76 31Q48 41 20 31Z', C.mossD, { cut: 58, sw: 1.8 }) + `<path d="M62 10L74 2" stroke="${C.gold}" stroke-width="2.4" stroke-linecap="round"/>` },
  'odo-2': { opt: 2, bg: '#1f3333', bg2: mix(C.teal, C.ink, 0.35), hairC: C.hairBrown, brow: C.hairBrown, iris: C.mossL, mid: true, cloth: C.teal,
    clothX: `<path d="M34 74L48 90L62 74L56 72L48 80L40 72Z" fill="${C.wine}" stroke="${C.ink}" stroke-width="1.6" stroke-linejoin="round"/>`,
    back: part('M16 60L40 50L48 96L10 96Z', C.woodM, { cut: 28, sw: 1.8 }) + part('M66 84L90 76L94 96L66 96Z', C.woodL, { cut: 80, sw: 1.8, extra: ln('M70 88L92 82', C.woodD, 1.2, 0.8) }) + part('M70 70L88 66L90 78L72 82Z', C.pack, { cut: 80, sw: 1.6 }),
    faceX: part('M33 52Q38 49 48 55Q58 49 63 52Q60 63 52 60Q48 58.4 44 60Q36 63 33 52Z', C.hairBrown, { cut: 52, sh: dark(C.hairBrown, 0.6), op: 0.6, sw: 1.4 }) + ln('M31.6 52.4Q28.6 52 28 48.4M64.4 52.4Q67.4 52 68 48.4', C.hairBrown, 2) + part('M27 34L30 28L31 44L28 46Z M69 34L66 28L65 44L68 46Z', C.hairBrown, { cut: 66, sw: 1 }) + ln('M31 40Q38 37 44.4 39.6', C.hairBrown, 2.6) + ln('M52.6 39.6Q59 37 65 40', C.hairBrown, 2.6) + ln('M36 28Q44 24.6 52 25', C.mist, 1.4, 0.4),
    fringe: 'M30 24Q48 21 66 24Q48 25.6 30 24Z',
    front: `<path d="M16 60Q30 52 40 62" fill="none"/>` },
  'sela-1': { opt: 1, bg: '#33302a', bg2: C.leafGreen, hairC: C.blonde, brow: '#8a6a30', iris: C.mossL, cloth: C.leafGreen,
    clothX: part('M34 76L48 96L62 76Q48 86 34 76Z', C.cream, { cut: 50, sw: 1.6 }),
    back: part('M18 46Q16 12 48 10Q80 12 78 46L82 80Q70 88 66 72L64 52L32 52L30 72Q26 88 14 80Z', C.blonde, { cut: 56, sh: dark(C.blonde, 0.6), op: 0.6, sw: 1.8 }),
    mid: part('M62 66L84 58Q90 58 90 66L88 84Q80 90 62 84Z', C.woodL, { cut: 78, sw: 1.8, extra: ln('M62 72L90 66M62 78L90 72', C.iron, 1.6, 0.9) }) + `<circle cx="70" cy="58" r="6" fill="${C.mist}" stroke="${C.ink}" stroke-width="1.6"/><circle cx="80" cy="56" r="6.4" fill="${C.mist}" stroke="${C.ink}" stroke-width="1.6"/><circle cx="86" cy="60" r="4.4" fill="${C.mist}" stroke="${C.ink}" stroke-width="1.6"/>`,
    fringe: 'M28.4 46Q26 22 48 20Q70 22 67.6 46Q64 30 55 31Q48 40 41 31Q32 30 28.4 46Z',
    front: `<circle cx="48" cy="13" r="12" fill="${C.ink}"/>` + pe(48, 13, 10.4, 10.4, C.blonde, { cut: 52, sw: 0, sh: dark(C.blonde, 0.6), op: 0.6 }) + ln('M40 10Q44 5.6 50 6.4', C.mist, 1.6, 0.5) + part('M30 26Q48 16 66 26L66 30Q48 20 30 30Z', C.cream, { cut: 56, sw: 1.6 }) },
  'sela-2': { opt: 2, bg: '#3a2a22', bg2: mix(C.russet, C.ink, 0.4), hairC: C.raven, brow: C.ink, iris: '#8a5a3a', cloth: C.russet,
    clothX: part('M32 74L48 96L64 74Q48 84 32 74Z', C.cream, { cut: 50, sw: 1.6 }),
    back: part('M20 50Q16 16 48 14Q80 16 76 50L78 62Q72 66 66 58L64 52L32 52L30 58Q24 66 18 62Z', C.raven, { cut: 56, sh: C.ink, op: 0.6, sw: 1.8 }),
    mid: part('M2 80L22 70L28 96L2 96Z', C.mist, { cut: 14, sw: 1.8, sh: dark(C.mist, 0.5), op: 0.6, extra: ln('M6 84L24 78M8 90L26 86', C.slate, 1, 0.7) }),
    fringe: 'M28.6 46Q26 24 48 22Q70 24 67.4 46Q64 32 55 34Q48 42 41 33Q32 32 28.6 46Z',
    front: part('M16 36Q16 10 48 8Q80 10 80 36Q70 22 48 22Q26 22 16 36Z', C.kerchief, { cut: 56, sw: 1.8, extra: ln('M24 24Q48 12 72 24', C.cream, 1.2, 0.8) + [30, 42, 54, 66].map((x) => `<circle cx="${x}" cy="${20 - Math.abs(x - 48) * 0.1}" r="1.2" fill="${C.cream}"/>`).join('') }) + part('M70 20L88 12L86 28L74 30Z', C.kerchief, { cut: 80, sw: 1.8 }) + part('M76 28L88 38L80 40L72 32Z', C.kerchief, { cut: 78, sw: 1.6 }) },
};

// ---------------------------------------------------------------- exportacao e folha
const NPCS = [
  { id: 'odo', title: '(a) Odo, mascate de meia-idade', opts: { 1: { name: 'casaco mostarda remendado, caixotes empilhados às costas, boné verde de aba, barba grisalha', fn: () => odo(1), pk: 'odo-1' }, 2: { name: 'casaco verde-azulado e colete, carroça de mão puxada com caixotes e roda, careca com costeletas e bigode castanho', fn: () => odo(2), pk: 'odo-2' } } },
  { id: 'sela', title: '(b) Sela, estalajadeira adulta', opts: { 1: { name: 'vestido verde, avental creme, coque loiro, caneca de cerveja erguida', fn: () => sela(1), pk: 'sela-1' }, 2: { name: 'vestido ferrugem, avental, lenço laranja, pano no ombro e bandeja com canecas', fn: () => sela(2), pk: 'sela-2' } } },
];
const b64 = (p) => readFileSync(p).toString('base64');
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
  const sc = (svg, k) => svg.replace(/width="(\d+)" height="(\d+)"/, (m, w, h) => `width="${w * k}" height="${h * k}"`);
  const PLAYER = b64(join(APP, 'personagem', 'player_s.png')), TRAV = b64(join(APP, 'npcs', 'npc_traveler.png')), TRAVB = b64(join(APP, 'npcs', 'npc_traveler_b.png')), GOB = b64(join(APP, 'inimigos', 'goblin_scout.png')), GRASS = b64(join(APP, 'tile', 'tile_grass_1.png'));
  const ref = (label, d, w, h, k) => `<div class="it"><div class="cap">${label}</div><img src="data:image/png;base64,${d}" width="${w * k}" height="${h * k}"></div>`;
  let html = '';
  for (const N of NPCS) {
    html += `<h3>${N.title}</h3>`;
    for (const o of [1, 2]) {
      const O = N.opts[o], sp = O.fn(), po = portrait(PORT[O.pk]);
      const dir = join(OUT, 'npcs_cidade', N.id, `opcao_${o}`); mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `npc_${N.id}.svg`), sp); await png(sp, 64, 96, join(dir, `npc_${N.id}.png`));
      writeFileSync(join(dir, `portrait_${N.id}.svg`), po); await png(po, 96, 96, join(dir, `portrait_${N.id}.png`));
      const FY = 100, tile = (cx) => `<img src="data:image/png;base64,${GRASS}" style="position:absolute;left:${cx - 32}px;top:${FY - 16}px;width:64px;height:42px">`;
      const im = (d, cx, w, h, ay) => `<img src="data:image/png;base64,${d}" style="position:absolute;left:${cx - 32}px;top:${FY - ay}px;width:${w}px;height:${h}px">`;
      const scene = (k) => `<div class="scene" style="width:${216 * k}px;height:${124 * k}px"><div style="position:relative;width:216px;height:124px;transform:scale(${k});transform-origin:0 0">${[28, 80, 132, 184].map(tile).join('')}${im(TRAV, 28, 64, 96, 92)}<div style="position:absolute;left:48px;top:${FY - 92}px;width:64px;height:96px">${sp}</div>${im(PLAYER, 132, 64, 96, 92)}${im(GOB, 184, 64, 64, 60)}</div></div>`;
      html += `<h4>Opção ${o}: ${O.name}</h4><div class="row">${ref('jogador (aprovado) 3x', PLAYER, 64, 96, 3)}${ref('viajante (aprovada) 3x', TRAV, 64, 96, 3)}<div class="it"><div class="cap">${o}.1 npc_${N.id} 3x</div>${sc_(sp, 3)}</div><div class="it"><div class="cap">${o}.1 npc_${N.id} 6x</div>${sc_(sp, 6)}</div><div class="it"><div class="cap">${o}.2 portrait_${N.id} 96x96 (1x e 3x)</div>${po}<div style="height:6px"></div>${sc_(po, 3)}</div></div><div class="row" style="align-items:flex-start"><div><div class="cap2">escala de jogo: viajante, NPC, jogador, goblin (1x / 2x)</div>${scene(1)}</div><div>${scene(2)}</div></div>`;
    }
  }
  function sc_(svg, k) { return sc(svg, k); }
  const PAL = [['ink', C.ink], ['ameixa', C.plum], ['ardosia', C.slate], ['musgo esc.', C.mossD], ['musgo méd.', C.mossM], ['musgo claro', C.mossL], ['pedra', C.stone], ['vinho', C.wine], ['ouro', C.gold], ['pele', C.skin], ['névoa', C.mist],
    ['madeira #7a5c40/#5a4632/#3a2c22', C.woodL], ['ferro #4a4e5e', C.iron], ['creme #c8b898', C.cream], ['mostarda #a8842e', C.mustard], ['verde-azulado #3f6a6a', C.teal], ['verde vestido #46705a', C.leafGreen], ['ferrugem #8a5a3a', C.russet], ['lenço #b4682e', C.kerchief], ['cabelo grisalho #8a8478', C.hairGrey], ['cabelo castanho #5a4a3a', C.hairBrown], ['loiro #cfae6a', C.blonde], ['preto-roxo #2c2634', C.raven]];
  const pal = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;
  const css = `body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:1240px}h2{color:#14121c;margin:0 0 4px}h3{font:bold 14px sans-serif;color:#fff;margin:16px 0 6px;background:#14121c;padding:3px 8px}h4{font:bold 12px sans-serif;margin:10px 0 4px;color:#14121c}
  .sub{font:12px sans-serif;color:#14121c;margin-bottom:6px}.row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:8px}.it{border:2px solid #14121c;padding:6px 6px 4px;background:#6d727d}.cap{font:11px sans-serif;color:#fff;background:#14121c;margin:-6px -6px 4px;padding:1px 5px}.cap2{font:bold 11px sans-serif;color:#14121c;margin-bottom:2px}
  .scene{position:relative;overflow:hidden;background:#6d727d;display:inline-block;margin-right:8px;vertical-align:top}.pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}`;
  const head = `<h2>NPCs da cidade (Fase 6): Odo e Sela, 2 opções cada</h2><div class="sub">Sprite 64x96, âncora (32,92) = (0.5, 0.9583), vista S 3/4, PNG 2x + SVG; retrato 96x96 (opção 1 moldura quadrada, opção 2 camafeu oval, como o viajante). Comparados com o jogador, a viajante e o goblin aprovados. Cores novas listadas abaixo.</div>${pal}`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1300, height: 900 } });
  await page.setContent(`<html><head><style>${css}</style></head><body><div class="sheet" id="sheet">${head}${html}</div></body></html>`);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'npcs_cidade.png') });
  await browser.close();
  console.log('ok', join(OUT, 'npcs_cidade.png'));
}
await main();
