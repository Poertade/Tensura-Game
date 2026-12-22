// Biblioteca propria (sem navegador, sem dependencias) do esboco "2D chapado": geometria, rasterizador de poligonos, sombra dura por mascara deslocada,
// contorno externo de largura variavel (ideia do EDT/SDF: espessura = f(normal, espessura local, ruido de baixa frequencia)), linhas internas de 1 px,
// reducao 4x -> 1x por votacao de cor (sem antialias interno, so alfa na silhueta), paleta fechada e lint de cores.
import { decodePng, encodePng } from './png_mini.mjs';
export { decodePng, encodePng };

export const SS = 4, W = 128, H = 192, WS = W * SS, HS = H * SS;

// ------------------------------------------------------------------ util
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mixc = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const lumRel = (c) => { const [r, g, b] = typeof c === 'string' ? hex(c) : c; return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
export const contrast = (a, b) => { const x = lumRel(a), y = lumRel(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ geometria (unidades = px do quadro 1x)
// Catmull-Rom -> polilinha. Ponto [x,y,1] = quina (sem suavizar). closed=false: curva aberta.
export function cr(pts, { closed = true, n = 8, k = 1 } = {}) {
  const m = pts.length, out = [];
  const g = (i) => (closed ? pts[((i % m) + m) % m] : pts[Math.max(0, Math.min(m - 1, i))]);
  const segs = closed ? m : m - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    const c1 = p1[2] ? [p1[0], p1[1]] : [p1[0] + ((p2[0] - p0[0]) / 6) * k, p1[1] + ((p2[1] - p0[1]) / 6) * k];
    const c2 = p2[2] ? [p2[0], p2[1]] : [p2[0] - ((p3[0] - p1[0]) / 6) * k, p2[1] - ((p3[1] - p1[1]) / 6) * k];
    for (let s = 0; s < n; s++) {
      const t = s / n, u = 1 - t;
      out.push([u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0], u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1]]);
    }
  }
  if (!closed) out.push([pts[m - 1][0], pts[m - 1][1]]);
  return out;
}
export function ellipse(cx, cy, rx, ry, rot = 0, n = 32) {
  const c = Math.cos(rot), s = Math.sin(rot), out = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry; out.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return out;
}
// poligono com cantos arredondados
export function rpoly(pts, r = 1.2, n = 4) {
  const m = pts.length, out = [];
  for (let i = 0; i < m; i++) {
    const p = pts[(i - 1 + m) % m], c = pts[i], q = pts[(i + 1) % m];
    const v1 = [p[0] - c[0], p[1] - c[1]], v2 = [q[0] - c[0], q[1] - c[1]], l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
    const r1 = Math.min(r, l1 / 2), r2 = Math.min(r, l2 / 2);
    const a = [c[0] + (v1[0] / l1) * r1, c[1] + (v1[1] / l1) * r1], b = [c[0] + (v2[0] / l2) * r2, c[1] + (v2[1] / l2) * r2];
    for (let s = 0; s <= n; s++) { const t = s / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
  }
  return out;
}
// traco com largura (uniao de capsulas); pts = polilinha; w = largura ou funcao (t)=>largura
export function stroke(pts, w = 1, caps = true) {
  const polys = [], L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1] || 1, wf = typeof w === 'function' ? w : () => w;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const wa = wf(L[i] / tot) / 2, wb = wf(L[i + 1] / tot) / 2;
    polys.push([[a[0] + nx * wa, a[1] + ny * wa], [b[0] + nx * wb, b[1] + ny * wb], [b[0] - nx * wb, b[1] - ny * wb], [a[0] - nx * wa, a[1] - ny * wa]]);
    if (caps && wb > 0.25) polys.push(ellipse(b[0], b[1], wb, wb, 0, 10));
  }
  if (caps && pts.length) { const w0 = wf(0) / 2; if (w0 > 0.25) polys.push(ellipse(pts[0][0], pts[0][1], w0, w0, 0, 10)); }
  return polys;
}
// recorta poligono pelo semi-plano y>=y0 (keepBelow) ou y<=y0
export function clipY(poly, y0, keepBelow = true) {
  const inside = (p) => (keepBelow ? p[1] >= y0 : p[1] <= y0), out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) { const t = (y0 - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, y0]); }
  }
  return out;
}
export const mirrorPts = (pts) => pts.map(([x, y, c]) => (c === undefined ? [128 - x, y] : [128 - x, y, c]));

