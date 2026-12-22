// Esboco "2D chapado anime" do JOGADOR, rodada 2. Vistas S e E (W = E espelhada com a luz recomputada), 2 formas de cabelo (longo, bob).
// Uso: node tools/sketch_sheet/personagem_flat.mjs [pasta_de_saida]     (SEM navegador e SEM dependencias: rasterizador proprio em flat_lib.mjs)
// Saida padrao: assets/sketches/personagem_flat/<variante>_{s,e,w}.png. So esboco: nada vai para assets/approved nem data/assets.json.
// Quadro 128x192 (o mesmo do jogador atual), pes em x=64, ultima linha opaca ~y=184. Luz unica de cima-esquerda (sombra dura = mascara - mascara deslocada).
import { mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cr, ellipse, rpoly, stroke, clipY, mirrorPts, rng, renderFlat, lintColors, contrast, hex } from './flat_lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
export const PAL = JSON.parse(readFileSync(join(HERE, 'personagem_flat_paletas.json'), 'utf8'));
const LIGHT = [-0.51, -0.86]; // aponta para a fonte de luz (cima-esquerda)

// ------------------------------------------------------------------ contexto
function ctxNew(variant, view) {
  const mir = view === 'w';
  const c = { parts: [], stamps: [], v: variant, mir, view, n: 0, fringe: [], meta: { strands: [] } };
  c.M = (pts) => (mir ? mirrorPts(pts) : pts);          // mapeia pontos de controle (espelha o desenho, a luz fica a mesma)
  c.X = (x) => (mir ? 128 - x : x);
  c.add = (id, shape, fill, o = {}) => { c.parts.push({ id, shape: Array.isArray(shape[0][0]) ? shape : [shape], fill, ...o }); return id; };
  c.stamp = (x, y, k) => c.stamps.push([mir ? 127 - x : x, y, k]);
  return c;
}
const sh = (col, dx = 1.8, dy = 1.3) => ({ col, dx, dy });
const poly = (c, pts, o = {}) => cr(c.M(pts), o);

// ------------------------------------------------------------------ mecha: fita com perfil de largura, ponta afilada ou em lobulos (chama/onda)
// o.pts centro da mecha (curva aberta); o.w [raiz, maximo, fim]; o.tb posicao do bojo; o.lobes n (>=2 ponta em lobulos irregulares); o.flame ondulacao em S
// o.layer 'front' | 'back' | 'white'; o.tipAt inicio da cor da ponta; o.hl realce duro; o.line lados da linha interna
function strand(c, id, o) {
  const P0 = cr(c.M(o.pts), { closed: false, n: 12 }), S = [0];
  for (let i = 1; i < P0.length; i++) S.push(S[i - 1] + Math.hypot(P0[i][0] - P0[i - 1][0], P0[i][1] - P0[i - 1][1]));
  const len = S[S.length - 1];
  const at0 = (t) => {
    const s = t * len;
    if (s >= len) { const a = P0[P0.length - 2], b = P0[P0.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; return { p: [b[0] + tx * (s - len), b[1] + ty * (s - len)], n: [-ty, tx] }; }
    let i = 1; while (i < S.length - 1 && S[i] < s) i++;
    const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), a = P0[i - 1], b = P0[i];
    const p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const j0 = Math.max(0, i - 2), j1 = Math.min(P0.length - 1, i + 1), dx = P0[j1][0] - P0[j0][0], dy = P0[j1][1] - P0[j0][1], l = Math.hypot(dx, dy) || 1;
    return { p, n: [-dy / l, dx / l] };
  };
  const lobes = o.lobes ?? 1, [w0, wm, we] = o.w, tb = o.tb ?? 0.32, flame = (o.flame ?? 1.2) * (c.mir ? -1 : 1);
  const hw = (t) => {
    if (t < tb) { const k = t / tb, e = k * k * (3 - 2 * k); return (w0 + (wm - w0) * e) / 2; }
    const k = (t - tb) / (1 - tb);
    return lobes >= 2 ? (wm + (we - wm) * k) / 2 : (wm * Math.pow(1 - k, 0.85) + 0.45) / 2 * (1 + 0.1 * Math.sin(Math.PI * k));
  };
  const at = (t, u) => { const f = at0(t), fo = flame * Math.sin(2 * Math.PI * 1.25 * Math.min(t, 1.2)) * Math.min(t, 1) ** 2; return [f.p[0] + f.n[0] * (u + fo), f.p[1] + f.n[1] * (u + fo)]; };
  const R = rng(o.seed ?? 7), N = 30, L = [], Rt = [];
  for (let i = 0; i <= N; i++) { const t = i / N; L.push(at(t, hw(t))); Rt.push(at(t, -hw(t))); }
  let outline;
  if (lobes >= 2) {
    const he = hw(1), lw = (2 * he) / lobes, lean = (o.lean ?? 0.3) * (c.mir ? -1 : 1), base = o.lobeLen ?? Math.max(7, Math.min(13, he * 0.8));
    const ctl = [[...at(1, he)]];
    const Ls = Array.from({ length: lobes }, () => base * (0.55 + 0.9 * R()));
    for (let j = 0; j < lobes; j++) {
      const uc = he - (2 * j + 1) * (lw / 2) + lean * lw * 0.5;
      ctl.push([...at(1 + Ls[j] / len, uc), 1]);
      if (j < lobes - 1) ctl.push([...at(1 + (Math.min(Ls[j], Ls[j + 1]) * 0.28) / len, he - (2 * j + 2) * (lw / 2))]);
    }
    ctl.push([...at(1, -he)]);
    const lob = cr(ctl, { closed: false, n: 6 });
    outline = [...L, ...lob.slice(1, -1), ...Rt.reverse()];
  } else {
    outline = [...L, at(1.0 + 0.02, 0), ...Rt.reverse()];
  }
  const U = wm * 0.75, det = [];
  // cor da ponta: lingua(s) de chama irregulares; zona 2 (T2) mais perto da ponta
  if (o.tipAt != null) {
    const zone = (ts, amp, seed) => {
      const Rr = rng(seed), nT = Math.max(3, Math.round(wm / 3.8)), cs = Array.from({ length: nT }, (_, i) => -U * 0.85 + ((i + 0.3 + 0.4 * Rr()) / nT) * U * 1.7), ws = cs.map(() => U * (0.2 + 0.22 * Rr())), hs = cs.map(() => 0.45 + 0.55 * Rr());
      const ptsz = [];
      for (let i = 0; i <= 40; i++) { const u = U - (2 * U * i) / 40; let b = 0; cs.forEach((cc, k) => { b = Math.max(b, hs[k] * Math.max(0, 1 - Math.pow(Math.abs(u - cc) / ws[k], 1.1))); }); ptsz.push(at(ts - amp * b, u)); }
      ptsz.push(at(1.7, -U), at(1.7, U)); return ptsz;
    };
    det.push({ shape: [zone(o.tipAt, o.tipAmp ?? 0.22, (o.seed ?? 7) + 3)], col: 'T1' });
    if (o.tip2 !== false) det.push({ shape: [zone(o.tipAt + 0.09, 0.13, (o.seed ?? 7) + 9)], col: 'T2' });
  }
  // realce duro (>= 2 px) no lado da luz e fio interno
  const mid = at0(0.3), side = Math.sign(mid.n[0] * LIGHT[0] + mid.n[1] * LIGHT[1]) || 1;
  if (o.hl !== false && wm >= 7.5) {
    const a = [], b = [], t0 = 0.08, t1 = o.hlEnd ?? 0.5;
    for (let i = 0; i <= 12; i++) { const t = t0 + ((t1 - t0) * i) / 12, f = Math.pow(Math.sin((Math.PI * i) / 12), 0.55), h = hw(t); a.push(at(t, side * h * (0.62 + 0.17 * f))); b.push(at(t, side * h * (0.62 - 0.17 * f))); }
    det.push({ shape: [[...a, ...b.reverse()]], col: 'HL' });
  }
  if (wm >= 9) {
    const pts = []; for (let i = 0; i <= 10; i++) { const t = 0.14 + 0.5 * (i / 10); pts.push(at(t, -side * hw(t) * 0.35)); }
    det.push({ shape: stroke(pts, 0.9), col: o.layer === 'back' ? 'H3' : 'H2' });
  }
  c.meta.strands.push({ id, w: wm, lobes: lobes >= 2 ? lobes : 1, layer: o.layer ?? 'front', hl: det.some((d) => d.col === 'HL') });
  const back = o.layer === 'back', white = o.layer === 'white';
  c.add(id, outline, white ? 'T2' : back ? 'H2' : 'H1', { shade: sh(white ? 'T1' : back ? 'H3' : 'H2', Math.min(2.4, hw(0.4) * 0.6), Math.min(1.7, hw(0.4) * 0.45)), det, line: { col: 'H3', sides: wm < 6.5 ? 'br' : 'all' }, noLineTo: [] });
  return id;
}

