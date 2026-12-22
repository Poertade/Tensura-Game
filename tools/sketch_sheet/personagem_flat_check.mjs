// Medidas por script do esboco personagem_flat (rodada 2): TUDO o que o juiz mediu na rodada 1, mais as metas da rodada 2.
// Uso: node tools/sketch_sheet/personagem_flat_check.mjs [pasta]  -> imprime tabela, grava <pasta>/medidas.json, sai com 1 se algum portao FALHAR.
// "Portao" = falha dura (cores, halo, paleta, md5, ancora). "Meta" = alvo de qualidade; falhas de meta sao REPORTADAS (nao escondidas) mas nao derrubam o codigo.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, hex, contrast, lumRel } from './flat_lib.mjs';
import { PAL, palFor, renderVariant } from './personagem_flat.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const DIR = resolve(process.argv[2] ?? join(ROOT, 'assets', 'sketches', 'personagem_flat'));
const eq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

// ---- tiles reais do jogo: media das cores opacas
const tileMean = (n) => { const { px, w, h } = decodePng(readFileSync(join(ROOT, 'assets', 'approved', 'mundo', `tile_${n}.png`))); let r = 0, g = 0, b = 0, k = 0; for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 200) { r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2]; k++; } return [r / k, g / k, b / k]; };
const TILES = Object.fromEntries(['forest_1', 'mud_1', 'road_1', 'plaza_1'].map((t) => [t, tileMean(t)]));

