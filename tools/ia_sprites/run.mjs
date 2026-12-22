#!/usr/bin/env node
// Kit "ia_sprites" para PC com AMD Polaris (RX 580 8 GB): chama o stable-diffusion.cpp (Vulkan) em lote e grava PNGs em assets/ia_entrada/.
// Node 22+. Recorte de fundo em Node (onnxruntime-node, CPU). Nada de Python, ROCm, CUDA ou DirectML.
//   node run.mjs instalar         baixa o stable-diffusion.cpp (Vulkan) para ./sd  (API do GitHub; precisa de internet)
//   node run.mjs baixar           baixa modelos de config.json "downloads" (so os dos perfis em uso: --todos baixa tudo)
//   node run.mjs doctor           confere sd-cli, modelos, referencias
//   node run.mjs lote [lote.json] gera os itens (pula o que ja existe; ctrl+c e retoma depois)
//   node run.mjs recortar a.png.. tira o fundo (BiRefNet CPU) e grava a_rgba.png ao lado
//   Opcoes: --dry (mostra os comandos sem rodar), --so <id> (so esse item), --sd caminho/do/sd-cli
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { baixarModelo, recortar } from './recorte.mjs';
import { ancorar, espelhar } from './pos.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const cfg = readJson(path.join(HERE, 'config.json'));
const argv = process.argv.slice(2), cmd = argv.shift();
const opt = {}, pos = [];
for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const nx = argv[i + 1]; if (nx === undefined || nx.startsWith('--')) opt[a.slice(2)] = true; else { opt[a.slice(2)] = nx; i++; } } else pos.push(a); }
const die = (m) => { console.error('ERRO: ' + m); process.exit(1); };
const log = (...a) => console.log(...a);
const kit = (p) => path.resolve(HERE, p);
const OUT = path.resolve(ROOT, cfg.out_dir);
const SD = opt.sd && opt.sd !== true ? path.resolve(String(opt.sd)) : kit(cfg.sd_cli);
const ensureDir = (d) => fs.mkdirSync(d, { recursive: true });

// ---------- argumentos do sd-cli (flags conferidas no codigo-fonte do stable-diffusion.cpp, mestre 2026-12-22) ----------
function montarArgs(perfil, item, seed, saida, lotePrompt) {
  const a = [];
  if (perfil.modelo) a.push('-m', kit(perfil.modelo));
  if (perfil.diffusion) a.push('--diffusion-model', kit(perfil.diffusion));
  if (perfil.llm) a.push('--llm', kit(perfil.llm));
  if (perfil.vae) a.push('--vae', kit(perfil.vae));
  const lora = (item.lora || []).map((l) => `<lora:${l.nome}:${l.peso ?? 0.8}>`).join(' ');
  a.push('-p', [lotePrompt, lora].filter(Boolean).join(' '));
  const neg = item.negativo ?? cfg.negativo_padrao;
  if (neg && !item.ref) a.push('-n', neg);
  a.push('-W', String(item.w || perfil.w), '-H', String(item.h || perfil.h), '--steps', String(item.steps || perfil.steps), '--cfg-scale', String(item.cfg ?? perfil.cfg));
  if (perfil.sampler) a.push('--sampling-method', perfil.sampler);
  a.push('-s', String(seed), '-o', saida);
  if (item.lora?.length) a.push('--lora-model-dir', kit(cfg.lora_dir));
  if (item.ref) a.push('-r', path.resolve(ROOT, item.ref));
  a.push(...(perfil.extra || []));
  return a;
}