// ------------------------------------------------------------------ cabelo: formas
function hairBackS(c, shape) {
  const dome = shape === 'bob'
    ? [[64, 13.6], [74, 14.6], [82, 21], [85, 31], [84.4, 46], [80, 58], [64, 62], [48, 58], [43.6, 46], [43, 31], [46, 21], [54, 14.6]]
    : [[64, 14.2], [73, 15.2], [80, 21], [82.6, 31], [82, 44], [78, 54], [64, 58], [50, 54], [46, 44], [45.4, 31], [48, 21], [55, 15.2]];
  c.add('hair_back', cr(c.M(dome)), 'H2', { shade: sh('H3', 2.4, 1.6), line: { col: 'H3' } });
  if (shape === 'bob') {
    const Bb = { layer: 'back', hl: false, tb: 0.35 };
    strand(c, 'bk_l1', { ...Bb, pts: [[50, 28], [40, 44], [34.5, 60], [33.5, 74]], w: [12, 21, 19], lobes: 3, lobeLen: 9, flame: 1.4, tipAt: 0.76, seed: 3, lean: -0.4 });
    strand(c, 'bk_r1', { ...Bb, pts: [[78, 28], [88, 44], [94, 60], [95, 72]], w: [12, 20, 18], lobes: 3, lobeLen: 10, flame: -1.2, tipAt: 0.76, seed: 5, lean: 0.4 });
    strand(c, 'bk_l2', { ...Bb, pts: [[54, 34], [46, 52], [43, 66], [44, 80]], w: [9, 14, 12], lobes: 2, lobeLen: 8, flame: 0.8, tipAt: 0.74, seed: 8 });
    strand(c, 'bk_r2', { ...Bb, pts: [[74, 34], [82, 52], [85, 66], [84, 78]], w: [9, 14, 12], lobes: 2, lobeLen: 8, flame: -0.8, tipAt: 0.74, seed: 11 });
    return;
  }
  const B = { layer: 'back', hl: false, tb: 0.34 };
  strand(c, 'bk_l1', { ...B, pts: [[50, 27], [36, 43], [27, 62], [30, 80], [24, 98], [27, 112], [34, 122]], w: [12, 21, 18], lobes: 3, lobeLen: 12, flame: 3.4, tipAt: 0.78, seed: 3, lean: -0.45 });
  strand(c, 'bk_r1', { ...B, pts: [[78, 27], [92, 43], [101, 62], [98, 80], [104, 94], [100, 108], [94, 114]], w: [12, 20, 17], lobes: 3, lobeLen: 13, flame: -3.2, tipAt: 0.78, seed: 5, lean: 0.45 });
  strand(c, 'bk_l2', { ...B, pts: [[53, 32], [44, 54], [37, 76], [36, 98], [41, 112]], w: [10, 16, 13], lobes: 3, lobeLen: 9, flame: 2.8, tipAt: 0.8, seed: 21, lean: -0.3 });
  strand(c, 'bk_r2', { ...B, pts: [[75, 32], [85, 54], [92, 76], [93, 98], [88, 118]], w: [10, 15, 12], lobes: 2, lobeLen: 10, flame: -2.6, tipAt: 0.8, seed: 27, lean: 0.3 });
}