// ------------------------------------------------------------------ rasterizador (nonzero, amostra no centro do pixel a SS x)
export function newMask() { return { d: new Uint8Array(WS * HS), x0: WS, y0: HS, x1: -1, y1: -1 }; }
export function fillPolys(polys, mask = newMask()) {
  const rows = new Map();
  for (let poly of polys) {
    if (poly.length < 3) continue;
    let ar = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; ar += a[0] * b[1] - b[0] * a[1]; }
    if (ar < 0) poly = poly.slice().reverse();
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      let ay = a[1] * SS, by = b[1] * SS; if (ay === by) continue;
      const dir = by > ay ? 1 : -1; let ax = a[0] * SS, bx = b[0] * SS;
      if (ay > by) { [ay, by, ax, bx] = [by, ay, bx, ax]; }
      const r0 = Math.max(0, Math.ceil(ay - 0.5)), r1 = Math.min(HS - 1, Math.ceil(by - 0.5) - 1);
      for (let r = r0; r <= r1; r++) { const t = (r + 0.5 - ay) / (by - ay), x = ax + (bx - ax) * t; let l = rows.get(r); if (!l) rows.set(r, (l = [])); l.push([x, dir]); }
    }
  }
  for (const [r, l] of rows) {
    l.sort((p, q) => p[0] - q[0]);
    let wnd = 0;
    for (let i = 0; i < l.length - 1; i++) {
      wnd += l[i][1];
      if (wnd !== 0) {
        const xa = Math.max(0, Math.ceil(l[i][0] - 0.5)), xb = Math.min(WS - 1, Math.ceil(l[i + 1][0] - 0.5) - 1);
        for (let x = xa; x <= xb; x++) mask.d[r * WS + x] = 1;
        if (xb >= xa) { if (xa < mask.x0) mask.x0 = xa; if (xb > mask.x1) mask.x1 = xb; if (r < mask.y0) mask.y0 = r; if (r > mask.y1) mask.y1 = r; }
      }
    }
  }
  return mask;
}

// ------------------------------------------------------------------ composicao em SS x
// parte: { id, shape:[poly..], fill, shade:{col,dx,dy}, cast:[{from,dx,dy,col}], det:[{shape,col,clip=true}], line:{col,sides:'all'|'br'} }
export function compose(parts, palIdx) {
  const cidx = new Uint8Array(WS * HS), pid = new Uint16Array(WS * HS), masks = new Map();
  parts.forEach((p) => { p._m = fillPolys(p.shape); masks.set(p.id, p._m); });
  parts.forEach((p, n) => {
    const m = p._m, d = m.d, num = n + 1; p._n = num;
    if (m.x1 < 0) return;
    const fc = palIdx[p.fill];
    for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) { const i = y * WS + x; if (d[i]) { cidx[i] = fc; pid[i] = num; } }
    if (p.shade) {
      const sc = palIdx[p.shade.col], dx = Math.round(p.shade.dx * SS), dy = Math.round(p.shade.dy * SS);
      for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) {
        const i = y * WS + x; if (!d[i]) continue;
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= WS || yy >= HS || !d[yy * WS + xx]) cidx[i] = sc;
      }
    }
    for (const c of p.cast ?? []) {
      const o = masks.get(c.from); if (!o || o.x1 < 0) continue;
      const sc = palIdx[c.col], dx = Math.round(c.dx * SS), dy = Math.round(c.dy * SS);
      for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) {
        const i = y * WS + x; if (!d[i]) continue;
        const xx = x - dx, yy = y - dy; // oclusor deslocado para (dx,dy)
        if (xx >= 0 && yy >= 0 && xx < WS && yy < HS && o.d[yy * WS + xx]) cidx[i] = sc;
      }
    }
    for (const dt of p.det ?? []) {
      const dm = fillPolys(dt.shape), clip = dt.clip !== false, c = palIdx[dt.col];
      for (let y = dm.y0; y <= dm.y1; y++) for (let x = dm.x0; x <= dm.x1; x++) {
        const i = y * WS + x; if (!dm.d[i]) continue;
        if (clip && !d[i]) continue;
        cidx[i] = c; if (!clip && !pid[i]) pid[i] = num;
      }
    }
    p._m = null; // libera (mascaras de oclusao continuam em `masks`)
  });
  return { cidx, pid };
}

