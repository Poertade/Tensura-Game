// Piloto da nova direcao de arte: jogador em "recorte de papel 2D" com desenho anime alto. Sem dependencias novas.
// Uso: node tools/sketch_sheet/personagem_papel.mjs   (precisa de `playwright` resolvivel via require)
// Saida (somente esbocos): assets/sketches/personagem_papel/{opcao_N_{s,e,n}.svg|png, opcao_N_s_3x.png} e assets/sketches/personagem_papel.png
// Quadro logico 64x96 (PNG 2x = 128x192), ancora dos pes em (32,92). W = E espelhado (nao desenhado aqui).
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
const SHEET = join(ROOT, 'assets', 'sketches', 'personagem_papel.png');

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
    ink: '#17101a', outW: 5.4, inW: 1.5, bands: 1, dx: 1.9, dy: 1.2, shadeTo: '#2a1424', shade: [0.34, 0.5],
    grain: 0.07, rim: null,
    fo: { freq: 0.075, scale: 2.7, seed: 3 }, ff: { freq: 0.105, scale: 1.2, seed: 9 },
    c: { coat: '#5c4655', cape: '#352b3d', lining: '#8c3049', hair: '#dad0c8', skin: '#f1d6be', cream: '#e6d9c3', boots: '#3d2f38', stock: '#2e2531', gold: '#d3a74f', iris: '#d9a43e', irisD: '#9c6c25', belt: '#8c3049', blush: '#d07c80' },
  },
  2: {
    nome: 'anime refinado: contorno fino e limpo, cel em 2 faixas, granulado de papel',
    ink: '#14121c', outW: 2.7, inW: 0.8, bands: 2, dx: 1.25, dy: 0.85, shadeTo: '#1b1730', shade: [0.24, 0.42],
    grain: 0.2, rim: '#b9ab98',
    fo: { freq: 0.14, scale: 1.1, seed: 5 }, ff: { freq: 0.16, scale: 0.55, seed: 12 },
    c: { coat: '#434a63', cape: '#2c2540', lining: '#7a1f3a', hair: '#c9d3e6', skin: '#eed3be', cream: '#d9d2c9', boots: '#2b2535', stock: '#252130', gold: '#c9a24b', iris: '#c9a24b', irisD: '#7f5f22', belt: '#7a1f3a', blush: '#c9707c' },
  },
};

