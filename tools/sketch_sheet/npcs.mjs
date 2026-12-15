// Esbocos da Fase 5 (subordinados): NPC viajante, marca de subordinado + icones de postura, retrato de dialogo. 2 opcoes por tema.
// Uso: node tools/sketch_sheet/npcs.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/npcs/{folha.png, viajante|marca|retrato/opcao_N/<nome>.svg e .png (2x)}. NAO toca em assets/approved.
// Estilo herdado de generate.mjs (cel-shading em 2 tons, luz alto-esquerda, contorno tinta) e vila.mjs (cenas sobre a grama V2).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'npcs');
const APP = join(ROOT, 'assets', 'approved');

// Paleta base (docs/design/arte.md) + extras registrados na folha (fora da paleta base).
const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossM: '#3f5e42', mossL: '#5f7f4b', bladeL: '#7a9a5a',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
  woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22', // ja usados na Fase 4
  auburn: '#8a4a32', cream: '#c8b898', tan: '#9a7a50', pack: '#6a4a34', ocher: '#8a7440', fur: '#d8ceb8', eyeRose: '#c0506e',
  cyan: '#5fd4e6', hostile: '#c0394f', skinSh: '#a98a7a',
};

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const ell = (cx, cy, rx, ry, a, rot = 0) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${rot ? `transform="rotate(${rot} ${f1(cx)} ${f1(cy)})"` : ''} ${a}/>`;
const ellD = (cx, cy, rx, ry) => `M${f1(cx - rx)} ${f1(cy)}A${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx + rx)} ${f1(cy)}A${f1(rx)} ${f1(ry)} 0 1 0 ${f1(cx - rx)} ${f1(cy)}Z`;
const S = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block">${inner}</svg>`;

