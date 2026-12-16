// Esbocos do prop "quadro de avisos" de Cinzalto (Fase 15), 64x80 logicos, ancora (0.5, 0.8) = (32, 64), 1x1 tile, 2 opcoes.
// Uso: node tools/sketch_sheet/quadro_avisos.mjs   (precisa de `playwright` resolvivel via require)
// Saida: assets/sketches/vila/quadro_avisos.png + quadro_avisos/opcao_N.{svg,png} (PNG 2x = 128x160). NAO toca em assets/approved nem data/assets.json.
// Sem texto na arte (linhas de "escrita" sao so tracos). Esboco vetorial reduzido, nao pixel art feita pixel a pixel.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'vila');
const DIR = join(OUT, 'quadro_avisos');
const APP = join(ROOT, 'assets', 'approved');

// Paleta base (docs/design/arte.md) + materiais ja usados nas construcoes (madeira, ferro, brasa). Novo: papel = pele palida + ouro 28%.
const C = { ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', mossD: '#2f4a3a', mossM: '#3f5e42', stone: '#6b6a7c', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4',
  woodL: '#7a5c40', woodM: '#5a4632', woodD: '#3a2c22', iron: '#4a4e5e', ember: '#d98a3a' };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = (c, t = 0.3) => mix(c, C.mist, t);
const dark = (c, t = 0.45) => mix(c, C.plum, t);
const tone = (c, t = 0.7) => mix(c, C.ink, t);
const PAPER = mix(C.skin, C.gold, 0.28), PAPER_D = mix(PAPER, C.plum, 0.25), PAPER_L = mix(PAPER, C.mist, 0.35);
const f1 = (n) => (Math.round(n * 100) / 100).toString();
const poly = (pts) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
const quad = (pts, fill, line = tone(fill), lw = 0.7) => `<path d="${poly(pts)}" fill="${fill}" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`;
const ell = (cx, cy, rx, ry, a) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" ${a}/>`;
const seg = (a, b, col, w, op = 1) => `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="${col}" stroke-width="${w}" opacity="${op}" stroke-linecap="round"/>`;

