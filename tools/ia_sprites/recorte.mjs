// Recorte de fundo em Node puro com BiRefNet (ONNX, CPU): sem Python, sem GPU, funciona em Windows.
// Mesmo pre/pos-processamento do rembg (MIT): 1024x1024, normalizacao ImageNet, sigmoide, min-max.
// Dependencia: onnxruntime-node (MIT), instalada so na pasta do kit (npm install dentro de tools/ia_sprites).
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng } from '../sketch_sheet/png_mini.mjs';

export const MODELO_URL = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx';

export async function baixarModelo(dest) {
  if (fs.existsSync(dest)) return dest;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const r = await fetch(MODELO_URL, { redirect: 'follow' });
  if (!r.ok) throw new Error(`download do modelo falhou: ${r.status}`);
  fs.writeFileSync(dest + '.part', Buffer.from(await r.arrayBuffer()));
  fs.renameSync(dest + '.part', dest);
  return dest;
}

const bilinear = (src, sw, sh, ch, dw, dh) => {
  const out = new Float32Array(dw * dh * ch);
  for (let y = 0; y < dh; y++) {
    const fy = Math.max(0, Math.min(sh - 1, (y + 0.5) * sh / dh - 0.5)), y0 = Math.floor(fy), y1 = Math.min(sh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < dw; x++) {
      const fx = Math.max(0, Math.min(sw - 1, (x + 0.5) * sw / dw - 0.5)), x0 = Math.floor(fx), x1 = Math.min(sw - 1, x0 + 1), tx = fx - x0;
      for (let c = 0; c < ch; c++) {
        const a = src[(y0 * sw + x0) * ch + c], b = src[(y0 * sw + x1) * ch + c], d = src[(y1 * sw + x0) * ch + c], e = src[(y1 * sw + x1) * ch + c];
        out[(y * dw + x) * ch + c] = (a * (1 - tx) + b * tx) * (1 - ty) + (d * (1 - tx) + e * tx) * ty;
      }
    }
  }
  return out;
};

let sessao = null;
export async function recortar(pngBuf, modeloPath) {
  const ort = await import('onnxruntime-node').catch(() => { throw new Error('falta onnxruntime-node: rode "npm install" dentro de tools/ia_sprites'); });
  sessao ||= await ort.InferenceSession.create(modeloPath);
  const png = decodePng(pngBuf), N = 1024;
  const rgb = new Float32Array(png.w * png.h * 3);
  for (let i = 0; i < png.w * png.h; i++) { rgb[i * 3] = png.px[i * 4]; rgb[i * 3 + 1] = png.px[i * 4 + 1]; rgb[i * 3 + 2] = png.px[i * 4 + 2]; }
  const small = bilinear(rgb, png.w, png.h, 3, N, N);
  let mx = 1e-6; for (const v of small) if (v > mx) mx = v;
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  const t = new Float32Array(3 * N * N);
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) t[c * N * N + i] = (small[i * 3 + c] / mx - mean[c]) / std[c];
  const out = await sessao.run({ [sessao.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, N, N]) });
  const o = out[sessao.outputNames[0]].data; // [1,1,N,N]
  const m = new Float32Array(N * N); let lo = 1e9, hi = -1e9;
  for (let i = 0; i < N * N; i++) { m[i] = 1 / (1 + Math.exp(-o[i])); if (m[i] < lo) lo = m[i]; if (m[i] > hi) hi = m[i]; }
  for (let i = 0; i < N * N; i++) m[i] = (m[i] - lo) / (hi - lo || 1);
  const full = bilinear(m, N, N, 1, png.w, png.h);
  const px = Buffer.from(png.px);
  for (let i = 0; i < png.w * png.h; i++) px[i * 4 + 3] = Math.max(0, Math.min(255, Math.round(full[i] * 255)));
  return encodePng({ w: png.w, h: png.h, px });
}