function hairFrontS(c, shape) {
  // mechas laterais (na frente dos ombros)
  if (shape === 'bob') {
    strand(c, 'sd_l1', { pts: [[52, 22], [46, 36], [43, 50], [43.5, 61]], w: [8, 12, 10], lobes: 2, lobeLen: 8, tb: 0.35, flame: 1.0, tipAt: 0.64, seed: 13, lean: -0.3 });
    strand(c, 'sd_r1', { pts: [[76, 22], [82, 36], [85, 50], [84.5, 62]], w: [8, 12, 10], lobes: 2, lobeLen: 7, tb: 0.35, flame: -1.0, tipAt: 0.64, seed: 17, lean: 0.3 });
    strand(c, 'sd_l2', { pts: [[54.5, 26], [51.5, 38], [51, 49]], w: [4, 7, 3], lobes: 1, tb: 0.35, flame: 0.8, seed: 19, tipAt: 0.7, tip2: false });
    strand(c, 'sd_r2', { pts: [[73.5, 26], [76.5, 38], [77, 48]], w: [4, 7, 3], lobes: 1, tb: 0.35, flame: -0.8, seed: 23, tipAt: 0.7, tip2: false });
  } else {
    strand(c, 'sd_l1', { pts: [[52, 22], [46, 38], [42.5, 54], [42, 68], [44, 80]], w: [7, 11, 9], lobes: 2, lobeLen: 9, tb: 0.34, flame: 1.2, tipAt: 0.7, seed: 13, lean: -0.3 });
    strand(c, 'sd_r1', { pts: [[76, 22], [82, 38], [86, 54], [87, 68], [85.5, 80]], w: [7, 11, 9], lobes: 2, lobeLen: 8, tb: 0.34, flame: -1.2, tipAt: 0.7, seed: 17, lean: 0.3 });
    strand(c, 'sd_l2', { pts: [[54.5, 26], [51, 42], [49.5, 58], [50.5, 70]], w: [4.5, 7, 3], lobes: 1, tb: 0.35, flame: 1.1, seed: 19, tipAt: 0.7, tip2: false });
    strand(c, 'sd_r2', { pts: [[73.5, 26], [77, 42], [79, 56], [78, 69]], w: [4.5, 7, 3], lobes: 1, tb: 0.35, flame: -1.1, seed: 23, tipAt: 0.7, tip2: false });
  }
}

function fringeS(c, shape) {
  const dome = [[64, 14.2], [72.4, 15], [78, 19.6], [79.6, 26.4], [77, 24.6, 1], [70.5, 21.4], [64, 20.4], [57.5, 21.4], [51, 24.6, 1], [48.4, 26.4], [50, 19.6], [55.6, 15]];
  c.add('fr_dome', cr(c.M(dome)), 'H1', { shade: sh('H2', 2.4, 1.6), line: { col: 'H3' },
    det: [{ shape: [cr(c.M([[54.4, 21], [59, 16.8], [66, 16.2], [72, 17.6], [66, 18.6], [59.6, 19.4], [55.4, 22.6]]))], col: 'HL' }, { shape: [cr(c.M([[73.5, 19], [76, 21.6], [75.4, 22.6], [73.2, 20.8]]))], col: 'HL' }] });
  c.fringe.push('fr_dome');
  const F = (id, o) => { strand(c, id, { lobes: 1, tb: 0.3, hl: o.w[1] >= 8, ...o }); c.fringe.push(id); };
  if (shape === 'bob') { // franja repartida de lado, mechas largas para a direita
    F('fr_1', { pts: [[60, 16], [53, 19.5], [49.5, 27], [49, 38]], w: [6, 10, 3], flame: 0.8, tipAt: 0.7, tip2: false, seed: 31 });
    F('fr_2', { pts: [[61, 16], [56, 20.5], [54.5, 26], [55.5, 31.5]], w: [5, 8.5, 2], flame: 0.7, tipAt: 0.72, tip2: false, seed: 33 });
    F('fr_3', { pts: [[62, 16], [60, 21], [59.5, 26], [61, 30]], w: [4, 6, 2], flame: 0.4, tipAt: 0.75, tip2: false, seed: 35 });
    F('fr_4', { pts: [[62.5, 16], [66, 20], [70, 24], [73.5, 26.6]], w: [5, 8, 2], flame: -0.5, tipAt: 0.7, tip2: false, seed: 37 });
    F('fr_5', { pts: [[63.4, 15.8], [70, 17.4], [75, 22], [78, 30], [78.6, 40]], w: [6, 11, 3], flame: -1.0, tipAt: 0.7, tip2: false, seed: 39 });
    F('fr_w', { pts: [[64.5, 15.6], [65, 20.5], [64.2, 25.4], [65.4, 28.6]], w: [3.5, 4.4, 1.4], flame: 0.5, layer: 'white', hl: false, seed: 41 });
  } else {
    F('fr_1', { pts: [[62, 16], [55, 19.5], [51, 27], [50.5, 39]], w: [6, 10, 3], flame: 0.9, tipAt: 0.68, tip2: false, seed: 31 });
    F('fr_2', { pts: [[62.6, 16], [57.5, 21], [55.6, 25.6], [56.4, 29.2]], w: [4.4, 8, 2], flame: 0.6, tipAt: 0.7, tip2: false, seed: 33 });
    F('fr_w', { pts: [[63.4, 15.8], [62.6, 20.6], [62.4, 25], [63.4, 28.6]], w: [3.2, 4.6, 1.4], flame: 0.4, layer: 'white', hl: false, seed: 41 });
    F('fr_3', { pts: [[65.2, 16], [66.4, 20.6], [67, 25], [68.8, 28]], w: [4, 6.4, 2], flame: -0.4, tipAt: 0.72, tip2: false, seed: 35 });
    F('fr_4', { pts: [[66, 16], [71, 19.4], [73.6, 24.5], [74.6, 30.4]], w: [4.6, 8, 2], flame: -0.8, tipAt: 0.7, tip2: false, seed: 37 });
    F('fr_5', { pts: [[66.6, 15.6], [73, 17.8], [77.4, 23.5], [78.8, 32], [78.4, 40.5]], w: [6, 10, 3], flame: -1.0, tipAt: 0.68, tip2: false, seed: 39 });
  }
  // arrepio (ahoge) e grampo
  c.add('ahoge', cr(c.M([[65.4, 16.4], [64.6, 13.6], [66.6, 11.2], [70, 11.4, 1], [67.8, 13.6], [68.2, 16.6]])), 'H1', { shade: sh('H2', 1, 1), line: { col: 'H3', sides: 'br' } });
  c.add('clip', rpoly(c.M([[72.4, 26], [74.4, 26], [74.4, 28.2], [76.6, 28.2], [76.6, 30.2], [74.4, 30.2], [74.4, 32.4], [72.4, 32.4], [72.4, 30.2], [70.2, 30.2], [70.2, 28.2], [72.4, 28.2]]), 0.3, 2), 'gold', {});
}