// ---------------------------------------------------------------- PARTES (por direcao)
// parte: { d, fill, k (escala da sombra cel, 0 = sem), w (escala do traco fino), post (svg extra por cima), out (false = fora do contorno grosso) }
function build(dir, ST) {
  const c = ST.c, ink = ST.ink, iw = ST.inW;
  const gold = c.gold;
  const line = (d, w = 1, col = ink, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w * iw)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const dot = (x, y, r, fill) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${fill}"/>`;
  const hairD = mix(c.hair, ST.shadeTo, 0.5);
  const parts = [];
  const add = (p) => parts.push({ k: 1, w: 1, out: true, ...p });
  const castShadow = (faceD, casterD, dy, col, op = 0.8) => {
    const id = `cs${castShadow.n = (castShadow.n || 0) + 1}`;
    return `<clipPath id="${id}"><path d="${faceD}"/></clipPath><g clip-path="url(#${id})" opacity="${op}"><path d="${casterD}" transform="translate(0.7 ${dy})" fill="${col}"/></g>`;
  };
  const button = (x, y) => dot(x, y, 1.35, gold) + `<path d="M${x} ${y - 0.85}v1.7M${x - 0.85} ${y}h1.7" stroke="${ink}" stroke-width="0.42" stroke-linecap="round"/>` + `<ellipse cx="${x}" cy="${y}" rx="1.35" ry="1.35" fill="none" stroke="${ink}" stroke-width="0.35" opacity="0.8"/>`;
  // olho grande de anime (o = lado de fora: -1 esquerda, +1 direita; sx = largura relativa)
  const eye = (cx, cy, o, sx = 1) => {
    const rx = 2.7 * sx, ry = 3.35;
    const id = `ey${eye.n = (eye.n || 0) + 1}`;
    return `<clipPath id="${id}"><path d="${ellD(cx, cy + 0.15, rx, ry)}"/></clipPath>` +
      `<path d="${ellD(cx, cy + 0.15, rx, ry)}" fill="#f4efe9"/>` +
      `<g clip-path="url(#${id})"><path d="${ellD(cx + o * 0.15 * sx, cy + 0.5, 2.25 * sx, 3.0)}" fill="${c.irisD}"/>` +
      `<path d="${ellD(cx + o * 0.15 * sx, cy + 1.7, 1.75 * sx, 1.7)}" fill="${c.iris}"/>` +
      `<path d="${ellD(cx + o * 0.1 * sx, cy + 0.6, 0.95 * sx, 1.7)}" fill="${ink}"/></g>` +
      `<path d="${ellD(cx - 0.95 * sx, cy - 1.0, 0.95 * sx, 0.95)}" fill="#fff"/><path d="${ellD(cx + 0.9 * sx, cy + 1.8, 0.45 * sx, 0.45)}" fill="#fff" opacity="0.95"/>` +
      `<path d="M${f(cx - 2.95 * sx)} ${f(cy - 0.4)}Q${f(cx)} ${f(cy - 4.9)} ${f(cx + 2.95 * sx)} ${f(cy - 0.4)}" fill="none" stroke="${ink}" stroke-width="${f(1.25 * Math.max(iw, 0.9) + 0.3)}" stroke-linecap="round"/>` +
      `<path d="M${f(cx + o * 2.7 * sx)} ${f(cy - 0.6)}l${f(o * 1.25)} -1.2" stroke="${ink}" stroke-width="0.8" stroke-linecap="round"/>` +
      `<path d="M${f(cx - 1.9 * sx)} ${f(cy + 3.25)}Q${f(cx)} ${f(cy + 3.9)} ${f(cx + 1.9 * sx)} ${f(cy + 3.25)}" fill="none" stroke="${ink}" stroke-width="0.4" opacity="0.55"/>`;
  };
  const blush = (x, y, rx = 2.1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="1.05" fill="${c.blush}" opacity="0.38"/>`;
  const cross = (x, y, h, w) => `M${f(x - w / 2 * 0.28)} ${f(y - h / 2)}h${f(w * 0.28)}v${f(h * 0.3)}h${f(w * 0.36)}v${f(w * 0.28)}h${f(-w * 0.36)}v${f(h * 0.7 - w * 0.28)}h${f(-w * 0.28)}v${f(-(h * 0.7 - w * 0.28))}h${f(-w * 0.36)}v${f(-w * 0.28)}h${f(w * 0.36)}Z`;
  // laco de gola (vinho) centrado em (x,y)
  const bow = (x, y, s = 1) => {
    const L = `M${x} ${y + 0.6 * s}Q${x - 4.2 * s} ${y - 3 * s} ${x - 6.3 * s} ${y - 0.6 * s}Q${x - 6.8 * s} ${y + 3.2 * s} ${x - 3.6 * s} ${y + 3.6 * s}Q${x - 1.2 * s} ${y + 3.3 * s} ${x} ${y + 1.6 * s}Z`;
    const R = `M${x} ${y + 0.6 * s}Q${x + 4.2 * s} ${y - 3 * s} ${x + 6.3 * s} ${y - 0.6 * s}Q${x + 6.8 * s} ${y + 3.2 * s} ${x + 3.6 * s} ${y + 3.6 * s}Q${x + 1.2 * s} ${y + 3.3 * s} ${x} ${y + 1.6 * s}Z`;
    return { L, R };
  };

  if (dir === 'S') {
    // capa (atras)
    const cape = `M22.5 27L41.5 27Q46.5 50 50 81${scal(50, 14, 81, 6, 2.4)}Q17.5 50 22.5 27Z`;
    const capeClip = `<clipPath id="capeS"><path d="${cape}"/></clipPath>`;
    add({ d: cape, fill: c.cape, post: capeClip + `<g clip-path="url(#capeS)"><path d="M10 77.2Q32 79.4 54 77.2L54 92L10 92Z" fill="${c.lining}"/>${line('M14 77.4Q32 79.6 50 77.4', 0.8, ink, 0.8)}</g>` + line('M24 32Q22 55 17 78', 0.7, ink, 0.45) + line('M40 32Q42 55 47 78', 0.7, ink, 0.45) });
    // cabelo atras (massa)
    const hbR = [[38, 4.1], [42.4, 7.8], [43.8, 15], [45, 24], [46.3, 35], [47.4, 47.5, 1], [44.4, 43.5, 1], [43.6, 52.5, 1], [40.2, 45, 1]];
    const hairBack = sm(symList([32, 3.4], hbR, [[32, 47, 1]]));
    add({ d: hairBack, fill: c.hair, post: line('M44 18Q45.6 32 45.4 42', 0.8) + line('M20 18Q18.4 32 18.6 42', 0.8) + line('M42 28Q43.6 38 42.2 46', 0.6, ink, 0.6) + line('M22 28Q20.4 38 21.8 46', 0.6, ink, 0.6) });
    // pernas, botas
    const legL = rp([[27.4, 60], [31.2, 60], [31, 86], [27, 86]], 1);
    const legR = rp(mirX([[27.4, 60], [31.2, 60], [31, 86], [27, 86]]), 1);
    add({ d: legL, fill: c.stock, k: 0.6 }); add({ d: legR, fill: c.stock, k: 0.6 });
    const bootL = rp([[26.3, 83], [31.4, 83], [31.7, 88.5], [32.6, 91.4], [31.4, 92.8], [24.4, 92.8], [24.2, 89.6]], 1.1);
    const bootR = rp(mirX([[26.3, 83], [31.4, 83], [31.7, 88.5], [32.6, 91.4], [31.4, 92.8], [24.4, 92.8], [24.2, 89.6]]), 1.1);
    add({ d: bootL, fill: c.boots, post: line('M26.2 85.6L31.6 85.6', 0.8, gold, 0.95) + dot(28.8, 85.6, 0.8, gold) });
    add({ d: bootR, fill: c.boots, post: line('M32.4 85.6L37.8 85.6', 0.8, gold, 0.95) + dot(35.2, 85.6, 0.8, gold) });
    // anagua (babado) e saia
    add({ d: `M22.5 57L41.5 57L46 67.2${scal(46, 18, 67.2, 7, 1.7)}Z`, fill: c.cream, post: line('M22 63Q32 66 42 63', 0.6, ink, 0.45) });
    const skirt = `M25 27.5L39 27.5Q40.3 34 37.6 40.5L37.2 42Q40.5 50 44 58.5L44.8 65${scal(44.8, 19.2, 65, 6, 1.5)}L20 58.5Q23.5 50 26.8 42L26.4 40.5Q23.7 34 25 27.5Z`;
    add({ d: skirt, fill: c.coat, post: line('M32 43.5L32 64.5', 0.9) + line('M20.8 61.2Q32 63.7 43.2 61.2', 1.25, c.lining, 0.95) + button(28.6, 48) + button(35.4, 48) + button(28.2, 54.5) + button(35.8, 54.5) + line('M27.4 46L27 63', 0.5, ink, 0.35) + line('M36.6 46L37 63', 0.5, ink, 0.35) });
    // cinto
    add({ d: rp([[26.5, 40], [37.5, 40], [37.7, 43.6], [26.3, 43.6]], 0.8), fill: c.belt, k: 0.8, post: `<path d="${rp([[30.6, 39.5], [33.4, 39.5], [33.4, 44.1], [30.6, 44.1]], 0.5)}" fill="${gold}" stroke="${ink}" stroke-width="${f(iw * 0.8)}"/>` });
    // mangas: ombro bufante, manga, babado do punho, mao
    for (const s of [-1, 1]) {
      const X = (x) => (s < 0 ? x : 64 - x);
      add({ d: rp([[X(25.8), 29], [X(22), 29.3], [X(19.9), 38], [X(19), 49.3], [X(25.3), 50.2], [X(25.8), 40]], 1.6), fill: c.coat, post: line(`M${X(21.8)} 36Q${X(22.2)} 43 ${X(21.6)} 48.4`, 0.55, ink, 0.4) });
      add({ d: ellD(X(23.3), 31, 3.7, 3.3), fill: c.coat });
      add({ d: `M${X(18.2)} 49L${X(25.9)} 49.8L${X(25.5)} 52.2${scal(X(25.5), X(18.5), 52.2, 3, 1.4)}Z`, fill: c.cream });
      add({ d: ellD(X(22.2), 55.6, 2.3, 2.75), fill: c.skin, k: 0.8 });
    }
    // gola alta, jabo e laco
    add({ d: rp([[25.4, 22], [29.2, 25.2], [34.8, 25.2], [38.6, 22], [39.6, 29.5], [32, 32], [24.4, 29.5]], 1.2), fill: c.coat, k: 0.8 });
    add({ d: `M28 30L36 30L36.8 36.2${scal(36.8, 27.2, 36.2, 4, 1.5)}Z`, fill: c.cream, k: 0.8 });
    const b = bow(32, 31.4, 1);
    add({ d: b.L, fill: c.lining, k: 0.8 }); add({ d: b.R, fill: c.lining, k: 0.8 });
    add({ d: `M30.6 33L28.2 39.5L30.8 38L32 33.4Z`, fill: c.lining, k: 0.5 }); add({ d: `M33.4 33L35.8 39.5L33.2 38L32 33.4Z`, fill: c.lining, k: 0.5 });
    add({ d: rp([[30.2, 29.9], [33.8, 29.9], [34, 33.1], [30, 33.1]], 1.2), fill: mix(c.lining, '#ffffff', 0.08), k: 0.6 });
    // pescoco e rosto
    add({ d: rp([[29.4, 20], [34.6, 20], [34.8, 26.5], [29.2, 26.5]], 1), fill: c.skin, k: 1.4, out: true });
    const face = sm([[32, 6.8], [37.4, 7.6], [40.6, 11], [40.9, 15.5], [39.4, 19.6], [36.2, 22.8], [32, 24.1, 1], [27.8, 22.8], [24.6, 19.6], [23.1, 15.5], [23.4, 11], [26.6, 7.6]]);
    const bangs = sm([[23.4, 13.4], [22.7, 8.8], [26.1, 5.2], [32, 4], [38, 5.2], [41.3, 8.8], [40.8, 13.6], [41, 17.2, 1], [38.4, 11.6, 1], [36.6, 13.2, 1], [34.5, 10.4, 1], [31.8, 12.8, 1], [29.5, 10.2, 1], [27.5, 13.4, 1], [25.6, 11.4, 1], [24.2, 16.2, 1]]);
    add({ d: face, fill: c.skin, k: 0.9, post: castShadow(face, bangs, 2.6, mix(c.skin, ST.shadeTo, 0.42)) + blush(27, 19.9) + blush(37, 19.9) + eye(27.9, 16.7, -1) + eye(36.1, 16.7, 1) + line('M30.9 21.1Q32 22 33.1 21.1', 0.8) + line('M32.1 18.9l0.5 0.8', 0.5, ink, 0.55) });
    // cabelo da frente: mechas laterais, franja, ahoge
    const lockL = sm([[24.5, 12], [22.7, 18], [21.5, 26], [21.6, 34], [22.4, 42, 1], [24.5, 35], [25.7, 27], [26, 19]]);
    const lockR = sm(mirX([[24.5, 12], [22.7, 18], [21.5, 26], [21.6, 34], [22.4, 42, 1], [24.5, 35], [25.7, 27], [26, 19]]));
    add({ d: lockL, fill: c.hair, k: 0.8, post: line('M23.4 16Q22.8 26 23 36', 0.55, ink, 0.55) });
    add({ d: lockR, fill: c.hair, k: 0.8, post: line('M40.6 16Q41.2 26 41 36', 0.55, ink, 0.55) });
    add({ d: bangs, fill: c.hair, post: `<path d="M26 8.4Q32 5.4 38 8.4Q32 7.2 26 8.4Z" fill="#fff" opacity="0.5"/>` + line('M32.4 4.8Q31.4 8.8 31.8 12.2', 0.65, ink, 0.7) + line('M37.2 5.6Q36.8 9.6 36.5 12.8', 0.65, ink, 0.7) + line('M27.2 6Q27.6 9.6 27.6 13', 0.65, ink, 0.7) + line('M24.8 9Q24.4 12.4 24.4 15.2', 0.55, ink, 0.55) });
    add({ d: sm([[31, 4.6], [28.6, 1.6], [31.6, 0.4, 1], [30.7, 2.6], [33.6, 4.4]]), fill: c.hair, k: 0.5, w: 0.8 });
    parts.shadow = [32, 91.6, 16, 4.4];
  } else if (dir === 'E') {
    const cape = `M29 27L35.5 27.5Q36 55 36.5 81${scal(36.5, 13.5, 81, 5, 2.4)}Q14 55 24 33Q26 29 29 27Z`;
    add({ d: cape, fill: c.cape, post: `<clipPath id="capeE"><path d="${cape}"/></clipPath><g clip-path="url(#capeE)"><path d="M8 77.2Q26 79.4 44 77.2L44 92L8 92Z" fill="${c.lining}"/>${line('M13 77.4Q26 79.6 38 77.4', 0.8, ink, 0.8)}</g>` + line('M27 36Q22 58 19 78', 0.7, ink, 0.45) });
    const hbR = [[35.5, 4.2], [40, 6], [41, 11], [38, 17], [36.5, 27], [34, 33], [30.5, 38.5, 1], [29, 33], [27, 44, 1], [25, 38], [22.2, 49.5, 1], [20.8, 39, 1], [17, 44, 1], [17.6, 33], [17.2, 24], [19, 14], [23.5, 7]];
    add({ d: sm(hbR), fill: c.hair, post: line('M21 14Q18.6 26 19 38', 0.8) + line('M25 14Q22.6 28 23.4 42', 0.6, ink, 0.6) + line('M29 18Q27.6 30 28.6 38', 0.55, ink, 0.55) });
    const leg = rp([[30.4, 60], [36.2, 60], [35.8, 86], [30.2, 86]], 1);
    add({ d: leg, fill: c.stock, k: 0.6 });
    const boot = rp([[29.6, 83], [35.8, 83], [36, 88], [40.6, 89.3], [41.2, 92.8], [28.8, 92.8], [29.1, 88.6]], 1.1);
    add({ d: boot, fill: c.boots, post: line('M29.8 85.8L35.8 85.8', 0.8, gold, 0.95) + dot(32.6, 85.8, 0.8, gold) });
    add({ d: `M25 57L40 57L44 67.2${scal(44, 21, 67.2, 6, 1.7)}Z`, fill: c.cream });
    const skirt = `M29.5 27.5L37 27.5Q38.5 34 36.6 40.5L36.2 42Q39.6 50 42.6 58.5L43.4 65${scal(43.4, 21.4, 65, 5, 1.5)}L22 62Q26 50 28.2 42L28 40.5Q27 34 29.5 27.5Z`;
    add({ d: skirt, fill: c.coat, post: line('M22.4 61.2Q33 63.7 43 61.2', 1.25, c.lining, 0.95) + button(37.6, 48) + button(38.6, 54.5) });
    add({ d: rp([[28.2, 40], [37.2, 40], [37.4, 43.6], [28, 43.6]], 0.8), fill: c.belt, k: 0.8, post: `<path d="${rp([[34.4, 39.5], [37, 39.5], [37, 44.1], [34.4, 44.1]], 0.5)}" fill="${gold}" stroke="${ink}" stroke-width="${f(iw * 0.8)}"/>` });
    // braco em primeiro plano
    add({ d: rp([[36.2, 28.8], [31, 29], [30.6, 40], [30.6, 49.3], [37.2, 50.2], [37.4, 40]], 1.6), fill: c.coat, post: line('M33 37Q33.2 43 33.4 48.6', 0.55, ink, 0.4) });
    add({ d: ellD(34, 31, 3.6, 3.3), fill: c.coat });
    add({ d: `M30 49L37.6 49.8L37.3 52.2${scal(37.3, 30.2, 52.2, 3, 1.4)}Z`, fill: c.cream });
    add({ d: ellD(34, 55.6, 2.3, 2.75), fill: c.skin, k: 0.8 });
    // gola, jabo, laco
    add({ d: rp([[30.4, 22.5], [33.4, 25], [38, 24.6], [38.4, 29.5], [34, 31.6], [30, 29.8]], 1.2), fill: c.coat, k: 0.8 });
    add({ d: `M36.6 30L39.6 30.6L39.8 36${scal(39.8, 36.4, 36, 2, 1.4)}Z`, fill: c.cream, k: 0.8 });
    const b = bow(37.4, 31.2, 0.8);
    add({ d: b.R, fill: c.lining, k: 0.8 }); add({ d: b.L, fill: c.lining, k: 0.8 });
    add({ d: rp([[35.8, 30], [38.8, 30], [38.8, 32.8], [35.8, 32.8]], 1.1), fill: mix(c.lining, '#fff', 0.08), k: 0.5 });
    add({ d: rp([[32.6, 20], [37.2, 20], [37.2, 26], [32.6, 26]], 1), fill: c.skin, k: 1.4 });
    const face = sm([[33, 7], [38.2, 7.8], [40.6, 11.2], [40.9, 14.8], [43.4, 18.3, 1], [41.1, 19.3, 1], [41.6, 20.6], [40.8, 22.2], [40.5, 24.5], [37.8, 25], [34.2, 23.6], [31.2, 20.6], [30, 14], [30.6, 9.6]]);
    const bangs = sm([[29.2, 10], [30.4, 6], [35.5, 4.1], [40, 6.2], [41.7, 10.5], [41.8, 13.5, 1], [39.4, 11, 1], [37.6, 13.6, 1], [35.2, 10.6, 1], [33.4, 14.8, 1], [31.4, 11.4, 1], [29.7, 18.5, 1], [28.2, 14]]);
    add({ d: face, fill: c.skin, k: 0.9, post: castShadow(face, bangs, 2.6, mix(c.skin, ST.shadeTo, 0.42)) + blush(37.2, 20.2, 1.7) + eye(37.9, 16.6, -1, 0.82) + line('M40.1 21.7Q41 22.3 41.6 21.6', 0.7) + line('M41 19.2l0.5 0.1', 0.4, ink, 0.5) });
    add({ d: sm([[28.4, 13], [27.2, 22], [27.2, 31], [29, 41, 1], [31.6, 32], [32.6, 24], [31.6, 16]]), fill: c.hair, k: 0.8, post: line('M29.4 16Q28.2 28 29 37', 0.55, ink, 0.55) });
    add({ d: bangs, fill: c.hair, post: `<path d="M31.4 8.2Q36 5.2 40 8.4Q36 7 31.4 8.2Z" fill="#fff" opacity="0.5"/>` + line('M36.4 4.8Q34.8 8.4 35.2 11', 0.65, ink, 0.7) + line('M31.8 7Q31.2 10 31.6 12.6', 0.6, ink, 0.6) + line('M40.2 6.8Q39.2 10 39.5 12.2', 0.6, ink, 0.6) });
    add({ d: sm([[34.4, 4.6], [32.2, 1.4], [35.2, 0.4, 1], [34.1, 2.6], [37, 4.4]]), fill: c.hair, k: 0.5, w: 0.8 });
    parts.shadow = [33, 91.6, 14, 4.2];
  } else {
    // N: costas
    const legL = rp([[27.4, 60], [31.2, 60], [31, 86], [27, 86]], 1);
    add({ d: legL, fill: c.stock, k: 0.6 }); add({ d: rp(mirX([[27.4, 60], [31.2, 60], [31, 86], [27, 86]]), 1), fill: c.stock, k: 0.6 });
    add({ d: rp([[26.3, 83], [31.4, 83], [31.7, 89], [31.4, 92.8], [24.4, 92.8], [24.2, 89.6]], 1.1), fill: c.boots });
    add({ d: rp(mirX([[26.3, 83], [31.4, 83], [31.7, 89], [31.4, 92.8], [24.4, 92.8], [24.2, 89.6]]), 1.1), fill: c.boots });
    const cape = `M22 27L42 27Q47.4 50 51 81${scal(51, 13, 81, 6, 2.6)}Q16.6 50 22 27Z`;
    add({ d: cape, fill: c.cape, post: `<clipPath id="capeN"><path d="${cape}"/></clipPath><g clip-path="url(#capeN)"><path d="M10 77.2Q32 79.4 54 77.2L54 92L10 92Z" fill="${c.lining}"/>${line('M13 77.4Q32 79.6 51 77.4', 0.8, ink, 0.8)}</g>` + line('M32 30L32 76', 0.7, ink, 0.4) + line('M25 34Q22.5 56 17.6 78', 0.7, ink, 0.45) + line('M39 34Q41.5 56 46.4 78', 0.7, ink, 0.45) + `<path d="${cross(32, 70, 10, 7)}" fill="${gold}" stroke="${ink}" stroke-width="${f(iw * 0.8)}" stroke-linejoin="round"/>` });
    add({ d: rp([[24.4, 24], [27.6, 25.6], [36.4, 25.6], [39.6, 24], [41, 29.5], [32, 32.4], [23, 29.5]], 1.2), fill: c.cape, k: 0.8 });
    const hbR = [[38.4, 3.9], [42.4, 7.6], [43.8, 15], [44.2, 24], [45.2, 34], [46.2, 46], [47.2, 57, 1], [43.6, 53, 1], [43, 62.5, 1], [39.4, 55, 1], [37.2, 64.5, 1], [34.4, 56, 1]];
    const hairN = sm(symList([32, 3.3], hbR, [[32, 66, 1]]));
    add({ d: hairN, fill: c.hair, post: line('M32 8Q31 30 32 54', 0.8) + line('M38.6 9Q39.4 30 37.6 58', 0.7, ink, 0.75) + line('M25.4 9Q24.6 30 26.4 58', 0.7, ink, 0.75) + line('M43.4 16Q44 36 43.4 50', 0.6, ink, 0.55) + line('M20.6 16Q20 36 20.6 50', 0.6, ink, 0.55) + `<path d="M24 9Q32 4.4 40 9Q32 7 24 9Z" fill="#fff" opacity="0.5"/>` });
    const b = bow(32, 27.6, 1.05);
    add({ d: b.L, fill: c.lining, k: 0.8 }); add({ d: b.R, fill: c.lining, k: 0.8 });
    add({ d: `M30.6 29.4L28 36L30.8 34.8L32 29.8Z`, fill: c.lining, k: 0.5 }); add({ d: `M33.4 29.4L36 36L33.2 34.8L32 29.8Z`, fill: c.lining, k: 0.5 });
    add({ d: rp([[30.2, 26.2], [33.8, 26.2], [34, 29.4], [30, 29.4]], 1.2), fill: mix(c.lining, '#fff', 0.08), k: 0.6 });
    add({ d: sm([[31, 4.6], [28.6, 1.6], [31.6, 0.4, 1], [30.7, 2.6], [33.6, 4.4]]), fill: c.hair, k: 0.5, w: 0.8 });
    parts.shadow = [32, 91.6, 16, 4.4];
  }
  return parts;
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
function render(dir, ST) {
  const parts = build(dir, ST);
  const sh = parts.shadow;
  const sc1 = mix('#000000', '#000000', 0);
  let outline = '', body = '';
  for (const p of parts) if (p.out) outline += `<path d="${p.d}"/>`;
  const rimW = ST.rim ? ST.outW - 1.7 : 0;
  const ol = `<g filter="url(#fo)" fill="${ST.ink}" stroke="${ST.ink}" stroke-width="${ST.outW}" stroke-linejoin="round" stroke-linecap="round">${outline}</g>` +
    (ST.rim ? `<g filter="url(#fo)" fill="none" stroke="${ST.rim}" stroke-width="${rimW}" stroke-linejoin="round" opacity="0.9">${outline}</g>` : '');
  let uid = 0;
  for (const p of parts) {
    const id = `cl${++uid}`;
    let shade = '';
    if (p.k > 0) {
      const s1 = mix(p.fill, ST.shadeTo, ST.shade[0]), s2 = mix(p.fill, ST.shadeTo, ST.shade[1]);
      const dx = ST.dx * p.k, dy = ST.dy * p.k;
      if (ST.bands === 2) {
        shade = `<g clip-path="url(#${id})"><path d="${p.d}" fill="${s2}"/><path d="${p.d}" fill="${s1}" transform="translate(${f(-dx * 2)} ${f(-dy * 2)})"/><path d="${p.d}" fill="${p.fill}" transform="translate(${f(-dx)} ${f(-dy)})"/></g>`;
      } else {
        shade = `<g clip-path="url(#${id})"><path d="${p.d}" fill="${s1}"/><path d="${p.d}" fill="${p.fill}" transform="translate(${f(-dx * 1.4)} ${f(-dy * 1.4)})"/></g>`;
      }
    }
    body += `<clipPath id="${id}"><path d="${p.d}"/></clipPath><path d="${p.d}" fill="${p.fill}"/>${shade}` +
      `<path d="${p.d}" fill="none" stroke="${ST.ink}" stroke-width="${f(ST.inW * p.w)}" stroke-linejoin="round"/>${p.post || ''}`;
  }
  const shadow = ST.bands === 2
    ? `<ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2]}" ry="${sh[3]}" fill="#000" opacity="0.2"/><ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2] * 0.68}" ry="${sh[3] * 0.62}" fill="#000" opacity="0.22"/>`
    : `<ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2]}" ry="${sh[3]}" fill="#000" opacity="0.36"/>`;
  void sc1;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 96" width="64" height="96"><defs>${filters(ST)}</defs>${shadow}${ol}<g filter="url(#ff)">${body}</g></svg>`;
}

