// Esboco "2D chapado anime" do JOGADOR (vista S): cor lisa, 3 faixas de valor em formas duras, contorno unico, cabelo em mechas com ponta em chama.
// Uso: node tools/sketch_sheet/personagem_flat.mjs [pasta_de_saida]   (precisa de `playwright` resolvivel; sem dependencias novas)
// Saida padrao: assets/sketches/personagem_flat/ (opcao_1_s.png, var_<id>.png, opcao_1_s.svg, variantes.png). So esboco: nada vai para assets/approved.
// Quadro 128x192 (mesmo do jogador atual), pes em x=64, y~185. Paletas e variantes em personagem_flat_paletas.json.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sm, rp, scal, ellD, mix, f } from './papel_lib.mjs';
import { decodePng, encodePng } from './png_mini.mjs';

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const PAL = JSON.parse(readFileSync(join(HERE, 'personagem_flat_paletas.json'), 'utf8'));
const O = PAL.outfit, INK = O.ink;
export const W = 128, H = 192;

// ------------------------------------------------------------------ util
const mx = (pts, dx = 0, dy = 0) => pts.map(([x, y, c]) => [128 - x + dx, y + dy, c]);
const rnd = (seed, i) => { const t = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453; return t - Math.floor(t); };
// lingua de chama: regiao abaixo de y com tongues de altura h e largura w (variacao pseudo-aleatoria por semente)
function tongues(x0, x1, y, h, w, seed) {
  let d = `M${x0} ${y + 120}L${x0} ${y}`, x = x0, i = 0;
  while (x < x1) {
    const ww = w * (0.75 + 0.5 * rnd(seed, i)), hh = h * (0.55 + 0.9 * rnd(seed, i + 31)), xe = x + ww;
    d += `Q${f(x + ww * 0.1)} ${f(y - hh * 0.3)} ${f(x + ww * 0.42)} ${f(y - hh)}Q${f(x + ww * 0.8)} ${f(y - hh * 0.28)} ${f(xe)} ${f(y)}`;
    x = xe; i++;
  }
  return d + `L${f(x)} ${f(y + 120)}Z`;
}

// mecha afilada em S com ponta em chama (n linguas): linha central x0,y0 -> x1,y1, largura w0 -> w1, amp = ondulacao, k = ondas
export function lockGeom({ x0, y0, x1, y1, w0, w1 = 1.6, amp = 2.5, k = 1, ph = 0, n = 2, ext = [0, -0.06, 0.04], hlSide = -1 }) {
  const P = (t) => [x0 + (x1 - x0) * t + amp * Math.sin(2 * Math.PI * k * t + ph) * Math.sin(Math.PI * Math.min(1, t * 1.1)), y0 + (y1 - y0) * t];
  const N = (t) => { const a = P(Math.max(0, t - 0.015)), b = P(t + 0.015), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
  const hw = (t) => ((w1 + (w0 - w1) * Math.pow(1 - Math.min(t, 1), 0.85)) / 2) * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, t)));
  const at = (t, u) => { const p = P(t), nn = N(Math.min(t, 0.98)); return [p[0] + nn[0] * u, p[1] + nn[1] * u]; };
  const ts = [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.8];
  const sideA = ts.map((t) => at(t, hw(t))), sideB = ts.map((t) => at(t, -hw(t))).reverse();
  const he = hw(0.8), tips = [];
  for (let j = 0; j < n; j++) {
    const u = he * (1 - (2 * j + 1) / n) * 1.2;
    tips.push([...at(1 + (ext[j] ?? 0), u), 1]);
    if (j < n - 1) tips.push([...at(0.885 + (j % 2 ? 0.01 : -0.01), he * (1 - (2 * j + 2) / n)), 1]);
  }
  const d = sm([...sideA, ...tips, ...sideB]);
  const edge = (t0, t1, f0, f1, m = 7) => Array.from({ length: m }, (_, i) => { const t = t0 + ((t1 - t0) * i) / (m - 1); return at(t, hw(t) * (f0 + ((f1 - f0) * i) / (m - 1))); });
  const a = edge(0.08, 0.46, 0.78 * -hlSide, 0.62 * -hlSide), b = edge(0.08, 0.46, 0.34 * -hlSide, 0.3 * -hlSide).reverse();
  const hlD = sm([...a.slice(0, 1), ...a, [...b[0], 1], ...b.slice(1)].filter((_, i, arr) => i < arr.length), 0.8);
  const flow = (u, t0 = 0.05, t1 = 0.7) => 'M' + edge(t0, t1, u, u, 5).map((p) => `${f(p[0])} ${f(p[1])}`).join('L');
  return { d, hl: `<path d="${hlD}"/>`, flow: [flow(0.15), flow(-0.45, 0.12, 0.6)], tipY: P(1)[1] };
}