// ------------------------------------------------------------------ rosto (S)
function bowPixel(c, x, y, k) { c.stamp(x, y, k); }
function mouthStamps(c, kind, x0, y, mirrorable = true) {
  // x0 = coluna esquerda; centro de simetria x=64 (colunas 62..65 para 4 px)
  const P = {
    smile: [[0, 0, 'ink'], [1, 1, 'ink'], [2, 1, 'ink'], [3, 0, 'ink']],
    flat: [[0, 1, 'ink'], [1, 1, 'ink'], [2, 1, 'ink'], [3, 1, 'ink']],
    frown: [[0, 1, 'ink'], [1, 0, 'ink'], [2, 0, 'ink'], [3, 1, 'ink']],
    open: [[1, 0, 'ink'], [2, 0, 'ink'], [0, 1, 'ink'], [3, 1, 'ink'], [1, 1, 'SB'], [2, 1, 'SB'], [1, 2, 'ink'], [2, 2, 'ink']],
    open_smile: [[0, 0, 'ink'], [1, 0, 'ink'], [2, 0, 'ink'], [3, 0, 'ink'], [1, 1, 'ink'], [2, 1, 'ink'], [1, 2, 'SB'], [2, 2, 'SB']],
  }[kind];
  for (const [dx, dy, k] of P) c.stamp(x0 + dx, y + dy, k);
}
function eyePart(c, id, cx, cy, s, ex, pupil, faceId, opts = {}) {
  const rx = (opts.rx ?? 4.3) * (ex.big ? 1.12 : 1), ry = (opts.ry ?? 4.9) * (ex.big ? 1.12 : 1);
  const [gx, gy] = ex.gaze, lid = ex.lid;
  const gxs = c.mir ? -gx : gx; // olhar para a mesma direcao fisica do desenho (espelha com a vista)
  const icx = cx + gxs, icy = cy + 0.6 + gy;
  const lashPts = (extra = 0) => [[cx - s * rx * 1.02, cy + 0.2 + lid * 0.4], [cx - s * rx * 0.6, cy - ry * 0.78 + lid * 0.7], [cx, cy - ry - 0.3 + lid], [cx + s * rx * 0.62, cy - ry * 0.8 + lid * 0.8], [cx + s * rx * 1.05, cy - 0.7 + lid * 0.5], [cx + s * (rx * 1.05 + 1.8 + extra), cy - 2.4 + lid * 0.4]];
  if (ex.eye === 'happy') {
    const arc = cr([[cx - s * rx * 1.05, cy + 1.4], [cx - s * rx * 0.5, cy - 1.2], [cx, cy - 2.4], [cx + s * rx * 0.55, cy - 1.0], [cx + s * rx * 1.1, cy + 1.6]], { closed: false, n: 8 });
    c.add(id + '_arc', stroke(arc, (t) => 1.5 - 0.4 * Math.abs(t - 0.5), true), 'ink', {});
    return;
  }
  const scl = ellipse(cx, cy, rx, ry, 0, 32);
  const dets = [];
  dets.push({ shape: [ellipse(icx, icy, 3.35, 4.3, 0, 28)], col: 'ED' });
  dets.push({ shape: [ellipse(icx, icy + 1.0, 3.2, 3.3, 0, 28)], col: 'EI' });
  dets.push({ shape: [ellipse(icx, icy + 3.0, 2.3, 1.3, 0, 24)], col: 'EL' });
  let pr;
  if (pupil === 'cross') { const px = Math.floor(icx), py = Math.floor(icy + 0.8); dets.push({ shape: [ellipse(px + 0.5, py + 0.5, 2.3, 2.3, 0, 20)], col: 'ink' }); pr = { px, py }; }
  else dets.push({ shape: [ellipse(icx, icy + 0.7, 1.4, 2.2, 0, 20)], col: 'ink' });
  if (lid > 0) dets.push({ shape: [[[cx - rx - 2, cy - ry - 2], [cx + rx + 2, cy - ry - 2], [cx + rx + 2, cy - ry + lid + 0.3 * s], [cx, cy - ry + lid + 0.6], [cx - rx - 2, cy - ry + lid - 0.3 * s]]], col: 'S2' });
  c.add(id, scl, 'EW', { det: dets });
  c.add(id + '_lash', stroke(cr(lashPts(), { closed: false, n: 6 }), (t) => (t < 0.85 ? 1.5 - 0.3 * Math.abs(t - 0.4) : 1.1), true), 'ink', {});
  c.add(id + '_low', stroke(cr([[cx - s * rx * 0.2, cy + ry - 0.2], [cx + s * rx * 0.55, cy + ry - 0.35], [cx + s * rx * 1.0, cy + ry - 1.3]], { closed: false, n: 5 }), 0.8, true), 'ink', {});
  // brilhos em grade de pixel (coordenadas fisicas finais; luz sempre de cima-esquerda): 2x2 e 1x1
  const put = (x, y, k = 'EW') => c.stamps.push([x, y, k]);
  const g2x = Math.round(icx - 3.0), g2y = Math.round(icy - 3.6);
  put(g2x, g2y); put(g2x + 1, g2y); put(g2x, g2y + 1); put(g2x + 1, g2y + 1);
  put(Math.round(icx + 1.8), Math.round(icy + 2.6));
  if (pr) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(pr.px + dx, pr.py + dy);
}
function brow(c, id, cx, cy, s, bo) { // sobrancelha em tinta fixa; bo = [deslocamento y, inclinacao (positivo = canto interno desce)]
  const [dy, tilt] = bo, y = cy - 8.6 + dy;
  const pts = [[cx - s * 3.8, y + tilt * 0.9 * s * -1], [cx, y - 0.9 + (tilt > 0 ? 0.3 : 0)], [cx + s * 3.6, y + 0.6 + tilt * 0.9 * s]];
  c.add(id, stroke(cr(pts, { closed: false, n: 6 }), (t) => 1.4 - 0.5 * t, true), 'ink', {});
}
function faceS(c) {
  const v = c.v, ex = PAL.expr[v.expr];
  const faceD = [[64, 20.5], [70.6, 21.4], [75, 25.2], [76.4, 31], [75.8, 37.4], [73, 42.8], [68.6, 47.4], [64, 49.2], [59.4, 47.4], [55, 42.8], [52.2, 37.4], [51.6, 31], [53, 25.2], [57.4, 21.4]];
  const dets = [];
  if (ex.blush) dets.push({ shape: [ellipse(55.8, 41.2, 2.6, 1.2), ellipse(72.2, 41.2, 2.6, 1.2)], col: 'SB' });
  c.add('neck', rpoly(c.M([[60.4, 44], [67.6, 44], [67.8, 51], [60.2, 51]]), 1, 3), 'S1', { shade: sh('S2', 0, 0), cast: [{ from: 'face', dx: 0, dy: 3.4, col: 'S2' }], line: { col: 'ink', sides: 'br' } });
  c.add('face', cr(c.M(faceD)), 'S1', { shade: sh('S2', 2.0, 1.2), cast: c.fringe.map((f) => ({ from: f, dx: 0.5, dy: 2.4, col: 'S2' })), det: dets, line: { col: 'ink' } });
  const eyes = (c.view === 's') ? [[57.6, 35.8, -1], [70.4, 35.8, 1]] : [];
  eyes.forEach(([cx, cy, s], i) => eyePart(c, 'eye' + i, c.X(cx), cy, c.mir ? -s : s, ex, v.pupil, 'face'));
  if (ex.eye !== 'happy' || true) { /* sobrancelhas */ }
  c.add('brow0', stroke(cr([[54.2, 27.4 + ex.brow[0][0] - ex.brow[0][1] * 0.8], [57.4, 26.4 + ex.brow[0][0]], [61.2, 27.2 + ex.brow[0][0] + ex.brow[0][1] * 1.2]], { closed: false, n: 6 }), (t) => 1.4 - 0.5 * t, true), 'ink', {});
  c.add('brow1', stroke(cr([[73.8, 27.4 + ex.brow[1][0] + ex.brow[1][1] * 0.8], [70.6, 26.4 + ex.brow[1][0]], [66.8, 27.2 + ex.brow[1][0] - ex.brow[1][1] * 1.2]], { closed: false, n: 6 }), (t) => 1.4 - 0.5 * t, true), 'ink', {});
  // nariz (2 px, simetrico), boca (4 px simetrica)
  c.stamp(63, 40, 'S2'); c.stamp(64, 40, 'S2');
  mouthStamps(c, ex.mouth, 62, 44);
}

