// Esbocos da Fase 3: personalizacao por camadas (cabelo e tom de pele). Sem dependencias novas.
// Uso: node tools/sketch_sheet/personalizacao.mjs   (precisa de `playwright` resolvivel via require)
// Saida (somente esbocos): assets/sketches/personalizacao/{camadas.svg, opcao_1..6.svg, folha.png}
// Base: personagem aprovado (opcao 1 de assets/sketches/personagem), refeito aqui em camadas.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'assets', 'sketches', 'personalizacao');
const APPROVED = join(ROOT, 'assets', 'approved', 'personagem');

const C = { ink: '#14121c', plum: '#2a2238', slate: '#3d4a6b', wine: '#7a1f3a', gold: '#c9a24b', skin: '#ecd0ba', mist: '#c4d0e4', stone: '#6b6a7c' };
const HERO = { headR: 10, headY: 22, sh: 36, hem: 74, tw: 9, bw: 13, coat: C.slate, cape: C.plum, acc: C.wine, eye: C.gold, sw: 1.6, boots: C.ink };
// Sombra neutra das camadas tingiveis: multiplicador de cinza (pele 0.83, cabelo 0.62: sombra mais funda para cabelos escuros manterem os 2 tons)
const SHADE_OP = { pele: 0.17, cabelo: 0.38 };