// Forma com contorno tinta e faixa de sombra a direita de `cut` (cel-shading em 2 tons).
function part(d, fill, o = {}) {
  const id = nid('p'); const sw = o.sw ?? 1.3; const cut = o.cut ?? 34;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>` +
    `<g clip-path="url(#${id})">${o.sh === false ? '' : `<rect x="${cut}" y="-10" width="140" height="240" fill="${o.sh ?? dark(fill, 0.5)}" opacity="${o.op ?? 0.5}"/>`}${o.extra ?? ''}</g>` +
    (sw > 0 ? `<path d="${d}" fill="none" stroke="${o.line ?? C.ink}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>` : '');
}
const pe = (cx, cy, rx, ry, fill, o = {}) => part(ellD(cx, cy, rx, ry), fill, { cut: cx + rx * 0.2, ...o });
const ln = (d, col, w, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;

// ---------------------------------------------------------------- 1. VIAJANTE (64x96, pes em 32,92)
const TRAV_DEF = { w: 64, h: 96, ax: 32, ay: 92 };

function eyePair(lx, rx, y, er, iris) { // olhos grandes de anime: contorno tinta, iris em 2 tons, brilho branco, calha de cilios
  let s = '';
  for (const [x, k] of [[lx, 1], [rx, 0.9]]) {
    const w = er * k, h = er * 1.4 * k;
    s += ell(x, y, w, h, `fill="${C.ink}"`) + ell(x, y + 0.4, w * 0.78, h * 0.86, `fill="${iris}"`) + ell(x, y - h * 0.25, w * 0.78, h * 0.4, `fill="${dark(iris, 0.5)}" opacity="0.6"`) + ell(x - w * 0.3, y - h * 0.4, 0.75, 0.75, 'fill="#fff"') +
      ln(`M${f1(x - w - 0.3)} ${f1(y - h * 0.35)}Q${f1(x)} ${f1(y - h - 0.8)} ${f1(x + w + 0.5)} ${f1(y - h * 0.5)}`, C.ink, 1.3);
  }
  return s;
}

function traveler(o) {
  const g = []; const sw = 1.3;
  g.push(ell(32, 91.5, 16, 4.8, 'fill="#000" opacity="0.35"'));
  const boots = (col) => part('M24.5 80L31 80L31 88.5Q33.4 89.5 33 92L22 92Q21.6 89.8 24.5 88.5Z', col, { cut: 28, sw }) + part('M33.5 80L40 80L40 88.5Q42.6 89.6 42.6 92L32 92Q31.6 89.5 33.5 88.5Z', col, { cut: 37, sw });
  const head = (hairBackD, hairC, fringeD) => {
    let s = part(hairBackD, hairC, { cut: 34, sh: dark(hairC, 0.6), op: 0.6, sw });
    s += part('M30 37L36 37L36.6 43L29.4 43Z', C.skin, { cut: 32, sh: C.skinSh, op: 0.6, sw: 1 });
    s += part('M24.3 28.5Q24 21 33 20.5Q42 21 41.7 28.5Q41.5 37 33 38.8Q24.5 37 24.3 28.5Z', C.skin, { cut: 37, sh: C.skinSh, op: 0.5, sw });
    s += ell(33, 26.5, 8.4, 3.2, `fill="${C.ink}" opacity="0.25"`);
    s += eyePair(29.2, 37.4, 30.4, 2.15, o.eye);
    s += ell(26.6, 34, 1.6, 0.9, `fill="${C.wine}" opacity="0.2"`) + ell(39.4, 34, 1.6, 0.9, `fill="${C.wine}" opacity="0.2"`);
    s += ln('M31.6 35.4Q33.6 36.7 35.6 35.4', C.wine, 0.9) + ln('M33.4 32.4l0.4 1.4', C.skinSh, 0.7);
    s += part(fringeD, hairC, { cut: 35, sh: dark(hairC, 0.6), op: 0.6, sw });
    return s;
  };

  if (o.kind === 1) {
    // capa longa por tras (vinho, forro ameixa) e mochila com rolo de dormir a direita
    g.push(part('M24 41L42 41Q50 62 56 83Q44 88 32 85Q20 88 8 83Q14 62 24 41Z', C.wine, { cut: 34, sw, extra: `<path d="M8 83Q20 88 32 85Q44 88 56 83L55 79.5Q44 84.5 32 81.5Q20 84.5 9 79.5Z" fill="${C.plum}" opacity="0.9"/>` }));
    g.push(part('M40.5 44L54 43Q56.5 52 55.5 66Q48 70.5 41 67Z', C.pack, { cut: 47, sw, extra: ln('M41 52Q48 55 55 52', C.ink, 0.6, 0.6) + `<rect x="46" y="55" width="3.4" height="3.4" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"/>` }));
    g.push(part('M38.4 34.4L54.4 33.6Q57 33.6 57 36.4L57 40Q57 43 54.4 43L38.6 44Q35.8 44 35.8 41L35.8 37.4Q35.8 34.6 38.4 34.4Z', C.ocher, { cut: 47, sw, extra: ln('M43 34L43 44M50 33.6L50 43.6', C.plum, 1.3, 0.8) }));
    g.push(boots(C.woodD));
    // saia
    g.push(part('M26 55L39 55Q46 70 49 82Q40 85.6 33 83.6Q25 85.6 16 82Q20 70 26 55Z', C.woodM, { cut: 34, sw, extra: ln('M28 58L22 81M33 58L32 83M38 58L43 81', C.ink, 0.6, 0.45) + ln('M16.6 80Q25 84 33 82Q40 84 48.4 80', C.wine, 1.2, 0.9) }));
    // blusa, colete, mangas
    g.push(part('M25 41Q32 38.5 40 41L39.6 56L26 56Z', C.cream, { cut: 34, sw }));
    g.push(part('M22 42Q19.4 50 19.6 58L23.6 58.6Q24 50 25.6 44Z', C.cream, { cut: 22, sw }) + part('M42 42Q44.6 50 44.6 58L40.6 58.6Q40.2 50 38.6 44Z', C.cream, { cut: 41, sw }));
    g.push(part('M26.4 47L38.8 47L39.4 57L25.6 57Z', C.woodD, { cut: 34, sw, extra: [29.5, 33, 36.5].map((x) => `<circle cx="${x}" cy="51" r="0.7" fill="${C.gold}"/>`).join('') }));
    g.push(pe(21.6, 61, 2.6, 2.9, C.woodD, { sw: 1.1 }) + pe(42.6, 61, 2.6, 2.9, C.woodD, { sw: 1.1 }));
    // capelete, fecho e corrente
    g.push(part('M21 42Q32 36.5 43 42L46.4 52Q32 57.5 17.6 52Z', C.wine, { cut: 35, sw, extra: ln('M17.8 51.4Q32 56.6 46.2 51.4', C.gold, 0.9, 0.9) }));
    g.push(part('M28.6 38.6L32 44.6L35.4 38.6Q32 40.8 28.6 38.6Z', C.cream, { cut: 32, sw: 0.9 }));
    g.push(`<circle cx="32" cy="43" r="1.5" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.6"/>` + ln('M32 44.4Q32 47.5 34.6 48.5', C.gold, 0.7));
    // alca da mochila
    g.push(part('M24.6 41.4L28.4 41L41 58L37.6 58.6Z', C.woodL, { cut: 33, sw: 1, extra: '' }) + `<rect x="31.4" y="47.6" width="3.2" height="3.2" transform="rotate(32 33 49.2)" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"/>`);
    // cabeca, cabelo longo e chapeu de aba larga
    g.push(head('M22.5 27Q22.5 13 33 13Q43.5 13 43.5 27L45.4 49Q41.4 52 38.6 46.6L38 34L28 34L27.4 46.6Q24.4 52 20.6 49Z', C.auburn,
      'M24.5 28Q24 21.6 33 21Q42 21.6 41.5 28Q38.5 23.6 34.8 25Q31.6 27 28.4 24.6Q26 25.6 24.5 28Z'));
    g.push(part(ellD(33.5, 21.6, 17.4, 4.9), C.plum, { cut: 38, sw }));
    g.push(part('M25.2 22Q24.4 11 28 9.6Q33.5 8.4 39 9.6Q42.6 11 41.8 22Q33.5 25 25.2 22Z', C.plum, { cut: 37, sw, extra: `<path d="M24 18.4Q33.5 21.6 43 18.4L43 22Q33.5 25.4 24 22Z" fill="${C.wine}"/><path d="M26.6 12.4Q29 10.4 33 10" stroke="${C.mist}" stroke-width="0.8" fill="none" opacity="0.35" stroke-linecap="round"/>` }));
    g.push(`<rect x="30" y="19.4" width="3.8" height="3.4" fill="none" stroke="${C.gold}" stroke-width="1"/>`);
  } else {
    // mochila grande centrada com rolo, panela pendurada
    g.push(part('M18.4 40Q17.4 35.6 22 35L42 35Q46.6 35.6 46 40L47.4 66Q32 71 17.2 66Z', C.pack, { cut: 33, sw, extra: ln('M18 46Q32 50 46.6 46', C.ink, 0.6, 0.55) + ln('M17.4 58Q32 62 47 58', C.ink, 0.6, 0.45) }));
    g.push(part('M46 38Q46 35.6 48.6 35.6Q51.4 35.6 51.4 38L51.4 62Q51.4 64.4 48.6 64.4Q46 64.4 46 62Z', C.ocher, { cut: 49, sw, extra: ln('M45 43L52 43M45 56L52 56', C.plum, 1.4, 0.85) }));
    g.push(pe(15.8, 56, 3.4, 3.2, C.stone, { sw: 1 }) + ln('M13 54Q15.8 51.4 18.6 54', C.ink, 0.8));
    g.push(boots(C.plum));
    g.push(part('M26 54L39 54Q45 70 47.4 85Q40 88.4 32.6 86Q25 88.4 18 85Q20.6 70 26 54Z', C.wine, { cut: 34, sw, extra: `<path d="M29 56L36 56L37.6 86L28.2 86Z" fill="${C.plum}" opacity="0.9"/>` + ln('M18.4 83Q25 86.6 32.6 84.2Q40 86.6 47 83', C.gold, 1, 0.9) }));
    g.push(part('M25 40Q32 38 40 40L39.6 56L26 56Z', C.wine, { cut: 34, sw }));
    g.push(part('M22 42Q19 50 19.4 57L23.6 57.6Q24 50 25.6 44Z', C.wine, { cut: 22, sw }) + part('M42 42Q45 50 45.4 57L41.4 57.6Q41 50 39.6 44Z', C.wine, { cut: 41, sw }));
    g.push(part('M25.6 53L39.4 53L39.8 57.4L25.2 57.4Z', C.woodD, { cut: 34, sw: 1 }) + `<rect x="31" y="53.4" width="3.6" height="3.6" fill="none" stroke="${C.gold}" stroke-width="1"/>`);
    // lampiao na mao esquerda (lado da luz)
    g.push(ln('M20.6 60.6L19 64.4', C.ink, 0.9));
    g.push(`<circle cx="19" cy="68" r="7.2" fill="${C.gold}" opacity="0.2"/><circle cx="19" cy="68" r="4.6" fill="${C.gold}" opacity="0.22"/>`);
    g.push(part('M16.4 64.4L21.6 64.4L22 71.4Q19 72.6 16 71.4Z', C.gold, { cut: 19.6, sw: 1, sh: C.wine, op: 0.45 }) + `<rect x="15.8" y="63.2" width="6.4" height="1.6" fill="${C.ink}"/><rect x="15.8" y="71" width="6.4" height="1.6" fill="${C.ink}"/>` + ln('M19 64.6L19 70.6', C.ink, 0.5, 0.5));
    g.push(pe(21.4, 60.6, 2.6, 2.8, C.woodD, { sw: 1.1 }) + pe(42.8, 60.2, 2.6, 2.8, C.woodD, { sw: 1.1 }));
    // gola de pele e capelete curto de couro
    g.push(part('M19.6 42.4Q32 36.4 44.4 42.4L47.6 56Q32 61.4 16.4 56Z', C.tan, { cut: 35, sw, extra: ln('M17 55Q32 60.4 47 55', C.ink, 0.8, 0.5) + [24, 29, 34, 39, 44].map((x) => `<circle cx="${x}" cy="${57.4 + (x === 34 ? 0.6 : 0)}" r="0.7" fill="${C.gold}"/>`).join('') }));
    g.push(part('M31.6 51L33.4 51L33.4 56L31.6 56Z', C.woodD, { sw: 0.6 }));
    const furC = [[22.5, 41.6], [26.5, 39.8], [31, 39.4], [35.4, 39.6], [39.6, 40.2], [43, 42]];
    g.push(furC.map(([x, y]) => `<circle cx="${x}" cy="${y + 1.6}" r="3.3" fill="${C.ink}"/>`).join('') + furC.map(([x, y], i) => `<circle cx="${x}" cy="${y + 1.6}" r="2.5" fill="${i > 3 ? mix(C.fur, C.plum, 0.4) : C.fur}"/>`).join(''));
    g.push(`<circle cx="29.6" cy="44.4" r="1.2" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"/><circle cx="35.6" cy="44.4" r="1.2" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.5"/>` + ln('M30.4 44.6Q32.6 46.2 34.8 44.6', C.gold, 0.7));
    // cabeca: coque, franja, oculos de aviador na testa
    g.push(`<circle cx="33" cy="10.6" r="5.6" fill="${C.ink}"/>` + pe(33, 10.6, 5, 5, '#3a3050', { cut: 34, sw: 0, sh: C.ink, op: 0.5 }));
    g.push(head('M22.6 29Q21.6 14.4 33 13.6Q44.4 14.4 43.4 29L43.8 39Q40.6 41 38.6 38L38 33L28 33L27.4 38Q25.4 41 22.2 39Z', '#3a3050',
      'M24.6 28.6Q24 20.6 33 20Q42 20.6 41.6 28.6Q39.4 23.6 34.6 26Q31.2 23.8 28 26.4Q26 26 24.6 28.6Z'));
    g.push(ln('M27.6 14Q30 11.6 34 11.8', C.mist, 0.8, 0.45));
    g.push(part('M23.4 21.2Q33 16.8 42.6 21.2L42.6 23.6Q33 19.6 23.4 23.6Z', C.woodD, { cut: 36, sw: 0.9 }));
    g.push(`<circle cx="28.6" cy="19.6" r="3.9" fill="${C.ink}"/><circle cx="28.6" cy="19.6" r="3" fill="${C.mist}" opacity="0.55" stroke="${C.gold}" stroke-width="1.3"/><circle cx="37.6" cy="19.8" r="3.9" fill="${C.ink}"/><circle cx="37.6" cy="19.8" r="3" fill="${C.mist}" opacity="0.55" stroke="${C.gold}" stroke-width="1.3"/><circle cx="27.8" cy="18.6" r="0.8" fill="#fff"/><circle cx="36.8" cy="18.8" r="0.8" fill="#fff"/>`);
    g.push(part('M31.6 11.4L34.4 11.4L36.4 15.2L33 14L29.6 15.2Z', C.wine, { cut: 33, sw: 0.8 }));
  }
  return S(64, 96, `<!-- Ancora: pes em (32,92) (x0.5, y0.9583), quadro 64x96; 1 direcao (S, 3/4 frontal) -->${g.join('')}`);
}
const TRAVELERS = {
  1: { name: 'Viajante de capa vinho e chapéu de aba larga (cabelo ruivo longo, mochila com rolo, saia marrom)', kind: 1, eye: C.mossL },
  2: { name: 'Exploradora de óculos de aviador e coque (vestido vinho, capelete de couro com gola de pele, lampião, mochila grande)', kind: 2, eye: C.eyeRose },
};

// ---------------------------------------------------------------- 2. MARCA DE SUBORDINADO (64x32) e ICONES DE POSTURA (16x16)
const MARK_DEF = { w: 64, h: 32, ax: 32, ay: 16 };
const MARK_VARIANTS = [['ally', 'aliado (ciano)', C.cyan], ['neutral', 'neutro/domado em espera (ouro)', C.gold], ['hostile', 'hostil/revoltado (vermelho)', C.hostile]];
function mark(opt, col) {
  const cx = 32, cy = 16.2, rx = 27, ry = 13.2;
  let s = '';
  if (opt === 1) {
    // anel duplo com 4 entalhes cardinais e preenchimento chapado translucido
    s += `<path d="${ellD(cx, cy, rx - 2, ry - 1)}" fill="${col}" opacity="0.14"/>`;
    s += `<path d="${ellD(cx, cy, rx, ry)}" fill="none" stroke="${C.ink}" stroke-width="3.6" opacity="0.5"/><path d="${ellD(cx, cy, rx, ry)}" fill="none" stroke="${col}" stroke-width="2" opacity="0.95"/>`;
    s += `<path d="${ellD(cx, cy, rx - 6, ry - 3)}" fill="none" stroke="${C.ink}" stroke-width="2.4" opacity="0.4"/><path d="${ellD(cx, cy, rx - 6, ry - 3)}" fill="none" stroke="${col}" stroke-width="1" opacity="0.85"/>`;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const x = cx + dx * (rx - 3), y = cy + dy * (ry - 1.5); s += `<path d="M${f1(x - (dx ? 0 : 3.4))} ${f1(y - (dx ? 1.7 : 0))}L${f1(x + (dx ? 0 : 3.4))} ${f1(y + (dx ? 1.7 : 0))}" stroke="${C.ink}" stroke-width="2.6" opacity="0.5" stroke-linecap="round"/><path d="M${f1(x - (dx ? 0 : 3.4))} ${f1(y - (dx ? 1.7 : 0))}L${f1(x + (dx ? 0 : 3.4))} ${f1(y + (dx ? 1.7 : 0))}" stroke="${lite(col, 0.45)}" stroke-width="1.4" stroke-linecap="round"/>`; }
  } else {
    // anel fino interrompido por 8 runas (glifos) em perspectiva 2:1 e disco interno tracejado
    s += `<path d="${ellD(cx, cy, rx - 3, ry - 1.5)}" fill="${col}" opacity="0.1"/>`;
    s += `<path d="${ellD(cx, cy, rx - 1, ry - 0.5)}" fill="none" stroke="${C.ink}" stroke-width="2.4" opacity="0.45"/><path d="${ellD(cx, cy, rx - 1, ry - 0.5)}" fill="none" stroke="${col}" stroke-width="1" opacity="0.9"/>`;
    s += `<path d="${ellD(cx, cy, rx - 9, ry - 4.5)}" fill="none" stroke="${C.ink}" stroke-width="2" opacity="0.35"/><path d="${ellD(cx, cy, rx - 9, ry - 4.5)}" fill="none" stroke="${col}" stroke-width="0.8" stroke-dasharray="2.4 1.8" opacity="0.85"/>`;
    const glyphs = ['M-1.8 1.8L0 -1.8L1.8 1.8M-1 0.4H1', 'M-1.8 -1.8L1.8 1.8M1.8 -1.8L-1.8 1.8', 'M-1.8 0H1.8M0 -1.8V1.8M-1.8 1.8L-0.4 0.4', 'M-1.8 -1.8H1.8L-1.8 1.8H1.8', 'M0 -2V2M-1.6 -0.8L0 -2L1.6 -0.8M-1.4 1.2H1.4', 'M-1.8 1.8L-1.8 -1.8L0 0L1.8 -1.8L1.8 1.8', 'M-1.8 0Q0 -3 1.8 0Q0 3 -1.8 0M0 -0.6V0.6', 'M-1.8 -1.8L0 1.8L1.8 -1.8M-1.8 0H1.8'];
    for (let k = 0; k < 8; k++) {
      const t = (k / 8) * Math.PI * 2 + 0.2, x = cx + (rx - 4.5) * Math.cos(t), y = cy + (ry - 2.2) * Math.sin(t);
      s += `<g transform="translate(${f1(x)} ${f1(y)}) scale(1.15 0.58)"><path d="${glyphs[k]}" fill="none" stroke="${C.ink}" stroke-width="2.6" opacity="0.5" stroke-linecap="round" stroke-linejoin="round"/><path d="${glyphs[k]}" fill="none" stroke="${lite(col, 0.4)}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    }
  }
  return S(64, 32, s);
}

const ICON_DEF = { w: 16, h: 16 };
const STANCES = [['follow', 'seguir', C.cyan], ['hold', 'manter posição', C.gold], ['attack', 'atacar', C.hostile]];
function stanceIcon(opt, key, col) {
  let s = '';
  if (opt === 1) {
    // emblema redondo ameixa com anel de cor e glifo claro
    s += `<circle cx="8" cy="8" r="7.3" fill="${C.plum}" stroke="${C.ink}" stroke-width="1"/><circle cx="8" cy="8" r="6" fill="none" stroke="${col}" stroke-width="0.9"/>`;
    if (key === 'follow') {
      const print = (x, y, rot) => `<g transform="rotate(${rot} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="1.5" ry="2.3" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.5"/><ellipse cx="${x}" cy="${y + 3.2}" rx="1" ry="0.9" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.4"/></g>`;
      s += print(6, 5.4, -14) + print(10.2, 8.4, -14);
    } else if (key === 'hold') {
      s += `<path d="M6 3.2V12.4" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"/><path d="M6 3.2V12.4" stroke="${C.mist}" stroke-width="1" stroke-linecap="round"/><path d="M6.4 3.6L11.6 5.4L6.4 7.4Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/><ellipse cx="6" cy="12.6" rx="2.4" ry="0.9" fill="${C.ink}" opacity="0.7"/>`;
    } else {
      s += `<path d="M4.4 11.8L11.6 4.2M11.6 11.8L4.4 4.2" stroke="${C.ink}" stroke-width="2.6" stroke-linecap="round"/><path d="M4.4 11.8L11.6 4.2M11.6 11.8L4.4 4.2" stroke="${C.mist}" stroke-width="1.2" stroke-linecap="round"/><path d="M3.8 10.2L6 12.4M12.2 10.2L10 12.4" stroke="${C.gold}" stroke-width="1.2" stroke-linecap="round"/>`;
    }
  } else {
    // placa quadrada chanfrada, cor cheia por postura, glifo escuro/claro de alto contraste
    const bg = key === 'follow' ? '#2f6f86' : key === 'hold' ? '#7a6330' : C.wine;
    s += `<path d="M3 1.2H13L14.8 3V13L13 14.8H3L1.2 13V3Z" fill="${bg}" stroke="${C.ink}" stroke-width="1" stroke-linejoin="round"/><path d="M3 1.8H13L14.2 3" fill="none" stroke="${lite(bg, 0.45)}" stroke-width="0.7" opacity="0.7"/>`;
    if (key === 'follow') {
      s += `<circle cx="3.9" cy="8" r="1.1" fill="${C.mist}"/><path d="M6.4 4.4L9.8 8L6.4 11.6M9.6 4.4L13 8L9.6 11.6" fill="none" stroke="${C.ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.4 4.4L9.8 8L6.4 11.6M9.6 4.4L13 8L9.6 11.6" fill="none" stroke="${C.mist}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (key === 'hold') {
      s += `<rect x="4.4" y="4" width="2.6" height="8" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.6"/><rect x="9" y="4" width="2.6" height="8" fill="${C.mist}" stroke="${C.ink}" stroke-width="0.6"/>`;
    } else {
      s += [[4.2, 3], [7.4, 2.6], [10.6, 2.6]].map(([x, y]) => `<path d="M${x} ${y}L${x + 2.8} ${y + 10.4}" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M${x} ${y}L${x + 2.8} ${y + 10.4}" stroke="${C.mist}" stroke-width="1.1" stroke-linecap="round"/>`).join('');
    }
  }
  return S(16, 16, s);
}

