// Pos-processo local sem GPU: recorta pela caixa do alfa, escala (media por area), ancora nos pes; espelho horizontal.
import { decodePng, encodePng } from '../sketch_sheet/png_mini.mjs';

export function ancorar(pngBuf, w, h, pad) {
  const png = decodePng(pngBuf);
  let x0 = png.w, y0 = png.h, x1 = -1, y1 = -1;
  for (let y = 0; y < png.h; y++) for (let x = 0; x < png.w; x++) if (png.px[(y * png.w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error('imagem sem pixel opaco (recorte falhou?)');
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, s = Math.min((w - 2 * pad) / bw, (h - 2 * pad) / bh);
  const tw = Math.max(1, Math.round(bw * s)), th = Math.max(1, Math.round(bh * s)), ox = Math.round((w - tw) / 2), oy = h - pad - th;
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const sx0 = x0 + x / s, sx1 = x0 + (x + 1) / s, sy0 = y0 + y / s, sy1 = y0 + (y + 1) / s;
    let r = 0, g = 0, b = 0, a = 0, wt = 0;
    for (let yy = Math.floor(sy0); yy < Math.min(png.h, Math.ceil(sy1)); yy++) for (let xx = Math.floor(sx0); xx < Math.min(png.w, Math.ceil(sx1)); xx++) {
      const k = Math.max(0, Math.min(sx1, xx + 1) - Math.max(sx0, xx)) * Math.max(0, Math.min(sy1, yy + 1) - Math.max(sy0, yy));
      const o = (yy * png.w + xx) * 4, al = png.px[o + 3] / 255;
      r += png.px[o] * al * k; g += png.px[o + 1] * al * k; b += png.px[o + 2] * al * k; a += al * k; wt += k;
    }
    const o2 = ((oy + y) * w + ox + x) * 4;
    if (a > 0) { out[o2] = Math.round(r / a); out[o2 + 1] = Math.round(g / a); out[o2 + 2] = Math.round(b / a); out[o2 + 3] = Math.round((a / wt) * 255); }
  }
  return encodePng({ w, h, px: out });
}

export function espelhar(pngBuf) {
  const png = decodePng(pngBuf), px = Buffer.alloc(png.px.length);
  for (let y = 0; y < png.h; y++) for (let x = 0; x < png.w; x++) png.px.copy(px, (y * png.w + x) * 4, (y * png.w + png.w - 1 - x) * 4, (y * png.w + png.w - 1 - x) * 4 + 4);
  return encodePng({ w: png.w, h: png.h, px });
}