let uid = 0;
const nid = (p) => `${p}${++uid}`;
const poly = (pts) => (a) => `<path d="M${pts.map((p) => p.join(' ')).join('L')}Z" ${a}/>`;
const path = (d) => (a) => `<path d="${d}" ${a}/>`;
const ell = (cx, cy, rx, ry) => (a) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${a}/>`;

function lit(shape, base, shade, xCut, o = {}) {
  const id = nid('c');
  const sw = o.sw ?? 1.4;
  return `<clipPath id="${id}">${shape('')}</clipPath>` + shape(`fill="${base}"`) +
    `<g clip-path="url(#${id})"><rect x="${xCut}" y="-20" width="120" height="200" fill="${shade}" opacity="${o.op ?? 0.55}"/></g>` +
    (sw > 0 ? shape(`fill="none" stroke="${o.stroke ?? C.ink}" stroke-width="${sw}" stroke-linejoin="round"`) : '');
}
// Forma tingivel: base branca + faixa de sombra preta translucida (vira cinza) + contorno fixo.
const litT = (kind, shape, xCut, sw = HERO.sw) => lit(shape, '#ffffff', '#000000', xCut, { sw, op: SHADE_OP[kind] });
const hair = (shape, xCut) => litT('cabelo', shape, xCut);

// espelha um path absoluto (M L Q C Z) em torno de x=32
function mirrorD(d) {
  return d.replace(/([MLQC])([^MLQCZ]*)/g, (_, c, nums) => {
    const v = nums.trim().split(/[\s,]+/).map(Number);
    return c + v.map((n, i) => (i % 2 === 0 ? +(64 - n).toFixed(2) : n)).join(' ');
  });
}
const mirrored = (d) => mirrorD(d);
// desloca um path absoluto (M L Q C Z) em dx
const shiftD = (d, dx) => d.replace(/([MLQC])([^MLQCZ]*)/g, (_, c, nums) => c + nums.trim().split(/[\s,]+/).map(Number).map((n, i) => (i % 2 === 0 ? +(n + dx).toFixed(2) : n)).join(' '));

// ---------------------------------------------------------------- ESTILOS DE CABELO
// Cada estilo devolve, por direcao, formas EXTRAS: tras (atras do corpo, acima da capa) e frente (acima de tudo).
// A "base" (calota atras da cabeca + franja; em N, a cabeca toda) e comum a todos e e o cabelo aprovado.
export const STYLES = [
  { id: 'short', nome: 'curto' },
  { id: 'long', nome: 'comprido' },
  { id: 'ponytail', nome: 'rabo de cavalo' },
  { id: 'braid', nome: 'trança' },
  { id: 'bun', nome: 'coque' },
  { id: 'pigtails', nome: 'chiquinhas' },
];

function extras(style, dir, hx) {
  const tras = [], frente = [], antes = []; // antes: N, desenhado antes da calota
  const tail = (d, cut) => hair(path(d), cut);
  const both = (d, cut) => [hair(path(d), cut), hair(path(mirrored(d)), 64 - cut + 4)];
  if (style === 'short') return { tras, frente, antes };
  if (style === 'long') {
    if (dir === 'S') {
      tras.push(hair(path('M20 24 Q13 46 16 62 Q32 72 48 62 Q51 46 44 24Z'), 36));
      const lock = 'M22 27 Q18 40 22 55 Q26 58 28.5 54 Q26 40 26.5 29Z';
      frente.push(hair(path(lock), 25), hair(path(mirrored(lock)), 38));
    } else if (dir === 'E') {
      tras.push(hair(path('M25 24 Q15 42 18 63 Q25 69 31 63 Q30 46 33 28Z'), 27));
    } else {
      antes.push(hair(path('M20.5 24 Q13 46 16 64 Q24 70 32 65 Q40 70 48 64 Q51 46 43.5 24Z'), 34));
    }
  } else if (style === 'ponytail') {
    if (dir === 'S') tras.push(hair(path('M36 13 C47 10 53 23 49 35 C48 41 45 45 44 49 C43 42 44 35 41 29 C39 24 35 21 33 20Z'), 46));
    else if (dir === 'E') tras.push(hair(path('M27 14 C17 12 11 24 14 36 C15 43 18 48 19 51 C20 43 20 35 23 29 C25 25 28 23 30 21Z'), 22));
    else frente.push(hair(path('M28 12 Q25 28 24 44 Q27 57 32 59 Q37 57 40 44 Q39 28 36 12Z'), 33));
  } else if (style === 'braid') {
    // trança: contas sobrepostas afinando para a ponta + laço de tinta; sempre fora do rosto e do braço
    const chain = (cx0, cy0, dx, dy, n, rx, ry) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        out.push(hair(ell(cx0 + dx * i + (i % 2 ? 0.7 : -0.7), cy0 + dy * i, rx * (1 - 0.3 * t), ry * (1 - 0.15 * t)), cx0 + dx * i + 0.5));
      }
      out.push(ell(cx0 + dx * (n - 1), cy0 + dy * (n - 1) + ry * 0.9, rx * 0.55, 1.2)(`fill="${C.ink}"`));
      return out;
    };
    if (dir === 'S') { frente.push(...chain(20.2, 32, -0.5, 4.5, 6, 3.4, 3.9)); }
    else if (dir === 'E') tras.push(...chain(23, 29, -1.1, 4.8, 6, 3.3, 3.8));
    else frente.push(...chain(32, 31, 0, 5.6, 6, 3.6, 3.8));
  } else if (style === 'bun') {
    if (dir === 'S') { tras.push(hair(ell(32, 8, 6.2, 5.2), 34)); const lock = 'M22.5 26 Q16 32 19 40 Q22 45 25 40 Q22 34 25 28Z'; frente.push(hair(path(lock), 24), hair(path(mirrored(lock)), 41)); }
    else if (dir === 'E') { tras.push(hair(ell(hx - 5, 8.5, 6.2, 5.2), hx - 3)); frente.push(hair(path(`M${hx - 8} 26 Q${hx - 14} 34 ${hx - 11} 41 Q${hx - 8} 43 ${hx - 7} 38 Q${hx - 9} 33 ${hx - 6} 28Z`), hx - 8)); }
    else antes.push(hair(ell(32, 9, 6.4, 5.4), 34));
  } else if (style === 'pigtails') {
    const t = 'M23 15 C14 13 9 24 11 35 C12 42 15 46 17 48 C18 41 17 35 19 30 C21 25 24 22 26 20Z';
    if (dir === 'S') tras.push(hair(path(shiftD(t, -2.5)), 15.5), hair(path(mirrored(shiftD(t, -2.5))), 48.5));
    else if (dir === 'E') tras.push(hair(path('M28 16 C18 15 12 26 14 38 C15 44 18 48 19 49 C20 42 20 36 22 31 C24 27 27 24 30 22Z'), 22));
    else antes.push(hair(path(shiftD(t, -1.5)), 16.5), hair(path(mirrored(shiftD(t, -1.5))), 47.5));
  }
  return { tras, frente, antes };
}

// ---------------------------------------------------------------- CORPO EM CAMADAS
// Ordem z (de baixo para cima). tint: grupo de tingimento (null = cor fixa).
export const LAYERS = [
  { id: 'sombra', tint: null, desc: 'elipse de sombra no chao' },
  { id: 'roupa_tras', tint: null, desc: 'capa (S, E): fica atras do corpo' },
  { id: 'cabelo_tras', tint: 'cabelo', desc: 'calota atras da cabeca + mechas/rabo/coque que ficam atras do corpo' },
  { id: 'orelhas', tint: 'pele', desc: 'orelhas de raca (goblin); vazia no humano e no slime' },
  { id: 'roupa', tint: null, desc: 'botas, casaco, gola, botoes, mangas (capa em N)' },
  { id: 'pele', tint: 'pele', desc: 'rosto e maos' },
  { id: 'brilho', tint: null, desc: 'brilho de gelatina (so slime), branco 55%' },
  { id: 'olhos', tint: null, desc: 'olhos (cor propria, nao tinge)' },
  { id: 'cabelo_frente', tint: 'cabelo', desc: 'franja, mechas sobre o ombro, tranca, rabo em N' },
];

function parts(dir, style, hx0) {
  const side = dir === 'E', back = dir === 'N';
  const o = HERO, cx = 32, k = side ? 0.62 : 1, tw = o.tw * k, bw = o.bw * k, sh = o.sh, hem = o.hem, sw = o.sw;
  const P = Object.fromEntries(LAYERS.map((l) => [l.id, []]));
  P.sombra.push(ell(cx, 91, 17, 5)('fill="#000" opacity="0.35"'));
  const capeDraw = () => {
    const hemY = hem + 12, w = (o.bw + 5) * (side ? 0.7 : 1), off = side ? -5 : 0;
    return lit(path(`M${cx + off - o.tw - 2} ${sh} L${cx + off + o.tw + 2} ${sh} L${cx + off + w} ${hemY - 3} Q${cx + off + w / 2} ${hemY + 3} ${cx + off} ${hemY - 2} Q${cx + off - w / 2} ${hemY + 3} ${cx + off - w} ${hemY - 3}Z`), o.cape, C.ink, cx + off + 3, { sw, op: 0.35 });
  };
  if (!back) P.roupa_tras.push(capeDraw());
  const legTop = hem - 2;
  if (side) P.roupa.push(lit(poly([[28, legTop], [37, legTop], [37, 88], [40, 90], [40, 92], [27, 92], [27, 88], [28, 88]]), o.boots, C.ink, 33, { sw }));
  else {
    P.roupa.push(lit(poly([[24, legTop], [31, legTop], [31, 88], [31, 92], [22, 92], [24, 88]]), o.boots, C.ink, 28, { sw }));
    P.roupa.push(lit(poly([[33, legTop], [40, legTop], [42, 88], [42, 92], [33, 92]]), o.boots, C.ink, 36, { sw }));
  }
  P.roupa.push(lit(poly([[cx - tw, sh], [cx + tw, sh], [cx + bw, hem], [cx - bw, hem]]), o.coat, C.ink, cx + 2, { sw, op: 0.4 }));
  if (!back) {
    if (!side) {
      P.roupa.push(poly([[cx - 4, sh], [cx + 4, sh], [cx, sh + 9]])(`fill="${o.acc}" stroke="${C.ink}" stroke-width="${sw * 0.7}" stroke-linejoin="round"`));
      for (let y = sh + 11; y < hem - 4; y += 7) P.roupa.push(ell(cx, y, 1, 1)(`fill="${C.gold}"`));
    }
    P.roupa.push(`<path d="M${cx - bw} ${hem - 4} L${cx + bw} ${hem - 4}" stroke="${o.acc}" stroke-width="2" opacity="0.9"/>`);
  } else P.roupa.push(capeDraw());
  const handFill = `fill="#ffffff" stroke="${C.ink}" stroke-width="${sw * 0.8}"`;
  if (!side) {
    for (const s of [-1, 1]) {
      const x = cx + s * (tw + 2);
      P.roupa.push(lit(poly([[x - 2.5, sh + 1], [x + 2.5, sh + 1], [x + s * 3, sh + 24], [x - s * 2, sh + 24]]), o.coat, C.ink, x + 1, { sw }));
      P.pele.push(ell(x + s * 0.5, sh + 26, 2.6, 2.6)(handFill));
      P.brilho.push(ell(x + s * 0.5 - 0.9, sh + 25.2, 0.9, 1.1)('fill="#fff" opacity="0.55"'));
    }
  } else {
    P.roupa.push(lit(poly([[cx - 2, sh + 1], [cx + 3, sh + 1], [cx + 4, sh + 23], [cx - 1, sh + 23]]), o.coat, C.ink, cx + 2, { sw }));
    P.pele.push(ell(cx + 1.5, sh + 25, 2.6, 2.6)(handFill));
    P.brilho.push(ell(cx + 0.6, sh + 24.2, 0.9, 1.1)('fill="#fff" opacity="0.55"'));
  }
  // cabeca
  const hy = o.headY, r = o.headR, hx = side ? cx + 1 : cx, hr = side ? r * 0.92 : r;
  const ex = extras(style, dir, hx);
  const backEll = hair(ell(hx, hy + 1, hr + 1.5, hr + 2), hx + 2);
  if (!back) {
    P.cabelo_tras.push(...ex.tras, backEll);
    // orelhas (goblin): atras do rosto, pontudas
    const ear = 'M23 21 L9 13 L11.5 24.5 L22.5 28Z';
    if (!side) P.orelhas.push(litT('pele', path(ear), 15), litT('pele', path(mirrored(ear)), 50));
    else P.orelhas.push(litT('pele', path(`M${hx - 4} 20 L${hx - 19} 12 L${hx - 15.5} 24 L${hx - 5} 27.5Z`), hx - 12));
    P.pele.push(litT('pele', ell(hx, hy + 2, hr, hr * 0.95), hx + hr * 0.35));
    P.brilho.push(ell(hx - (side ? -2 : 6.2), hy + 6, 1.3, 2.4)('fill="#fff" opacity="0.5"'));
    const eyeY = hy + hr * 0.2, er = 2.0;
    const eyes = side ? [hx + hr * 0.45] : [hx - hr * 0.42, hx + hr * 0.42];
    for (const e of eyes) {
      P.olhos.push(ell(e, eyeY, er, er * 1.35)(`fill="${C.ink}"`), ell(e, eyeY + 0.3, er * 0.75, er * 1.05)(`fill="${o.eye}"`), ell(e - er * 0.3, eyeY - er * 0.5, 0.7, 0.7)('fill="#fff"'));
    }
    const f = side
      ? `M${hx - hr - 1} ${hy + 2} Q${hx - hr} ${hy - hr - 3} ${hx + 2} ${hy - hr - 2} Q${hx + hr + 1} ${hy - hr + 1} ${hx + hr * 0.6} ${hy - 1} Q${hx + 2} ${hy - hr * 0.6} ${hx - 2} ${hy - 1}Z`
      : `M${hx - hr - 1} ${hy + 3} Q${hx - hr - 2} ${hy - hr - 3} ${hx} ${hy - hr - 2} Q${hx + hr + 2} ${hy - hr - 3} ${hx + hr + 1} ${hy + 3} L${hx + hr * 0.5} ${hy - 2} L${hx + 1} ${hy - hr * 0.3} L${hx - hr * 0.5} ${hy - 2}Z`;
    P.cabelo_frente.push(hair(path(f), hx + 2), ...ex.frente);
  } else {
    P.orelhas.push(litT('pele', path('M23 21 L9 13 L11.5 24.5 L22.5 28Z'), 15), litT('pele', path(mirrored('M23 21 L9 13 L11.5 24.5 L22.5 28Z')), 50));
    P.cabelo_frente.push(...ex.antes, backEll, hair(ell(hx, hy + 2, hr, hr * 0.95), hx + 2), ...ex.frente);
  }
  return P;
}

// ---------------------------------------------------------------- COMPOSICAO COM TINTA
// opts: { skin, hairColor, ears, gel, alpha (pele), only (lista de camadas), neutral (nao tingir) }
function filterDef(hex) {
  return `<filter id="f${hex.slice(1)}" x="-8" y="-8" width="80" height="112" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feFlood flood-color="${hex}"/><feComposite in2="SourceGraphic" operator="arithmetic" k1="1" k2="0" k3="0" k4="0"/></filter>`;
}
function figure(dir, style, opts, defs) {
  const side = dir === 'E';
  const P = parts(dir, style);
  let out = '';
  for (const L of LAYERS) {
    if (opts.only && !opts.only.includes(L.id)) continue;
    if (L.id === 'orelhas' && !opts.ears) continue;
    if (L.id === 'brilho' && !opts.gel) continue;
    const body = P[L.id].join('');
    if (!body) continue;
    const tintHex = L.tint === 'pele' ? opts.skin : L.tint === 'cabelo' ? opts.hairColor : null;
    const op = L.tint === 'pele' && opts.alpha != null ? ` opacity="${opts.alpha}"` : '';
    if (tintHex && !opts.neutral) { defs.add(filterDef(tintHex)); out += `<g id="${L.id}" filter="url(#f${tintHex.slice(1)})"${op}>${body}</g>`; }
    else out += `<g id="${L.id}"${op}>${body}</g>`;
  }
  return side ? `<g>${out}</g>` : `<g>${out}</g>`;
}
function strip(style, opts, scaleW = 1) {
  const defs = new Set();
  const dirs = ['S', 'E', 'N', 'W'];
  const g = dirs.map((d, i) => {
    const inner = figure(d === 'W' ? 'E' : d, style, opts, defs);
    const t = d === 'W' ? `translate(${i * 64 + 64} 0) scale(-1 1)` : `translate(${i * 64} 0)`;
    return `<g id="dir_${d}" transform="${t}">${inner}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 96" width="${256 * scaleW}" height="${96 * scaleW}"><defs>${[...defs].join('')}</defs>${g}</svg>`;
}
export function single(dir, style, opts) {
  const defs = new Set();
  const inner = figure(dir === 'W' ? 'E' : dir, style, opts, defs);
  const t = dir === 'W' ? 'translate(64 0) scale(-1 1)' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 96" width="64" height="96"><defs>${[...defs].join('')}</defs><g transform="${t}">${inner}</g></svg>`;
}

