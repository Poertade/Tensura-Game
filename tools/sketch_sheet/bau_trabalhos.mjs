// Esbocos da Fase 8 (moradores trabalhando): bau de deposito da vila (32x32) e icones de trabalho (16x16). 2 opcoes por tema.
// Uso: node tools/sketch_sheet/bau_trabalhos.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/vila/bau_trabalhos.png + assets/sketches/vila/bau_trabalhos/{bau,icones_trabalho}/opcao_N/<nome>.svg e .png (2x).
// NAO toca em assets/approved nem em data/assets.json. Sem texto na arte.
// Convencao: coordenadas em px logicos; bau com ancora (16, 25.6) = (0.5, 0.8) no quadro 32x32, projecao 2:1 como em vila.mjs.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'vila');
const DIR = join(OUT, 'bau_trabalhos');
const APP = join(ROOT, 'assets', 'approved');

// Paleta (docs/design/arte.md). Fora da paleta base: madeira, ferro, folha (ja usados em vila.mjs/npcs_cidade.mjs) e cores de emblema.
const C = {
  ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossM: '#3f5e42', mossL: '#5f7f4b', bladeL: '#7a9a5a',
  stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
  woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22', iron: '#4a4e5e', cream: '#c8b898', leafGreen: '#46705a', ember: '#d98a3a',
};
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const tone = (c, t = 0.7) => mix(c, C.ink, t);
const poly = (pts) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
const S = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block">${inner}</svg>`;
const ell = (cx, cy, rx, ry, a) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${a}/>`;
const quad = (pts, fill, line = tone(fill), lw = 0.55) => `<path d="${poly(pts)}" fill="${fill}" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
const seg = (p, q, col, w, op = 1) => `<path d="M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}" stroke="${col}" stroke-width="${w}" opacity="${op}" stroke-linecap="round" fill="none"/>`;

// ---------------- 1. BAU DE DEPOSITO (32x32, ancora (16, 25.6)) ----------------
const AX = 16, AY = 25.6;
const iso = (cx, cy) => (u, v, z = 0) => [cx + (u - v) * 32, cy + (u + v) * 16 - z];
const fmap = (P, face, u0, u1, v0, v1) => (s, z) => (face === 'L' ? P(u0 + s, v1, z) : P(u1, v1 - s, z));
const fq = (F, s0, s1, z0, z1, fill, line, lw) => quad([F(s0, z0), F(s1, z0), F(s1, z1), F(s0, z1)], fill, line ?? tone(fill, 0.8), lw ?? 0.4);
function boxFaces(P, u0, u1, v0, v1, z0, z1, c) {
  const L = [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)];
  const R = [P(u1, v1, z0), P(u1, v0, z0), P(u1, v0, z1), P(u1, v1, z1)];
  const T = [P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)];
  return quad(L, c.l, c.line) + quad(R, c.r, c.line) + (c.noTop ? '' : quad(T, c.t, c.line));
}
const cols = (base, line) => ({ l: base, r: dark(base, 0.5), t: lite(base, 0.22), line: line ?? tone(base, 0.8) });
const H = 0.19;

