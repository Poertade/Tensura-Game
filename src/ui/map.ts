import { gameData, t } from "../data/loader.ts";
import { timeOfDay } from "../sim/time.ts";
import { exploredDims, isExplored, mapBounds } from "../sim/explore.ts";
import type { GameState } from "../sim/types.ts";
import { tileTypeAt } from "../sim/world.ts";
import { PANEL_CSS, el, hud } from "./dom.ts";

const FOG = [11, 9, 16];
const MINI = 176;
const FULL = 600;

const hex = (c: string | undefined): [number, number, number] =>
  /^#[0-9a-f]{6}$/i.test(c ?? "") ? [parseInt(c!.slice(1, 3), 16), parseInt(c!.slice(3, 5), 16), parseInt(c!.slice(5, 7), 16)] : [85, 85, 85];

/** Minimapa (canto) e mapa do mundo (M) com nevoa de exploracao. Girados 45 graus para casar com a camera isometrica. */
export class MapUi {
  private map = gameData.maps[gameData.balance.start_map];
  private b = mapBounds(this.map);
  private cell = gameData.balance.world.map_cell;
  private dims = exploredDims(this.map, this.cell);
  /** 1 pixel por tile: terreno ja colorido e a camada visivel (terreno so onde explorado). */
  private terrain = new Uint8ClampedArray(this.b.w * this.b.h * 4);
  private view = document.createElement("canvas");
  private viewCtx: CanvasRenderingContext2D;
  private img: ImageData;
  private seen: Uint8Array;
  private mini = el("canvas", "right:16px;top:12px;border:1px solid #6b5a8a;border-radius:10px;background:#0b0910", hud()) as HTMLCanvasElement;
  private full = el("div", "left:0;top:0;right:0;bottom:0;background:#000b;display:none;align-items:center;justify-content:center;pointer-events:auto;z-index:15", hud());
  private fullCanvas: HTMLCanvasElement;
  private clock = el("div", "right:16px;top:196px;width:176px;text-align:center;font-size:13px;font-weight:600;text-shadow:0 0 3px #000", hud());
  private tick = 0;
  fullOpen = false;

