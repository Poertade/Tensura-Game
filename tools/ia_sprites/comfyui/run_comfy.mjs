#!/usr/bin/env node
// Kit "ia_sprites" (caminho ComfyUI, para GPU NVIDIA local ou alugada; NAO serve para Polaris/RX 580): fala com um ComfyUI local (API headless) e devolve PNGs em assets/sketches/ia/<personagem>/.
// Node 22+, sem dependencias. Roda no PC do usuario (com GPU); o agente so prepara e depois integra.
//   node tools/ia_sprites/comfyui/run_comfy.mjs baixar --dir C:\ComfyUI    baixa os modelos que faltam (so os obrigatorios; --todos inclui os opcionais)
//   node tools/ia_sprites/comfyui/run_comfy.mjs doctor                      confere servidor, nos e modelos
//   node tools/ia_sprites/comfyui/run_comfy.mjs selftest                    testa upload/fila/download sem modelos
//   node tools/ia_sprites/comfyui/run_comfy.mjs concept <id> [--n 4]        conceitos (Anima + LoRA de estilo)
//   node tools/ia_sprites/comfyui/run_comfy.mjs views <id> --ref arq.png    vistas S/N/E (+W espelho) com fundo removido
//   node tools/ia_sprites/comfyui/run_comfy.mjs cutout arq.png [...]        recorte em lote (BiRefNet) de qualquer PNG
//   node tools/ia_sprites/comfyui/run_comfy.mjs finish <id> --dir S arq.png recorta a caixa, escala e ancora nos pes (sem GPU)
//   Opcoes: --hf-token (ou HF_TOKEN no ambiente, se um modelo exigir login), --dry (so mostra o grafo), --seed N, --engine klein|qwen, --url http://127.0.0.1:8188
// Nada aqui entra no jogo: a saida vai para assets/sketches/ e so vira aprovada com ordem do usuario.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, encodePng } from '../../sketch_sheet/png_mini.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const cfg = readJson(path.join(HERE, 'config_comfy.json'));
const MAP = readJson(path.join(HERE, 'workflows', '_mapa.json'));

// ---------- argumentos ----------
const argv = process.argv.slice(2);
const cmd = argv.shift();
const opt = {}; const pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) { const k = a.slice(2); const nx = argv[i + 1]; if (nx === undefined || nx.startsWith('--')) opt[k] = true; else { opt[k] = nx; i++; } }
  else pos.push(a);
}
const URL_ = String(opt.url || process.env.COMFY_URL || cfg.comfy_url).replace(/\/$/, '');
const OUT = path.resolve(ROOT, cfg.out_dir);
const die = (m) => { console.error('ERRO: ' + m); process.exit(1); };
const log = (...a) => console.log(...a);

