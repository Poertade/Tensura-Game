import { Application, Assets, Container, Graphics, Sprite, Text, Texture, TilingSprite } from "pixi.js";
import { gameData, t } from "../data/loader.ts";
import { followerName, unitAssetId, unitDef } from "../sim/followers.ts";
import type { AssetDef, MapDef } from "../data/types.ts";
import type { GameState, SimEvent } from "../sim/types.ts";
import type { Ghost } from "../ui/village.ts";
import { tileTypeAt } from "../sim/world.ts";
import { timeOfDay, tintAt } from "../sim/time.ts";
import { regionAt } from "../sim/worldgen.ts";
import { Lighting, type LightSpec } from "./lighting.ts";
import { rand } from "../sim/rng.ts";
import { decorFor } from "./decor.ts";
import { TILE_H, TILE_W, toScreen, toWorld } from "./iso.ts";

import { characterLayers } from "./character.ts";
import { urlOf } from "./assetUrls.ts";

/** Efeito de papel ativo? (data/style.json, desligavel com ?paper=0 na URL; ?light=0 desliga luz e neblina). */
const LIGHT_ON = new URLSearchParams(location.search).get("light") !== "0";
const paperOn = (): boolean => gameData.style.paper.enabled && new URLSearchParams(location.search).get("paper") !== "0";

/** Textura de papel ladrilhavel: tom de fundo + granulado + fibras curtas (multiplicada sobre o mundo). */
function paperTexture(tone: string): Texture {
  const n = 256, cv = document.createElement("canvas"); cv.width = cv.height = n;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = tone; ctx.fillRect(0, 0, n, n);
  const img = ctx.getImageData(0, 0, n, n), d = img.data;
  for (let i = 0; i < n * n; i++) { // granulado fino
    const g = 1 - rand(i, 7, 3) * 0.16 - (rand(i, 9, 5) > 0.97 ? 0.12 : 0);
    d[i * 4] *= g; d[i * 4 + 1] *= g; d[i * 4 + 2] *= g;
  }
  ctx.putImageData(img, 0, 0);
  ctx.lineCap = "round";
  for (let i = 0; i < 170; i++) { // fibras (com repeticao nas bordas para ladrilhar)
    const x = rand(i, 1, 11) * n, y = rand(i, 2, 11) * n, a = rand(i, 3, 11) * Math.PI * 2, len = 4 + rand(i, 4, 11) * 12;
    ctx.strokeStyle = `rgba(90,70,50,${0.05 + rand(i, 5, 11) * 0.07})`; ctx.lineWidth = 0.6 + rand(i, 6, 11) * 0.8;
    for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
      ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len); ctx.stroke();
    }
  }
  const tex = Texture.from(cv); tex.source.style.addressMode = "repeat";
  return tex;
}

const color = (hex: string | undefined) => (hex ? parseInt(hex.slice(1), 16) : 0xff00ff);
type Dir = "s" | "e" | "n" | "w";

/** Direcao de tela (4 direcoes) a partir de um angulo de mundo. */
function screenDir(angle: number): Dir {
  const dx = (Math.cos(angle) - Math.sin(angle)) * TILE_W / 2;
  const dy = (Math.cos(angle) + Math.sin(angle)) * TILE_W / 2; // desfaz a compressao 2:1
  const a = Math.atan2(dy, dx) * 180 / Math.PI;
  if (Math.abs(a) <= 45) return "e";
  if (a > 45 && a < 135) return "s";
  if (a < -45 && a > -135) return "n";
  return "w";
}

interface View { c: Container; sprite: Sprite | null; asset: AssetDef; label?: Text; ring?: { sprite: Sprite | null; id: string }; icon?: { sprite: Sprite | null; id: string }; job?: { sprite: Sprite | null; id: string }; layers?: { sprite: Sprite | null; asset: AssetDef; node: Container }[] }
interface ChunkView { floor: Container; items: Container[] }
interface Floating { text: Text; life: number; vy: number }

export class Renderer {
  app = new Application();
  private world = new Container();
  private floor = new Container();
  private entities = new Container();
  private fx = new Graphics();
  private floats = new Container();
  private textures = new Map<string, Texture>(); // chave: file
  private views = new Map<string, View>();
  private floating: Floating[] = [];
  private swings: { x: number; y: number; angle: number; range: number; arc: number; life: number; kind: string }[] = [];
  private cam = { x: 0, y: 0 };
  private builtMap = "";
  private chunks = new Map<string, ChunkView>();
  private firstFrame = true;
  private ghost: Container | null = null;
  /** Texturas de transicao entre terrenos (vizinho mascarado por gradiente), chave: asset|direcao. */
  private blends = new Map<string, Texture | null>();
  /** Iluminacao do ciclo dia/noite: retangulo de tela inteira que multiplica as cores. */
  private lighting!: Lighting;
  private grain: TilingSprite | null = null;
  private baseScale = new WeakMap<Sprite, { x: number; y: number }>();
  private lightByAsset = new Map<string, (typeof gameData.lighting.sources)[number]>();