const ZS = 0.84; // escala vertical para caber nos 80 px do quadro
const iso = (cx, cy) => (u, v, z = 0) => [cx + (u - v) * 32, cy + (u + v) * 16 - z * ZS];
const boxCols = (base, line) => ({ l: base, r: dark(base, 0.5), t: lite(base, 0.22), line: line ?? tone(base, 0.75) });
function box(P, u0, u1, v0, v1, z0, z1, c) {
  const L = [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)];
  const R = [P(u1, v1, z0), P(u1, v0, z0), P(u1, v0, z1), P(u1, v1, z1)];
  const T = [P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)];
  return quad(L, c.l, c.line) + quad(R, c.r, c.line) + quad(T, c.t, c.line);
}
// face L do paralelepipedo (v=v1): s = deslocamento em u a partir de u0; z em px
const Fmap = (P, u0, v1) => (s, z) => P(u0 + s, v1, z);
const lines = (F, ls, col, op = 0.35, w = 0.5) => ls.map(([a, b]) => seg(F(...a), F(...b), col, w, op)).join('');
function bricks(F, sMax, z0, z1, bh, bw, col, op = 0.4) {
  const ls = []; let row = 0;
  for (let z = z0 + bh; z < z1; z += bh, row++) { ls.push([[0, z], [sMax, z]]); for (let s = (row % 2) * bw / 2 + bw / 2; s < sMax; s += bw) if (s > 0.01) ls.push([[s, z - bh], [s, z]]); }
  return lines(F, ls, col, op);
}
// papel pregado: 4 cantos (s,z) em ordem BL, BR, TR, TL; rabisco = tracos horizontais, pino = ponto na borda superior
function paper(F, pts, o = {}) {
  const [bl, br, tr, tl] = pts.map(([s, z]) => F(s, z));
  const sh = (p) => [p[0] + 0.7, p[1] + 0.7];
  let g = quad([bl, br, tr, tl].map(sh), C.ink, 'none', 0).replace('/>', ' opacity="0.3"/>');
  g += quad([bl, br, tr, tl], o.col ?? PAPER, tone(o.col ?? PAPER, 0.55), 0.5);
  g += quad([[bl[0] + (br[0] - bl[0]) * 0.62, bl[1] + (br[1] - bl[1]) * 0.62], br, tr, [tl[0] + (tr[0] - tl[0]) * 0.62, tl[1] + (tr[1] - tl[1]) * 0.62]], PAPER_D, 'none', 0).replace('/>', ' opacity="0.45"/>');
  const n = o.rows ?? 3;
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1.6), l = (k) => [bl[0] + (tl[0] - bl[0]) * k, bl[1] + (tl[1] - bl[1]) * k], r = (k) => [br[0] + (tr[0] - br[0]) * k, br[1] + (tr[1] - br[1]) * k];
    const a = l(t), b = r(t), len = i === n ? 0.55 : 0.86;
    g += seg([a[0] + (b[0] - a[0]) * 0.12, a[1] + (b[1] - a[1]) * 0.12], [a[0] + (b[0] - a[0]) * len, a[1] + (b[1] - a[1]) * len], C.ink, 0.45, 0.5);
  }
  if (o.seal) { const c = [(bl[0] + br[0]) / 2 + 0.5, bl[1] + (br[1] - bl[1]) / 2 - 1]; g += `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="1.5" fill="${C.wine}" stroke="${C.ink}" stroke-width="0.35"/>`; }
  if (o.pin !== false) { const p = [(tl[0] + tr[0]) / 2, (tl[1] + tr[1]) / 2 + 1]; g += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="0.95" fill="${o.pinCol ?? C.wine}" stroke="${C.ink}" stroke-width="0.35"/><circle cx="${f1(p[0] - 0.25)}" cy="${f1(p[1] - 0.3)}" r="0.28" fill="${C.mist}" opacity="0.8"/>`; }
  return g;
}
const glow = (x, y) => [[11, 0.07], [7.5, 0.1], [4.5, 0.16]].map(([r, op]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.ember}" opacity="${op}"/>`).join('');
const S = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 80" width="64" height="80" style="display:block">${inner}</svg>`;
const AX = 32, AY = 64; // ancora (0.5, 0.8)