function chest(k) {
  const P = iso(AX, AY);
  let g = ell(AX, AY + 1.2, 13, 5.2, `fill="${C.ink}" opacity="0.35"`);
  if (k === 1) { // madeira reforcada com ferro, tampa reta, fechadura de ouro
    const u0 = -H, u1 = H, v0 = -H, v1 = H, zb = 9, zt = 13;
    const FL = fmap(P, 'L', u0, u1, v0, v1), FR = fmap(P, 'R', u0, u1, v0, v1);
    g += boxFaces(P, u0, u1, v0, v1, 0, zb, { ...cols(C.woodL), noTop: true });
    for (const z of [3, 6]) g += seg(FL(0, z), FL(0.38, z), C.woodD, 0.5, 0.7) + seg(FR(0, z), FR(0.38, z), C.woodD, 0.5, 0.7);
    for (const [a, b] of [[0.04, 0.1], [0.28, 0.34]]) g += fq(FL, a, b, 0, zb, C.iron) + fq(FR, a, b, 0, zb, dark(C.iron, 0.3));
    g += fq(FL, 0, 0.38, 0, 1.3, C.iron, undefined, 0.35).replace(C.iron, C.iron);
    const lu = H + 0.015;
    const LL = fmap(P, 'L', -lu, lu, -lu, lu), LR = fmap(P, 'R', -lu, lu, -lu, lu), ls = lu * 2;
    g += boxFaces(P, -lu, lu, -lu, lu, zb, zt, { l: lite(C.woodL, 0.08), r: dark(C.woodL, 0.55), t: lite(C.woodL, 0.3), line: tone(C.woodL, 0.8) });
    for (const [a, b] of [[0.04, 0.1], [0.28, 0.34]]) g += fq(LL, a, b, zb, zt, lite(C.iron, 0.1)) + fq(LR, a, b, zb, zt, dark(C.iron, 0.3));
    // tiras de ferro sobre o topo (ao longo de v)
    for (const [a, b] of [[-lu + 0.04, -lu + 0.1], [lu - 0.1, lu - 0.04]]) g += quad([P(a, -lu, zt), P(b, -lu, zt), P(b, lu, zt), P(a, lu, zt)], lite(C.iron, 0.25), tone(C.iron, 0.6), 0.35);
    g += seg(LL(0.02, zt - 0.2), LL(ls - 0.02, zt - 0.2), lite(C.woodL, 0.5), 0.5, 0.5);
    // fechadura
    g += fq(LL, 0.155, 0.225, 6.4, 10.8, C.gold, tone(C.gold, 0.75), 0.45);
    const kp = LL(0.19, 8.6); g += `<circle cx="${f1(kp[0])}" cy="${f1(kp[1])}" r="0.7" fill="${C.ink}"/>`;
  } else { // gotico: corpo escuro, aparas de ouro, tampa em duas aguas vinho, placa em arco ogival
    const body = mix(C.woodD, C.plum, 0.35), lid = mix(C.wine, C.plum, 0.35), zb = 9, zr = 13.4;
    const u0 = -H, u1 = H, v0 = -H, v1 = H;
    const FL = fmap(P, 'L', u0, u1, v0, v1), FR = fmap(P, 'R', u0, u1, v0, v1);
    g += boxFaces(P, u0, u1, v0, v1, 0, zb, { ...cols(body, tone(body, 0.7)), l: lite(body, 0.1), noTop: true });
    for (const z of [2.7, 5.4]) g += seg(FL(0, z), FL(0.38, z), C.ink, 0.45, 0.35) + seg(FR(0, z), FR(0.38, z), C.ink, 0.45, 0.35);
    // faixa vinho no alto do corpo
    g += fq(FL, 0, 0.38, 7.2, 8.6, C.wine, tone(C.wine, 0.6), 0.35) + fq(FR, 0, 0.38, 7.2, 8.6, dark(C.wine, 0.5), tone(C.wine, 0.6), 0.35);
    // cantoneiras de ouro (aresta frontal e arestas laterais)
    g += fq(FL, 0.345, 0.38, 0, zb, C.gold, tone(C.gold, 0.7), 0.35) + fq(FR, 0, 0.035, 0, zb, dark(C.gold, 0.35), tone(C.gold, 0.7), 0.35);
    g += fq(FL, 0, 0.03, 0, zb, C.gold, tone(C.gold, 0.7), 0.35) + fq(FR, 0.345, 0.38, 0, zb, dark(C.gold, 0.35), tone(C.gold, 0.7), 0.35);
    // placa ogival (arco ponteagudo) com fechadura
    const arc = [[0.12, 0.9], [0.26, 0.9], [0.26, 5.2], [0.19, 8.2], [0.12, 5.2]];
    g += quad(arc.map(([s, z]) => FL(s, z)), C.gold, tone(C.gold, 0.75), 0.45);
    const arcIn = [[0.14, 1.5], [0.24, 1.5], [0.24, 4.9], [0.19, 7.0], [0.14, 4.9]];
    g += quad(arcIn.map(([s, z]) => FL(s, z)), C.wine, tone(C.wine, 0.7), 0.3);
    const kp = FL(0.19, 3.6); g += `<circle cx="${f1(kp[0])}" cy="${f1(kp[1])}" r="0.75" fill="${C.gold}"/>` + seg(FL(0.19, 3.6), FL(0.19, 2.2), C.gold, 0.5);
    // tampa em duas aguas (cumeeira ao longo de u), beiral um pouco maior
    const lu = H + 0.015, lv = H + 0.02;
    const Re = (u) => P(u, 0, zr), eL = [P(-lu, lv, zb - 0.5), P(lu, lv, zb - 0.5)];
    const slope = [eL[0], eL[1], Re(lu), Re(-lu)];
    const gable = [P(lu, lv, zb - 0.5), P(lu, -lv, zb - 0.5), Re(lu)];
    g += quad(gable, dark(lid, 0.4), tone(lid, 0.8), 0.5);
    g += quad(slope, lite(lid, 0.12), tone(lid, 0.8), 0.5);
    for (const t of [0.33, 0.66]) { const a = [Re(-lu)[0] + (eL[0][0] - Re(-lu)[0]) * t, Re(-lu)[1] + (eL[0][1] - Re(-lu)[1]) * t], b = [Re(lu)[0] + (eL[1][0] - Re(lu)[0]) * t, Re(lu)[1] + (eL[1][1] - Re(lu)[1]) * t]; g += seg(a, b, C.ink, 0.45, 0.4); }
    g += seg(P(-lu, 0, zr - 0.1), Re(lu), C.gold, 0.9) + seg(P(-lu, 0, zr - 0.1), Re(lu), lite(C.gold, 0.4), 0.3, 0.7);
    // pinaculos nas pontas da cumeeira
    for (const u of [-lu, lu]) { const b = P(u, 0, zr), t = P(u, 0, zr + 2.6); g += `<path d="M${f1(b[0] - 0.9)} ${f1(b[1])}L${f1(t[0])} ${f1(t[1])}L${f1(b[0] + 0.9)} ${f1(b[1])}Z" fill="${C.gold}" stroke="${tone(C.gold, 0.75)}" stroke-width="0.4" stroke-linejoin="round"/>`; }
  }
  return S(32, 32, `<!-- Ancora: (16, 25.6) = (0.5, 0.8), quadro 32x32, footprint 1x1 (sprite menor que o losango 64x32) -->${g}`);
}

