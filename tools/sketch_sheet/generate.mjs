// Gera os esbocos de arte (SVG + folha de contato PNG). Sem dependencias novas.
// Uso: node tools/sketch_sheet/generate.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/{personagem,inimigo_goblin_batedor,tile}/
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches');

// Paleta (ver docs/design/arte.md)
const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossL: '#5f7f4b',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
};

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

// Forma com contorno, luz no alto-esquerda: faixa de sombra a direita de xCut.
function lit(shape, base, shade, xCut, o = {}) {
  const id = nid('c');
  const sw = o.sw ?? 1.4;
  const stroke = o.stroke ?? C.ink;
  return `<clipPath id="${id}">${shape('')}</clipPath>` +
    shape(`fill="${base}"`) +
    `<g clip-path="url(#${id})"><rect x="${xCut}" y="-20" width="120" height="200" fill="${shade}" opacity="${o.op ?? 0.55}"/></g>` +
    (sw > 0 ? shape(`fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"`) : '');
}
const poly = (pts) => (a) => `<path d="M${pts.map((p) => p.join(' ')).join('L')}Z" ${a}/>`;
const path = (d) => (a) => `<path d="${d}" ${a}/>`;
const ell = (cx, cy, rx, ry) => (a) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${a}/>`;

// ---------------------------------------------------------------- PERSONAGEM (64x96, pes em 32,92)
const CHARS = [
  { name: 'Capa longa e gola alta (anime realista, contorno grosso)', headR: 10, headY: 22, sh: 36, hem: 74, tw: 9, bw: 13, cape: 'long', hat: 'none',
    coat: C.slate, cape_c: C.plum, hair: C.mist, hairD: C.stone, eye: C.gold, acc: C.wine, sw: 1.6, boots: C.ink },
  { name: 'Casaco de cauda e cartola baixa (esguio, mais gotico)', headR: 9, headY: 20, sh: 34, hem: 72, tw: 8, bw: 11, cape: 'short', hat: 'top',
    coat: C.plum, cape_c: C.wine, hair: C.ink, hairD: C.plum, eye: C.wine, acc: C.gold, sw: 1.0, boots: C.ink },
  { name: 'Encapuzado cabecudo (proporcao chibi, leitura clara em tamanho pequeno)', headR: 14, headY: 28, sh: 46, hem: 76, tw: 9, bw: 13, cape: 'hood', hat: 'hood',
    coat: C.mossD, cape_c: C.slate, hair: C.mist, hairD: C.stone, eye: C.gold, acc: C.gold, sw: 1.8, boots: C.plum },
];

function character(o, dir) {
  // dir: 'S' frente, 'N' costas, 'E' perfil direita, 'W' = E espelhado (feito fora)
  const side = dir === 'E';
  const back = dir === 'N';
  const cx = 32;
  const k = side ? 0.62 : 1;
  const tw = o.tw * k, bw = o.bw * k;
  const g = [];
  g.push(ell(cx, 91, 17, 5)('fill="#000" opacity="0.35"'));
  const capeDraw = () => {
    const hemY = o.cape === 'long' ? o.hem + 12 : o.cape === 'short' ? o.hem - 6 : o.hem + 4;
    const w = (o.bw + 5) * (side ? 0.7 : 1);
    const off = side ? -5 : 0;
    return lit(path(`M${cx + off - o.tw - 2} ${o.sh} L${cx + off + o.tw + 2} ${o.sh} L${cx + off + w} ${hemY - 3} Q${cx + off + w / 2} ${hemY + 3} ${cx + off} ${hemY - 2} Q${cx + off - w / 2} ${hemY + 3} ${cx + off - w} ${hemY - 3}Z`),
      o.cape_c, C.ink, cx + off + 3, { sw: o.sw, op: 0.35 });
  };
  if (!back) g.push(capeDraw());
  // pernas / botas
  const legTop = o.hem - 2;
  if (side) {
    g.push(lit(poly([[28, legTop], [37, legTop], [37, 88], [40, 90], [40, 92], [27, 92], [27, 88], [28, 88]]), o.boots, C.ink, 33, { sw: o.sw }));
  } else {
    g.push(lit(poly([[24, legTop], [31, legTop], [31, 88], [31, 92], [22, 92], [24, 88]]), o.boots, C.ink, 28, { sw: o.sw }));
    g.push(lit(poly([[33, legTop], [40, legTop], [42, 88], [42, 92], [33, 92]]), o.boots, C.ink, 36, { sw: o.sw }));
  }
  // casaco
  const sh = o.sh, hem = o.hem;
  g.push(lit(poly([[cx - tw, sh], [cx + tw, sh], [cx + bw, hem], [cx - bw, hem]]), o.coat, C.ink, cx + 2, { sw: o.sw, op: 0.4 }));
  if (!back) {
    // gola/cravata e botoes
    if (!side) {
      g.push(poly([[cx - 4, sh], [cx + 4, sh], [cx, sh + 9]])(`fill="${o.acc}" stroke="${C.ink}" stroke-width="${o.sw * 0.7}" stroke-linejoin="round"`));
      for (let y = sh + 11; y < hem - 4; y += 7) g.push(ell(cx, y, 1, 1)(`fill="${C.gold}"`));
    }
    g.push(`<path d="M${cx - bw} ${hem - 4} L${cx + bw} ${hem - 4}" stroke="${o.acc}" stroke-width="2" opacity="0.9"/>`);
  } else {
    g.push(capeDraw());
  }
  // bracos
  if (!side) {
    for (const s of [-1, 1]) {
      const x = cx + s * (tw + 2);
      g.push(lit(poly([[x - 2.5, sh + 1], [x + 2.5, sh + 1], [x + s * 3, sh + 24], [x - s * 2, sh + 24]]), o.coat, C.ink, x + 1, { sw: o.sw }));
      g.push(ell(x + s * 0.5, sh + 26, 2.6, 2.6)(`fill="${C.skin}" stroke="${C.ink}" stroke-width="${o.sw * 0.8}"`));
    }
  } else {
    g.push(lit(poly([[cx - 2, sh + 1], [cx + 3, sh + 1], [cx + 4, sh + 23], [cx - 1, sh + 23]]), o.coat, C.ink, cx + 2, { sw: o.sw }));
    g.push(ell(cx + 1.5, sh + 25, 2.6, 2.6)(`fill="${C.skin}" stroke="${C.ink}" stroke-width="${o.sw * 0.8}"`));
  }
  // cabeca
  const hy = o.headY, r = o.headR;
  const hx = side ? cx + 1 : cx;
  const hr = side ? r * 0.92 : r;
  // cabelo atras
  g.push(lit(ell(hx, hy + 1, hr + 1.5, hr + 2), o.hair, o.hairD, hx + 2, { sw: o.sw }));
  if (!back) {
    g.push(lit(ell(hx, hy + 2, hr, hr * 0.95), C.skin, '#a98a7a', hx + hr * 0.35, { sw: o.sw, op: 0.5 }));
    // olhos
    const eyeY = hy + hr * 0.2;
    const er = o.headR > 12 ? 2.6 : 2.0;
    const eyes = side ? [hx + hr * 0.45] : [hx - hr * 0.42, hx + hr * 0.42];
    for (const ex of eyes) {
      g.push(ell(ex, eyeY, er, er * 1.35)(`fill="${C.ink}"`));
      g.push(ell(ex, eyeY + 0.3, er * 0.75, er * 1.05)(`fill="${o.eye}"`));
      g.push(ell(ex - er * 0.3, eyeY - er * 0.5, 0.7, 0.7)(`fill="#fff"`));
    }
    // franja
    const f = side
      ? `M${hx - hr - 1} ${hy + 2} Q${hx - hr} ${hy - hr - 3} ${hx + 2} ${hy - hr - 2} Q${hx + hr + 1} ${hy - hr + 1} ${hx + hr * 0.6} ${hy - 1} Q${hx + 2} ${hy - hr * 0.6} ${hx - 2} ${hy - 1}Z`
      : `M${hx - hr - 1} ${hy + 3} Q${hx - hr - 2} ${hy - hr - 3} ${hx} ${hy - hr - 2} Q${hx + hr + 2} ${hy - hr - 3} ${hx + hr + 1} ${hy + 3} L${hx + hr * 0.5} ${hy - 2} L${hx + 1} ${hy - hr * 0.3} L${hx - hr * 0.5} ${hy - 2}Z`;
    g.push(lit(path(f), o.hair, o.hairD, hx + 2, { sw: o.sw }));
  } else {
    g.push(lit(ell(hx, hy + 2, hr, hr * 0.95), o.hair, o.hairD, hx + 2, { sw: o.sw }));
  }
  // chapeu / capuz
  if (o.hat === 'top') {
    g.push(lit(poly([[hx - hr - 3, hy - hr + 3], [hx + hr + 3, hy - hr + 3], [hx + hr + 1, hy - hr + 1], [hx + hr - 1, hy - hr - 8], [hx - hr + 1, hy - hr - 8], [hx - hr - 1, hy - hr + 1]]), C.ink, C.plum, hx + 1, { sw: o.sw, stroke: C.ink, op: 0.0 }));
    g.push(`<rect x="${hx - hr + 1}" y="${hy - hr - 1}" width="${2 * hr - 2}" height="2.5" fill="${o.acc}"/>`);
  } else if (o.hat === 'hood') {
    const h = lit(path(`M${hx - hr - 4} ${hy + 8} Q${hx - hr - 5} ${hy - hr - 6} ${hx} ${hy - hr - 7} Q${hx + hr + 5} ${hy - hr - 6} ${hx + hr + 4} ${hy + 8} L${hx + hr - 1} ${hy + 4} Q${hx} ${hy - hr + 2} ${hx - hr + 1} ${hy + 4}Z`),
      o.cape_c, C.ink, hx + 2, { sw: o.sw, op: 0.4 });
    g.push(h);
  }
  return `<g>${g.join('')}</g>`;
}

function characterSheet(o) {
  const dirs = ['S', 'E', 'N', 'W'];
  const parts = dirs.map((d, i) => {
    const inner = character(o, d === 'W' ? 'E' : d);
    const t = d === 'W' ? `translate(${i * 64 + 64} 0) scale(-1 1)` : `translate(${i * 64} 0)`;
    return `<g transform="${t}">${inner}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 96" width="256" height="96">` +
    `<!-- Direcoes: S(frente) E N W(espelho de E). Ancora: pes em (32,92) de cada quadro 64x96 -->` + parts.join('') + `</svg>`;
}