// ------------------------------------------------------------------ contorno externo variavel
// Para cada pixel de borda q da silhueta: normal (media das posicoes vazias na janela), espessura local (raio de tinta) =
// base(2 a 4 px: mais grosso embaixo/direita) x afilamento por espessura local (pontas finas = tinta mais fina) x ruido de baixa frequencia.
export function outlineMask(pid, opt = {}) {
  const { wMin = 2.0, wMax = 4.0, seed = 1, light = [0.51, 0.86] } = opt;
  const M = (x, y) => (x < 0 || y < 0 || x >= WS || y >= HS ? 0 : pid[y * WS + x] > 0 ? 1 : 0);
  const ink = new Uint8Array(WS * HS), R = 6;
  const ph = (seed * 1.7) % 6.28;
  for (let y = 0; y < HS; y++) for (let x = 0; x < WS; x++) {
    if (!M(x, y)) continue;
    if (M(x - 1, y) && M(x + 1, y) && M(x, y - 1) && M(x, y + 1)) continue;
    let nx = 0, ny = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (!M(x + dx, y + dy)) { nx += dx; ny += dy; }
    const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    // espessura local: marcha para dentro ao longo de -n ate sair (max 14 px SS)
    let th = 0; for (; th < 14; th++) if (!M(Math.round(x - nx * (th + 1)), Math.round(y - ny * (th + 1)))) break;
    const taper = 0.45 + 0.55 * Math.min(1, th / 12);
    const dirf = Math.max(0, Math.min(1, nx * light[0] + ny * light[1]));
    const noise = 1 + 0.13 * Math.sin(x * 0.047 + y * 0.031 + ph) + 0.07 * Math.sin(x * 0.11 - y * 0.083 + 2 * ph);
    const r = (wMin + (wMax - wMin) * dirf) * SS * taper * noise;
    const ri = Math.ceil(r), r2 = r * r;
    for (let dy = -ri; dy <= ri; dy++) { const yy = y + dy; if (yy < 0 || yy >= HS) continue; for (let dx = -ri; dx <= ri; dx++) { if (dx * dx + dy * dy > r2) continue; const xx = x + dx; if (xx < 0 || xx >= WS) continue; ink[yy * WS + xx] = 1; } }
  }
  for (let i = 0; i < ink.length; i++) if (pid[i] > 0) ink[i] = 0;
  return ink;
}

// ------------------------------------------------------------------ reducao SS -> 1x e passes em 1x
// Retorna { cols: Uint8 (indice de paleta por pixel 1x, 0=vazio), alpha: Uint8, pid1: Uint16 (parte por pixel, 0 = tinta externa/vazio) }
export function downsample(cidx, pid, ink, inkIdx, nPal) {
  const cols = new Uint8Array(W * H), alpha = new Uint8Array(W * H), pid1 = new Uint16Array(W * H), cnt = new Uint16Array(nPal + 1);
  const pc = new Map();
  for (let by = 0; by < H; by++) for (let bx = 0; bx < W; bx++) {
    cnt.fill(0); pc.clear(); let cov = 0, nfill = 0;
    for (let y = by * SS; y < by * SS + SS; y++) for (let x = bx * SS; x < bx * SS + SS; x++) {
      const i = y * WS + x;
      if (pid[i]) { cov++; cnt[cidx[i]]++; nfill++; pc.set(pid[i], (pc.get(pid[i]) ?? 0) + 1); } else if (ink[i]) { cov++; cnt[inkIdx]++; }
    }
    if (!cov) continue;
    // moda; empate favorece a tinta
    let best = inkIdx, bc = cnt[inkIdx];
    for (let k = 1; k <= nPal; k++) if (cnt[k] > bc) { bc = cnt[k]; best = k; }
    const o = by * W + bx;
    cols[o] = best; alpha[o] = Math.round((cov / (SS * SS)) * 255);
    if (alpha[o] < 255) cols[o] = inkIdx;
    if (best !== inkIdx && pc.size) { let bp = 0, bn = -1; for (const [k, v] of pc) if (v > bn) { bn = v; bp = k; } pid1[o] = bp; }
  }
  return { cols, alpha, pid1 };
}