// ---------------------------------------------------------------- PALETAS
export const HAIR_COLORS = [
  ['névoa (aprovado)', '#c4d0e4'], ['preto azulado', '#3b3752'], ['castanho', '#7a5440'], ['ruivo', '#b4532f'],
  ['loiro', '#dbbd6a'], ['vinho', '#8e2a4a'], ['ardósia', '#5a6fa8'], ['rosa pálido', '#dd9fb2'],
];
export const SKINS = {
  humano: [['porcelana', '#f4e0d2'], ['pálida (aprovado)', '#ecd0ba'], ['bege', '#deb592'], ['oliva', '#c8976b'], ['bronze', '#a8704c'], ['ébano', '#6e4632']],
  goblin: [['musgo claro', '#94ad62'], ['musgo', '#74914c'], ['musgo escuro', '#567a42'], ['pântano', '#3f5e3a']],
  slime: [['água', '#a8dcee'], ['gelatina', '#6cb2e0'], ['profundo', '#4a7fc4'], ['cristal', '#8fe3e0']],
};

// ---------------------------------------------------------------- SAIDA (so quando executado direto; importado por export_layers.mjs sem efeitos)
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
mkdirSync(OUT, { recursive: true });
const APPROVED_LOOK = { skin: '#ecd0ba', hairColor: '#c4d0e4' };
writeFileSync(join(OUT, 'camadas.svg'), strip('short', { ...APPROVED_LOOK }));
STYLES.forEach((s, i) => writeFileSync(join(OUT, `opcao_${i + 1}.svg`), strip(s.id, { ...APPROVED_LOOK })));