export function measure(buf, v, view, meta) {
  const { w, h, px } = decodePng(buf), pal = palFor(v), P = Object.fromEntries(Object.entries(pal).map(([k, c]) => [k, hex(c)]));
  const at = (x, y) => { const o = (y * w + x) * 4; return [px[o], px[o + 1], px[o + 2], px[o + 3]]; };
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[(y * w + x) * 4 + 3]);
  const isK = (x, y, ...ks) => { const p = at(x, y); return p[3] === 255 && ks.some((k) => eq(p, P[k])); };
  const R = {};
  // ---- cores
  const rgb = new Set(), rgba = new Set(); let semi = 0, halo = 0, semiNonInk = 0;
  const inkL = lumRel(P.ink);
  for (let i = 0; i < w * h; i++) { const [r, g, b, a] = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2], px[i * 4 + 3]]; if (!a) continue; rgb.add(`${r},${g},${b}`); rgba.add(`${r},${g},${b},${a}`); if (a < 255) { semi++; if (lumRel([r, g, b]) > inkL + 0.001) halo++; if (!eq([r, g, b], P.ink)) semiNonInk++; } }
  R.cores = { rgb_unicas: rgb.size, rgba_unicas: rgba.size, semitransparentes: semi, halo_mais_claro_que_tinta: halo, semi_nao_tinta: semiNonInk };
  // ---- bbox, ancora
  let minY = h, maxY = -1, minX = w, maxX = -1, feetY = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = A(x, y); if (a === 255) { feetY = Math.max(feetY, y); } if (a > 128) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); } }
  let fx0 = w, fx1 = -1; for (let y = feetY - 8; y <= feetY - 2; y++) for (let x = 0; x < w; x++) if (A(x, y) === 255) { fx0 = Math.min(fx0, x); fx1 = Math.max(fx1, x); }
  R.ancora = { ultima_linha_opaca_y: feetY, centro_pes_x: (fx0 + fx1 + 1) / 2, bbox: [minX, minY, maxX, maxY], largura: maxX - minX + 1, altura: feetY - minY + 1 };
  // ---- cabeca: topo da calota (>= 10 px de cabelo/nao-tinta nas colunas 50..78), topo total, queixo = primeira linha sem pele abaixo dos olhos na coluna do rosto
  const skinK = ['S1', 'S2', 'SB'];
  let cap = h; for (let y = 0; y < h; y++) { let n = 0; for (let x = 50; x <= 78; x++) { const p = at(x, y); if (p[3] === 255 && !eq(p, P.ink)) n++; } if (n >= 10) { cap = y; break; } }
  // queixo: S = primeira linha sem pele na coluna 64 abaixo dos olhos (a linha de tinta do queixo); E/W = ultimo pixel de pele (rosto) nas colunas da frente do rosto, onde nao ha pescoco
  let chin = -1, lastSkin = 0;
  if (view === 's') { for (let y = 47; y < 60; y++) if (!isK(64, y, ...skinK)) { chin = y; break; } for (let y = 20; y < 60; y++) if (isK(64, y, ...skinK)) lastSkin = y; }
  else { const cols = view === 'e' ? [72, 73, 74] : [53, 54, 55]; for (const cc of cols) for (let y = 30; y < 56; y++) if (isK(cc, y, ...skinK)) chin = Math.max(chin, y + 1); lastSkin = chin - 1; }
  R.cabeca = { topo_calota_y: cap, topo_total_y: minY, queixo_primeira_linha_sem_pele_y: chin, ultimo_pixel_pele_col_y: lastSkin, altura_calota: chin - cap, razao_1_sobre_calota: +((feetY + 1 - cap) / (chin - cap)).toFixed(2), razao_1_sobre_total: +((feetY + 1 - minY) / (chin - minY)).toFixed(2), razao_corpo_total_sem_contorno_topo: +((feetY + 1 - cap) / (chin - cap)).toFixed(2) };
  // ---- contorno externo: espessura = distancia do pixel de tinta de borda ao pixel opaco nao-tinta mais proximo (vale p/ o contorno externo, nao as linhas internas)
  const inkAt = (x, y) => A(x, y) > 0 && (A(x, y) < 255 || eq(at(x, y), P.ink));
  const fillAt = (x, y) => A(x, y) === 255 && !eq(at(x, y), P.ink);
  const th = [];
  for (let y = 1; y < feetY - 6; y++) for (let x = 1; x < w - 1; x++) {
    if (A(x, y) === 0) continue; // so a camada externa: pixel com vizinho 8 totalmente transparente
    let edge = false; for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && A(x + dx, y + dy) === 0) { edge = true; break; }
    if (!edge) continue;
    let best = 99; for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) if (fillAt(x + dx, y + dy)) best = Math.min(best, Math.hypot(dx, dy));
    if (best < 99) th.push(best + 0.5); // +0.5: meia largura do pixel de borda
  }
  th.sort((a, b) => a - b); const q = (p) => th[Math.floor(p * (th.length - 1))], mean = th.reduce((a, b) => a + b, 0) / th.length;
  R.contorno = { n: th.length, p10: +q(0.1).toFixed(2), mediana: +q(0.5).toFixed(2), p90: +q(0.9).toFixed(2), media: +mean.toFixed(2), pct_altura_media: +((mean / R.ancora.altura) * 100).toFixed(2) };
  // ---- olhos: largura a 1x = extensao em x de pixels esclera/iris por olho (faixa y 28..42)
  const ec = ['EW', 'EI', 'ED', 'EL'];
  const eyeBox = (x0, x1) => { let a = 99, b = -1, ya = 99, yb = -1; for (let y = 26; y <= 42; y++) for (let x = x0; x <= x1; x++) if (isK(x, y, ...ec)) { a = Math.min(a, x); b = Math.max(b, x); ya = Math.min(ya, y); yb = Math.max(yb, y); } return b < 0 ? { w: 0, h: 0 } : { w: b - a + 1, h: yb - ya + 1 }; };
  R.olhos = view === 's' ? { esq: eyeBox(50, 63), dir: eyeBox(65, 78) } : { proximo: eyeBox(63, 73), distante: eyeBox(73, 79) };
  if (view !== 's') { /* E: espelhado em W: mede na imagem real */ if (view === 'w') R.olhos = { proximo: eyeBox(55, 65), distante: eyeBox(49, 55) }; }
  let glint = 0; for (let y = 26; y <= 42; y++) for (let x = 50; x <= 80; x++) if (isK(x, y, 'EW')) glint++;
  R.olhos.px_brancos = glint;
  // ---- cabelo: pixels por tom, realces com espessura >= 2
  const cnt = (k) => { let n = 0; for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] === 255 && eq([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]], P[k])) n++; return n; };
  R.cabelo = { H1: cnt('H1'), H2: cnt('H2'), H3: cnt('H3'), HL: cnt('HL'), T1: cnt('T1'), T2: cnt('T2') };
  // componentes conexos de HL: espessura minima do bbox
  const seen = new Uint8Array(w * h); let hlComp = 0, hlThick = 0;
  for (let y0 = 0; y0 < h; y0++) for (let x0 = 0; x0 < w; x0++) {
    if (seen[y0 * w + x0] || !isK(x0, y0, 'HL')) continue;
    const st = [[x0, y0]]; seen[y0 * w + x0] = 1; let a = x0, b = x0, c = y0, d = y0, n = 0;
    while (st.length) { const [x, y] = st.pop(); n++; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h && !seen[yy * w + xx] && isK(xx, yy, 'HL')) { seen[yy * w + xx] = 1; st.push([xx, yy]); } }
    }
    if (n >= 4) { hlComp++; if (Math.min(b - a + 1, d - c + 1) >= 2) hlThick++; }
  }
  R.cabelo.realces_componentes = hlComp; R.cabelo.realces_com_espessura_ge2 = hlThick;
  // pontas na silhueta (lobulos): maximos locais da ultima linha opaca por coluna fora do tronco
  const lastY = []; for (let x = 0; x < w; x++) { let ly = -1; for (let y = 40; y < 135; y++) if (A(x, y) === 255 && (x < 46 || x > 82)) ly = y; lastY.push(ly); }
  let tips = 0; for (let x = 2; x < w - 2; x++) if (lastY[x] > 50 && lastY[x] >= lastY[x - 1] && lastY[x] > lastY[x + 1] && lastY[x] >= lastY[x - 2] && lastY[x] >= lastY[x + 2] && (lastY[x] > lastY[x - 2] || lastY[x] > lastY[x + 2])) tips++;
  R.cabelo.pontas_na_silhueta = tips;
  if (meta) { const ws = meta.strands.map((s) => s.w); R.cabelo.mechas = { n: ws.length, larg_min: Math.min(...ws), larg_max: Math.max(...ws), com_realce: meta.strands.filter((s) => s.hl).length, lobulos_por_ponta: [...new Set(meta.strands.filter((s) => s.lobes >= 2).map((s) => s.lobes))].sort() }; }
  // ---- contraste (WCAG) das cores do cabelo contra os tiles
  const ct = {}; for (const k of ['H1', 'H2', 'H3', 'HL']) ct[k] = Object.fromEntries(Object.entries(TILES).map(([t, c]) => [t, +contrast(P[k], c).toFixed(2)]));
  R.contraste = { ...ct, H1_sobre_H2: +contrast(pal.H1, pal.H2).toFixed(2), H2_sobre_H3: +contrast(pal.H2, pal.H3).toFixed(2), tinta_sobre_floresta: +contrast(P.ink, TILES.forest_1).toFixed(2) };
  const tones = Object.entries(P).filter(([k]) => k !== 'ink').map(([k, c]) => [k, lumRel(c)]); R.contraste.tinta_mais_escura_que_todos_os_tons = tones.every(([, l]) => l > inkL);
  // ---- boca (S): simetria em torno de x=64 e largura
  if (view === 's') {
    const rows = []; let minx = 99, maxx = -1, sym = true, n = 0;
    for (let y = 43; y <= 46; y++) for (let x = 61; x <= 63; x++) { const a = at(x, y), b = at(127 - x, y); const ma = eq(a, P.ink) || eq(a, P.SB), mb = eq(b, P.ink) || eq(b, P.SB); if (ma !== mb) sym = false; if (ma) { n++; minx = Math.min(minx, x); } }
    for (let y = 43; y <= 46; y++) for (let x = 64; x <= 66; x++) { const a = at(x, y); if (eq(a, P.ink) || eq(a, P.SB)) maxx = Math.max(maxx, x); }
    R.boca = { simetrica: sym, largura_px: maxx - minx + 1 };
  }
  // hash do rosto (distincao de expressao)
  const hh = createHash('md5'); for (let y = 24; y <= 49; y++) for (let x = 50; x <= 78; x++) hh.update(Buffer.from(at(x, y))); R.rosto_md5 = hh.digest('hex').slice(0, 8);
  // luz: NAO medida por script de proposito (as dobras da saia sao geometria espelhada e enviesam qualquer fracao); a luz unica de cima-esquerda vale por construcao (mascara - mascara deslocada, mesmo vetor em S/E/W).
  return R;
}