// ---------------------------------------------------------------- SAIDA
mkdirSync(OUT, { recursive: true });
const DIRS = ['S', 'E', 'N'];
const { chromium } = require('playwright');
const browser = await chromium.launch();
const shot = async (svg, scale) => {
  const page = await browser.newPage({ deviceScaleFactor: scale, viewport: { width: 64, height: 96 } });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: 64, height: 96 }, omitBackground: true });
  await page.close();
  return buf;
};
const b64 = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const IMG = {};
for (const [n, ST] of Object.entries(STYLES)) {
  IMG[n] = {};
  for (const d of DIRS) {
    const svg = render(d, ST);
    const k = d.toLowerCase();
    writeFileSync(join(OUT, `opcao_${n}_${k}.svg`), svg);
    const p2 = await shot(svg, 2);
    writeFileSync(join(OUT, `opcao_${n}_${k}.png`), p2);
    IMG[n][d] = { x2: b64(p2) };
    if (d !== 'N') { const p3 = await shot(svg, 3); writeFileSync(join(OUT, `opcao_${n}_${k}_3x.png`), p3); IMG[n][d].x3 = b64(p3); }
  }
}

const read = (p) => b64(readFileSync(join(ROOT, 'assets', 'approved', p)));
const tiles = ['tile/tile_grass_1.png', 'tile/tile_grass_2.png', 'tile/tile_grass_3.png'].map(read);
const goblin = read('inimigos/goblin_scout.png'), oldPlayer = read('personagem/player_s.png');
// mini campo isometrico 3x3 (tiles 128x84, passo (b-a)*64, (a+b)*32); entidades com pes no centro do losango (64,32)
function scene(n) {
  const ox = 128, oy = 168, cells = [];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
    const x = ox + (b - a) * 64, y = oy + (a + b) * 32;
    cells.push({ z: (a + b) * 10, html: `<img src="${tiles[(a * 3 + b) % 3]}" style="position:absolute;left:${x}px;top:${y}px;z-index:${(a + b) * 10}">` });
  }
  const ent = (a, b, src, w, h, ax, ay) => { const x = ox + (b - a) * 64 + 64 - ax, y = oy + (a + b) * 32 + 32 - ay; return `<img src="${src}" width="${w}" height="${h}" style="position:absolute;left:${x}px;top:${y}px;z-index:${(a + b) * 10 + 5}">`; };
  const ents = ent(0, 0, oldPlayer, 128, 192, 64, 184) + ent(1, 1, IMG[n].S.x2, 128, 192, 64, 184) + ent(2, 0, goblin, 128, 128, 64, 120);
  return `<div style="position:relative;width:384px;height:380px;background:#3a3f4a;overflow:hidden">${cells.map((c) => c.html).join('')}${ents}</div>`;
}
const card = (n) => `<div class="card"><div class="n">${n}</div><div class="t">${STYLES[n].nome}</div>
<div class="row"><div class="col"><div class="cap">S, E, N em 2x (128x192)</div><div class="row g0">${DIRS.map((d) => `<div class="cell"><img src="${IMG[n][d].x2}" width="128" height="192"></div>`).join('')}</div></div>
<div class="col"><div class="cap">2x no chão aprovado: jogador atual | novo | goblin atual</div>${scene(n)}</div>
<div class="col"><div class="cap">S e E ampliados 3x</div><div class="row g0">${['S', 'E'].map((d) => `<div class="cell"><img src="${IMG[n][d].x3}" width="192" height="288"></div>`).join('')}</div></div></div></div>`;
const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div id="root" style="padding:14px;width:1500px">
<h2 style="margin:0 0 4px;color:#14121c">Piloto: jogador em recorte de papel 2D com anime alto (quadro 64x96, âncora (32,92))</h2>
<div class="cap" style="margin-bottom:8px">Esboço para aprovação. Nada foi para assets/approved. W = E espelhado. Sem texto nos sprites.</div>
${card(1)}<div style="height:12px"></div>${card(2)}
<style>.card{background:#a7abb4;border:2px solid #14121c;padding:10px;position:relative}
.n{position:absolute;top:-2px;left:-2px;background:#14121c;color:#fff;font:bold 22px sans-serif;padding:2px 12px}
.t{margin:0 0 8px 44px;font:bold 14px sans-serif;color:#14121c}
.row{display:flex;gap:18px;align-items:flex-start}.g0{gap:0}.col{flex:none}
.cell{background:#8d919b}.cap{font:11px sans-serif;color:#14121c;margin-bottom:4px}</style></div></body></html>`;
const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1540, height: 900 } });
await page.setContent(html);
await page.locator('#root').screenshot({ path: SHEET });
await browser.close();
console.log('ok', SHEET);