// ---------- Opcao 1: madeira escura, papeis/pergaminhos, lanterninha ----------
function opt1() {
  const P = iso(AX, AY);
  let g = `<path d="${poly([P(-0.5, -0.5), P(0.5, -0.5), P(0.5, 0.5), P(-0.5, 0.5)])}" fill="${C.ink}" opacity="0.25"/>` + ell(AX, AY + 3, 24, 7, `fill="${C.ink}" opacity="0.3"`);
  const wood = boxCols(C.woodM), woodDk = boxCols(C.woodD);
  // painel traseiro (tabuas) e postes
  g += box(P, -0.34, 0.34, -0.04, 0.04, 14, 50, boxCols(mix(C.woodD, C.woodM, 0.35)));
  const F = Fmap(P, -0.34, 0.04);
  g += lines(F, [[[0.17, 14], [0.17, 50]], [[0.34, 14], [0.34, 50]], [[0.51, 14], [0.51, 50]]], C.ink, 0.5, 0.5);
  g += lines(F, [[[0.02, 44], [0.12, 44.4]], [[0.38, 20], [0.48, 19.6]], [[0.56, 46], [0.66, 46.4]]], C.woodL, 0.4, 0.5);
  for (const [a, b] of [[-0.40, -0.30], [0.30, 0.40]]) g += box(P, a, b, -0.07, 0.07, 0, 56, wood);
  for (const u of [-0.35, 0.35]) g += `<path d="${poly([P(u - 0.05, 0.07, 0), P(u + 0.05, 0.07, 0), P(u + 0.05, 0.07, 3), P(u - 0.05, 0.07, 3)])}" fill="${C.woodD}" opacity="0.6"/>`;
  g += lines(Fmap(P, -0.40, 0.07), [[[0.03, 6], [0.03, 54]]], C.woodL, 0.3, 0.6);
  // papeis (face frontal do painel)
  g += paper(F, [[0.04, 36], [0.26, 37], [0.25, 48], [0.03, 47.5]], { rows: 4 });
  g += paper(F, [[0.30, 30], [0.50, 29.5], [0.51, 46], [0.31, 46.5]], { rows: 5, col: PAPER_L, seal: true });
  g += paper(F, [[0.54, 37], [0.65, 37.5], [0.64, 46], [0.54, 45.5]], { rows: 3, col: PAPER_D, pinCol: C.gold });
  g += paper(F, [[0.07, 17], [0.29, 16.5], [0.30, 31], [0.08, 31.5]], { rows: 5 });
  g += paper(F, [[0.35, 16], [0.62, 16.6], [0.61, 27], [0.36, 26.5]], { rows: 3, col: PAPER_D, seal: false });
  // pergaminho enrolado pregado no canto
  const rc = F(0.64, 28.5); g += `<path d="M${f1(rc[0] - 3.4)} ${f1(rc[1] + 1)}L${f1(rc[0] + 2.4)} ${f1(rc[1] + 4)}" stroke="${C.ink}" stroke-width="3.2" stroke-linecap="round"/><path d="M${f1(rc[0] - 3.4)} ${f1(rc[1] + 1)}L${f1(rc[0] + 2.4)} ${f1(rc[1] + 4)}" stroke="${PAPER}" stroke-width="2" stroke-linecap="round"/><path d="M${f1(rc[0] - 3.2)} ${f1(rc[1] + 0.4)}L${f1(rc[0] + 2.2)} ${f1(rc[1] + 3.4)}" stroke="${PAPER_L}" stroke-width="0.5" stroke-linecap="round"/>` + `<path d="M${f1(rc[0] - 1)} ${f1(rc[1] + 1.4)}l0.4 3.6" stroke="${C.wine}" stroke-width="0.8"/>`;
  // telhadinho de duas aguas ao longo de u
  const e = 0.2, rz = 52, top = 62.5;
  const slope = [P(-0.5, e, rz), P(0.5, e, rz), P(0.5, 0, top), P(-0.5, 0, top)];
  const gable = [P(0.5, e, rz), P(0.5, -e, rz), P(0.5, 0, top)];
  g += quad(gable, dark(C.woodD, 0.3), tone(C.woodD, 0.8)) + quad(slope, C.woodM, tone(C.woodM, 0.8));
  const SF = (s, z) => P(-0.5 + s, e - (z - rz) / (top - rz) * e, rz + (z - rz)); // z aqui = altura; s ao longo de u
  for (const t of [0.34, 0.67]) g += seg(P(-0.5, e * (1 - t), rz + (top - rz) * t), P(0.5, e * (1 - t), rz + (top - rz) * t), C.ink, 0.5, 0.45);
  g += seg(P(-0.5, e - 0.01, rz + 0.5), P(0.5, e - 0.01, rz + 0.5), lite(C.woodM, 0.35), 0.5, 0.6);
  g += seg(P(-0.5, 0, top), P(0.5, 0, top), C.gold, 0.9) + seg(P(-0.5, 0, top - 0.2), P(0.5, 0, top - 0.2), lite(C.gold, 0.4), 0.3, 0.7);
  // braco de ferro + lanterninha pendurada no poste direito
  const a0 = P(0.4, 0.0, 46), a1 = P(0.62, 0.0, 46), ch = P(0.62, 0.0, 41);
  g += seg(a0, a1, C.ink, 1.8) + seg(a0, a1, C.iron, 0.9) + seg(a1, ch, C.ink, 1.2) + seg(a1, ch, C.iron, 0.5);
  const lc = P(0.62, 0.0, 36);
  g += glow(f1(lc[0]), f1(lc[1] - 1));
  g += box(P, 0.57, 0.67, -0.05, 0.05, 31, 39, { l: C.ember, r: mix(C.ember, C.wine, 0.5), t: C.iron, line: C.ink });
  g += quad([P(0.58, 0.05, 32.5), P(0.66, 0.05, 32.5), P(0.66, 0.05, 37.5), P(0.58, 0.05, 37.5)], lite(C.gold, 0.35), C.ink, 0.4);
  g += quad([P(0.56, -0.06, 39), P(0.68, -0.06, 39), P(0.68, 0.06, 39), P(0.56, 0.06, 39)], C.iron, C.ink, 0.5);
  g += quad([P(0.57, 0.05, 39), P(0.67, 0.05, 39), P(0.62, 0, 42)], C.iron, C.ink, 0.5);
  return S(`<!-- quadro de avisos, opcao 1: madeira escura, papeis, lanterninha -->${g}`);
}