// linhas internas de 1 px: pixel da parte A (com `line`) vizinho de pixel da parte B atras de A (B < A), B != 0
export function interiorLines(img, parts, palIdx) {
  const { cols, alpha, pid1 } = img, out = cols.slice();
  const nb = { all: [[1, 0], [-1, 0], [0, 1], [0, -1]], br: [[1, 0], [0, 1]] };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, a = pid1[o]; if (!a || alpha[o] < 255) continue;
    const L = parts[a - 1].line; if (!L) continue;
    for (const [dx, dy] of nb[L.sides ?? 'all']) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const b = pid1[yy * W + xx];
      if (b && b < a && alpha[yy * W + xx] > 0 && !(parts[a - 1].noLineTo ?? []).includes(parts[b - 1].id)) { out[o] = palIdx[L.col]; break; }
    }
  }
  return out;
}

// pipeline completo -> { px: Buffer RGBA 128x192, cols, alpha, palette usada }
export function renderFlat(parts, pal, { stamps = [], shadow = null, seed = 1, outline = {} } = {}) {
  const keys = Object.keys(pal), palIdx = {}; keys.forEach((k, i) => { palIdx[k] = i + 1; });
  const { cidx, pid } = compose(parts, palIdx);
  const ink = outlineMask(pid, { seed, ...outline });
  const img = downsample(cidx, pid, ink, palIdx.ink, keys.length);
  const cols = interiorLines(img, parts, palIdx);
  for (const [x, y, k] of stamps) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const o = y * W + x; if (img.alpha[o] === 255) cols[o] = palIdx[k]; }
  const px = Buffer.alloc(W * H * 4), rgb = keys.map((k) => hex(pal[k]));
  for (let o = 0; o < W * H; o++) {
    let a = img.alpha[o], c = cols[o];
    if (shadow && a < 255) { const dx = (o % W) + 0.5 - shadow.cx, dy = Math.floor(o / W) + 0.5 - shadow.cy; if ((dx * dx) / (shadow.rx * shadow.rx) + (dy * dy) / (shadow.ry * shadow.ry) <= 1) { if (a === 0) { a = shadow.alpha; c = palIdx.ink; } else if (a < shadow.alpha) { a = shadow.alpha; } } }
    if (!a) continue;
    const [r, g, b] = rgb[c - 1]; px[o * 4] = r; px[o * 4 + 1] = g; px[o * 4 + 2] = b; px[o * 4 + 3] = a;
  }
  return { png: encodePng({ w: W, h: H, px }), px };
}

// ------------------------------------------------------------------ lint
export function lintColors(pxBuf, maxColors = 24) {
  const set = new Set(); let semi = 0;
  for (let i = 0; i < pxBuf.length; i += 4) if (pxBuf[i + 3]) { set.add((pxBuf[i] << 16) | (pxBuf[i + 1] << 8) | pxBuf[i + 2]); if (pxBuf[i + 3] < 255) semi++; }
  return { colors: set.size, ok: set.size <= maxColors, semi };
}

// ------------------------------------------------------------------ imagens (painel sem navegador)
export function canvas(w, h, bg = [0, 0, 0, 0]) { const px = Buffer.alloc(w * h * 4); for (let i = 0; i < w * h; i++) { px[i * 4] = bg[0]; px[i * 4 + 1] = bg[1]; px[i * 4 + 2] = bg[2]; px[i * 4 + 3] = bg[3]; } return { w, h, px }; }
export function paste(dst, src, ox, oy, scale = 1, crop = null) {
  const [cx, cy, cw, ch] = crop ?? [0, 0, src.w, src.h];
  for (let y = 0; y < ch * scale; y++) for (let x = 0; x < cw * scale; x++) {
    const dx = ox + x, dy = oy + y; if (dx < 0 || dy < 0 || dx >= dst.w || dy >= dst.h) continue;
    const sx = cx + Math.floor(x / scale), sy = cy + Math.floor(y / scale); if (sx < 0 || sy < 0 || sx >= src.w || sy >= src.h) continue;
    const so = (sy * src.w + sx) * 4, a = src.px[so + 3]; if (!a) continue;
    const d = (dy * dst.w + dx) * 4, af = a / 255;
    for (let k = 0; k < 3; k++) dst.px[d + k] = Math.round(src.px[so + k] * af + dst.px[d + k] * (1 - af));
    dst.px[d + 3] = Math.max(dst.px[d + 3], a);
  }
}
export function loadPng(buf) { return decodePng(buf); }
