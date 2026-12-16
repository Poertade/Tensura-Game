// Piloto da nova direcao de arte: jogador em "recorte de papel 2D" com desenho anime alto. Sem dependencias novas.
// Uso: node tools/sketch_sheet/personagem_papel.mjs   (precisa de `playwright` resolvivel via require)
// Saida (somente esbocos): assets/sketches/personagem_papel/{opcao_1_{s,e,n}.svg|png|_3x.png, camadas/*.png, prova_camadas.png}, assets/sketches/personagem_papel_v4.png
// Quadro de desenho 64x96 ampliado 1,2x: PNG 154x230 (2x de 77x115 logicos), pes em (77, 220,8). W = E espelhado (nao desenhado aqui).
// Tecnica: formas vetoriais suaves (Catmull-Rom) + 2 passes de tinta (contorno grosso atras, preenchimento+linhas finas na frente),
// cada passe deslocado por feTurbulence/feDisplacementMap com sementes diferentes (espessura variavel e traco irregular),
// sombra cel por copia deslocada da propria forma, granulado de papel por feTurbulence multiplicado.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'personagem_papel');

// ---------------------------------------------------------------- UTIL
const f = (n) => +n.toFixed(2);
const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hex2(a), B = hex2(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const mirX = (pts) => pts.map(([x, y, c]) => [64 - x, y, c]);
const symList = (top, right, bottom = []) => [top, ...right, ...bottom, ...mirX(right).reverse()];

// Catmull-Rom fechado -> Bezier. Ponto [x,y,1] = canto (quina de mecha).
function sm(pts, k = 1) {
  const n = pts.length;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = p1[2] ? [p1[0], p1[1]] : [p1[0] + ((p2[0] - p0[0]) / 6) * k, p1[1] + ((p2[1] - p0[1]) / 6) * k];
    const c2 = p2[2] ? [p2[0], p2[1]] : [p2[0] - ((p3[0] - p1[0]) / 6) * k, p2[1] - ((p3[1] - p1[1]) / 6) * k];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
// Catmull-Rom aberto (tracos de mecha)
function smo(pts) {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}
// poligono com cantos arredondados
function rp(pts, r = 1.2) {
  const n = pts.length, seg = [];
  for (let i = 0; i < n; i++) {
    const p = pts[(i - 1 + n) % n], c = pts[i], q = pts[(i + 1) % n];
    const v1 = [p[0] - c[0], p[1] - c[1]], v2 = [q[0] - c[0], q[1] - c[1]];
    const l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
    const r1 = Math.min(r, l1 / 2), r2 = Math.min(r, l2 / 2);
    seg.push({ s: [c[0] + (v1[0] / l1) * r1, c[1] + (v1[1] / l1) * r1], c, e: [c[0] + (v2[0] / l2) * r2, c[1] + (v2[1] / l2) * r2] });
  }
  let d = `M${f(seg[0].e[0])} ${f(seg[0].e[1])}`;
  for (let i = 1; i <= n; i++) { const s = seg[i % n]; d += `L${f(s.s[0])} ${f(s.s[1])}Q${f(s.c[0])} ${f(s.c[1])} ${f(s.e[0])} ${f(s.e[1])}`; }
  return d + 'Z';
}
// franja de babado: do ponto (x0,y) ate (x1,y) em n arcos de profundidade depth
function scal(x0, x1, y, n, depth) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
    d += `Q${f((a + b) / 2)} ${f(y + depth * 2)} ${f(b)} ${f(y)}`;
  }
  return d;
}
const ellD = (cx, cy, rx, ry) => `M${f(cx - rx)} ${f(cy)}a${rx} ${ry} 0 1 0 ${f(2 * rx)} 0a${rx} ${ry} 0 1 0 ${f(-2 * rx)} 0Z`;

// ---------------------------------------------------------------- ESTILOS
// Paleta base: docs/design/arte.md (sombria, dessaturada, vinho como unica cor de destaque, ouro nos detalhes).
export const STYLES = {
  1: {
    nome: 'marionete DST: contorno grosso e irregular, cores quentes chapadas',
    ink: '#17101a', outW: 2.9, inW: 0.8, bands: 1, dx: 1.9, dy: 1.2, shadeTo: '#2a1424', shade: [0.34, 0.5],
    grain: 0.07, rim: null, eyeScale: 0.78,
    fo: { freq: 0.075, scale: 1.7, seed: 3 }, ff: { freq: 0.105, scale: 0.85, seed: 9 },
    c: { coat: '#5c4655', cape: '#352b3d', lining: '#8c3049', hair: '#dad0c8', skin: '#f1d6be', cream: '#e6d9c3', boots: '#3d2f38', stock: '#2e2531', gold: '#d3a74f', iris: '#d9a43e', irisD: '#9c6c25', belt: '#8c3049', blush: '#d07c80', brow: '#7d6c76' },
  },
  2: {
    nome: 'anime refinado: contorno fino e limpo, cel em 2 faixas, granulado de papel',
    ink: '#14121c', outW: 2.7, inW: 0.8, bands: 2, dx: 1.25, dy: 0.85, shadeTo: '#1b1730', shade: [0.24, 0.42],
    grain: 0.2, rim: '#b9ab98',
    fo: { freq: 0.14, scale: 1.1, seed: 5 }, ff: { freq: 0.16, scale: 0.55, seed: 12 },
    c: { coat: '#434a63', cape: '#2c2540', lining: '#7a1f3a', hair: '#c9d3e6', skin: '#eed3be', cream: '#d9d2c9', boots: '#2b2535', stock: '#252130', gold: '#c9a24b', iris: '#c9a24b', irisD: '#7f5f22', belt: '#7a1f3a', blush: '#c9707c' },
  },
};

// ---------------------------------------------------------------- PARTES (por camada e direcao)
// Camadas do jogo, de baixo para cima (ver src/render/character.ts):
export const ORDER = ['outfit_back', 'hair_back', 'ears', 'outfit', 'skin', 'gloss', 'eyes', 'hair_front'];
export const HAIR_STYLES = ['short', 'long', 'ponytail', 'braid', 'bun', 'pigtails'];
// Quadro de arte 64x96 (coordenadas de desenho); o PNG sai ampliado em SCALE: 77x115 logicos (154x230 a 2x), pes em y = 92*SCALE
export const SCALE = 1.2, LW = 77, LH = 115, PW = 154, PH = 230;
// Mecha afilada: raiz (x0,y0), ponta (x1,y1), largura w na raiz, bend desloca o meio
function strand(x0, y0, x1, y1, w, bend = 0) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const m1 = [(x0 + x1) / 2 + bend, (y0 + y1) / 2], m2 = [x0 + dx * 0.72 + bend * 0.8, y0 + dy * 0.72];
  return sm([[x0 + (nx * w) / 2, y0 + (ny * w) / 2], [m1[0] + nx * w * 0.5, m1[1] + ny * w * 0.5], [m2[0] + nx * w * 0.2, m2[1] + ny * w * 0.2], [x1, y1, 1],
    [m2[0] - nx * w * 0.2, m2[1] - ny * w * 0.2], [m1[0] - nx * w * 0.5, m1[1] - ny * w * 0.5], [x0 - (nx * w) / 2, y0 - (ny * w) / 2]]);
}
const mirS = (s) => [64 - s[0], s[1], 64 - s[2], s[3], s[4], -(s[5] ?? 0)];
const faceScale = (pts) => pts.map(([x, y, c]) => [32 + (x - 32) * 1.07, 15.8 + (y - 15.8) * 1.05, c]);