// ---------------------------------------------------------------- 3. RETRATO 96x96
const PORT_DEF = { w: 96, h: 96 };
function portrait(opt) {
  const sw = 1.8; const g = []; const id = nid('fr');
  const frame = opt === 1 ? `<rect x="3" y="3" width="90" height="90" rx="7"/>` : `<ellipse cx="48" cy="48" rx="44" ry="45"/>`;
  const bgC = opt === 1 ? C.plum : C.wine;
  g.push(`<clipPath id="${id}">${frame}</clipPath>`);
  const inner = [];
  inner.push(`<rect width="96" height="96" fill="${bgC}"/>`);
  if (opt === 1) inner.push(`<circle cx="48" cy="44" r="38" fill="${C.slate}" opacity="0.55"/><circle cx="48" cy="44" r="38" fill="none" stroke="${C.ink}" stroke-width="1.2" opacity="0.5"/><rect x="0" y="82" width="96" height="14" fill="${C.ink}" opacity="0.35"/>`);
  else inner.push(`<ellipse cx="48" cy="48" rx="36" ry="38" fill="${mix(C.wine, C.ink, 0.35)}"/><path d="M48 4L52 18L48 14L44 18Z M92 48L78 52L82 48L78 44Z M48 92L44 78L48 82L52 78Z M4 48L18 44L14 48L18 52Z" fill="${C.gold}" opacity="0.35"/>`);
  const eyes = (iris) => {
    let s = '';
    for (const [x, k] of [[38.6, 1], [58.6, 0.92]]) {
      const w = 5.2 * k, h = 6.9 * k, y = 46.6; const eid = nid('e');
      s += ell(x, y, w + 0.8, h + 0.8, `fill="${C.ink}"`) + ell(x, y, w, h, 'fill="#f0f2f8"') +
        `<clipPath id="${eid}">${ell(x, y, w, h, '')}</clipPath><g clip-path="url(#${eid})">${ell(x + 0.3, y + 0.8, w * 0.82, h * 0.88, `fill="${iris}"`)}${ell(x + 0.3, y - h * 0.3, w * 0.82, h * 0.5, `fill="${dark(iris, 0.55)}" opacity="0.7"`)}${ell(x + 0.3, y + 1.2, w * 0.38, h * 0.42, `fill="${C.ink}"`)}</g>` +
        ell(x - w * 0.32, y - h * 0.38, 1.6, 1.6, 'fill="#fff"') + ell(x + w * 0.3, y + h * 0.4, 0.8, 0.8, 'fill="#fff"') +
        ln(`M${f1(x - w - 1.2)} ${f1(y - h * 0.2)}Q${f1(x - w * 0.4)} ${f1(y - h - 1.8)} ${f1(x + w + 1.4)} ${f1(y - h * 0.45)}`, C.ink, 2.4) + ln(`M${f1(x + w + 0.4)} ${f1(y - h * 0.45)}l1.8 -0.6`, C.ink, 1.4);
    }
    return s;
  };
  const face = (hairC, fringeD, browC) => {
    let s = part('M41.4 62L54.6 62L56 78L40 78Z', C.skin, { cut: 46, sh: C.skinSh, op: 0.7, sw });
    s += part('M29 44Q28 26 48 24Q68 26 67 44Q66 62 48 66Q30 62 29 44Z', C.skin, { cut: 54, sh: C.skinSh, op: 0.5, sw });
    s += ell(48, 31, 17, 5, `fill="${C.ink}" opacity="0.22"`);
    s += ell(34.4, 54.6, 4.4, 2.4, `fill="${C.wine}" opacity="0.18"`) + ell(62.4, 54.6, 4.4, 2.4, `fill="${C.wine}" opacity="0.18"`);
    s += ln('M32 38.6Q38 35.6 44.4 38', browC, 2) + ln('M53 38Q59 35.4 64.6 38.8', browC, 2);
    s += eyes(opt === 1 ? C.mossL : C.eyeRose);
    s += ln('M48.6 52.4L47.6 55.4Q48.6 56.2 50 55.6', C.skinSh, 1.2);
    s += `<path d="M43.6 59.6Q48.6 62.4 53.6 59.6Q48.6 60.6 43.6 59.6Z" fill="${C.wine}" stroke="${C.wine}" stroke-width="1.4" stroke-linejoin="round"/>` + ln('M44.4 59.8Q48.6 61.6 52.8 59.8', C.ink, 0.5, 0.5);
    s += part(fringeD, hairC, { cut: 52, sh: dark(hairC, 0.6), op: 0.6, sw });
    return s;
  };
  if (opt === 1) {
    inner.push(part('M58 62L84 58Q90 58 90 64L90 74Q90 78 84 78L58 80Z', C.ocher, { cut: 74, sw, extra: ln('M70 58L70 80M80 58L80 78', C.plum, 2.2, 0.8) }));
    inner.push(part('M18 46Q16 12 48 10Q80 12 78 46L84 86Q70 92 66 76L64 52L32 52L30 76Q26 92 12 86Z', C.auburn, { cut: 56, sh: dark(C.auburn, 0.6), op: 0.6, sw }));
    inner.push(part('M3 96Q6 78 30 72L48 80L66 72Q90 78 93 96Z', C.wine, { cut: 52, sw, extra: ln('M5 90Q48 100 91 90', C.gold, 1.6, 0.8) }));
    inner.push(part('M38 71L48 84L58 71Q48 76 38 71Z', C.cream, { cut: 48, sw: 1.4 }));
    inner.push(`<circle cx="48" cy="85" r="3" fill="${C.gold}" stroke="${C.ink}" stroke-width="1"/>`);
    inner.push(part('M31 72L41 71L56 96L40 96Z', C.woodL, { cut: 46, sw: 1.4 }));
    inner.push(face(C.auburn, 'M28.4 46Q26 22 48 20Q70 22 67.6 46Q64 30 55 31Q48 40 41 31Q32 30 28.4 46Z', '#4a2418'));
    inner.push(part(ellD(48, 24, 39, 9), C.plum, { cut: 58, sw }));
    inner.push(part('M31 25Q30 6 48 4.4Q66 6 65 25Q48 31 31 25Z', C.plum, { cut: 56, sw, extra: `<path d="M30 20Q48 28 66 20L66 26Q48 33 30 26Z" fill="${C.wine}"/><path d="M36 11Q40 7 46 6.6" stroke="${C.mist}" stroke-width="1.6" fill="none" opacity="0.35" stroke-linecap="round"/>` }));
    inner.push(`<rect x="42.6" y="22.6" width="8" height="6.6" fill="none" stroke="${C.gold}" stroke-width="2"/>`);
  } else {
    inner.push(part('M3 96Q8 80 28 74L48 82L68 74Q88 80 93 96Z', C.tan, { cut: 52, sw, extra: ln('M5 91Q48 99 91 91', C.ink, 1.4, 0.5) }));
    inner.push(part('M22 76L32 72L42 96L28 96Z', C.woodD, { cut: 34, sw: 1.4 }) + part('M74 76L64 72L54 96L68 96Z', C.woodD, { cut: 66, sw: 1.4 }));
    inner.push(`<circle cx="48" cy="17" r="11.6" fill="${C.ink}"/>` + pe(48, 17, 10, 10, '#3a3050', { cut: 52, sw: 0, sh: C.ink, op: 0.5 }) + ln('M39 13.6Q43 9 49 9.4', C.mist, 1.6, 0.4));
    inner.push(part('M16 48Q14 16 48 14Q82 16 80 48L81 60Q74 64 68 58L66 52L30 52L28 58Q22 64 15 60Z', '#3a3050', { cut: 56, sh: C.ink, op: 0.6, sw }));
    inner.push(face('#3a3050', 'M28.6 46Q26 24 48 22Q70 24 67.4 46Q64 32 55 34Q48 42 41 33Q32 32 28.6 46Z', C.ink));
    inner.push(ln('M36 14Q40 10 48 9.6', C.mist, 1.4, 0.35));
    inner.push(part('M27 32Q48 22 69 32L69 38Q48 28 27 38Z', C.woodD, { cut: 58, sw: 1.4 }));
    for (const x of [38, 58]) inner.push(`<circle cx="${x}" cy="30" r="8.4" fill="${C.ink}"/><circle cx="${x}" cy="30" r="6.6" fill="${C.mist}" opacity="0.55" stroke="${C.gold}" stroke-width="2.4"/><circle cx="${x - 2.2}" cy="27.6" r="1.8" fill="#fff"/><circle cx="${x + 2.6}" cy="32.6" r="0.9" fill="#fff" opacity="0.8"/>`);
    inner.push(part('M44 21L52 21L54.4 27L48 24.6L41.6 27Z', C.wine, { cut: 48, sw: 1.2 }));
    for (const [x, y] of [[26, 76], [34, 79], [41, 81], [48, 82], [55, 81], [62, 79], [70, 76]]) inner.push(`<circle cx="${x}" cy="${y + 4}" r="7.6" fill="${C.ink}"/>`);
    for (const [i, [x, y]] of [[26, 76], [34, 79], [41, 81], [48, 82], [55, 81], [62, 79], [70, 76]].entries()) inner.push(`<circle cx="${x}" cy="${y + 4}" r="6" fill="${i > 3 ? mix(C.fur, C.plum, 0.4) : C.fur}"/>`);
    inner.push(`<circle cx="42" cy="90" r="2.4" fill="${C.gold}" stroke="${C.ink}" stroke-width="1"/><circle cx="54" cy="90" r="2.4" fill="${C.gold}" stroke="${C.ink}" stroke-width="1"/>`);
  }
  g.push(`<g clip-path="url(#${id})">${inner.join('')}</g>`);
  g.push(opt === 1
    ? `<rect x="3" y="3" width="90" height="90" rx="7" fill="none" stroke="${C.ink}" stroke-width="3"/><rect x="5.6" y="5.6" width="84.8" height="84.8" rx="5" fill="none" stroke="${C.gold}" stroke-width="1"/>`
    : `<ellipse cx="48" cy="48" rx="44" ry="45" fill="none" stroke="${C.ink}" stroke-width="3.4"/><ellipse cx="48" cy="48" rx="41.4" ry="42.4" fill="none" stroke="${C.gold}" stroke-width="1.6"/>`);
  return S(96, 96, g.join(''));
}