// ---------- Opcao 2: pedra com moldura de ferro e papeis presos ----------
function opt2() {
  const P = iso(AX, AY);
  let g = `<path d="${poly([P(-0.5, -0.5), P(0.5, -0.5), P(0.5, 0.5), P(-0.5, 0.5)])}" fill="${C.ink}" opacity="0.25"/>` + ell(AX, AY + 3, 24, 7, `fill="${C.ink}" opacity="0.3"`);
  const stone = boxCols(mix(C.stone, C.plum, 0.12)), stoneL = boxCols(C.stone), ironC = boxCols(C.iron);
  g += box(P, -0.47, 0.47, -0.15, 0.15, 0, 6, boxCols(mix(C.stone, C.plum, 0.3)));
  g += bricks(Fmap(P, -0.47, 0.15), 0.94, 0, 6, 3, 0.2, C.ink, 0.4);
  // painel de fundo (ardosia escura) entre os pilares
  g += box(P, -0.30, 0.30, -0.05, 0.05, 6, 52, boxCols(mix(C.plum, C.iron, 0.3)));
  for (const [a, b] of [[-0.43, -0.28], [0.28, 0.43]]) {
    g += box(P, a, b, -0.11, 0.11, 6, 56, stone);
    g += bricks(Fmap(P, a, 0.11), b - a, 6, 56, 4.2, 0.15, C.ink, 0.4);
  }
  // moldura de ferro na frente do painel
  const F = Fmap(P, -0.30, 0.05);
  const fr = (s0, s1, z0, z1) => quad([F(s0, z0), F(s1, z0), F(s1, z1), F(s0, z1)], C.iron, C.ink, 0.5);
  g += fr(0, 0.6, 48, 51.5) + fr(0, 0.6, 7, 10.5) + fr(0, 0.035, 7, 51.5) + fr(0.565, 0.6, 7, 51.5) + fr(0.285, 0.315, 10.5, 48);
  g += lines(F, [[[0.04, 50.6], [0.56, 50.6]], [[0.04, 10]]].slice(0, 1).map(([a, b]) => [a, b]), lite(C.iron, 0.5), 0.6, 0.4);
  // papeis nos dois vaos
  g += paper(F, [[0.05, 28], [0.25, 28.6], [0.24, 46], [0.045, 45.6]], { rows: 5 });
  g += paper(F, [[0.05, 12], [0.27, 11.6], [0.265, 25], [0.06, 25.4]], { rows: 3, col: PAPER_D, pinCol: C.gold });
  g += paper(F, [[0.345, 31], [0.56, 30.4], [0.565, 46], [0.35, 46.4]], { rows: 5, col: PAPER_L, seal: true });
  g += paper(F, [[0.35, 13], [0.55, 13.5], [0.545, 27], [0.355, 26.6]], { rows: 3 });
  // rebites
  for (const [s, z] of [[0.017, 49.8], [0.583, 49.8], [0.017, 8.7], [0.583, 8.7], [0.3, 49.8], [0.3, 8.7]]) { const p = F(s, z); g += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="0.55" fill="${lite(C.iron, 0.5)}" stroke="${C.ink}" stroke-width="0.25"/>`; }
  // lintel e pinaculos
  g += box(P, -0.47, 0.47, -0.15, 0.15, 56, 61, boxCols(C.stone));
  g += lines(Fmap(P, -0.47, 0.15), [[[0.3, 56], [0.3, 61]], [[0.64, 56], [0.64, 61]]], C.ink, 0.4);
  for (const [a, b] of [[-0.41, -0.29], [0.29, 0.41]]) {
    const m = (a + b) / 2, ap = P(m, 0, 71);
    g += quad([P(a, 0.11, 61), P(b, 0.11, 61), ap], lite(C.stone, 0.05), tone(C.stone, 0.75)) + quad([P(b, 0.11, 61), P(b, -0.11, 61), ap], dark(C.stone, 0.55), tone(C.stone, 0.75));
  }
  // ferro: argola no topo do lintel com pendao vinho
  const ring = P(0, 0.15, 58.5);
  g += `<circle cx="${f1(ring[0])}" cy="${f1(ring[1])}" r="1.3" fill="none" stroke="${C.ink}" stroke-width="1.5"/><circle cx="${f1(ring[0])}" cy="${f1(ring[1])}" r="1.3" fill="none" stroke="${C.iron}" stroke-width="0.7"/>`;
  g += quad([[ring[0] - 2.2, ring[1] + 1.8], [ring[0] + 2.2, ring[1] + 1.8], [ring[0] + 2.2, ring[1] + 7], [ring[0], ring[1] + 5.4], [ring[0] - 2.2, ring[1] + 7]], C.wine, C.ink, 0.5);
  // musgo e rachaduras
  g += `<path d="M13 71q2 -2 4 0q1.5 1 3 0.5" fill="none" stroke="${C.mossM}" stroke-width="1.4" stroke-linecap="round" opacity="0.9"/><path d="M41 72q3 -2 5 0" fill="none" stroke="${C.mossM}" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/>`;
  g += lines(Fmap(P, -0.43, 0.11), [[[0.05, 30], [0.08, 24]], [[0.08, 24], [0.05, 19]]], C.ink, 0.5, 0.5);
  return S(`<!-- quadro de avisos, opcao 2: pedra, moldura de ferro, papeis -->${g}`);
}

const OPTS = [
  { k: 1, svg: opt1(), nome: 'madeira escura com papéis e pergaminhos pregados, telhadinho e lanterninha no braço de ferro' },
  { k: 2, svg: opt2(), nome: 'pedra com moldura de ferro rebitada, papéis presos, pináculos e pendão vinho' },
];
const b64 = (p) => readFileSync(p).toString('base64');

async function main() {
  mkdirSync(DIR, { recursive: true });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const PLAYER = b64(join(APP, 'personagem', 'player_s.png')), BENCH = b64(join(APP, 'vila', 'construcoes', 'workbench.png'));
  const sc = (svg, k) => svg.replace('width="64" height="80"', `width="${64 * k}" height="${80 * k}"`);
  for (const o of OPTS) {
    writeFileSync(join(DIR, `opcao_${o.k}.svg`), o.svg);
    const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 64, height: 80 } });
    await page.setContent(`<html><body style="margin:0;background:transparent">${o.svg}</body></html>`);
    await page.screenshot({ path: join(DIR, `opcao_${o.k}.png`), clip: { x: 0, y: 0, width: 64, height: 80 }, omitBackground: true });
    await page.close();
  }
  // cena de escala (2x): jogador (ancora 32,92 em 64x96), bancada (32,48 em 64x64) e quadro (32,64 em 64x80), losango do tile no chao
  const K = 3, gy = 150;
  const diamond = (cx) => `<svg style="position:absolute;left:${(cx - 32) * K}px;top:${(gy - 16) * K}px" width="${64 * K}" height="${32 * K}" viewBox="0 0 64 32"><path d="M32 0L64 16L32 32L0 16Z" fill="${C.mossM}" stroke="${C.ink}" stroke-width="0.5"/></svg>`;
  const at = (src, w, h, ax, ay, cx, wpx) => `<img src="data:image/png;base64,${src}" style="position:absolute;left:${(cx - ax) * K}px;top:${(gy - ay) * K}px;width:${w * K}px;height:${h * K}px;image-rendering:auto">`;
  const scene = (o) => `<div style="position:relative;width:${200 * K}px;height:${(gy + 20) * K}px;background:${C.mossD}">${[40, 100, 160].map(diamond).join('')}` +
    at(BENCH, 64, 64, 32, 48, 40) + at(PLAYER, 64, 96, 32, 92, 100) + `<div style="position:absolute;left:${(160 - 32) * K}px;top:${(gy - 64) * K}px">${sc(o.svg, K)}</div></div>`;
  const css = `body{margin:0;background:#8a8f99;font-family:sans-serif}.sheet{padding:16px;width:${2 * 64 * 5 + 80}px}h2{color:#14121c;margin:0 0 4px}h4{font:bold 13px sans-serif;margin:12px 0 4px;color:#14121c}.sub{font:12px sans-serif;color:#14121c;margin-bottom:8px}
  .row{display:flex;gap:16px;align-items:flex-end}.it{border:2px solid #14121c;background:#6d727d}.cap{font:12px sans-serif;color:#fff;background:#14121c;padding:2px 6px}.bg{background-image:linear-gradient(45deg,#7a7f8a 25%,transparent 25%,transparent 75%,#7a7f8a 75%),linear-gradient(45deg,#7a7f8a 25%,transparent 25%,transparent 75%,#7a7f8a 75%);background-size:20px 20px;background-position:0 0,10px 10px;background-color:#6d727d}
  .pal{display:flex;gap:4px;flex-wrap:wrap;font:10px sans-serif;margin:4px 0}.pal span{padding:2px 6px;border:1px solid #14121c;color:#fff;text-shadow:0 0 2px #000}`;
  const PAL = [['tinta', C.ink], ['ameixa', C.plum], ['musgo esc.', C.mossD], ['pedra', C.stone], ['vinho', C.vine ?? C.wine], ['ouro', C.gold], ['névoa', C.mist], ['madeira L #7a5c40', C.woodL], ['madeira M #5a4632', C.woodM], ['madeira D #3a2c22', C.woodD], ['ferro #4a4e5e', C.iron], ['brasa #d98a3a (luz da lanterna)', C.ember], ['papel = pele+ouro 28% (NOVO)', PAPER]];
  const pal = `<div class="pal">${PAL.map(([n, c]) => `<span style="background:${c}">${n}</span>`).join('')}</div>`;
  const big = OPTS.map((o) => `<div class="it"><div class="cap">Opção ${o.k}: ${o.nome}</div><div class="bg" style="width:${64 * 5}px;height:${80 * 5}px">${sc(o.svg, 5)}</div></div>`).join('');
  const scenes = OPTS.map((o) => `<h4>Opção ${o.k}, escala 3x ao lado da bancada e do jogador (tile 1x1 = losango)</h4>${scene(o)}`).join('');
  const head = `<h2>Quadro de avisos de Cinzalto (Fase 15), 2 opções</h2><div class="sub">64x80 lógicos (PNG 2x = 128x160 em assets/sketches/vila/quadro_avisos/opcao_N.png), âncora (0.5, 0.8) = pé do quadro, ocupa 1x1 tile, vista isométrica 2:1, luz alto-esquerda em 2 tons. Sem texto na arte (os traços nos papéis são só rabiscos). Esboço vetorial reduzido, não é pixel art feita pixel a pixel.</div>${pal}`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 900, height: 900 } });
  await page.setContent(`<html><head><style>${css}</style></head><body><div class="sheet" id="sheet">${head}<div class="row">${big}</div>${scenes}</div></body></html>`);
  await page.locator('#sheet').screenshot({ path: join(OUT, 'quadro_avisos.png') });
  await browser.close();
  console.log('ok', join(OUT, 'quadro_avisos.png'));
}
await main();