// ------------------------------------------------------------------ contexto de desenho
function ctxNew() {
  let n = 0;
  const c = { outs: [], body: '', nid: (p) => `${p}${++n}` };
  // part: preenche uma forma; contorno externo unico vai para c.outs (desenhado atras de tudo, so aparece fora da silhueta)
  c.part = (d, fill, o = {}) => {
    const { ow = 0.9, sh = null, dx = 1.5, dy = 1.1, inner = 0.55, innerCol = INK, tf = '', post = '', inside = '', over = '', outline = true, ov = null } = o;
    if (outline) c.outs.push({ d, tf, w: ow * 2 * (tf ? 1.06 : 1) * 1.12 });
    const id = c.nid('c');
    let s = `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">`;
    s += sh ? `<path d="${d}" fill="${sh}"/><path d="${d}" fill="${fill}" transform="translate(${f(-dx)} ${f(-dy)})"/>` : `<path d="${d}" fill="${fill}"/>`;
    s += inside;
    if (ov) { // faixa de sombra em formas duras por cima de cores internas (pontas): mascara = forma menos a mesma forma deslocada
      const mid = c.nid('m');
      s += `<mask id="${mid}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="150" height="210"><rect x="-10" y="-10" width="150" height="210" fill="#fff"/><path d="${d}" fill="#000" transform="translate(${f(-ov.dx)} ${f(-ov.dy)})"/></mask><path d="${d}" fill="${ov.col}" opacity="${ov.op}" mask="url(#${mid})"/>`;
    }
    s += over + `</g>`;
    if (inner > 0) s += `<path d="${d}" fill="none" stroke="${innerCol}" stroke-width="${inner}" stroke-linejoin="round"/>`;
    s += post;
    c.body += tf ? `<g transform="${tf}">${s}</g>` : s;
  };
  c.raw = (svg, tf = '') => { c.body += tf ? `<g transform="${tf}">${svg}</g>` : svg; };
  return c;
}
const line = (d, w = 0.55, col = INK, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dash = (d, col, w = 0.5, a = '1.1 0.9') => line(d, w, col, `stroke-dasharray="${a}"`);

// ------------------------------------------------------------------ personagem
export function buildSvg(variant) {
  const HAIR = PAL.hair[variant.hair], SK = PAL.skin[variant.skin], EY = PAL.eyes[variant.eyes], expr = variant.expr || 'smirk';
  const c = ctxNew();
  const HS = 0.98, HEAD = `translate(64 46) scale(${HS}) translate(-64 -46)`;
  const sk = { base: SK.base, shade: SK.shade, line: mix(SK.shade, INK, 0.55) };
  const hairLine = mix(HAIR.base, '#1a1030', 0.5);
  const hairOv = { col: mix(HAIR.base, '#2a1040', 0.62), op: 0.36, dx: 2.4, dy: 1.7 };
  const HB = { base: mix(HAIR.base, '#2a1a48', 0.22), mid: mix(HAIR.mid, '#2a1a48', 0.2), end: mix(HAIR.end, '#2a1a48', 0.18) }; // cabelo de tras: uma faixa mais escura (profundidade)
  const hl = mix(HAIR.base, '#ffffff', 0.62);

  // cabelo: base + 2 degraus de ponta em chama (formas) + sombra dura + realces + fios
  const hairPart = (d, o = {}) => {
    const C = o.back ? HB : HAIR;
    let inside = '';
    if (o.t1 != null) inside += `<path d="${tongues(20, 110, o.t1, 13, 12, o.seed ?? 1)}" fill="${C.mid}"/><path d="${tongues(20, 110, o.t1 + (o.gap ?? 8), 10, 10, (o.seed ?? 1) + 5)}" fill="${C.end}"/>`;
    const over = (o.hl ?? '') && `<g fill="${o.back ? mix(HAIR.base, '#fff', 0.35) : hl}">${o.hl}</g>`;
    const flow = (o.flow ?? []).slice(0, 1).map((p) => line(p, 0.8, mix(C.base, '#1a1030', 0.4))).join('');
    c.part(d, C.base, { ow: 1.0, inner: 0.6, innerCol: mix(C.base, INK, 0.72), inside, ov: hairOv, over: over + flow, tf: HEAD, ...o.p });
  };

  // ---------- 0. cabelo de tras: cupula + 6 mechas em S (3 por lado) com ponta em chama, atras do corpo
  const backCore = sm([[64, 16.4], [72, 17.2], [78.5, 22], [81, 30], [80, 44], [75, 52], [64, 56], [53, 52], [48, 44], [47, 30], [49.5, 22], [56, 17.2]]);
  hairPart(backCore, { back: true, p: { inner: 0.5 } });
  const backLocks = [
    { x0: 77, y0: 28, x1: 105, y1: 101, w0: 19, w1: 8, amp: 3.6, k: 1.0, ph: 0.6, n: 2, seed: 3 },
    { x0: 51, y0: 28, x1: 22, y1: 96, w0: 19, w1: 8, amp: 3.8, k: 1.0, ph: 3.2, n: 2, seed: 5, hlSide: 1 },
    { x0: 80, y0: 26, x1: 92, y1: 66, w0: 17, w1: 6, amp: 2, k: 0.8, ph: 1.4, n: 2, seed: 31 },
    { x0: 48, y0: 26, x1: 35, y1: 62, w0: 17, w1: 6, amp: 2, k: 0.8, ph: 3.4, n: 2, seed: 33, hlSide: 1 },
    { x0: 73, y0: 32, x1: 94, y1: 119, w0: 16, w1: 7, amp: 3.2, k: 1.15, ph: 2.4, n: 2, seed: 9 },
    { x0: 55, y0: 32, x1: 33, y1: 121, w0: 16, w1: 7, amp: 3.4, k: 1.1, ph: 0.2, n: 2, seed: 15, hlSide: 1 },
    { x0: 69, y0: 36, x1: 82, y1: 110, w0: 13, w1: 6, amp: 2.6, k: 1.2, ph: 4.0, n: 2, seed: 21 },
    { x0: 59, y0: 36, x1: 46, y1: 112, w0: 13, w1: 6, amp: 2.6, k: 1.2, ph: 1.5, n: 2, seed: 27, hlSide: 1 },
  ];
  for (const L of backLocks) { const g = lockGeom(L); hairPart(g.d, { back: true, t1: L.y0 + (L.y1 - L.y0) * 0.5, gap: (L.y1 - L.y0) * 0.2, seed: L.seed, hl: g.hl, flow: g.flow }); }

  // ---------- 1. pernas (pele, meia com listras e costura), sapatos
  const legL = [[55.2, 111], [63.4, 111], [63, 128], [62.4, 146], [61, 160], [60.4, 175], [55.4, 175], [55.4, 160], [54.2, 146], [54, 128]];
  const legR = [[64.6, 111], [72.8, 111], [73.4, 128], [73.4, 146], [72.6, 160], [72, 176], [67, 176], [66.6, 160], [65.4, 146], [64.8, 128]];
  const stockInfo = (leg) => {
    const d = sm(leg, 0.9), xs = leg.map((p) => p[0]), a = Math.min(...xs) - 2, b = Math.max(...xs) + 2;
    const stripes = [121, 124, 127].map((y) => `<rect x="${a}" y="${y}" width="${b - a}" height="1" fill="${O.stocking_d}"/>`).join('') + [166, 169].map((y) => `<rect x="${a}" y="${y}" width="${b - a}" height="1.5" fill="${O.stocking_d}"/>`).join('');
    return { d, stripes, a, b };
  };
  for (const [leg, off] of [[legL, 0], [legR, 1]]) {
    const s = stockInfo(leg), id = c.nid('lg'), xo = off ? 70.5 : 57.5;
    const topY = 117.6, topD = `M${s.a} ${topY - 4}L${s.a} ${topY}${scal(s.a, s.b, topY, 3, 1.1)}L${s.b} ${topY - 4}Z`;
    c.part(s.d, sk.base, { sh: sk.shade, dx: 2, dy: 0, innerCol: sk.line, ow: 0.9,
      post: `<clipPath id="${id}"><path d="${s.d}"/></clipPath><g clip-path="url(#${id})"><rect x="${s.a}" y="${topY}" width="${s.b - s.a}" height="60" fill="${O.stocking}"/>` +
        `<rect x="${s.b - 3.4}" y="${topY}" width="6" height="70" fill="${O.stocking_d}"/>` +
        s.stripes + `<path d="${topD}" fill="${O.lace}"/>` +
        dash(`M${xo} ${topY + 11}L${xo} 166`, O.lace, 1, '1 1.4') +
        line(`M${s.a} ${topY}${scal(s.a, s.b, topY, 3, 1.1)}`, 0.7, mix(O.lace, INK, 0.62)) + `</g>` });
  }
  // sapatos Mary Jane (ponta aberta para fora), pe direito um pouco a frente
  const shoeL = [[55.2, 174], [60.8, 174], [61.4, 178.4], [62.8, 181.4], [62.6, 184.6], [58, 185.4], [53, 184.6], [51.4, 181.8], [52.8, 179], [55, 177.6]];
  const shoeR = [[67, 175], [72.6, 175], [73.4, 178.6], [75.2, 179.6], [77, 182], [76.4, 185.2], [71, 186.4], [66, 185.4], [65.8, 181], [66.4, 177.6]];
  const shoe = (pts, sx, y0) => c.part(rp(pts, 1.6), O.shoe, { tf: 'translate(0 -2.4)', sh: mix(O.shoe, '#000', 0.4), dx: 1.2, dy: 0.9, ow: 1.0,
    post: line(`M${sx - 3.2} ${y0 + 4.2}Q${sx} ${y0 + 5.6} ${sx + 3.2} ${y0 + 4.2}`, 0.9, O.gold) + `<circle cx="${sx}" cy="${y0 + 5.1}" r="0.9" fill="${O.gold}"/>` +
      `<path d="M${sx - 3.6} ${y0 + 8}Q${sx - 1} ${y0 + 6.4} ${sx + 1.6} ${y0 + 7.6}" fill="none" stroke="${O.shoe_hl}" stroke-width="1" stroke-linecap="round"/>` });
  shoe(shoeL, 57.4, 174); shoe(shoeR, 70.6, 175);

  // ---------- 2. saia: anagua (babado claro), saia em sino, camada de babado, avental com pesponto
  const tierTop = 100.6, hemY = 108.6, frillY = 113.6;
  const petti = `M54.6 92C48 98 40 106 32.4 ${frillY - 2}${scal(32.4, 95.6, frillY - 2, 10, 1.8)}C88 106 80 98 73.4 92Z`;
  c.part(petti, O.petticoat, { sh: mix(O.petticoat, '#6b5f8a', 0.5), dx: 1.8, dy: 1.6, ow: 0.9, innerCol: mix(O.petticoat, INK, 0.6),
    post: dash(`M34.4 ${frillY - 4.4}${scal(34.4, 93.6, frillY - 4.4, 10, 1.6)}`, mix(O.petticoat, INK, 0.55), 0.8, '1 1.2') });
  const skirt = `M57.4 77.6C54.4 85 47.6 94 38.6 ${tierTop + 2.4}L89.4 ${tierTop + 2.4}C80.4 94 73.6 85 70.6 77.6Z`;
  const fold = (x0, x1, xt) => `<path d="M${xt} 78L${x0} ${hemY + 3}L${x1} ${hemY + 3}Z" fill="${mix(O.skirt, '#000', 0.4)}"/><path d="M${xt} 78L${x0 - 3} ${hemY + 3}L${x0} ${hemY + 3}Z" fill="${mix(O.skirt, '#fff', 0.1)}"/>`;
  c.part(skirt, O.skirt, { sh: mix(O.skirt, '#000', 0.34), dx: 2.2, dy: 1.2, ow: 0.9,
    inside: fold(42, 50, 59) + fold(54, 60, 62) + fold(68, 74, 66.4) + fold(78, 86, 69.6) });
  const tier = `M36.6 ${tierTop - 0.4}Q64 ${tierTop - 3} 91.4 ${tierTop - 0.4}L94.4 ${hemY}${scal(94.4, 33.6, hemY, 10, 2.3)}Z`;
  c.part(tier, O.ruffle, { sh: mix(O.ruffle, '#1f1a30', 0.42), dx: 2.2, dy: 1.3, ow: 0.9,
    post: Array.from({ length: 12 }, (_, i) => line(`M${38.4 + i * 4.7} ${tierTop + 1.6}L${37.4 + i * 4.7} ${hemY}`, 0.8, mix(O.ruffle, INK, 0.6))).join('') +
      dash(`M37.6 ${tierTop + 1.6}Q64 ${tierTop - 1} 90.4 ${tierTop + 1.6}`, mix(O.ruffle, '#fff', 0.55), 0.9, '1 1.2') });
  // avental central com pesponto e cruz dourada
  const apron = `M59.8 77.4L68.2 77.4L72.4 ${tierTop + 1.6}L55.6 ${tierTop + 1.6}Z`;
  c.part(apron, O.dress_dark, { sh: mix(O.dress_dark, '#000', 0.4), dx: 1.5, dy: 1, ow: 0.8, outline: false, innerCol: INK,
    post: dash(`M60.8 79.6L57.4 ${tierTop - 0.4}M67.2 79.6L70.6 ${tierTop - 0.4}`, mix(O.blouse, O.dress_dark, 0.3), 0.8, '1 1.2') +
      `<path d="M63.4 88.6h1.2v2.2h2.2v1.2h-2.2v3.6h-1.2v-3.6h-2.2v-1.2h2.2z" fill="${O.gold}"/>` });
  // ---------- 3. tronco: blusa, costuras, espartilho, botoes
  const torso = rp([[53.6, 49.2], [58.6, 47.6], [64, 49], [69.4, 47.6], [74.4, 49.2], [75.8, 56], [73.6, 64], [70.8, 72], [70.8, 80.4], [57.2, 80.4], [57.2, 72], [54.4, 64], [52.2, 56]], 1.2);
  c.part(torso, O.blouse, { sh: O.blouse_d, dx: 2.6, dy: 0.6, ow: 0.9,
    post: dash('M58.5 53L58.5 73', mix(O.blouse, INK, 0.6), 1, '1 1.2') + dash('M69.5 53L69.5 73', mix(O.blouse, INK, 0.6), 1, '1 1.2') });
  const bodice = rp([[56.8, 73.4], [71.2, 73.4], [71.4, 81.2], [56.6, 81.2]], 0.9);
  c.part(bodice, O.dress, { sh: mix(O.dress, '#000', 0.3), dx: 1.6, dy: 0.8, ow: 0.8, outline: false,
    post: line('M60.6 75L67.4 79.6M67.4 75L60.6 79.6', 0.55, O.blouse) + `<path d="M55.4 73.6L72.6 73.6" stroke="${O.gold}" stroke-width="0.8"/>` });
  const button = (x, y) => `<circle cx="${x}" cy="${y}" r="1.3" fill="${O.gold}" stroke="${INK}" stroke-width="0.55"/>`;
  c.raw(button(60.2, 66.4) + button(67.8, 66.4) + button(60.4, 70.8) + button(67.6, 70.8));
  // ---------- 4. pescoco, gola sailor, laco
  c.part(rp([[60.4, 40], [67.6, 40], [67.8, 50.4], [60.2, 50.4]], 1), sk.base, { sh: sk.shade, dx: 0, dy: 0, ow: 0.8, innerCol: sk.line, inside: `<path d="M58 40L70 40L70 45.4Q64 48 58 45.4Z" fill="${sk.shade}"/>` });
  const collar = rp([[54.4, 49.4], [59.6, 46.8], [64, 51.4], [68.4, 46.8], [73.8, 49.4], [71.6, 57.4], [64, 64.6], [56.4, 57.4]], 1.0);
  c.part(collar, O.dress, { sh: mix(O.dress, '#000', 0.3), dx: 1.4, dy: 0.8, ow: 0.8,
    post: dash('M56.6 51.6L64 61.6L71.4 51.6', O.blouse, 0.9, '1 1.1') });
  const bowL = 'M64 53.6Q58.4 48.6 55.2 51.2Q54 55.6 58.6 57Q62.6 57 64 54.8Z', bowR = 'M64 53.6Q69.6 48.6 72.8 51.2Q74 55.6 69.4 57Q65.4 57 64 54.8Z';
  const bowSh = mix(O.ribbon, '#000', 0.36);
  c.part(bowL, O.ribbon, { sh: bowSh, dx: 1.2, dy: 0.9, ow: 0.8, innerCol: INK, post: '' });
  c.part(bowR, O.ribbon, { sh: bowSh, dx: 1.2, dy: 0.9, ow: 0.8, innerCol: INK, post: '' });
  c.part(sm([[62.8, 55.4], [60.4, 63.4], [63.2, 61.8], [64.4, 56.4, 1]]), O.ribbon, { sh: bowSh, dx: 1, dy: 0.6, ow: 0.8, innerCol: INK });
  c.part(sm([[65.2, 55.4], [68, 64.4], [64.8, 62.2], [63.8, 56.4, 1]]), O.ribbon, { sh: bowSh, dx: 1, dy: 0.6, ow: 0.8, innerCol: INK });
  c.part(rp([[62.4, 52.4], [65.6, 52.4], [65.8, 56], [62.2, 56]], 1.2), mix(O.ribbon, '#fff', 0.12), { sh: bowSh, dx: 0.8, dy: 0.8, ow: 0.7, innerCol: INK });

  const drawLock = (L) => { const g = lockGeom(L); hairPart(g.d, { t1: L.y0 + (L.y1 - L.y0) * 0.5, gap: (L.y1 - L.y0) * 0.2, seed: L.seed, hl: g.hl, flow: g.flow }); };
  const frontLocks = [
    { x0: 48.5, y0: 28, x1: 35, y1: 88, w0: 11, w1: 5.2, amp: 3.0, k: 1.0, ph: 0.3, n: 2, seed: 7, hlSide: 1 },
    { x0: 79.5, y0: 28, x1: 94, y1: 92, w0: 11, w1: 5.2, amp: 3.0, k: 1.0, ph: 2.8, n: 2, seed: 11, early: true },
    { x0: 51.5, y0: 33, x1: 47, y1: 72, w0: 7.6, w1: 4.4, amp: 1.5, k: 0.9, ph: 1.0, n: 2, seed: 13, hlSide: 1 },
    { x0: 76.5, y0: 33, x1: 81, y1: 66, w0: 7.6, w1: 4.4, amp: 1.5, k: 0.9, ph: 4.0, n: 2, seed: 17 },
  ];
  for (const L of frontLocks.filter((l) => l.early)) drawLock(L);

  // ---------- 5. bracos, punhos com babado, maos com forma (esq. pendurado; dir. com a mao na cintura: leitura de postura)
  const sleeveCuff = (x0, x1, y) => `M${x0} ${y}L${x1} ${y + 0.4}L${x1} ${y + 3.2}${scal(x1, x0, y + 3.2, 3, 1.5)}Z`;
  const cuffCol = { sh: mix(O.petticoat, '#6b5f8a', 0.55), dx: 1.4, dy: 0.7, ow: 0.8, innerCol: mix(O.petticoat, INK, 0.6) };
  const sleeveL = [[52.8, 49.4], [48.4, 50.4], [45.4, 55.8], [44, 65], [43.6, 71], [44.6, 78], [46, 84.4], [53, 85], [52.6, 78], [52, 70], [52.6, 61], [53.4, 55.4]];
  c.part(sm(sleeveL, 0.9), O.dress, { sh: mix(O.dress, '#000', 0.3), dx: 1.8, dy: 0, ow: 0.8, post: '' });
  c.part(sm([[46.2, 87], [52, 87.4], [52.6, 92], [52, 97], [50.6, 100.2, 1], [48.8, 98.2], [47.4, 100, 1], [45.8, 96], [45.4, 91.4]]), sk.base, { sh: sk.shade, dx: 1.4, dy: 0.5, ow: 0.8, innerCol: sk.line,
    post: line('M48.5 96.4L48.6 99.4M50 96.6L49.8 99.6', 0.7, sk.line) });
  c.part(sm([[52, 88.6], [54.4, 91.4], [54.6, 94.6], [53.2, 94.8], [52.2, 92.8]]), sk.base, { sh: sk.shade, dx: 0.8, dy: 0.3, ow: 0.7, innerCol: sk.line, inner: 0.5 });
  c.part(sleeveCuff(44.6, 53.8, 84), O.petticoat, cuffCol);
  // direito: cotovelo para fora, antebraco volta a cintura
  const sleeveR = [[75.2, 49.4], [79.6, 50.6], [83.4, 56], [86.6, 63.4], [89, 69.6], [88.4, 73], [85, 76.6], [80.6, 80.6], [77.4, 82.6], [73.6, 79.2], [78.4, 75.6], [81.6, 71.6], [81.8, 67], [79.6, 61], [76.6, 56.4], [75, 55]];
  c.part(sm(sleeveR, 0.9), O.dress, { sh: mix(O.dress, '#000', 0.3), dx: 1.6, dy: 1.2, ow: 0.8, post: '' });
  c.part(`M${75.4} 77.2L${79.8} 78.8L${80.4} 82.2L${77.6} 83.8L${74.2} 80.8Z`, O.petticoat, cuffCol);
  c.part(sm([[68.6, 78.8], [73.6, 77.6], [75.2, 82], [74.6, 86.4, 1], [72.4, 85], [70.6, 87.2, 1], [68.8, 83.4]]), sk.base, { sh: sk.shade, dx: 1.2, dy: 0.8, ow: 0.8, innerCol: sk.line, post: line('M71.6 83.8L71.6 86.2M73 83.6L73.2 85.8', 0.7, sk.line) });

  // ---------- 6. cabeca: rosto, sombra da franja, olhos, rubor
  const faceD = sm([[64, 20.5], [70.6, 21.4], [75, 25.2], [76.4, 31], [75.6, 37.2], [72.6, 41.8], [68.2, 44.4], [64, 45], [59.8, 44.4], [55.4, 41.8], [52.4, 37.2], [51.6, 31], [53, 25.2], [57.4, 21.4]]);
  const fringe = [[64, 16], [70.5, 16.8], [75.4, 20.6], [77.6, 27], [77.4, 34], [76.8, 40.5, 1], [75.2, 33.6], [75, 28, 1], [73.2, 26.8, 1], [70.8, 22.4, 1], [68.8, 26.4, 1], [66.6, 22.4, 1], [65.6, 25.8, 1], [63.6, 21, 1], [61.8, 26, 1], [59.4, 22.4, 1], [57.2, 26.8, 1], [55.4, 23.2, 1], [53.4, 27.6, 1], [52.6, 33.8], [51.2, 40.5, 1], [50.2, 34], [50.4, 26], [52.4, 20.6], [58, 16.8]];
  const fringeD = sm(fringe);
  const cast = `<path d="${fringeD}" fill="${sk.shade}" transform="translate(0.6 2.4)"/>`;
  const blushC = mix(sk.base, SK.blush, 0.62);
  c.part(faceD, sk.base, { sh: sk.shade, dx: 2.0, dy: 1.0, ow: 1.0, innerCol: sk.line, tf: HEAD, inside: cast,
    post: `<ellipse cx="56" cy="40.4" rx="2.4" ry="1.15" fill="${blushC}"/><ellipse cx="72" cy="40.4" rx="2.4" ry="1.15" fill="${blushC}"/>` +
      line('M55 41l1 -1.3M56.8 41l1 -1.3M71 41l1 -1.3M72.8 41l1 -1.3', 0.7, mix(SK.blush, INK, 0.2)) });
  const eye = (cx, cy, s) => {
    const rx = 4, ry = 4.6, id = c.nid('ey'), ix = cx + 0.45, iy = cy + 0.5, outer = cx + s * rx, inner = cx - s * rx;
    const sclera = ellD(cx, cy, rx, ry);
    return `<clipPath id="${id}"><path d="${sclera}"/></clipPath><path d="${sclera}" fill="#fbf6f8"/>` +
      `<g clip-path="url(#${id})"><path d="${ellD(ix, iy, 3.3, 4.3)}" fill="${EY.iris_d}"/><path d="${ellD(ix, iy + 1.2, 3.3, 3.3)}" fill="${EY.iris}"/><path d="${ellD(ix, iy + 3.3, 2.5, 1.5)}" fill="${EY.iris_l}"/>` +
      `<path d="${ellD(ix, iy + 0.6, 1.35, 2.1)}" fill="${INK}"/></g>` +
      // palpebra superior grossa (arco), cilio em chicote no canto externo; linha fina na palpebra inferior
      `<path d="M${f(inner - s * 0.3)} ${f(cy + 0.4)}Q${f(cx)} ${f(cy - 8.1)} ${f(outer + s * 0.2)} ${f(cy - 0.9)}" fill="none" stroke="${INK}" stroke-width="1.45" stroke-linecap="round"/>` +
      `<path d="M${f(outer + s * 0.1)} ${f(cy - 1.2)}Q${f(outer + s * 1.2)} ${f(cy - 1.5)} ${f(outer + s * 2)} ${f(cy - 2.6)}" fill="none" stroke="${INK}" stroke-width="1.05" stroke-linecap="round"/>`;
  };
  c.raw(eye(58, 35.5, -1) + eye(70, 35.5, 1), HEAD);
  // brilhos alinhados a grade de pixels (2x2 e 1x1 em branco puro), calculados depois da escala da cabeca
  const Tx = (x) => 64 + (x - 64) * HS, Ty = (y) => 46 + (y - 46) * HS;
  c.raw([[58, -1], [70, 1]].map(([cx]) => { const ix = cx + 0.45, iy = 36; return `<rect x="${Math.round(Tx(ix - 2))}" y="${Math.round(Ty(iy - 2.8))}" width="2" height="2" rx="0.5" fill="#fff"/><rect x="${Math.round(Tx(ix + 1.2))}" y="${Math.round(Ty(iy + 1.8))}" width="1" height="1" fill="#fff"/>`; }).join(''));

  // ---------- 7. cabelo da frente: mechas laterais, calota + franja em mechas, ahoge, grampo
  for (const L of frontLocks.filter((l) => !l.early)) drawLock(L);
  hairPart(fringeD, {
    hl: '<path d="M55 22Q64 14.2 74 21.8Q64 18.6 55 22Z"/><path d="M72.6 22.6L74 25.6L71.4 24Z"/><path d="M56.6 23.4L58 26L55.6 24.4Z"/>',
    flow: ['M64.4 17Q62.6 21 63.4 24', 'M70 18Q69 21 69.4 24', 'M58 18Q58.6 21 58.2 24', 'M76 25Q75.6 31 76.2 37', 'M52 25Q52.2 31 51.6 37'],
  });
  // sobrancelhas e boca com personalidade (por expressao)
  const browCol = HAIR.brow;
  // boca em pixels (grade 1x, coordenadas finais do quadro, centro x=64): [x, y] ink; lip = [x, y] cor do labio
  const px = (list, col) => list.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="${col}"/>`).join('');
  const E = {
    smirk: { bl: 'M54 28.8Q57.6 25.8 61.4 28.2', br: 'M66.8 28.6Q70.6 27.6 74 28.4', mouth: px([[61, 42], [62, 43], [63, 43], [64, 43], [65, 42], [66, 41], [67, 40]], INK) },
    gentle: { bl: 'M54 29Q57.8 26.2 61.4 28.6', br: 'M66.6 28.6Q70.4 26.2 74 29', mouth: px([[61, 42], [62, 43], [63, 43], [64, 43], [65, 43], [66, 42]], INK) },
    pout: { bl: 'M54 27.4Q57.8 27 61.6 29.6', br: 'M66.4 29.6Q70.2 27 74 27.4', mouth: px([[63, 41], [64, 41], [62, 42], [65, 42], [63, 43], [64, 43]], INK) + px([[63, 42], [64, 42]], SK.lip) },
  }[expr];
  c.raw(line(E.bl, 1.05, browCol) + line(E.br, 1.05, browCol) + line('M64.3 39.4Q64.9 40 65.6 39.6', 0.8, sk.line), HEAD);
  c.raw(E.mouth);
  // arrepio (ahoge baixo, para nao quebrar a proporcao da cabeca) e fio solto
  hairPart(sm([[65.6, 17.6], [65, 15.4], [67.6, 13.6], [71, 14.6, 1], [68.6, 16], [68.4, 18.2]]), { p: { inner: 0.5 } });
  hairPart(sm([[55.6, 18.6], [53.6, 16.4], [50.6, 17.2, 1], [53.8, 19.2]]), { p: { inner: 0.5 } });
  // grampo de cruz dourado
  c.raw(`<path d="M72.4 26.8h1.5v2.2h2.2v1.5h-2.2v3.6h-1.5v-3.6h-2.2v-1.5h2.2z" fill="${O.gold}" stroke="${INK}" stroke-width="0.5" stroke-linejoin="round"/>`, HEAD);

  // ------------------------------------------------------------------ montagem
  const mk = (off) => c.outs.map((o) => `<path d="${o.d}" stroke-width="${f(o.w)}" transform="${off ? 'translate(0.32 0.5) ' : ''}${o.tf}"/>`).join('');
  const shadow = `<ellipse cx="64" cy="183.2" rx="23" ry="4.3" fill="#000" opacity="0.34"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${shadow}` +
    `<g fill="${INK}" stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">${mk(false)}${mk(true)}</g>${c.body}</svg>`;
}

// ------------------------------------------------------------------ saida
export async function renderAll(outDir, { log = true } = {}) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: W, height: H } });
  const shot = async (svg) => {
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    return page.screenshot({ clip: { x: 0, y: 0, width: W, height: H }, omitBackground: true });
  };
  mkdirSync(outDir, { recursive: true });
  const res = {};
  for (const v of PAL.variants) {
    const svg = buildSvg(v);
    const png = clampAlpha(await shot(svg));
    res[v.id] = { svg, png };
    writeFileSync(join(outDir, `var_${v.id}.png`), png);
    if (log) console.log('ok', v.id);
  }
  const first = PAL.variants[0].id;
  writeFileSync(join(outDir, 'opcao_1_s.svg'), res[first].svg);
  writeFileSync(join(outDir, 'opcao_1_s.png'), res[first].png);
  await browser.close();
  return res;
}
// Pixels semitransparentes: o rasterizador devolve RGB nao pre-multiplicado com ruido de arredondamento; trava cada canal ao maximo do contorno (nao clareia nada; so tira ruido).
export function clampAlpha(buf) {
  const img = decodePng(buf), ink = [parseInt(INK.slice(1, 3), 16), parseInt(INK.slice(3, 5), 16), parseInt(INK.slice(5, 7), 16)];
  for (let i = 0; i < img.px.length; i += 4) {
    const a = img.px[i + 3];
    if (a > 0 && a < 255) for (let k = 0; k < 3; k++) img.px[i + k] = Math.min(img.px[i + k], ink[k]);
  }
  return encodePng(img);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await renderAll(process.argv[2] ? resolve(process.argv[2]) : join(ROOT, 'assets', 'sketches', 'personagem_flat'));
}