const data = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const DIRS = ['S', 'E', 'N', 'W'];
const png = (f) => `data:image/png;base64,${readFileSync(join(APPROVED, f)).toString('base64')}`;

const { chromium } = require('playwright');
const browser = await chromium.launch();

// 1) prova da remontagem: renderiza a 2x como o exportador e compara com os PNG aprovados
const page2 = await browser.newPage({ deviceScaleFactor: 2 });
const remount = {};
for (const d of DIRS) {
  const svg = single(d, 'short', { ...APPROVED_LOOK });
  await page2.setViewportSize({ width: 64, height: 96 });
  await page2.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const buf = await page2.screenshot({ clip: { x: 0, y: 0, width: 64, height: 96 }, omitBackground: true });
  remount[d] = `data:image/png;base64,${buf.toString('base64')}`;
}
const stats = await page2.evaluate(async ({ remount, approved }) => {
  const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  const res = {};
  for (const d of Object.keys(remount)) {
    const [a, b] = [await load(approved[d]), await load(remount[d])];
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 192;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(a, 0, 0); const A = cx.getImageData(0, 0, 128, 192).data;
    cx.clearRect(0, 0, 128, 192); cx.drawImage(b, 0, 0); const B = cx.getImageData(0, 0, 128, 192).data;
    let opaque = 0, big = 0, maxd = 0, alphaDiff = 0;
    const out = cx.createImageData(128, 192);
    for (let i = 0; i < A.length; i += 4) {
      if (A[i + 3] > 0 || B[i + 3] > 0) opaque++;
      const dl = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2]));
      const da = Math.abs(A[i + 3] - B[i + 3]);
      if (da > 24) alphaDiff++;
      if (dl > 24 || da > 24) big++;
      maxd = Math.max(maxd, dl);
      const v = Math.min(255, Math.max(dl, da) * 6);
      out.data[i] = v; out.data[i + 1] = v; out.data[i + 2] = v; out.data[i + 3] = 255;
    }
    cx.putImageData(out, 0, 0);
    res[d] = { opaque, big, maxd, alphaDiff, map: cv.toDataURL() };
  }
  return res;
}, { remount, approved: Object.fromEntries(DIRS.map((d) => [d, png(`player_${d.toLowerCase()}.png`)])) });
for (const d of DIRS) console.log('remontagem', d, 'pixels', stats[d].opaque, 'dif>24:', stats[d].big, 'max', stats[d].maxd);