  async init(): Promise<void> {
    await this.app.init({ resizeTo: window, background: 0x0d0b10, antialias: true });
    document.body.prepend(this.app.canvas);
    this.entities.sortableChildren = true;
    this.floor.sortableChildren = true;
    this.world.addChild(this.floor, this.fx, this.entities, this.floats);
    this.app.stage.addChild(this.world);
    if (paperOn()) {
      const gr = gameData.style.paper.grain;
      this.grain = new TilingSprite({ texture: paperTexture(gr.tone), width: 2, height: 2 });
      this.grain.blendMode = "multiply"; this.grain.alpha = gr.strength; this.grain.tileScale.set(gr.scale);
      this.app.stage.addChild(this.grain);
    }
    this.lighting = new Lighting(this.app.renderer);
    this.app.stage.addChild(this.lighting.fog, this.lighting.overlay);
    for (const l of gameData.lighting.sources) this.lightByAsset.set(l.asset_id, l);
    for (const a of Object.values(gameData.assets)) {
      for (const file of [a.file, ...Object.values(a.directions ?? {})]) {
        const url = file ? urlOf(file) : undefined;
        if (file && url && !this.textures.has(file)) this.textures.set(file, await Assets.load(url));
      }
    }
  }

  /** Converte posicao do mouse (px de tela) em coordenadas de mundo. */
  screenToWorld(px: number, py: number) {
    return toWorld(px - this.world.x, py - this.world.y);
  }

  private texFor(a: AssetDef, dir?: Dir): Texture | undefined {
    const file = a.directions ? a.directions[dir ?? "s"] : a.file;
    return file ? this.textures.get(file) : undefined;
  }

  /** Vizinho do tile em cada direcao: [dx, dy, coeficientes (u,v) da distancia da borda em relacao ao centro]. */
  private static BLEND_DIRS: [number, number, number, number][] = [[1, 0, 1, 1], [-1, 0, -1, -1], [0, 1, -1, 1], [0, -1, 1, -1]];

