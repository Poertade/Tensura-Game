import { Application, Container, Graphics, Text, Assets, Sprite, Texture } from "pixi.js";
import { gameData } from "../data/loader.ts";
import type { AssetDef } from "../data/types.ts";
import type { GameState, SimEvent } from "../sim/types.ts";
import { tileTypeAt } from "../sim/world.ts";
import { TILE_H, TILE_W, toScreen, toWorld } from "./iso.ts";

/** URLs dos arquivos aprovados; a arte so e carregada pelo manifesto data/assets.json. */
const approvedUrls = import.meta.glob("/assets/approved/**/*.{png,webp,svg}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

const color = (hex: string | undefined) => (hex ? parseInt(hex.slice(1), 16) : 0xff00ff);

interface Floating { text: Text; life: number; vy: number }

export class Renderer {
  app = new Application();
  private world = new Container();
  private tiles = new Container();
  private entities = new Container();
  private fx = new Graphics();
  private floats = new Container();
  private textures = new Map<string, Texture>();
  private views = new Map<string, Container>();
  private floating: Floating[] = [];
  private swings: { x: number; y: number; angle: number; range: number; arc: number; life: number; kind: string }[] = [];
  private cam = { x: 0, y: 0 };
  private builtMap = "";

  async init(): Promise<void> {
    await this.app.init({ resizeTo: window, background: 0x0d0b10, antialias: true });
    document.body.prepend(this.app.canvas);
    this.entities.sortableChildren = true;
    this.world.addChild(this.tiles, this.fx, this.entities, this.floats);
    this.app.stage.addChild(this.world);
    for (const a of Object.values(gameData.assets)) {
      const url = a.file ? approvedUrls[`/assets/approved/${a.file}`] : undefined;
      if (url) this.textures.set(a.id, await Assets.load(url));
    }
  }

  /** Converte posicao do mouse (px de tela) em coordenadas de mundo. */
  screenToWorld(px: number, py: number) {
    return toWorld(px - this.world.x, py - this.world.y);
  }

  private visual(asset: AssetDef): Container {
    const c = new Container();
    const tex = this.textures.get(asset.id);
    if (tex) {
      const s = new Sprite(tex);
      s.anchor.set(asset.anchor.x, asset.anchor.y);
      c.addChild(s);
    } else {
      // placeholder: sombra + corpo na cor do manifesto, mesmo tamanho e ancora
      const { w, h } = asset.size;
      const g = new Graphics();
      g.ellipse(0, 0, w * 0.4, h * 0.1).fill({ color: 0x000000, alpha: 0.35 });
      g.roundRect(-w * asset.anchor.x + w * 0.1, -h * asset.anchor.y, w * 0.8, h * 0.9, 8).fill(color(asset.placeholder_color));
      c.addChild(g);
    }
    return c;
  }

  private buildTiles(): void {
    const map = gameData.maps[gameData.balance.start_map];
    this.tiles.removeChildren();
    const g = new Graphics();
    for (const chunk of map.chunks) {
      chunk.rows.forEach((row, ry) => [...row].forEach((_, rx) => {
        const tx = chunk.cx * map.chunk_size + rx, ty = chunk.cy * map.chunk_size + ry;
        const type = tileTypeAt(map, tx, ty);
        if (!type) return;
        const asset = gameData.assets[map.tile_types[type].asset_id];
        const p = toScreen(tx + 0.5, ty + 0.5);
        const tex = this.textures.get(asset.id);
        if (tex) {
          const s = new Sprite(tex); s.anchor.set(asset.anchor.x, asset.anchor.y); s.position.set(p.x, p.y); this.tiles.addChild(s);
        } else {
          const lift = map.tile_types[type].walkable ? 0 : TILE_H * 0.6;
          const col = color(asset.placeholder_color);
          g.poly([p.x, p.y - TILE_H / 2 - lift, p.x + TILE_W / 2, p.y - lift, p.x, p.y + TILE_H / 2 - lift, p.x - TILE_W / 2, p.y - lift])
            .fill(col).stroke({ color: 0x000000, alpha: 0.25, width: 1 });
          if (lift) {
            g.poly([p.x - TILE_W / 2, p.y - lift, p.x, p.y + TILE_H / 2 - lift, p.x, p.y + TILE_H / 2, p.x - TILE_W / 2, p.y]).fill({ color: col, alpha: 1 }).stroke({ color: 0x000000, alpha: 0.4, width: 1 });
            g.poly([p.x + TILE_W / 2, p.y - lift, p.x, p.y + TILE_H / 2 - lift, p.x, p.y + TILE_H / 2, p.x + TILE_W / 2, p.y]).fill({ color: col, alpha: 1 }).stroke({ color: 0x000000, alpha: 0.55, width: 1 });
          }
        }
      }));
    }
    this.tiles.addChild(g);
    this.builtMap = map.id;
  }

  private view(key: string, asset: AssetDef): Container {
    let v = this.views.get(key);
    if (!v) { v = this.visual(asset); this.entities.addChild(v); this.views.set(key, v); }
    return v;
  }

  private spawnFloat(text: string, x: number, y: number, fill: number, vy = -40): void {
    const t = new Text({ text, style: { fill, fontSize: 18, fontWeight: "bold", stroke: { color: 0x000000, width: 3 } } });
    t.anchor.set(0.5, 1);
    const p = toScreen(x, y);
    t.position.set(p.x, p.y - 70);
    this.floats.addChild(t);
    this.floating.push({ text: t, life: 0.9, vy });
  }

  /** onKillText: texto ja traduzido para o ganho de EP. */
  render(state: GameState, dt: number, fmtKill: (ep: SimEvent & { type: "kill" }) => string): void {
    if (this.builtMap !== gameData.balance.start_map) this.buildTiles();

    for (const e of state.events) {
      if (e.type === "hit") this.spawnFloat(String(Math.round(e.amount)), e.x, e.y, e.target === "enemy" ? 0xffe27a : 0xff6b6b);
      else if (e.type === "kill") this.spawnFloat(fmtKill(e), e.x, e.y, 0x9be7ff, -55);
      else if (e.type === "swing") this.swings.push({ ...e, life: 0.15 });
    }

    const p = state.player;
    const ps = toScreen(p.x, p.y);
    this.cam.x += (ps.x - this.cam.x) * Math.min(1, dt * 10);
    this.cam.y += (ps.y - this.cam.y) * Math.min(1, dt * 10);
    this.world.position.set(Math.round(this.app.screen.width / 2 - this.cam.x), Math.round(this.app.screen.height / 2 - this.cam.y));

    // jogador
    const pv = this.view("player", gameData.assets[gameData.player.asset_id]);
    pv.position.set(ps.x, ps.y);
    pv.zIndex = p.x + p.y;
    pv.alpha = p.hp <= 0 ? 0.25 : p.dodgeTimer > 0 ? 0.5 : 1;

    // inimigos
    const alive = new Set<string>(["player"]);
    const bars = this.fx; bars.clear();
    for (const e of state.enemies) {
      const def = gameData.enemies[e.defId];
      const key = `e${e.uid}`; alive.add(key);
      const v = this.view(key, gameData.assets[def.asset_id]);
      const sp = toScreen(e.x, e.y);
      v.position.set(sp.x, sp.y); v.zIndex = e.x + e.y;
      v.tint = e.state === "windup" ? 0xff8080 : 0xffffff;
      const h = gameData.assets[def.asset_id].size.h;
      bars.rect(sp.x - 18, sp.y - h - 10, 36, 5).fill(0x000000);
      bars.rect(sp.x - 17, sp.y - h - 9, 34 * Math.max(0, e.hp / def.stats.hp), 3).fill(0xd94a4a);
    }
    for (const [key, v] of this.views) if (!alive.has(key)) { v.destroy({ children: true }); this.views.delete(key); }

    // golpes (arco)
    this.swings = this.swings.filter((s) => (s.life -= dt) > 0);
    for (const s of this.swings) {
      const o = toScreen(s.x, s.y), half = (s.arc * Math.PI) / 360, pts: number[] = [o.x, o.y - 30];
      for (let i = 0; i <= 12; i++) {
        const a = s.angle - half + (2 * half * i) / 12;
        const q = toScreen(s.x + Math.cos(a) * s.range, s.y + Math.sin(a) * s.range);
        pts.push(q.x, q.y - 30);
      }
      bars.poly(pts).fill({ color: s.kind === "heavy" ? 0xffb347 : 0xffffff, alpha: 0.35 * (s.life / 0.15) });
    }

    // numeros flutuantes
    this.floating = this.floating.filter((f) => {
      f.life -= dt; f.text.y += f.vy * dt; f.text.alpha = Math.max(0, f.life / 0.9);
      if (f.life <= 0) { f.text.destroy(); return false; }
      return true;
    });
  }
}