// 2) folha
const sw = 128, sh = 192; // 2x
const img = (svg, w, h, extra = '') => `<img src="${data(svg)}" width="${w}" height="${h}" ${extra}>`;
const body = (dir, style, opts, k = 2) => img(single(dir, style, opts), 64 * k, 96 * k);

const layerRows = LAYERS.map((L) => {
  const cells = DIRS.map((d) => {
    const o = { ...APPROVED_LOOK, only: [L.id], ears: true, gel: true, neutral: true };
    const svg = single(d, 'short', o);
    return `<td class="lay">${img(svg, 64, 96)}</td>`;
  }).join('');
  return `<tr><td class="z">${LAYERS.indexOf(L)}</td><td class="ln">${L.id}</td>${cells}<td class="tn">${L.tint ? `tinge (${L.tint})` : 'cor fixa'}</td><td class="dsc">${L.desc}</td></tr>`;
}).join('');

const remountRow = DIRS.map((d) => `<div class="trio"><div class="lab">${d}</div>
  <img src="${png(`player_${d.toLowerCase()}.png`)}" width="128" height="192"><img src="${remount[d]}" width="128" height="192"><img src="${stats[d].map}" width="128" height="192">
  <div class="cap">dif&gt;24 em ${stats[d].big} de ${stats[d].opaque} px</div></div>`).join('');