// ------------------------------------------------------------------ corpo (S)
function scallop(x0, x1, y, n, depth, down = true) { const pts = []; for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; for (let s = 0; s <= 6; s++) { const t = s / 6; pts.push([a + (b - a) * t, y + (down ? 1 : -1) * Math.sin(Math.PI * t) * depth]); } } return pts; }
function bodyS(c) {
  const v = c.v;
  // ---- pernas: contraposto (peso na perna esquerda; direita relaxada, joelho para dentro, pe mais a frente)
  const legL = [[54.6, 106], [64.4, 106], [64, 122], [63.4, 136], [62.9, 146.4], [62, 152], [61.9, 160], [60.8, 168], [60.2, 175], [55.4, 175], [55.2, 168], [54.4, 160], [54.4, 152], [53.8, 146.4], [53.8, 136], [54, 122]];
  const legR = [[64.6, 106], [74.4, 106], [74.6, 122], [74.4, 136], [73.9, 146], [72.6, 152], [72.6, 160], [72.5, 168], [72.8, 175.4], [67.8, 175.4], [67.6, 168], [66, 160], [65.4, 152], [64.4, 146], [64.2, 136], [64.4, 122]];
  const lace = (x0, x1, y) => [...scallop(x0, x1, y, 4, 1.6), [x1, y - 3], [x0, y - 3]];
  for (const [nm, leg] of [['L', legL], ['R', legR]]) {
    const xs = leg.map((p) => p[0]), a = Math.min(...xs) - 1, b = Math.max(...xs) + 1;
    const lp = cr(leg), skin = clipY(lp, 120.6, false), stk = clipY(lp, 120.6, true);
    c.add('legs_' + nm, skin, 'S1', { shade: sh('S2', 1.8, 0), cast: [], line: null });
    c.add('stock_' + nm, stk, 'stock', { shade: sh('skirtD', 2.0, 0.6), det: [{ shape: [lace(a, b, 121.4)], col: 'lace' }, { shape: [[[a, 125.6], [b, 125.6], [b, 126.6], [a, 126.6]], [[a, 168], [b, 168], [b, 170], [a, 170]]], col: 'skirtD' }, { shape: [ellipse(nm === 'L' ? 58.8 : 69.2, 147, 2.6, 2.2)], col: 'laceD' }, { shape: [ellipse(nm === 'L' ? 59.6 : 70, 147.6, 2.6, 2.2)], col: 'stock' }], line: null });
  }
  // ---- sapatos Mary Jane
  const shoe = (id, pts, ox, y0) => c.add(id, cr(pts), 'dressD', { shade: sh('ink', 1.6, 1.0), det: [{ shape: stroke([[ox - 3.4, y0 + 3.4], [ox, y0 + 4.6], [ox + 3.4, y0 + 3.4]], 1.2), col: 'gold' }, { shape: [ellipse(ox, y0 + 4.5, 1.1, 1.1)], col: 'gold' }, { shape: [ellipse(ox - 1.8, y0 + 6.3, 2.4, 0.9, -0.2)], col: 'skirt' }], line: { col: 'ink', sides: 'all' } });
  shoe('shoe_L', [[53.8, 172], [60, 172], [60.6, 175.4], [62.2, 178], [62, 181.2], [56.6, 182], [51.6, 181.4], [50.8, 178.6], [52, 175.6]], 56.4, 172);
  shoe('shoe_R', [[66.4, 172.6], [72.6, 172.6], [73.2, 176], [75, 178.6], [75.2, 182], [69.8, 183.2], [64.8, 182.4], [64.6, 178.6], [65.2, 175.6]], 69.4, 173);
  // ---- saia: anagua (babado claro), saia em sino com dobras, camada de babado, avental
  const hemL = 108, hemR = 109.2, sk = 31;
  const pet = [[55, 92], [64, 91.4], [73, 92], [82, 99], [92, 108], [98, 114.4], ...scallop(98, 30, 114.4, 11, 2.4), [30, 114.4], [36, 108], [46, 99]];
  c.add('petti', c.M(pet), 'lace', { shade: sh('laceD', 2.2, 1.6), line: { col: 'laceD' } });
  const skirtP = [[57.4, 77], [70.6, 77], [77, 86], [85, 97], [90.6, hemR], [64, hemR + 2.4], [37.4, hemL], [43, 97], [51, 86]];
  const fold = (x0, x1, xt) => [[xt, 78], [x0, hemL + 3], [x1, hemL + 3]];
  c.add('skirt', cr(c.M(skirtP), { n: 5 }), 'dress', { shade: sh('dressD', 2.6, 1.4), det: [{ shape: [fold(42, 50, 59), fold(54, 61, 62.4), fold(67, 74, 66.4), fold(78, 86, 70)].map((p) => c.M(p)), col: 'dressD' }], line: { col: 'dressD' } });
  const tier = [[39.6, 100.4], [64, 97.8], [88.4, 100.4], [91.4, hemR + 1.6], ...scallop(91.4, 36.6, hemL + 4.4, 10, 2.6), [36.6, hemL + 1.6]];
  c.add('tier', cr(c.M(tier), { n: 3 }), 'skirt', { shade: sh('skirtD', 2.2, 1.3), det: [{ shape: Array.from({ length: 9 }, (_, i) => c.M([[42.4 + i * 5.4, 101.4], [43.6 + i * 5.4, 101.4], [43.8 + i * 5.4, hemL + 4.6], [42.6 + i * 5.4, hemL + 4.6]])), col: 'skirtD' }], line: { col: 'skirtD' } });
  c.add('apron', c.M([[59.6, 77], [68.4, 77], [73.4, 100.4], [54.6, 100.4]]), 'dressD', { shade: sh('ink', 1.6, 1.0), det: [{ shape: [c.M([[63, 88], [65, 88], [65, 90.4], [67.4, 90.4], [67.4, 92.4], [65, 92.4], [65, 96.6], [63, 96.6], [63, 92.4], [60.6, 92.4], [60.6, 90.4], [63, 90.4]])], col: 'gold' }], line: { col: 'ink' } });
  // ---- tronco: blusa, espartilho, botoes, pesponto em tracos de 2 px
  const sy = [0.9, -0.4]; // ombros inclinados (contraposto)
  const torso = [[53.4, 50.4 + sy[0]], [58.4, 48.2], [64, 49.6], [69.6, 48.2], [74.6, 50.4 + sy[1]], [75.6, 57], [73.6, 65], [70.8, 73], [71, 80.6], [57, 80.6], [57.2, 73], [54.6, 65], [52.4, 57.8]];
  c.add('torso', rpoly(c.M(torso), 1.4, 3), 'laceD', { shade: sh('skirt', 2.2, 0.8), line: { col: 'ink', sides: 'br' } });
  c.add('bodice', rpoly(c.M([[56.4, 69.6], [71.6, 69.6], [72.2, 81.6], [55.8, 81.6]]), 0.8, 2), 'dress', { shade: sh('dressD', 1.6, 0.8), det: [{ shape: [stroke(c.M([[60, 71.5], [68, 79.6]]), 0.9), stroke(c.M([[68, 71.5], [60, 79.6]]), 0.9)].flat(), col: 'laceD' }, { shape: [[[55, 69], [73, 69], [73, 70.6], [55, 70.6]]].map((p) => c.M(p)), col: 'gold' }], line: { col: 'dressD' } });
  c.add('buttons', [[60.2, 62.4], [67.8, 62.4], [60.4, 66.4], [67.6, 66.4]].flatMap(([x, y]) => [ellipse(c.X(x), y, 1.3, 1.3, 0, 10)]), 'gold', {});
  // ---- gola e laco
  c.add('collar', cr(c.M([[54.4, 50.4], [59.6, 47.2], [64, 52], [68.4, 47.2], [73.6, 50.4], [71.6, 58.4], [64, 66], [56.4, 58.4]]), { n: 4 }), 'dress', { shade: sh('dressD', 1.4, 0.8), det: [{ shape: [stroke(c.M([[56.4, 53], [64, 62.6], [71.6, 53]]), 1.0)].flat(), col: 'lace' }], line: { col: 'dressD' } });
  const bowS = { shade: sh('ribD', 1.3, 0.9), line: { col: 'ribD' } };
  c.add('bow_l', cr(c.M([[64, 54.6], [59.2, 49.6], [54.8, 51.4], [54.2, 55.6], [58.4, 58], [62.8, 56.8]]), { n: 5 }), 'rib', bowS);
  c.add('bow_r', cr(c.M([[64, 54.6], [68.8, 49.6], [73.2, 51.4], [73.8, 55.6], [69.6, 58], [65.2, 56.8]]), { n: 5 }), 'rib', bowS);
  c.add('bow_t1', cr(c.M([[62.6, 56], [60.2, 64.4], [63, 62.6], [64.4, 57.4, 1]]), { n: 5 }), 'rib', bowS);
  c.add('bow_t2', cr(c.M([[65.4, 56], [68, 65.4], [64.8, 63], [63.6, 57.4, 1]]), { n: 5 }), 'rib', bowS);
  c.add('bow_k', rpoly(c.M([[62.2, 52.6], [65.8, 52.6], [66, 56.4], [62, 56.4]]), 1.2, 3), 'rib', { shade: sh('ribD', 0.9, 0.9), line: { col: 'ribD' } });
  // ---- bracos: esquerdo pendurado, direito com a mao na cintura; maos com dedos separados e polegar
  const cuff = (x0, x1, y, n) => [[x0, y], [x1, y + 0.6], ...scallop(x1, x0, y + 3.8, n, 1.6)];
  c.add('slv_L', cr(c.M([[52.6, 51.5], [48.6, 52], [45.8, 56.6], [44.4, 64], [43.8, 72], [44.4, 80], [45.8, 86], [53.2, 86.4], [52.4, 78], [51.6, 70], [52.2, 62], [53.4, 56.4]]), { n: 5 }), 'dress', { shade: sh('dressD', 1.8, 0.4), line: { col: 'dressD' } });
  c.add('hand_L', cr(c.M([[45.4, 88.4], [52.6, 88.6], [53.6, 93.4], [52.8, 98], [51.8, 101.8, 1], [50.4, 98.4], [49.8, 102.4, 1], [48.6, 98.6], [47.4, 101.8, 1], [46.4, 98], [45.2, 94]]), { n: 4 }), 'S1', { shade: sh('S2', 1.2, 0.5), line: { col: 'ink', sides: 'all' } });
  c.add('thumb_L', cr(c.M([[52.4, 90], [55.2, 92.6], [55.6, 96], [54, 97], [52.6, 94.4]]), { n: 4 }), 'S1', { shade: sh('S2', 0.8, 0.4), line: { col: 'ink', sides: 'all' } });
  c.add('cuff_L', c.M(cuff(44, 54.2, 84, 3)), 'lace', { shade: sh('laceD', 1.4, 0.8), line: { col: 'laceD' } });
  c.add('slv_R', cr(c.M([[75.4, 51.2], [79.8, 52], [83.6, 56.8], [87, 63.6], [89.4, 70], [88.6, 74], [85, 77.8], [80.4, 81.4], [77.4, 83.2], [73.8, 80], [78.4, 76.2], [81.4, 72.4], [81.6, 67.6], [79.4, 61.8], [76.6, 57], [74.6, 55.4]]), { n: 5 }), 'dress', { shade: sh('dressD', 1.6, 1.0), line: { col: 'dressD' } });
  c.add('hand_R', cr(c.M([[68.4, 79.4], [73.6, 78.4], [75.4, 82.4], [74.8, 87.4, 1], [73.4, 85], [72.4, 88, 1], [71.2, 85.2], [70, 87.8, 1], [69, 84.4], [67.8, 82]]), { n: 4 }), 'S1', { shade: sh('S2', 1.1, 0.7), line: { col: 'ink', sides: 'all' } });
  c.add('cuff_R', c.M([[75.4, 77.2], [80.2, 78.8], [80.8, 82.2], [77.8, 84], [74.4, 81]]), 'lace', { shade: sh('laceD', 1.2, 0.8), line: { col: 'laceD' } });
}