// parte: { d, fill, sh (cor de sombra fixa), k (escala da sombra cel, 0 = sem), w (escala do traco fino), post (svg extra por cima), out (entra no contorno grosso) }
// mode 'real': cores finais (esboco). mode 'neutral': cabelo/pele/orelhas em branco + cinza (o jogo tinge por multiplicacao).
function build(dir, ST, style = 'long', mode = 'real') {
  const c = ST.c, ink = ST.ink, iw = ST.inW, gold = c.gold, NEU = mode === 'neutral';
  const L = Object.fromEntries(ORDER.map((k) => [k, []]));
  const add = (layer, p) => L[layer].push({ k: 1, w: 1, out: true, ...p });
  const det = (layer, post) => L[layer].push({ d: null, post, out: false, k: 0, w: 0 });
  const line = (d, w = 1, col = ink, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w * iw)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const dot = (x, y, r, fill) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${fill}"/>`;
  const HAIR = NEU ? { fill: '#ffffff', sh: '#9e9e9e' } : { fill: c.hair };
  const SKIN = NEU ? { fill: '#ffffff', sh: '#d4d4d4' } : { fill: c.skin };
  const hair = (layer, d, p = {}) => add(layer, { d, ...HAIR, ...p });
  const skin = (layer, d, p = {}) => add(layer, { d, ...SKIN, ...p });
  const hl = (d) => (NEU ? '' : `<path d="${d}" fill="#fff" opacity="0.5"/>`);
  // mechas: lista de [x0,y0,x1,y1,w,bend]; mir = tambem espelha
  const strands = (layer, list, mir = false, p = {}) => { for (const s of list) { hair(layer, strand(...s), { k: 0.7, ...p }); if (mir) hair(layer, strand(...mirS(s)), { k: 0.7, ...p }); } };
  const castShadow = (faceD, casters, dy) => {
    const id = `cs${castShadow.n = (castShadow.n || 0) + 1}`;
    const col = NEU ? '#000' : mix(c.skin, ST.shadeTo, 0.42), op = NEU ? 0.2 : 0.8;
    return `<clipPath id="${id}"><path d="${faceD}"/></clipPath><g clip-path="url(#${id})" opacity="${op}">${casters.map((d) => `<path d="${d}" transform="translate(0.7 ${dy})" fill="${col}"/>`).join('')}</g>`;
  };
  const button = (x, y) => dot(x, y, 1.35, gold) + `<path d="M${x} ${y - 0.85}v1.7M${x - 0.85} ${y}h1.7" stroke="${ink}" stroke-width="0.42" stroke-linecap="round"/>` + `<ellipse cx="${x}" cy="${y}" rx="1.35" ry="1.35" fill="none" stroke="${ink}" stroke-width="0.35" opacity="0.8"/>`;
  // olho de anime (o = lado de fora: -1 esquerda, +1 direita; sx = largura relativa); eyeScale reduz o olho inteiro
  const eye = (cx, cy, o, sx = 1) => {
    const rx = 2.7 * sx, ry = 3.35, ES = ST.eyeScale ?? 1;
    const id = `ey${eye.n = (eye.n || 0) + 1}`;
    return `<g transform="translate(${cx} ${cy}) scale(${ES}) translate(${-cx} ${-cy})"><clipPath id="${id}"><path d="${ellD(cx, cy + 0.15, rx, ry)}"/></clipPath>` +
      `<path d="${ellD(cx, cy + 0.15, rx, ry)}" fill="#f4efe9"/>` +
      `<g clip-path="url(#${id})"><path d="${ellD(cx + o * 0.15 * sx, cy + 0.5, 2.25 * sx, 3.0)}" fill="${c.irisD}"/>` +
      `<path d="${ellD(cx + o * 0.15 * sx, cy + 1.7, 1.75 * sx, 1.7)}" fill="${c.iris}"/>` +
      `<path d="${ellD(cx + o * 0.1 * sx, cy + 0.6, 0.95 * sx, 1.7)}" fill="${ink}"/></g>` +
      `<path d="${ellD(cx - 0.95 * sx, cy - 1.0, 0.95 * sx, 0.95)}" fill="#fff"/><path d="${ellD(cx + 0.9 * sx, cy + 1.8, 0.45 * sx, 0.45)}" fill="#fff" opacity="0.95"/>` +
      `<path d="M${f(cx - 2.95 * sx)} ${f(cy - 0.4)}Q${f(cx)} ${f(cy - 4.9)} ${f(cx + 2.95 * sx)} ${f(cy - 0.4)}" fill="none" stroke="${ink}" stroke-width="${f(1.45 * Math.max(iw, 0.9) + 0.3)}" stroke-linecap="round"/>` +
      `<path d="M${f(cx + o * 2.7 * sx)} ${f(cy - 0.6)}l${f(o * 1.25)} -1.2" stroke="${ink}" stroke-width="0.9" stroke-linecap="round"/>` +
      `<path d="M${f(cx - 1.9 * sx)} ${f(cy + 3.25)}Q${f(cx)} ${f(cy + 3.9)} ${f(cx + 1.9 * sx)} ${f(cy + 3.25)}" fill="none" stroke="${ink}" stroke-width="0.45" opacity="0.6"/></g>`;
  };
  const brow = (d) => `<path d="${d}" fill="none" stroke="${c.brow}" stroke-width="0.95" stroke-linecap="round" opacity="0.92"/>`;
  const blush = (x, y, rx = 2.1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="1.05" fill="${c.blush}" opacity="0.38"/>`;
  const cross = (x, y, h, w) => `M${f(x - w / 2 * 0.28)} ${f(y - h / 2)}h${f(w * 0.28)}v${f(h * 0.3)}h${f(w * 0.36)}v${f(w * 0.28)}h${f(-w * 0.36)}v${f(h * 0.7 - w * 0.28)}h${f(-w * 0.28)}v${f(-(h * 0.7 - w * 0.28))}h${f(-w * 0.36)}v${f(-w * 0.28)}h${f(w * 0.36)}Z`;
  const bow = (x, y, s = 1) => ({
    L: `M${x} ${y + 0.6 * s}Q${x - 4.2 * s} ${y - 3 * s} ${x - 6.3 * s} ${y - 0.6 * s}Q${x - 6.8 * s} ${y + 3.2 * s} ${x - 3.6 * s} ${y + 3.6 * s}Q${x - 1.2 * s} ${y + 3.3 * s} ${x} ${y + 1.6 * s}Z`,
    R: `M${x} ${y + 0.6 * s}Q${x + 4.2 * s} ${y - 3 * s} ${x + 6.3 * s} ${y - 0.6 * s}Q${x + 6.8 * s} ${y + 3.2 * s} ${x + 3.6 * s} ${y + 3.6 * s}Q${x + 1.2 * s} ${y + 3.3 * s} ${x} ${y + 1.6 * s}Z`,
  });
  const braid = (layer, x0, y0, x1, y1, n, r0, r1) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), r = r0 + (r1 - r0) * t;
      hair(layer, ellD(x0 + (x1 - x0) * t + (i % 2 ? 0.6 : -0.6), y0 + (y1 - y0) * t, r, r * 1.2), { k: 0.8 });
    }
  };
  const ahoge = (cx = 31) => hair('hair_front', sm([[cx, 4.6], [cx - 2.4, 1.6], [cx + 0.6, 0.4, 1], [cx - 0.3, 2.6], [cx + 2.6, 4.4]]), { k: 0.5, w: 0.8 });
  const hasAhoge = style !== 'bun';
  let shadow;

  if (dir === 'S') {
    const cape = `M22.5 27L41.5 27Q46.5 50 50 81${scal(50, 14, 81, 6, 2.4)}Q17.5 50 22.5 27Z`;
    add('outfit_back', { d: cape, fill: c.cape, post: `<clipPath id="capeS"><path d="${cape}"/></clipPath><g clip-path="url(#capeS)"><path d="M10 77.2Q32 79.4 54 77.2L54 92L10 92Z" fill="${c.lining}"/>${line('M14 77.4Q32 79.6 50 77.4', 0.8, ink, 0.8)}</g>` + line('M24 32Q22 55 17 78', 0.7, ink, 0.45) + line('M40 32Q42 55 47 78', 0.7, ink, 0.45) });
    // ---- hair_back
    const capS = sm(symList([32, 3.4], [[38, 4.2], [42.2, 8], [43.8, 15], [44.4, 22], [43.4, 27.5, 1], [40.4, 24.5, 1]], [[32, 24, 1]]));
    if (style === 'long') {
      const hbR = [[38, 4.1], [42.4, 7.8], [43.8, 15], [45, 24], [46.3, 35], [47.4, 47.5, 1], [44.4, 43.5, 1], [43.6, 52.5, 1], [40.2, 45, 1]];
      hair('hair_back', sm(symList([32, 3.4], hbR, [[32, 47, 1]])), { post: line('M44 18Q45.6 32 45.4 42', 0.8) + line('M20 18Q18.4 32 18.6 42', 0.8) + line('M42 28Q43.6 38 42.2 46', 0.6, ink, 0.6) + line('M22 28Q20.4 38 21.8 46', 0.6, ink, 0.6) });
    } else {
      if (style === 'pigtails') {
        const t = [[24, 12], [18, 12], [14.6, 20], [14.2, 32], [15.6, 45, 1], [18.4, 34], [20.4, 26], [23.2, 19]];
        hair('hair_back', sm(t), { post: line('M17.4 16Q15.8 28 16.2 38', 0.6, ink, 0.6) });
        hair('hair_back', sm(mirX(t)), { post: line('M46.6 16Q48.2 28 47.8 38', 0.6, ink, 0.6) });
      }
      if (style === 'ponytail') hair('hair_back', sm([[40, 7], [45.5, 9], [49, 18], [49.6, 30], [47.8, 44, 1], [45.4, 33], [43.8, 24], [41.6, 15]]), { post: line('M46 14Q48 26 47 36', 0.6, ink, 0.6) });
      hair('hair_back', capS, { post: line('M43 14Q44 20 43.4 25', 0.6, ink, 0.6) + line('M21 14Q20 20 20.6 25', 0.6, ink, 0.6) });
      if (style === 'bun') hair('hair_back', ellD(32, 5.6, 6.2, 3.8));
    }
    // ---- ears (goblin)
    const earS = [[24.4, 12.6], [15.4, 8.6, 1], [17.4, 15.8], [20.6, 19.6], [24.2, 19.2]];
    skin('ears', sm(earS), { k: 0.8 }); skin('ears', sm(mirX(earS)), { k: 0.8 });
    // ---- outfit
    const legS = [[27.4, 60], [31.2, 60], [31, 86], [27, 86]];
    add('outfit', { d: rp(legS, 1), fill: c.stock, k: 0.6 }); add('outfit', { d: rp(mirX(legS), 1), fill: c.stock, k: 0.6 });
    const bootS = [[26.3, 83], [31.4, 83], [31.7, 88.5], [32.6, 91.4], [31.4, 92.8], [24.4, 92.8], [24.2, 89.6]];
    add('outfit', { d: rp(bootS, 1.1), fill: c.boots, post: line('M26.2 85.6L31.6 85.6', 0.8, gold, 0.95) + dot(28.8, 85.6, 0.8, gold) });
    add('outfit', { d: rp(mirX(bootS), 1.1), fill: c.boots, post: line('M32.4 85.6L37.8 85.6', 0.8, gold, 0.95) + dot(35.2, 85.6, 0.8, gold) });
    add('outfit', { d: `M22.5 57L41.5 57L46 67.2${scal(46, 18, 67.2, 7, 1.7)}Z`, fill: c.cream, post: line('M22 63Q32 66 42 63', 0.6, ink, 0.45) });
    add('outfit', { d: `M25 27.5L39 27.5Q40.3 34 37.6 40.5L37.2 42Q40.5 50 44 58.5L44.8 65${scal(44.8, 19.2, 65, 6, 1.5)}L20 58.5Q23.5 50 26.8 42L26.4 40.5Q23.7 34 25 27.5Z`, fill: c.coat, post: line('M32 43.5L32 64.5', 0.9) + line('M20.8 61.2Q32 63.7 43.2 61.2', 1.25, c.lining, 0.95) + button(28.6, 48) + button(35.4, 48) + button(28.2, 54.5) + button(35.8, 54.5) + line('M27.4 46L27 63', 0.5, ink, 0.35) + line('M36.6 46L37 63', 0.5, ink, 0.35) });
    add('outfit', { d: rp([[26.5, 40], [37.5, 40], [37.7, 43.6], [26.3, 43.6]], 0.8), fill: c.belt, k: 0.8, post: `<path d="${rp([[30.6, 39.5], [33.4, 39.5], [33.4, 44.1], [30.6, 44.1]], 0.5)}" fill="${gold}" stroke="${ink}" stroke-width="${f(iw * 0.8)}"/>` });
    for (const s of [-1, 1]) {
      const X = (x) => (s < 0 ? x : 64 - x);
      add('outfit', { d: rp([[X(25.8), 29], [X(22), 29.3], [X(19.9), 38], [X(19), 49.3], [X(25.3), 50.2], [X(25.8), 40]], 1.6), fill: c.coat, post: line(`M${X(21.8)} 36Q${X(22.2)} 43 ${X(21.6)} 48.4`, 0.55, ink, 0.4) });
      add('outfit', { d: ellD(X(23.3), 31, 3.7, 3.3), fill: c.coat });
      add('outfit', { d: `M${X(18.2)} 49L${X(25.9)} 49.8L${X(25.5)} 52.2${scal(X(25.5), X(18.5), 52.2, 3, 1.4)}Z`, fill: c.cream });
      skin('skin', ellD(X(22.2), 55.6, 2.3, 2.75), { k: 0.8 });
    }
    add('outfit', { d: rp([[25.4, 22.4], [29.2, 25.4], [34.8, 25.4], [38.6, 22.4], [39.6, 29.5], [32, 32], [24.4, 29.5]], 1.2), fill: c.coat, k: 0.8 });
    add('outfit', { d: `M28 30L36 30L36.8 36.2${scal(36.8, 27.2, 36.2, 4, 1.5)}Z`, fill: c.cream, k: 0.8 });
    const b = bow(32, 31.4, 1);
    add('outfit', { d: b.L, fill: c.lining, k: 0.8 }); add('outfit', { d: b.R, fill: c.lining, k: 0.8 });
    add('outfit', { d: `M30.6 33L28.2 39.5L30.8 38L32 33.4Z`, fill: c.lining, k: 0.5 }); add('outfit', { d: `M33.4 33L35.8 39.5L33.2 38L32 33.4Z`, fill: c.lining, k: 0.5 });
    add('outfit', { d: rp([[30.2, 29.9], [33.8, 29.9], [34, 33.1], [30, 33.1]], 1.2), fill: mix(c.lining, '#ffffff', 0.08), k: 0.6 });
    // ---- skin
    skin('skin', rp([[29.4, 20], [34.6, 20], [34.8, 25.6], [29.2, 25.6]], 1), { k: 1.4 });
    const face = sm(faceScale([[32, 6.8], [37.4, 7.6], [40.6, 11], [40.9, 15.5], [39.4, 19.6], [36.2, 22.8], [32, 24.1, 1], [27.8, 22.8], [24.6, 19.6], [23.1, 15.5], [23.4, 11], [26.6, 7.6]]));
    const bangs = sm([[23.4, 13.4], [22.7, 8.8], [26.1, 5.2], [32, 4], [38, 5.2], [41.3, 8.8], [40.8, 13.6], [41, 17.2, 1], [38.4, 10.6, 1], [36.6, 10.9, 1], [34.5, 9, 1], [31.8, 10.7, 1], [29.5, 9, 1], [27.5, 11, 1], [25.6, 10.6, 1], [24.2, 16.2, 1]]);
    skin('skin', face, { k: 0.9, post: castShadow(face, [bangs], 2.4) });
    det('gloss', `<ellipse cx="26.2" cy="16.4" rx="1.2" ry="2.6" fill="#fff" opacity="0.5"/><ellipse cx="20.9" cy="54.6" rx="0.9" ry="1.2" fill="#fff" opacity="0.55"/><ellipse cx="43.1" cy="54.6" rx="0.9" ry="1.2" fill="#fff" opacity="0.55"/>`);
    det('eyes', blush(26.8, 21) + blush(37.2, 21) + eye(28.3, 17.8, -1) + eye(35.7, 17.8, 1) +
      brow('M25.9 13.1Q28.2 11.7 30.6 12.7') + brow('M33.4 12.7Q35.8 11.7 38.1 13.1') +
      `<path d="M30.5 22.5Q32 23.5 33.5 22.5" fill="none" stroke="${ink}" stroke-width="0.95" stroke-linecap="round"/>` + `<path d="M32.1 20.1l0.55 0.9" fill="none" stroke="${ink}" stroke-width="0.6" stroke-linecap="round" opacity="0.7"/>`);
    // ---- hair_front: locks, calota, franja em mechas, ahoge
    const lockPts = style === 'long' ? [[24.5, 12], [22.7, 18], [21.5, 26], [21.6, 34], [22.4, 42, 1], [24.5, 35], [25.7, 27], [26, 19]] : [[24.5, 12], [22.9, 17], [22.3, 22.5], [23, 28.5, 1], [24.9, 23.5], [25.9, 18]];
    hair('hair_front', sm(lockPts), { k: 0.8, post: line(style === 'long' ? 'M23.4 16Q22.8 26 23 36' : 'M23.6 16Q23.4 21 23.6 25', 0.55, ink, 0.55) });
    hair('hair_front', sm(mirX(lockPts)), { k: 0.8, post: line(style === 'long' ? 'M40.6 16Q41.2 26 41 36' : 'M40.4 16Q40.6 21 40.4 25', 0.55, ink, 0.55) });
    if (style === 'braid') braid('hair_front', 22.6, 29, 21.4, 55, 6, 3.2, 2.2);
    hair('hair_front', bangs, { post: hl('M26 8.4Q32 5.4 38 8.4Q32 7.2 26 8.4Z') + line('M32.4 4.8Q31.4 8.8 31.8 12.2', 0.65, ink, 0.7) + line('M37.2 5.6Q36.8 9.6 36.5 12.8', 0.65, ink, 0.7) + line('M27.2 6Q27.6 9.6 27.6 13', 0.65, ink, 0.7) + line('M24.8 9Q24.4 12.4 24.4 15.2', 0.55, ink, 0.55) });
    if (hasAhoge) ahoge(31);
    shadow = [32, 91.6, 16, 4.4];
  } else if (dir === 'E') {
    const cape = `M29 27L35.5 27.5Q36 55 36.5 81${scal(36.5, 13.5, 81, 5, 2.4)}Q14 55 24 33Q26 29 29 27Z`;
    add('outfit_back', { d: cape, fill: c.cape, post: `<clipPath id="capeE"><path d="${cape}"/></clipPath><g clip-path="url(#capeE)"><path d="M8 77.2Q26 79.4 44 77.2L44 92L8 92Z" fill="${c.lining}"/>${line('M13 77.4Q26 79.6 38 77.4', 0.8, ink, 0.8)}</g>` + line('M27 36Q22 58 19 78', 0.7, ink, 0.45) });
    const capE = sm([[35.5, 4.2], [40, 6], [41, 11], [38, 17], [36, 22], [32, 25, 1], [28.6, 28, 1], [26.6, 24.5, 1], [23.4, 28, 1], [20.6, 21], [18.6, 14], [21, 8], [26, 5]]);
    if (style === 'long') {
      const hbR = [[35.5, 4.2], [40, 6], [41, 11], [38, 17], [36.5, 27], [34, 33], [30.5, 38.5, 1], [29, 33], [27, 44, 1], [25, 38], [22.2, 49.5, 1], [20.8, 39, 1], [17, 44, 1], [17.6, 33], [17.2, 24], [19, 14], [23.5, 7]];
      hair('hair_back', sm(hbR), { post: line('M21 14Q18.6 26 19 38', 0.8) + line('M25 14Q22.6 28 23.4 42', 0.6, ink, 0.6) + line('M29 18Q27.6 30 28.6 38', 0.55, ink, 0.55) });
    } else {
      if (style === 'ponytail') hair('hair_back', sm([[24, 8], [18, 10], [13.6, 20], [12.6, 32], [13.8, 45, 1], [16.8, 34], [19.4, 24], [23, 16]]), { post: line('M16.4 16Q14.6 28 15 38', 0.6, ink, 0.6) });
      if (style === 'pigtails') hair('hair_back', sm([[27, 10], [21, 11], [17.4, 20], [17.2, 31], [19, 43, 1], [21.4, 33], [23.2, 25], [26.2, 19]]), { post: line('M20.6 16Q19 28 19.6 36', 0.6, ink, 0.6) });
      if (style === 'braid') braid('hair_back', 24.4, 26, 21.4, 52, 6, 3, 2.1);
      hair('hair_back', capE, { post: line('M21 13Q19.6 19 20.4 24', 0.6, ink, 0.6) + line('M25 8Q22.4 14 23.4 22', 0.6, ink, 0.6) });
      if (style === 'bun') hair('hair_back', ellD(25.6, 7, 5.4, 4.4));
    }
    skin('ears', sm([[31.2, 13.4], [22.4, 8.4, 1], [24.2, 15.4], [27.2, 19.4], [31, 19.2]]), { k: 0.8 });
    add('outfit', { d: rp([[30.4, 60], [36.2, 60], [35.8, 86], [30.2, 86]], 1), fill: c.stock, k: 0.6 });
    add('outfit', { d: rp([[29.6, 83], [35.8, 83], [36, 88], [40.6, 89.3], [41.2, 92.8], [28.8, 92.8], [29.1, 88.6]], 1.1), fill: c.boots, post: line('M29.8 85.8L35.8 85.8', 0.8, gold, 0.95) + dot(32.6, 85.8, 0.8, gold) });
    add('outfit', { d: `M25 57L40 57L44 67.2${scal(44, 21, 67.2, 6, 1.7)}Z`, fill: c.cream });
    add('outfit', { d: `M29.5 27.5L37 27.5Q38.5 34 36.6 40.5L36.2 42Q39.6 50 42.6 58.5L43.4 65${scal(43.4, 21.4, 65, 5, 1.5)}L22 62Q26 50 28.2 42L28 40.5Q27 34 29.5 27.5Z`, fill: c.coat, post: line('M22.4 61.2Q33 63.7 43 61.2', 1.25, c.lining, 0.95) + button(37.6, 48) + button(38.6, 54.5) });
    add('outfit', { d: rp([[28.2, 40], [37.2, 40], [37.4, 43.6], [28, 43.6]], 0.8), fill: c.belt, k: 0.8, post: `<path d="${rp([[34.4, 39.5], [37, 39.5], [37, 44.1], [34.4, 44.1]], 0.5)}" fill="${gold}" stroke="${ink}" stroke-width="${f(iw * 0.8)}"/>` });
    add('outfit', { d: rp([[36.2, 28.8], [31, 29], [30.6, 40], [30.6, 49.3], [37.2, 50.2], [37.4, 40]], 1.6), fill: c.coat, post: line('M33 37Q33.2 43 33.4 48.6', 0.55, ink, 0.4) });
    add('outfit', { d: ellD(34, 31, 3.6, 3.3), fill: c.coat });
    add('outfit', { d: `M30 49L37.6 49.8L37.3 52.2${scal(37.3, 30.2, 52.2, 3, 1.4)}Z`, fill: c.cream });
    skin('skin', ellD(34, 55.6, 2.3, 2.75), { k: 0.8 });
    add('outfit', { d: rp([[30.4, 22.8], [33.4, 25.4], [38, 24.8], [38.4, 29.5], [34, 31.6], [30, 29.8]], 1.2), fill: c.coat, k: 0.8 });
    add('outfit', { d: `M36.6 30L39.6 30.6L39.8 36${scal(39.8, 36.4, 36, 2, 1.4)}Z`, fill: c.cream, k: 0.8 });
    const b = bow(37.4, 31.2, 0.8);
    add('outfit', { d: b.R, fill: c.lining, k: 0.8 }); add('outfit', { d: b.L, fill: c.lining, k: 0.8 });
    add('outfit', { d: rp([[35.8, 30], [38.8, 30], [38.8, 32.8], [35.8, 32.8]], 1.1), fill: mix(c.lining, '#fff', 0.08), k: 0.5 });
    skin('skin', rp([[32.6, 20], [37.2, 20], [37.2, 25.6], [32.6, 25.6]], 1), { k: 1.4 });
    const face = sm([[33, 6.8], [38.8, 7.6], [41.2, 11.2], [41.6, 14.8], [44.2, 18.7, 1], [41.8, 19.8, 1], [42.2, 21.2], [41.4, 23], [41.2, 25.3], [38, 25.7], [34, 24.2], [30.8, 20.8], [29.4, 14], [30.2, 9.6]]);
    const bangs = sm([[29.2, 10], [30.4, 6], [35.5, 4.1], [40, 6.2], [41.7, 10.5], [41.8, 12.8, 1], [39.4, 9.8, 1], [37.6, 11.4, 1], [35.2, 9.4, 1], [33.4, 14.8, 1], [31.4, 10.8, 1], [29.7, 18.5, 1], [28.2, 14]]);
    skin('skin', face, { k: 0.9, post: castShadow(face, [bangs], 2.4) });
    det('gloss', `<ellipse cx="32.2" cy="15.4" rx="1.1" ry="2.4" fill="#fff" opacity="0.5"/><ellipse cx="33.2" cy="54.8" rx="0.9" ry="1.2" fill="#fff" opacity="0.55"/>`);
    det('eyes', blush(37.6, 21.2, 1.7) + eye(38.2, 17.8, -1, 0.82) + brow('M35.6 13.2Q37.9 11.8 40.5 13') +
      `<path d="M40.6 22.8Q41.5 23.4 42.2 22.7" fill="none" stroke="${ink}" stroke-width="0.95" stroke-linecap="round"/>`);
    const lockE = style === 'long' ? [[28.4, 13], [27.2, 22], [27.2, 31], [29, 41, 1], [31.6, 32], [32.6, 24], [31.6, 16]] : [[28.4, 13], [27.4, 19], [27.6, 25.5], [29.2, 31, 1], [31.2, 24.5], [31.6, 17]];
    hair('hair_front', sm(lockE), { k: 0.8, post: line('M29.4 16Q28.2 24 28.6 29', 0.55, ink, 0.55) });
    hair('hair_front', bangs, { post: hl('M31.4 8.2Q36 5.2 40 8.4Q36 7 31.4 8.2Z') + line('M36.4 4.8Q34.8 8.4 35.2 11', 0.65, ink, 0.7) + line('M31.8 7Q31.2 10 31.6 12.6', 0.6, ink, 0.6) + line('M40.2 6.8Q39.2 10 39.5 12.2', 0.6, ink, 0.6) });
    if (hasAhoge) ahoge(34.4);
    shadow = [33, 91.6, 14, 4.2];
  } else {
    // N: costas. Cabelo inteiro em hair_front (sobre a capa); hair_back vazio.
    const legN = [[27.4, 60], [31.2, 60], [31, 86], [27, 86]];
    add('outfit', { d: rp(legN, 1), fill: c.stock, k: 0.6 }); add('outfit', { d: rp(mirX(legN), 1), fill: c.stock, k: 0.6 });
    const bootN = [[26.3, 83], [31.4, 83], [31.7, 89], [31.4, 92.8], [24.4, 92.8], [24.2, 89.6]];
    add('outfit', { d: rp(bootN, 1.1), fill: c.boots }); add('outfit', { d: rp(mirX(bootN), 1.1), fill: c.boots });
    const cape = `M22 27L42 27Q47.4 50 51 81${scal(51, 13, 81, 6, 2.6)}Q16.6 50 22 27Z`;
    add('outfit', { d: cape, fill: c.cape, post: `<clipPath id="capeN"><path d="${cape}"/></clipPath><g clip-path="url(#capeN)"><path d="M10 77.2Q32 79.4 54 77.2L54 92L10 92Z" fill="${c.lining}"/>${line('M13 77.4Q32 79.6 51 77.4', 0.8, ink, 0.8)}</g>` + line('M32 30L32 76', 0.7, ink, 0.4) + line('M25 34Q22.5 56 17.6 78', 0.7, ink, 0.45) + line('M39 34Q41.5 56 46.4 78', 0.7, ink, 0.45) + `<path d="${cross(32, 73, 9, 6.4)}" fill="${gold}" stroke="${ink}" stroke-width="${f(iw * 0.8)}" stroke-linejoin="round"/>` });
    add('outfit', { d: rp([[24.4, 24], [27.6, 25.6], [36.4, 25.6], [39.6, 24], [41, 29.5], [32, 32.4], [23, 29.5]], 1.2), fill: c.cape, k: 0.8 });
    skin('skin', rp([[29.6, 20], [34.4, 20], [34.4, 25.6], [29.6, 25.6]], 1), { k: 1.4 });
    const earN = [[24.2, 13], [15.4, 9, 1], [17.4, 16], [20.6, 19.6], [24.2, 19.2]];
    skin('ears', sm(earN), { k: 0.8 }); skin('ears', sm(mirX(earN)), { k: 0.8 });
    const capN = sm(symList([32, 3.3], [[38.4, 3.9], [42.4, 7.6], [43.8, 15], [44, 23], [43.4, 31, 1], [39.6, 28, 1], [37.4, 33, 1], [34, 28.5, 1]], [[32, 34, 1]]));
    const capLines = line('M32 7Q31 18 32 28', 0.8) + line('M38.6 9Q39.4 20 38.4 29', 0.65, ink, 0.75) + line('M25.4 9Q24.6 20 25.6 29', 0.65, ink, 0.75) + hl('M24 9Q32 4.4 40 9Q32 7 24 9Z');
    if (style === 'long') {
      const hbR = [[38.4, 3.9], [42.4, 7.6], [43.8, 15], [44.2, 24], [45.2, 34], [46.2, 46], [47.2, 57, 1], [43.6, 53, 1], [43, 62.5, 1], [39.4, 55, 1], [37.2, 64.5, 1], [34.4, 56, 1]];
      hair('hair_front', sm(symList([32, 3.3], hbR, [[32, 66, 1]])), { post: line('M32 8Q31 30 32 54', 0.8) + line('M38.6 9Q39.4 30 37.6 58', 0.7, ink, 0.75) + line('M25.4 9Q24.6 30 26.4 58', 0.7, ink, 0.75) + line('M43.4 16Q44 36 43.4 50', 0.6, ink, 0.55) + line('M20.6 16Q20 36 20.6 50', 0.6, ink, 0.55) + hl('M24 9Q32 4.4 40 9Q32 7 24 9Z') });
    } else {
      if (style === 'pigtails') {
        const t = [[24, 11], [17.6, 12], [14.6, 22], [14.4, 33], [15.8, 45, 1], [18.6, 35], [20.8, 27], [23.4, 20]];
        hair('hair_front', sm(t), { post: line('M17.4 16Q15.8 28 16.2 38', 0.6, ink, 0.6) }); hair('hair_front', sm(mirX(t)), { post: line('M46.6 16Q48.2 28 47.8 38', 0.6, ink, 0.6) });
      }
      hair('hair_front', capN, { post: capLines });
      if (style === 'ponytail') hair('hair_front', sm([[29, 11], [27.4, 23], [26.6, 36], [28, 48, 1], [30, 55, 1], [32, 50, 1], [34, 56, 1], [36.6, 47, 1], [37.4, 34], [36.6, 23], [35, 11]]), { post: line('M32 14Q31 32 32 48', 0.7) + line('M29 16Q28 32 29.4 44', 0.55, ink, 0.6) });
      if (style === 'braid') braid('hair_front', 32, 33, 32, 57, 6, 3.6, 2.4);
      if (style === 'bun') hair('hair_front', ellD(32, 5.6, 6.2, 3.8));
    }
    if (hasAhoge) ahoge(31);
    det('gloss', `<ellipse cx="29" cy="12" rx="1.1" ry="2.2" fill="#fff" opacity="0.5"/>`);
    shadow = [32, 91.6, 16, 4.4];
  }
  L.shadow = shadow;
  return L;
}
// ---------------------------------------------------------------- RENDER
function filters(ST) {
  const tur = (o, id) => `<filter id="${id}" x="-6" y="-6" width="76" height="108" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${o.freq}" numOctaves="2" seed="${o.seed}" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="${o.scale}" xChannelSelector="R" yChannelSelector="G" result="d"/>`;
  const g = ST.grain;
  return tur(ST.fo, 'fo') + `</filter>` + tur(ST.ff, 'ff') +
    `<feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="4" result="g"/>` +
    `<feColorMatrix in="g" type="matrix" values="${g} 0 0 0 ${f(1 - g)}  ${g} 0 0 0 ${f(1 - g)}  ${g} 0 0 0 ${f(1 - g)}  0 0 0 0 1" result="g2"/>` +
    `<feBlend in="d" in2="g2" mode="multiply" result="b"/><feComposite in="b" in2="d" operator="in"/></filter>`;
}
// preenchimento + sombra cel + traco fino (body) e contorno grosso (outline) de uma lista de partes
function renderParts(parts, ST, tag = 'a') {
  let outline = '', body = '', uid = 0;
  for (const p of parts) {
    if (!p.d) { body += p.post || ''; continue; }
    if (p.out) outline += `<path d="${p.d}"/>`;
    const id = `cl${tag}${++uid}`;
    let shade = '';
    if (p.k > 0) {
      const s1 = p.sh ?? mix(p.fill, ST.shadeTo, ST.shade[0]), s2 = p.sh ? mix(p.sh, '#000000', 0.15) : mix(p.fill, ST.shadeTo, ST.shade[1]);
      const dx = ST.dx * p.k, dy = ST.dy * p.k;
      shade = ST.bands === 2
        ? `<g clip-path="url(#${id})"><path d="${p.d}" fill="${s2}"/><path d="${p.d}" fill="${s1}" transform="translate(${f(-dx * 2)} ${f(-dy * 2)})"/><path d="${p.d}" fill="${p.fill}" transform="translate(${f(-dx)} ${f(-dy)})"/></g>`
        : `<g clip-path="url(#${id})"><path d="${p.d}" fill="${s1}"/><path d="${p.d}" fill="${p.fill}" transform="translate(${f(-dx * 1.4)} ${f(-dy * 1.4)})"/></g>`;
    }
    body += `<clipPath id="${id}"><path d="${p.d}"/></clipPath><path d="${p.d}" fill="${p.fill}"/>${shade}<path d="${p.d}" fill="none" stroke="${ST.ink}" stroke-width="${f(ST.inW * p.w)}" stroke-linejoin="round"/>${p.post || ''}`;
  }
  const rimW = ST.rim ? ST.outW - 1.7 : 0;
  const ring = `<g filter="url(#fo)" fill="${ST.ink}" stroke="${ST.ink}" stroke-width="${ST.outW}" stroke-linejoin="round" stroke-linecap="round">${outline}</g>` +
    (ST.rim ? `<g filter="url(#fo)" fill="none" stroke="${ST.rim}" stroke-width="${rimW}" stroke-linejoin="round" opacity="0.9">${outline}</g>` : '');
  return { ring: outline ? ring : '', fills: body ? `<g filter="url(#ff)">${body}</g>` : '' };
}
const wrap = (ST, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LW} ${LH}" width="${LW}" height="${LH}"><defs>${filters(ST)}</defs><g transform="translate(${f((LW - 64 * SCALE) / 2)} 0) scale(${SCALE})">${inner}</g></svg>`;
const shadowSvg = (ST, sh) => (ST.bands === 2
  ? `<ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2]}" ry="${sh[3]}" fill="#000" opacity="0.2"/><ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2] * 0.68}" ry="${sh[3] * 0.62}" fill="#000" opacity="0.22"/>`
  : `<ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2]}" ry="${sh[3]}" fill="#000" opacity="0.36"/>`);
// composicao completa (esboco): contorno grosso da uniao atras de tudo, depois as camadas na ordem do jogo
function render(dir, ST, style = 'long') {
  const L = build(dir, ST, style, 'real');
  const parts = ORDER.filter((k) => k !== 'ears' && k !== 'gloss').flatMap((k) => L[k]);
  const r = renderParts(parts, ST);
  return wrap(ST, shadowSvg(ST, L.shadow) + r.ring + r.fills);
}

// ---------------------------------------------------------------- SAIDA
const argv = process.argv.slice(2);
const DIRS = ['S', 'E', 'N'];
const { chromium } = require('playwright');
const browser = await chromium.launch();
const pageCache = {};
const shot = async (svg, scale) => {
  const page = (pageCache[scale] ??= await browser.newPage({ deviceScaleFactor: scale, viewport: { width: LW, height: LH } }));
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  return page.screenshot({ clip: { x: 0, y: 0, width: LW, height: LH }, omitBackground: true });
};
const b64 = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const read = (p) => b64(readFileSync(join(ROOT, 'assets', 'approved', p)));

// ---- (1) piloto: opcao escolhida (1) em S, E, N, 2x e 3x
const ST1 = STYLES[1];
const IMG = {};
for (const d of DIRS) {
  const svg = render(d, ST1);
  const k = d.toLowerCase();
  writeFileSync(join(OUT, `opcao_1_${k}.svg`), svg);
  const p2 = await shot(svg, 2);
  writeFileSync(join(OUT, `opcao_1_${k}.png`), p2);
  IMG[d] = { x2: b64(p2) };
  const p3 = await shot(svg, 3); writeFileSync(join(OUT, `opcao_1_${k}_3x.png`), p3); IMG[d].x3 = b64(p3);
}
{
  const tiles = ['tile/tile_grass_1.png', 'tile/tile_grass_2.png', 'tile/tile_grass_3.png'].map(read);
  const goblin = read('inimigos/goblin_scout.png'), oldPlayer = read('personagem/player_s.png');
  const ox = 128, oy = 168, cells = [];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) cells.push(`<img src="${tiles[(a * 3 + b) % 3]}" style="position:absolute;left:${ox + (b - a) * 64}px;top:${oy + (a + b) * 32}px;z-index:${(a + b) * 10}">`);
  const ent = (a, b, src, w, h, ax, ay) => `<img src="${src}" width="${w}" height="${h}" style="position:absolute;left:${ox + (b - a) * 64 + 64 - ax}px;top:${oy + (a + b) * 32 + 32 - ay}px;z-index:${(a + b) * 10 + 5}">`;
  const scene = `<div style="position:relative;width:384px;height:380px;background:#3a3f4a;overflow:hidden">${cells.join('')}${ent(0, 0, oldPlayer, 128, 192, 64, 184)}${ent(1, 1, IMG.S.x2, PW, PH, PW / 2, 220.8)}${ent(2, 0, goblin, 128, 128, 64, 120)}</div>`;
  const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div id="root" style="padding:14px;width:1360px">
<h2 style="margin:0 0 4px;color:#14121c">Jogador v4: opção 1 (marionete DST), rosto legível, cabelo da v2, contorno ~20% mais fino que a v3, +20% de tamanho (quadro lógico 77x115, PNG 154x230, pés em (77, 220,8))</h2>
<div class="cap" style="margin-bottom:8px">Esboço para aprovação. Nada foi para assets/approved. W = E espelhado.</div>
<div class="row"><div class="col"><div class="cap">S, E, N em 2x (${PW}x${PH})</div><div class="row g0">${DIRS.map((d) => `<div class="cell"><img src="${IMG[d].x2}" width="${PW}" height="${PH}"></div>`).join('')}</div>
<div class="cap" style="margin-top:10px">2x no chão aprovado: jogador atual | novo | goblin atual</div>${scene}</div>
<div class="col"><div class="cap">3x: S e E ao lado do goblin atual (3x)</div><div class="row g0" style="align-items:flex-end"><div class="cell"><img src="${IMG.S.x3}" width="${PW * 1.5}" height="${PH * 1.5}"></div><div class="cell"><img src="${IMG.E.x3}" width="${PW * 1.5}" height="${PH * 1.5}"></div><div class="cell"><img src="${goblin}" width="192" height="192"></div></div></div></div>
<style>.row{display:flex;gap:18px;align-items:flex-start}.g0{gap:0}.col{flex:none}.cell{background:#8d919b}.cap{font:11px sans-serif;color:#14121c;margin-bottom:4px}</style></div></body></html>`;
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1400, height: 800 } });
  await page.setContent(html);
  await page.locator('#root').screenshot({ path: join(ROOT, 'assets', 'sketches', 'personagem_papel_v4.png') });
  await page.close();
}

