#!/usr/bin/env python3
"""Remove o contorno escuro da face de cima dos tiles de chao e blocos altos (PNG 2x).

Com --flatten tambem tira o sombreado em "pirâmide" (centro claro, bordas escuras) da face: subtrai a luz de baixa frequencia e
mantem o desenho fino (folhas, pedras), de modo que os tiles vizinhos se emendam sem grade visivel.
Para cada pixel da faixa de borda (largura em px do PNG), copia a cor de um ponto mais para dentro, na mesma direcao a partir do centro
do losango. Mantem alfa e as laterais (escondidas pelos vizinhos). Uso:
  python3 tools/strip_tile_border/strip.py [--width 5] [--dry out_dir] arquivo.png ...
Sem --dry sobrescreve os arquivos (os originais ficam no git).
"""
import argparse, math, os, sys
import numpy as np
from PIL import Image

W, HS, CX, CY = 128, (84, 124), 64.0, 32.0  # tile 2x (chao 84 px; bloco alto 124 px): face de cima = losango 128x64 centrado em (64, 32)
NORM_PX = 1.0 / math.hypot(1 / 64, 1 / 32)  # px por unidade de norma L1 (distancia perpendicular a aresta)

def blur(ch: np.ndarray, sigma: float) -> np.ndarray:
    r = int(sigma * 3); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    pad = np.pad(ch.astype(np.float32), r, mode="constant")
    pad = np.apply_along_axis(lambda v: np.convolve(v, k, mode="same"), 0, pad)
    pad = np.apply_along_axis(lambda v: np.convolve(v, k, mode="same"), 1, pad)
    return pad[r:-r, r:-r]

def strip(im: Image.Image, width: float, flatten: float = 0) -> Image.Image:
    a = np.array(im.convert("RGBA")).astype(np.float32)
    h, w = a.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w]
    dx, dy = xs + 0.5 - CX, ys + 0.5 - CY
    n = np.abs(dx) / 64 + np.abs(dy) / 32          # 1 = aresta da face
    band = n > 1 - width / NORM_PX
    face = n <= 1.0
    target = 1 - (width + 1.5) / NORM_PX            # onde amostrar: logo depois da borda
    s = np.where(n > 0, target / np.maximum(n, 1e-6), 1.0)
    sx = np.clip(np.round(CX + dx * s - 0.5), 0, w - 1).astype(int)
    sy = np.clip(np.round(CY + dy * s - 0.5), 0, h - 1).astype(int)
    out = a.copy()
    m = band & face
    out[m, :3] = a[sy[m], sx[m], :3]
    if flatten > 0:
        f = face.astype(np.float32); den = np.maximum(blur(f, flatten), 1e-3)
        for c in range(3):
            ch = out[..., c]
            low = blur(ch * f, flatten) / den
            mean = ch[face].mean()
            out[..., c] = np.where(face, np.clip(ch - low + mean, 0, 255), ch)
    return Image.fromarray(out.astype(np.uint8), "RGBA")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("files", nargs="+"); ap.add_argument("--width", type=float, default=5); ap.add_argument("--flatten", type=float, default=0, help="sigma (px) do desfoque da luz de baixa frequencia; 0 = nao achata"); ap.add_argument("--dry")
    args = ap.parse_args()
    for f in args.files:
        im = Image.open(f)
        if im.size[0] != W or im.size[1] not in HS: print("pulado (nao e tile de chao):", f, im.size, file=sys.stderr); continue
        res = strip(im, args.width, args.flatten)
        dst = os.path.join(args.dry, os.path.basename(f)) if args.dry else f
        if args.dry: os.makedirs(args.dry, exist_ok=True)
        res.save(dst)
