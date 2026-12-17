// Biblioteca do estilo recorte de papel (copiada de personagem_papel.mjs, que continua autonomo): utilidades de curvas, estilo 1 e render em 2 passes.
// ---------------------------------------------------------------- UTIL
const f = (n) => +n.toFixed(2);
const hex2 = (h) => { if (h.length === 4) h = '#' + [...h.slice(1)].map((c) => c + c).join(''); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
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
// ---------------------------------------------------------------- RENDER
function filters(ST) {
  const tur = (o, id) => `<filter id="${id}" x="-6" y="-6" width="76" height="108" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${o.freq}" numOctaves="2" seed="${o.seed}" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="${o.scale}" xChannelSelector="R" yChannelSelector="G" result="d"/>`;
  const g = ST.grain;
  return tur(ST.fo, 'fo') + `</filter>` + tur(ST.ff, 'ff') +
    `<feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="4" result="g"/>` +
    `<feColorMatrix in="g" type="matrix" values="${g} 0 0 0 ${f(1 - g)}  ${g} 0 0 0 ${f(1 - g)}  ${g} 0 0 0 ${f(1 - g)}  0 0 0 0 1" result="g2"/>` +
    `<feComposite in="d" in2="g2" operator="arithmetic" k1="1" k2="0" k3="0" k4="0"/></filter>`;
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
  const ring = `<g filter="url(#${ST.ringF || 'fo'})" fill="${ST.ink}" stroke="${ST.ink}" stroke-width="${ST.outW}" stroke-linejoin="round" stroke-linecap="round">${outline}</g>` +
    (ST.rim ? `<g filter="url(#fo)" fill="none" stroke="${ST.rim}" stroke-width="${rimW}" stroke-linejoin="round" opacity="0.9">${outline}</g>` : '');
  return { ring: outline ? ring : '', fills: body ? `<g filter="url(#ff)">${body}</g>` : '' };
}
const wrap = (ST, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LW} ${LH}" width="${LW}" height="${LH}"><defs>${filters(ST)}</defs><g transform="translate(${f((LW - 64 * SCALE) / 2)} 0) scale(${SCALE})">${inner}</g></svg>`;
const shadowSvg = (ST, sh) => (ST.bands === 2
  ? `<ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2]}" ry="${sh[3]}" fill="#000" opacity="0.2"/><ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2] * 0.68}" ry="${sh[3] * 0.62}" fill="#000" opacity="0.22"/>`
  : `<ellipse cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2]}" ry="${sh[3]}" fill="#000" opacity="0.36"/>`);
// composicao completa (esboco): contorno grosso da uniao atras de tudo, depois as camadas na ordem do jogo
export { f, mix, mirX, symList, sm, rp, scal, ellD, strand, mirS, faceScale, filters, renderParts, wrap };