const maxBig = Math.max(...DIRS.map((d) => stats[d].big)), maxD = Math.max(...DIRS.map((d) => stats[d].maxd));

const styleCards = STYLES.map((s, i) => `<div class="card sty"><div class="n">${i + 1}</div><div class="t">${s.nome}</div>
  <div class="row">${DIRS.map((d) => body(d, s.id, { ...APPROVED_LOOK })).join('')}</div></div>`).join('');

const hairSw = HAIR_COLORS.map(([n, h], i) => `<div class="sw"><div class="nn">C${i + 1}</div>${body('S', 'long', { skin: '#ecd0ba', hairColor: h }, 1.5)}<div class="cap">${n}<br>${h}</div></div>`).join('');
const skinBlock = (key, tag, opts, title) => `<div class="blk"><div class="bt">${title}</div><div class="swrow">${SKINS[key].map(([n, h], i) =>
  `<div class="sw"><div class="nn">${tag}${i + 1}</div>${body('S', 'short', { skin: h, hairColor: '#c4d0e4', ...opts }, 1.5)}<div class="cap">${n}<br>${h}</div></div>`).join('')}</div></div>`;
const earsDemo = `<div class="sw"><div class="nn">G*</div>${body('S', 'short', { skin: '#74914c', hairColor: '#3b3752', ears: true }, 1.5)}${body('E', 'short', { skin: '#74914c', hairColor: '#3b3752', ears: true }, 1.5)}<div class="cap">goblin + camada orelhas (proposta)</div></div>`;
const gelDemo = `<div class="sw"><div class="nn">S*</div>${body('S', 'short', { skin: '#6cb2e0', hairColor: '#c4d0e4', gel: true, alpha: 0.82 }, 1.5)}${body('E', 'short', { skin: '#6cb2e0', hairColor: '#c4d0e4', gel: true, alpha: 0.82 }, 1.5)}<div class="cap">slime + brilho + opacidade 82%</div></div>`;
const noGel = `<div class="sw"><div class="nn">S0</div>${body('S', 'short', { skin: '#6cb2e0', hairColor: '#c4d0e4' }, 1.5)}<div class="cap">slime só com tinta (sem brilho)</div></div>`;