// ---------------- 2. ICONES DE TRABALHO (16x16) ----------------
// Glifos desenhados em caixa 16x16 (cabo vertical, rotacionado depois). pal: { m: metal, w: cabo, o: contorno }.
const stroke = (d, col, w) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
function both(d, fill, o, lw = 1.6) { // contorno por baixo + preenchimento por cima
  return `<path d="${d}" fill="${o}" stroke="${o}" stroke-width="${lw}" stroke-linejoin="round"/><path d="${d}" fill="${fill}"/>`;
}
const GLYPH = {
  axe: (p) => { // cabo diagonal (rotacao 32 graus), lamina larga para a esquerda
    const handle = 'M8 3L8 15';
    const head = 'M8 2.4L10.8 1.8Q14.8 3 14.6 8.6Q14.2 10.2 13 10.8Q12.4 8 8 8Z';
    return `<g transform="translate(8 8) rotate(-26) scale(0.9) translate(-8.4 -8)">${stroke(handle, p.o, 3.4)}${stroke(handle, p.w, 1.7)}${both(head, p.m, p.o, 1.8)}${stroke('M11 3Q12.6 3.8 13 5.6', lite(p.m, 0.6), 0.6)}${stroke('M13.8 5Q14.2 7.6 12.8 9.8', p.o, 0.5)}</g>`;
  },
  pick: (p) => {
    const handle = 'M8 4L8 15';
    const head = 'M1.4 8Q2.6 3 8 2Q13.4 3 14.6 8Q13 6 8 5.4Q3 6 1.4 8Z';
    return `<g transform="rotate(28 8 8)">${stroke(handle, p.o, 3.4)}${stroke(handle, p.w, 1.7)}${both(head, p.m, p.o, 1.8)}${stroke('M4 5Q6 3.6 8 3.5', lite(p.m, 0.6), 0.6)}</g>`;
  },
  hammer: (p) => {
    const handle = 'M8 6L8 15';
    return `<g transform="rotate(28 8 8)">${stroke(handle, p.o, 3.4)}${stroke(handle, p.w, 1.7)}${both('M3 2.2L12 2.2L12 3.4L13.4 4.4L13.4 6.2L3 6.2Z', p.m, p.o, 1.8)}<path d="M3.6 3L11.4 3" stroke="${lite(p.m, 0.6)}" stroke-width="0.6" stroke-linecap="round"/></g>`;
  },
  cross: (p) => {
    const d = 'M6.2 1.6L9.8 1.6L9.8 6.2L14.4 6.2L14.4 9.8L9.8 9.8L9.8 14.4L6.2 14.4L6.2 9.8L1.6 9.8L1.6 6.2L6.2 6.2Z';
    return both(d, p.m, p.o, 1.8) + `<path d="M7 2.6L7 7L2.6 7" fill="none" stroke="${lite(p.m, 0.6)}" stroke-width="0.6" stroke-linecap="round" opacity="0.9"/><path d="M8 5L8 11M5 8L11 8" stroke="${C.wine}" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`;
  },
  gear: (p) => {
    let d = '';
    const n = 8, ro = 6.8, ri = 5, cx = 8, cy = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, w = Math.PI / n * 0.62, w2 = Math.PI / n * 0.5;
      const pts = [[a - w, ri], [a - w2, ro], [a + w2, ro], [a + w, ri]];
      d += (i === 0 ? 'M' : 'L') + pts.map(([an, r]) => `${f1(cx + Math.cos(an) * r)} ${f1(cy + Math.sin(an) * r)}`).join('L');
      const an = a + Math.PI / n; d += `L${f1(cx + Math.cos(an) * ri)} ${f1(cy + Math.sin(an) * ri)}`;
    }
    d += 'Z';
    return both(d, p.m, p.o, 1.8) + `<circle cx="8" cy="8" r="2.1" fill="${p.o}"/><circle cx="8" cy="8" r="1.3" fill="${p.bg ?? C.iron}"/>`;
  },
  leaf: (p) => {
    const d = 'M2.4 13.6Q1.6 5.2 8.4 2.6Q13.6 1.6 14 2.2Q14.6 9 8.6 12.6Q5.4 14.2 2.4 13.6Z';
    return both(d, p.m, p.o, 1.8) + stroke('M3 13.2Q7 8.6 12 4', p.o, 0.9) + stroke('M7 9.4L7.6 12.6M9.6 7L12.2 8.4', p.o, 0.6) + `<path d="M4.4 8.6Q5.4 5.6 8.4 4" stroke="${lite(p.m, 0.6)}" stroke-width="0.6" fill="none" stroke-linecap="round" opacity="0.8"/>`;
  },
};
const JOBS = [
  { id: 'lumberjack', nome: 'lenhador (machado)', g1: 'axe', g2: 'axe', bg: C.woodL },
  { id: 'miner', nome: 'minerador (picareta)', g1: 'pick', g2: 'pick', bg: C.slate },
  { id: 'artisan', nome: 'artesão (martelo / engrenagem)', g1: 'hammer', g2: 'gear', bg: C.gold },
  { id: 'healer', nome: 'curandeiro (cruz / folha)', g1: 'cross', g2: 'leaf', bg: C.leafGreen },
];
function jobIcon(job, k) {
  if (k === 1) { // silhueta clara com contorno
    const p = { m: C.mist, w: C.cream, o: C.ink };
    return S(16, 16, `<!-- icone 16x16, silhueta clara com contorno -->${GLYPH[job.g1](p)}`);
  }
  // emblema redondo com fundo colorido
  const bg = job.bg, rim = lite(bg, 0.0);
  const p = { m: job.id === 'artisan' ? C.mist : C.mist, w: C.cream, o: C.ink, bg: bg };
  const gl = job.g2 === 'gear' ? `<g transform="translate(8 8) scale(0.72) translate(-8 -8)">${GLYPH.gear({ ...p, m: C.mist, o: tone(bg, 0.85), bg: bg })}</g>` : `<g transform="translate(8 8) scale(0.66) translate(-8 -8)">${GLYPH[job.g2](p)}</g>`;
  return S(16, 16, `<!-- icone 16x16, emblema redondo: fundo ${bg} -->` +
    `<circle cx="8" cy="8" r="7.5" fill="${C.ink}"/><circle cx="8" cy="8" r="6.8" fill="${bg}"/>` +
    `<path d="M8 1.2A6.8 6.8 0 0 0 2.4 12" fill="none" stroke="${lite(bg, 0.35)}" stroke-width="0.7" stroke-linecap="round" opacity="0.7"/>` +
    `<path d="M8 14.8A6.8 6.8 0 0 0 14.8 8" fill="none" stroke="${C.ink}" stroke-width="0.9" stroke-linecap="round" opacity="0.4"/>` + gl +
    `<circle cx="8" cy="8" r="7.5" fill="none" stroke="${C.ink}" stroke-width="0.8"/>`);
}