  /** Textura do tile vizinho com alfa em gradiente rumo a borda `dirIdx` (mistura suave entre terrenos). */
  private blendTexture(a: AssetDef, dirIdx: number): Texture | null {
    const key = `${a.id}|${dirIdx}`;
    if (this.blends.has(key)) return this.blends.get(key) ?? null;
    const tex = this.texFor(a);
    const src = tex?.source.resource as CanvasImageSource | undefined;
    let out: Texture | null = null;
    if (tex && src) {
      const w = tex.source.pixelWidth, h = tex.source.pixelHeight, k = w / 128;
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const ctx = cv.getContext("2d")!;
      ctx.drawImage(src, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h), d = img.data;
      const [, , cu, cv2] = Renderer.BLEND_DIRS[dirIdx];
      const width = gameData.balance.world.blend_width, max = gameData.balance.world.blend_alpha;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = (x / k - 64) / 64, dy = (y / k - 32) / 32;
        const inside = Math.abs(dx) + Math.abs(dy) <= 1;
        const e = cu * dx + cv2 * dy; // 1 na borda do tile voltada ao vizinho
        let f = inside ? Math.min(1, Math.max(0, (e - (1 - width)) / width)) : 0;
        f = f * f * (3 - 2 * f);
        d[(y * w + x) * 4 + 3] *= f * max;
      }
      ctx.putImageData(img, 0, 0);
      out = Texture.from(cv);
    }
    this.blends.set(key, out);
    return out;
  }

  private makeSprite(a: AssetDef, dir?: Dir): Sprite | null {
    const tex = this.texFor(a, dir);
    if (!tex) return null;
    const s = new Sprite(tex);
    s.anchor.set(a.anchor.x, a.anchor.y);
    s.width = a.size.w; s.height = a.size.h;
    return s;
  }

  private placeholder(a: AssetDef): Graphics {
    const { w, h } = a.size;
    const g = new Graphics();
    g.ellipse(0, 0, w * 0.4, h * 0.1).fill({ color: 0x000000, alpha: 0.35 });
    g.roundRect(-w * a.anchor.x + w * 0.1, -h * a.anchor.y, w * 0.8, h * 0.9, 8).fill(color(a.placeholder_color));
    return g;
  }

  /** Placeholder de construcao: caixa isometrica com a pegada (w x h tiles) na cor do manifesto. */
  private boxPlaceholder(a: AssetDef, fw: number, fh: number, alpha = 1): Graphics {
    const g = new Graphics(), col = color(a.placeholder_color);
    const P = (x: number, y: number, z = 0) => { const p = toScreen(x, y); return [p.x, p.y - z]; };
    const H = Math.max(18, a.size.h * 0.45), x0 = -fw / 2, y0 = -fh / 2, x1 = fw / 2, y1 = fh / 2;
    g.poly([...P(x0, y1), ...P(x1, y1), ...P(x1, y1, H), ...P(x0, y1, H)]).fill({ color: col, alpha }).stroke({ color: 0, alpha: 0.35 * alpha, width: 1 });
    g.poly([...P(x1, y0), ...P(x1, y1), ...P(x1, y1, H), ...P(x1, y0, H)]).fill({ color: col, alpha }).stroke({ color: 0, alpha: 0.5 * alpha, width: 1 });
    g.poly([...P(x0, y0, H), ...P(x1, y0, H), ...P(x1, y1, H), ...P(x0, y1, H)]).fill({ color: col, alpha: alpha * 0.85 }).stroke({ color: 0xffffff, alpha: 0.2 * alpha, width: 1 });
    return g;
  }

  private nodeView(n: GameState["nodes"][number]): View {
    const def = gameData.resources[n.resourceId], key = `n${n.uid}`;
    const variant = def.variants?.[n.uid % def.variants.length];
    const depleted = n.respawn > 0;
    const asset = gameData.assets[depleted ? (variant?.depleted_asset_id ?? def.depleted_asset_id ?? def.asset_id) : (variant?.asset_id ?? def.asset_id)];
    let v = this.views.get(key);
    if (v && v.asset !== asset) { v.c.destroy({ children: true }); this.views.delete(key); v = undefined; }
    if (!v) {
      const c = new Container(); const sprite = this.makeSprite(asset);
      c.addChild(sprite ?? this.placeholder(asset));
      this.entities.addChild(c); v = { c, sprite, asset }; this.views.set(key, v);
    }
    return v;
  }

  private buildingView(b: GameState["buildings"][number], level: number): View {
    const def = gameData.buildings[b.buildingId], key = `b${b.uid}`, asset = gameData.assets[def.level_asset_ids?.[level] ?? def.asset_id];
    let v = this.views.get(key);
    if (v && v.asset !== asset) { v.c.destroy({ children: true }); this.views.delete(key); v = undefined; }
    if (!v) {
      const c = new Container(); const sprite = this.makeSprite(asset);
      c.addChild(sprite ?? this.boxPlaceholder(asset, def.footprint.w, def.footprint.h));
      this.entities.addChild(c); v = { c, sprite, asset }; this.views.set(key, v);
    }
    return v;
  }

  private tuftPlaceholder(a: AssetDef): Graphics {
    const w = a.size.w * 0.5, h = a.size.h * 0.6, g = new Graphics();
    for (const dx of [-0.35, 0, 0.35]) g.poly([dx * w - 2, 0, dx * w + 2, 0, dx * w * 1.4, -h * (dx === 0 ? 1 : 0.7)]).fill(color(a.placeholder_color));
    return g;
  }

  /** Constroi os sprites de um chunk (chao em `floor`, paredes e decoracoes em `entities` com zIndex). */
  private buildChunk(map: MapDef, cx: number, cy: number): ChunkView | null {
    const chunk = map.chunks.find((c) => c.cx === cx && c.cy === cy);
    if (!chunk) return null;
    const floor = new Container(), items: Container[] = [];
    floor.zIndex = cx + cy; // chunks mais ao sul/leste por cima (as bordas laterais dos tiles se sobrepoem)
    this.floor.addChild(floor);
    chunk.rows.forEach((row, ry) => [...row].forEach((_, rx) => {
      const tx = cx * map.chunk_size + rx, ty = cy * map.chunk_size + ry;
      const type = tileTypeAt(map, tx, ty);
      if (!type) return;
      const tt = map.tile_types[type];
      const ids = tt.variant_asset_ids ?? [tt.asset_id];
      const asset = gameData.assets[ids[(tx * 7 + ty * 13) % ids.length]];
      const p = toScreen(tx + 0.5, ty + 0.5);
      const layerH = Math.max(0, asset.size.h - TILE_H);
      const place = (lift: number, parent: Container, z?: number) => {
        const sp = this.makeSprite(asset);
        let node: Container;
        if (sp) node = sp;
        else {
          const g = new Graphics(); const col = color(asset.placeholder_color);
          g.poly([0, -TILE_H / 2, TILE_W / 2, 0, 0, TILE_H / 2, -TILE_W / 2, 0]).fill(col).stroke({ color: 0, alpha: 0.3, width: 1 });
          node = g;
        }
        node.position.set(p.x, p.y - lift);
        if (z !== undefined) { node.zIndex = z; items.push(node); }
        parent.addChild(node);
      };
      if (tt.tall) place(0, this.entities, tx + ty + 0.5);
      else if (tt.walkable || !tt.layers) {
        place(0, floor);
        if (asset.file) Renderer.BLEND_DIRS.forEach(([ox, oy], i) => {
          const nt = tileTypeAt(map, tx + ox, ty + oy);
          if (!nt || nt === type) return;
          const nd = map.tile_types[nt];
          if (nd.tall || !(nd.walkable || !nd.layers)) return;
          const nids = nd.variant_asset_ids ?? [nd.asset_id];
          const na = gameData.assets[nids[((tx + ox) * 7 + (ty + oy) * 13) % nids.length]];
          const bt = this.blendTexture(na, i);
          if (!bt) return;
          const ov = new Sprite(bt);
          ov.anchor.set(asset.anchor.x, asset.anchor.y); ov.width = asset.size.w; ov.height = asset.size.h;
          ov.position.set(p.x, p.y);
          floor.addChild(ov);
        });
        for (const d of decorFor(map, type, tx, ty)) {
          const da = gameData.assets[d.assetId], dp = toScreen(d.x, d.y);
          const node: Container = this.makeSprite(da) ?? this.tuftPlaceholder(da);
          node.position.set(dp.x, dp.y);
          node.zIndex = d.x + d.y - 0.01; // atras de quem esta no mesmo ponto
          items.push(node);
          this.entities.addChild(node);
        }
      } else for (let l = 0; l <= tt.layers; l++) place(l * layerH, this.entities, tx + ty + 0.5 + l * 0.001);
    }));
    return { floor, items };
  }

  /** Carrega os chunks perto da camera e descarta os distantes (mundo grande). */
  private streamChunks(map: MapDef, px: number, py: number, all: boolean): void {
    if (this.builtMap !== map.id) {
      for (const c of this.chunks.values()) { c.floor.destroy({ children: true }); for (const i of c.items) i.destroy({ children: true }); }
      this.chunks.clear(); this.builtMap = map.id; all = true;
    }
    // chunks que cruzam o retangulo da tela (em coordenadas u = x-y, v = x+y relativas a camera) + margem para sprites altos
    const margin = 4, hu = this.app.screen.width / TILE_W + margin, hv = this.app.screen.height / TILE_H + margin;
    const cs = map.chunk_size, pcx = Math.floor(px / cs), pcy = Math.floor(py / cs);
    const R = Math.ceil((hu + hv) / 2 / cs) + 1;
    const want: [number, number, number][] = [], keep = new Set<string>();
    for (let cy = pcy - R; cy <= pcy + R; cy++) for (let cx = pcx - R; cx <= pcx + R; cx++) {
      const x0 = cx * cs - px, x1 = x0 + cs, y0 = cy * cs - py, y1 = y0 + cs;
      const umin = x0 - y1, umax = x1 - y0, vmin = x0 + y0, vmax = x1 + y1;
      if (umax < -hu || umin > hu || vmax < -hv || vmin > hv) continue;
      want.push([cx, cy, (cx - pcx) ** 2 + (cy - pcy) ** 2]); keep.add(`${cx},${cy}`);
    }
    want.sort((a, b) => a[2] - b[2]);
    for (const [k, c] of this.chunks) if (!keep.has(k)) { c.floor.destroy({ children: true }); for (const i of c.items) i.destroy({ children: true }); this.chunks.delete(k); }
    let budget = all ? Infinity : gameData.balance.world.load_chunks_per_frame;
    for (const [cx, cy] of want) {
      if (budget <= 0) break;
      const k = `${cx},${cy}`;
      if (this.chunks.has(k)) continue;
      const c = this.buildChunk(map, cx, cy);
      if (c) { this.chunks.set(k, c); budget--; }
    }
  }

  private view(key: string, asset: AssetDef): View {
    let v = this.views.get(key);
    if (!v) {
      const c = new Container();
      const sprite = this.makeSprite(asset);
      c.addChild(sprite ?? this.placeholder(asset));
      // sombra sob os pes
      c.addChildAt(this.contactShadow(asset, !key.startsWith("p")), 0);
      this.entities.addChild(c);
      v = { c, sprite, asset }; this.views.set(key, v);
    }
    return v;
  }

  /** Sombra elíptica sob os pés; seres usam o estilo de papel (data/style.json), props mantêm a sombra simples. */
  private contactShadow(a: AssetDef, being: boolean): Graphics {
    const cs = gameData.style.paper.contact_shadow, p = being && paperOn();
    return new Graphics().ellipse(0, 0, a.size.w * (p ? cs.width : 0.28), a.size.h * (p ? cs.height : 0.05)).fill({ color: 0, alpha: p ? cs.alpha : 0.3 });
  }

  /** Tremida do traço: sprites dos seres recebem micro-rotacao/escala/deslocamento sorteados a cada tique (fps do estilo). */
  private applyBoil(time: number): void {
    const b = gameData.style.paper.boil;
    if (!paperOn() || b.fps <= 0) return;
    const tick = Math.floor(time * b.fps);
    for (const [key, v] of this.views) {
      const c0 = key.charCodeAt(0);
      if (key !== "player" && c0 !== 101 && c0 !== 109 && c0 !== 102) continue; // player, e(nemigos), m(NPCs), f(subordinados)
      const seed = key === "player" ? 1 : Number(key.slice(1)) + 7 * c0;
      const r = (k: number) => rand(seed, tick, k) * 2 - 1;
      const rot = r(1) * b.rotation_deg * Math.PI / 180, sc = 1 + r(2) * b.scale, ox = r(3) * b.offset_px, oy = r(4) * b.offset_px;
      for (const sp of v.layers ? v.layers.map((l) => l.sprite) : [v.sprite]) {
        if (!sp) continue;
        let base = this.baseScale.get(sp);
        if (!base) { base = { x: sp.scale.x, y: sp.scale.y }; this.baseScale.set(sp, base); }
        sp.rotation = rot; sp.scale.set(base.x * sc, base.y * (2 - sc)); sp.position.set(ox, oy);
      }
    }
  }

  /** Personagem em camadas (corpo/cabelo/etc. tingidos pela aparencia escolhida). */
  private playerView(state: GameState): View {
    let v = this.views.get("player");
    if (v) return v;
    const base = gameData.assets[gameData.player.asset_id];
    const c = new Container();
    c.addChild(this.contactShadow(base, true));
    const layers: NonNullable<View["layers"]> = [];
    for (const l of characterLayers(gameData, state.raceId, state.appearance)) {
      const asset = gameData.assets[l.assetId];
      const sprite = this.makeSprite(asset);
      const node: Container = sprite ?? this.placeholder(asset);
      if (sprite && l.tint) sprite.tint = parseInt(l.tint.slice(1), 16);
      node.alpha = l.alpha;
      c.addChild(node);
      layers.push({ sprite, asset, node });
    }
    this.entities.addChild(c);
    v = { c, sprite: null, asset: base, layers };
    this.views.set("player", v);
    return v;
  }

  /** Rotulo de nome sob o sprite (criado uma vez por unidade, atualizado se o texto mudar). */
  private label(v: View & { label?: Text }, text: string, y: number): void {
    if (!v.label) {
      v.label = new Text({ text, style: { fill: 0xe8e2f0, fontSize: 12, fontWeight: "bold", stroke: { color: 0x000000, width: 3 } } });
      v.label.anchor.set(0.5, 1); v.c.addChild(v.label);
    } else if (v.label.text !== text) v.label.text = text;
    v.label.position.set(0, y);
  }

  /** Sprite auxiliar (anel de postura, icone) dentro da vista; troca de asset quando muda. O anel fica atras do corpo. */
  private decal(v: View, slot: "ring" | "icon" | "job", assetId: string | null, x: number, y: number): void {
    const cur = v[slot];
    if ((cur?.id ?? null) === assetId) return;
    cur?.sprite?.destroy();
    if (assetId === null) { v[slot] = undefined; return; }
    const asset = gameData.assets[assetId], sprite = this.makeSprite(asset);
    if (sprite) { sprite.position.set(x, y); v.c.addChildAt(sprite, slot === "ring" ? 1 : v.c.children.length); }
    v[slot] = { sprite, id: assetId };
  }

  /** NPCs e subordinados: sprite, rotulo, anel de postura, barra de PV, selecao e ordens. */
  private units(state: GameState, g: Graphics, alive: Set<string>, ui: { selected: Set<number> }): void {
    for (const n of state.npcs) {
      const def = gameData.npcs[n.npcId], asset = gameData.assets[unitAssetId(def, n.variant)], key = `m${n.uid}`; alive.add(key);
      const v = this.view(key, asset) as View & { label?: Text };
      const sp = toScreen(n.x, n.y), h = asset.size.h * asset.anchor.y * (def.scale ?? 1);
      v.c.position.set(sp.x, sp.y); v.c.zIndex = n.x + n.y; v.c.scale.set(def.scale ?? 1);
      this.label(v, t(def.name_key), -h - 4);
      if (!n.agreed || def.named) g.poly([sp.x, sp.y - h - 36, sp.x + 6, sp.y - h - 26, sp.x, sp.y - h - 16, sp.x - 6, sp.y - h - 26]).fill(0xffd35f);
    }
    const ringId = { follow: "mark_ally", hold: "mark_neutral", home: "mark_ally" };
    const iconId = { follow: "icon_stance_follow", hold: "icon_stance_hold", home: "icon_stance_hold" };
    for (const f of state.followers) {
      const def = unitDef(gameData, f.defId), asset = gameData.assets[unitAssetId(def, f.variant)], key = `f${f.uid}`; alive.add(key);
      const v = this.view(key, asset) as View & { label?: Text };
      const sp = toScreen(f.x, f.y), sc = def.scale ?? 1, h = asset.size.h * asset.anchor.y * sc;
      if (v.sprite && asset.directions) v.sprite.texture = this.texFor(asset, screenDir(f.facing))!;
      v.c.position.set(sp.x, sp.y); v.c.zIndex = f.x + f.y; v.c.scale.set(sc);
      v.c.alpha = f.state === "down" ? 0.3 : 1; v.c.tint = f.state === "windup" ? 0xffd0a0 : 0xffffff;
      const jd = f.job ? gameData.jobs[f.job] : null, fname = followerName(f, t, gameData);
      this.label(v, jd ? t("ui.job.name_suffix", { name: fname, job: t(jd.name_key) }) : fname, -h - 14);
      const sel = ui.selected.has(f.uid);
      const attacking = f.state === "chase" || f.state === "windup" || f.focus !== null;
      this.decal(v, "ring", ringId[f.stance], 0, 0);
      this.decal(v, "icon", attacking ? "icon_stance_attack" : iconId[f.stance], 0, -h / sc - 34);
      this.decal(v, "job", jd ? jd.icon_asset_id : null, 16, -h / sc - 34);
      if (sel) g.ellipse(sp.x, sp.y, TILE_W * 0.4, TILE_H * 0.4).stroke({ color: 0xffffff, width: 3, alpha: 0.9 });
      g.rect(sp.x - 18, sp.y - h - 6, 36, 5).fill(0x000000);
      g.rect(sp.x - 17, sp.y - h - 5, 34 * Math.max(0, f.hp / def.stats.hp), 3).fill(0x57c7ff);
      if (sel && f.stance === "hold") {
        const a = toScreen(f.anchorX, f.anchorY);
        g.poly([a.x, a.y - 8, a.x + 14, a.y, a.x, a.y + 8, a.x - 14, a.y]).stroke({ color: 0xffd35f, width: 2, alpha: 0.9 });
      }
      if (sel && f.focus !== null) {
        const e = state.enemies.find((x) => x.uid === f.focus);
        if (e) { const q = toScreen(e.x, e.y); g.ellipse(q.x, q.y, TILE_W * 0.5, TILE_H * 0.5).stroke({ color: 0xff4040, width: 3, alpha: 0.9 }); }
      }
    }
  }

  /** Monta a lista de luzes visiveis (fontes de dados + luz do jogador) e atualiza o mapa de luz e a neblina. */
  private updateLighting(state: GameState, map: MapDef, dt: number, src: { x: number; y: number; assetId: string; uid: number }[]): void {
    const L = gameData.lighting, W = this.app.screen.width, H = this.app.screen.height, tod = timeOfDay(state, gameData);
    const wx = this.world.x, wy = this.world.y, lights: LightSpec[] = [];
    const pp = toScreen(state.player.x, state.player.y);
    const dark = Math.min(1, Math.max(0, (1 - this.lighting.luminance) * 2)); // luz propria so onde ha escuridao
    if (dark > 0.02) lights.push({ x: pp.x, y: pp.y - (L.player_light.offset_y ?? 0), radius: L.player_light.radius, color: L.player_light.color, alpha: L.player_light.intensity * dark });
    const vis = src.map((s) => ({ s, p: toScreen(s.x, s.y), d: Math.abs(s.x - state.player.x) + Math.abs(s.y - state.player.y) }))
      .filter(({ s, p }) => { const def = this.lightByAsset.get(s.assetId)!, m = def.radius * 46; return p.x + wx > -m && p.x + wx < W + m && p.y + wy > -m && p.y + wy < H + m * 2; })
      .sort((a, b) => a.d - b.d).slice(0, L.max_lights - lights.length);
    for (const { s, p } of vis) {
      const def = this.lightByAsset.get(s.assetId)!, ph = s.uid * 1.7;
      const fl = 1 + (def.flicker ?? 0) * (Math.sin(state.time * 7.3 + ph) + Math.sin(state.time * 12.9 + ph * 2.3)) / 2;
      lights.push({ x: p.x, y: p.y - (def.offset_y ?? 0), radius: def.radius * (0.97 + 0.03 * fl), color: def.color, alpha: def.intensity * fl });
    }
    this.lighting.update(W, H, dt, wx, wy, tintAt(gameData, tod.fraction), regionAt(map, state.player.x, state.player.y)?.id ?? null, tod.isNight, lights);
  }

  private spawnFloat(text: string, x: number, y: number, fill: number, vy = -40): void {
    const t = new Text({ text, style: { fill, fontSize: 18, fontWeight: "bold", stroke: { color: 0x000000, width: 3 } } });
    t.anchor.set(0.5, 1);
    const p = toScreen(x, y);
    t.position.set(p.x, p.y - 80);
    this.floats.addChild(t);
    this.floating.push({ text: t, life: 0.9, vy });
  }

  render(state: GameState, dt: number, fmtKill: (ep: SimEvent & { type: "kill" }) => string, fmtEvent: (e: SimEvent) => string | null, ghost: Ghost | null = null, ui: { selected: Set<number> } = { selected: new Set() }): void {
    const map = gameData.maps[gameData.balance.start_map];
    this.streamChunks(map, state.player.x, state.player.y, this.firstFrame);
    this.firstFrame = false;
    const near = (x: number, y: number) => Math.abs(x - state.player.x) + Math.abs(y - state.player.y) <= 56; // dentro do que cabe na tela

    for (const e of state.events) {
      if (e.type === "hit") this.spawnFloat(String(Math.round(e.amount)), e.x, e.y, e.target === "enemy" ? 0xffe27a : 0xff6b6b);
      else if (e.type === "kill") this.spawnFloat(fmtKill(e), e.x, e.y, 0x9be7ff, -55);
      else if (e.type === "swing") this.swings.push({ ...e, life: 0.15 });
      else { const txt = fmtEvent(e); const at = e as { x?: number; y?: number }; if (txt && at.x !== undefined && at.y !== undefined) this.spawnFloat(txt, at.x, at.y, e.type === "gather" || e.type === "follower_back" ? 0xb8f0a0 : 0xffb347, -45); }
    }

    const p = state.player;
    const ps = toScreen(p.x, p.y);
    this.cam.x += (ps.x - this.cam.x) * Math.min(1, dt * 10);
    this.cam.y += (ps.y - this.cam.y) * Math.min(1, dt * 10);
    this.world.position.set(Math.round(this.app.screen.width / 2 - this.cam.x), Math.round(this.app.screen.height / 2 - this.cam.y));

    const pv = this.playerView(state);
    const pdir = screenDir(p.facing);
    for (const l of pv.layers!) if (l.sprite && l.asset.directions) l.sprite.texture = this.texFor(l.asset, pdir)!;
    pv.c.position.set(ps.x, ps.y);
    pv.c.zIndex = p.x + p.y;
    pv.c.alpha = p.hp <= 0 ? 0.25 : p.dodgeTimer > 0 ? 0.5 : 1;

    const alive = new Set<string>(["player"]);
    const g = this.fx; g.clear();
    for (const e of state.enemies) {
      if (!near(e.x, e.y)) continue;
      const def = gameData.enemies[e.defId];
      const key = `e${e.uid}`; alive.add(key);
      const asset = gameData.assets[def.asset_id];
      const v = this.view(key, asset);
      if (v.sprite && asset.directions) v.sprite.texture = this.texFor(asset, screenDir(e.facing))!;
      const sp = toScreen(e.x, e.y);
      v.c.position.set(sp.x, sp.y); v.c.zIndex = e.x + e.y;
      v.c.tint = (e.stun ?? 0) > 0 ? 0xffe27a : e.state === "windup" ? 0xff8080 : e.poison ? 0xa6e88f : 0xffffff;
      v.c.scale.set(def.scale ?? 1);
      const h = asset.size.h * asset.anchor.y;
      g.rect(sp.x - 18, sp.y - h - 10, 36, 5).fill(0x000000);
      g.rect(sp.x - 17, sp.y - h - 9, 34 * Math.max(0, e.hp / def.stats.hp), 3).fill(0xd94a4a);
      const tele = e.boss?.tele;
      if (tele) {
        // aviso do chefe: area no chao que enche ate o golpe cair
        const prog = 1 - tele.timer / Math.max(0.01, tele.total), half = (tele.arc * Math.PI) / 360;
        const ring = (scale: number) => {
          const pts: number[] = tele.arc >= 360 ? [] : (() => { const o = toScreen(tele.x, tele.y); return [o.x, o.y]; })();
          for (let i = 0; i <= 28; i++) {
            const a = tele.angle - half + (2 * half * i) / 28, q = toScreen(tele.x + Math.cos(a) * tele.radius * scale, tele.y + Math.sin(a) * tele.radius * scale);
            pts.push(q.x, q.y);
          }
          return pts;
        };
        g.poly(ring(1)).fill({ color: 0xff3030, alpha: 0.12 }).stroke({ color: 0xff5050, width: 2, alpha: 0.8 });
        g.poly(ring(Math.max(0.05, prog))).fill({ color: 0xff3030, alpha: 0.3 + 0.2 * prog });
      }
      if (state.warnings.includes(e.uid)) {
        // Sentido de Perigo: anel de aviso no chao + marca acima da cabeca
        g.ellipse(sp.x, sp.y, TILE_W * 0.45, TILE_H * 0.45).stroke({ color: 0xff3b3b, width: 3, alpha: 0.9 });
        g.poly([sp.x, sp.y - h - 34, sp.x + 8, sp.y - h - 18, sp.x - 8, sp.y - h - 18]).fill(0xff3b3b);
      }
    }
    this.units(state, g, alive, ui);
    for (const n of state.nodes) {
      if (!near(n.x, n.y)) continue;
      const key = `n${n.uid}`, def = gameData.resources[n.resourceId];
      const v = this.nodeView(n); alive.add(key);
      const sp = toScreen(n.x, n.y);
      v.c.position.set(sp.x, sp.y); v.c.zIndex = n.x + n.y;
      v.c.visible = n.respawn <= 0 || !!def.depleted_asset_id;
      v.c.alpha = n.hp < def.hp && n.respawn <= 0 ? 0.65 + 0.35 * (n.hp / def.hp) : 1;
    }
    const lightSrc: { x: number; y: number; assetId: string; uid: number }[] = [];
    (map.props ?? []).forEach((pr, i) => {
      if (!near(pr.x, pr.y)) return;
      if (this.lightByAsset.has(pr.asset_id)) lightSrc.push({ x: pr.x, y: pr.y, assetId: pr.asset_id, uid: i });
      const key = `p${i}`; alive.add(key);
      const v = this.view(key, gameData.assets[pr.asset_id]), sp = toScreen(pr.x, pr.y);
      v.c.position.set(sp.x, sp.y); v.c.zIndex = pr.x + pr.y;
    });
    for (const b of state.buildings) {
      if (!near(b.tx, b.ty)) continue;
      const def = gameData.buildings[b.buildingId], v = this.buildingView(b, state.questBoardLevel); alive.add(`b${b.uid}`);
      const cx = b.tx + def.footprint.w / 2, cy = b.ty + def.footprint.h / 2, sp = toScreen(cx, cy);
      v.c.position.set(sp.x, sp.y); v.c.zIndex = cx + cy + (def.footprint.w + def.footprint.h - 2) / 2;
      if (this.lightByAsset.has(def.asset_id)) lightSrc.push({ x: cx, y: cy, assetId: def.asset_id, uid: 1000 + b.uid });
    }
    const lit = LIGHT_ON;
    this.lighting.fog.visible = this.lighting.overlay.visible = lit; // ?light=0 desliga luz e neblina (diagnostico de desempenho)
    if (lit) this.updateLighting(state, map, dt, lightSrc);
    this.applyBoil(state.time);
    if (this.grain) { this.grain.width = this.app.screen.width; this.grain.height = this.app.screen.height; this.grain.tilePosition.set(this.world.x, this.world.y); }
    for (const [key, v] of this.views) if (!alive.has(key)) { v.c.destroy({ children: true }); this.views.delete(key); }

    this.swings = this.swings.filter((s) => (s.life -= dt) > 0);
    for (const s of this.swings) {
      const o = toScreen(s.x, s.y), half = (s.arc * Math.PI) / 360, pts: number[] = s.arc >= 360 ? [] : [o.x, o.y - 30];
      const steps = s.arc >= 360 ? 32 : 12;
      for (let i = 0; i <= steps; i++) {
        const a = s.angle - half + (2 * half * i) / steps;
        const q = toScreen(s.x + Math.cos(a) * s.range, s.y + Math.sin(a) * s.range);
        pts.push(q.x, q.y - 30);
      }
      const col = s.kind === "heavy" ? 0xffb347 : s.kind === "skill" ? 0xb06bff : 0xffffff;
      g.poly(pts).fill({ color: col, alpha: 0.35 * (s.life / 0.15) });
    }

    this.ghost?.destroy(); this.ghost = null;
    if (ghost) {
      const def = gameData.buildings[ghost.buildingId], asset = gameData.assets[def.asset_id];
      const cx = ghost.tx + def.footprint.w / 2, cy = ghost.ty + def.footprint.h / 2, sp = toScreen(cx, cy);
      const c = new Container(); c.position.set(sp.x, sp.y); c.zIndex = 10000;
      const ok = ghost.status === "ok", col = ok ? 0x57e07a : 0xe05757, g2 = new Graphics();
      const P = (x: number, y: number) => { const q = toScreen(x, y); return [q.x, q.y]; };
      g2.poly([...P(-def.footprint.w / 2, -def.footprint.h / 2), ...P(def.footprint.w / 2, -def.footprint.h / 2), ...P(def.footprint.w / 2, def.footprint.h / 2), ...P(-def.footprint.w / 2, def.footprint.h / 2)]).fill({ color: col, alpha: 0.4 }).stroke({ color: col, width: 2 });
      c.addChild(g2);
      const sprite = this.makeSprite(asset);
      const body: Container = sprite ?? this.boxPlaceholder(asset, def.footprint.w, def.footprint.h, 0.6);
      body.alpha = 0.6; if (sprite) sprite.tint = col;
      c.addChild(body);
      this.entities.addChild(c); this.ghost = c;
    }

    this.floating = this.floating.filter((f) => {
      f.life -= dt; f.text.y += f.vy * dt; f.text.alpha = Math.max(0, f.life / 0.9);
      if (f.life <= 0) { f.text.destroy(); return false; }
      return true;
    });
  }
}