// ---------------------------------------------------------------- cenas sobre grama V2 (de vila.mjs)
const b64 = (p) => readFileSync(p).toString('base64');
const TILEIMG = Object.fromEntries(['tile_grass_1', 'tile_grass_2', 'tile_grass_3'].map((n) => [n, b64(join(APP, 'tile', n + '.png'))]));
const DECORIMG = ['grass_tuft_1', 'grass_tuft_2', 'grass_tuft_3', 'grass_tuft_4', 'grass_flower_1'].map((n) => [n, b64(join(APP, 'decor', n + '.png'))]);
const PLAYER = b64(join(APP, 'personagem', 'player_s.png'));
const GOBLIN = b64(join(APP, 'inimigos', 'goblin_scout.png'));
const sx = (wi, wj) => (wj - wi) * 32, sy = (wi, wj) => (wi + wj) * 16;
function scene(items, nI, nJ, scale) {
  const draws = []; const rects = [];
  for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) {
    const x = sx(i + 0.5, j + 0.5) - 32, y = sy(i + 0.5, j + 0.5) - 16; rects.push([x, y, x + 64, y + 42]);
    const cls = `tile_grass_${((i * 7 + j * 3) % 3) + 1}`;
    draws.push({ d: -100 + i + j, h: `<div class="a bg_${cls}" style="left:@Lpx;top:@Tpx;width:64px;height:42px"></div>`, x, y });
    const R = rng(333 + i * 31 + j * 7); const n = 2 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      const u = R() * 0.8 + 0.1, v = R() * 0.8 + 0.1, wi = i + u, wj = j + v;
      const [nm] = DECORIMG[Math.floor(R() * (R() < 0.15 ? 5 : 4))];
      if (items.some((it) => Math.abs(wi - it.wi) < it.fp / 2 + 0.15 && Math.abs(wj - it.wj) < it.fp / 2 + 0.15)) continue;
      const px = sx(wi, wj) - 12, py = sy(wi, wj) - 22; draws.push({ d: wi + wj, h: `<div class="a bg_${nm}" style="left:@Lpx;top:@Tpx;width:24px;height:24px"></div>`, x: px, y: py });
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
const goblin = (wi, wj) => ({ svg: `<img src="data:image/png;base64,${GOBLIN}" width="64" height="64">`, w: 64, h: 64, ax: 32, ay: 60, wi, wj, fp: 0.6 });
const trav = (svg, wi, wj) => ({ svg, ...TRAV_DEF, wi, wj, fp: 0.6 });
const markItem = (svg, wi, wj) => ({ svg, ...MARK_DEF, wi, wj, fp: 0.9, dz: -0.4 });
const iconItem = (svg, wi, wj) => ({ svg, w: 16, h: 16, ax: 8, ay: 66, wi, wj, fp: 0.2, dz: 0.5 });

// ---------------------------------------------------------------- exportacao e folha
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
  const B = { trav: {}, mark: {}, icon: {}, port: {} };
  for (const o of [1, 2]) {
    B.trav[o] = traveler(TRAVELERS[o]); await dump('viajante', o, 'traveler_s', B.trav[o], 64, 96);
    B.mark[o] = {}; for (const [k, , col] of MARK_VARIANTS) { B.mark[o][k] = mark(o, col); await dump('marca', o, `mark_${k}`, B.mark[o][k], 64, 32); }
    B.icon[o] = {}; for (const [k, , col] of STANCES) { B.icon[o][k] = stanceIcon(o, k, col); await dump('marca', o, `icon_stance_${k}`, B.icon[o][k], 16, 16); }
    B.port[o] = portrait(o); await dump('retrato', o, 'portrait_traveler', B.port[o], 96, 96);
  }
  const scale = (svg, k) => svg.replace(/width="(\d+)" height="(\d+)"/, (m, w, h) => `width="${w * k}" height="${h * k}"`);
  const box = (label, inner, bg = 'gray') => `<div class="it ${bg}"><div class="cap">${label}</div>${inner}</div>`;
  const img = (b, w, h, k) => `<img src="data:image/png;base64,${b}" width="${w * k}" height="${h * k}" style="display:block">`;

  const css = [`.a{position:absolute}.scene{position:relative;overflow:hidden;background:#2b3b31}.scene img{display:block}`];
  for (const [n, b] of Object.entries(TILEIMG)) css.push(`.bg_${n}{background:url(data:image/png;base64,${b}) 0 0/100% 100% no-repeat}`);
  for (const [n, b] of DECORIMG) css.push(`.bg_${n}{background:url(data:image/png;base64,${b}) 0 0/100% 100% no-repeat}`);
  const baseCss = `${css.join('')}body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:1180px}h2{color:#14121c;margin:0 0 4px}h3{font:bold 14px sans-serif;margin:14px 0 6px;background:#14121c;color:#fff;padding:3px 8px}h4{font:bold 12px sans-serif;margin:8px 0 4px;color:#14121c}
  .sub{font:12px sans-serif;color:#14121c;margin-bottom:6px;max-width:1140px}.row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-bottom:8px}.it{position:relative;border:2px solid #14121c;padding:6px 6px 4px}.gray{background:#6d727d}.slot{background:#2a2238}.cap{font:11px sans-serif;color:#fff;background:#14121c;margin:-6px -6px 4px;padding:1px 5px}
  .pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}.note{font:12px sans-serif;color:#14121c;margin:4px 0}
  .dlg{background:#2a2238;border:2px solid #c9a24b;display:flex;gap:10px;padding:8px;align-items:flex-start}.dlg .bar{height:6px;background:#c4d0e4;opacity:.6;margin:6px 0;border-radius:2px}.dlg .nm{height:8px;width:70px;background:#c9a24b;margin:4px 0 10px}`;
  const PAL = [['ink', C.ink], ['ameixa', C.plum], ['ardosia', C.slate], ['musgo esc.', C.mossD], ['musgo claro', C.mossL], ['pedra', C.stone], ['vinho', C.wine], ['ouro', C.gold], ['pele', C.skin], ['nevoa', C.mist]];
  const EXTRA = [['madeira L #7a5c40', C.woodL], ['madeira M #5a4632', C.woodM], ['madeira D #3a2c22', C.woodD], ['ruivo #8a4a32', C.auburn], ['linho #c8b898', C.cream], ['couro tan #9a7a50', C.tan], ['mochila #6a4a34', C.pack], ['rolo #8a7440', C.ocher], ['pelo #d8ceb8', C.fur], ['olho rosa #c0506e', C.eyeRose], ['ciano #5fd4e6', C.cyan], ['hostil #c0394f', C.hostile], ['cabelo preto #3a3050', '#3a3050'], ['sombra pele #a98a7a', C.skinSh], ['icone seguir #2f6f86', '#2f6f86'], ['icone manter #7a6330', '#7a6330']];
  const palHtml = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div><div class="note"><b>Fora da paleta base (extras):</b></div><div class="pal">${EXTRA.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;

  // Tema 1: viajante
  const travBlock = (o) => {
    const cmp = `${box('jogador (aprovado) 3x', img(PLAYER, 64, 96, 3), 'gray')}${box('goblin (aprovado) 3x', img(GOBLIN, 64, 64, 3), 'gray')}${box(`1.${o} viajante 3x`, scale(B.trav[o], 3))}${box(`1.${o} 6x`, scale(B.trav[o], 6))}`;
    const items = () => [player(1.6, 3.4), goblin(3.4, 1.6), trav(B.trav[o], 2.6, 2.6)];
    return `<h3>1.${o}: ${TRAVELERS[o].name}</h3><div class="row">${cmp}</div><div class="row" style="align-items:flex-start"><div><h4>1x (escala de jogo)</h4>${scene(items(), 5, 5, 1)}</div><div><h4>2x</h4>${scene(items(), 5, 5, 2)}</div></div>`;
  };
  // Tema 2: marca e icones
  const markBlock = (o) => {
    const mk = MARK_VARIANTS.map(([k, n]) => box(`2.${o} mark_${k}: ${n} (64x32) 4x`, scale(B.mark[o][k], 4), 'gray')).join('');
    const ics = STANCES.map(([k, n]) => `<div class="it slot"><div class="cap">2.${o} ${k} (${n})</div><div style="display:flex;gap:10px;align-items:flex-end">${B.icon[o][k]}${scale(B.icon[o][k], 2)}${scale(B.icon[o][k], 8)}</div></div>`).join('');
    const items = () => [markItem(B.mark[o].ally, 1.6, 1.6), goblin(1.6, 1.6), iconItem(B.icon[o].follow, 1.6, 1.6),
      markItem(B.mark[o].neutral, 3.0, 2.0), goblin(3.0, 2.0), iconItem(B.icon[o].hold, 3.0, 2.0),
      markItem(B.mark[o].hostile, 2.2, 3.4), goblin(2.2, 3.4), iconItem(B.icon[o].attack, 2.2, 3.4), player(1.1, 3.2)];
    const oneMark = `<div class="row"><div class="it gray"><div class="cap">2.${o} marca no chão: legibilidade na grama 1x</div>${scene([markItem(B.mark[o].ally, 1, 1), markItem(B.mark[o].neutral, 1, 2.2), markItem(B.mark[o].hostile, 2.2, 1.6)], 3, 3, 1)}</div></div>`;
    const sub = o === 1 ? 'anel duplo com 4 entalhes; ícones de emblema redondo (pegadas, bandeira, espadas cruzadas)' : 'anel fino com 8 runas em perspectiva; ícones de placa chanfrada (setas, pausa, garras)';
    return `<h3>2.${o}: ${sub}</h3><div class="row">${mk}</div><div class="row">${ics}</div><div class="row" style="align-items:flex-start"><div><h4>1x: aliado (anel ciano, seguir), neutro (ouro, manter) e hostil (vermelho, atacar), ícone acima da cabeça</h4>${scene(items(), 5, 5, 1)}</div><div><h4>2x</h4>${scene(items(), 5, 5, 2)}</div></div>`;
  };
  // Tema 3: retrato
  const portBlock = (o) => {
    const dl = (k) => `<div class="dlg" style="width:${340 * k}px"><div style="width:${96 * k}px;flex:none">${scale(B.port[o], k)}</div><div style="flex:1"><div class="nm" style="height:${8 * k}px;width:${70 * k}px;margin:${4 * k}px 0 ${10 * k}px"></div>${[100, 95, 88, 60].map((w) => `<div class="bar" style="width:${w}%;height:${6 * k}px;margin:${6 * k}px 0"></div>`).join('')}</div></div>`;
    return `<h3>3.${o}: ${o === 1 ? 'moldura quadrada ameixa com chapéu de aba larga (par do viajante 1.1)' : 'camafeu oval vinho/ouro com óculos e coque (par do viajante 1.2)'}</h3><div class="row">${box(`3.${o} 96x96 1x`, B.port[o], 'gray')}${box(`3.${o} 2x`, scale(B.port[o], 2), 'gray')}${box(`3.${o} 3x`, scale(B.port[o], 3), 'gray')}</div><h4>Janela de diálogo simulada (texto e nome são barras de marcação), 1x e 2x</h4><div class="row" style="align-items:flex-start">${dl(1)}${dl(2)}</div>`;
  };

  const shot = async (inner, path) => {
    const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1220, height: 800 } });
    await page.setContent(`<html><head><meta charset="utf-8"><style>${baseCss}</style></head><body>${inner}</body></html>`);
    await page.locator('.sheet').first().screenshot({ path });
    await page.close(); console.log('ok', path);
  };
  const head = `<h2>Fase 5 (subordinados): folha de aprovação</h2><div class="sub">Duas opções numeradas por tema; aprovar por item (ex.: viajante 2, marca 1, ícones 2, retrato 2) ou por opção inteira. Sprite do viajante: quadro 64x96, âncora (32,92) = x0.5 y0.9583 como o jogador, 1 direção (S, 3/4 frontal), PNG 2x = 128x192. Marca: 64x32 (âncora no centro do losango, desenhada sob os pés). Ícones: 16x16 (PNG 2x = 32x32). Retrato: 96x96 (PNG 2x = 192x192). Cenas sobre a grama V2 com jogador e goblin aprovados. Detalhes de cada tema em viajante.png, marca.png, retrato.png.</div>${palHtml}`;
  const t1 = travBlock(1) + travBlock(2), t2 = markBlock(1) + markBlock(2), t3 = portBlock(1) + portBlock(2);
  await shot(`<div class="sheet">${head}${t1}${t2}${t3}</div>`, join(OUT, 'folha.png'));
  await shot(`<div class="sheet"><h2>Viajante (Fase 5)</h2>${palHtml}${t1}</div>`, join(OUT, 'viajante.png'));
  await shot(`<div class="sheet"><h2>Marca de subordinado e ícones de postura (Fase 5)</h2>${palHtml}${t2}</div>`, join(OUT, 'marca.png'));
  await shot(`<div class="sheet"><h2>Retrato de diálogo (Fase 5)</h2>${palHtml}${t3}</div>`, join(OUT, 'retrato.png'));
  await browser.close();
}
await main();
