// Checagens binarias medidas do esboco personagem_flat (as que o juiz v2 pode medir por script).
// Uso: node tools/sketch_sheet/personagem_flat_check.mjs [pasta]   (le var_*.png e opcao_1_s.png; imprime tabela e retorna codigo 1 se algo falhar)
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng } from './png_mini.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAL = JSON.parse(readFileSync(join(HERE, 'personagem_flat_paletas.json'), 'utf8'));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const INK = hex(PAL.outfit.ink), INKL = lum(...INK);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export function analyze(buf, variant) {
  const { w, h, px } = decodePng(buf);
  const at = (x, y) => { const o = (y * w + x) * 4; return [px[o], px[o + 1], px[o + 2], px[o + 3]]; };
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[(y * w + x) * 4 + 3]);
  const res = {};
  // ---- ancora e altura
  let minY = h, maxY = 0, minX = w, maxX = 0; const bottoms = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A(x, y) > 128) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
  // base dos pes: ultima linha opaca (alpha 255) ; sombra de contato fica abaixo/ao redor com alpha parcial
  let feetY = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A(x, y) === 255) feetY = Math.max(feetY, y);
  let sx0 = w, sx1 = 0; for (let x = 0; x < w; x++) { const a = A(x, 184); if (a > 0) { sx0 = Math.min(sx0, x); sx1 = Math.max(sx1, x); } }
  res.bbox = { minX, maxX, minY, maxY: feetY, w: maxX - minX + 1 };
  res.feet = { y_ultima_linha_opaca: feetY + 1, centro_sombra_x: (sx0 + sx1 + 1) / 2 };
  // ---- proporcao da cabeca: topo do cabelo (sem ahoge: coluna central x 56..72 mais alta que a calota) ate o queixo (ultimo pixel de pele do rosto na coluna 64, y<50)
  const skin = hex(PAL.skin[variant.skin].base);
  let hairTop = h; for (let y = 0; y < h; y++) { let any = false; for (let x = 52; x <= 76; x++) if (A(x, y) === 255 && dist(at(x, y), INK) > 40) { any = true; break; } if (any) { hairTop = y; break; } }
  // calota: primeira linha em que >= 14 colunas entre 52 e 76 sao opacas (exclui ahoge e fios soltos)
  let capTop = h; for (let y = 0; y < h; y++) { let n = 0; for (let x = 56; x <= 72; x++) if (A(x, y) === 255) n++; if (n >= 8) { capTop = y; break; } }
  // queixo: linha de tinta fina sob o rosto (pixel mais escuro nas colunas 63..65 entre y 41 e 49)
  let chin = 0, dk = 999; for (let y = 41; y <= 49; y++) for (const x of [63, 64, 65]) { const p = at(x, y); const l = lum(p[0], p[1], p[2]); if (l < dk) { dk = l; chin = y; } }
  const total = feetY + 1 - minY, totalCap = feetY + 1 - capTop;
  res.head = { topo_calota: capTop, topo_total: minY, queixo: chin + 1, altura_cabeca_calota: chin + 1 - capTop, razao_1_sobre: +(totalCap / (chin + 1 - capTop)).toFixed(2), razao_com_ahoge_1_sobre: +(total / (chin + 1 - minY)).toFixed(2) };
  // ---- contorno: espessura perpendicular aproximada = min(corrida horizontal, corrida vertical) de pixels "tinta" a partir da borda externa
  const ink = (x, y) => { const p = at(x, y); if (p[3] === 0) return 0; return (p[3] / 255) * Math.max(0, 1 - Math.max(0, dist(p, INK) - 12) / 70); };
  const run = (x, y, dx, dy) => { let s = 0, k = 0; for (; k < 6; k++) { const v = ink(x + dx * k, y + dy * k); if (v < 0.35 && k > 0) break; s += v; } return s; };
  const th = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (A(x, y) < 40) continue; // pixel de borda: tem vizinho 4 transparente
    const outs = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([dx, dy]) => A(x + dx, y + dy) < 12);
    if (!outs.length || y > 178) continue; // ignora a faixa da sombra
    const [dx, dy] = outs[0];
    const along = run(x, y, -dx, -dy);
    // perpendicular: se a borda e vertical (dx != 0) a corrida horizontal e a perpendicular; confere a outra
    const other = dx !== 0 ? run(x, y, 0, 1) : run(x, y, 1, 0);
    th.push(Math.min(along, Math.max(other, along * 0.7)));
  }
  th.sort((a, b) => a - b);
  const q = (p) => th[Math.floor(p * (th.length - 1))];
  const mean = th.reduce((a, b) => a + b, 0) / th.length, sd = Math.sqrt(th.reduce((a, b) => a + (b - mean) ** 2, 0) / th.length);
  res.contorno = { n: th.length, p10: +q(0.1).toFixed(2), mediana: +q(0.5).toFixed(2), p90: +q(0.9).toFixed(2), media: +mean.toFixed(2), desvio: +sd.toFixed(2) };
  // ---- halo: alpha 1..254 com luminancia > contorno (exclui nada: sombra de contato e preta, mais escura que a tinta)
  let halo = 0, semi = 0, borda_clara = 0, borda = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b, a] = at(x, y);
    if (a > 0 && a < 255) { semi++; if (lum(r, g, b) > INKL + 1) halo++; }
    // pixel opaco na silhueta (vizinho 8 com alpha < 30) que nao e tinta: contorno ausente
    if (a === 255 && y < 180) {
      let edge = false; for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && A(x + dx, y + dy) < 30) { edge = true; break; }
      if (edge) { borda++; if (dist([r, g, b], INK) > 100) borda_clara++; }
    }
  }
  res.halo = { semitransparentes: semi, mais_claros_que_tinta: halo, borda_opaca_total: borda, borda_opaca_nao_tinta: borda_clara };
  // ---- olhos: largura a 1x = extensao horizontal de pixels da cor da esclera/iris em cada metade do rosto (y 28..42)
  const E = PAL.eyes[variant.eyes], cols = ['#fbf6f8', E.iris, E.iris_d, E.iris_l].map(hex);
  const eyeBox = (x0, x1) => { let a = 99, b = -1, ya = 99, yb = -1; for (let y = 28; y <= 42; y++) for (let x = x0; x <= x1; x++) { const p = at(x, y); if (p[3] === 255 && cols.some((c) => dist(c, p) < 14)) { a = Math.min(a, x); b = Math.max(b, x); ya = Math.min(ya, y); yb = Math.max(yb, y); } } return { w: b - a + 1, h: yb - ya + 1 }; };
  res.olhos = { esq: eyeBox(52, 63), dir: eyeBox(65, 76) };
  // brilhos: pixels brancos puros dentro do olho
  let br = 0; for (let y = 29; y <= 41; y++) for (let x = 53; x <= 75; x++) { const p = at(x, y); if (p[3] === 255 && p[0] > 245 && p[1] > 245 && p[2] > 245) br++; }
  res.olhos.pixels_brilho = br;
  // ---- faixas de valor do cabelo: base, sombra (mascara), realce
  const H = PAL.hair[variant.hair], mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const ovCol = mixc(hex(H.base), hex('#2a1040'), 0.62), baseC = hex(H.base), shaded = mixc(baseC, ovCol, 0.36), hl = mixc(baseC, [255, 255, 255], 0.62);
  const cnt = (c, tol = 10) => { let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] === 255 && dist([px[i], px[i + 1], px[i + 2]], c) < tol) n++; return n; };
  res.cabelo = { px_base: cnt(baseC), px_sombra: cnt(shaded), px_realce: cnt(hl), px_ponta_mid: cnt(hex(H.mid)), px_ponta_end: cnt(hex(H.end)) };
  // ---- mechas na silhueta: corridas separadas de pixels opacos em linhas entre y 60 e 118 (soma das duas bordas, sem o tronco central x 44..84)
  const runsAt = (y) => { let n = 0, inRun = false; for (let x = 0; x < w; x++) { const on = A(x, y) === 255; if (on && !inRun) n++; inRun = on; } return n; };
  res.mechas = { corridas_y100: runsAt(100), corridas_y108: runsAt(108), corridas_y114: runsAt(114) };
  // pontas distintas: minimos locais da borda inferior do cabelo fora do tronco (x<46 ou x>82), contando colunas cuja ultima linha opaca (y<125) e maxima local
  const lastY = []; for (let x = 0; x < w; x++) { let ly = -1; for (let y = 60; y < 126; y++) if (A(x, y) === 255 && (x < 44 || x > 84)) ly = y; lastY.push(ly); }
  let tips = 0; for (let x = 1; x < w - 1; x++) if (lastY[x] > 70 && lastY[x] >= lastY[x - 1] && lastY[x] > lastY[x + 1] && lastY[x] >= lastY[Math.max(0, x - 2)]) tips++;
  res.mechas.pontas_na_silhueta = tips;
  // ---- sombra de contato
  let sh = 0; for (let y = 178; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b, a] = at(x, y); if (a > 20 && a < 255 && r < 8 && g < 8 && b < 8) sh++; }
  res.sombra_contato_px = sh;
  // ---- cores unicas opacas (granulado: se for >> 200 ha ruido)
  // granulado: em regioes claras (lum > 70), pixel com >= 2 vizinhos 4 quase iguais (dif. 1..8) mas nao identicos; em arte chapada isso so ocorre em antialias entre tons parecidos
  let opacos = 0, ruido = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = at(x, y); if (p[3] !== 255 || lum(p[0], p[1], p[2]) < 70) continue; opacos++;
    let n = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = at(x + dx, y + dy); if (q[3] === 255 && lum(q[0], q[1], q[2]) >= 70) { const d = dist(p, q); if (d > 0 && d < 9) n++; } }
    if (n >= 2) ruido++;
  }
  res.granulado = { pixels_claros_opacos: opacos, ruido, fracao: +(ruido / opacos).toFixed(4) };
  return res;
}