// ------------------------------------------------------------------ montagem S
function buildS(variant) {
  const c = ctxNew(variant, 's');
  hairBackS(c, variant.shape);
  bodyS(c);
  faceS(c);
  hairFrontS(c, variant.shape);
  fringeS(c, variant.shape);
  const face = c.parts.find((p) => p.id === 'face'); face.cast = c.fringe.map((f) => ({ from: f, dx: 0.5, dy: 2.4, col: 'S2' }));
  const br = c.parts.filter((p) => p.id.startsWith('brow')); c.parts = c.parts.filter((p) => !p.id.startsWith('brow')); c.parts.push(...br);
  return c;
}

import { buildE } from './personagem_flat_e.mjs';
export function buildVariant(variant, view) { return view === 's' ? buildS(variant) : buildE(variant, view, { strand, ctxNew, hairBackS, scallop, eyePart, mouthStamps, PAL, sh, LIGHT }); }

export function palFor(v) {
  const o = PAL.outfit, h = PAL.hair[v.hair], s = PAL.skin[v.skin], e = PAL.eyes[v.eyes];
  return { ink: o.ink, H1: h.H1, H2: h.H2, H3: h.H3, HL: h.HL, T1: h.T1, T2: h.T2, S1: s.S1, S2: s.S2, SB: s.SB, EW: '#ffffff', EI: e.EI, ED: e.ED, EL: e.EL,
    dress: o.dress, dressD: o.dressD, skirt: o.skirt, skirtD: o.skirtD, lace: o.lace, laceD: o.laceD, rib: o.rib, ribD: o.ribD, gold: o.gold, stock: o.stock };
}