// ---------- HTTP ----------
async function api(p, init) {
  let r;
  try { r = await fetch(URL_ + p, init); } catch (e) { die(`sem resposta de ${URL_} (${e.cause?.code || e.message}). ComfyUI esta aberto? Use --url ou COMFY_URL.`); }
  return r;
}
const getJson = async (p) => (await api(p)).json();
async function upload(file) {
  const fd = new FormData();
  fd.append('image', new Blob([fs.readFileSync(file)]), path.basename(file));
  fd.append('overwrite', 'true');
  const r = await api('/upload/image', { method: 'POST', body: fd });
  const j = await r.json();
  if (!j.name) die('upload falhou: ' + JSON.stringify(j));
  return j.name;
}
async function runGraph(graph, { label }) {
  const r = await api('/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: graph }) });
  const j = await r.json();
  if (!j.prompt_id) die(`ComfyUI recusou o grafo (${label}): ` + JSON.stringify(j.error || j).slice(0, 800) + '\n  node_errors: ' + JSON.stringify(j.node_errors || {}).slice(0, 800));
  const t0 = Date.now();
  for (;;) {
    await new Promise((s) => setTimeout(s, 1500));
    const h = (await getJson('/history/' + j.prompt_id))[j.prompt_id];
    if (!h) continue;
    if (h.status?.status_str === 'error') {
      const m = h.status.messages.find((x) => x[0] === 'execution_error');
      die(`falhou no no ${m?.[1]?.node_type} (${m?.[1]?.node_id}): ${String(m?.[1]?.exception_message).trim().slice(0, 600)}`);
    }
    if (h.outputs && h.status?.completed) { log(`  ok em ${((Date.now() - t0) / 1000).toFixed(1)} s`); return h.outputs; }
    if (Date.now() - t0 > cfg.timeout_s * 1000) die('tempo esgotado (cfg.timeout_s)');
  }
}
async function fetchImage(img) {
  const q = new URLSearchParams({ filename: img.filename, subfolder: img.subfolder || '', type: img.type || 'output' });
  const r = await api('/view?' + q);
  return Buffer.from(await r.arrayBuffer());
}

// ---------- grafos ----------
function loadGraph(name) { return readJson(path.join(HERE, 'workflows', name + '.api.json')); }
/** Remove um no de passagem (ex.: LoRA opcional) religando quem o usava ao seu "model" de entrada. */
function bypass(g, id, inputName = 'model') {
  const src = g[id].inputs[inputName];
  for (const n of Object.values(g)) for (const [k, v] of Object.entries(n.inputs)) if (Array.isArray(v) && v[0] === id) n.inputs[k] = src;
  delete g[id];
}
const seedOf = () => (opt.seed !== undefined ? Number(opt.seed) : Math.floor(Math.random() * 2 ** 31));
const ensureDir = (d) => fs.mkdirSync(d, { recursive: true });
const character = (id) => {
  const all = readJson(path.join(HERE, 'personagens.json'));
  const c = all.personagens.find((x) => x.id === id);
  if (!c) die(`personagem '${id}' nao esta em tools/ia_sprites/personagens.json`);
  return { ...c, estilo: all.estilo };
};
function saveMeta(dir, extra) {
  const f = path.join(dir, 'meta.json');
  const old = fs.existsSync(f) ? readJson(f) : { runs: [] };
  old.runs.push({ quando: new Date().toISOString(), servidor: URL_, ...extra });
  fs.writeFileSync(f, JSON.stringify(old, null, 1));
}

// ---------- comandos ----------
async function baixar() {
  // Baixa direto do Hugging Face para <ComfyUI>/models/<pasta>/. Streaming para .part e renomeia no fim (retoma do zero se cair).
  const base = opt.dir && opt.dir !== true ? path.resolve(String(opt.dir)) : die('use --dir <pasta do ComfyUI> (a que contem "models")');
  const token = opt['hf-token'] || process.env.HF_TOKEN;
  for (const m of cfg.modelos) {
    if (!m.obrigatorio && !opt.todos) continue;
    const dest = path.join(base, 'models', m.pasta, m.arquivo);
    if (fs.existsSync(dest)) { log(`ja existe  ${m.arquivo}`); continue; }
    if (!/^https?:/.test(m.url)) { log(`manual     ${m.arquivo}: ${m.url}`); continue; }
    ensureDir(path.dirname(dest));
    log(`baixando   ${m.arquivo} (${m.gb} GB, ${m.licenca})`);
    const r = await fetch(m.url, { headers: token ? { authorization: 'Bearer ' + token } : {}, redirect: 'follow' });
    if (!r.ok) { log(`  FALHOU ${r.status} ${r.statusText}${r.status === 401 || r.status === 403 ? ' (aceite a licenca na pagina do modelo e use --hf-token)' : ''}`); continue; }
    const part = dest + '.part'; const ws = fs.createWriteStream(part); let got = 0, last = 0;
    for await (const chunk of r.body) { ws.write(chunk); got += chunk.length; if (got - last > 256 * 2 ** 20) { last = got; process.stdout.write(`  ${(got / 2 ** 30).toFixed(2)} GB\r`); } }
    await new Promise((res) => ws.end(res));
    fs.renameSync(part, dest); log(`  ok ${(got / 2 ** 30).toFixed(2)} GB`);
  }
}

async function doctor() {
  const st = await getJson('/system_stats');
  log(`ComfyUI ${st.system.comfyui_version}; dispositivo: ${st.devices?.map((d) => `${d.name} (${(d.vram_total / 2 ** 30).toFixed(1)} GB)`).join(', ') || '?'}`);
  const need = [['UNETLoader', 'unet_name', 'unet'], ['CLIPLoader', 'clip_name', 'clip'], ['VAELoader', 'vae_name', 'vae'], ['LoraLoaderModelOnly', 'lora_name', 'lora'], ['LoadBackgroundRemovalModel', 'bg_removal_name', 'bg']];
  const have = {};
  for (const [cls, field, key] of need) {
    const oi = await getJson('/object_info/' + cls);
    if (!oi[cls]) { log(`  FALTA o no ${cls}: atualize o ComfyUI (>= 0.45).`); have[key] = []; continue; }
    const def = oi[cls].input.required[field]; // formato antigo: [lista]; novo (V3): ['COMBO', {options:[...]}]
    have[key] = Array.isArray(def[0]) ? def[0] : (def[1]?.options || []);
  }
  let falta = 0;
  for (const m of cfg.modelos) {
    const ok = (have[m.tipo] || []).includes(m.arquivo);
    if (!ok) falta++;
    log(`  ${ok ? 'ok   ' : (m.obrigatorio ? 'FALTA' : 'falta')}  ${m.arquivo}  -> models/${m.pasta}  (${m.gb} GB; ${m.usado_em})`);
  }
  for (const nome of Object.keys(MAP)) {
    const g = loadGraph(nome);
    const classes = [...new Set(Object.values(g).map((n) => n.class_type))];
    const oi = await getJson('/object_info');
    const sem = classes.filter((c) => !oi[c]);
    log(`  grafo ${nome}: ${sem.length ? 'nos ausentes ' + sem.join(', ') : 'todos os nos existem'}`);
  }
  log(falta ? `\n${falta} arquivo(s) de modelo ausente(s). Veja tools/ia_sprites/README.md (secao Modelos).` : '\nTudo pronto.');
}

async function selftest() {
  // upload -> fila -> historico -> download, sem nenhum modelo: inverte as cores de uma imagem pequena.
  ensureDir(OUT);
  const tmp = path.join(OUT, '_selftest_in.png');
  const px = Buffer.alloc(16 * 16 * 4); for (let i = 0; i < 256; i++) { px[i * 4] = i; px[i * 4 + 1] = 255 - i; px[i * 4 + 2] = 80; px[i * 4 + 3] = 255; }
  fs.writeFileSync(tmp, encodePng({ w: 16, h: 16, px }));
  const name = await upload(tmp);
  const g = { 1: { class_type: 'LoadImage', inputs: { image: name } }, 2: { class_type: 'ImageInvert', inputs: { image: ['1', 0] } }, 3: { class_type: 'SaveImage', inputs: { images: ['2', 0], filename_prefix: 'ia_sprites/selftest' } } };
  const outs = await runGraph(g, { label: 'selftest' });
  const buf = await fetchImage(outs['3'].images[0]);
  const d = decodePng(buf);
  fs.unlinkSync(tmp);
  const ok = d.px[0] === 255 && d.px[1] === 0 && d.px[2] === 175;
  log(`selftest ${ok ? 'OK' : 'FALHOU'}: ${d.w}x${d.h}, pixel0 = ${[...d.px.subarray(0, 4)]} (esperado 255,0,175,255)`);
  if (!ok) process.exit(1);
}

async function concept(id) {
  const c = character(id);
  const n = Number(opt.n || cfg.concept.n);
  const dir = path.join(OUT, id); ensureDir(dir);
  const m = MAP.t2i_anima;
  for (let i = 0; i < n; i++) {
    const g = loadGraph('t2i_anima'); const seed = seedOf() + i;
    g[m.prompt].inputs.text = [cfg.concept.prefixo, c.prompt_base, c.cabelo_roupa, cfg.concept.sufixo].filter(Boolean).join(', ');
    g[m.negativo].inputs.text = cfg.concept.negativo;
    g[m.tamanho].inputs.width = cfg.concept.w; g[m.tamanho].inputs.height = cfg.concept.h;
    g[m.seed.no].inputs[m.seed.campo] = seed;
    g[m.steps].inputs.steps = cfg.concept.steps; g[m.steps].inputs.cfg = cfg.concept.cfg;
    if (cfg.lora_estilo.arquivo) { g[m.lora].inputs.lora_name = cfg.lora_estilo.arquivo; g[m.lora].inputs.strength_model = cfg.lora_estilo.forca; } else bypass(g, m.lora);
    g[m.save].inputs.filename_prefix = `ia_sprites/${id}_concept`;
    if (opt.dry) { log(JSON.stringify(g, null, 1)); return; }
    log(`conceito ${i + 1}/${n} seed=${seed}`);
    const outs = await runGraph(g, { label: 'concept' });
    const f = path.join(dir, `concept_${seed}.png`);
    fs.writeFileSync(f, await fetchImage(outs[m.save].images[0]));
    saveMeta(dir, { tipo: 'concept', seed, prompt: g[m.prompt].inputs.text, lora: cfg.lora_estilo.arquivo || null, arquivo: path.basename(f) });
    log('  ->', path.relative(ROOT, f));
  }
}

async function views(id) {
  const c = character(id);
  if (!opt.ref) die('use --ref caminho/da/imagem.png (o conceito escolhido)');
  const engine = opt.engine || cfg.views.motor;
  const graphName = engine === 'qwen' ? 'view_qwen2511' : 'view_klein4b';
  const m = MAP[graphName];
  const dir = path.join(OUT, id); ensureDir(dir);
  const refName = await upload(path.resolve(opt.ref));
  const seed = seedOf();
  for (const d of cfg.views.direcoes) {
    const g = loadGraph(graphName);
    const texto = engine === 'qwen' ? cfg.views.prompts_qwen[d] : cfg.views.prompts[d];
    g[m.ref].inputs.image = refName;
    g[m.prompt].inputs.text = `${texto} ${engine === 'qwen' ? cfg.views.manter_qwen : cfg.views.manter}`.trim();
    g[m.seed.no].inputs[m.seed.campo] = seed;
    if (m.tamanho) for (const t of m.tamanho) { g[t.no].inputs.width = cfg.views.w; g[t.no].inputs.height = cfg.views.h; }
    if (engine === 'qwen' && !cfg.views.qwen_angulos) bypass(g, m.lora_angulos);
    if (engine === 'qwen' && !cfg.views.qwen_lightning) { bypass(g, m.lora_lightning); g[m.steps_no].inputs.steps = 30; g[m.steps_no].inputs.cfg = 4.0; }
    if (opt.dry) { log(JSON.stringify(g, null, 1)); return; }
    log(`vista ${d} (${engine}) seed=${seed}`);
    const outs = await runGraph(g, { label: 'views ' + d });
    const raw = path.join(dir, `raw_${d}.png`);
    fs.writeFileSync(raw, await fetchImage(outs[m.rgba].images[0]));
    finish(id, d, raw);
    saveMeta(dir, { tipo: 'view', direcao: d, motor: engine, seed, prompt: g[m.prompt].inputs.text, ref: path.basename(String(opt.ref)) });
  }
  if (cfg.views.direcoes.includes('E') && !cfg.views.direcoes.includes('W')) mirror(id, 'E', 'W');
}

async function cutout(files) {
  if (!files.length) die('passe um ou mais PNG');
  const m = MAP.cutout_birefnet; const dir = path.join(OUT, '_cutout'); ensureDir(dir);
  for (const f of files) {
    const g = loadGraph('cutout_birefnet');
    g[m.ref].inputs.image = await upload(path.resolve(f));
    if (opt.dry) { log(JSON.stringify(g, null, 1)); return; }
    const outs = await runGraph(g, { label: 'cutout' });
    const dst = path.join(dir, path.basename(f, path.extname(f)) + '_rgba.png');
    fs.writeFileSync(dst, await fetchImage(outs[m.rgba].images[0]));
    log('  ->', path.relative(ROOT, dst));
  }
}

// ---------- pos-processo local (sem GPU) ----------
/** Recorta pela caixa do alfa, escala (media por area) para caber em w x h e ancora nos pes (base, centro). */
function normalize(png, w, h, pad) {
  let x0 = png.w, y0 = png.h, x1 = -1, y1 = -1;
  for (let y = 0; y < png.h; y++) for (let x = 0; x < png.w; x++) if (png.px[(y * png.w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) die('imagem sem pixel opaco (recorte falhou?)');
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const s = Math.min((w - 2 * pad) / bw, (h - 2 * pad) / bh);
  const tw = Math.max(1, Math.round(bw * s)), th = Math.max(1, Math.round(bh * s));
  const out = Buffer.alloc(w * h * 4);
  const ox = Math.round((w - tw) / 2), oy = h - pad - th;
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    // media por area sobre o retangulo de origem (alfa pre-multiplicado)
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
  return { w, h, px: out, caixa: [x0, y0, x1, y1] };
}
function finish(id, d, file) {
  const png = decodePng(fs.readFileSync(file));
  const n = normalize(png, cfg.saida.w, cfg.saida.h, cfg.saida.margem);
  const dst = path.join(OUT, id, `${id}_${d}.png`);
  fs.writeFileSync(dst, encodePng(n));
  log(`  -> ${path.relative(ROOT, dst)} (${n.w}x${n.h}, caixa origem ${n.caixa.join(',')})`);
  return dst;
}
function mirror(id, from, to) {
  const png = decodePng(fs.readFileSync(path.join(OUT, id, `${id}_${from}.png`)));
  const px = Buffer.alloc(png.px.length);
  for (let y = 0; y < png.h; y++) for (let x = 0; x < png.w; x++) png.px.copy(px, (y * png.w + x) * 4, (y * png.w + (png.w - 1 - x)) * 4, (y * png.w + (png.w - 1 - x)) * 4 + 4);
  fs.writeFileSync(path.join(OUT, id, `${id}_${to}.png`), encodePng({ w: png.w, h: png.h, px }));
  log(`  -> ${id}_${to}.png (espelho de ${from})`);
}

// ---------- despacho ----------
const table = {
  baixar: () => baixar(), doctor: () => doctor(), selftest: () => selftest(), concept: () => concept(pos[0] || die('uso: concept <id>')),
  views: () => views(pos[0] || die('uso: views <id> --ref arq.png')), cutout: () => cutout(pos),
  finish: () => { const id = pos[0], f = pos[1]; if (!id || !f || !opt.dir) die('uso: finish <id> --dir S arq.png'); ensureDir(path.join(OUT, id)); finish(id, String(opt.dir), path.resolve(f)); },
};
if (!table[cmd]) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 11).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(cmd ? 1 : 0); }
await table[cmd]();