  constructor(private state: () => GameState) {
    const { w, h } = this.b;
    this.view.width = w; this.view.height = h;
    this.viewCtx = this.view.getContext("2d")!;
    this.img = this.viewCtx.createImageData(w, h);
    this.seen = new Uint8Array(this.dims.cw * this.dims.ch);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const type = tileTypeAt(this.map, this.b.minX + x, this.b.minY + y);
      const [r, g, bl] = hex(type ? this.map.tile_types[type]?.map_color : undefined);
      const i = (y * w + x) * 4;
      this.terrain.set([r, g, bl, 255], i);
      this.img.data.set([...FOG, 255], i);
    }
    this.mini.width = MINI; this.mini.height = MINI;
    const panel = el("div", `${PANEL_CSS};position:relative;display:flex;flex-direction:column;align-items:center;gap:8px`, this.full);
    el("div", "font-weight:700;font-size:18px", panel).textContent = t("ui.map.title");
    this.fullCanvas = el("canvas", "border-radius:8px;background:#0b0910", panel) as HTMLCanvasElement;
    this.fullCanvas.width = FULL; this.fullCanvas.height = FULL;
    el("div", "font-size:12px;opacity:.75", panel).textContent = `${t("ui.map.legend_you")}: ◆ · ${t("ui.map.legend_ally")}: ● · ${t("ui.map.legend_npc")}: ● · ${t("ui.map.legend_build")}: ■ · ${t("ui.map.legend_lair")}: ✖ · ${t("ui.map.hint")}`;
  }

  toggleFull(): void { this.fullOpen = !this.fullOpen; this.full.style.display = this.fullOpen ? "flex" : "none"; if (this.fullOpen) this.draw(this.fullCanvas, null); }
  closeFull(): void { if (this.fullOpen) this.toggleFull(); }

  /** Copia para a camada visivel as celulas recem exploradas. */
  private syncFog(): boolean {
    const ex = this.state().explored, { cw, ch } = this.dims, { w, h } = this.b, c = this.cell;
    let dirty = false;
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      const k = cy * cw + cx;
      if (ex[k] === this.seen[k]) continue;
      this.seen[k] = ex[k];
      const src = ex[k] ? this.terrain : null;
      for (let y = cy * c; y < Math.min(h, (cy + 1) * c); y++) for (let x = cx * c; x < Math.min(w, (cx + 1) * c); x++) {
        const i = (y * w + x) * 4;
        if (src) this.img.data.set(src.subarray(i, i + 4), i); else this.img.data.set([...FOG, 255], i);
      }
      dirty = true;
    }
    if (dirty) this.viewCtx.putImageData(this.img, 0, 0);
    return dirty;
  }

  update(): void {
    const td = timeOfDay(this.state(), gameData), pad = (n: number) => String(n).padStart(2, "0");
    this.clock.textContent = `${td.isNight ? "☾" : "☀"} ${t("ui.time.clock", { day: td.day, hh: pad(td.hour), mm: pad(td.minute) })}`;
    this.syncFog();
    if (this.fullOpen) this.draw(this.fullCanvas, null);
    else if (++this.tick % 6 === 0) this.draw(this.mini, gameData.balance.world.minimap_radius);
  }

  /** radius null = mapa inteiro centrado; senao janela ao redor do jogador. */
  private draw(canvas: HTMLCanvasElement, radius: number | null): void {
    const s = this.state(), p = s.player, ctx = canvas.getContext("2d")!, size = canvas.width;
    const { w, h, minX, minY } = this.b;
    const cx0 = radius === null ? minX + w / 2 : p.x, cy0 = radius === null ? minY + h / 2 : p.y;
    const k = radius === null ? size / ((w + h) / Math.SQRT2) : size / (radius * 2 * Math.SQRT1_2 * 1.2);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0b0910"; ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2); ctx.rotate(Math.PI / 4); ctx.scale(k, k); ctx.translate(-cx0, -cy0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.view, minX, minY);
    const dot = (x: number, y: number, r: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    const known = (x: number, y: number) => isExplored(s, this.map, this.cell, x, y);
    const rr = radius === null ? 1.6 : 1.2 / Math.max(1, k / 3.5);
    for (const b of s.buildings) if (known(b.tx, b.ty)) { ctx.fillStyle = b.fixed ? "#c9a24a" : "#b8845a"; ctx.fillRect(b.tx, b.ty, rr * 1.6, rr * 1.6); }
    for (const l of this.map.lairs ?? []) if (known(l.x, l.y) && (l.requires_defeated ?? []).every((d) => s.bossesKilled.includes(d))) { dot(l.x, l.y, rr * 1.5, "#e0413a"); dot(l.x, l.y, rr * 0.7, "#1a0a0a"); }
    for (const n of s.npcs) if (known(n.x, n.y)) dot(n.x, n.y, rr, "#ffd45a");
    for (const f of s.followers) dot(f.x, f.y, rr, "#6fe3ff");
    ctx.translate(p.x, p.y); ctx.rotate(-Math.PI / 4); ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.moveTo(0, -rr * 1.8); ctx.lineTo(rr * 1.3, 0); ctx.lineTo(0, rr * 1.8); ctx.lineTo(-rr * 1.3, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (radius === null) {
      ctx.font = "12px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 3;
      const cos = Math.SQRT1_2;
      for (const r of this.map.regions ?? []) for (const c of r.centers) {
        if (!known(c.x, c.y)) continue;
        const dx = c.x - cx0, dy = c.y - cy0;
        const sx = size / 2 + k * (dx - dy) * cos, sy = size / 2 + k * (dx + dy) * cos;
        const label = t(r.name_key);
        ctx.strokeText(label, sx, sy); ctx.fillText(label, sx, sy);
      }
    }
  }
}