function rodarSd(args, rotulo) {
  if (opt.dry) { log(`  [dry] ${path.basename(SD)} ${args.map((x) => (/\s/.test(x) ? JSON.stringify(x) : x)).join(' ')}`); return true; }
  const t0 = Date.now();
  const r = spawnSync(SD, args, { stdio: 'inherit' });
  if (r.error) die(`nao consegui rodar ${SD}: ${r.error.message}. Rode primeira_vez.bat (ou: node run.mjs instalar).`);
  log(`  ${r.status === 0 ? 'ok' : 'FALHOU (codigo ' + r.status + ')'} ${rotulo} em ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  return r.status === 0;
}

const sidecar = (png, extra) => fs.writeFileSync(png.replace(/\.png$/, '.json'), JSON.stringify({ quando: new Date().toISOString(), ...extra }, null, 1));

function posProcessar(png, id, nome) {
  const buf = fs.readFileSync(png);
  return (async () => {
    const modelo = await baixarModelo(kit(cfg.recorte.modelo));
    const rgba = await recortar(buf, modelo);
    const dir = path.dirname(png);
    const f1 = path.join(dir, nome + '_rgba.png'); fs.writeFileSync(f1, rgba);
    const f2 = path.join(dir, nome + '_sprite.png'); fs.writeFileSync(f2, ancorar(rgba, cfg.saida.w, cfg.saida.h, cfg.saida.margem));
    log(`  recorte -> ${path.relative(ROOT, f2)}`);
    return f2;
  })();
}

async function lote(arquivo) {
  const f = path.resolve(arquivo || kit('lote.json'));
  const itens = readJson(f).itens.filter((i) => !i.pular && (!opt.so || i.id === opt.so));
  if (!itens.length) die('nenhum item para rodar (veja "pular" e --so)');
  const fila = [], espelhos = []; // recortes rodam no fim: o ONNX nao disputa RAM com o sd-cli durante a geracao
  for (const item of itens) {
    const dir = path.join(OUT, item.id); if (!opt.dry) ensureDir(dir);
    if (item.modo === 'txt2img') {
      const perfil = cfg.perfis[item.perfil] || die(`perfil '${item.perfil}' nao existe em config.json`);
      for (let k = 0; k < (item.n || 1); k++) {
        const seed = (item.seed ?? 1) + k, nome = `txt2img_${seed}`, png = path.join(dir, nome + '.png');
        if (fs.existsSync(png)) { log(`pulando ${item.id}/${nome} (ja existe)`); } else {
          log(`gerando ${item.id}/${nome} [${item.perfil}]`);
          if (!rodarSd(montarArgs(perfil, item, seed, png, item.prompt), nome)) continue;
          if (!opt.dry) sidecar(png, { modo: 'txt2img', perfil: item.perfil, seed, prompt: item.prompt, lora: item.lora || [] });
        }
        if (item.recortar && fs.existsSync(png) && !fs.existsSync(png.replace(/\.png$/, '_sprite.png')) && !opt.dry) fila.push([png, item.id, nome]);
      }
    } else if (item.modo === 'vistas') {
      if (!item.ref || !fs.existsSync(path.resolve(ROOT, item.ref))) { log(`pulando ${item.id}: referencia '${item.ref}' nao existe (gere o conceito primeiro)`); continue; }
      const v = cfg.vistas, perfil = cfg.perfis[item.perfil || v.perfil], seed = item.seed ?? 1;
      for (const d of v.direcoes) {
        const png = path.join(dir, `vista_${d}.png`);
        if (!fs.existsSync(png)) {
          log(`gerando ${item.id}/vista_${d} [${item.perfil || v.perfil}]`);
          if (!rodarSd(montarArgs(perfil, { ...item, lora: [] }, seed, png, `${v.prompts[d]} ${v.manter}`), `vista ${d}`)) continue;
          if (!opt.dry) sidecar(png, { modo: 'vistas', direcao: d, seed, ref: item.ref });
        } else log(`pulando ${item.id}/vista_${d} (ja existe)`);
        if (item.recortar !== false && fs.existsSync(png) && !fs.existsSync(png.replace(/\.png$/, '_sprite.png')) && !opt.dry) fila.push([png, item.id, `vista_${d}`]);
      }
      espelhos.push(dir);
    } else die(`modo desconhecido '${item.modo}' em ${item.id}`);
  }
  for (const [png, id, nome] of fila) await posProcessar(png, id, nome);
  for (const dir of espelhos) {
    const e = path.join(dir, 'vista_E_sprite.png'), w = path.join(dir, 'vista_W_sprite.png');
    if (fs.existsSync(e) && !fs.existsSync(w)) { fs.writeFileSync(w, espelhar(fs.readFileSync(e))); log(`  ${path.relative(ROOT, w)} (espelho de E)`); }
  }
  log('\nfim do lote. PNGs em ' + path.relative(ROOT, OUT));
}

async function baixarArquivo(url, dest) {
  ensureDir(path.dirname(dest));
  const r = await fetch(url, { redirect: 'follow', headers: process.env.HF_TOKEN ? { authorization: 'Bearer ' + process.env.HF_TOKEN } : {} });
  if (!r.ok) { log(`  FALHOU ${r.status} (${url})${r.status === 401 || r.status === 403 ? ': aceite a licenca na pagina do modelo e defina HF_TOKEN' : ''}`); return false; }
  const part = dest + '.part', ws = fs.createWriteStream(part); let got = 0, last = 0;
  for await (const c of r.body) { ws.write(c); got += c.length; if (got - last > 256 * 2 ** 20) { last = got; process.stdout.write(`  ${(got / 2 ** 30).toFixed(2)} GB\r`); } }
  await new Promise((res) => ws.end(res));
  fs.renameSync(part, dest); log(`  ok ${(got / 2 ** 30).toFixed(2)} GB`); return true;
}

async function baixar() {
  const usados = new Set(['recorte', ...(JSON.parse(fs.readFileSync(opt.lote ? String(opt.lote) : kit('lote.json'), 'utf8')).itens || []).filter((i) => !i.pular).map((i) => i.perfil).filter(Boolean), cfg.vistas.perfil]);
  for (const d of cfg.downloads) {
    if (!opt.todos && !usados.has(d.perfil)) continue;
    const dest = kit(d.destino);
    if (fs.existsSync(dest)) { log(`ja existe  ${d.destino}`); continue; }
    log(`baixando   ${d.destino} (${d.gb} GB, ${d.licenca})${d._nota ? '\n  nota: ' + d._nota : ''}`);
    await baixarArquivo(d.url, dest);
  }
  for (const m of cfg.manual) log(`MANUAL     ${m.destino}  <-  ${m.onde}`);
}

async function instalar() {
  // Descobre o ultimo release pela API do GitHub e baixa o zip Vulkan de Windows (nome padrao do CI: sd-master-<sha>-bin-win-vulkan-x64.zip).
  const r = await fetch('https://api.github.com/repos/leejet/stable-diffusion.cpp/releases/latest', { headers: { 'user-agent': 'ia-sprites-kit' } });
  if (!r.ok) die(`API do GitHub respondeu ${r.status}. Baixe manualmente o zip "...bin-win-vulkan-x64.zip" em github.com/leejet/stable-diffusion.cpp/releases e extraia em ${kit('sd')}`);
  const rel = await r.json();
  const alvo = process.platform === 'win32' ? /bin-win-vulkan-x64\.zip$/ : /bin-Linux-.*-x86_64-vulkan\.zip$/;
  const asset = rel.assets.find((x) => alvo.test(x.name));
  if (!asset) die('nao achei o zip Vulkan neste release; veja a pagina de releases. Ativos: ' + rel.assets.map((x) => x.name).join(', '));
  log(`release ${rel.tag_name}: ${asset.name} (${(asset.size / 2 ** 20).toFixed(0)} MB)`);
  const zip = kit('sd_download.zip');
  if (!(await baixarArquivo(asset.browser_download_url, zip))) die('download falhou');
  ensureDir(kit('sd'));
  const x = spawnSync('tar', ['-xf', zip, '-C', kit('sd')], { stdio: 'inherit' }); // Windows 10+ e Linux tem tar que le zip
  fs.unlinkSync(zip);
  if (x.status !== 0) die('nao consegui extrair com tar; extraia o zip manualmente em ' + kit('sd'));
  log('instalado em ' + kit('sd') + (fs.existsSync(SD) ? '' : ` (atencao: ${path.basename(SD)} nao esta na raiz; ajuste "sd_cli" em config.json)`));
}

function doctor() {
  let falta = 0;
  const ok = (c, m) => { log(`  ${c ? 'ok   ' : 'FALTA'} ${m}`); if (!c) falta++; };
  ok(fs.existsSync(SD), `sd-cli: ${SD}`);
  if (fs.existsSync(SD)) { const r = spawnSync(SD, ['--help'], { encoding: 'utf8' }); ok(r.status === 0 && /--diffusion-model/.test(r.stdout + r.stderr), 'sd-cli responde e tem --diffusion-model'); }
  const itens = readJson(kit('lote.json')).itens.filter((i) => !i.pular);
  const perfis = new Set([...itens.map((i) => i.perfil), ...(itens.some((i) => i.modo === 'vistas') ? [cfg.vistas.perfil] : [])].filter(Boolean));
  for (const p of perfis) { const pf = cfg.perfis[p]; if (!pf) { ok(false, `perfil ${p} nao existe`); continue; } for (const k of ['modelo', 'diffusion', 'llm', 'vae']) if (pf[k]) ok(fs.existsSync(kit(pf[k])), `${p}.${k}: ${pf[k]}`); }
  for (const i of itens) for (const l of i.lora || []) ok(fs.existsSync(path.join(kit(cfg.lora_dir), l.nome + '.safetensors')), `lora ${l.nome}`);
  ok(fs.existsSync(kit('node_modules/onnxruntime-node')), 'onnxruntime-node (rode npm install nesta pasta)');
  ok(fs.existsSync(kit(cfg.recorte.modelo)), `modelo de recorte ${cfg.recorte.modelo} (baixa sozinho no 1o uso)`);
  log(falta ? `\n${falta} pendencia(s).` : '\nTudo pronto.');
}

async function recortarCmd(files) {
  if (!files.length) die('passe um ou mais PNG');
  const modelo = await baixarModelo(kit(cfg.recorte.modelo));
  for (const f of files) { const out = f.replace(/\.png$/i, '_rgba.png'); fs.writeFileSync(out, await recortar(fs.readFileSync(f), modelo)); log('  ->', out); }
}

const table = { instalar, baixar, doctor, lote: () => lote(pos[0]), recortar: () => recortarCmd(pos) };
{
  if (!table[cmd]) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 11).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(cmd ? 1 : 0); }
  await table[cmd]();
}