// ---- (2) camadas tingiveis: contorno grosso assado por camada (so fora das camadas de baixo)
const LAY = join(OUT, 'camadas');
mkdirSync(LAY, { recursive: true });
const NEU_ST = { ...ST1 };
const cvPage = await browser.newPage({ deviceScaleFactor: 1 });
await cvPage.setContent('<html><body></body></html>');
// jobs: [nome do arquivo, camada, estilo de cabelo]
const jobs = [['outfit_back', 'outfit_back'], ['outfit', 'outfit'], ['skin', 'skin'], ['gloss', 'gloss'], ['eyes', 'eyes'], ['ears_goblin', 'ears'],
  ...HAIR_STYLES.flatMap((s) => [[`hair_${s}_back`, 'hair_back', s], [`hair_${s}_front`, 'hair_front', s]])];
const files = {}; // nome_dir -> Buffer
for (const d of DIRS) {
  // renders por (camada, estilo): fills e ring
  const cache = {};
  const layerImgs = async (layer, style) => {
    const key = `${layer}:${layer.startsWith('hair') ? style : '-'}`;
    if (cache[key]) return cache[key];
    const L = build(d, NEU_ST, style ?? 'long', 'neutral');
    const r = renderParts(L[layer], NEU_ST, layer[0]);
    const out = { fills: r.fills ? b64(await shot(wrap(NEU_ST, r.fills), 2)) : null, ring: r.ring ? b64(await shot(wrap(NEU_ST, r.ring), 2)) : null };
    return (cache[key] = out);
  };
  for (const [name, layer, style] of jobs) {
    const lower = ORDER.slice(0, ORDER.indexOf(layer)).filter((l) => l !== 'ears');
    const mine = await layerImgs(layer, style);
    const lows = [];
    for (const l of lower) { const im = await layerImgs(l, l.startsWith('hair') ? style ?? 'long' : undefined); if (im.fills) lows.push(im.fills); }
    const url = await cvPage.evaluate(async ({ mine, lows, PW, PH }) => {
      const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
      const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
      const g = cv.getContext('2d');
      if (mine.ring) {
        g.drawImage(await load(mine.ring), 0, 0);
        g.globalCompositeOperation = 'destination-out';
        for (const l of lows) g.drawImage(await load(l), 0, 0);
        g.globalCompositeOperation = 'source-over';
      }
      if (mine.fills) g.drawImage(await load(mine.fills), 0, 0);
      return cv.toDataURL('image/png');
    }, { mine, lows, PW, PH });
    files[`${name}_${d.toLowerCase()}`] = Buffer.from(url.split(',')[1], 'base64');
  }
}
// W = E espelhado (flip horizontal do quadro PWxPH)
for (const [name] of jobs) {
  const url = await cvPage.evaluate(async ({ src, PW, PH }) => {
    const i = await new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.src = src; });
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
    const g = cv.getContext('2d'); g.translate(PW, 0); g.scale(-1, 1); g.drawImage(i, 0, 0);
    return cv.toDataURL('image/png');
  }, { src: b64(files[`${name}_e`]), PW, PH });
  files[`${name}_w`] = Buffer.from(url.split(',')[1], 'base64');
}
for (const [k, buf] of Object.entries(files)) writeFileSync(join(LAY, `${k}.png`), buf);
console.log('camadas', Object.keys(files).length);