const html = `<html><body style="margin:0;background:#8a8f99;font-family:sans-serif"><div id="root" style="padding:16px;width:1180px">
<h2 style="margin:0 0 4px;color:#14121c">Personalização por camadas: cabelo e tom de pele (quadro 64x96, âncora (32,92), mostrado a 2x)</h2>
<div class="cap" style="margin-bottom:10px">Esboço para aprovação. Nada foi para assets/approved. Roupa e sexo ficam para depois. Corpo: personagem aprovado (opção 1).</div>

<div class="card"><div class="n">1</div><div class="t">plano de camadas (de baixo para cima; cada camada é um PNG 128x192 transparente por direção, mesma âncora)</div>
<table class="tb"><tr><th>z</th><th>camada</th><th>S</th><th>E</th><th>N</th><th>W = E espelhado</th><th>cor</th><th>conteúdo</th></tr>${layerRows}</table>
<div class="note"><b>Arte para tingir:</b> camadas tingíveis (cabelo, pele, orelhas) são pintadas em tons neutros: base branca (#fff) e faixa de sombra cinza (pele ~83%, cabelo ~74%), contorno em tinta da noite. O jogo multiplica pela cor da paleta (PixiJS: <code>sprite.tint</code>). Multiplicar preserva o cel-shading de 2 tons: sombra = cor x 0,83. Restrições: só escurece (a cor escolhida é o tom claro; não existe cor mais clara que a base) e cores muito escuras perdem contraste entre os 2 tons (o contorno segura a leitura). W é o espelho de E, como no personagem aprovado. Mesma ordem z para todas as direções; em N a capa fica sobre o casaco e o cabelo comprido sobre a capa.</div>
<div class="sub">prova de remontagem a partir das camadas (aprovado | remontado com pele #ecd0ba e cabelo #c4d0e4 | diferença x6)</div>
<div class="row" style="gap:18px;flex-wrap:wrap">${remountRow}</div>
<div class="note">Resultado: no máximo ${maxBig} px por direção com diferença maior que 24/255 (de ~${stats.S.opaque}) e diferença máxima de canal ${maxD}/255. A silhueta e o contorno são idênticos; o que muda é só o tom da faixa de sombra (cinza neutro em vez do marrom/azul-acinzentado original) e o pixel do contorno que passa a ser multiplicado pela cor.</div></div>

<div class="card" style="margin-top:14px"><div class="n">2</div><div class="t">6 estilos de cabelo no corpo aprovado (S, E, N, W), cor aprovada</div>
<div class="grid2">${styleCards}</div></div>

<div class="card" style="margin-top:14px"><div class="n">3</div><div class="t">cabelo: 8 cores (estilo comprido, pele pálida) e pele por raça (estilo curto)</div>
<div class="bt">cabelo</div><div class="swrow">${hairSw}</div>
${skinBlock('humano', 'H', {}, 'humano, 6 tons naturais')}
${skinBlock('goblin', 'G', {}, 'goblin, 4 verdes (só tinta de pele)')}
${skinBlock('slime', 'S', {}, 'slime, 4 azuis (só tinta de pele)')}
<div class="bt">como eu resolveria o que a tinta não resolve (propostas extras, não incluídas na aprovação 3.1)</div>
<div class="swrow">${earsDemo}${noGel}${gelDemo}</div></div>

<div class="card" style="margin-top:14px"><div class="n">4</div><div class="t">limitações honestas e recomendações</div>
<ul class="lim">
<li><b>Slime translúcido:</b> tinta de pele só faz um humanoide azul opaco. Para parecer gelatina é preciso: opacidade da camada pele (~80%), camada de brilho própria e, para a forma real do slime (blob), um corpo próprio fora desta pilha. Recomendo: slime humanoide = corpo humano + brilho + opacidade; forma slime = sprite separado depois. Translucidez de verdade (ver o casaco por trás) não é possível sem recortar a roupa: as camadas pele (rosto e mãos) quase não tocam a roupa, então o efeito é pequeno e fica só no rosto e nas mãos.</li>
<li><b>Orelhas de goblin:</b> são forma, não cor. Recomendo uma camada <i>orelhas</i> por raça (a demonstração G* é rascunho meu, não está aprovada), tingida com a pele. Cabelos que cobrem a lateral da cabeça escondem a base da orelha (a camada fica sob a franja). Sem a camada, o goblin é só um humano verde.</li>
<li><b>Cabelo escuro:</b> multiplicação escurece a faixa de sombra; no "preto azulado" os 2 tons quase somem. Se incomodar, a camada ganha uma 3a máscara de brilho (branco 25%, sem tinta) ou a paleta evita tons abaixo de ~#3b3752.</li>
<li><b>Acessórios de cabelo</b> (fitas, presilhas) e olhos coloridos ficam fora desta fatia; a camada olhos já é separada para receber cor depois.</li>
<li><b>Custo:</b> 9 camadas x 4 direções, mas só cabelo (6 estilos x 2 camadas x 3 direções + W espelhado) e orelhas/brilho são arte nova; pele e roupa são 1 PNG cada. Cada estilo/raça novo = 1 PNG por camada/direção + 1 linha de dados com a cor de tinta.</li>
<li>Estilos 2 a 6 são primeira passada: formas simples, a refinar se aprovados; a trança e as chiquinhas em S/E ficam parcialmente atrás dos braços.</li>
</ul></div>
</div>
<style>
.card{background:#a7abb4;border:2px solid #14121c;padding:10px;position:relative}
.n{position:absolute;top:-2px;left:-2px;background:#14121c;color:#fff;font:bold 22px sans-serif;padding:2px 12px}
.t{margin:0 0 8px 44px;font:13px sans-serif;color:#14121c;min-height:18px;font-weight:bold}
.row{display:flex;gap:6px;align-items:flex-end}
.cap{font:11px sans-serif;color:#14121c}
.tb{border-collapse:collapse;font:12px sans-serif;color:#14121c;margin-top:4px}
.tb th{background:#14121c;color:#fff;padding:3px 8px;text-align:left}
.tb td{border-bottom:1px solid #6d717c;padding:2px 6px;vertical-align:middle}
.lay{background:#4a4f5c;text-align:center}
.z{font-weight:bold}.ln{font-family:monospace}.tn{white-space:nowrap}.dsc{max-width:220px}
.note{font:12px sans-serif;color:#14121c;margin:8px 0;line-height:1.35}
.sub{font:bold 12px sans-serif;color:#14121c;margin:10px 0 4px}
.trio{display:flex;flex-wrap:wrap;gap:0;flex:none;width:388px;position:relative;background:#8a8f99}
.trio .lab{position:absolute;top:2px;left:2px;background:#14121c;color:#fff;font:bold 12px sans-serif;padding:1px 6px}
.trio .cap{width:100%}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.sty{background:#9ea2ad}.sty .t{font-size:16px}
.bt{font:bold 12px sans-serif;color:#14121c;margin:10px 0 4px}
.swrow{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}
.sw{position:relative;text-align:center;padding-top:14px;background:#9ea2ad;padding:14px 4px 4px}
.nn{position:absolute;top:0;left:0;background:#14121c;color:#fff;font:bold 11px sans-serif;padding:1px 5px}
.lim{font:12px sans-serif;color:#14121c;line-height:1.4;margin:0 0 0 14px;padding-left:10px}
code{font-family:monospace}
</style></body></html>`;

const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 1220, height: 900 } });
await page.setContent(html);
await page.locator('#root').screenshot({ path: join(OUT, 'folha.png') });
await browser.close();
console.log('ok', OUT);
}