// ---------------- exportacao e folha ----------------
const CHEST = {
  1: 'madeira reforçada com ferro: corpo de tábuas, cintas de ferro, tampa reta e fechadura de ouro',
  2: 'gótico: corpo de madeira escura com faixa vinho, cantoneiras de ouro, tampa em duas águas vinho com pináculos e placa ogival',
};
const ICONS = {
  1: 'silhueta clara (névoa/creme) com contorno tinta da noite; glifos: machado, picareta, martelo, cruz',
  2: 'emblema redondo com fundo colorido (madeira, ardósia, ouro, folha) e glifo claro; glifos: machado, picareta, engrenagem, folha',
};
const b64 = (p) => readFileSync(p).toString('base64');
const img = (d, w, h, st = '') => `<img src="data:image/png;base64,${d}" width="${w}" height="${h}" style="${st}">`;
async function main() {
  mkdirSync(DIR, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const png = async (svg, w, h, path) => {
    const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: w, height: h } });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.screenshot({ path, clip: { x: 0, y: 0, width: w, height: h }, omitBackground: true });
    await page.close();
  };
  const sc = (svg, k) => svg.replace(/width="(\d+)" height="(\d+)"/, (m, w, h) => `width="${w * k}" height="${h * k}"`);
  const PLAYER = b64(join(APP, 'personagem', 'player_s.png')), GRASS = b64(join(APP, 'tile', 'tile_grass_1.png')), BENCH = b64(join(APP, 'vila', 'construcoes', 'workbench.png'));

  const FY = 120; // y do chao (centro do tile) dentro da cena
  const tile = (cx) => `<img src="data:image/png;base64,${GRASS}" style="position:absolute;left:${cx - 32}px;top:${FY - 16}px;width:64px;height:42px">`;
  const at = (inner, cx, ax, ay) => `<div style="position:absolute;left:${cx - ax}px;top:${FY - ay}px">${inner}</div>`;
  const scene = (items, k, wd = 260) => `<div class="scene" style="width:${wd * k}px;height:${150 * k}px"><div style="position:relative;width:${wd}px;height:150px;transform:scale(${k});transform-origin:0 0">${[34, 90, 146, 202].map(tile).join('')}${items}</div></div>`;
  const playerImg = img(PLAYER, 64, 96);
  const bench = img(BENCH, 64, 64);

  let html = '';
  // ---- Tema 1: bau
  html += `<h3>Tema 1: baú de depósito da vila (1x1, sprite 32x32, âncora (16, 25.6) = (0.5, 0.8))</h3>`;
  for (const k of [1, 2]) {
    const sv = chest(k), dir = join(DIR, 'bau', `opcao_${k}`); mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'storage_chest.svg'), sv); await png(sv, 32, 32, join(dir, 'storage_chest.png'));
    const anchor = (kk) => `<div style="position:absolute;left:${AX * kk - 1}px;top:${AY * kk - 1}px;width:3px;height:3px;background:#f0f;border-radius:2px"></div>`;
    const big = (kk) => `<div style="position:relative;width:${32 * kk}px;height:${32 * kk}px;background:#4a5560">${sc(sv, kk)}${anchor(kk)}</div>`;
    html += `<h4>Opção ${k}: ${CHEST[k]}</h4><div class="row">` +
      `<div class="it"><div class="cap">${k}.1 storage_chest 1x (32x32)</div><div style="background:#4a5560;width:32px;height:32px">${sv}</div></div>` +
      `<div class="it"><div class="cap">${k}.1 3x</div>${big(3)}</div>` +
      `<div class="it"><div class="cap">${k}.1 8x, ponto = âncora</div>${big(8)}</div>` +
      `<div><div class="cap2">escala de jogo, 1x e 2x: baú entre bancada (aprovada) e jogador (aprovado)</div>` +
      [1, 2].map((kk) => scene(at(bench, 52, 32, 48) + at(sv, 100, AX, AY) + at(playerImg, 160, 32, 92), kk)).join('') + `</div></div>`;
  }
  // ---- Tema 2: icones
  html += `<h3>Tema 2: ícones de trabalho (16x16, sobre a cabeça do morador)</h3>`;
  for (const k of [1, 2]) {
    const dir = join(DIR, 'icones_trabalho', `opcao_${k}`); mkdirSync(dir, { recursive: true });
    const svgs = {};
    for (const j of JOBS) { svgs[j.id] = jobIcon(j, k); writeFileSync(join(dir, `job_${j.id}.svg`), svgs[j.id]); await png(svgs[j.id], 16, 16, join(dir, `job_${j.id}.png`)); }
    const cell = (j, kk, bgc) => `<div class="it"><div class="cap">${k}.${JOBS.indexOf(j) + 1} job_${j.id} ${kk}x</div><div style="background:${bgc};width:${16 * kk}px;height:${16 * kk}px">${sc(svgs[j.id], kk)}</div></div>`;
    // cena: 4 moradores (jogador reutilizado como proxy) com o icone sobre a cabeca; topo do quadro em FY-92, cabeca ~ y 12 do quadro
    const heads = JOBS.map((j, i) => at(playerImg, 34 + i * 56, 32, 92) + at(svgs[j.id], 34 + i * 56, 8, 92 + 6)).join('');
    html += `<h4>Opção ${k}: ${ICONS[k]}</h4><div class="row">` +
      JOBS.map((j) => cell(j, 1, '#2f4a3a')).join('') + JOBS.map((j) => cell(j, 4, '#2f4a3a')).join('') + `</div><div class="row">` +
      JOBS.map((j) => cell(j, 8, '#3f5e42')).join('') + `</div><div class="row" style="align-items:flex-start"><div><div class="cap2">sobre a cabeça (jogador aprovado como proxy do morador), 1x e 3x — ícone 16x16 acima da cabeça</div>` +
      scene(heads, 1) + scene(heads, 3, 260).replace(/margin-right:8px/, '') + `</div></div>`;
  }

  const PAL = [['ink', C.ink], ['ameixa', C.plum], ['ardósia', C.slate], ['musgo esc.', C.mossD], ['pedra', C.stone], ['vinho', C.wine], ['ouro', C.gold], ['névoa', C.mist],
    ['madeira #7a5c40/#5a4632/#3a2c22', C.woodL], ['ferro #4a4e5e', C.iron], ['creme #c8b898', C.cream], ['folha #46705a', C.leafGreen]];
  const pal = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;
  const css = `body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:1180px}h2{color:#14121c;margin:0 0 4px}h3{font:bold 14px sans-serif;color:#fff;margin:16px 0 6px;background:#14121c;padding:3px 8px}h4{font:bold 12px sans-serif;margin:10px 0 4px;color:#14121c}
  .sub{font:12px sans-serif;color:#14121c;margin-bottom:6px}.row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:8px}.it{border:2px solid #14121c;padding:6px 6px 4px;background:#6d727d}.cap{font:11px sans-serif;color:#fff;background:#14121c;margin:-6px -6px 4px;padding:1px 5px}.cap2{font:bold 11px sans-serif;color:#14121c;margin-bottom:2px}
  .scene{position:relative;overflow:hidden;background:#2a3a2e;display:inline-block;margin-right:8px;vertical-align:top}.pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}`;
  const head = `<h2>Fase 8: baú de depósito e ícones de trabalho, 2 opções por tema</h2><div class="sub">Baú 32x32 com âncora (0.5, 0.8), vista isométrica 2:1, luz do alto-esquerda, 2 tons. Ícones 16x16 legíveis sobre grama escura. PNG 2x + SVG por item em assets/sketches/vila/bau_trabalhos/. Sem texto na arte. Esboços vetoriais reduzidos (não é pixel art desenhada pixel a pixel); cores novas listadas abaixo.</div>${pal}`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1250, height: 900 } });
  await page.setContent(`<html><head><style>${css}</style></head><body><div class="sheet" id="sheet">${head}${html}</div></body></html>`);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'bau_trabalhos.png') });
  await browser.close();
  console.log('ok', join(OUT, 'bau_trabalhos.png'));
}
await main();