const mapPts = (sp, dy) => (typeof sp[0] === 'number' ? [sp[0], sp[1] + dy, ...(sp.length > 2 ? [sp[2]] : [])] : sp.map((q) => mapPts(q, dy)));
export function renderVariant(v, view) {
  const c = buildVariant(v, view), pal = palFor(v);
  const DY = PAL.layout.dy; // sobe o quadro todo: contorno inferior (2-4 px) faz a ultima linha opaca cair em y=184
  const SQ = PAL.layout.legSqueeze, warp = (q) => [q[0], q[1] + DY - (q[1] < 138 ? 0 : SQ * Math.min(1, (q[1] - 138) / 37)), ...(q.length > 2 ? [q[2]] : [])];
  const mapW = (sp) => (typeof sp[0] === 'number' ? warp(sp) : sp.map(mapW));
  for (const p of c.parts) { const leg = /^(legs_|stock_|shoe_)/.test(p.id); const f = leg ? mapW : (sp) => mapPts(sp, DY); p.shape = f(p.shape); for (const d of p.det ?? []) d.shape = f(d.shape); }
  c.stamps = c.stamps.map(([x, y, k]) => [x, y + DY, k]);
  const seed = view === 's' ? 1 : 2;
  const out = renderFlat(c.parts, pal, { stamps: c.stamps, seed, shadow: { cx: 64, cy: 183.2 + DY + 1, rx: 23, ry: 4.4, alpha: 96 }, outline: { wMin: 2.0, wMax: 4.0 } });
  out.meta = c.meta;
  return out;
}