// ---------------------------------------------------------------- GOBLIN (64x64, pes em 32,60)
const GOBS = [
  { name: 'Corcunda orelhudo (feral, contorno grosso)', headR: 9, headY: 24, body: 14, ear: 14, skin: '#6f8f4a', skinD: C.mossD, cloth: '#6a4a36', eye: '#e8d84a', hood: false, club: 0.72, sw: 1.5 },
  { name: 'Batedor encapuzado (couro, mais gotico)', headR: 8, headY: 25, body: 13, ear: 10, skin: '#7f9a58', skinD: C.mossD, cloth: C.plum, eye: C.wine, hood: true, club: 0.8, sw: 1.0 },
  { name: 'Cabecudo chibi (leitura em tamanho pequeno)', headR: 13, headY: 28, body: 10, ear: 12, skin: '#8aa65a', skinD: C.mossD, cloth: C.wine, eye: C.ink, hood: false, club: 0.68, sw: 1.8 },
];

function goblin(o) {
  const g = [];
  const cx = 32;
  g.push(ell(cx, 59, 14, 4)('fill="#000" opacity="0.35"'));
  const hy = o.headY, r = o.headR;
  const by = hy + r - 2; // topo do corpo
  const bh = o.body;
  // porrete (atras do corpo, no lado direito)
  const k = o.club;
  const hx0 = cx + 12, hy0 = by + bh - 6; // mao
  g.push(lit(poly([[hx0 - 2, hy0 + 2], [hx0 + 2.5, hy0 - 1], [hx0 + 11 * k, hy0 - 22 * k], [hx0 + 7 * k, hy0 - 24 * k]]), '#7a5a3c', C.ink, hx0 + 6, { sw: o.sw }));
  g.push(lit(ell(hx0 + 10 * k, hy0 - 26 * k, 6.5 * k, 8 * k), '#8a6a46', C.ink, hx0 + 11 * k, { sw: o.sw }));
  g.push(poly([[hx0 + 5 * k, hy0 - 29 * k], [hx0 + 3 * k, hy0 - 33 * k], [hx0 + 8 * k, hy0 - 31 * k]])(`fill="${C.mist}" stroke="${C.ink}" stroke-width="${o.sw * 0.7}" stroke-linejoin="round"`));
  // pernas
  g.push(lit(poly([[cx - 8, by + bh - 4], [cx - 2, by + bh - 4], [cx - 2, 58], [cx - 11, 58], [cx - 9, 54]]), o.skin, o.skinD, cx - 5, { sw: o.sw }));
  g.push(lit(poly([[cx + 2, by + bh - 4], [cx + 8, by + bh - 4], [cx + 11, 58], [cx + 2, 58]]), o.skin, o.skinD, cx + 5, { sw: o.sw }));
  // corpo + tanga
  g.push(lit(ell(cx, by + bh / 2, 9.5, bh / 2 + 1), o.skin, o.skinD, cx + 2, { sw: o.sw }));
  g.push(lit(poly([[cx - 9, by + bh - 7], [cx + 9, by + bh - 7], [cx + 7, by + bh + 2], [cx, by + bh + 5], [cx - 7, by + bh + 2]]), o.cloth, C.ink, cx + 1, { sw: o.sw }));
  // braco esquerdo (livre) e direito (segura porrete)
  g.push(lit(poly([[cx - 10, by + 2], [cx - 7, by + 1], [cx - 9, by + bh - 1], [cx - 13, by + bh - 2]]), o.skin, o.skinD, cx - 9, { sw: o.sw }));
  g.push(lit(poly([[cx + 8, by + 1], [cx + 11, by + 2], [cx + 14, by + bh - 6], [cx + 10, by + bh - 4]]), o.skin, o.skinD, cx + 9, { sw: o.sw }));
  g.push(ell(hx0 + 0.5, hy0 + 0.5, 3, 3)(`fill="${o.skin}" stroke="${C.ink}" stroke-width="${o.sw * 0.8}"`));
  // orelhas
  for (const s of [-1, 1]) {
    g.push(lit(poly([[cx + s * (r - 2), hy - 1], [cx + s * (r + o.ear), hy - o.ear * 0.5], [cx + s * (r + 1), hy + 5]]), o.skin, o.skinD, cx + 3, { sw: o.sw }));
  }
  // cabeca
  g.push(lit(ell(cx, hy, r, r * 0.92), o.skin, o.skinD, cx + r * 0.3, { sw: o.sw }));
  // olhos e boca
  for (const s of [-1, 1]) {
    g.push(ell(cx + s * r * 0.42, hy - 1, 2.4, 2.8)(`fill="${C.ink}"`));
    g.push(ell(cx + s * r * 0.42, hy - 0.8, 1.7, 2.1)(`fill="${o.eye}"`));
    g.push(`<path d="M${cx + s * r * 0.15} ${hy - 4.5} L${cx + s * r * 0.75} ${hy - 3 - 1.5}" stroke="${C.ink}" stroke-width="1.2"/>`);
  }
  g.push(`<path d="M${cx - 4} ${hy + r * 0.5} Q${cx} ${hy + r * 0.8} ${cx + 4} ${hy + r * 0.5}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`);
  g.push(poly([[cx - 3, hy + r * 0.52], [cx - 2, hy + r * 0.52 + 2.5], [cx - 1, hy + r * 0.52]])(`fill="${C.mist}"`));
  g.push(poly([[cx + 1, hy + r * 0.55], [cx + 2, hy + r * 0.55 + 2.5], [cx + 3, hy + r * 0.55]])(`fill="${C.mist}"`));
  if (o.hood) {
    g.push(lit(path(`M${cx - r - 2} ${hy + 3} Q${cx - r - 3} ${hy - r - 4} ${cx} ${hy - r - 5} Q${cx + r + 3} ${hy - r - 4} ${cx + r + 2} ${hy + 3} L${cx + r - 2} ${hy - 4} Q${cx} ${hy - r * 0.8} ${cx - r + 2} ${hy - 4}Z`), o.cloth, C.ink, cx + 2, { sw: o.sw }));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><!-- Ancora: pes em (32,60) -->${g.join('')}</svg>`;
}

// ---------------------------------------------------------------- TILES (losango 64x32)
const DIAMOND = '32,0 64,16 32,32 0,16';
const dpath = (dx, dy, h = 0) => `M${dx + 32} ${dy}L${dx + 64} ${dy + 16}L${dx + 32} ${dy + 32}L${dx} ${dy + 16}Z`;

// estilos: 1 pintado (sem contorno, manchas), 2 bloco com contorno e laterais, 3 padrao minimalista de baixo contraste
const TSTYLES = [
  { name: 'Pintado suave (sem contorno, manchas e tufos)', depth: 0 },
  { name: 'Bloco com contorno e laterais (leitura de altura)', depth: 10 },
  { name: 'Padrao minimalista de baixo contraste (nao compete com personagens)', depth: 0 },
];

function tileShape(style, kind, variant, ox, oy) {
  // devolve svg de um tile com topo do losango em (ox, oy)
  const R = rng(1000 + variant * 77 + (kind === 'stone' ? 500 : 0));
  const id = nid('t');
  const d = style.depth;
  const grass = kind === 'grass';
  const baseTop = grass ? [C.mossD, C.mossL] : [C.stone, C.mist];
  const g = [];
  const topPath = dpath(ox, oy);
  g.push(`<clipPath id="${id}"><path d="${topPath}"/></clipPath>`);
  if (d) {
    // laterais
    const sideL = grass ? '#3a2f2a' : C.plum, sideR = grass ? '#2a2222' : '#2a2a3a';
    g.push(`<path d="M${ox} ${oy + 16}L${ox + 32} ${oy + 32}L${ox + 32} ${oy + 32 + d}L${ox} ${oy + 16 + d}Z" fill="${sideL}" stroke="${C.ink}" stroke-width="1" stroke-linejoin="round"/>`);
    g.push(`<path d="M${ox + 64} ${oy + 16}L${ox + 32} ${oy + 32}L${ox + 32} ${oy + 32 + d}L${ox + 64} ${oy + 16 + d}Z" fill="${sideR}" stroke="${C.ink}" stroke-width="1" stroke-linejoin="round"/>`);
  }
  const inner = [];
  const base = style === TSTYLES[2] ? (grass ? '#3d5a42' : '#7a798a') : baseTop[0];
  inner.push(`<rect x="${ox}" y="${oy}" width="64" height="32" fill="${base}"/>`);
  const rp = () => [ox + 4 + R() * 56, oy + 2 + R() * 28];
  if (style === TSTYLES[0]) {
    for (let i = 0; i < 9; i++) { const [x, y] = rp(); inner.push(ell(x, y, 6 + R() * 6, 2.5 + R() * 2.5)(`fill="${grass ? C.mossL : C.mist}" opacity="${grass ? 0.28 : 0.22}"`)); }
    for (let i = 0; i < 6; i++) { const [x, y] = rp(); inner.push(ell(x, y, 5 + R() * 5, 2 + R() * 2)(`fill="${C.plum}" opacity="0.28"`)); }
    if (grass) {
      for (let i = 0; i < 12 + variant * 2; i++) {
        const [x, y] = rp();
        inner.push(`<path d="M${x} ${y}l-1.5 -4M${x} ${y}l0.5 -5M${x} ${y}l2 -4" stroke="${R() > 0.5 ? C.mossL : '#7a9a5a'}" stroke-width="1" stroke-linecap="round" fill="none"/>`);
      }
      if (variant === 2) { const [x, y] = [ox + 38, oy + 12]; inner.push(ell(x, y, 2, 1.4)(`fill="${C.wine}"`), ell(x + 5, y + 5, 1.6, 1.2)(`fill="${C.mist}"`)); }
    } else {
      for (let i = 0; i < 3 + variant; i++) {
        const [x, y] = rp();
        inner.push(`<path d="M${x} ${y}l${6 + R() * 8} ${3 + R() * 3}l${R() * 5} ${-3 - R() * 3}" stroke="${C.ink}" stroke-width="0.9" opacity="0.6" fill="none" stroke-linecap="round"/>`);
      }
    }
  } else if (style === TSTYLES[1]) {
    inner.push(`<path d="M${ox} ${oy + 16}L${ox + 32} ${oy}L${ox + 64} ${oy + 16}L${ox + 32} ${oy + 24}Z" fill="${baseTop[1]}" opacity="0.18"/>`);
    inner.push(`<path d="M${ox + 64} ${oy + 16}L${ox + 32} ${oy + 32}L${ox} ${oy + 16}L${ox + 32} ${oy + 24}Z" fill="${C.ink}" opacity="0.2"/>`);
    if (grass) {
      for (let i = 0; i < 8; i++) { const [x, y] = rp(); inner.push(`<path d="M${x - 2} ${y}l2 -5l2 5z" fill="${C.mossL}" stroke="${C.ink}" stroke-width="0.7" stroke-linejoin="round"/>`); }
    } else {
      // lajes: linhas na direcao isometrica
      for (let i = -3; i < 4; i++) inner.push(`<path d="M${ox + 32 + i * 9} ${oy + 3 + Math.abs(i) * 0}l-12 6" stroke="${C.ink}" stroke-width="0.9" opacity="0.5"/>`);
      for (let i = 0; i < 2 + variant; i++) { const [x, y] = rp(); inner.push(ell(x, y, 2, 1)(`fill="${C.mist}" opacity="0.5"`)); }
    }
  } else {
    // minimalista: poucos pontos/linhas de baixo contraste
    const n = grass ? 14 : 8;
    for (let i = 0; i < n; i++) {
      const [x, y] = rp();
      if (grass) inner.push(`<path d="M${x} ${y}l0 -3" stroke="#56764a" stroke-width="1.2" stroke-linecap="round"/>`);
      else inner.push(`<path d="M${x} ${y}l5 2.5" stroke="#8e8da0" stroke-width="1.2" stroke-linecap="round"/>`);
    }
    inner.push(`<rect x="${ox}" y="${oy + 18}" width="64" height="14" fill="${C.ink}" opacity="0.1"/>`);
  }
  g.push(`<g clip-path="url(#${id})">${inner.join('')}</g>`);
  // contorno do topo
  if (style === TSTYLES[1]) g.push(`<path d="${topPath}" fill="none" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/>`);
  else if (style === TSTYLES[0]) g.push(`<path d="${topPath}" fill="none" stroke="${C.ink}" stroke-width="0.6" opacity="0.35"/>`);
  return g.join('');
}

function tileSheet(style) {
  const g = [];
  // fileira: grama a,b,c e pedra a,b (1x)
  const kinds = [['grass', 0], ['grass', 1], ['grass', 2], ['stone', 0], ['stone', 1]];
  kinds.forEach(([k, v], i) => g.push(tileShape(style, k, v, 4 + i * 68, 4)));
  // bloco 3x3 montado: grama com caminho de pedra
  const ox0 = 4 + 64 + 8 + 0, oy0 = 64;
  const map = [['g', 'g', 'g'], ['g', 's', 's'], ['g', 'g', 's']];
  const cells = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cells.push([i, j]);
  cells.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  const base = 4 + 2 * 32 + 70;
  for (const [i, j] of cells) {
    const x = base + (j - i) * 32 + 32 - 32 + 32, y = oy0 + (i + j) * 16;
    g.push(tileShape(style, map[i][j] === 'g' ? 'grass' : 'stone', (i * 3 + j) % 3, x - 32 + 0, y));
  }
  const H = 64 + 4 * 16 + 32 + style.depth + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 350 ${H}" width="350" height="${H}"><!-- tile 64x32; fileira: grama x3, pedra x2; abaixo: bloco 3x3 montado -->${g.join('')}</svg>`;
}

// ---------------------------------------------------------------- IO / folha de contato
function write(dir, name, content) {
  mkdirSync(join(OUT, dir), { recursive: true });
  writeFileSync(join(OUT, dir, name), content);
}

const sheets = {
  personagem: { titulo: 'Personagem (64x96) - 4 direcoes: S, E, N, W', items: CHARS.map((o, i) => ({ n: i + 1, name: o.name, svg: characterSheet(o), w: 256, h: 96 })) },
  inimigo_goblin_batedor: { titulo: 'Inimigo: goblin batedor (quadro 64x64)', items: GOBS.map((o, i) => ({ n: i + 1, name: o.name, svg: goblin(o), w: 64, h: 64 })) },
  tile: { titulo: 'Tiles: grama sombria e pedra (losango 64x32)', items: TSTYLES.map((s, i) => { const svg = tileSheet(s); const h = +svg.match(/height="(\d+)"/)[1]; return { n: i + 1, name: s.name, svg, w: 350, h }; }) },
};

const scales = { personagem: 3, inimigo_goblin_batedor: 6, tile: 3 };
const files = [];
for (const [dir, s] of Object.entries(sheets)) {
  for (const it of s.items) write(dir, `opcao_${it.n}.svg`, it.svg);
  const sc = scales[dir];
  const cols = dir === 'tile' ? 1 : dir === 'personagem' ? 1 : 3;
  const cards = s.items.map((it) => `
    <div class="card"><div class="n">${it.n}</div><div class="t">${it.name}</div>
    <div class="row"><img src="data:image/svg+xml;base64,${Buffer.from(it.svg).toString('base64')}" width="${it.w * sc}" height="${it.h * sc}" style="image-rendering:auto">
    <div class="one"><img src="data:image/svg+xml;base64,${Buffer.from(it.svg).toString('base64')}" width="${it.w}" height="${it.h}"><div class="cap">tamanho real 1x</div></div></div></div>`).join('');
  const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div style="padding:16px;width:fit-content">
    <h2 style="color:#14121c;margin:0 0 12px">${s.titulo}</h2>
    <div style="display:flex;flex-direction:${cols === 1 ? 'column' : 'row'};gap:14px">${cards}</div></div>
    <style>.card{background:#a7abb4;border:2px solid #14121c;padding:10px;position:relative}.n{position:absolute;top:-2px;left:-2px;background:#14121c;color:#fff;font:bold 22px sans-serif;padding:2px 12px}.t{margin:0 0 8px 44px;font:13px sans-serif;color:#14121c;min-height:18px}.row{display:flex;gap:20px;align-items:flex-end}.cap{font:11px sans-serif;color:#14121c}</style></body></html>`;
  files.push({ dir, html });
}

const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const f of files) {
  await page.setContent(f.html);
  await page.locator('body > div').screenshot({ path: join(OUT, f.dir, 'folha.png') });
}
// PNG individual por opcao (1x e 4x nao necessarios; so folha). Fecha.
await browser.close();
console.log('ok', pathToFileURL(OUT).href);