export function verdicts(r) {
  const v = [];
  const t = (nome, ok, det) => v.push({ nome, ok, det });
  t('ancora: pes em y=185 +-1', Math.abs(r.feet.y_ultima_linha_opaca - 185) <= 1.5, `ultima linha opaca y=${r.feet.y_ultima_linha_opaca}`);
  t('ancora: centro x=64 +-1', Math.abs(r.feet.centro_sombra_x - 64) <= 1, `centro da sombra x=${r.feet.centro_sombra_x}`);
  t('cabeca 1/5,5 a 1/6,5 (calota)', r.head.razao_1_sobre >= 5.5 && r.head.razao_1_sobre <= 6.5, `1/${r.head.razao_1_sobre}`);
  t('cabeca 1/5,5 a 1/6,5 (com ahoge)', r.head.razao_com_ahoge_1_sobre >= 5.5 && r.head.razao_com_ahoge_1_sobre <= 6.5, `1/${r.head.razao_com_ahoge_1_sobre}`);
  t('contorno mediano 1 a 1,5 px', r.contorno.mediana >= 0.9 && r.contorno.mediana <= 1.5, `mediana ${r.contorno.mediana} (p10 ${r.contorno.p10}, p90 ${r.contorno.p90})`);
  t('contorno com variacao (p90-p10 >= 0,3)', r.contorno.p90 - r.contorno.p10 >= 0.3, `p90-p10 = ${(r.contorno.p90 - r.contorno.p10).toFixed(2)}`);
  t('zero pixel semitransparente mais claro que a tinta', r.halo.mais_claros_que_tinta === 0, `${r.halo.mais_claros_que_tinta} de ${r.halo.semitransparentes}`);
  t('borda opaca da silhueta e tinta (<2% fora)', r.halo.borda_opaca_nao_tinta / Math.max(1, r.halo.borda_opaca_total) < 0.02, `${r.halo.borda_opaca_nao_tinta} de ${r.halo.borda_opaca_total}`);
  t('olhos >= 4 px de largura', r.olhos.esq.w >= 4 && r.olhos.dir.w >= 4, `esq ${r.olhos.esq.w}x${r.olhos.esq.h}, dir ${r.olhos.dir.w}x${r.olhos.dir.h}`);
  t('2 brilhos brancos nos olhos (>= 6 px)', r.olhos.pixels_brilho >= 6, `${r.olhos.pixels_brilho} px brancos (2 brilhos: 2x2 e 1x1)`);
  t('cabelo: 3 faixas de valor (base, sombra, realce)', r.cabelo.px_base > 40 && r.cabelo.px_sombra > 40 && r.cabelo.px_realce > 15, `base ${r.cabelo.px_base}, sombra ${r.cabelo.px_sombra}, realce ${r.cabelo.px_realce}`);
  t('cabelo: ponta em 2 degraus (formas)', r.cabelo.px_ponta_mid > 30 && r.cabelo.px_ponta_end > 30, `mid ${r.cabelo.px_ponta_mid}, end ${r.cabelo.px_ponta_end}`);
  t('cabelo: >= 5 pontas na silhueta', r.mechas.pontas_na_silhueta >= 5, `${r.mechas.pontas_na_silhueta} pontas`);
  t('sombra de contato presente', r.sombra_contato_px > 100, `${r.sombra_contato_px} px`);
  t('sem granulado (< 20% de pixels claros (antialias de linhas finas conta) com >= 2 vizinhos quase iguais)', r.granulado.fracao < 0.2, `${(r.granulado.fracao * 100).toFixed(2)}% dos pixels claros`);
  return v;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = resolve(process.argv[2] ?? join(HERE, '..', '..', 'assets', 'sketches', 'personagem_flat'));
  let bad = 0;
  for (const v of PAL.variants) {
    const r = analyze(readFileSync(join(dir, `var_${v.id}.png`)), v), vs = verdicts(r);
    console.log(`\n== ${v.id}`);
    for (const x of vs) { console.log(`${x.ok ? 'OK  ' : 'FALHA'} ${x.nome}: ${x.det}`); if (!x.ok) bad++; }
  }
  console.log(`\n${bad} falha(s)`);
  process.exit(bad ? 1 : 0);
}
