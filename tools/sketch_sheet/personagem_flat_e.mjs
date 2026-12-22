// Vista E (e W = E espelhada em torno de x=64 com a luz recomputada: o desenho e espelhado ANTES do sombreamento) do esboco personagem_flat.
// Recebe os auxiliares de personagem_flat.mjs (evita import circular). Coordenadas em px do quadro 128x192, personagem olhando para +x.
import { cr, ellipse, rpoly, stroke, clipY } from './flat_lib.mjs';

const T = (pts, dx, dy = 0) => pts.map(([x, y, k]) => (k === undefined ? [x + dx, y + dy] : [x + dx, y + dy, k]));

export function buildE(v, view, H) {
  const { strand, ctxNew, scallop, eyePart, mouthStamps, PAL, sh } = H;
  const c = ctxNew(v, view), M = (p) => c.M(p), ex = PAL.expr[v.expr], shape = v.shape;
  // ------------------------------------------------ cabelo de tras
  const dome = shape === 'bob'
    ? [[58, 13.6], [68, 14.2], [76, 19], [79, 28], [76, 38], [70, 50], [60, 60], [48, 58], [42, 46], [42, 30], [47, 19]]
    : [[58, 14], [67, 14.6], [74, 19], [77, 27], [74, 36], [68, 46], [60, 54], [50, 52], [44, 42], [44, 28], [48, 19]];
  c.add('hair_back', cr(M(dome)), 'H2', { shade: sh('H3', 2.4, 1.6), line: { col: 'H3' } });
  if (shape === 'bob') {
    strand(c, 'bk1', { pts: [[56, 26], [46, 40], [40, 54], [38.5, 70]], w: [12, 23, 21], lobes: 3, lobeLen: 10, tb: 0.35, flame: 1.4, layer: 'back', tipAt: 0.62, seed: 3, lean: -0.4, hl: false });
    strand(c, 'bk2', { pts: [[60, 34], [52, 50], [49, 64], [50, 76]], w: [10, 16, 14], lobes: 2, lobeLen: 8, tb: 0.35, layer: 'back', tipAt: 0.66, seed: 8, hl: false });
  } else {
    strand(c, 'bk1', { pts: [[56, 25], [45, 40], [35, 62], [30, 90], [33, 114]], w: [14, 26, 23], lobes: 4, lobeLen: 12, tb: 0.34, flame: 2.0, layer: 'back', tipAt: 0.74, seed: 3, lean: -0.45, hl: false });
    strand(c, 'bk2', { pts: [[60, 32], [52, 54], [47, 80], [49, 104], [54, 120]], w: [11, 18, 15], lobes: 3, lobeLen: 11, tb: 0.34, flame: 1.5, layer: 'back', tipAt: 0.76, seed: 21, lean: -0.3, hl: false });
  }
  // ------------------------------------------------ pernas (perna de tras = mais a frente; contraposto: joelho da frente dobrado)
  const near = [[53, 106], [63, 106], [63.4, 122], [63, 136], [62.6, 146], [61.4, 153], [60.6, 162], [59.8, 170], [59.4, 175], [53.6, 175], [53.6, 168], [52.2, 160], [51.6, 152], [52.4, 146], [52.4, 136], [52.4, 122]];
  const lace = (x0, x1, y) => [...scallop(x0, x1, y, 4, 1.6), [x1, y - 3], [x0, y - 3]];
  const leg = (nm, pts, kx, ky) => {
    const xs = pts.map((p) => p[0]), a = Math.min(...xs) - 1, b = Math.max(...xs) + 1, lp = cr(M(pts));
    c.add('legs_' + nm, clipY(lp, 120.6, false), 'S1', { shade: sh('S2', 1.8, 0), line: null });
    c.add('stock_' + nm, clipY(lp, 120.6, true), 'stock', { shade: sh('skirtD', 2.0, 0.6), det: [{ shape: [M(lace(a, b, 121.4))], col: 'lace' }, { shape: [M([[a, 125.6], [b, 125.6], [b, 126.6], [a, 126.6]]), M([[a, 168], [b, 168], [b, 170], [a, 170]])], col: 'skirtD' }, { shape: [ellipse(c.X(kx), ky, 2.6, 2.2)], col: 'laceD' }, { shape: [ellipse(c.X(kx + 0.8), ky + 0.6, 2.6, 2.2)], col: 'stock' }], line: null });
  };
  leg('far', T(near, 6, 0.3), 63.6, 147); leg('near', near, 57.2, 147);
  const shoeP = T([[52.6, 172.4], [58.6, 172.2], [60, 175.4], [65, 177.4], [70, 178.4], [71, 181.2], [68, 182.4], [58, 182.6], [52.4, 181.8], [51.6, 177.6]], 0.2, 0);
  const shoe = (id, pts, ox, y0) => c.add(id, cr(M(pts)), 'dressD', { shade: sh('ink', 1.6, 1.0), det: [{ shape: [stroke(M([[ox - 2.4, y0 + 3], [ox + 1, y0 + 4.4], [ox + 3.4, y0 + 3.6]]), 1.2)].flat(), col: 'gold' }, { shape: [ellipse(c.X(ox + 1), y0 + 4.2, 1.1, 1.1)], col: 'gold' }, { shape: [ellipse(c.X(ox + 5), y0 + 6, 3.2, 0.9, 0.1)], col: 'skirt' }], line: { col: 'ink', sides: 'all' } });
  shoe('shoe_far', T(shoeP, 5.6, 0.4), 61.2, 172.8); shoe('shoe_near', shoeP, 55.8, 172.4);
  // ------------------------------------------------ saia (sino visto de lado)
  const sk = (a) => 64 + (a - 64) * 0.8;
  const pet = [[55, 92], [64, 91.4], [72, 92], [79, 99], [88, 108], [93, 114.4], ...scallop(93, 36, 114.4, 10, 2.4), [36, 114.4], [40, 108], [48, 99]];
  c.add('petti', M(pet), 'lace', { shade: sh('laceD', 2.2, 1.6), line: { col: 'laceD' } });
  const hem = 108.4;
  const skirtP = [[57.4, 77], [70.6, 77], [76, 86], [82, 97], [86.6, hem + 1], [64, hem + 2.8], [41.4, hem], [46, 97], [52, 86]];
  const fold = (x0, x1, xt) => [[xt, 78], [x0, hem + 3], [x1, hem + 3]];
  c.add('skirt', cr(M(skirtP), { n: 5 }), 'skirt', { shade: sh('skirtD', 2.6, 1.4), det: [{ shape: [fold(46, 53, 60), fold(58, 64, 63), fold(70, 77, 67)].map(M), col: 'skirtD' }], line: { col: 'skirtD' } });
  const tier = [[39.6, 100.4], [64, 97.6], [88.4, 100.4], [91, hem + 2.2], ...scallop(91, 37, hem + 4.6, 10, 2.4), [37, hem + 2]];
  c.add('tier', cr(M(tier), { n: 3 }), 'laceD', { shade: sh('skirt', 2.2, 1.3), det: [{ shape: Array.from({ length: 9 }, (_, i) => M([[42 + i * 5.4, 101.4], [43.2 + i * 5.4, 101.4], [43.4 + i * 5.4, hem + 4.8], [42.2 + i * 5.4, hem + 4.8]])), col: 'stock' }], line: { col: 'skirtD' } });
  // ------------------------------------------------ tronco
  c.add('torso', rpoly(M([[56.6, 50], [62, 48.4], [68, 49.8], [71.2, 54], [72.6, 60.4], [70.8, 68], [69.2, 74], [69.6, 80.6], [57.6, 80.6], [57.8, 74], [56.2, 66], [55.2, 58]]), 1.4, 3), 'laceD', { shade: sh('skirt', 2.2, 0.8), line: { col: 'ink', sides: 'br' } });
  c.add('bodice', rpoly(M([[56, 69.6], [70.6, 69.6], [71.2, 81.6], [55.6, 81.6]]), 0.8, 2), 'dress', { shade: sh('dressD', 1.6, 0.8), det: [{ shape: [M([[55, 69], [72, 69], [72, 70.6], [55, 70.6]])], col: 'gold' }, { shape: [M([[62.6, 82], [64.6, 82], [64.6, 84.4], [67, 84.4], [67, 86.4], [64.6, 86.4], [64.6, 90.6], [62.6, 90.6], [62.6, 86.4], [60.2, 86.4], [60.2, 84.4], [62.6, 84.4]])], col: 'gold' }], line: { col: 'dressD' } });
  c.add('neck', rpoly(M([[58.4, 44], [65.6, 44], [66, 51], [58.4, 51]]), 1, 3), 'S1', { shade: sh('S2', 0, 0), cast: [{ from: 'face', dx: 0, dy: 3.4, col: 'S2' }], line: { col: 'ink', sides: 'br' } });
  c.add('collar', cr(M([[56.4, 50.6], [62, 47.4], [68, 49.2], [71.6, 54.2], [70.4, 60], [64, 63.6], [58.4, 58]]), { n: 4 }), 'dress', { shade: sh('dressD', 1.4, 0.8), det: [{ shape: [stroke(M([[58.4, 53], [64, 59.6], [69.4, 55.4]]), 1.0)].flat(), col: 'lace' }], line: { col: 'dressD' } });
  const bowS = { shade: sh('ribD', 1.2, 0.9), line: { col: 'ribD' } };
  c.add('bow_a', cr(M([[69.4, 56], [72.6, 51.6], [76, 52.8], [76.6, 56.4], [73.4, 58.6]]), { n: 5 }), 'rib', bowS);
  c.add('bow_b', cr(M([[69.4, 56], [66.6, 51.6], [63.6, 53], [63.4, 56.6], [66.6, 58.4]]), { n: 5 }), 'rib', bowS);
  c.add('bow_t', cr(M([[68.4, 57], [66.4, 65], [69.6, 63], [70.6, 58.2, 1]]), { n: 5 }), 'rib', bowS);
  c.add('bow_k', rpoly(M([[67.6, 53.8], [71, 53.8], [71.2, 57.6], [67.4, 57.6]]), 1.2, 3), 'rib', { shade: sh('ribD', 0.9, 0.9), line: { col: 'ribD' } });
  // ------------------------------------------------ braco proximo pendurado, mao com dedos e polegar
  const arm = T([[52.6, 51.5], [48.6, 52], [45.8, 56.6], [44.4, 64], [43.8, 72], [44.4, 80], [45.8, 86], [53.2, 86.4], [52.4, 78], [51.6, 70], [52.2, 62], [53.4, 56.4]], 11.4, 0);
  c.add('slv', cr(M(arm), { n: 5 }), 'dress', { shade: sh('dressD', 1.8, 0.4), line: { col: 'dressD' } });
  c.add('hand', cr(M(T([[45.4, 88.4], [52.6, 88.6], [53.6, 93.4], [52.8, 98], [51.8, 101.8, 1], [50.4, 98.4], [49.8, 102.4, 1], [48.6, 98.6], [47.4, 101.8, 1], [46.4, 98], [45.2, 94]], 11.4, 0)), { n: 4 }), 'S1', { shade: sh('S2', 1.2, 0.5), line: { col: 'ink', sides: 'all' } });
  c.add('thumb', cr(M(T([[52.4, 90], [55.2, 92.6], [55.6, 96], [54, 97], [52.6, 94.4]], 11.4, 0)), { n: 4 }), 'S1', { shade: sh('S2', 0.8, 0.4), line: { col: 'ink', sides: 'all' } });
  c.add('cuff', M([[55.4, 84], [65.6, 84.6], ...scallop(65.6, 55.4, 87.8, 3, 1.6)]), 'lace', { shade: sh('laceD', 1.4, 0.8), line: { col: 'laceD' } });
  // ------------------------------------------------ cabeca (perfil 3/4): rosto, olho proximo + fatia do olho distante, sobrancelha, boca
  const faceD = [[58, 21], [66, 20.2], [72.5, 23], [75.6, 29], [76.2, 33.5], [78, 36.6, 1], [76.2, 38.4], [76.8, 41], [75.4, 44.6], [72, 47.8], [67.5, 49.2], [62, 48], [58.5, 45], [57.5, 38], [57, 28]];
  const dets = ex.blush ? [{ shape: [ellipse(c.X(68.4), 41.4, 2.6, 1.2)], col: 'SB' }] : [];
  c.add('face', cr(M(faceD), { n: 6 }), 'S1', { shade: sh('S2', 2.0, 1.2), det: dets, line: { col: 'ink' }, cast: [] });
  const s = c.mir ? 1 : -1; // canto externo do olho proximo fica atras (para -x em E)
  eyePart(c, 'eyeF', c.X(75.6), 35.8, s, ex, 'oval', 'face', { rx: 1.9, ry: 4.4 });
  eyePart(c, 'eyeN', c.X(69.4), 35.8, s, ex, v.pupil, 'face', { rx: 3.7, ry: 4.9 });
  // ------------------------------------------------ cabelo da frente
  if (shape === 'bob') {
    strand(c, 'sd1', { pts: [[61, 23], [57, 36], [55, 48], [55.4, 58]], w: [9, 13, 11], lobes: 2, lobeLen: 8, tb: 0.35, flame: 1.0, tipAt: 0.64, seed: 13, lean: -0.3 });
  } else {
    strand(c, 'sd1', { pts: [[61, 22], [57, 38], [54, 56], [53.6, 74], [56, 92]], w: [9, 14, 11], lobes: 2, lobeLen: 9, tb: 0.34, flame: 1.5, tipAt: 0.6, seed: 13, lean: -0.3 });
  }
  c.fringe = ['fr_dome'];
  c.add('fr_dome', cr(M([[58, 14.4], [66, 14.8], [73, 18], [77.4, 24], [78.2, 30], [75.4, 27, 1], [70.8, 23.2], [65, 21.4], [60, 22], [56, 25.6, 1], [53.8, 20]])), 'H1', { shade: sh('H2', 2.4, 1.6), line: { col: 'H3' }, det: [{ shape: [cr(M([[56, 21], [60, 16.6], [67, 16.4], [72, 18.4], [66.4, 18.8], [60.6, 19.6], [57, 22.6]]))], col: 'HL' }] });
  const F = (id, o) => { strand(c, id, { lobes: 1, tb: 0.3, hl: o.w[1] >= 8, ...o }); c.fringe.push(id); };
  F('fr_1', { pts: [[64, 15.8], [70, 18], [74.6, 22.6], [76.4, 27.6]], w: [6, 10, 2], flame: -0.8, tipAt: 0.7, tip2: false, seed: 31 });
  F('fr_2', { pts: [[62, 16], [67, 20], [70.4, 24.4], [71.8, 28.6]], w: [5, 8, 2], flame: -0.6, tipAt: 0.7, tip2: false, seed: 33 });
  F('fr_w', { pts: [[61, 15.8], [64.6, 20.6], [67, 25], [68.2, 28.4]], w: [3.5, 4.6, 1.4], flame: -0.4, layer: 'white', hl: false, seed: 41 });
  F('fr_4', { pts: [[59.4, 16], [60.8, 21], [61.6, 26], [63.4, 29.8]], w: [5, 7, 2], flame: 0.5, tipAt: 0.72, tip2: false, seed: 35 });
  c.add('ahoge', cr(M([[62, 16.4], [61, 13.6], [63, 11.2], [66.4, 11.4, 1], [64.2, 13.6], [64.6, 16.6]])), 'H1', { shade: sh('H2', 1, 1), line: { col: 'H3', sides: 'br' } });
  c.add('clip', rpoly(M([[66.4, 23], [68.4, 23], [68.4, 25.2], [70.6, 25.2], [70.6, 27.2], [68.4, 27.2], [68.4, 29.4], [66.4, 29.4], [66.4, 27.2], [64.2, 27.2], [64.2, 25.2], [66.4, 25.2]]), 0.3, 2), 'gold', {});
  c.parts.find((p) => p.id === 'face').cast = c.fringe.map((f) => ({ from: f, dx: 0.5, dy: 2.4, col: 'S2' }));
  // sobrancelhas (tinta) e boca (4 px simetricos no proprio eixo da boca)
  const bo = ex.brow[0];
  c.add('brow_n', stroke(cr(M([[65.6, 27.6 + bo[0] + bo[1] * 0.8], [69.4, 26.6 + bo[0]], [73.4, 27.6 + bo[0] - bo[1] * 1.0]]), { closed: false, n: 6 }), (t) => 1.4 - 0.5 * t, true), 'ink', {});
  c.add('brow_f', stroke(cr(M([[74.4, 27.6 + bo[0]], [76.6, 28.2 + bo[0]]]), { closed: false, n: 3 }), 1.2, true), 'ink', {});
  mouthStamps(c, ex.mouth, 72, 44);
  return c;
}