// ---- prova: remonta com tinta por multiplicacao (igual a sprite.tint), pele com alpha no slime
const HC = { rosa: '#dd9fb2', preto: '#3b3752', ruivo: '#b4532f', castanho: '#7a5440', loiro: '#dbbd6a', vinho: '#8e2a4a', original: ST1.c.hair };
const SK = { clara: '#f4e0d2', ebano: '#6e4632', musgo: '#74914c', gelatina: '#6cb2e0', bege: '#deb592', oliva: '#c8976b', original: ST1.c.skin };
const combo = (label, race, skinC, style, hairC) => ({ label, race, skin: SK[skinC], style, hair: HC[hairC] });
const COMBOS = [
  combo('original (cabelo névoa quente, pele #f1d6be), comprido', 'human', 'original', 'long', 'original'),
  combo('cabelo rosa + pele clara, comprido', 'human', 'clara', 'long', 'rosa'),
  combo('preto + ébano, trança', 'human', 'ebano', 'braid', 'preto'),
  combo('goblin musgo + ruivo, coque', 'goblin', 'musgo', 'bun', 'ruivo'),
  combo('slime gelatina + loiro, rabo', 'slime', 'gelatina', 'ponytail', 'loiro'),
  combo('bege + castanho, chiquinhas', 'human', 'bege', 'pigtails', 'castanho'),
  combo('oliva + vinho, curto', 'human', 'oliva', 'short', 'vinho'),
  combo('goblin musgo + preto, comprido', 'goblin', 'musgo', 'long', 'preto'),
];
const dirsP = ['s', 'e', 'n', 'w'];
const spec = COMBOS.map((c2) => ({
  ...c2,
  layers: ORDER.map((z) => {
    if (z === 'ears' && c2.race !== 'goblin') return null;
    if (z === 'gloss' && c2.race !== 'slime') return null;
    const base = z === 'hair_back' ? `hair_${c2.style}_back` : z === 'hair_front' ? `hair_${c2.style}_front` : z === 'ears' ? 'ears_goblin' : z;
    const tint = z === 'skin' || z === 'ears' ? c2.skin : z.startsWith('hair') ? c2.hair : null;
    return { tint, alpha: z === 'skin' && c2.race === 'slime' ? 0.82 : 1, files: dirsP.map((dd) => b64(files[`${base}_${dd}`])) };
  }).filter(Boolean),
}));
const COLS = 4, W = PW, H = PH, LAB = 16, rowsN = Math.ceil(spec.length / COLS), CW = W * 4;
const BAND = 330, BAND1 = 190; // faixas de escala real: 2x (PNG nativo) e 1x (tamanho logico)
const totalH = rowsN * (H + LAB) + BAND + BAND1 + 30;
const tileB = read('tile/tile_grass_1.png'), goblinB = read('inimigos/goblin_scout.png'), oldB = read('personagem/player_s.png');
const pv = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: COLS * CW, height: totalH } });
await pv.setContent('<html><body style="margin:0"><canvas id="c"></canvas></body></html>');
const proof = await pv.evaluate(async ({ spec, COLS, rowsN, W, H, LAB, CW, BAND, BAND1, tileB, goblinB, oldB, PW, PH, totalH }) => {
  const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  const cv = document.getElementById('c'); cv.width = COLS * CW; cv.height = totalH;
  const g = cv.getContext('2d'); g.fillStyle = '#8a8f99'; g.fillRect(0, 0, cv.width, cv.height);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const tmp = document.createElement('canvas'); tmp.width = PW; tmp.height = PH;
  const t = tmp.getContext('2d', { willReadFrequently: true });
  const comp = []; // personagens montados (canvas) na direcao S, para as faixas de escala real
  for (let ci = 0; ci < spec.length; ci++) {
    const ox = (ci % COLS) * CW, oy = Math.floor(ci / COLS) * (H + LAB);
    g.fillStyle = '#14121c'; g.font = '12px sans-serif'; g.fillText(`${ci + 1}. ${spec[ci].label}`, ox + 4, oy + 12);
    for (let d = 0; d < 4; d++) {
      const one = document.createElement('canvas'); one.width = PW; one.height = PH; const og = one.getContext('2d');
      og.fillStyle = 'rgba(0,0,0,0.30)'; og.beginPath(); og.ellipse(PW / 2, 220.8, 34, 9, 0, 0, 7); og.fill();
      for (const L of spec[ci].layers) {
        const img = await load(L.files[d]);
        t.clearRect(0, 0, PW, PH); t.drawImage(img, 0, 0);
        if (L.tint) { const m = hex(L.tint), id = t.getImageData(0, 0, PW, PH), a = id.data; for (let i = 0; i < a.length; i += 4) { a[i] *= m[0]; a[i + 1] *= m[1]; a[i + 2] *= m[2]; } t.putImageData(id, 0, 0); }
        og.globalAlpha = L.alpha; og.drawImage(tmp, 0, 0); og.globalAlpha = 1;
      }
      g.drawImage(one, ox + d * W, oy + LAB);
      if (d === 0) comp.push(one);
    }
  }
  // faixas de escala real: tile aprovado 128x84 (PNG 2x; a 1x o jogo o mostra a 64x42); pes no centro do losango
  const tile = await load(tileB), gob = await load(goblinB), old = await load(oldB);
  const drawBand = async (y0, s, label) => {
    g.fillStyle = '#14121c'; g.font = '13px sans-serif'; g.fillText(label, 6, y0 + 14);
    const cellW = (COLS * CW) / (comp.length + 2);
    const items = [old, ...comp, gob];
    for (let i = 0; i < items.length; i++) {
      const cx = i * cellW + cellW / 2, tx = cx - 64 * s, ty = y0 + 30 + (PH * s) - 32 * s - 100 * s * 0 + 0; // topo do tile
      const feetY = ty + 32 * s;
      g.drawImage(tile, tx, ty, 128 * s, 84 * s);
      const im = items[i];
      if (im === old) g.drawImage(im, cx - 64 * s, feetY - 184 * s, 128 * s, 192 * s);
      else if (im === gob) g.drawImage(im, cx - 64 * s, feetY - 120 * s, 128 * s, 128 * s);
      else g.drawImage(im, cx - (PW / 2) * s, feetY - 220.8 * s, PW * s, PH * s);
    }
  };
  const yb = rowsN * (H + LAB) + 8;
  await drawBand(yb, 1, 'Escala 2x (PNG nativo): jogador atual | 8 combinações | goblin atual, sobre o tile aprovado 128x84');
  await drawBand(yb + BAND, 0.5, 'Escala 1x (tamanho lógico no jogo: personagem 77x115, tile 64x42)');
  return cv.toDataURL('image/png');
}, { spec, COLS, rowsN, W, H, LAB, CW, BAND, BAND1, tileB, goblinB, oldB, PW, PH, totalH });
writeFileSync(join(OUT, 'prova_camadas.png'), Buffer.from(proof.split(',')[1], 'base64'));