// ------------------------------------------------------------------ saida + lint que FALHA o gerador
export function lintVariant(v, out, view) {
  const errs = [], pal = palFor(v);
  const L = lintColors(out.px, 24);
  if (!L.ok) errs.push(`${v.id}_${view}: ${L.colors} cores > 24`);
  const used = new Set(); for (let i = 0; i < out.px.length; i += 4) if (out.px[i + 3]) used.add([out.px[i], out.px[i + 1], out.px[i + 2]].join(','));
  const palSet = new Set(Object.values(pal).map((h) => hex(h).join(',')));
  for (const u of used) if (!palSet.has(u)) errs.push(`${v.id}_${view}: cor fora da paleta ${u}`);
  const ink = hex(pal.ink);
  for (let i = 0; i < out.px.length; i += 4) { const a = out.px[i + 3]; if (a > 0 && a < 255 && (out.px[i] !== ink[0] || out.px[i + 1] !== ink[1] || out.px[i + 2] !== ink[2])) { errs.push(`${v.id}_${view}: pixel semitransparente que nao e tinta`); break; } }
  const r12 = contrast(pal.H1, pal.H2), r23 = contrast(pal.H2, pal.H3);
  if (r12 < 1.6) errs.push(`${v.id}: H1/H2 ${r12.toFixed(2)} < 1,6`);
  if (r23 < 1.5) errs.push(`${v.id}: H2/H3 ${r23.toFixed(2)} < 1,5`);
  for (const k of ['H1', 'H2', 'H3', 'HL', 'T1', 'T2', 'S1', 'S2', 'SB', 'EW', 'EI', 'ED', 'EL', 'dress', 'dressD', 'skirt', 'skirtD', 'lace', 'laceD', 'rib', 'ribD', 'gold', 'stock']) if (contrast(pal[k], pal.ink) < 1.35) errs.push(`${v.id}: ${k} nao e mais claro que a tinta (contraste ${contrast(pal[k], pal.ink).toFixed(2)})`);
  for (const t of ['#37302f', '#39322f']) for (const k of ['H1', 'H2']) if (contrast(pal[k], t) < 3) errs.push(`${v.id}: ${k} x tile ${t} = ${contrast(pal[k], t).toFixed(2)} < 3`);
  return errs;
}

export async function renderAll(outDir, { log = true, views = ['s', 'e', 'w'] } = {}) {
  mkdirSync(outDir, { recursive: true });
  const errs = [], res = {};
  for (const v of PAL.variants) for (const view of views) {
    const out = renderVariant(v, view);
    errs.push(...lintVariant(v, out, view));
    res[`${v.id}_${view}`] = out;
    writeFileSync(join(outDir, `${v.id}_${view}.png`), out.png);
    if (log) console.log('ok', v.id, view);
  }
  if (errs.length) { console.error('LINT FALHOU:\n' + errs.join('\n')); process.exitCode = 1; }
  return res;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ? resolve(process.argv[2]) : join(ROOT, 'assets', 'sketches', 'personagem_flat');
  await renderAll(dir);
}