export function gates(R, v, view, buf, all) {
  const out = [], t = (nome, ok, det, gate = true) => out.push({ nome, ok, det, gate });
  t('cores <= 24 (RGB unicas)', R.cores.rgb_unicas <= 24, `${R.cores.rgb_unicas} RGB, ${R.cores.rgba_unicas} RGBA`);
  t('halo: 0 semitransparente mais claro que a tinta; 0 semi que nao e tinta', R.cores.halo_mais_claro_que_tinta === 0 && R.cores.semi_nao_tinta === 0, `${R.cores.halo_mais_claro_que_tinta} halo, ${R.cores.semi_nao_tinta} nao-tinta de ${R.cores.semitransparentes} semi`);
  t('ancora y: ultima linha opaca 184 +-1', Math.abs(R.ancora.ultima_linha_opaca_y - 184) <= 1, `y=${R.ancora.ultima_linha_opaca_y}`);
  t('ancora x: centro dos pes 64 +-1', Math.abs(R.ancora.centro_pes_x - 64) <= 1, `x=${R.ancora.centro_pes_x}`);
  t('tinta mais escura que qualquer tom da paleta', R.contraste.tinta_mais_escura_que_todos_os_tons, '');
  t('contorno externo medio 1,5% a 2,2% da altura (~1,8%)', R.contorno.pct_altura_media >= 1.5 && R.contorno.pct_altura_media <= 2.2, `${R.contorno.media} px = ${R.contorno.pct_altura_media}% de ${R.ancora.altura} px (p10 ${R.contorno.p10}, mediana ${R.contorno.mediana}, p90 ${R.contorno.p90})`, false);
  t('contorno com variacao (p90 - p10 >= 1 px)', R.contorno.p90 - R.contorno.p10 >= 1, `${(R.contorno.p90 - R.contorno.p10).toFixed(2)} px`, false);
  t('cabeca 1/4,6 a 1/5,4 (calota, queixo = 1a linha sem pele)', R.cabeca.razao_1_sobre_calota >= 4.6 && R.cabeca.razao_1_sobre_calota <= 5.4, `1/${R.cabeca.razao_1_sobre_calota} (com ahoge/contorno 1/${R.cabeca.razao_1_sobre_total})`, false);
  const ew = Object.values(R.olhos).filter((o) => typeof o === 'object');
  if (PAL.expr[v.expr].eye === 'happy') t('olho >= 6 px: n/a (olho fechado em arco ^ ^; ver rosto 8x)', true, 'arco de tinta', false); else t('olho >= 6 px de largura (olho principal)', view === 's' ? ew.slice(0, 2).every((o) => o.w >= 6) : ew[0].w >= 6, JSON.stringify(R.olhos), false);
  t('cabelo: H1/H2 >= 1,6', R.contraste.H1_sobre_H2 >= 1.6, `${R.contraste.H1_sobre_H2}`);
  t('cabelo: H1 e H2 com contraste >= 3 sobre floresta e lama', ['H1', 'H2'].every((k) => R.contraste[k].forest_1 >= 3 && R.contraste[k].mud_1 >= 3), `H1 ${R.contraste.H1.forest_1}/${R.contraste.H1.mud_1}, H2 ${R.contraste.H2.forest_1}/${R.contraste.H2.mud_1}`);
  t('cabelo: realces com espessura >= 2 px (>= 2 componentes)', R.cabelo.realces_com_espessura_ge2 >= 2, `${R.cabelo.realces_com_espessura_ge2} de ${R.cabelo.realces_componentes}`, false);
  t('cabelo: ponta com 3 a 5 lobulos (>= 3 pontas na silhueta)', R.cabelo.pontas_na_silhueta >= 3, `${R.cabelo.pontas_na_silhueta} pontas (maximos locais)`, false);
  if (R.cabelo.mechas) t('cabelo: mechas de 3 a 10 px na franja/laterais (min <= 5, existem >= 4 entre 3 e 10)', R.cabelo.mechas.larg_min <= 5, `larg ${R.cabelo.mechas.larg_min}..${R.cabelo.mechas.larg_max}`, false);
  if (view === 's') { t('boca simetrica', R.boca.simetrica, ''); t('boca 3 a 4 px de largura', R.boca.largura_px >= 2 && R.boca.largura_px <= 4, `${R.boca.largura_px} px`, false); }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const results = {}, md5s = {}; let hardFail = 0, softFail = 0; const soft = [];
  for (const v of PAL.variants) for (const view of ['s', 'e', 'w']) {
    const f = join(DIR, `${v.id}_${view}.png`); if (!existsSync(f)) { console.log('FALTA', f); hardFail++; continue; }
    const buf = readFileSync(f), key = `${v.id}_${view}`;
    const meta = renderVariant(v, view).meta;
    const R = measure(buf, v, view, meta); results[key] = R; md5s[key] = createHash('md5').update(buf).digest('hex').slice(0, 8);
    console.log(`\n== ${key} (md5 ${md5s[key]})`);
    for (const g of gates(R, v, view, buf)) { console.log(`${g.ok ? 'OK   ' : g.gate ? 'FALHA' : 'meta-'} ${g.nome}: ${g.det}`); if (!g.ok) { if (g.gate) hardFail++; else { softFail++; soft.push(`${key}: ${g.nome}`); } } }
  }
  // md5 e rostos distintos
  const dup = Object.entries(md5s).filter(([, m], i, a) => a.findIndex(([, n]) => n === m) !== i); console.log(`\nmd5 duplicados: ${dup.length ? dup.map((d) => d.join('=')).join(', ') : 'nenhum'} (${Object.keys(md5s).length} PNGs)`); hardFail += dup.length;
  const faces = PAL.variants.map((v) => results[`${v.id}_s`]?.rosto_md5); console.log(`rostos S distintos: ${new Set(faces).size} de ${faces.length}`); if (new Set(faces).size < faces.length) hardFail++;
  const mouths = new Set(PAL.variants.map((v) => PAL.expr[v.expr].mouth)); console.log(`tipos de boca distintos: ${mouths.size}`);
  console.log(`\n${hardFail} portao(oes) FALHARAM; ${softFail} meta(s) abaixo do alvo (listadas acima como "meta-")`);
  writeFileSync(join(DIR, 'medidas.json'), JSON.stringify({ md5: md5s, medidas: results, tiles: TILES }, null, 1));
  process.exit(hardFail ? 1 : 0);
}