writeFileSync(join(LAY, 'README.md'), `# Camadas do jogador em recorte de papel (v4: rosto legível, cabelo da v2, contorno ainda mais fino, +20%) — esboço, não aprovado
- Tamanho: 154×230 px por camada (2×; lógico 77×115, antes 64×96). Pés em (77, 220,8) px = âncora x 0,5, y 0,96 (antes 0,9583). Mesmo quadro e z-order do jogo: outfit_back, hair_back, ears (goblin), outfit, skin, gloss (slime), eyes, hair_front; direções s, e, n, w (= e espelhado). Nomes iguais aos de assets/approved/personagem/camadas/.
- Cabelo (6 estilos: short, long, ponytail, braid, bun, pigtails; desenho da v2), pele e orelhas saem em branco com sombra cinza (cabelo 62%, pele 83%) e traço fino de tinta; o jogo tinge por multiplicação. Roupa, olhos, sobrancelha, boca, blush e brilho têm cor própria.
- Contorno grosso e irregular assado POR CAMADA, em tinta escura: cada camada leva o contorno das suas formas, apagado onde já há preenchimento das camadas de baixo (sem a orelha). Só a silhueta externa fica grossa; a linha cabelo/rosto/roupa fica fina. Tinta multiplicada por qualquer cor segue quase preta.
- Em N o cabelo todo vai em hair_front (hair_back vazio), como no sistema atual. Contorno ~20% mais fino que a v3 (externo 2,9 u e interno 0,8 u, × 1,2; a v3 tinha 3,6 e 1,0).
- Gerado por tools/sketch_sheet/personagem_papel.mjs. Limites: sem laço de nuca em N (não há camada sem tinta acima do cabelo); sem realce de cabelo (multiplicar só escurece); a sobrancelha tem cor fixa, não acompanha o cabelo.
`);
await browser.close();
console.log('ok');
